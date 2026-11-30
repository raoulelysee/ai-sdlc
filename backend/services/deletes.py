"""Delete rules and the counts shown in the delete dialog (R3).

Each delete runs inside the caller's transaction (`engine.begin()`), so it is all or nothing.
"""

from sqlalchemy import and_, delete, func, or_, select, update
from sqlalchemy.engine import Connection

from ..db import activities, contacts, deals, organizations
from ..errors import not_found


def _exists(conn: Connection, table, record_id: int, what: str) -> None:
    if conn.execute(select(table.c.id).where(table.c.id == record_id)).first() is None:
        raise not_found(what)


def _count(conn: Connection, table, *where) -> int:
    return conn.execute(select(func.count()).select_from(table).where(*where)).scalar_one()


def organization_impact(conn: Connection, org_id: int) -> dict:
    _exists(conn, organizations, org_id, "Organization")
    return {
        "contacts": _count(conn, contacts, contacts.c.organization_id == org_id),
        "deals": _count(conn, deals, deals.c.organization_id == org_id),
        "activities": 0,  # activities belong to contacts and deals, which stay
    }


def contact_impact(conn: Connection, contact_id: int) -> dict:
    _exists(conn, contacts, contact_id, "Contact")
    return {
        "deals": _count(conn, deals, deals.c.contact_id == contact_id),
        "activities": _count(
            conn, activities, and_(activities.c.contact_id == contact_id, activities.c.deal_id.is_(None))
        ),
        "kept_activities": _count(
            conn, activities, and_(activities.c.contact_id == contact_id, activities.c.deal_id.is_not(None))
        ),
    }


def _goes_with_deal(deal_id: int):
    """Activities deleted with the deal: those linked only to it, and its stage changes (spec Concern 2)."""
    return and_(
        activities.c.deal_id == deal_id,
        or_(activities.c.contact_id.is_(None), activities.c.type == "stage_change"),
    )


def deal_impact(conn: Connection, deal_id: int) -> dict:
    _exists(conn, deals, deal_id, "Deal")
    return {
        "activities": _count(conn, activities, _goes_with_deal(deal_id)),
        "kept_activities": _count(
            conn,
            activities,
            and_(
                activities.c.deal_id == deal_id,
                activities.c.contact_id.is_not(None),
                activities.c.type != "stage_change",
            ),
        ),
    }


def _delete_row(conn: Connection, table, record_id: int) -> None:
    """Last step of every delete. Kept separate so a test can make it fail."""
    conn.execute(delete(table).where(table.c.id == record_id))


def delete_organization(conn: Connection, org_id: int) -> None:
    _exists(conn, organizations, org_id, "Organization")
    # Contacts and deals keep their rows; the foreign keys set organization_id to NULL.
    _delete_row(conn, organizations, org_id)


def delete_contact(conn: Connection, contact_id: int) -> None:
    _exists(conn, contacts, contact_id, "Contact")
    conn.execute(delete(activities).where(activities.c.contact_id == contact_id, activities.c.deal_id.is_(None)))
    conn.execute(update(activities).where(activities.c.contact_id == contact_id).values(contact_id=None))
    conn.execute(update(deals).where(deals.c.contact_id == contact_id).values(contact_id=None))
    _delete_row(conn, contacts, contact_id)


def delete_deal(conn: Connection, deal_id: int) -> None:
    _exists(conn, deals, deal_id, "Deal")
    conn.execute(delete(activities).where(_goes_with_deal(deal_id)))
    conn.execute(update(activities).where(activities.c.deal_id == deal_id).values(deal_id=None))
    _delete_row(conn, deals, deal_id)


def delete_activity(conn: Connection, activity_id: int) -> None:
    _exists(conn, activities, activity_id, "Activity")
    _delete_row(conn, activities, activity_id)
