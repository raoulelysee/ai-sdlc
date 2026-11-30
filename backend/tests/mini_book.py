"""The mini book: a small hand-counted data set (docs/plan.md, section 4). Today is 18 November 2026.

Expected figures in the tests are written by hand from this table, never computed by the code under test.
"""

from datetime import date, datetime

from sqlalchemy import insert
from sqlalchemy.engine import Engine

from backend.db import activities, contacts, deals, organizations

TODAY = date(2026, 11, 18)

ORG = {"Acme Corp": 1, "Bluefin Travel": 2, "Cobalt Labs": 3}
CONTACT = {"Dana Ruiz": 1, "Tom Becker": 2, "Priya Shah": 3, "Sam Okoro": 4}
DEAL = {"Alpha": 1, "Bravo": 2, "Charlie": 3, "Delta": 4, "Echo": 5, "Foxtrot": 6, "Golf": 7, "India": 8, "Hotel": 9}
ACT = {"F1": 1, "F2": 2, "F3": 3, "F4": 4, "F5": 5, "N1": 6, "S1": 7}

_STAMP = datetime(2026, 9, 1, 9, 0)

ORGANIZATIONS = [
    {"id": 1, "name": "Acme Corp", "website": "acme.com", "industry": "Manufacturing", "notes": None},
    {"id": 2, "name": "Bluefin Travel", "website": "bluefin.travel", "industry": "Hospitality", "notes": None},
    {"id": 3, "name": "Cobalt Labs", "website": None, "industry": "Software", "notes": None},
]

CONTACTS = [
    {
        "id": 1,
        "name": "Dana Ruiz",
        "email": "dana@acme.com",
        "phone": "(555) 010-1001",
        "job_title": "Head of Operations",
        "organization_id": 1,
        "status": "customer",
    },
    {
        "id": 2,
        "name": "Tom Becker",
        "email": "tom@acme.com",
        "phone": None,
        "job_title": "IT Manager",
        "organization_id": 1,
        "status": "qualified",
    },
    {
        "id": 3,
        "name": "Priya Shah",
        "email": "priya@bluefin.travel",
        "phone": None,
        "job_title": "Finance Director",
        "organization_id": 2,
        "status": "lead",
    },
    {
        "id": 4,
        "name": "Sam Okoro",
        "email": None,
        "phone": None,
        "job_title": None,
        "organization_id": None,
        "status": "lead",
    },
]

# name, organization, contact, stage, dollars, close date, probability, position
_DEALS = [
    ("Alpha", 1, 1, "new", 10_000, date(2026, 12, 15), 10, 1.0),
    ("Bravo", 1, 1, "qualified", 20_000, date(2026, 11, 10), 25, 1.0),
    ("Charlie", 2, 3, "proposal", 40_000, date(2026, 11, 30), 50, 1.0),
    ("Delta", 2, None, "negotiation", 8_000, date(2027, 1, 20), 75, 1.0),
    ("Echo", 1, 1, "won", 30_000, date(2026, 11, 5), 100, 1.0),
    ("Foxtrot", 2, 3, "won", 12_000, date(2026, 10, 14), 100, 2.0),
    ("Golf", 1, 2, "lost", 25_000, date(2026, 9, 2), 0, 1.0),
    ("India", 3, None, "won", 7_000, date(2025, 12, 1), 100, 3.0),
    ("Hotel", 3, None, "won", 5_000, date(2025, 11, 30), 100, 4.0),
]
DEALS = [
    {
        "id": DEAL[n],
        "name": n,
        "organization_id": o,
        "contact_id": c,
        "stage": s,
        "value_cents": v * 100,
        "close_date": d,
        "probability": p,
        "position": pos,
    }
    for n, o, c, s, v, d, p, pos in _DEALS
]

ACTIVITIES = [
    {
        "id": 1,
        "type": "call",
        "contact_id": 1,
        "deal_id": None,
        "description": "Call Dana about seat count",
        "occurred_at": datetime(2026, 11, 10, 10, 0),
        "follow_up_date": date(2026, 11, 17),
        "done": False,
    },
    {
        "id": 2,
        "type": "email",
        "contact_id": None,
        "deal_id": 3,
        "description": "Send Charlie proposal",
        "occurred_at": datetime(2026, 11, 12, 11, 0),
        "follow_up_date": date(2026, 11, 18),
        "done": False,
    },
    {
        "id": 3,
        "type": "note",
        "contact_id": 3,
        "deal_id": 3,
        "description": "Priya wants a reference customer",
        "occurred_at": datetime(2026, 11, 14, 9, 30),
        "follow_up_date": date(2026, 11, 25),
        "done": False,
    },
    {
        "id": 4,
        "type": "call",
        "contact_id": 2,
        "deal_id": None,
        "description": "Call Tom about the security review",
        "occurred_at": datetime(2026, 11, 16, 9, 0),
        "follow_up_date": date(2026, 11, 26),
        "done": False,
    },
    {
        "id": 5,
        "type": "email",
        "contact_id": None,
        "deal_id": 2,
        "description": "Sent Bravo revised quote",
        "occurred_at": datetime(2026, 10, 30, 15, 0),
        "follow_up_date": date(2026, 11, 1),
        "done": True,
    },
    {
        "id": 6,
        "type": "note",
        "contact_id": 4,
        "deal_id": None,
        "description": "Met Sam at the trade fair",
        "occurred_at": datetime(2026, 11, 2, 14, 0),
        "follow_up_date": None,
        "done": False,
    },
    {
        "id": 7,
        "type": "stage_change",
        "contact_id": 1,
        "deal_id": 5,
        "description": "Moved from Negotiation to Won",
        "occurred_at": datetime(2026, 11, 5, 16, 0),
        "follow_up_date": None,
        "done": False,
    },
]


def load_mini(engine: Engine) -> None:
    stamps = {"created_at": _STAMP, "updated_at": _STAMP}
    with engine.begin() as conn:
        conn.execute(insert(organizations), [{**r, **stamps} for r in ORGANIZATIONS])
        conn.execute(insert(contacts), [{**r, **stamps} for r in CONTACTS])
        conn.execute(insert(deals), [{**r, **stamps} for r in DEALS])
        conn.execute(insert(activities), [{**r, **stamps} for r in ACTIVITIES])
