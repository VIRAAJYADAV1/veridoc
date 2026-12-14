import json
import re
import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends

from app.core.db import get_db, utc_now, write_audit_log
from app.core.errors import RuleChangeError
from app.core.security import enforce_rate_limit, verify_org_exists
from app.schemas.phase2 import OrgCreate, OrgUpdate, ReviewerAdd, ReviewerRoleUpdate

router = APIRouter(tags=["organizations"])


def _slugify(name: str) -> str:
    base = re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-") or "workspace"
    return f"{base[:40]}-{uuid.uuid4().hex[:6]}"


@router.get("/organizations")
def list_organizations(_: None = Depends(enforce_rate_limit)) -> dict:
    with get_db() as conn:
        rows = conn.execute(
            "SELECT * FROM organizations ORDER BY created_at ASC"
        ).fetchall()
    return {"organizations": [dict(r) for r in rows]}


@router.post("/organizations", status_code=201)
def create_organization(
    payload: OrgCreate,
    _: None = Depends(enforce_rate_limit),
) -> dict:
    org_id = str(uuid.uuid4())
    now = utc_now()
    name = payload.name.strip()
    slug = _slugify(name)
    with get_db() as conn:
        conn.execute(
            """
            INSERT INTO organizations (id, name, slug, plan_tier, max_monthly_ai_calls, max_file_size_bytes, is_active, created_at, updated_at)
            VALUES (?, ?, ?, 'starter', 200, 15728640, 1, ?, ?)
            """,
            (org_id, name, slug, now, now),
        )
        write_audit_log(
            conn,
            organization_id=org_id,
            actor_name="Workspace User",
            action="organization.created",
            resource_type="organization",
            resource_id=org_id,
            metadata={"name": name},
        )
        row = conn.execute("SELECT * FROM organizations WHERE id = ?", (org_id,)).fetchone()
    return {"organization": dict(row)}


@router.get("/organizations/{org_id}")
def get_organization(org_id: str = Depends(verify_org_exists)) -> dict:
    month_start = datetime.now(timezone.utc).replace(
        day=1, hour=0, minute=0, second=0, microsecond=0
    ).isoformat()
    with get_db() as conn:
        org = conn.execute("SELECT * FROM organizations WHERE id = ?", (org_id,)).fetchone()
        reviewers = conn.execute(
            "SELECT * FROM workspace_reviewers WHERE organization_id = ? ORDER BY created_at ASC",
            (org_id,),
        ).fetchall()
        ai_calls = conn.execute(
            """
            SELECT COUNT(*) FROM usage_records
            WHERE organization_id = ?
              AND usage_type IN ('ai_comparison', 'ai_impact', 'ai_conflict')
              AND created_at >= ?
            """,
            (org_id, month_start),
        ).fetchone()[0]
    return {
        "organization": dict(org),
        "usage": {"monthly_ai_calls": ai_calls},
        "reviewers": [dict(r) for r in reviewers],
    }


@router.patch("/organizations/{org_id}")
def update_organization(
    payload: OrgUpdate,
    org_id: str = Depends(verify_org_exists),
) -> dict:
    name = payload.name.strip()
    now = utc_now()
    with get_db() as conn:
        conn.execute(
            "UPDATE organizations SET name = ?, updated_at = ? WHERE id = ?",
            (name, now, org_id),
        )
        write_audit_log(
            conn,
            organization_id=org_id,
            actor_name="Workspace User",
            action="organization.renamed",
            resource_type="organization",
            resource_id=org_id,
            metadata={"name": name},
        )
        row = conn.execute("SELECT * FROM organizations WHERE id = ?", (org_id,)).fetchone()
    return {"organization": dict(row)}


@router.post("/organizations/{org_id}/reviewers", status_code=201)
def add_reviewer(
    payload: ReviewerAdd,
    org_id: str = Depends(verify_org_exists),
) -> dict:
    rev_id = str(uuid.uuid4())
    now = utc_now()
    with get_db() as conn:
        existing = conn.execute(
            "SELECT id FROM workspace_reviewers WHERE organization_id = ? AND lower(email) = lower(?)",
            (org_id, payload.email.strip()),
        ).fetchone()
        if existing:
            raise RuleChangeError("CONFLICT", "A reviewer with that email already exists in this workspace.", 409)
        conn.execute(
            """
            INSERT INTO workspace_reviewers (id, organization_id, display_name, email, role, status, created_at)
            VALUES (?, ?, ?, ?, ?, 'active', ?)
            """,
            (rev_id, org_id, payload.display_name.strip(), payload.email.strip(), payload.role, now),
        )
        write_audit_log(
            conn,
            organization_id=org_id,
            actor_name="Workspace User",
            action="workspace.reviewer_added",
            resource_type="workspace_reviewer",
            resource_id=rev_id,
            metadata={"role": payload.role},
        )
        row = conn.execute("SELECT * FROM workspace_reviewers WHERE id = ?", (rev_id,)).fetchone()
    return {"reviewer": dict(row)}


