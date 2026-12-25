from datetime import date

import pytest

from app.crm.stages import PROBABILITY, STAGES, apply_stage_rules
from app.errors import FieldError

TODAY = date(2026, 6, 15)
EXPECTED = date(2026, 8, 1)


def deal(stage="Proposal", **extra):
    closed = stage in ("Won", "Lost")
    return {
        "stage": stage,
        "probability": PROBABILITY[stage],
        "close_date": date(2026, 5, 1) if closed else EXPECTED,
        "previous_close_date": None,
        **extra,
    }


def save(old, **changes):
    """Apply the rules and give back the deal as it would then be saved."""
    outcome = apply_stage_rules(old, changes, TODAY)
    return {**(old or {}), **outcome.values}, outcome


def test_usual_probabilities():
    assert PROBABILITY == {
        "New": 5,
        "Qualified": 15,
        "Proposal": 30,
        "Negotiation": 50,
        "Won": 100,
        "Lost": 0,
    }


@pytest.mark.parametrize("stage", [s for s in STAGES if s != "Proposal"])
def test_a_new_stage_sets_its_probability_and_adds_an_entry(stage):
    saved, outcome = save(deal(probability=77), stage=stage)
    assert saved["probability"] == PROBABILITY[stage]
    assert outcome.moved == f"Moved from Proposal to {stage}"


@pytest.mark.parametrize("stage", ["Won", "Lost"])
def test_closing_sets_the_date_to_today_and_keeps_the_expected_one(stage):
    saved, _ = save(deal(), stage=stage)
    assert saved["close_date"] == TODAY
    assert saved["previous_close_date"] == EXPECTED


def test_only_winning_makes_the_contact_a_customer():
    assert save(deal(), stage="Won")[1].won
    assert not save(deal(), stage="Lost")[1].won
    assert not save(deal("Won"), stage="Proposal")[1].won


def test_reopening_brings_the_expected_date_back():
    won, _ = save(deal(), stage="Won")
    reopened, _ = save(won, stage="Negotiation")
    assert reopened["close_date"] == EXPECTED
    assert reopened["previous_close_date"] is None


def test_won_then_lost_then_reopened_keeps_the_first_expected_date():
    won, _ = save(deal(), stage="Won")
    lost, _ = save(won, stage="Lost")
    assert lost["previous_close_date"] == EXPECTED
    assert save(lost, stage="New")[0]["close_date"] == EXPECTED


@pytest.mark.parametrize("stage", ["Won", "Lost"])
def test_added_closed_then_reopened_has_no_date(stage):
    added, outcome = save(None, stage=stage)
    assert added["close_date"] == TODAY
    assert added["probability"] == PROBABILITY[stage]
    assert outcome.moved is None
    assert outcome.won == (stage == "Won")
    assert save(added, stage="Qualified")[0]["close_date"] is None


def test_a_new_deal_defaults_to_new():
    saved, outcome = save(None, name="X")
    assert (saved["stage"], saved["probability"], outcome.moved) == ("New", 5, None)


def test_a_probability_or_date_sent_with_the_stage_is_kept():
    saved, _ = save(deal(), stage="Negotiation", probability=80, close_date=date(2026, 9, 9))
    assert (saved["probability"], saved["close_date"]) == (80, date(2026, 9, 9))
    assert save(deal(), stage="Won", close_date=date(2026, 6, 1))[0]["close_date"] == date(
        2026, 6, 1
    )
    reopened, _ = save(deal("Won"), stage="New", close_date=date(2026, 7, 7))
    assert reopened["close_date"] == date(2026, 7, 7)


def test_a_probability_set_by_hand_stays_until_the_stage_changes():
    saved, _ = save(deal(), probability=65)
    assert saved["probability"] == 65
    assert save(saved, name="Renamed")[0]["probability"] == 65
    assert save(saved, stage="Negotiation")[0]["probability"] == 50


def test_clearing_the_probability_goes_back_to_the_usual_one():
    assert save(deal(probability=65), probability=None)[0]["probability"] == 30


@pytest.mark.parametrize("stage", ["Won", "Lost"])
def test_a_closed_deals_probability_is_fixed(stage):
    assert save(deal(stage), probability=40)[0]["probability"] == PROBABILITY[stage]
    assert save(deal(), stage=stage, probability=40)[0]["probability"] == PROBABILITY[stage]


@pytest.mark.parametrize(
    "old, changes",
    [
        (deal("Won"), {"close_date": date(2026, 6, 16)}),
        (deal(), {"stage": "Lost", "close_date": date(2026, 6, 16)}),
        (None, {"stage": "Won", "close_date": date(2026, 6, 16)}),
        (deal("Won"), {"close_date": None}),
    ],
)
def test_a_closed_deal_needs_a_date_today_or_earlier(old, changes):
    with pytest.raises(FieldError) as error:
        apply_stage_rules(old, changes, TODAY)
    assert "close_date" in error.value.errors


def test_the_same_stage_is_not_a_move():
    saved, outcome = save(deal(probability=65), stage="Proposal")
    assert outcome.moved is None
    assert (saved["probability"], saved["close_date"]) == (65, EXPECTED)
