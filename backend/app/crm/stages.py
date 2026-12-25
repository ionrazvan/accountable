"""The pipeline's stages, and the one place their rules live (D5 to D8)."""

from dataclasses import dataclass
from datetime import date
from typing import Literal

from app.errors import FieldError

Stage = Literal["New", "Qualified", "Proposal", "Negotiation", "Won", "Lost"]

# Each stage's usual probability of close, in board order.
PROBABILITY: dict[Stage, int] = {
    "New": 5,
    "Qualified": 15,
    "Proposal": 30,
    "Negotiation": 50,
    "Won": 100,
    "Lost": 0,
}
STAGES = tuple(PROBABILITY)
CLOSED = ("Won", "Lost")
OPEN = tuple(stage for stage in STAGES if stage not in CLOSED)


@dataclass
class Outcome:
    values: dict  # what to save on the deal
    moved: str | None  # the timeline entry to add, if the stage changed
    won: bool  # the deal has just been won, so its main contact is now a customer


def apply_stage_rules(old, changes: dict, today: date) -> Outcome:
    """Work out what a new or changed deal should be saved as.

    `old` is the saved deal, or None for a new one. `changes` holds only what the user sent,
    so a probability or close date in it was entered by hand and is kept (D6).
    """
    values = dict(changes)
    old_stage = old["stage"] if old else None
    stage = changes.get("stage") or old_stage or "New"
    values["stage"] = stage
    entered_stage = stage != old_stage  # true for a new deal too
    closed = stage in CLOSED

    if entered_stage:
        if values.get("probability") is None:
            values["probability"] = PROBABILITY[stage]
        if closed:
            values["close_date"] = values.get("close_date") or today
            # Remember the expected date only when leaving an open stage (or starting closed).
            if old_stage not in CLOSED:
                values["previous_close_date"] = old["close_date"] if old else None
        elif old_stage in CLOSED:
            if "close_date" not in changes:
                values["close_date"] = old["previous_close_date"]
            values["previous_close_date"] = None
    elif "probability" in values and values["probability"] is None:
        values["probability"] = PROBABILITY[stage]

    if closed:
        values["probability"] = PROBABILITY[stage]
        close_date = values["close_date"] if "close_date" in values else old["close_date"]
        if close_date is None:
            raise FieldError("close_date", "A won or lost deal needs a close date")
        if close_date > today:
            raise FieldError("close_date", "A won or lost deal can't close in the future")

    moved = f"Moved from {old_stage} to {stage}" if old and entered_stage else None
    return Outcome(values, moved, won=stage == "Won" and entered_stage)
