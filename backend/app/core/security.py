import time
from collections import defaultdict, deque
from typing import Deque, Dict

from fastapi import Depends, Path, Request

from app.core.config import get_settings
from app.core.db import get_db
from app.core.errors import RuleChangeError


class SlidingWindowRateLimiter:
    def __init__(self) -> None:
        self._hits: Dict[str, Deque[float]] = defaultdict(deque)

    def check(self, key: str, limit_per_min: int) -> None:
        now = time.monotonic()
        cutoff = now - 60.0
        bucket = self._hits[key]
        while bucket and bucket[0] < cutoff:
            bucket.popleft()
        if len(bucket) >= limit_per_min:
            raise RuleChangeError(
                code="RATE_LIMIT_EXCEEDED",
                message="Too many requests. Please wait a moment and try again.",
                status_code=429,
            )
        bucket.append(now)


rate_limiter = SlidingWindowRateLimiter()


def enforce_rate_limit(request: Request) -> None:
    settings = get_settings()
    client_ip = request.client.host if request.client else "local"
    rate_limiter.check(client_ip, settings.rate_limit_requests_per_min)


def verify_org_exists(
    org_id: str = Path(...),
    _: None = Depends(enforce_rate_limit),
) -> str:
    with get_db() as conn:
        row = conn.execute(
            "SELECT id, is_active FROM organizations WHERE id = ?",
            (org_id,),
        ).fetchone()
    if not row:
        raise RuleChangeError("NOT_FOUND", "Workspace organization not found.", 404)
    if not row["is_active"]:
        raise RuleChangeError("FORBIDDEN", "This workspace is currently inactive.", 403)
    return org_id
