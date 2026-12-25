from datetime import UTC, datetime, timedelta

import pytest


@pytest.fixture
def linked(api):
    organization = api.add("organizations", name="Northwind")
    contact = api.add("contacts", name="Priya", organization_id=organization["id"])
    deal = api.add(
        "deals", name="Shelving", organization_id=organization["id"], contact_id=contact["id"]
    )
    api.add("activities", contact_id=contact["id"], description="On the contact")
    api.add("activities", deal_id=deal["id"], description="On the deal")
    return organization, contact, deal


def descriptions(record):
    return [item["description"] for item in record["timeline"]]


def delete(api, path):
    assert api.client.delete(f"/api/{path}").status_code == 204


def test_deleting_an_organization_keeps_its_contacts_and_deals(api, linked):
    organization, contact, deal = linked
    delete(api, f"organizations/{organization['id']}")
    contact = api.get(f"contacts/{contact['id']}")
    assert contact["organization_id"] is None
    assert api.get(f"deals/{deal['id']}")["organization_id"] is None
    assert len(contact["timeline"]) == 2


def test_deleting_a_contact_keeps_their_deals(api, linked):
    _, contact, deal = linked
    delete(api, f"contacts/{contact['id']}")
    deal = api.get(f"deals/{deal['id']}")
    assert (deal["contact_id"], descriptions(deal)) == (None, ["On the deal"])
    assert api.get("organizations")[0]["contact_count"] == 0


def test_deleting_a_deal_removes_only_its_own_activities(api, linked):
    _, contact, deal = linked
    delete(api, f"deals/{deal['id']}")
    assert descriptions(api.get(f"contacts/{contact['id']}")) == ["On the contact"]
    assert api.get("organizations")[0]["contact_count"] == 1


def test_each_organizations_counts(api):
    organization = api.add("organizations", name="A")
    api.add("organizations", name="B")
    for _ in range(2):
        api.add("contacts", organization_id=organization["id"])
    for stage, value in [("New", 1000), ("Proposal", 250), ("Won", 9999), ("Lost", 5)]:
        api.add("deals", organization_id=organization["id"], stage=stage, value_cents=value)
    first, second = api.get("organizations")
    assert (
        first["contact_count"],
        first["open_deal_count"],
        first["open_value_cents"],
        first["deal_count"],
    ) == (2, 2, 1250, 4)
    assert (second["contact_count"], second["open_deal_count"], second["open_value_cents"]) == (
        0,
        0,
        0,
    )


@pytest.mark.parametrize(
    "given, saved",
    [
        ("example.com", "https://example.com"),
        ("http://example.com/a", "http://example.com/a"),
        ("HTTPS://Example.com", "HTTPS://Example.com"),
        ("example.com:8080", "https://example.com:8080"),
        ("  ", ""),
    ],
)
def test_a_website_is_saved_as_a_web_address(api, given, saved):
    assert api.add("organizations", website=given)["website"] == saved


def future():
    return (datetime.now(UTC) + timedelta(hours=1)).isoformat()


@pytest.mark.parametrize(
    "kind, body, field",
    [
        ("organizations", {}, "name"),
        ("organizations", {"name": "   "}, "name"),
        ("organizations", {"name": "A", "website": "not a site"}, "website"),
        ("organizations", {"name": "A", "website": "ftp://example.com"}, "website"),
        ("organizations", {"name": "A", "website": "javascript:alert(1)"}, "website"),
        ("organizations", {"name": "A", "website": "mailto:a@example.com"}, "website"),
        ("contacts", {"name": "A", "email": "name@example"}, "email"),
        ("contacts", {"name": "A", "organization_id": 99}, "organization_id"),
        ("contacts", {"name": "A", "status": "Friend"}, "status"),
        ("deals", {"name": "A", "value_cents": -1}, "value_cents"),
        ("deals", {"name": "A", "probability": -1}, "probability"),
        ("deals", {"name": "A", "probability": 101}, "probability"),
        ("deals", {"name": "A", "contact_id": 99}, "contact_id"),
        ("activities", {"contact_id": 1, "description": ""}, "description"),
        (
            "activities",
            {"contact_id": 1, "description": "A", "happened_at": "FUTURE"},
            "happened_at",
        ),
        ("activities", {"description": "A"}, "contact_id"),
        ("activities", {"contact_id": 1, "deal_id": 1, "description": "A"}, "contact_id"),
    ],
)
def test_bad_input_names_the_field(api, kind, body, field):
    api.add("contacts")
    api.add("deals")
    if body.get("happened_at") == "FUTURE":
        body = body | {"happened_at": future()}
    response = api.client.post(f"/api/{kind}", json=body)
    assert response.status_code == 422, response.text
    assert field in response.json()["errors"]


@pytest.mark.parametrize(
    "kind, changes, field",
    [
        ("organizations", {"name": ""}, "name"),
        ("contacts", {"name": None}, "name"),
        ("deals", {"stage": None}, "stage"),
    ],
)
def test_a_change_is_checked_too(api, kind, changes, field):
    record = api.add(kind)
    response = api.client.patch(f"/api/{kind}/{record['id']}", json=changes)
    assert response.status_code == 422
    assert field in response.json()["errors"]


@pytest.mark.parametrize("kind", ["organizations", "contacts", "deals"])
def test_a_missing_record_is_a_404(client, kind):
    for response in (
        client.get(f"/api/{kind}/99"),
        client.patch(f"/api/{kind}/99", json={}),
        client.delete(f"/api/{kind}/99"),
    ):
        assert response.status_code == 404


def test_missing_activities_and_moves_are_404(client):
    assert client.patch("/api/activities/99", json={}).status_code == 404
    assert client.delete("/api/activities/99").status_code == 404
    assert client.post("/api/deals/99/move", json={"stage": "New"}).status_code == 404


def test_a_deal_with_no_value_counts_as_zero(api):
    assert api.add("deals", value_cents=None)["value_cents"] == 0


@pytest.mark.parametrize("kind", ["contacts", "deals"])
def test_a_new_organization_is_saved_with_the_record(api, kind):
    record = api.add(kind, organization_name="Northwind")
    assert record["organization_name"] == "Northwind"
    changed = api.change(f"{kind}/{record['id']}", organization_name="Calder")
    assert changed["organization_name"] == "Calder"
    assert [each["name"] for each in api.get("organizations")] == ["Calder", "Northwind"]


@pytest.mark.parametrize(
    "kind, bad",
    [
        ("contacts", {"email": "nope"}),
        ("deals", {"contact_id": 99}),
        ("deals", {"stage": "Won", "close_date": "2999-01-01"}),
    ],
)
def test_neither_is_saved_if_one_fails(api, kind, bad):
    response = api.client.post(
        f"/api/{kind}", json={"name": "A", "organization_name": "Northwind", **bad}
    )
    assert response.status_code == 422
    assert api.get("organizations") == []
    assert api.get(kind) == []


def test_winning_makes_the_main_contact_a_customer(api):
    contact = api.add("contacts")
    deal = api.add("deals", contact_id=contact["id"])
    api.change(f"deals/{deal['id']}", stage="Won")
    assert api.get(f"contacts/{contact['id']}")["status"] == "Customer"
    api.change(f"deals/{deal['id']}", stage="New")
    assert api.get(f"contacts/{contact['id']}")["status"] == "Customer"


def test_a_deal_added_as_won_makes_a_customer_without_a_moved_entry(api):
    contact = api.add("contacts")
    deal = api.add("deals", contact_id=contact["id"], stage="Won")
    assert deal["timeline"] == []
    assert api.get(f"contacts/{contact['id']}")["status"] == "Customer"
