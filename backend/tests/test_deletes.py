import pytest

from backend.services import deletes
from backend.tests.helpers import activity_rows, contacts, deals, row, table_hash
from backend.tests.mini_book import ACT, CONTACT, DEAL, ORG


def test_org_delete_impact(client):
    response = client.get(f"/api/organizations/{ORG['Acme Corp']}/delete-impact")
    assert response.json() == {"contacts": 2, "deals": 4, "activities": 0}


def test_org_delete(client, engine):
    before = activity_rows(engine)
    assert client.delete(f"/api/organizations/{ORG['Acme Corp']}").status_code == 204
    for name in ("Dana Ruiz", "Tom Becker"):
        assert row(engine, contacts, CONTACT[name])["organization_id"] is None
    for name in ("Alpha", "Bravo", "Echo", "Golf"):
        assert row(engine, deals, DEAL[name])["organization_id"] is None
    assert activity_rows(engine) == before
    assert client.get(f"/api/organizations/{ORG['Acme Corp']}").status_code == 404


def test_contact_delete(client, engine):
    assert client.delete(f"/api/contacts/{CONTACT['Priya Shah']}").status_code == 204
    f3 = activity_rows(engine)[ACT["F3"]]
    assert f3["contact_id"] is None and f3["deal_id"] == DEAL["Charlie"]
    assert row(engine, deals, DEAL["Charlie"])["contact_id"] is None
    assert row(engine, deals, DEAL["Foxtrot"])["contact_id"] is None
    assert row(engine, contacts, CONTACT["Priya Shah"]) is None


def test_contact_delete_removes_own_activities(client, engine):
    assert client.get(f"/api/contacts/{CONTACT['Sam Okoro']}/delete-impact").json() == {
        "deals": 0,
        "activities": 1,
        "kept_activities": 0,
    }
    client.delete(f"/api/contacts/{CONTACT['Sam Okoro']}")
    assert ACT["N1"] not in activity_rows(engine)


def test_deal_delete(client, engine):
    # Spec Concern 2: stage changes go with the deal, even when they are also linked to its contact.
    assert client.get(f"/api/deals/{DEAL['Echo']}/delete-impact").json() == {"activities": 1, "kept_activities": 0}
    assert client.delete(f"/api/deals/{DEAL['Echo']}").status_code == 204
    assert ACT["S1"] not in activity_rows(engine)
    assert row(engine, deals, DEAL["Echo"]) is None
    timeline = client.get(f"/api/contacts/{CONTACT['Dana Ruiz']}").json()["timeline"]
    assert all(a["type"] != "stage_change" for a in timeline)


def test_deal_delete_keeps_contact_activities(client, engine):
    """A note linked to both the deal and a contact stays with the contact."""
    note = client.post(
        "/api/activities",
        json={
            "type": "note",
            "description": "Shared note",
            "contact_id": CONTACT["Dana Ruiz"],
            "deal_id": DEAL["Echo"],
        },
    ).json()
    assert client.get(f"/api/deals/{DEAL['Echo']}/delete-impact").json() == {"activities": 1, "kept_activities": 1}
    client.delete(f"/api/deals/{DEAL['Echo']}")
    kept = activity_rows(engine)[note["id"]]
    assert kept["deal_id"] is None and kept["contact_id"] == CONTACT["Dana Ruiz"]


def test_deal_delete_removes_own_activities(client, engine):
    assert client.get(f"/api/deals/{DEAL['Bravo']}/delete-impact").json() == {"activities": 1, "kept_activities": 0}
    client.delete(f"/api/deals/{DEAL['Bravo']}")
    assert ACT["F5"] not in activity_rows(engine)


def test_activity_delete(client, engine):
    before = activity_rows(engine)
    assert client.delete(f"/api/activities/{ACT['F2']}").status_code == 204
    after = activity_rows(engine)
    del before[ACT["F2"]]
    assert after == before


def test_delete_is_all_or_nothing(client, engine, monkeypatch):
    before = table_hash(engine)

    def fail(*_args, **_kwargs):
        raise RuntimeError("disk full")

    monkeypatch.setattr(deletes, "_delete_row", fail)
    with pytest.raises(RuntimeError):
        client.delete(f"/api/contacts/{CONTACT['Priya Shah']}")
    assert table_hash(engine) == before


def test_delete_unknown(client):
    assert client.delete("/api/organizations/9999").status_code == 404
    assert client.get("/api/organizations/9999/delete-impact").status_code == 404
