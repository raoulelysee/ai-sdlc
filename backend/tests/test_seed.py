import time
from collections import Counter
from datetime import date, datetime, timedelta

from sqlalchemy import func, insert, select

from backend import seed
from backend.db import create_tables, make_engine, organizations
from backend.tests.helpers import table_hash
from backend.tests.mini_book import TODAY


def _seed_file(path, monkeypatch, *args):
    monkeypatch.setenv("ACCOUNTABLE_DB", str(path))
    return seed.main(list(args))


def test_seed_is_deterministic(tmp_path, monkeypatch):
    a, b = tmp_path / "a.db", tmp_path / "b.db"
    assert _seed_file(a, monkeypatch, "--today", "2026-11-18") == 0
    assert _seed_file(b, monkeypatch, "--today", "2026-11-18") == 0
    ea, eb = make_engine(a), make_engine(b)
    try:
        assert table_hash(ea) == table_hash(eb)
    finally:
        ea.dispose()
        eb.dispose()


def test_seed_uses_the_today_option(tmp_path, monkeypatch):
    by_command, by_hand = tmp_path / "cmd.db", tmp_path / "hand.db"
    assert _seed_file(by_command, monkeypatch, "--today", "2026-11-18") == 0
    hand = make_engine(by_hand)
    create_tables(hand)
    seed.load(hand, seed.generate(date(2026, 11, 18)))
    cmd = make_engine(by_command)
    try:
        assert table_hash(cmd) == table_hash(hand)
    finally:
        cmd.dispose()
        hand.dispose()


def test_seed_moves_with_today():
    first = seed.generate(date(2026, 11, 18))
    later = seed.generate(date(2026, 12, 18))
    shift = timedelta(days=30)
    for table in first:
        assert len(first[table]) == len(later[table])
        for old, new in zip(first[table], later[table]):
            for key, value in old.items():
                if isinstance(value, (date, datetime)):
                    assert new[key] == value + shift, (table, key)
                else:
                    assert new[key] == value, (table, key)


def test_seed_shape():
    data = seed.generate(TODAY)
    orgs, people, deals, acts = data["organizations"], data["contacts"], data["deals"], data["activities"]

    assert 35 <= len(orgs) <= 45
    assert len({o["industry"] for o in orgs}) == 8

    assert 110 <= len(people) <= 130
    share = Counter(p["status"] for p in people)
    assert abs(share["lead"] / len(people) - 0.5) <= 0.10
    assert abs(share["qualified"] / len(people) - 0.25) <= 0.10
    assert abs(share["customer"] / len(people) - 0.25) <= 0.10
    assert sum(1 for p in people if p["organization_id"] is None) >= 3

    assert 85 <= len(deals) <= 95
    assert all(5_000_00 <= d["value_cents"] <= 150_000_00 for d in deals)
    assert {d["stage"] for d in deals} == {"new", "qualified", "proposal", "negotiation", "won", "lost"}
    window_start = date(TODAY.year - 1, TODAY.month, 1) + timedelta(days=31)
    window_start = window_start.replace(day=1)
    closed_months = {
        (d["close_date"].year, d["close_date"].month)
        for d in deals
        if d["stage"] in ("won", "lost") and d["close_date"] >= window_start
    }
    assert len(closed_months) >= 10
    open_deals = [d for d in deals if d["stage"] not in ("won", "lost")]
    late = [d for d in open_deals if d["close_date"] < TODAY]
    assert 5 <= len(late) <= 7
    assert all(d["close_date"] <= TODAY + timedelta(days=123) for d in open_deals)

    open_follow_ups = [a for a in acts if a["follow_up_date"] and not a["done"]]
    upcoming = [a for a in open_follow_ups if TODAY <= a["follow_up_date"] <= TODAY + timedelta(days=7)]
    overdue = [a for a in open_follow_ups if a["follow_up_date"] < TODAY]
    assert len(upcoming) == 8
    assert len(overdue) == 5
    assert len(open_follow_ups) == 13
    assert 380 <= len(acts) <= 420
    assert all(a["contact_id"] or a["deal_id"] for a in acts)


def test_seed_refuses_existing_db(tmp_path, monkeypatch, capsys):
    path = tmp_path / "mine.db"
    engine = make_engine(path)
    create_tables(engine)
    with engine.begin() as conn:
        conn.execute(insert(organizations).values(name="Keep me"))
    before = table_hash(engine)
    assert _seed_file(path, monkeypatch) == 1
    assert "--reset" in capsys.readouterr().err
    assert table_hash(engine) == before
    engine.dispose()


def test_seed_reset(tmp_path, monkeypatch):
    path, fresh = tmp_path / "mine.db", tmp_path / "fresh.db"
    engine = make_engine(path)
    create_tables(engine)
    with engine.begin() as conn:
        conn.execute(insert(organizations).values(name="Stale Org"))
    engine.dispose()
    assert _seed_file(path, monkeypatch, "--reset", "--today", "2026-11-18") == 0
    assert _seed_file(fresh, monkeypatch, "--today", "2026-11-18") == 0
    e1, e2 = make_engine(path), make_engine(fresh)
    try:
        with e1.connect() as conn:
            assert conn.execute(select(func.count()).where(organizations.c.name == "Stale Org")).scalar() == 0
        assert table_hash(e1) == table_hash(e2)
    finally:
        e1.dispose()
        e2.dispose()


def test_seed_large(tmp_path, monkeypatch):
    started = time.perf_counter()
    assert _seed_file(tmp_path / "large.db", monkeypatch, "--today", "2026-11-18", "--scale", "large") == 0
    elapsed = time.perf_counter() - started
    engine = make_engine(tmp_path / "large.db")
    from backend.db import activities, contacts, deals

    with engine.connect() as conn:
        counts = [
            conn.execute(select(func.count()).select_from(t)).scalar()
            for t in (organizations, contacts, deals, activities)
        ]
    engine.dispose()
    assert counts == [1000, 5000, 2000, 20000]
    assert elapsed < 60
