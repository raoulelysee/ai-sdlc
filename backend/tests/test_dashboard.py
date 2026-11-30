from datetime import date, timedelta

from fastapi.testclient import TestClient
from sqlalchemy import select

from backend.app import create_app
from backend.db import activities, create_tables, deals, make_engine
from backend.seed import seed_sample
from backend.tests.mini_book import ACT


def _get(client, today="2026-11-18"):
    response = client.get(f"/api/dashboard?today={today}")
    assert response.status_code == 200, response.text
    return response.json()


def test_revenue_12_months(client):
    body = _get(client)
    assert body["revenue_12m"] == 49000  # Echo 30,000 + Foxtrot 12,000 + India 7,000; Hotel is a day early
    assert body["won_12m"] == 3


def test_this_month_and_last(client):
    body = _get(client)
    assert body["this_month"] == 30000
    assert body["last_month"] == 12000


def test_win_rate(client):
    body = _get(client)
    assert body["lost_12m"] == 1
    assert body["win_rate"] == 75


def test_win_rate_no_closed_deals(empty_client):
    body = _get(empty_client)
    assert body["win_rate"] is None
    assert body["revenue_12m"] == 0
    assert len(body["months"]) == 12


def test_monthly_series(client):
    months = _get(client)["months"]
    assert [m["month"] for m in months] == [
        "2025-12",
        "2026-01",
        "2026-02",
        "2026-03",
        "2026-04",
        "2026-05",
        "2026-06",
        "2026-07",
        "2026-08",
        "2026-09",
        "2026-10",
        "2026-11",
    ]
    revenue = {m["month"]: m["revenue"] for m in months}
    assert revenue == {**{m["month"]: 0 for m in months}, "2025-12": 7000, "2026-10": 12000, "2026-11": 30000}
    won = {m["month"]: m["won"] for m in months if m["won"]}
    assert won == {"2025-12": 1, "2026-10": 1, "2026-11": 1}
    lost = {m["month"]: m["lost"] for m in months if m["lost"]}
    assert lost == {"2026-09": 1}


def test_window_moves_with_today(client):
    body = _get(client, "2026-12-01")
    assert body["months"][0]["month"] == "2026-01"
    assert body["months"][-1] == {"month": "2026-12", "revenue": 0, "won": 0, "lost": 0}
    assert body["revenue_12m"] == 42000  # India (Dec 2025) has left the window


def test_year_change(client):
    body = _get(client, "2027-01-01")
    assert body["months"][0]["month"] == "2026-02"
    assert body["months"][-1]["month"] == "2027-01"


def test_open_pipeline(client):
    pipeline = _get(client)["open"]
    assert pipeline["stages"] == [
        {"stage": "new", "count": 1, "value": 10000, "expected": 1000, "share": 13},
        {"stage": "qualified", "count": 1, "value": 20000, "expected": 5000, "share": 26},
        {"stage": "proposal", "count": 1, "value": 40000, "expected": 20000, "share": 51},
        {"stage": "negotiation", "count": 1, "value": 8000, "expected": 6000, "share": 10},
    ]
    assert (pipeline["count"], pipeline["value"], pipeline["expected"], pipeline["late"]) == (4, 78000, 32000, 1)


def test_follow_ups(client):
    groups = _get(client)["follow_ups"]
    assert [a["id"] for a in groups["overdue"]] == [ACT["F1"]]
    assert [a["id"] for a in groups["upcoming"]] == [ACT["F2"], ACT["F3"]]


def test_recent_activity(client):
    recent = _get(client)["recent"]
    assert [a["id"] for a in recent] == [ACT[k] for k in ("F4", "F3", "F2", "F1", "S1", "N1", "F5")]
    for i in range(13):
        client.post(
            "/api/activities",
            json={
                "type": "note",
                "description": f"Note {i}",
                "contact_id": 4,
                "occurred_at": f"2026-11-17T{8 + i % 10:02d}:{i:02d}",
            },
        )
    recent = _get(client)["recent"]
    assert len(recent) == 15  # 20 activities, the 15 newest
    times = [a["occurred_at"] for a in recent]
    assert times == sorted(times, reverse=True)
    assert ACT["F5"] not in [a["id"] for a in recent]


