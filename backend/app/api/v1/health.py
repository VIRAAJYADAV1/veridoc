from fastapi import APIRouter

from app.core.config import get_settings
from app.core.db import get_db
from app.schemas.phase2 import HealthResponse, ServiceHealth

router = APIRouter(tags=["health"])


@router.get("/health", response_model=HealthResponse)
def health_check() -> HealthResponse:
    settings = get_settings()
    db_status = "configured"
    try:
        with get_db() as conn:
            conn.execute("SELECT 1").fetchone()
    except Exception:
        db_status = "error"

    ai_status = "configured" if settings.gemini_configured else "unconfigured"
    return HealthResponse(
        status="ok",
        auth_mode="disabled_direct_workspace",
        storage_mode="disabled_direct_extraction",
        services=ServiceHealth(
            database=db_status,
            ai_gemini=ai_status,
        ),
    )
