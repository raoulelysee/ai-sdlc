from datetime import date

from fastapi import APIRouter, Response
from sqlalchemy import insert, update

from .. import clock
from ..db import activities
from ..errors import ApiError, FieldErrors, not_found
from ..schemas import ActivityCreate, ActivityUpdate
from ..services import deletes
from ..services.activities import activity_out, follow_up_groups, get_activity
from . import EngineDep, RecordId, check_links, check_today

router = APIRouter(tags=["activities"])

READ_ONLY = "Stage changes can't be edited"


def _one(conn, activity_id: int):
    row = get_activity(conn, activity_id)
    if row is None:
        raise not_found("Activity")
    return row


@router.get("/activities/follow-ups")
def follow_ups(engine: EngineDep, today: date | None = None):
    with engine.connect() as conn:
        return follow_up_groups(conn, check_today(today))


@router.post("/activities", status_code=201)
def create_activity(body: ActivityCreate, engine: EngineDep):
    now = clock.now()
    with engine.begin() as conn:
        check_links(conn, {"contact_id": body.contact_id, "deal_id": body.deal_id})
        new_id = conn.execute(
            insert(activities).values(
                type=body.type,
                contact_id=body.contact_id,
                deal_id=body.deal_id,
                description=body.description,
                occurred_at=body.occurred_at or now,
                follow_up_date=body.follow_up_date,
                done=body.done,
                created_at=now,
                updated_at=now,
            )
        ).inserted_primary_key[0]
        return activity_out(_one(conn, new_id))


@router.patch("/activities/{activity_id}")
def update_activity(activity_id: RecordId, body: ActivityUpdate, engine: EngineDep):
    with engine.begin() as conn:
        row = _one(conn, activity_id)
        if row["type"] == "stage_change":
            raise ApiError(403, READ_ONLY)
        values = body.sent()
        for field, message in (
            ("type", "Choose a type"),
            ("description", "Description is required"),
            ("done", "Choose yes or no"),
        ):
            if field in values and values[field] is None:
                raise FieldErrors({field: message})
        if values.get("occurred_at", True) is None:
            values.pop("occurred_at")
        contact_id = values.get("contact_id", row["contact_id"])
        deal_id = values.get("deal_id", row["deal_id"])
        if contact_id is None and deal_id is None:
            raise FieldErrors({"link": "Link it to a contact or a deal"})
        check_links(conn, values)
        if values:
            conn.execute(
                update(activities).where(activities.c.id == activity_id).values(**values, updated_at=clock.now())
            )
        return activity_out(_one(conn, activity_id))


@router.delete("/activities/{activity_id}", status_code=204)
def delete_activity(activity_id: RecordId, engine: EngineDep):
    with engine.begin() as conn:
        if _one(conn, activity_id)["type"] == "stage_change":
            raise ApiError(403, READ_ONLY)
        deletes.delete_activity(conn, activity_id)
    return Response(status_code=204)
