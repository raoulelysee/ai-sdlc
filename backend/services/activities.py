"""Activity rows as the API returns them, timelines (R6) and follow-up groups (R2.6)."""

from datetime import date, timedelta

from sqlalchemy import or_, select
from sqlalchemy.engine import Connection

from ..db import activities, contacts, deals

_contact = contacts.alias("ac")
_deal = deals.alias("ad")


def _base():
    return (
        select(
            activities,
            _contact.c.name.label("contact_name"),
            _deal.c.name.label("deal_name"),
            _deal.c.stage.label("deal_stage"),
        )
        .select_from(
            activities
            .outerjoin(_contact, _contact.c.id == activities.c.contact_id)
            .outerjoin(_deal, _deal.c.id == activities.c.deal_id)
        )
    )


def activity_out(row) -> dict:
    return {
        "id": row["id"],
        "type": row["type"],
        "contact_id": row["contact_id"],
        "contact_name": row["contact_name"],
        "deal_id": row["deal_id"],
        "deal_name": row["deal_name"],
        "description": row["description"],
        "occurred_at": row["occurred_at"].isoformat(timespec="minutes"),
        "follow_up_date": row["follow_up_date"].isoformat() if row["follow_up_date"] else None,
        "done": bool(row["done"]),
    }


def _newest_first(query):
    return query.order_by(activities.c.occurred_at.desc(), activities.c.id.desc())


def get_activity(conn: Connection, activity_id: int):
    return conn.execute(_base().where(activities.c.id == activity_id)).mappings().first()


def organization_timeline(conn: Connection, org_id: int) -> list[dict]:
    """Everything linked to the organization, its contacts or its deals, once each, newest first."""
    contact_ids = select(contacts.c.id).where(contacts.c.organization_id == org_id)
    deal_ids = select(deals.c.id).where(deals.c.organization_id == org_id)
    query = _base().where(or_(activities.c.contact_id.in_(contact_ids), activities.c.deal_id.in_(deal_ids)))
    return [activity_out(r) for r in conn.execute(_newest_first(query)).mappings()]


def contact_timeline(conn: Connection, contact_id: int) -> list[dict]:
    query = _base().where(activities.c.contact_id == contact_id)
    return [activity_out(r) for r in conn.execute(_newest_first(query)).mappings()]


def deal_timeline(conn: Connection, deal_id: int) -> list[dict]:
    query = _base().where(activities.c.deal_id == deal_id)
    return [activity_out(r) for r in conn.execute(_newest_first(query)).mappings()]


def recent(conn: Connection, limit: int = 15) -> list[dict]:
    return [activity_out(r) for r in conn.execute(_newest_first(_base()).limit(limit)).mappings()]


def follow_up_groups(conn: Connection, today: date) -> dict:
    """Open follow-ups: overdue (before today) and upcoming (today to today + 7)."""
    open_follow_ups = _base().where(activities.c.follow_up_date.is_not(None), activities.c.done.is_(False))
    overdue = open_follow_ups.where(activities.c.follow_up_date < today)
    upcoming = open_follow_ups.where(
        activities.c.follow_up_date >= today,
        activities.c.follow_up_date <= today + timedelta(days=7),
    )
    order = (activities.c.follow_up_date, activities.c.id)
    return {
        "overdue": [activity_out(r) for r in conn.execute(overdue.order_by(*order)).mappings()],
        "upcoming": [activity_out(r) for r in conn.execute(upcoming.order_by(*order)).mappings()],
    }
