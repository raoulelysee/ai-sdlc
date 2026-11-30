"""Read queries for the three record lists and pages."""

from datetime import date

from sqlalchemy import case, func, select
from sqlalchemy.engine import Connection

from ..db import OPEN_STAGES, STAGES, contacts, deals, organizations
from .stages import dollars, expected_cents, is_late


def organization_out(row) -> dict:
    return {
        "id": row["id"],
        "name": row["name"],
        "website": row["website"],
        "industry": row["industry"],
        "notes": row["notes"],
    }


def organization_list(conn: Connection, org_id: int | None = None) -> list[dict]:
    contact_counts = (
        select(contacts.c.organization_id.label("oid"), func.count().label("n"))
        .group_by(contacts.c.organization_id)
        .subquery()
    )
    open_deal = deals.c.stage.in_(OPEN_STAGES)
    deal_figures = (
        select(
            deals.c.organization_id.label("oid"),
            func.sum(case((open_deal, 1), else_=0)).label("n"),
            func.sum(case((open_deal, deals.c.value_cents), else_=0)).label("value"),
        )
        .group_by(deals.c.organization_id)
        .subquery()
    )
    query = (
        select(
            organizations,
            func.coalesce(contact_counts.c.n, 0).label("contacts_count"),
            func.coalesce(deal_figures.c.n, 0).label("open_deals_count"),
            func.coalesce(deal_figures.c.value, 0).label("open_value_cents"),
        )
        .select_from(
            organizations.outerjoin(contact_counts, contact_counts.c.oid == organizations.c.id).outerjoin(
                deal_figures, deal_figures.c.oid == organizations.c.id
            )
        )
        .order_by(organizations.c.name, organizations.c.id)
    )
    if org_id is not None:
        query = query.where(organizations.c.id == org_id)
    return [
        {
            **organization_out(r),
            "contacts_count": r["contacts_count"],
            "open_deals_count": r["open_deals_count"],
            "open_value": dollars(r["open_value_cents"]),
        }
        for r in conn.execute(query).mappings()
    ]


def contact_out(row) -> dict:
    return {
        "id": row["id"],
        "name": row["name"],
        "email": row["email"],
        "phone": row["phone"],
        "job_title": row["job_title"],
        "organization_id": row["organization_id"],
        "organization_name": row["organization_name"],
        "status": row["status"],
    }


def contact_list(conn: Connection, *where) -> list[dict]:
    query = (
        select(contacts, organizations.c.name.label("organization_name"))
        .select_from(contacts.outerjoin(organizations, organizations.c.id == contacts.c.organization_id))
        .where(*where)
        .order_by(contacts.c.name, contacts.c.id)
    )
    return [contact_out(r) for r in conn.execute(query).mappings()]


# Pipeline order: New, Qualified, Proposal, Negotiation, Won, Lost.
STAGE_ORDER = case({stage: i for i, stage in enumerate(STAGES)}, value=deals.c.stage)


def deal_out(row, today: date) -> dict:
    return {
        "id": row["id"],
        "name": row["name"],
        "organization_id": row["organization_id"],
        "organization_name": row["organization_name"],
        "contact_id": row["contact_id"],
        "contact_name": row["contact_name"],
        "stage": row["stage"],
        "value": dollars(row["value_cents"]),
        "probability": row["probability"],
        "expected": dollars(expected_cents(row["value_cents"], row["probability"])),
        "close_date": row["close_date"].isoformat() if row["close_date"] else None,
        "position": row["position"],
        "late": is_late(row["stage"], row["close_date"], today),
    }


def deal_list(conn: Connection, today: date, *where) -> list[dict]:
    query = (
        select(
            deals,
            organizations.c.name.label("organization_name"),
            contacts.c.name.label("contact_name"),
        )
        .select_from(
            deals.outerjoin(organizations, organizations.c.id == deals.c.organization_id).outerjoin(
                contacts, contacts.c.id == deals.c.contact_id
            )
        )
        .where(*where)
        .order_by(STAGE_ORDER, deals.c.position, deals.c.id)
    )
    return [deal_out(r, today) for r in conn.execute(query).mappings()]
