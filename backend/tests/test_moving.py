from datetime import date, timedelta

import pytest


def column(api, stage):
    return [deal["name"] for deal in api.get("deals") if deal["stage"] == stage]


def move(api, deal, stage, after=None):
    body = {"stage": stage, "after_id": after["id"] if after else None}
    response = api.client.post(f"/api/deals/{deal['id']}/move", json=body)
    assert response.status_code == 200, response.text
    return response.json()


@pytest.fixture
def board(api):
    """New holds A, B, C from the top. New deals go to the top, so they're added in reverse."""
    return {name: api.add("deals", name=name) for name in "CBA"}


def test_new_deals_go_to_the_top(api, board):
    assert column(api, "New") == ["A", "B", "C"]


@pytest.mark.parametrize(
    "card, after, expected",
    [
        ("C", None, ["C", "A", "B"]),
        ("C", "A", ["A", "C", "B"]),
        ("A", "C", ["B", "C", "A"]),
    ],
)
def test_moving_within_a_column(api, board, card, after, expected):
    moved = move(api, board[card], "New", board[after] if after else None)
    assert column(api, "New") == expected
    assert moved["timeline"] == []


@pytest.mark.parametrize(
    "after, expected",
    [
        (None, ["X", "A", "B", "C"]),
        ("A", ["A", "X", "B", "C"]),
        ("C", ["A", "B", "C", "X"]),
    ],
)
def test_moving_between_columns(api, board, after, expected):
    other = api.add("deals", name="X", stage="Qualified")
    moved = move(api, other, "New", board[after] if after else None)
    assert column(api, "New") == expected
    assert (moved["probability"], moved["timeline"][0]["description"]) == (
        5,
        "Moved from Qualified to New",
    )


def test_moving_into_an_empty_column(api, board):
    move(api, board["B"], "Proposal")
    assert column(api, "Proposal") == ["B"]
    assert column(api, "New") == ["A", "C"]


def test_moving_in_won_keeps_the_older_hidden_deals_in_order(api, board):
    old = (date.today() - timedelta(days=200)).isoformat()
    api.add("deals", name="Old 2", stage="Won", close_date=old)
    recent = api.add("deals", name="Recent", stage="Won")
    api.add("deals", name="Old 1", stage="Won", close_date=old)
    move(api, board["A"], "Won", recent)
    assert column(api, "Won") == ["Old 1", "Recent", "A", "Old 2"]


def test_a_move_below_a_card_that_has_gone_is_refused(api, board):
    body = {"stage": "Proposal", "after_id": board["A"]["id"]}
    response = api.client.post(f"/api/deals/{board['B']['id']}/move", json=body)
    assert response.status_code == 422
    assert column(api, "New") == ["A", "B", "C"]


def test_a_stage_changed_in_the_form_goes_to_the_top(api, board):
    api.add("deals", name="X", stage="Proposal")
    api.change(f"deals/{board['C']['id']}", stage="Proposal")
    assert column(api, "Proposal") == ["C", "X"]
