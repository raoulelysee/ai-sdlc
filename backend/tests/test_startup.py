from fastapi.testclient import TestClient
from sqlalchemy import insert

from backend.app import create_app
from backend.db import create_tables, make_engine, organizations


def test_new_db_is_seeded(tmp_path):
    path = tmp_path / "new.db"
    assert not path.exists()
    with TestClient(create_app(path)) as client:
        assert len(client.get("/api/organizations").json()) == 40
        assert len(client.get("/api/deals").json()) == 90
    assert path.exists()


def test_existing_db_untouched(tmp_path):
    path = tmp_path / "old.db"
    engine = make_engine(path)
    create_tables(engine)
    with engine.begin() as conn:
        conn.execute(insert(organizations).values(name="Only Org"))
    engine.dispose()
    with TestClient(create_app(path)) as client:
        assert [o["name"] for o in client.get("/api/organizations").json()] == ["Only Org"]
        assert client.get("/api/deals").json() == []
