"""Stage change rules and card positions (R2.2, R2.3, R7.2)."""

from datetime import date

from sqlalchemy import func, insert, select, update
from sqlalchemy.engine import Connection

from .. import clock
from ..db import activities, deals
from ..errors import FieldErrors, not_found
from ..schemas import MAX_ID
from .stages import PROBABILITY, STAGE_NAMES

# When two neighbours are closer than this, the column is renumbered 1.0, 2.0, ...
MIN_GAP = 1e-6


def get_deal(conn: Connection, deal_id: int):
    row = conn.execute(select(deals).where(deals.c.id == deal_id)).mappings().first()
    if row is None:
        raise not_found("Deal")
    return row


def top_position(conn: Connection, stage: str) -> float:
    """Position for a new card at the top of a column."""
    lowest = conn.execute(select(func.min(deals.c.position)).where(deals.c.stage == stage)).scalar()
    return 1.0 if lowest is None else lowest - 1.0


def stage_change_values(old: dict, new_stage: str, sent: dict, today: date) -> dict:
    """Extra column values when a deal moves from old["stage"] to new_stage.

    Probability becomes the stage's, unless the same save typed one (the typed value wins).
    Won or Lost set the close date to today, unless the same save typed one.
    Reopening keeps the close date.
    """
    if new_stage == old["stage"]:
        return {}
    values = {"stage": new_stage}
    if sent.get("probability") is None:
        values["probability"] = PROBABILITY[new_stage]
    if new_stage in ("won", "lost") and "close_date" not in sent:
        values["close_date"] = today
    return values


def log_stage_change(conn: Connection, deal_id: int, contact_id: int | None, old: str, new: str) -> None:
    now = clock.now()
    conn.execute(
        insert(activities).values(
            type="stage_change",
            contact_id=contact_id,
            deal_id=deal_id,
            description=f"Moved from {STAGE_NAMES[old]} to {STAGE_NAMES[new]}",
            occurred_at=now,
            done=False,
            created_at=now,
            updated_at=now,
        )
    )


def update_deal(conn: Connection, deal_id: int, sent: dict) -> None:
    """Apply a PATCH: plain fields, plus the stage rules when the stage changes."""
    old = dict(get_deal(conn, deal_id))
    values = {k: v for k, v in sent.items() if k != "value"}
    if "value" in sent:
        values["value_cents"] = sent["value"]
    if values.get("probability") is None:
        values.pop("probability", None)
    new_stage = sent.get("stage", old["stage"])
    if new_stage != old["stage"]:
        values.update(stage_change_values(old, new_stage, sent, clock.today()))
        values["position"] = top_position(conn, new_stage)
    else:
        values.pop("stage", None)
    if values:
        values["updated_at"] = clock.now()
        conn.execute(update(deals).where(deals.c.id == deal_id).values(**values))
    if new_stage != old["stage"]:
        contact_id = values.get("contact_id", old["contact_id"])
        log_stage_change(conn, deal_id, contact_id, old["stage"], new_stage)


def _column(conn: Connection, stage: str, exclude: int) -> list:
    return list(
        conn.execute(
            select(deals.c.id, deals.c.position)
            .where(deals.c.stage == stage, deals.c.id != exclude)
            .order_by(deals.c.position, deals.c.id)
        ).mappings()
    )


def renumber(conn: Connection, stage: str, exclude: int) -> None:
    for i, row in enumerate(_column(conn, stage, exclude), start=1):
        conn.execute(update(deals).where(deals.c.id == row["id"]).values(position=float(i)))


def position_between(before: float | None, after: float | None) -> float:
    """The midpoint rule shared with the browser (lib/pipeline.ts)."""
    if after is None:
        return 1.0 if before is None else before + 1.0
    if before is None:
        return after - 1.0
    return (before + after) / 2


def move_deal(conn: Connection, deal_id: int, stage: str, before_id: int | None, after_id: int | None) -> None:
    """Drop a card in `stage`, between the card above (`before_id`) and the card below (`after_id`)."""
    old = dict(get_deal(conn, deal_id))

    def neighbour(nid: int | None):
        if nid is None:
            return None
        if not 0 < nid <= MAX_ID:  # an id no card can have (and too large for SQLite)
            raise FieldErrors({"position": "These cards are not in that column"})
        row = conn.execute(select(deals.c.stage, deals.c.position).where(deals.c.id == nid)).mappings().first()
        if row is None or row["stage"] != stage or nid == deal_id:
            raise FieldErrors({"position": "These cards are not in that column"})
        return row["position"]

    before, after = neighbour(before_id), neighbour(after_id)
    if before is not None and after is not None:
        if before >= after:
            raise FieldErrors({"position": "These cards are not in that column"})
        if after - before < MIN_GAP:
            renumber(conn, stage, exclude=deal_id)
            before, after = neighbour(before_id), neighbour(after_id)

    if before_id is None and after_id is None:
        # No visible neighbours (a filter hides the column's cards): the top of the column, like a new deal.
        lowest = conn.execute(
            select(func.min(deals.c.position)).where(deals.c.stage == stage, deals.c.id != deal_id)
        ).scalar()
        position = 1.0 if lowest is None else lowest - 1.0
    else:
        position = position_between(before, after)
    values = {"position": position, "updated_at": clock.now()}
    values.update(stage_change_values(old, stage, {}, clock.today()))
    conn.execute(update(deals).where(deals.c.id == deal_id).values(**values))
    if stage != old["stage"]:
        log_stage_change(conn, deal_id, old["contact_id"], old["stage"], stage)