def test_bad_today(client):
    assert client.get("/api/dashboard?today=2026-13-01").status_code == 422


def test_matches_plain_count(db_file):
    """Sample book: every figure equals a count made in plain Python over the rows, independently of the SQL."""
    today = date(2026, 11, 18)
    engine = make_engine(db_file)
    create_tables(engine)
    seed_sample(engine, today)
    with engine.connect() as conn:
        rows = [dict(r) for r in conn.execute(select(deals)).mappings()]
        acts = [dict(r) for r in conn.execute(select(activities)).mappings()]
    engine.dispose()

    with TestClient(create_app(db_file)) as client:
        body = _get(client)

    months = []
    y, m = 2025, 12
    for _ in range(12):
        months.append((y, m))
        y, m = (y + 1, 1) if m == 12 else (y, m + 1)

    def in_window(d):
        return (d["close_date"].year, d["close_date"].month) in months

    won = [d for d in rows if d["stage"] == "won" and in_window(d)]
    lost = [d for d in rows if d["stage"] == "lost" and in_window(d)]
    assert body["won_12m"] == len(won)
    assert body["lost_12m"] == len(lost)
    assert body["revenue_12m"] == sum(d["value_cents"] for d in won) / 100
    assert body["win_rate"] == round(100 * len(won) / (len(won) + len(lost)))
    for point, (y, m) in zip(body["months"], months):
        month_won = [d for d in won if (d["close_date"].year, d["close_date"].month) == (y, m)]
        assert point["won"] == len(month_won)
        assert point["revenue"] == sum(d["value_cents"] for d in month_won) / 100
        assert point["lost"] == sum(1 for d in lost if (d["close_date"].year, d["close_date"].month) == (y, m))

    open_rows = [d for d in rows if d["stage"] in ("new", "qualified", "proposal", "negotiation")]
    assert body["open"]["count"] == len(open_rows)
    assert body["open"]["value"] == sum(d["value_cents"] for d in open_rows) / 100
    assert body["open"]["expected"] == sum(d["value_cents"] * d["probability"] for d in open_rows) / 10000
    assert body["open"]["late"] == sum(1 for d in open_rows if d["close_date"] < today) == 6
    for stage in body["open"]["stages"]:
        of_stage = [d for d in open_rows if d["stage"] == stage["stage"]]
        assert stage["count"] == len(of_stage)
        assert stage["value"] == sum(d["value_cents"] for d in of_stage) / 100

    open_follow_ups = [a for a in acts if a["follow_up_date"] and not a["done"]]
    assert len(body["follow_ups"]["overdue"]) == sum(1 for a in open_follow_ups if a["follow_up_date"] < today) == 5
    assert (
        len(body["follow_ups"]["upcoming"])
        == sum(1 for a in open_follow_ups if today <= a["follow_up_date"] <= today + timedelta(days=7))
        == 8
    )
    newest = sorted(acts, key=lambda a: (a["occurred_at"], a["id"]), reverse=True)[:15]
    assert [a["id"] for a in body["recent"]] == [a["id"] for a in newest]


def test_open_expected_matches_the_board(empty_client):
    """R8.7: the dashboard and the board add up the same per-deal figures, to the cent.

    Each $0.01 deal at Proposal (50%) is worth half a cent, rounded up to $0.01 per deal. Rounding the stage
    total instead gave $0.01 for two of them while the board showed $0.02.
    """
    client = empty_client
    org = client.post("/api/organizations", json={"name": "Rounding Org"}).json()["id"]
    for value, stage in [(0.01, "proposal"), (0.01, "proposal"), (0.29, "proposal"), (0.03, "qualified"), (5, "won")]:
        assert (
            client.post(
                "/api/deals", json={"name": "d", "organization_id": org, "stage": stage, "value": value}
            ).status_code
            == 201
        )
    deals = client.get("/api/deals").json()
    board = round(sum(d["expected"] for d in deals if d["stage"] not in ("won", "lost")), 2)
    figures = client.get("/api/dashboard").json()["open"]
    assert figures["expected"] == board == 0.18  # 0.01 + 0.01 + 0.15 + 0.01
    proposal = next(s for s in figures["stages"] if s["stage"] == "proposal")
    assert proposal["expected"] == 0.17
