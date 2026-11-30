"""Every dashboard figure, as SQL aggregates (R8). `today` is the browser's local date."""

from datetime import date
from typing import TypedDict

from sqlalchemy import and_, case, func, select
from sqlalchemy.engine import Connection

from ..db import OPEN_STAGES, deals
from .activities import follow_up_groups, recent
from .stages import dollars, expected_cents_sql


class MonthFigures(TypedDict):
    month: str
    revenue: float
    won: int
    lost: int


class StageFigures(TypedDict):
    stage: str
    count: int
    value: float
    expected: float
    share: int


def month_window(today: date) -> list[tuple[int, int]]:
    """The last 12 months including this one, oldest first, as (year, month)."""
    months = []
    year, month = today.year, today.month
    for _ in range(12):
        months.append((year, month))
        month -= 1
        if month == 0:
            year, month = year - 1, 12
    return months[::-1]


def _month_end(year: int, month: int) -> date:
    return date(year + (month == 12), month % 12 + 1, 1)  # first day of the next month (exclusive)


def dashboard(conn: Connection, today: date) -> dict:
    months = month_window(today)
    start = date(*months[0], 1)
    end = _month_end(*months[-1])

    # Won and lost per month, by close date.
    month_key = func.strftime("%Y-%m", deals.c.close_date)
    in_window = and_(deals.c.close_date >= start, deals.c.close_date < end)
    rows = conn.execute(
        select(
            month_key.label("month"),
            func.sum(case((deals.c.stage == "won", deals.c.value_cents), else_=0)).label("revenue"),
            func.sum(case((deals.c.stage == "won", 1), else_=0)).label("won"),
            func.sum(case((deals.c.stage == "lost", 1), else_=0)).label("lost"),
        )
        .where(deals.c.stage.in_(("won", "lost")), in_window)
        .group_by(month_key)
    ).mappings()
    by_month = {r["month"]: r for r in rows}
    series: list[MonthFigures] = []
    for year, month in months:
        r = by_month.get(f"{year:04d}-{month:02d}")
        series.append(
            {
                "month": f"{year:04d}-{month:02d}",
                "revenue": dollars(r["revenue"] if r else 0),
                "won": int(r["won"]) if r else 0,
                "lost": int(r["lost"]) if r else 0,
            }
        )

    won = sum(m["won"] for m in series)
    lost = sum(m["lost"] for m in series)

    # Open pipeline by stage.
    stage_rows = conn.execute(
        select(
            deals.c.stage,
            func.count().label("count"),
            func.coalesce(func.sum(deals.c.value_cents), 0).label("value"),
            # Each deal rounded to the cent first, as on the board, so the two totals always match (R8.7).
            func.coalesce(func.sum(expected_cents_sql(deals.c.value_cents, deals.c.probability)), 0).label("expected"),
        )
        .where(deals.c.stage.in_(OPEN_STAGES))
        .group_by(deals.c.stage)
    ).mappings()
    by_stage = {r["stage"]: r for r in stage_rows}
    open_value = sum(r["value"] for r in by_stage.values())
    open_expected = sum(r["expected"] for r in by_stage.values())
    stages: list[StageFigures] = []
    for stage in OPEN_STAGES:
        r = by_stage.get(stage)
        value = r["value"] if r else 0
        stages.append(
            {
                "stage": stage,
                "count": r["count"] if r else 0,
                "value": dollars(value),
                "expected": dollars(r["expected"] if r else 0),
                "share": round(100 * value / open_value) if open_value else 0,
            }
        )
    late = conn.execute(
        select(func.count()).where(deals.c.stage.in_(OPEN_STAGES), deals.c.close_date < today)
    ).scalar_one()

    return {
        "today": today.isoformat(),
        "months": series,
        "revenue_12m": round(sum(m["revenue"] for m in series), 2),
        "won_12m": won,
        "lost_12m": lost,
        "win_rate": round(100 * won / (won + lost)) if won + lost else None,
        "this_month": series[-1]["revenue"],
        "last_month": series[-2]["revenue"],
        "open": {
            "stages": stages,
            "count": sum(s["count"] for s in stages),
            "value": dollars(open_value),
            "expected": dollars(open_expected),
            "late": late,
        },
        "follow_ups": follow_up_groups(conn, today),
        "recent": recent(conn, 15),
    }
