# RuleChange — Implementation Checklist

## Phase 1: Architecture & Foundation (Current)
- [x] Inspect local development environment (OS, Node v26.13.1, npm 11.20.0; noted Python 3.11+ needed for Phase 2)
- [x] Create project directory structure (`frontend/`, `backend/`, `supabase/`, `docs/`)
- [x] Create `PROJECT_SPEC.md` and `README.md`
- [x] Document system architecture (`docs/ARCHITECTURE.md`)
- [x] Define complete relational schema & RLS/Storage migrations (`supabase/migrations/0001`–`0003`)
- [x] Document database schema (`docs/DATABASE_SCHEMA.md`)
- [x] Define REST API contracts & error envelope (`docs/API_CONTRACTS.md`)
- [x] Document environment variables & `.env.example` templates (`docs/ENVIRONMENT.md`)

## Phase 2: Core Platform, Auth, Orgs, Dashboard & Admin Panel
- [x] Install Python 3.12 runtime and initialize `backend/` virtual environment + FastAPI skeleton
- [x] Initialize `frontend/` Next.js + TypeScript + Tailwind CSS + Lucide Icons
- [x] Implement Supabase JWT verification, RBAC dependencies, rate limiting, and error handling
- [x] Build Auth pages: Sign Up (`/signup`), Login (`/login`), Forgot Password (`/forgot-password`)
- [x] Build Landing Page (`/`) with all 9 required sections and real CTAs (no fake testimonials/logos)
- [x] Build Organization workspace creation, switching, and member management
- [x] Build User Dashboard (`/dashboard`) and Account Settings (`/settings`) wired to real DB endpoints
- [x] Build separate Super Admin login (`/admin/login`) & Admin Panel (`/admin/*`) + `bootstrap_super_admin.py`
- [x] Write & pass Phase 2 backend RBAC & cross-org isolation tests (`10 passed` in `pytest`) and frontend `typecheck` / `next build`

## Phase 3: Document Upload, Extraction & Comparison
- [ ] Build private Supabase Storage upload/download/delete service with extension, MIME/magic-byte & size validation
- [ ] Build PyMuPDF (PDF), `python-docx` (DOCX), and UTF-8 (TXT) extraction + normalization service
- [ ] Build clause/section splitter preserving exact page numbers (where available) and headings
- [ ] Track `processing_jobs` and immutable `document_versions` (fail honestly on empty/corrupt files)
- [ ] Build deterministic diff engine aligning Old vs New sections
- [ ] Build Document Library (`/documents`) with version history & delete flow
- [ ] Write & pass Phase 3 extraction, version history & diff tests

## Phase 4: Gemini AI Analysis, Impact, Conflicts, Graph & Simulator
- [ ] Build Gemini structured JSON client + strict Pydantic validation & citation verification
- [ ] Build New Analysis (`/analyses/new`) and Document Comparison (`/analyses/[id]/compare`) pages
- [ ] Build retrieval-grounded Affected Document Detection (`extracted_sections` FTS + Gemini verification)
- [ ] Build Conflict Detector + user resolution toggles (`confirmed_conflict`, `not_a_conflict`, `needs_review`)
- [ ] Build Impact Analysis (`/analyses/[id]/impact`) & draft-only Change Impact Simulator
- [ ] Build interactive Document Dependency Graph (`/graph`) with evidence-backed & user-confirmed links
- [ ] Write & pass Phase 4 AI schema validation, hallucination guard & retrieval tests

## Phase 5: Review Workflow, PDF Reports, Security & Final Verification
- [ ] Build Review & Approval workflow (`/reviews`) with status transitions, assignees, comments & audit trail
- [ ] Build ReportLab PDF report generator covering all 12 required sections from stored DB records
- [ ] Build Reports page (`/reports`) with generate & secure download flows
- [ ] Complete end-to-end automated test suite covering all 16 user/admin journeys from Section 21
- [ ] Final audit of security requirements, error states, empty/loading states, `PROJECT_SPEC.md` and `README.md`
