from fastapi import APIRouter, Depends, Query, Response
from sqlalchemy import insert, update
from sqlalchemy.engine import Engine

from .. import clock
from ..db import STATUSES, contacts, deals
from ..errors import FieldErrors, not_found
from ..schemas import ContactCreate, ContactUpdate
from ..services import deletes
from ..services.activities import contact_timeline
from ..services.records import contact_list, deal_list, organization_list
from . import RecordId, check_links, engine_of

router = APIRouter(tags=["contacts"])

FIELDS = ("name", "email", "phone", "job_title", "organization_id", "status")


def _one(conn, contact_id: int) -> dict:
    rows = contact_list(conn, contacts.c.id == contact_id)
    if not rows:
        raise not_found("Contact")
    return rows[0]


@router.get("/contacts")
def list_contacts(status: str | None = Query(None), engine: Engine = Depends(engine_of)):
    if status is not None and status not in STATUSES:
        raise FieldErrors({"status": "Choose a status"})
    with engine.connect() as conn:
        where = [contacts.c.status == status] if status else []
        return contact_list(conn, *where)


@router.post("/contacts", status_code=201)
def create_contact(body: ContactCreate, engine: Engine = Depends(engine_of)):
    now = clock.now()
    with engine.begin() as conn:
        values = {k: getattr(body, k) for k in FIELDS}
        check_links(conn, values)
        new_id = conn.execute(insert(contacts).values(**values, created_at=now, updated_at=now)).inserted_primary_key[0]
        return _one(conn, new_id)


@router.get("/contacts/{contact_id}")
def read_contact(contact_id: RecordId, engine: Engine = Depends(engine_of)):
    with engine.connect() as conn:
        contact = _one(conn, contact_id)
        org = organization_list(conn, contact["organization_id"])[0] if contact["organization_id"] else None
        return {
            **contact,
            "organization": org,
            "deals": deal_list(conn, clock.today(), deals.c.contact_id == contact_id),
            "timeline": contact_timeline(conn, contact_id),
        }


@router.patch("/contacts/{contact_id}")
def update_contact(contact_id: RecordId, body: ContactUpdate, engine: Engine = Depends(engine_of)):
    with engine.begin() as conn:
        _one(conn, contact_id)
        values = body.sent()
        if values.get("status", "") is None:
            raise FieldErrors({"status": "Choose a status"})
        check_links(conn, values)
        if values:
            conn.execute(update(contacts).where(contacts.c.id == contact_id).values(**values, updated_at=clock.now()))
        return _one(conn, contact_id)


@router.get("/contacts/{contact_id}/delete-impact")
def contact_delete_impact(contact_id: RecordId, engine: Engine = Depends(engine_of)):
    with engine.connect() as conn:
        return deletes.contact_impact(conn, contact_id)


@router.delete("/contacts/{contact_id}", status_code=204)
def delete_contact(contact_id: RecordId, engine: Engine = Depends(engine_of)):
    with engine.begin() as conn:
        deletes.delete_contact(conn, contact_id)
    return Response(status_code=204)
