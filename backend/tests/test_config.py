import pytest
from sqlalchemy import text

from backend import config
from backend.app import create_app


def test_db_path_from_env(tmp_path, monkeypatch):
    target = tmp_path / "x.db"
    monkeypatch.setenv("ACCOUNTABLE_DB", str(target))
    assert config.db_path() == target
    app = create_app()
    with app.state.engine.connect() as conn:
        files = conn.execute(text("PRAGMA database_list")).fetchall()
    app.state.engine.dispose()
    assert files[0][2] == str(target)


def test_default_db_path(monkeypatch):
    monkeypatch.delenv("ACCOUNTABLE_DB", raising=False)
    monkeypatch.setattr(config, "running_tests", lambda: False)
    assert config.db_path() == config.ROOT / "data" / "accountable.db"


def test_tests_refuse_user_db(monkeypatch):
    monkeypatch.setenv("ACCOUNTABLE_DB", str(config.ROOT / "data" / "accountable.db"))
    with pytest.raises(config.UserDataError, match="Tests must not use your data"):
        config.db_path()
    monkeypatch.delenv("ACCOUNTABLE_DB")
    with pytest.raises(config.UserDataError, match="Tests must not use your data"):
        config.db_path()
