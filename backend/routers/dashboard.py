from datetime import date

from fastapi import APIRouter

from ..services.dashboard import dashboard
from . import EngineDep, check_today

router = APIRouter(tags=["dashboard"])


@router.get("/dashboard")
def read_dashboard(engine: EngineDep, today: date | None = None):
    """All dashboard figures in one request. The browser sends its local date as `today`."""
    with engine.connect() as conn:
        return dashboard(conn, check_today(today))
