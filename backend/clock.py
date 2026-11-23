"""The backend's idea of "today" and "now".

`ACCOUNTABLE_TODAY=YYYY-MM-DD` freezes the date (end-to-end tests); the time of day stays real.
Tests can also call `set_today()`.
"""

import os
from datetime import date, datetime

_override: date | None = None


def set_today(value: date | None) -> None:
    global _override
    _override = value


def today() -> date:
    if _override is not None:
        return _override
    raw = os.environ.get("ACCOUNTABLE_TODAY")
    if raw:
        return date.fromisoformat(raw)
    return date.today()


def now() -> datetime:
    real = datetime.now().replace(microsecond=0)
    return datetime.combine(today(), real.time())
