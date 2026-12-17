"""Pydantic schemas mirroring src/types/recallops.ts and FastAPI router contracts."""

from __future__ import annotations

from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, Field


DemoStage = Literal["OFF", "INC_5", "INC_20"]
Severity = Literal["SEV-1", "SEV-2", "SEV-3"]
IncidentStatus = Literal["open", "investigating", "mitigated", "resolved"]
RemediationOutcome = Literal["WORKED", "FAILED"]
LogLevel = Literal["INFO", "WARN", "ERROR", "FATAL"]
TriageStepStatus = Literal["pending", "active", "completed", "blocked"]
BandMessageRole = Literal["webhook", "triage-agent", "coding-agent", "sre-human", "system"]
FactType = Literal[
    "symptom",
    "root_cause",
    "failed_remediation",
    "verified_fix",
    "deploy_correlation",
]
ObservationCategory = Literal["anti_pattern", "causal_pattern", "remediation_rule"]


class RemediationAttempt(BaseModel):
    id: str
    action: str
    outcome: RemediationOutcome
    impactSummary: str
    executedBy: str
    executedAt: str
    blastRadiusMultiplier: Optional[float] = None


class Incident(BaseModel):
    id: str
    title: str
    service: str
    environment: Literal["Production"] = "Production"
    severity: Severity
    status: IncidentStatus
    timestamp: str
    resolvedAt: Optional[str] = None
    mttrMinutes: int = 0
    deploySha: str
    deployRef: Optional[str] = None
    errorSignature: str
    rootCause: str
    resolver: str
    attemptedFixes: list[RemediationAttempt] = Field(default_factory=list)
    winningFix: Optional[str] = None
    tags: list[str] = Field(default_factory=list)
    recallConfidence: Optional[int] = None
    causalChain: Optional[list[str]] = None


class LogEntry(BaseModel):
    id: str
    timestamp: str
    service: str
    pod: str
    level: LogLevel
    httpStatus: Optional[int] = None
    traceId: str
    deploySha: str
    errorSignature: Optional[str] = None
    message: str
    highlighted: Optional[bool] = None
    recallHint: Optional[str] = None


class TriageStep(BaseModel):
    id: str
    stepNumber: Literal[1, 2, 3, 4]
    label: str
    description: str
    status: TriageStepStatus
    latencyMs: Optional[int] = None
    timestamp: Optional[str] = None
    metadata: Optional[str] = None


class BandMessageWarning(BaseModel):
    title: str
    body: str
    citedIncidents: list[str] = Field(default_factory=list)


class MemoryObservation(BaseModel):
    id: str
    bankId: str
    title: str
    summary: str
    confidence: float
    supportingIncidents: list[str] = Field(default_factory=list)
    patternCount: int
    updatedAt: str
    category: ObservationCategory


class BandMessage(BaseModel):
    id: str
    author: str
    handle: str
    role: BandMessageRole
    timestamp: str
    content: str
    citations: Optional[list[str]] = None
    warningBanner: Optional[BandMessageWarning] = None
    causalChain: Optional[list[str]] = None
    observations: Optional[list[MemoryObservation]] = None
    patchId: Optional[str] = None
    mentions: Optional[list[str]] = None


class DiffLine(BaseModel):
    type: Literal["context", "remove", "add"]
    lineNumberOld: Optional[int] = None
    lineNumberNew: Optional[int] = None
    content: str


class CodePatch(BaseModel):
    id: str
    incidentId: str
    filePath: str
    branch: str
    baseSha: str
    agentHandle: str
    title: str
    summary: str
    lintStatus: Literal["passed", "pending", "failed"] = "passed"
    approvalStatus: Literal["pending", "approved", "rejected"] = "pending"
    approvedBy: Optional[str] = None
    approvedAt: Optional[str] = None
    diffLines: list[DiffLine] = Field(default_factory=list)
    rawDiff: str


class MemoryFact(BaseModel):
    id: str
    bankId: str
    incidentId: str
    factType: FactType
    content: str
    outcome: Optional[RemediationOutcome] = None
    similarityScore: float = 0.0
    confidence: float = 0.0
    retainedAt: str
    entities: list[str] = Field(default_factory=list)


class MentalModelSection(BaseModel):
    heading: str
    bullets: list[str] = Field(default_factory=list)


class MentalModel(BaseModel):
    id: str
    bankId: str
    service: str
    version: str
    title: str
    lastReflectedAt: str
    interactionCount: int
    confidence: int
    summary: str
    sections: list[MentalModelSection] = Field(default_factory=list)
    markdown: str
    citedIncidents: list[str] = Field(default_factory=list)


