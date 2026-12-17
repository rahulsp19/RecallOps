from __future__ import annotations

import asyncio
import json
import logging
import random
import re
from dataclasses import dataclass
from typing import Any, Literal, TypeVar

import groq
from groq import AsyncGroq
from pydantic import BaseModel, ValidationError

try:
    from backend.config import settings
except ImportError:  # Running with CWD inside backend/
    from config import settings

logger = logging.getLogger(__name__)

PRIMARY_MODEL = "openai/gpt-oss-120b"
FALLBACK_MODEL = "qwen/qwen3-32b"

T = TypeVar("T", bound=BaseModel)

_THINK_BLOCK_RE = re.compile(
    r"<(?:think|thinking)>.*?</(?:think|thinking)>",
    flags=re.DOTALL | re.IGNORECASE,
)
_UNCLOSED_THINK_RE = re.compile(
    r"<(?:think|thinking)>.*$",
    flags=re.DOTALL | re.IGNORECASE,
)
_JSON_FENCE_RE = re.compile(
    r"```(?:json)?\s*(.*?)\s*```",
    flags=re.DOTALL | re.IGNORECASE,
)


class _RetryExhaustedError(Exception):
    def __init__(self, attempts: int, cause: Exception) -> None:
        super().__init__(str(cause))
        self.attempts = attempts
        self.cause = cause


@dataclass(slots=True)
class StructuredLLMResult:
    """Result envelope returned by `call_groq_structured`."""

    model: str
    content: str
    parsed: dict[str, Any] | BaseModel | None
    tool_calls: list[dict[str, Any]]
    fallback_used: bool
    attempts: int


def strip_thinking_tags(text: str) -> str:
    """Remove `<think>` / `<thinking>` blocks from text."""
    if not text:
        return ""
    cleaned = _THINK_BLOCK_RE.sub("", text)
    cleaned = _UNCLOSED_THINK_RE.sub("", cleaned)
    return cleaned.strip()


