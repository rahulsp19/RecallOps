# RecallOps

Self-Learning SRE & Runbook Immunity platform built with React, TypeScript, Vite, FastAPI, SQLite, Hindsight Memory, Groq, and Band AI SDK.

## Local Development

1. **Backend (`http://localhost:8000`)**
   ```powershell
   cd backend
   copy .env.example .env
   pip install -r requirements.txt
   uvicorn main:app --reload --port 8000
   ```
2. **Frontend (`http://localhost:5173`)**
   ```powershell
   copy .env.example .env
   npm install
   npm run dev
   ```

## Deploy on Render (Blueprint)

This repository includes a preconfigured [`render.yaml`](render.yaml) Blueprint that provisions:
- **`recallops-api`** (Python Web Service running `uvicorn backend.main:app --host 0.0.0.0 --port $PORT`)
- **`recallops-web`** (Static Site serving `dist/` with SPA rewrite `/* -> /index.html` and automatic `VITE_API_BASE_URL` injection)

### Steps to Deploy
1. In the Render Dashboard, click **New + -> Blueprint** and select `rahulsp19/RecallOps`.
2. Fill in the prompted environment variables on `recallops-api`:
   - `HINDSIGHT_API_URL` (your Hindsight Cloud URL)
   - `HINDSIGHT_API_KEY` (your Hindsight API key)
   - `GROQ_API_KEY` (your Groq API key)
   - `BAND_API_KEY` (optional; `BAND_SIMULATION_FALLBACK=true` is enabled by default)
3. Click **Apply** — Render will deploy the API first, inject its HTTPS URL into `VITE_API_BASE_URL`, and build the frontend automatically.