class Directive(BaseModel):
    id: str
    bankId: str
    rule: str
    rationale: str
    severity: Literal["critical", "high", "standard"]
    enforcement: Literal["BLOCK", "REQUIRE_APPROVAL", "AUTO_SUGGEST"]
    citedIncidents: list[str] = Field(default_factory=list)
    activeSinceInteraction: int


class StageTriageBundle(BaseModel):
    stage: DemoStage
    incident: Incident
    triageSteps: list[TriageStep] = Field(default_factory=list)
    messages: list[BandMessage] = Field(default_factory=list)
    patch: Optional[CodePatch] = None
    recalledFacts: list[MemoryFact] = Field(default_factory=list)
    observations: list[MemoryObservation] = Field(default_factory=list)
    mentalModel: Optional[MentalModel] = None
    directives: list[Directive] = Field(default_factory=list)
    estimatedMttr: str
    confidence: int


class MemoryBankSnapshot(BaseModel):
    bankId: str
    stage: DemoStage
    totalRetained: int
    facts: list[MemoryFact] = Field(default_factory=list)
    observations: list[MemoryObservation] = Field(default_factory=list)
    mentalModels: list[MentalModel] = Field(default_factory=list)
    directives: list[Directive] = Field(default_factory=list)


class TriggerIncidentResponse(BaseModel):
    incident: Incident
    triage: StageTriageBundle
    burstLogs: list[LogEntry] = Field(default_factory=list)
    # Explicit convenience fields for structured inspection & downstream consumers
    blockedActions: list[str] = Field(default_factory=list)
    causalChain: list[str] = Field(default_factory=list)
    basedOn: list[dict[str, object]] = Field(default_factory=list)
    usedHindsight: bool = False


class ReflectMemoryResponse(BaseModel):
    bankId: str
    reflectedAt: str
    mentalModel: MentalModel
    newObservations: list[MemoryObservation] = Field(default_factory=list)
    retainedIncidentId: str


class ApprovePatchResponse(BaseModel):
    patch: CodePatch
    commitSha: str
    retainedPostmortem: MemoryFact
    message: str


class TriggerIncidentRequest(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    incident_id: Optional[str] = Field(default=None, alias="incidentId")
    service: str = "checkout-api"
    error_log: str = Field(
        default="HTTP 504 Gateway Timeout · Upstream connection pool exhausted",
        alias="errorLog",
    )
    stage: DemoStage = "INC_20"


class ApprovePatchRequest(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    patch_id: Optional[str] = Field(default=None, alias="patchId")
    approved_by: str = Field(default="@sre/oncall-lead", alias="approvedBy")


class ReflectMemoryRequest(BaseModel):
    stage: DemoStage = "INC_20"
    incidentId: str = "INC-016"


class MemoryInspectorKpis(BaseModel):
    retainedExperiences: int
    consolidatedObservations: int
    avgProofCount: float
    preventedBadFixes: int
    mttdBefore: str
    mttdAfter: str


class KnowledgeBankDocument(BaseModel):
    id: str
    title: str
    filePath: str
    authorityOverride: bool = True
    format: Literal["Markdown", "PDF"] = "Markdown"
    version: str
    updatedAt: str
    summary: str


class MemoryInspectorResponse(MemoryBankSnapshot):
    """Full inspector response powering both Memory Bank KPIs, tabs, and Hindsight Brain Inspector."""

    hindsightReachable: bool = False
    kpis: MemoryInspectorKpis
    disposition: dict[str, int] = Field(
        default_factory=lambda: {"skepticism": 4, "literalism": 5, "empathy": 2}
    )
    worldFacts: list[MemoryFact] = Field(default_factory=list)
    experiences: list[MemoryFact] = Field(default_factory=list)
    knowledgeBankDocs: list[KnowledgeBankDocument] = Field(default_factory=list)
    livingRunbookPath: str = "docs/runbook-checkout-api.md"
    livingRunbookMarkdown: str = ""
    hindsightCounts: dict[str, int] = Field(default_factory=dict)


class LogExplainRequest(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    log_id: Optional[str] = Field(default=None, alias="logId")
    service: str = "checkout-api"
    message: str
    error_signature: Optional[str] = Field(default=None, alias="errorSignature")
    stage: DemoStage = "INC_20"


class LogExplainResponse(BaseModel):
    logId: Optional[str] = None
    service: str
    stage: DemoStage
    hindsightActive: bool
    summary: str
    matchedIncidents: list[str] = Field(default_factory=list)
    antiPatternWarning: Optional[str] = None
    recommendedAction: str
    citations: list[MemoryFact] = Field(default_factory=list)
    latencyMs: int = 0
