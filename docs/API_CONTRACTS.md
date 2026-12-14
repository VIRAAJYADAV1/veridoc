# RuleChange — REST API Contracts (`/api/v1`)

**Base URL:** `http://localhost:8000/api/v1` (configurable via `NEXT_PUBLIC_API_BASE_URL`)
**Authentication:** `Authorization: Bearer <supabase_access_token>` (except `/health`)
**Content-Type:** `application/json` (except file upload `multipart/form-data` and PDF download `application/pdf`)

---

## Standard Error Envelope

All `4xx` / `5xx` responses return a consistent JSON structure:

```json
{
  "error": {
    "code": "VALIDATION_ERROR | UNAUTHORIZED | FORBIDDEN | NOT_FOUND | UNSUPPORTED_FILE | FILE_TOO_LARGE | EMPTY_DOCUMENT | EXTRACTION_FAILED | AI_SERVICE_ERROR | INVALID_AI_OUTPUT | RATE_LIMIT_EXCEEDED | QUOTA_EXCEEDED | REPORT_FAILED | DATABASE_ERROR",
    "message": "Clear, human-readable error message without exposing secrets or raw stack traces.",
    "details": {}
  }
}
```

---

## 1. Health & Session

### `GET /api/v1/health`
- **Auth:** Public
- **Response (`200`):**
```json
{
  "status": "ok",
  "services": {
    "database": "configured | unconfigured | error",
    "storage": "configured | unconfigured | error",
    "ai_gemini": "configured | unconfigured"
  }
}
```

### `GET /api/v1/auth/me`
- **Auth:** Authenticated user
- **Response (`200`):** Profile, `platform_role`, `account_status`, and list of organization memberships.

### `PATCH /api/v1/settings/profile`
- **Auth:** Authenticated user
- **Body:** `{ "full_name": "string", "default_org_id": "uuid | null" }`
- **Response (`200`):** Updated profile (never accepts `platform_role` or `account_status`).

---

## 2. Organizations & Members

### `GET /api/v1/organizations`
- Lists organizations the current user belongs to, including their role and current usage vs limits.

### `POST /api/v1/organizations`
- **Body:** `{ "name": "Acme Corp" }`
- **Behavior:** Creates organization, adds creator as `owner` in `organization_members`, sets `default_org_id` if unset, logs audit event.

### `GET /api/v1/organizations/{org_id}`
- **Auth:** Org member
- **Response (`200`):** Organization metadata, limits, storage used, monthly AI usage, member list.

### `POST /api/v1/organizations/{org_id}/members`
- **Auth:** Org `owner` or `admin`
- **Body:** `{ "email": "user@company.com", "role": "reviewer | member | admin" }`

### `PATCH /api/v1/organizations/{org_id}/members/{member_id}`
- **Auth:** Org `owner` or `admin`
- **Body:** `{ "role": "admin | reviewer | member" }`

### `GET /api/v1/organizations/{org_id}/dashboard`
- **Auth:** Org member
- **Response (`200`):** Real aggregate counts from DB: `total_documents`, `total_analyses`, `pending_reviews`, `open_conflicts`, `failed_jobs`, `recent_analyses[]`, `recent_jobs[]`.

---

## 3. Documents & Version History

### `GET /api/v1/orgs/{org_id}/documents`
- **Query Params:** `category?`, `search?`, `include_deleted?=false`
- **Response (`200`):** List of documents with current version metadata (`version_number`, `processing_status`, `page_count`, `file_size_bytes`).

### `POST /api/v1/orgs/{org_id}/documents/upload`
- **Auth:** Org member (non-suspended)
- **Content-Type:** `multipart/form-data`
- **Fields:**
  - `file`: Binary (`PDF`, `DOCX`, `TXT`; max org limit, default 15 MB)
  - `title`: string (optional, defaults to filename)
  - `doc_category`: `old_policy | new_policy | internal_policy | sop | handbook | contract | other`
  - `document_id`: uuid (optional — if provided, creates a new immutable version under that existing document instead of creating a new document)
- **Response (`201`):** Document + newly created `document_version` + `processing_job` + extracted section count (or explicit `422` / `processing_status: failed` error if extraction fails or file is empty).

