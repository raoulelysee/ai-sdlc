from fastapi.testclient import TestClient

from backend.app import create_app


def test_survives_restart(client, db_file):
    body = {"name": "Lasting deal", "organization_id": 1, "stage": "qualified", "value": 12500}
    deal_id = client.post("/api/deals", json=body).json()["id"]
    client.app.state.engine.dispose()
    with TestClient(create_app(db_file)) as again:
        deal = again.get(f"/api/deals/{deal_id}").json()
    assert deal["name"] == "Lasting deal"
    assert deal["value"] == 12500
    assert deal["probability"] == 25
