"""The board's move endpoint."""

from fastapi import APIRouter, Depends
from sqlalchemy.engine import Engine

from ..schemas import DealMove
from ..services.deals import move_deal
from . import RecordId, engine_of
from .deals import one_deal

router = APIRouter(tags=["pipeline"])


@router.post("/deals/{deal_id}/move")
def move(deal_id: RecordId, body: DealMove, engine: Engine = Depends(engine_of)):
    with engine.begin() as conn:
        one_deal(conn, deal_id)
        move_deal(conn, deal_id, body.stage, body.before_id, body.after_id)
        return one_deal(conn, deal_id)
