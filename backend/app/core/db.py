import json
import sqlite3
import uuid
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, Iterator, Optional

from app.core.config import get_settings


def utc_now() -> str:
    return datetime.now(timezone.utc).isoformat()


SCHEMA_SQL = """
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS organizations (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    plan_tier TEXT NOT NULL DEFAULT 'starter',
    max_monthly_ai_calls INTEGER NOT NULL DEFAULT 200,
    max_file_size_bytes INTEGER NOT NULL DEFAULT 15728640,
    is_active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS workspace_reviewers (
    id TEXT PRIMARY KEY,
    organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    display_name TEXT NOT NULL,
    email TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'reviewer' CHECK (role IN ('owner', 'admin', 'reviewer', 'member')),
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
    created_at TEXT NOT NULL,
    UNIQUE (organization_id, email)
);

CREATE TABLE IF NOT EXISTS documents (
    id TEXT PRIMARY KEY,
    organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    doc_category TEXT NOT NULL DEFAULT 'internal_policy',
    current_version_id TEXT NULL,
    is_deleted INTEGER NOT NULL DEFAULT 0,
    deleted_at TEXT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS document_versions (
    id TEXT PRIMARY KEY,
    document_id TEXT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
    organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    version_number INTEGER NOT NULL,
    file_name TEXT NOT NULL,
    file_type TEXT NOT NULL CHECK (file_type IN ('pdf', 'docx', 'txt')),
    file_size_bytes INTEGER NOT NULL,
    sha256_hash TEXT NOT NULL,
    processing_status TEXT NOT NULL DEFAULT 'pending' CHECK (processing_status IN ('pending', 'extracting', 'completed', 'failed')),
    extraction_error TEXT NULL,
    page_count INTEGER NULL,
    char_count INTEGER NOT NULL DEFAULT 0,
    uploaded_by_name TEXT NOT NULL DEFAULT 'Workspace User',
    created_at TEXT NOT NULL,
    UNIQUE (document_id, version_number)
);

CREATE TABLE IF NOT EXISTS extracted_sections (
    id TEXT PRIMARY KEY,
    document_version_id TEXT NOT NULL REFERENCES document_versions(id) ON DELETE CASCADE,
    organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    section_index INTEGER NOT NULL,
    section_heading TEXT NOT NULL DEFAULT '',
    clause_ref TEXT NOT NULL DEFAULT '',
    page_number INTEGER NULL,
    content TEXT NOT NULL,
    normalized_content TEXT NOT NULL,
    token_estimate INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    UNIQUE (document_version_id, section_index)
);

CREATE TABLE IF NOT EXISTS analyses (
    id TEXT PRIMARY KEY,
    organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    old_document_version_id TEXT NOT NULL REFERENCES document_versions(id) ON DELETE RESTRICT,
    new_document_version_id TEXT NOT NULL REFERENCES document_versions(id) ON DELETE RESTRICT,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
    ai_provider TEXT NOT NULL DEFAULT 'google_gemini',
    ai_model TEXT NOT NULL DEFAULT '',
    summary TEXT NOT NULL DEFAULT '',
    total_changes INTEGER NOT NULL DEFAULT 0,
    added_count INTEGER NOT NULL DEFAULT 0,
    removed_count INTEGER NOT NULL DEFAULT 0,
    modified_count INTEGER NOT NULL DEFAULT 0,
    affected_docs_count INTEGER NOT NULL DEFAULT 0,
    conflicts_count INTEGER NOT NULL DEFAULT 0,
    error_message TEXT NULL,
    disclaimer TEXT NOT NULL DEFAULT 'AI-generated analysis for decision support only. Not verified legal advice; requires qualified human review.',
    completed_at TEXT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS detected_changes (
    id TEXT PRIMARY KEY,
    analysis_id TEXT NOT NULL REFERENCES analyses(id) ON DELETE CASCADE,
    organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    change_code TEXT NOT NULL,
    change_type TEXT NOT NULL CHECK (change_type IN ('added', 'removed', 'modified')),
    old_text TEXT NULL,
    new_text TEXT NULL,
    simple_explanation TEXT NOT NULL,
    importance_level TEXT NOT NULL CHECK (importance_level IN ('critical', 'high', 'medium', 'low')),
    source_document_name TEXT NOT NULL,
    old_page_number INTEGER NULL,
    new_page_number INTEGER NULL,
    old_section_ref TEXT NULL,
    new_section_ref TEXT NULL,
    confidence_level TEXT NOT NULL CHECK (confidence_level IN ('high', 'medium', 'low', 'uncertain')),
    suggested_review_action TEXT NOT NULL,
    evidence_status TEXT NOT NULL DEFAULT 'verified_in_source',
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS affected_documents (
    id TEXT PRIMARY KEY,
    analysis_id TEXT NOT NULL REFERENCES analyses(id) ON DELETE CASCADE,
    detected_change_id TEXT NOT NULL REFERENCES detected_changes(id) ON DELETE CASCADE,
    organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    target_document_id TEXT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
    target_document_version_id TEXT NOT NULL REFERENCES document_versions(id) ON DELETE CASCADE,
    target_section_id TEXT NOT NULL REFERENCES extracted_sections(id) ON DELETE CASCADE,
    document_name TEXT NOT NULL,
    page_or_section_ref TEXT NOT NULL,
    original_text TEXT NOT NULL,
    related_changed_clause TEXT NOT NULL,
    explanation TEXT NOT NULL,
    confidence_level TEXT NOT NULL,
    recommended_review_action TEXT NOT NULL,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS conflicts (
    id TEXT PRIMARY KEY,
    analysis_id TEXT NOT NULL REFERENCES analyses(id) ON DELETE CASCADE,
    organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    detected_change_id TEXT NULL REFERENCES detected_changes(id) ON DELETE SET NULL,
    doc_a_version_id TEXT NOT NULL REFERENCES document_versions(id) ON DELETE CASCADE,
    doc_a_name TEXT NOT NULL,
    doc_a_ref TEXT NOT NULL,
    doc_a_passage TEXT NOT NULL,
    doc_b_version_id TEXT NOT NULL REFERENCES document_versions(id) ON DELETE CASCADE,
    doc_b_name TEXT NOT NULL,
    doc_b_ref TEXT NOT NULL,
    doc_b_passage TEXT NOT NULL,
    conflict_description TEXT NOT NULL,
    severity TEXT NOT NULL CHECK (severity IN ('high', 'medium', 'low')),
    resolution_status TEXT NOT NULL DEFAULT 'needs_review' CHECK (resolution_status IN ('needs_review', 'confirmed_conflict', 'not_a_conflict')),
    reviewed_by TEXT NULL,
    reviewed_at TEXT NULL,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS document_links (
    id TEXT PRIMARY KEY,
    organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    source_document_id TEXT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
    target_document_id TEXT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
    link_type TEXT NOT NULL CHECK (link_type IN ('impact_detected', 'conflict_detected', 'user_confirmed')),
    analysis_id TEXT NULL REFERENCES analyses(id) ON DELETE SET NULL,
    evidence_reason TEXT NOT NULL,
    is_user_confirmed INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS simulation_drafts (
    id TEXT PRIMARY KEY,
    organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    analysis_id TEXT NOT NULL REFERENCES analyses(id) ON DELETE CASCADE,
    source_change_id TEXT NULL REFERENCES detected_changes(id) ON DELETE SET NULL,
    target_document_version_id TEXT NOT NULL REFERENCES document_versions(id) ON DELETE CASCADE,
    original_clause TEXT NOT NULL,
    proposed_replacement TEXT NOT NULL,
    predicted_effects_json TEXT NOT NULL DEFAULT '[]',
    potential_conflicts_json TEXT NOT NULL DEFAULT '[]',
    status TEXT NOT NULL DEFAULT 'draft',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS review_tasks (
    id TEXT PRIMARY KEY,
    organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    analysis_id TEXT NOT NULL REFERENCES analyses(id) ON DELETE CASCADE,
    entity_type TEXT NOT NULL,
    entity_id TEXT NOT NULL,
    title TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'under_review', 'approved', 'rejected', 'resolved')),
    assigned_to_name TEXT NULL,
    decision_note TEXT NULL,
    decided_by_name TEXT NULL,
    decided_at TEXT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS comments (
    id TEXT PRIMARY KEY,
    organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    review_task_id TEXT NOT NULL REFERENCES review_tasks(id) ON DELETE CASCADE,
    author_name TEXT NOT NULL DEFAULT 'Reviewer',
    body TEXT NOT NULL,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS reports (
    id TEXT PRIMARY KEY,
    organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    analysis_id TEXT NOT NULL REFERENCES analyses(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    file_size_bytes INTEGER NOT NULL,
    pdf_bytes BLOB NULL,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS processing_jobs (
    id TEXT PRIMARY KEY,
    organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    job_type TEXT NOT NULL,
    target_id TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'running', 'completed', 'failed')),
    attempts INTEGER NOT NULL DEFAULT 0,
    error_code TEXT NULL,
    error_message TEXT NULL,
    started_at TEXT NULL,
    completed_at TEXT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS usage_records (
    id TEXT PRIMARY KEY,
    organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    analysis_id TEXT NULL REFERENCES analyses(id) ON DELETE SET NULL,
    usage_type TEXT NOT NULL,
    model_name TEXT NULL,
    input_tokens INTEGER NOT NULL DEFAULT 0,
    output_tokens INTEGER NOT NULL DEFAULT 0,
    estimated_cost_usd REAL NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'success' CHECK (status IN ('success', 'failed')),
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS audit_logs (
    id TEXT PRIMARY KEY,
    organization_id TEXT NULL REFERENCES organizations(id) ON DELETE SET NULL,
    actor_name TEXT NOT NULL,
    action TEXT NOT NULL,
    resource_type TEXT NOT NULL,
    resource_id TEXT NOT NULL,
    metadata_json TEXT NOT NULL DEFAULT '{}',
    created_at TEXT NOT NULL
);
"""


