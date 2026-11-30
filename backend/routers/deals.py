from fastapi import APIRouter, Response
from sqlalchemy import insert

from .. import clock
from ..db import contacts, deals
from ..errors import FieldErrors, not_found
from ..schemas import DealCreate, DealUpdate
from ..services import deletes
from ..services.activities import deal_timeline
from ..services.deals import top_position, update_deal
from ..services.records import contact_list, deal_list, organization_list
from ..services.stages import PROBABILITY
from . import EngineDep, RecordId, check_links

router = APIRouter(tags=["deals"])


def one_deal(conn, deal_id: int) -> dict:
    rows = deal_list(conn, clock.today(), deals.c.id == deal_id)
    if not rows:
        raise not_found("Deal")
    return rows[0]


@router.get("/deals")
def list_deals(engine: EngineDep):
    with engine.connect() as conn:
        return deal_list(conn, clock.today())


@router.post("/deals", status_code=201)
def create_deal(body: DealCreate, engine: EngineDep):
    now = clock.now()
    with engine.begin() as conn:
        check_links(conn, {"organization_id": body.organization_id, "contact_id": body.contact_id})
        probability = body.probability if body.probability is not None else PROBABILITY[body.stage]
        new_id = conn.execute(
            insert(deals).values(
                name=body.name,
                organization_id=body.organization_id,
                contact_id=body.contact_id,
                stage=body.stage,
                value_cents=body.value,
                probability=probability,
                close_date=body.close_date,
                position=top_position(conn, body.stage),
                created_at=now,
                updated_at=now,
            )
        ).inserted_primary_key[0]
        return one_deal(conn, new_id)


@router.get("/deals/{deal_id}")
def read_deal(deal_id: RecordId, engine: EngineDep):
    with engine.connect() as conn:
        deal = one_deal(conn, deal_id)
        org = organization_list(conn, deal["organization_id"])[0] if deal["organization_id"] else None
        contact = contact_list(conn, contacts.c.id == deal["contact_id"])[0] if deal["contact_id"] else None
        return {**deal, "organization": org, "contact": contact, "timeline": deal_timeline(conn, deal_id)}


@router.patch("/deals/{deal_id}")
def patch_deal(deal_id: RecordId, body: DealUpdate, engine: EngineDep):
    sent = body.sent()
    for field in ("name", "organization_id", "stage"):
        if field in sent and sent[field] is None:
            raise FieldErrors(
                {
                    field: {
                        "name": "Name is required",
                        "organization_id": "Choose an organization",
                        "stage": "Choose a stage",
                    }[field]
                }
            )
    with engine.begin() as conn:
        one_deal(conn, deal_id)
        check_links(conn, sent)
        update_deal(conn, deal_id, sent)
        return one_deal(conn, deal_id)


@router.get("/deals/{deal_id}/delete-impact")
def deal_delete_impact(deal_id: RecordId, engine: EngineDep):
    with engine.connect() as conn:
        return deletes.deal_impact(conn, deal_id)


@router.delete("/deals/{deal_id}", status_code=204)
def delete_deal(deal_id: RecordId, engine: EngineDep):
    with engine.begin() as conn:
        deletes.delete_deal(conn, deal_id)
    return Response(status_code=204)
