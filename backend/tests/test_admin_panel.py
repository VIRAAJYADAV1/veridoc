from fastapi.testclient import TestClient


def test_admin_stats_and_org_limits_work_without_login(client: TestClient) -> None:
    stats = client.get("/api/v1/admin/stats")
    assert stats.status_code == 200
    body = stats.json()
    assert body["active_organizations"] == 1
    assert body["total_documents"] == 0
    assert body["total_analyses"] == 0

    orgs = client.get("/api/v1/admin/organizations").json()["organizations"]
    org_id = orgs[0]["id"]

    upd = client.patch(
        f"/api/v1/admin/organizations/{org_id}/limits",
        json={"max_monthly_ai_calls": 500, "plan_tier": "growth"},
    )
    assert upd.status_code == 200
    assert upd.json()["organization"]["max_monthly_ai_calls"] == 500
    assert upd.json()["organization"]["plan_tier"] == "growth"

    audit = client.get("/api/v1/admin/audit-logs")
    assert audit.status_code == 200
    assert any(log["action"] == "admin.organization_limits_updated" for log in audit.json()["audit_logs"])
