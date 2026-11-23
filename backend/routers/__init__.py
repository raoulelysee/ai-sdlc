"""Shared helpers for the API routers."""

from fastapi import Request
from sqlalchemy import select
from sqlalchemy.engine import Engine

from .. import db as _db
from ..errors import FieldErrors


def engine_of(request: Request) -> Engine:
    return request.app.state.engine


def check_links(conn, values: dict) -> None:
    """Refuse links to records that don't exist, as field errors."""
    errors = {}
    for field, table in (("organization_id", _db.organizations), ("contact_id", _db.contacts), ("deal_id", _db.deals)):
        record_id = values.get(field)
        if record_id is not None and conn.execute(select(table.c.id).where(table.c.id == record_id)).first() is None:
            errors[field] = {
                "organization_id": "Choose an organization",
                "contact_id": "Choose a contact",
                "deal_id": "Choose a deal",
            }[field]
    if errors:
        raise FieldErrors(errors)
