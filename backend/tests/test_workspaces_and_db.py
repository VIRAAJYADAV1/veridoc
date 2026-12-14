from fastapi.testclient import TestClient


def test_health_no_auth_no_storage(client: TestClient) -> None:
    res = client.get("/api/v1/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"
    assert body["auth_mode"] == "disabled_direct_workspace"
    assert body["storage_mode"] == "disabled_direct_extraction"
    assert body["services"]["database"] == "configured"
    assert body["services"]["ai_gemini"] == "unconfigured"


def test_default_workspace_exists_and_can_create_and_manage_reviewers(client: TestClient) -> None:
    orgs_res = client.get("/api/v1/organizations")
    assert orgs_res.status_code == 200
    orgs = orgs_res.json()["organizations"]
    assert len(orgs) == 1
    assert orgs[0]["name"] == "Default Workspace"

    created = client.post("/api/v1/organizations", json={"name": "HR Compliance"})
    assert created.status_code == 201
    org_id = created.json()["organization"]["id"]

    # Add, update, and remove reviewer in real SQLite DB
    rev = client.post(
        f"/api/v1/organizations/{org_id}/reviewers",
        json={"display_name": "Priya Sharma", "email": "priya@company.com", "role": "reviewer"},
    )
    assert rev.status_code == 201
    rev_id = rev.json()["reviewer"]["id"]

    upd = client.patch(
        f"/api/v1/organizations/{org_id}/reviewers/{rev_id}",
        json={"role": "admin"},
    )
    assert upd.status_code == 200
    assert upd.json()["reviewer"]["role"] == "admin"

    rem = client.delete(f"/api/v1/organizations/{org_id}/reviewers/{rev_id}")
    assert rem.status_code == 200
    assert rem.json()["removed"] is True


def test_dashboard_returns_zero_real_counts_on_fresh_workspace(client: TestClient) -> None:
    org_id = client.get("/api/v1/organizations").json()["organizations"][0]["id"]
    dash = client.get(f"/api/v1/organizations/{org_id}/dashboard")
    assert dash.status_code == 200
    metrics = dash.json()["metrics"]
    assert metrics == {
        "total_documents": 0,
        "total_analyses": 0,
        "pending_reviews": 0,
        "open_conflicts": 0,
        "failed_jobs": 0,
    }


def test_unknown_org_returns_404(client: TestClient) -> None:
    res = client.get("/api/v1/organizations/nonexistent-org/dashboard")
    assert res.status_code == 404
    assert res.json()["error"]["code"] == "NOT_FOUND"
