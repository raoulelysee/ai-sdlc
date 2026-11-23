"""Stage probabilities, the late rule and expected revenue (R2.1, R2.4, R2.5)."""

from datetime import date

from ..db import OPEN_STAGES

PROBABILITY = {"new": 10, "qualified": 25, "proposal": 50, "negotiation": 75, "won": 100, "lost": 0}
STAGE_NAMES = {
    "new": "New", "qualified": "Qualified", "proposal": "Proposal",
    "negotiation": "Negotiation", "won": "Won", "lost": "Lost",
}


def is_open(stage: str) -> bool:
    return stage in OPEN_STAGES


def is_late(stage: str, close_date: date | None, today: date) -> bool:
    return is_open(stage) and close_date is not None and close_date < today


def expected_cents(value_cents: int, probability: int) -> int:
    return round(value_cents * probability / 100)


def dollars(cents: int | None) -> float:
    return round((cents or 0) / 100, 2)