### `GET /api/v1/orgs/{org_id}/documents/{document_id}`
- **Response (`200`):** Document metadata, complete `versions[]` history (uploader, upload date, status, comparison history), and extracted sections preview for active version.

### `GET /api/v1/orgs/{org_id}/documents/{document_id}/versions/{version_id}/sections`
- **Query Params:** `page?`, `q?`
- **Response (`200`):** Extracted sections with `section_index`, `section_heading`, `clause_ref`, `page_number`, `content`.

### `DELETE /api/v1/orgs/{org_id}/documents/{document_id}`
- **Auth:** Org `owner`, `admin`, or uploader
- **Behavior:** Removes files from Supabase Storage, marks document soft-deleted (or hard deletes when unreferenced by active audits), updates storage accounting, records audit log.

---

## 4. Analyses, Comparison, Impact & Conflicts

### `POST /api/v1/orgs/{org_id}/analyses`
- **Auth:** Org member
- **Body:**
```json
{
  "title": "HR Policy Q4 Revision Impact",
  "old_document_version_id": "uuid",
  "new_document_version_id": "uuid",
  "related_document_version_ids": ["uuid"]
}
```
- **Behavior:**
  1. Verifies all versions belong to `org_id` and have `processing_status == 'completed'`.
  2. Checks monthly AI quota.
  3. Runs deterministic section diffing -> Gemini structured change analysis -> Pydantic validation -> retrieval-grounded affected document detection -> conflict detection -> dependency link creation.
  4. Persists `analyses`, `detected_changes`, `affected_documents`, `conflicts`, `document_links`, `usage_records`, and `processing_jobs`.
  5. On AI failure or invalid JSON, marks analysis & job as `failed` and returns `502` with clear message.

### `GET /api/v1/orgs/{org_id}/analyses`
- Lists all analyses for the organization.

### `GET /api/v1/orgs/{org_id}/analyses/{analysis_id}`
- Full analysis header, summary, AI limitations disclaimer, counts, and status.

### `GET /api/v1/orgs/{org_id}/analyses/{analysis_id}/changes`
- **Query Params:** `change_type?`, `importance?`
- **Response (`200`):** List of `detected_changes` matching the validated schema:
  - `id`, `change_code`, `change_type`, `old_text`, `new_text`, `simple_explanation`, `importance_level`, `source_document_name`, `old_page_number`, `new_page_number`, `old_section_ref`, `new_section_ref`, `confidence_level`, `suggested_review_action`, `evidence_status`.

### `GET /api/v1/orgs/{org_id}/analyses/{analysis_id}/impact`
- **Response (`200`):** List of `affected_documents` with `document_name`, `page_or_section_ref`, `original_text`, `related_changed_clause`, `explanation`, `confidence_level`, `recommended_review_action`.

### `GET /api/v1/orgs/{org_id}/analyses/{analysis_id}/conflicts`
- **Response (`200`):** List of `conflicts` with `doc_a_*`, `doc_b_*`, `conflict_description`, `severity`, `resolution_status`.

### `PATCH /api/v1/orgs/{org_id}/conflicts/{conflict_id}`
- **Body:** `{ "resolution_status": "confirmed_conflict | not_a_conflict | needs_review" }`
- **Behavior:** Updates status, records reviewer & timestamp, writes `audit_logs`.

---

## 5. Document Dependency Graph

### `GET /api/v1/orgs/{org_id}/graph`
- **Query Params:** `analysis_id?`
- **Response (`200`):**
```json
{
  "nodes": [
    { "id": "doc_uuid", "title": "HR Policy", "doc_category": "new_policy", "affected_count": 3, "conflict_count": 1 }
  ],
  "edges": [
    { "id": "link_uuid", "source": "doc_uuid_1", "target": "doc_uuid_2", "link_type": "impact_detected", "evidence_reason": "...", "is_user_confirmed": false, "analysis_id": "uuid" }
  ]
}
```

### `POST /api/v1/orgs/{org_id}/graph/links`
- **Body:** `{ "source_document_id": "uuid", "target_document_id": "uuid", "evidence_reason": "string" }`
- **Behavior:** Creates a `user_confirmed` dependency link.