def sanitize_messages(messages: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Strip reasoning/thinking tags from multi-turn message history."""
    sanitized: list[dict[str, Any]] = []
    for msg in messages:
        copied = dict(msg)
        content = copied.get("content")
        if isinstance(content, str):
            copied["content"] = strip_thinking_tags(content)
        elif isinstance(content, list):
            new_parts: list[Any] = []
            for part in content:
                if isinstance(part, dict) and isinstance(part.get("text"), str):
                    updated_part = dict(part)
                    updated_part["text"] = strip_thinking_tags(part["text"])
                    new_parts.append(updated_part)
                else:
                    new_parts.append(part)
            copied["content"] = new_parts
        sanitized.append(copied)
    return sanitized


def normalize_model_params(
    model: str,
    *,
    reasoning_effort: str | None = None,
    wants_structured: bool = False,
) -> dict[str, Any]:
    """Normalize reasoning parameters per Groq model family.

    - `qwen/qwen3-32b` strictly receives `reasoning_effort` of `"none"` or `"default"`
      (never `"low"`, `"medium"`, or `"high"`).
    - `openai/gpt-oss-120b` strictly receives `"low"` or `"medium"`.
    - `reasoning_format="hidden"` is always passed for JSON/tool-call requests.
    """
    params: dict[str, Any] = {"temperature": 0}
    lower_model = model.lower()

    if "qwen" in lower_model:
        # Never forward low/medium/high to Qwen
        if reasoning_effort in ("none", "default"):
            params["reasoning_effort"] = reasoning_effort
        else:
            params["reasoning_effort"] = "none" if wants_structured else "default"
    elif "gpt-oss" in lower_model:
        if reasoning_effort in ("low", "medium"):
            params["reasoning_effort"] = reasoning_effort
        else:
            params["reasoning_effort"] = "low"

    if wants_structured:
        params["reasoning_format"] = "hidden"

    return params


def _is_retryable_groq_error(exc: Exception) -> bool:
    """Return True for HTTP 429 rate limits, HTTP 400 tool_use_failed, or 5xx."""
    if isinstance(exc, groq.RateLimitError):
        return True

    if isinstance(exc, groq.BadRequestError):
        err_text = str(exc).lower()
        body = getattr(exc, "body", None)
        if isinstance(body, dict):
            err_obj = body.get("error") or {}
            code = str(err_obj.get("code", "")).lower()
            if code == "tool_use_failed":
                return True
        return "tool_use_failed" in err_text

    if isinstance(exc, groq.APIStatusError):
        if exc.status_code == 429 or exc.status_code >= 500:
            return True
        if exc.status_code == 400 and "tool_use_failed" in str(exc).lower():
            return True

    return isinstance(exc, (groq.APIConnectionError, groq.APITimeoutError))


def _extract_json_payload(raw_text: str) -> dict[str, Any] | None:
    """Extract a JSON object cleanly from raw text, stripping fences & tags."""
    cleaned = strip_thinking_tags(raw_text)
    if not cleaned:
        return None

    fence_match = _JSON_FENCE_RE.search(cleaned)
    candidate = fence_match.group(1).strip() if fence_match else cleaned

    try:
        loaded = json.loads(candidate)
        return loaded if isinstance(loaded, dict) else {"value": loaded}
    except json.JSONDecodeError:
        pass

    start = candidate.find("{")
    end = candidate.rfind("}")
    if start != -1 and end > start:
        try:
            loaded = json.loads(candidate[start : end + 1])
            return loaded if isinstance(loaded, dict) else {"value": loaded}
        except json.JSONDecodeError:
            return None
    return None


def _build_client(api_key: str | None = None) -> AsyncGroq:
    key = api_key or settings.GROQ_API_KEY
    if not key:
        raise RuntimeError(
            "GROQ_API_KEY is not configured. Add it to backend/.env or backend/.venv/.env."
        )
    return AsyncGroq(api_key=key)


async def _invoke_with_retries(
    client: AsyncGroq,
    *,
    model: str,
    messages: list[dict[str, Any]],
    tools: list[dict[str, Any]] | None,
    tool_choice: Any,
    response_format: dict[str, Any] | None,
    response_model: type[BaseModel] | None,
    reasoning_effort: str | None,
    max_completion_tokens: int | None,
    max_retries: int,
) -> tuple[StructuredLLMResult, int]:
    wants_structured = bool(tools or response_format or response_model)
    last_exc: Exception | None = None
    attempts = 0

    for attempt in range(1, max_retries + 1):
        attempts = attempt
        model_params = normalize_model_params(
            model,
            reasoning_effort=reasoning_effort,
            wants_structured=wants_structured,
        )

        kwargs: dict[str, Any] = {
            "model": model,
            "messages": messages,
            **model_params,
        }
        if tools:
            kwargs["tools"] = tools
            if tool_choice is not None:
                kwargs["tool_choice"] = tool_choice
        if response_format is not None:
            kwargs["response_format"] = response_format
        elif response_model is not None and not tools:
            kwargs["response_format"] = {"type": "json_object"}
        if max_completion_tokens is not None:
            kwargs["max_completion_tokens"] = max_completion_tokens

        try:
            completion = await client.chat.completions.create(**kwargs)
            choice = completion.choices[0].message
            raw_content = strip_thinking_tags(choice.content or "")

            extracted_tool_calls: list[dict[str, Any]] = []
            if choice.tool_calls:
                for tc in choice.tool_calls:
                    args_raw = tc.function.arguments or "{}"
                    try:
                        args_parsed = json.loads(args_raw)
                    except json.JSONDecodeError:
                        args_parsed = {"raw": args_raw}
                    extracted_tool_calls.append(
                        {
                            "id": tc.id,
                            "name": tc.function.name,
                            "arguments": args_parsed,
                        }
                    )

            parsed_output: dict[str, Any] | BaseModel | None = None
            if response_model is not None:
                candidate_dict = (
                    extracted_tool_calls[0]["arguments"]
                    if extracted_tool_calls
                    and isinstance(extracted_tool_calls[0]["arguments"], dict)
                    else _extract_json_payload(raw_content)
                )
                if candidate_dict is None:
                    raise ValueError(
                        f"Model {model} returned non-JSON output for {response_model.__name__}"
                    )
                parsed_output = response_model.model_validate(candidate_dict)
            elif response_format is not None:
                parsed_output = _extract_json_payload(raw_content)

            return (
                StructuredLLMResult(
                    model=model,
                    content=raw_content,
                    parsed=parsed_output,
                    tool_calls=extracted_tool_calls,
                    fallback_used=False,
                    attempts=attempts,
                ),
                attempts,
            )

        except (ValidationError, ValueError) as val_exc:
            last_exc = val_exc
            logger.warning(
                "Structured validation error on model=%s attempt=%d/%d: %s",
                model,
                attempt,
                max_retries,
                val_exc,
            )
            if attempt >= max_retries:
                break
        except Exception as exc:  # noqa: BLE001
            last_exc = exc
            retryable = _is_retryable_groq_error(exc)
            logger.warning(
                "Groq request failed on model=%s attempt=%d/%d retryable=%s: %s",
                model,
                attempt,
                max_retries,
                retryable,
                exc,
            )
            if not retryable or attempt >= max_retries:
                break

        backoff = (0.6 * (2 ** (attempt - 1))) + random.uniform(0.05, 0.25)
        await asyncio.sleep(backoff)

    assert last_exc is not None
    raise _RetryExhaustedError(attempts, last_exc)


async def call_groq_structured(
    messages: list[dict[str, Any]],
    *,
    tools: list[dict[str, Any]] | None = None,
    tool_choice: Any = None,
    response_format: dict[str, Any] | None = None,
    response_model: type[T] | None = None,
    reasoning_effort: Literal["none", "default", "low", "medium", "high"] | None = None,
    max_completion_tokens: int | None = 2048,
    max_retries: int = 3,
    primary_model: str | None = None,
    fallback_model: str | None = None,
    client: AsyncGroq | None = None,
) -> StructuredLLMResult:
    """Execute a fault-tolerant Groq structured/tool completion.

    Uses `openai/gpt-oss-120b` as primary and falls back automatically to
    `qwen/qwen3-32b` on retry exhaustion.
    """
    primary = primary_model or settings.GROQ_PRIMARY_MODEL or PRIMARY_MODEL
    fallback = fallback_model or settings.GROQ_FALLBACK_MODEL or FALLBACK_MODEL
    groq_client = client or _build_client()
    clean_messages = sanitize_messages(messages)

    try:
        result, _ = await _invoke_with_retries(
            groq_client,
            model=primary,
            messages=clean_messages,
            tools=tools,
            tool_choice=tool_choice,
            response_format=response_format,
            response_model=response_model,
            reasoning_effort=reasoning_effort,
            max_completion_tokens=max_completion_tokens,
            max_retries=max_retries,
        )
        return result
    except _RetryExhaustedError as primary_exc:
        logger.warning(
            "Primary Groq model %s exhausted after %d attempts (%s); falling back to %s",
            primary,
            primary_exc.attempts,
            primary_exc.cause,
            fallback,
        )
        try:
            fallback_result, fallback_attempts = await _invoke_with_retries(
                groq_client,
                model=fallback,
                messages=clean_messages,
                tools=tools,
                tool_choice=tool_choice,
                response_format=response_format,
                response_model=response_model,
                reasoning_effort=reasoning_effort,
                max_completion_tokens=max_completion_tokens,
                max_retries=max_retries,
            )
        except _RetryExhaustedError as fb_exc:
            raise fb_exc.cause from primary_exc.cause
        fallback_result.fallback_used = True
        fallback_result.attempts = primary_exc.attempts + fallback_attempts
        return fallback_result
