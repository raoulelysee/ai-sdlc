"""Every case in shared/validation-cases.json, sent through the API."""

import json
from pathlib import Path

import pytest

DATA = json.loads((Path(__file__).resolve().parents[2] / "shared" / "validation-cases.json").read_text(encoding="utf-8"))
ENDPOINTS = {"organization": "/api/organizations", "contact": "/api/contacts", "deal": "/api/deals", "activity": "/api/activities"}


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
