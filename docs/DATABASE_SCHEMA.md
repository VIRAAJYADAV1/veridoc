# RuleChange — Database Schema Documentation

All migrations live in [`supabase/migrations/`](../supabase/migrations/).

## Entity Relationship Overview

```mermaid
erDiagram
    profiles ||--o{ organization_members : "belongs to"
    organizations ||--o{ organization_members : "has"
    organizations ||--o{ documents : "owns"
    documents ||--o{ document_versions : "versions"
    document_versions ||--o{ extracted_sections : "segments"
    organizations ||--o{ analyses : "runs"
    analyses ||--o{ detected_changes : "produces"
    detected_changes ||--o{ affected_documents : "impacts"
    detected_changes ||--o{ conflicts : "triggers"
    organizations ||--o{ document_links : "connects"
    analyses ||--o{ simulation_drafts : "simulates"
    organizations ||--o{ review_tasks : "tracks"
    review_tasks ||--o{ comments : "discusses"
    analyses ||--o{ reports : "exports"
    organizations ||--o{ processing_jobs : "queues"
    organizations ||--o{ usage_records : "meters"
    organizations ||--o{ audit_logs : "audits"
    organizations ||--o{ abuse_reports : "reports"
```

---

## Tables Summary

| # | Table | Purpose | Tenant Isolated (`organization_id`) |
|---|---|---|---|
| 1 | `profiles` | User profile synced with `auth.users`, `platform_role` (`user` / `super_admin`), `account_status` (`active` / `suspended`) | User-scoped + Admin |
| 2 | `organizations` | Tenant workspaces, plan tiers, storage & monthly AI limits | Org-scoped |
| 3 | `organization_members` | Maps users to organizations with roles (`owner`, `admin`, `reviewer`, `member`) | Yes |
| 4 | `documents` | Logical document entity (`title`, `doc_category`, `current_version_id`, soft-delete metadata) | Yes |
| 5 | `document_versions` | Immutable uploaded file versions (`version_number`, `file_type`, `storage_path`, `sha256_hash`, `processing_status`) | Yes |
| 6 | `extracted_sections` | Normalized clause/section chunks with `page_number` (nullable), `clause_ref`, and `search_tsv` (`tsvector`) | Yes |
| 7 | `analyses` | Comparison & impact analysis runs linking `old_document_version_id` and `new_document_version_id` | Yes |
| 8 | `detected_changes` | Clause-level additions, removals, modifications with explanation, citations, confidence, and evidence status | Yes |
| 9 | `affected_documents` | Evidence-grounded passages in internal library documents potentially affected by a change | Yes |
| 10 | `conflicts` | Cross-document contradictions showing both verbatim passages and human resolution status | Yes |
| 11 | `document_links` | Dependency graph edges backed by detected impact/conflict evidence or user confirmation | Yes |
| 12 | `simulation_drafts` | Draft-only proposed replacement clauses and predicted downstream effects | Yes |
| 13 | `review_tasks` | Human review workflow items (`pending`, `under_review`, `approved`, `rejected`, `resolved`) | Yes |
| 14 | `comments` | Discussion comments attached to `review_tasks` | Yes |
| 15 | `reports` | Metadata and storage path for generated PDF impact reports | Yes |
| 16 | `processing_jobs` | Job tracking for extraction, AI analysis, and report generation with error details | Yes |
| 17 | `usage_records` | Metered AI calls, tokens, and storage byte deltas per organization | Yes |
| 18 | `audit_logs` | Immutable action trail (metadata only, never raw document text) | Nullable (Org or Platform) |
| 19 | `abuse_reports` | User-submitted or system-flagged abuse reports managed by Super Admin | Nullable (Org or Platform) |

---

## Security & Integrity Constraints

1. **No Silent Version Replacement:** `document_versions` enforces `UNIQUE (document_id, version_number)`. Uploading a new version creates a new row and updates `documents.current_version_id`.
2. **No Privilege Escalation:** A `BEFORE UPDATE` trigger on `profiles` blocks non-service-role sessions from changing `platform_role` or `account_status`.
3. **Full-Text Search Index:** `extracted_sections.search_tsv` is a `GENERATED ALWAYS AS ... STORED` `tsvector` indexed with GIN for fast organization-scoped retrieval.
4. **Immutable Audit Logs:** `audit_logs` permits `INSERT` (via backend/service or authenticated user trigger) and `SELECT` (org admins for their org; super admins globally) with no `UPDATE` or `DELETE` policies.
5. **Private Storage Buckets:** Both `documents` and `reports` buckets are `public = false` and require signed URLs or authenticated RLS path checks scoped by `<organization_id>/...`.
