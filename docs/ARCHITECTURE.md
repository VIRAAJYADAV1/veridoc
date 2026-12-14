# RuleChange — System Architecture

## 1. High-Level Architecture (Direct Workspace Mode)

```mermaid
flowchart LR
    U["User Browser (Next.js App Router)"] -->|"Direct Workspace Access"| FE["Next.js Frontend"]
    FE -->|"REST API (/api/v1/*)"| BE["FastAPI Backend"]
    BE -->|"Read/Write Relational Data"| DB["SQLite Database (backend/data/rulechange.db)"]
    BE -->|"Direct Stream Extraction (No Cloud Storage)"| EXT["PyMuPDF / python-docx / UTF-8"]
    BE -->|"Structured JSON Requests"| GM["Google Gemini API"]
    BE -->|"Generate PDF"| PDF["ReportLab PDF Engine"]
```

---

## 2. Architectural Decisions

### 2.1 Direct Workspace Access (No Login Gate)
- Per user direction, authentication/login/signup flows have been removed.
- Users enter `/dashboard` and `/admin` directly and manage multiple isolated organization workspaces via `organization_id`.
- Sliding-window rate limiting and strict Pydantic input validation remain active on all FastAPI routes.

### 2.2 Direct Document Upload & Extraction (No Cloud Storage Bucket)
- Uploaded `PDF`, `DOCX`, and `TXT` files are validated by extension, magic bytes, and size limit (`MAX_UPLOAD_SIZE_MB`) directly in FastAPI.
- Text and page/section metadata are extracted immediately in memory using `PyMuPDF`, `python-docx`, and UTF-8 decoding and stored as normalized `extracted_sections` in SQLite—without storing raw uploaded files in external cloud storage buckets.
- Failed, corrupt, or empty files transition `document_versions` and `processing_jobs` explicitly to `failed` with actionable errors.

### 2.3 AI Document Comparison & Impact Pipeline (Phases 3–5)
1. Deterministic section alignment (`difflib`) across `extracted_sections`.
2. Gemini structured JSON output validated by Pydantic v2 (no fabricated page numbers).
3. SQLite retrieval across active workspace sections for Affected Document Detection & Conflict Detection.
4. Evidence-backed Dependency Graph (`document_links`) and draft-only Change Impact Simulator (`simulation_drafts`).
5. Review & Approval workflow (`review_tasks`, `comments`, `audit_logs`) and ReportLab PDF report generation.
