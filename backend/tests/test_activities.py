from backend.tests.mini_book import ACT, CONTACT, DEAL


def _create(client, **links):
    return client.post("/api/activities", json={"type": "call", "description": "Call about renewal", **links})


def test_create_on_contact(client):
    response = _create(client, contact_id=CONTACT["Tom Becker"])
    assert response.status_code == 201
    assert response.json()["contact_id"] == CONTACT["Tom Becker"] and response.json()["deal_id"] is None


def test_create_on_deal(client):
    response = _create(client, deal_id=DEAL["Alpha"])
    assert response.status_code == 201
    assert response.json()["deal_id"] == DEAL["Alpha"] and response.json()["contact_id"] is None


def test_create_on_both(client):
    response = _create(client, contact_id=CONTACT["Dana Ruiz"], deal_id=DEAL["Alpha"])
    assert response.status_code == 201
    body = response.json()
    assert (body["contact_id"], body["deal_id"]) == (CONTACT["Dana Ruiz"], DEAL["Alpha"])
    assert body["occurred_at"].startswith("2026-11-18T")


def test_create_without_link(client):
    response = _create(client)
    assert response.status_code == 422
    assert response.json() == {"link": "Link it to a contact or a deal"}


def test_stage_change_is_read_only(client):
    for response in (
        client.patch(f"/api/activities/{ACT['S1']}", json={"description": "Edited"}),
        client.delete(f"/api/activities/{ACT['S1']}"),
    ):
        assert response.status_code == 403
        assert response.json() == {"detail": "Stage changes can't be edited"}


def test_mark_done(client):
    response = client.patch(f"/api/activities/{ACT['F1']}", json={"done": True})
    assert response.status_code == 200 and response.json()["done"] is True
    groups = client.get("/api/activities/follow-ups?today=2026-11-18").json()
    assert ACT["F1"] not in [a["id"] for a in groups["overdue"] + groups["upcoming"]]


def test_edit_description(client):
    response = client.patch(f"/api/activities/{ACT['F1']}", json={"description": "Call Dana about seats"})
    assert response.json()["description"] == "Call Dana about seats"
