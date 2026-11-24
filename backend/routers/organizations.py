from fastapi import APIRouter, Depends, Response
from sqlalchemy import insert, update
from sqlalchemy.engine import Engine

from .. import clock
from ..db import deals, organizations
from ..errors import not_found
from ..schemas import OrganizationCreate, OrganizationUpdate
from ..services import deletes
from ..services.activities import organization_timeline
from ..services.records import contact_list, deal_list, organization_list
from ..db import contacts
from . import RecordId, engine_of

router = APIRouter(tags=["organizations"])


def _one(conn, org_id: int) -> dict:
    rows = organization_list(conn, org_id)
    if not rows:
        raise not_found("Organization")
    return rows[0]


@router.get("/organizations")
def list_organizations(engine: Engine = Depends(engine_of)):
    with engine.connect() as conn:
        return organization_list(conn)


@router.post("/organizations", status_code=201)
def create_organization(body: OrganizationCreate, engine: Engine = Depends(engine_of)):
    now = clock.now()
    with engine.begin() as conn:
        values = {k: getattr(body, k) for k in ("name", "website", "industry", "notes")}
        new_id = conn.execute(insert(organizations).values(**values, created_at=now, updated_at=now)).inserted_primary_key[0]
        return _one(conn, new_id)


@router.get("/organizations/{org_id}")
def read_organization(org_id: RecordId, engine: Engine = Depends(engine_of)):
    with engine.connect() as conn:
        org = _one(conn, org_id)
        return {
            **org,
            "contacts": contact_list(conn, contacts.c.organization_id == org_id),
            "deals": deal_list(conn, clock.today(), deals.c.organization_id == org_id),
            "timeline": organization_timeline(conn, org_id),
        }


@router.patch("/organizations/{org_id}")
def update_organization(org_id: RecordId, body: OrganizationUpdate, engine: Engine = Depends(engine_of)):
    with engine.begin() as conn:
        _one(conn, org_id)
        values = body.sent()
        if values:
            conn.execute(update(organizations).where(organizations.c.id == org_id).values(**values, updated_at=clock.now()))
        return _one(conn, org_id)


@router.get("/organizations/{org_id}/delete-impact")
def organization_delete_impact(org_id: RecordId, engine: Engine = Depends(engine_of)):
    with engine.connect() as conn:
        return deletes.organization_impact(conn, org_id)


@router.delete("/organizations/{org_id}", status_code=204)
def delete_organization(org_id: RecordId, engine: Engine = Depends(engine_of)):
    with engine.begin() as conn:
        deletes.delete_organization(conn, org_id)
    return Response(status_code=204)