def _connect(db_path: Path) -> sqlite3.Connection:
    conn = sqlite3.connect(str(db_path), check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn


def init_db(db_path: Optional[Path] = None) -> None:
    path = db_path or get_settings().resolved_db_path
    conn = _connect(path)
    try:
        conn.executescript(SCHEMA_SQL)
        # Ensure at least one clean empty default workspace exists on fresh DB
        count = conn.execute("SELECT COUNT(*) FROM organizations").fetchone()[0]
        if count == 0:
            now = utc_now()
            org_id = str(uuid.uuid4())
            conn.execute(
                """
                INSERT INTO organizations (id, name, slug, plan_tier, max_monthly_ai_calls, max_file_size_bytes, is_active, created_at, updated_at)
                VALUES (?, ?, ?, 'starter', 200, 15728640, 1, ?, ?)
                """,
                (org_id, "Default Workspace", "default-workspace", now, now),
            )
        conn.commit()
    finally:
        conn.close()


@contextmanager
def get_db() -> Iterator[sqlite3.Connection]:
    path = get_settings().resolved_db_path
    init_db(path)
    conn = _connect(path)
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def write_audit_log(
    conn: sqlite3.Connection,
    *,
    organization_id: Optional[str],
    actor_name: str,
    action: str,
    resource_type: str,
    resource_id: str,
    metadata: Optional[Dict[str, Any]] = None,
) -> None:
    safe_metadata = dict(metadata or {})
    for sensitive_key in ("content", "text", "old_text", "new_text", "password", "token"):
        safe_metadata.pop(sensitive_key, None)
    conn.execute(
        """
        INSERT INTO audit_logs (id, organization_id, actor_name, action, resource_type, resource_id, metadata_json, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            str(uuid.uuid4()),
            organization_id,
            actor_name,
            action,
            resource_type,
            resource_id,
            json.dumps(safe_metadata),
            utc_now(),
        ),
    )
