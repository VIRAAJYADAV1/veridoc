from pathlib import Path
import pytest
from fastapi.testclient import TestClient

from app.core import security
from app.core.config import Settings, get_settings
from app.core.db import init_db
from app.main import create_app


@pytest.fixture
def client(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> TestClient:
    db_file = tmp_path / "test_rulechange.db"
    test_settings = Settings(
        ENVIRONMENT="test",
        DATABASE_PATH=str(db_file),
        GEMINI_API_KEY="",
    )
    get_settings.cache_clear()
    monkeypatch.setattr("app.core.config.get_settings", lambda: test_settings)
    monkeypatch.setattr("app.core.db.get_settings", lambda: test_settings)
    monkeypatch.setattr("app.core.security.get_settings", lambda: test_settings)
    monkeypatch.setattr("app.api.v1.health.get_settings", lambda: test_settings)
    security.rate_limiter._hits.clear()

    init_db(db_file)
    with TestClient(create_app()) as test_client:
        yield test_client
