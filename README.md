# RuleChange

> **Understand What Changed. Discover What It Affects.**

RuleChange is an AI-powered Document Intelligence & Change Impact Management web application. Workspaces compare policy or contract revisions, understand clause-level changes in plain language, discover affected internal documents (handbooks, SOPs, agreements), surface potential cross-document conflicts, manage human review workflows, and generate downloadable PDF impact reports—with direct workspace access (no login gate) and direct document extraction (no external file storage bucket).

---

## Quick Setup

1. **Backend (`backend/`):**
   - Configure `backend/.env` from [`backend/.env.example`](./backend/.env.example) (optional `GEMINI_API_KEY` for Phase 4 AI analysis).
   - Start FastAPI: `.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000`
2. **Frontend (`frontend/`):**
   - Configure `frontend/.env.local` from [`frontend/.env.example`](./frontend/.env.example).
   - Start Next.js: `npm.cmd run dev` (or `npm.cmd run build && npm.cmd run start`)
3. Open `http://localhost:3000` (Landing Page) or `http://localhost:3000/dashboard` (Workspace).

---

## Documentation Index

- [Project Specification](./PROJECT_SPEC.md)
- [Architecture Overview](./docs/ARCHITECTURE.md)
- [Environment Variables Guide](./docs/ENVIRONMENT.md)
- [Implementation Checklist](./docs/IMPLEMENTATION_CHECKLIST.md)

---

## Project Status

- **Phase 1 & Phase 2 (Direct Workspace Mode — No Login / No Cloud Storage):** Complete
- **Phase 3–5:** Scheduled next. See [`docs/IMPLEMENTATION_CHECKLIST.md`](./docs/IMPLEMENTATION_CHECKLIST.md).