### `DELETE /api/v1/orgs/{org_id}/graph/links/{link_id}`
- Deletes a user-confirmed link.

---

## 6. Change Impact Simulator (Draft-Only)

### `POST /api/v1/orgs/{org_id}/analyses/{analysis_id}/simulate`
- **Body:**
```json
{
  "source_change_id": "uuid | null",
  "target_document_version_id": "uuid",
  "original_clause": "string",
  "proposed_replacement": "string"
}
```
- **Behavior:** Evaluates downstream effects and potential conflicts against org library passages using retrieval + Gemini, persists a **draft** in `simulation_drafts` (never modifies original documents), and returns the draft.

### `GET /api/v1/orgs/{org_id}/analyses/{analysis_id}/simulations`
- Lists saved simulation drafts for the analysis.

---

## 7. Review & Approval Workflow

### `GET /api/v1/orgs/{org_id}/reviews`
- **Query Params:** `status?`, `assigned_to?`, `analysis_id?`
- Lists `review_tasks` with linked entity summary and comment count.

### `POST /api/v1/orgs/{org_id}/reviews`
- Creates a review task for a `detected_change`, `affected_document`, `conflict`, or `simulation_draft`.

### `PATCH /api/v1/orgs/{org_id}/reviews/{review_id}`
- **Body:** `{ "status?": "pending | under_review | approved | rejected | resolved", "assigned_to?": "uuid | null", "decision_note?": "string" }`
- **Behavior:** Validates workflow transition, updates decision metadata, records `audit_logs`.

### `GET /api/v1/orgs/{org_id}/reviews/{review_id}/comments`
### `POST /api/v1/orgs/{org_id}/reviews/{review_id}/comments`
- **Body:** `{ "body": "string" }`

### `GET /api/v1/orgs/{org_id}/audit-logs`
- **Auth:** Org `owner` or `admin`
- Lists org-scoped action history for review/document traceability.

---

## 8. PDF Reports

### `POST /api/v1/orgs/{org_id}/analyses/{analysis_id}/reports`
- **Behavior:** Reads stored `analyses`, `detected_changes`, `affected_documents`, `conflicts`, `review_tasks`, and `organizations` from DB; builds PDF covering all 12 required report sections; uploads PDF to private `reports` bucket; persists row in `reports`.

### `GET /api/v1/orgs/{org_id}/reports`
- Lists generated reports for the organization.

### `GET /api/v1/orgs/{org_id}/reports/{report_id}/download`
- Streams PDF or returns a short-lived signed download URL after verifying org membership.

---

## 9. Super Admin Endpoints (`/api/v1/admin/*`)

**Authorization:** Strict backend check: `profiles.platform_role == 'super_admin'` AND `profiles.account_status == 'active'`. Returns `403 Forbidden` for any normal user.

- `GET /api/v1/admin/stats` — Total registered users, active orgs, total docs, total analyses, failed processing jobs, AI usage totals, total storage bytes.
- `GET /api/v1/admin/users?q=&status=` — Search users, view status and org memberships.
- `PATCH /api/v1/admin/users/{user_id}/status` — Body: `{ "account_status": "active | suspended", "reason": "string" }` (writes audit log; prevents self-suspension).
- `GET /api/v1/admin/organizations` — View organizations and current usage vs limits.
- `PATCH /api/v1/admin/organizations/{org_id}/limits` — Body: `{ "max_storage_bytes?": int, "max_monthly_ai_calls?": int, "max_file_size_bytes?": int, "plan_tier?": "string" }`.
- `GET /api/v1/admin/jobs?status=` — Monitor processing jobs and inspect failed job error details.
- `GET /api/v1/admin/ai-usage` — AI request totals, token consumption, success vs failure breakdown.
- `GET /api/v1/admin/abuse-reports?status=` — List abuse reports.
- `PATCH /api/v1/admin/abuse-reports/{report_id}` — Update abuse report status and admin notes.
- `GET /api/v1/admin/audit-logs` — View system-wide audit logs.
