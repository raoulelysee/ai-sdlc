"""A temporary database per test, a TestClient, and a fixed "today" (18 November 2026)."""

import pytest
from fastapi.testclient import TestClient

from backend import clock
from backend.app import create_app
from backend.db import create_tables, make_engine
from backend.tests.mini_book import TODAY, load_mini


@pytest.fixture(autouse=True)
def today(monkeypatch):
    monkeypatch.delenv("ACCOUNTABLE_TODAY", raising=False)
    monkeypatch.delenv("ACCOUNTABLE_TEST", raising=False)
    clock.set_today(TODAY)
    yield TODAY
    clock.set_today(None)


@pytest.fixture
def db_file(tmp_path, monkeypatch):
    path = tmp_path / "test.db"
    monkeypatch.setenv("ACCOUNTABLE_DB", str(path))
    return path


def _client(path):
    app = create_app(path)
    return TestClient(app)


@pytest.fixture
def empty_client(db_file):
    """An app on an empty database (tables, no rows)."""
    engine = make_engine(db_file)
    create_tables(engine)
    engine.dispose()
    with _client(db_file) as client:
        yield client


@pytest.fixture
def client(db_file):
    """An app on the mini book."""
    engine = make_engine(db_file)
    create_tables(engine)
    load_mini(engine)
    engine.dispose()
    with _client(db_file) as client:
        yield client


@pytest.fixture
def engine(client):
    return client.app.state.engine
