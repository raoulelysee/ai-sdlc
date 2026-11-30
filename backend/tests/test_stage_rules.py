from datetime import date

from backend import clock
from backend.tests.mini_book import CONTACT, DEAL, ORG


def _deal(client, name):
    return client.get(f"/api/deals/{DEAL[name]}").json()


def _stage_changes(client, deal_id):
    return [a for a in client.get(f"/api/deals/{deal_id}").json()["timeline"] if a["type"] == "stage_change"]


def _type_probability(client, name, value):
    response = client.patch(f"/api/deals/{DEAL[name]}", json={"probability": value})
    assert response.status_code == 200
    assert response.json()["probability"] == value


def test_new_deal_takes_stage_probability(client):
    response = client.post(
        "/api/deals", json={"name": "Kilo", "organization_id": ORG["Acme Corp"], "stage": "proposal"}
    )
    assert response.status_code == 201
    assert response.json()["probability"] == 50


def test_new_deal_keeps_typed_probability(client):
    body = {"name": "Kilo", "organization_id": ORG["Acme Corp"], "stage": "proposal", "probability": 60}
    assert client.post("/api/deals", json=body).json()["probability"] == 60


def test_stage_change_resets_probability(client):
    _type_probability(client, "Charlie", 60)
    response = client.patch(f"/api/deals/{DEAL['Charlie']}", json={"stage": "negotiation"})
    assert response.json()["probability"] == 75


def test_stage_change_adds_activity(client):
    client.patch(f"/api/deals/{DEAL['Charlie']}", json={"stage": "negotiation"})
    changes = _stage_changes(client, DEAL["Charlie"])
    assert len(changes) == 1
    change = changes[0]
    assert change["description"] == "Moved from Proposal to Negotiation"
    assert change["deal_id"] == DEAL["Charlie"]
    assert change["contact_id"] == CONTACT["Priya Shah"]
    assert change["occurred_at"].startswith("2026-11-18T")


def test_stage_change_without_contact(client):
    client.post(f"/api/deals/{DEAL['Delta']}/move", json={"stage": "won"})
    changes = _stage_changes(client, DEAL["Delta"])
    assert len(changes) == 1
    assert changes[0]["contact_id"] is None
    assert changes[0]["deal_id"] == DEAL["Delta"]


def test_move_in_same_column_keeps_probability(client):
    _type_probability(client, "Charlie", 60)
    response = client.post(f"/api/deals/{DEAL['Charlie']}/move", json={"stage": "proposal"})
    assert response.status_code == 200
    assert response.json()["probability"] == 60
    assert _stage_changes(client, DEAL["Charlie"]) == []


def test_other_edit_keeps_probability(client):
    _type_probability(client, "Charlie", 60)
    response = client.patch(f"/api/deals/{DEAL['Charlie']}", json={"value": 45000})
    assert response.json()["probability"] == 60
    assert response.json()["value"] == 45000
    assert _stage_changes(client, DEAL["Charlie"]) == []


def test_same_stage_is_not_a_change(client):
    client.patch(f"/api/deals/{DEAL['Charlie']}", json={"stage": "proposal"})
    assert _stage_changes(client, DEAL["Charlie"]) == []


def test_won_sets_close_date_today(client):
    deal = client.post(f"/api/deals/{DEAL['Alpha']}/move", json={"stage": "won"}).json()
    assert deal["close_date"] == "2026-11-18"
    assert deal["probability"] == 100


def test_lost_sets_close_date_today(client):
    deal = client.post(f"/api/deals/{DEAL['Alpha']}/move", json={"stage": "lost"}).json()
    assert deal["close_date"] == "2026-11-18"
    assert deal["probability"] == 0


def test_won_from_the_form_sets_close_date_today(client):
    deal = client.patch(f"/api/deals/{DEAL['Alpha']}", json={"stage": "won"}).json()
    assert deal["close_date"] == "2026-11-18"


def test_reopen_keeps_close_date(client):
    deal = client.post(f"/api/deals/{DEAL['Echo']}/move", json={"stage": "negotiation"}).json()
    assert deal["close_date"] == "2026-11-05"
    assert deal["probability"] == 75
    assert deal["late"] is True


def test_late_rule(client):
    assert _deal(client, "Bravo")["late"] is True
    assert _deal(client, "Charlie")["late"] is False
    assert _deal(client, "Echo")["late"] is False


def test_late_boundary(client):
    body = {"name": "Boundary", "organization_id": ORG["Acme Corp"], "stage": "new", "close_date": "2026-11-18"}
    deal_id = client.post("/api/deals", json=body).json()["id"]
    assert client.get(f"/api/deals/{deal_id}").json()["late"] is False
    clock.set_today(date(2026, 11, 19))
    assert client.get(f"/api/deals/{deal_id}").json()["late"] is True


def test_stage_and_typed_probability_together(client):
    # Pending the owner's answer (docs/plan.md, Risks): the typed value wins.
    response = client.patch(f"/api/deals/{DEAL['Charlie']}", json={"stage": "negotiation", "probability": 60})
    assert response.json()["probability"] == 60
    assert response.json()["stage"] == "negotiation"
