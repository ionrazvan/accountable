def descriptions(record):
    return [item["description"] for item in record["timeline"]]


def test_newest_first(api):
    contact = api.add("contacts")
    for day in ("02", "03", "01"):
        api.add(
            "activities",
            contact_id=contact["id"],
            description=day,
            happened_at=f"2026-01-{day}T10:00:00Z",
        )
    record = api.get(f"contacts/{contact['id']}")
    assert descriptions(record) == ["03", "02", "01"]
    assert record["timeline"][0]["happened_at"] == "2026-01-03T10:00:00+00:00"


def test_a_contacts_timeline_follows_the_deals_main_contact(api):
    first, second = api.add("contacts", name="First"), api.add("contacts", name="Second")
    deal = api.add("deals", name="Shelving", contact_id=first["id"])
    api.add("activities", deal_id=deal["id"], description="Call")
    api.change(f"deals/{deal['id']}", stage="Proposal")

    timeline = api.get(f"contacts/{first['id']}")["timeline"]
    assert [item["description"] for item in timeline] == ["Moved from New to Proposal", "Call"]
    assert {item["deal_name"] for item in timeline} == {"Shelving"}

    api.change(f"deals/{deal['id']}", contact_id=second["id"])
    assert api.get(f"contacts/{first['id']}")["timeline"] == []
    assert len(api.get(f"contacts/{second['id']}")["timeline"]) == 2


def test_editing_marking_done_and_deleting(api):
    contact = api.add("contacts")
    activity = api.add(
        "activities", contact_id=contact["id"], description="Ring", follow_up_date="2026-01-01"
    )
    path = f"activities/{activity['id']}"
    assert api.change(path, done=True)["done"] is True
    assert api.get("dashboard")["follow_ups"] == []
    assert api.change(path, done=False, description="Ring again")["description"] == "Ring again"
    assert len(api.get("dashboard")["follow_ups"]) == 1
    assert api.client.delete(f"/api/{path}").status_code == 204
    assert api.get(f"contacts/{contact['id']}")["timeline"] == []


def test_a_moved_entry_cannot_be_changed(api):
    deal = api.add("deals")
    entry = api.change(f"deals/{deal['id']}", stage="Lost")["timeline"][0]
    path = f"/api/activities/{entry['id']}"
    assert api.client.patch(path, json={"description": "x"}).status_code == 422
    assert api.client.delete(path).status_code == 422
