def test_health(empty_client):
    response = empty_client.get("/api/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}
