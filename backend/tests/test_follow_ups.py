from backend.tests.mini_book import ACT


def _groups(client, today):
    body = client.get(f"/api/activities/follow-ups?today={today}").json()
    return [a["id"] for a in body["overdue"]], [a["id"] for a in body["upcoming"]]


def test_follow_up_groups(client):
    overdue, upcoming = _groups(client, "2026-11-18")
    assert overdue == [ACT["F1"]]
    assert upcoming == [ACT["F2"], ACT["F3"]]
    for name in ("F4", "F5"):
        assert ACT[name] not in overdue + upcoming


def test_follow_ups_on_last_day_of_month(client):
    overdue, _ = _groups(client, "2026-11-30")
    assert ACT["F4"] in overdue
    _, upcoming = _groups(client, "2026-11-25")
    assert ACT["F4"] in upcoming
