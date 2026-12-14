import json
from typing import Optional

from fastapi import APIRouter, Depends, Query

from app.core.db import get_db, utc_now, write_audit_log
from app.core.errors import RuleChangeError
from app.core.security import enforce_rate_limit
from app.schemas.phase2 import AdminOrgLimitsUpdate

router = APIRouter(prefix="/admin", tags=["admin"])


@router.get("/stats")
def admin_stats(_: None = Depends(enforce_rate_limit)) -> dict:
    with get_db() as conn:
        active_orgs = conn.execute(
            "SELECT COUNT(*) FROM organizations WHERE is_active = 1"
        ).fetchone()[0]
        total_reviewers = conn.execute(
            "SELECT COUNT(*) FROM workspace_reviewers WHERE status = 'active'"
        ).fetchone()[0]
        total_docs = conn.execute(
            "SELECT COUNT(*) FROM documents WHERE is_deleted = 0"
        ).fetchone()[0]
        total_analyses = conn.execute("SELECT COUNT(*) FROM analyses").fetchone()[0]
        failed_jobs = conn.execute(
            "SELECT COUNT(*) FROM processing_jobs WHERE status = 'failed'"
        ).fetchone()[0]
        ai_requests = conn.execute(
            """
            SELECT COUNT(*) FROM usage_records
            WHERE usage_type IN ('ai_comparison', 'ai_impact', 'ai_conflict')
            """
        ).fetchone()[0]
        total_tokens = conn.execute(
            "SELECT COALESCE(SUM(input_tokens + output_tokens), 0) FROM usage_records"
        ).fetchone()[0]

    return {
        "active_organizations": active_orgs,
        "total_reviewers": total_reviewers,
        "total_documents": total_docs,
        "total_analyses": total_analyses,
        "failed_processing_jobs": failed_jobs,
        "total_ai_requests": ai_requests,
        "total_ai_tokens": total_tokens,
    }


@router.get("/organizations")
def admin_list_organizations(_: None = Depends(enforce_rate_limit)) -> dict:
    with get_db() as conn:
        rows = conn.execute(
            "SELECT * FROM organizations ORDER BY created_at DESC LIMIT 200"
        ).fetchall()
    return {"organizations": [dict(r) for r in rows]}


@router.patch("/organizations/{org_id}/limits")
def admin_update_org_limits(
    org_id: str,
    payload: AdminOrgLimitsUpdate,
    _: None = Depends(enforce_rate_limit),
) -> dict:
    updates = payload.model_dump(exclude_none=True)
    if not updates:
        raise RuleChangeError("VALIDATION_ERROR", "Provide at least one limit field to update.", 422)
    if "is_active" in updates:
        updates["is_active"] = 1 if updates["is_active"] else 0
    updates["updated_at"] = utc_now()

    set_clause = ", ".join(f"{k} = ?" for k in updates.keys())
    params = list(updates.values()) + [org_id]

    with get_db() as conn:
        existing = conn.execute("SELECT id FROM organizations WHERE id = ?", (org_id,)).fetchone()
        if not existing:
            raise RuleChangeError("NOT_FOUND", "Organization not found.", 404)
        conn.execute(f"UPDATE organizations SET {set_clause} WHERE id = ?", params)
        write_audit_log(
            conn,
            organization_id=org_id,
            actor_name="Workspace Admin",
            action="admin.organization_limits_updated",
            resource_type="organization",
            resource_id=org_id,
            metadata=updates,
        )
        row = conn.execute("SELECT * FROM organizations WHERE id = ?", (org_id,)).fetchone()
    return {"organization": dict(row)}


@router.get("/jobs")
def admin_list_jobs(
    status: Optional[str] = Query(default=None),
    _: None = Depends(enforce_rate_limit),
) -> dict:
    with get_db() as conn:
        if status in ("queued", "running", "completed", "failed"):
            rows = conn.execute(
                "SELECT * FROM processing_jobs WHERE status = ? ORDER BY created_at DESC LIMIT 200",
                (status,),
            ).fetchall()
        else:
            rows = conn.execute(
                "SELECT * FROM processing_jobs ORDER BY created_at DESC LIMIT 200"
            ).fetchall()
    return {"jobs": [dict(r) for r in rows]}


@router.get("/ai-usage")
def admin_ai_usage(_: None = Depends(enforce_rate_limit)) -> dict:
    with get_db() as conn:
        rows = conn.execute(
            """
            SELECT * FROM usage_records
            WHERE usage_type IN ('ai_comparison', 'ai_impact', 'ai_conflict')
            ORDER BY created_at DESC LIMIT 200
            """
        ).fetchall()
    records = [dict(r) for r in rows]
    return {
        "summary": {
            "total_requests": len(records),
            "failed_requests": sum(1 for r in records if r["status"] == "failed"),
            "total_input_tokens": sum(int(r["input_tokens"] or 0) for r in records),
            "total_output_tokens": sum(int(r["output_tokens"] or 0) for r in records),
        },
        "records": records,
    }


@router.get("/audit-logs")
def admin_audit_logs(_: None = Depends(enforce_rate_limit)) -> dict:
    with get_db() as conn:
        rows = conn.execute(
            "SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 200"
        ).fetchall()
    logs = []
    for r in rows:
        item = dict(r)
        item["metadata"] = json.loads(item.pop("metadata_json", "{}") or "{}")
        logs.append(item)
    return {"audit_logs": logs}
