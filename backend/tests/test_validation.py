"""Every case in shared/validation-cases.json, sent through the API."""

import json
from pathlib import Path

import pytest

DATA = json.loads(
    (Path(__file__).resolve().parents[2] / "shared" / "validation-cases.json").read_text(encoding="utf-8")
)
ENDPOINTS = {
    "organization": "/api/organizations",
    "contact": "/api/contacts",
    "deal": "/api/deals",
    "activity": "/api/activities",
}


def _label(case):
    shown = "<missing>" if case.get("omit") else repr(case.get("value"))
    return f"{case['record']}.{case['field']}={shown}"


@pytest.mark.parametrize("case", DATA["cases"], ids=_label)
def test_validation_case(client, case):
    body = dict(DATA["bases"][case["record"]])
    if case.get("omit"):
        body.pop(case["field"], None)
    else:
        body[case["field"]] = case["value"]
    response = client.post(ENDPOINTS[case["record"]], json=body)
    if "error" in case:
        assert response.status_code == 422, response.text
        assert response.json()[case["field"]] == case["error"]
    else:
        assert response.status_code == 201, response.text
        if "becomes" in case:
            assert response.json()[case["field"]] == case["becomes"]


def test_errors_all_at_once(client):
    response = client.post("/api/deals", json={"name": "", "organization_id": 1, "value": -1})
    assert response.status_code == 422
    assert response.json() == {"name": "Name is required", "value": "Value must be 0 or more"}


HUGE = 10**20  # larger than any SQLite integer


@pytest.mark.parametrize(
    "method, path",
    [
        ("GET", f"/api/deals/{HUGE}"),
        ("GET", f"/api/contacts/{HUGE}/delete-impact"),
        ("PATCH", f"/api/organizations/{HUGE}"),
        ("DELETE", f"/api/activities/{HUGE}"),
        ("POST", f"/api/deals/{HUGE}/move"),
        ("GET", "/api/deals/0"),
        ("GET", "/api/deals/abc"),
    ],
)
def test_impossible_record_id_is_not_found(client, method, path):
    response = client.request(method, path, json={"stage": "new"} if method in ("POST", "PATCH") else None)
    assert response.status_code == 404
    assert response.json() == {"detail": "Record not found"}


def test_huge_links_are_field_errors(client):
    response = client.post("/api/activities", json={"type": "note", "description": "x", "deal_id": HUGE})
    assert response.status_code == 422
    assert response.json() == {"deal_id": "Choose a deal"}
    response = client.patch("/api/deals/1", json={"contact_id": HUGE})
    assert response.json() == {"contact_id": "Choose a contact"}


@pytest.mark.parametrize("field", ["before_id", "after_id"])
def test_huge_neighbour_is_refused(client, field):
    response = client.post("/api/deals/1/move", json={"stage": "won", field: HUGE})
    assert response.status_code == 422
    assert response.json() == {"position": "These cards are not in that column"}


@pytest.mark.parametrize("path", ["/api/dashboard", "/api/activities/follow-ups"])
def test_last_possible_year_is_refused(client, path):
    response = client.get(f"{path}?today=9999-12-31")
    assert response.status_code == 422
    assert response.json() == {"today": "Enter a date, like 2026-11-18"}