@router.patch("/organizations/{org_id}/reviewers/{reviewer_id}")
def update_reviewer_role(
    reviewer_id: str,
    payload: ReviewerRoleUpdate,
    org_id: str = Depends(verify_org_exists),
) -> dict:
    with get_db() as conn:
        existing = conn.execute(
            "SELECT * FROM workspace_reviewers WHERE id = ? AND organization_id = ?",
            (reviewer_id, org_id),
        ).fetchone()
        if not existing:
            raise RuleChangeError("NOT_FOUND", "Reviewer not found in this workspace.", 404)
        conn.execute(
            "UPDATE workspace_reviewers SET role = ? WHERE id = ? AND organization_id = ?",
            (payload.role, reviewer_id, org_id),
        )
        row = conn.execute("SELECT * FROM workspace_reviewers WHERE id = ?", (reviewer_id,)).fetchone()
    return {"reviewer": dict(row)}


@router.delete("/organizations/{org_id}/reviewers/{reviewer_id}")
def remove_reviewer(
    reviewer_id: str,
    org_id: str = Depends(verify_org_exists),
) -> dict:
    with get_db() as conn:
        existing = conn.execute(
            "SELECT * FROM workspace_reviewers WHERE id = ? AND organization_id = ?",
            (reviewer_id, org_id),
        ).fetchone()
        if not existing:
            raise RuleChangeError("NOT_FOUND", "Reviewer not found in this workspace.", 404)
        conn.execute(
            "DELETE FROM workspace_reviewers WHERE id = ? AND organization_id = ?",
            (reviewer_id, org_id),
        )
        write_audit_log(
            conn,
            organization_id=org_id,
            actor_name="Workspace User",
            action="workspace.reviewer_removed",
            resource_type="workspace_reviewer",
            resource_id=reviewer_id,
        )
    return {"removed": True, "reviewer_id": reviewer_id}


@router.get("/organizations/{org_id}/dashboard")
def get_org_dashboard(org_id: str = Depends(verify_org_exists)) -> dict:
    with get_db() as conn:
        total_documents = conn.execute(
            "SELECT COUNT(*) FROM documents WHERE organization_id = ? AND is_deleted = 0",
            (org_id,),
        ).fetchone()[0]
        total_analyses = conn.execute(
            "SELECT COUNT(*) FROM analyses WHERE organization_id = ?",
            (org_id,),
        ).fetchone()[0]
        pending_reviews = conn.execute(
            "SELECT COUNT(*) FROM review_tasks WHERE organization_id = ? AND status IN ('pending', 'under_review')",
            (org_id,),
        ).fetchone()[0]
        open_conflicts = conn.execute(
            "SELECT COUNT(*) FROM conflicts WHERE organization_id = ? AND resolution_status = 'needs_review'",
            (org_id,),
        ).fetchone()[0]
        failed_jobs_count = conn.execute(
            "SELECT COUNT(*) FROM processing_jobs WHERE organization_id = ? AND status = 'failed'",
            (org_id,),
        ).fetchone()[0]

        recent_analyses = [
            dict(r)
            for r in conn.execute(
                """
                SELECT id, title, status, total_changes, affected_docs_count, conflicts_count, created_at
                FROM analyses WHERE organization_id = ? ORDER BY created_at DESC LIMIT 5
                """,
                (org_id,),
            ).fetchall()
        ]
        recent_jobs = [
            dict(r)
            for r in conn.execute(
                """
                SELECT id, job_type, status, error_code, error_message, created_at
                FROM processing_jobs WHERE organization_id = ? ORDER BY created_at DESC LIMIT 5
                """,
                (org_id,),
            ).fetchall()
        ]
        failed_jobs = [
            dict(r)
            for r in conn.execute(
                """
                SELECT id, job_type, error_code, error_message, created_at
                FROM processing_jobs WHERE organization_id = ? AND status = 'failed'
                ORDER BY created_at DESC LIMIT 5
                """,
                (org_id,),
            ).fetchall()
        ]

    return {
        "organization_id": org_id,
        "metrics": {
            "total_documents": total_documents,
            "total_analyses": total_analyses,
            "pending_reviews": pending_reviews,
            "open_conflicts": open_conflicts,
            "failed_jobs": failed_jobs_count,
        },
        "recent_analyses": recent_analyses,
        "recent_jobs": recent_jobs,
        "failed_jobs": failed_jobs,
    }


@router.get("/organizations/{org_id}/audit-logs")
def get_org_audit_logs(org_id: str = Depends(verify_org_exists)) -> dict:
    with get_db() as conn:
        rows = conn.execute(
            "SELECT * FROM audit_logs WHERE organization_id = ? ORDER BY created_at DESC LIMIT 100",
            (org_id,),
        ).fetchall()
    logs = []
    for r in rows:
        item = dict(r)
        item["metadata"] = json.loads(item.pop("metadata_json", "{}") or "{}")
        logs.append(item)
    return {"audit_logs": logs}
