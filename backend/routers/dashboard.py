from datetime import date

from fastapi import APIRouter, Depends, Query
from sqlalchemy.engine import Engine

from ..services.dashboard import dashboard
from . import check_today, engine_of

router = APIRouter(tags=["dashboard"])


@router.get("/dashboard")
def read_dashboard(today: date | None = Query(None), engine: Engine = Depends(engine_of)):
    """All dashboard figures in one request. The browser sends its local date as `today`."""
    with engine.connect() as conn:
        return dashboard(conn, check_today(today))
