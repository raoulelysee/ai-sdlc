from backend.tests.mini_book import ORG


def test_org_list_counts(client):
    acme = next(o for o in client.get("/api/organizations").json() if o["id"] == ORG["Acme Corp"])
    assert acme["contacts_count"] == 2
    assert acme["open_deals_count"] == 2
    assert acme["open_value"] == 30000


def test_contacts_status_filter(client):
    names = [c["name"] for c in client.get("/api/contacts?status=lead").json()]
    assert sorted(names) == ["Priya Shah", "Sam Okoro"]
    assert client.get("/api/contacts?status=vip").status_code == 422
