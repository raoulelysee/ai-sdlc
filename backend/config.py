"""Where the database lives, and the guard that keeps tests away from the user's data."""

import os
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DEFAULT_DB = ROOT / "data" / "accountable.db"


class UserDataError(RuntimeError):
    """Raised when a test run points at the user's own database."""


def running_tests() -> bool:
    return "pytest" in sys.modules or os.environ.get("ACCOUNTABLE_TEST") == "1"


def _same_file(a: Path, b: Path) -> bool:
    return os.path.normcase(str(a.resolve())) == os.path.normcase(str(b.resolve()))


def db_path() -> Path:
    raw = os.environ.get("ACCOUNTABLE_DB")
    path = Path(raw) if raw else DEFAULT_DB
    if running_tests() and _same_file(path, DEFAULT_DB):
        raise UserDataError("Tests must not use your data")
    return path
