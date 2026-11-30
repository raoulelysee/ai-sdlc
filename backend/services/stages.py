"""Stage probabilities, the late rule and expected revenue (R2.1, R2.4, R2.5)."""

from datetime import date

from ..db import OPEN_STAGES

PROBABILITY = {"new": 10, "qualified": 25, "proposal": 50, "negotiation": 75, "won": 100, "lost": 0}
STAGE_NAMES = {
    "new": "New",
    "qualified": "Qualified",
    "proposal": "Proposal",
    "negotiation": "Negotiation",
    "won": "Won",
    "lost": "Lost",
}


def is_open(stage: str) -> bool:
    return stage in OPEN_STAGES


def is_late(stage: str, close_date: date | None, today: date) -> bool:
    return is_open(stage) and close_date is not None and close_date < today


def expected_cents(value_cents: int, probability: int) -> int:
    """Value × probability / 100, in whole cents, half a cent rounded up (the same in SQL and in the browser)."""
    return (value_cents * probability + 50) // 100


def expected_cents_sql(value_cents, probability):
    """expected_cents() as a SQL expression; floor division of non-negative integers."""
    return (value_cents * probability + 50) // 100


def dollars(cents: int | None) -> float:
    return round((cents or 0) / 100, 2)
