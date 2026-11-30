from datetime import date, datetime

import pytest
from sqlalchemy import delete, insert, text
from sqlalchemy.exc import IntegrityError

from backend.tests.helpers import activities, contacts, deals, organizations, row
from backend.tests.mini_book import CONTACT, DEAL, ORG


def test_foreign_keys_on(engine):
    for _ in range(3):
        with engine.connect() as conn:
            assert conn.execute(text("PRAGMA foreign_keys")).scalar() == 1


def test_org_delete_sets_null(engine):
    with engine.begin() as conn:
        conn.execute(delete(organizations).where(organizations.c.id == ORG["Acme Corp"]))
    for name in ("Dana Ruiz", "Tom Becker"):
        assert row(engine, contacts, CONTACT[name])["organization_id"] is None
    for name in ("Alpha", "Bravo", "Echo", "Golf"):
        assert row(engine, deals, DEAL[name])["organization_id"] is None


def test_deal_without_org_allowed(engine):
    with engine.begin() as conn:
        new_id = conn.execute(
            insert(deals).values(
                name="Loose deal",
                stage="new",
                value_cents=0,
                probability=10,
                position=9.0,
            )
        ).inserted_primary_key[0]
    assert row(engine, deals, new_id)["organization_id"] is None


def test_activity_needs_a_link(engine):
    with pytest.raises(IntegrityError), engine.begin() as conn:
        conn.execute(
            insert(activities).values(
                type="note",
                description="Floating",
                occurred_at=datetime(2026, 11, 18, 9),
                done=False,
                follow_up_date=date(2026, 11, 20),
            )
        )
