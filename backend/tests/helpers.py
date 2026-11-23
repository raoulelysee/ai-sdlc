"""Small helpers shared by the backend tests."""

import hashlib
import json

from sqlalchemy import select

from backend.db import activities, contacts, deals, metadata, organizations


def table_hash(engine) -> str:
    """A hash of every row in every table, to compare two databases."""
    digest = hashlib.sha256()
    with engine.connect() as conn:
        for table in metadata.sorted_tables:
            rows = conn.execute(select(table).order_by(table.c.id)).mappings().all()
            digest.update(json.dumps([dict(r) for r in rows], default=str, sort_keys=True).encode())
    return digest.hexdigest()


def row(engine, table, record_id):
    with engine.connect() as conn:
        return conn.execute(select(table).where(table.c.id == record_id)).mappings().first()


def activity_rows(engine):
    with engine.connect() as conn:
        return {r["id"]: dict(r) for r in conn.execute(select(activities)).mappings()}


__all__ = ["table_hash", "row", "activity_rows", "activities", "contacts", "deals", "organizations"]
