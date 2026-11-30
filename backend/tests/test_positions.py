"""A column holding A at 1.0, B at 2.0 and C at 3.0, plus D waiting in another column."""

import pytest
from sqlalchemy import select, update

from backend.db import deals
from backend.tests.mini_book import DEAL


@pytest.fixture
def board(empty_client):
    client = empty_client
    org = client.post("/api/organizations", json={"name": "Board Org"}).json()["id"]
    ids = {}
    for name in ("A", "B", "C"):
        ids[name] = client.post("/api/deals", json={"name": name, "organization_id": org, "stage": "proposal"}).json()[
            "id"
        ]
    for name in ("D",):
        ids[name] = client.post("/api/deals", json={"name": name, "organization_id": org, "stage": "new"}).json()["id"]
    engine = client.app.state.engine
    with engine.begin() as conn:
        for pos, name in enumerate(("A", "B", "C"), start=1):
            conn.execute(update(deals).where(deals.c.id == ids[name]).values(position=float(pos)))
    return client, ids, org


def _order(client, stage):
    cards = [d for d in client.get("/api/deals").json() if d["stage"] == stage]
    return [d["name"] for d in sorted(cards, key=lambda d: (d["position"], d["id"]))]


def _move(client, deal_id, stage, before=None, after=None):
    return client.post(f"/api/deals/{deal_id}/move", json={"stage": stage, "before_id": before, "after_id": after})


def test_drop_between(board):
    client, ids, _ = board
    deal = _move(client, ids["D"], "proposal", ids["A"], ids["B"]).json()
    assert deal["position"] == 1.5
    assert _order(client, "proposal") == ["A", "D", "B", "C"]


def test_drop_top(board):
    client, ids, _ = board
    assert _move(client, ids["D"], "proposal", None, ids["A"]).json()["position"] == 0.0
    assert _order(client, "proposal")[0] == "D"


def test_drop_bottom(board):
    client, ids, _ = board
    assert _move(client, ids["D"], "proposal", ids["C"], None).json()["position"] == 4.0
    assert _order(client, "proposal")[-1] == "D"


def test_drop_into_empty_column(board):
    client, ids, _ = board
    assert _move(client, ids["D"], "won").json()["position"] == 1.0


def test_drop_with_no_visible_neighbours_goes_to_top(board):
    """A filter can hide every card of the target column; the drop must not tie a hidden card."""
    client, ids, _ = board
    assert _move(client, ids["D"], "proposal").json()["position"] == 0.0
    assert _order(client, "proposal") == ["D", "A", "B", "C"]
    # Moving the top card itself with no neighbours does not count it against itself.
    assert _move(client, ids["A"], "proposal").json()["position"] == -1.0


def test_many_drops_renumber(board):
    client, ids, org = board
    above = ids["A"]
    expected = ["A"]
    for i in range(100):
        name = f"D{i}"
        new_id = client.post("/api/deals", json={"name": name, "organization_id": org, "stage": "new"}).json()["id"]
        response = _move(client, new_id, "proposal", above, ids["B"])
        assert response.status_code == 200
        above = new_id
        expected.append(name)
    expected += ["B", "C"]
    assert _order(client, "proposal") == expected
    # The gap ran out of precision at least once, so the column was renumbered to whole numbers.
    with client.app.state.engine.connect() as conn:
        a_pos = conn.execute(select(deals.c.position).where(deals.c.id == ids["A"])).scalar()
    assert a_pos == 1.0
    assert len({d["position"] for d in client.get("/api/deals").json() if d["stage"] == "proposal"}) == 103


def test_neighbours_must_match_stage(board):
    client, ids, _ = board
    before = client.get(f"/api/deals/{ids['D']}").json()
    response = _move(client, ids["D"], "proposal", ids["D"], ids["B"])
    assert response.status_code == 422
    response = _move(client, ids["A"], "won", ids["B"], None)
    assert response.status_code == 422
    assert response.json() == {"position": "These cards are not in that column"}
    assert client.get(f"/api/deals/{ids['D']}").json() == before
    assert _order(client, "proposal") == ["A", "B", "C"]


def test_move_unknown_deal(board):
    client, _, _ = board
    assert _move(client, 9999, "won").status_code == 404


def test_move_applies_stage_rules(client):
    deal = _move(client, DEAL["Charlie"], "won", DEAL["Echo"], DEAL["Foxtrot"]).json()
    assert deal["position"] == 1.5
    assert deal["stage"] == "won"
    assert deal["probability"] == 100
    assert deal["close_date"] == "2026-11-18"
    timeline = client.get(f"/api/deals/{DEAL['Charlie']}").json()["timeline"]
    assert timeline[0]["description"] == "Moved from Proposal to Won"
