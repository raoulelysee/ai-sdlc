from fastapi.testclient import TestClient

from backend.app import create_app


def test_reset_absent_in_normal_mode(empty_client):
    assert empty_client.post("/api/__test__/reset?book=empty").status_code == 404


def test_reset_present_in_test_mode(db_file, monkeypatch):
    monkeypatch.setenv("ACCOUNTABLE_TEST", "1")
    with TestClient(create_app(db_file)) as client:
        assert client.post("/api/__test__/reset?book=mini").status_code == 200
        assert len(client.get("/api/deals").json()) == 9
        assert client.post("/api/__test__/reset?book=empty").status_code == 200
        assert client.get("/api/deals").json() == []
