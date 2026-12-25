"""The checks on what comes in.

For a PATCH only the fields that were sent are used (`exclude_unset`), so the defaults below only
matter when adding a record.
"""

import re
from datetime import UTC, date, datetime, timedelta
from typing import Annotated, Literal
from urllib.parse import urlsplit

from pydantic import AfterValidator, BaseModel, ConfigDict, Field, StringConstraints

from app.crm.stages import Stage
from app.crm.tables import now_utc

Status = Literal["Lead", "Qualified", "Customer"]
ActivityType = Literal["Note", "Call", "Email"]


def required(label: str):
    def check(value: str) -> str:
        if not value:
            raise ValueError(f"Enter {label}")
        return value

    return AfterValidator(check)


def check_website(value: str) -> str:
    if not value:
        return ""
    if not re.match(r"[a-z][a-z0-9+.-]*://", value, re.IGNORECASE):
        value = f"https://{value}"
    try:
        parts = urlsplit(value)
        _ = parts.port  # raises if the port isn't a number
        valid = (
            parts.scheme.lower() in ("http", "https")
            and "." in (parts.hostname or "")
            and parts.username is None
            and not re.search(r"\s", value)
        )
    except ValueError:
        valid = False
    if not valid:
        raise ValueError("Enter a web address, such as example.com")
    return value


def check_email(value: str) -> str:
    if value and not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", value):
        raise ValueError("Enter an email address, such as name@example.com")
    return value


def check_happened_at(value: datetime) -> datetime:
    """Keep times as UTC without a time zone, and refuse the future."""
    if value.tzinfo:
        value = value.astimezone(UTC).replace(tzinfo=None)
    if value > now_utc() + timedelta(minutes=1):
        raise ValueError("This can't be in the future")
    return value


Text = Annotated[str, StringConstraints(strip_whitespace=True)]
Cents = Annotated[int, Field(ge=0, le=10**13)]
Probability = Annotated[int, Field(ge=0, le=100)]


class Input(BaseModel):
    model_config = ConfigDict(extra="forbid")


class Organization(Input):
    name: Annotated[Text, required("a name")]
    website: Annotated[Text, AfterValidator(check_website)] = ""
    industry: Text = ""
    notes: Text = ""


class OrganizationChanges(Organization):
    name: Annotated[Text, required("a name")] = ""


class Contact(Input):
    name: Annotated[Text, required("a name")]
    email: Annotated[Text, AfterValidator(check_email)] = ""
    phone: Text = ""
    job_title: Text = ""
    organization_id: int | None = None
    organization_name: Text | None = None  # a new organization, saved with the contact
    status: Status = "Lead"


class ContactChanges(Contact):
    name: Annotated[Text, required("a name")] = ""


class Deal(Input):
    name: Annotated[Text, required("a name")]
    organization_id: int | None = None
    organization_name: Text | None = None
    contact_id: int | None = None
    stage: Stage = "New"
    value_cents: Cents | None = 0
    probability: Probability | None = None  # None means the stage's usual one
    close_date: date | None = None


class DealChanges(Deal):
    name: Annotated[Text, required("a name")] = ""


class Move(Input):
    stage: Stage
    after_id: int | None = None  # the card it now sits below, or None for the top


class Activity(Input):
    contact_id: int | None = None
    deal_id: int | None = None
    type: ActivityType = "Note"
    description: Annotated[Text, required("a description")]
    happened_at: Annotated[datetime, AfterValidator(check_happened_at)] | None = None
    follow_up_date: date | None = None
    done: bool = False


class ActivityChanges(Input):
    type: ActivityType = "Note"
    description: Annotated[Text, required("a description")] = ""
    happened_at: Annotated[datetime, AfterValidator(check_happened_at)] = datetime.min
    follow_up_date: date | None = None
    done: bool = False
