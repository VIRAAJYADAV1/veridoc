# RuleChange — Project Specification (`PROJECT_SPEC.md`)

**Tagline:** *Understand What Changed. Discover What It Affects.*
**Version:** 1.1.0-phase2
**Last Updated:** 2026-12-14
**Status:** Phase 2 Updated (Direct Workspace Mode — Login & Cloud Storage Removed)

---

## 1. Product Overview

**RuleChange** is a multi-workspace, AI-powered document intelligence and change impact management platform. Workspaces upload an old document version, a new document version, and related internal documents (handbooks, SOPs, agreements, policies). RuleChange extracts and normalizes text directly into SQLite (without cloud storage buckets or login gates), compares clauses, uses Gemini structured JSON analysis grounded strictly in extracted evidence, detects potentially affected internal documents and conflicts, visualizes evidence-backed document dependencies, supports draft-only impact simulation, manages human review workflows, and generates downloadable PDF impact reports.

### Core Non-Negotiable Principles
1. **No Legal Advice / No Fabricated Facts:** AI outputs are analytical aids requiring human review and never fabricate page numbers or citations.
2. **Fail-Honest Processing:** Failed uploads, corrupt files, empty extractions, or invalid AI JSON responses transition records to explicit `failed` states with actionable errors.
3. **Direct Workspace Access & No Cloud Storage:** Per user request, login/signup/auth gates and external cloud storage buckets are removed. Data persists locally in SQLite (`backend/data/rulechange.db`), and uploads are extracted directly on the backend.
4. **Server-Side AI Keys:** `GEMINI_API_KEY` lives exclusively on the FastAPI backend.
5. **Draft-Only Simulation & Version Preservation:** Document versions are immutable and never silently overwritten; simulations produce drafts only.

---

## 2. System Architecture Summary

- **Frontend (`frontend/`)**: Next.js (App Router), TypeScript, Tailwind CSS, Lucide Icons communicating directly with FastAPI REST APIs.
- **Backend (`backend/`)**: Python `3.12.10` + FastAPI, SQLite persistence (`backend/app/core/db.py`), PyMuPDF (`fitz`) + `python-docx` direct extraction, Google Gemini structured JSON API, and ReportLab PDF export.

---

## 3. Application Pages

- **Public:** Landing Page (`/`) with `Open Workspace` and `New Analysis` CTAs (zero fake testimonials, logos, or statistics); `/login`, `/signup`, `/forgot-password` redirect cleanly to `/dashboard`.
- **Workspace (`/(app)/*`):** `/dashboard`, `/analyses/new`, `/documents`, `/analyses/[id]/compare`, `/analyses/[id]/impact`, `/graph`, `/reviews`, `/reports`, `/settings`.
- **Admin Console (`/admin/*`):** `/admin`, `/admin/organizations`, `/admin/jobs`, `/admin/ai-usage`, `/admin/audit-logs` (`/admin/login`, `/admin/users`, `/admin/abuse` redirect cleanly to `/admin`).

---

## 4. Phased Execution Plan & Status

| Phase | Scope | Status |
|---|---|---|
| **Phase 1** | Environment inspection, architecture, `PROJECT_SPEC.md`, folder structure, schema, API contracts, checklist | **Completed** |
| **Phase 2** | Backend SQLite workspaces & reviewers, admin console, landing page, direct no-login/no-storage UI | **Completed** |
| **Phase 3** | Direct document upload (PDF/DOCX/TXT), text extraction & normalization, clause chunking, version history, deterministic comparison | **Pending** |
| **Phase 4** | Gemini AI structured analysis, affected-document detection, conflict detector, dependency graph, impact simulator | **Pending** |
| **Phase 5** | Review & approval workflow, PDF report generation, full security/isolation test suite & E2E verification | **Pending** |
