"""Shared helpers for the API routers."""

from datetime import date
from typing import Annotated

from fastapi import Depends, Path, Request
from sqlalchemy import select
from sqlalchemy.engine import Engine

from .. import clock
from .. import db as _db
from ..errors import FieldErrors
from ..schemas import MAX_ID

# A record id in the path. Anything else (text, 0, too large) answers 404, like an id that doesn't exist.
RecordId = Annotated[int, Path(ge=1, le=MAX_ID)]


def check_today(today: date | None) -> date:
    """The browser's local date, or the server's. The dashboard looks a week ahead, so year 9999 can't work."""
    if today is None:
        return clock.today()
    if today.year >= 9999:
        raise FieldErrors({"today": "Enter a date, like 2026-11-18"})
    return today


def engine_of(request: Request) -> Engine:
    return request.app.state.engine


EngineDep = Annotated[Engine, Depends(engine_of)]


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
