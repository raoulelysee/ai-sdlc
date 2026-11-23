from backend.tests.mini_book import ACT, CONTACT, DEAL, ORG


def _ids(timeline):
    return [a["id"] for a in timeline]


def test_org_timeline(client):
    timeline = client.get(f"/api/organizations/{ORG['Acme Corp']}").json()["timeline"]
    # F4 (16 Nov), F1 (10 Nov), S1 (5 Nov), F5 (30 Oct): once each, newest first
    assert _ids(timeline) == [ACT["F4"], ACT["F1"], ACT["S1"], ACT["F5"]]


def test_cross_org_activity(client):
    body = {"type": "call", "description": "Joint call", "contact_id": CONTACT["Dana Ruiz"], "deal_id": DEAL["Charlie"]}
    new_id = client.post("/api/activities", json=body).json()["id"]
    for org in ("Acme Corp", "Bluefin Travel"):
        assert _ids(client.get(f"/api/organizations/{ORG[org]}").json()["timeline"]).count(new_id) == 1


def test_contact_and_deal_timelines(client):
    assert _ids(client.get(f"/api/contacts/{CONTACT['Priya Shah']}").json()["timeline"]) == [ACT["F3"]]
    assert _ids(client.get(f"/api/deals/{DEAL['Charlie']}").json()["timeline"]) == [ACT["F3"], ACT["F2"]]


def test_bluefin_timeline_has_shared_activity_once(client):
    # F3 is linked to Priya and to Charlie, both at Bluefin.
    assert _ids(client.get(f"/api/organizations/{ORG['Bluefin Travel']}").json()["timeline"]) == [ACT["F3"], ACT["F2"]]
