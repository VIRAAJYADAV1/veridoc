# RuleChange — Environment Variables Guide

> **Security Rule:** Keep `GEMINI_API_KEY` strictly on the Python backend (`backend/.env`). Never put secret keys in `frontend/.env.local`.

---

## 1. Frontend Variables (`frontend/.env.local`)

| Variable | Required | Exposure | Description |
|---|---|---|---|
| `NEXT_PUBLIC_API_BASE_URL` | Yes | Public (Browser) | FastAPI backend base URL (e.g. `http://localhost:8000`) |
| `NEXT_PUBLIC_APP_URL` | No | Public (Browser) | Frontend URL (e.g. `http://localhost:3000`) |

---

## 2. Backend Variables (`backend/.env`)

| Variable | Required | Exposure | Description |
|---|---|---|---|
| `ENVIRONMENT` | Yes | Server Only | `development`, `staging`, or `production` |
| `PORT` | No | Server Only | Port for Uvicorn/FastAPI (default `8000`) |
| `CORS_ORIGINS` | Yes | Server Only | Comma-separated allowed frontend origins (e.g. `http://localhost:3000`) |
| `DATABASE_PATH` | No | Server Only | SQLite database file path (default `data/rulechange.db`) |
| `GEMINI_API_KEY` | Phase 4 | **SECRET** | Google Gemini API key from Google AI Studio |
| `GEMINI_MODEL` | No | Server Only | Gemini model name (default `gemini-2.5-flash`) |
| `MAX_UPLOAD_SIZE_MB` | No | Server Only | Default max upload size in MB (default `15`) |
| `RATE_LIMIT_REQUESTS_PER_MIN` | No | Server Only | API rate limit per IP per minute (default `60`) |
