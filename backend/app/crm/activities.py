from datetime import UTC

from fastapi import APIRouter
from sqlalchemy import Connection, delete, insert, or_, select, update

from app.crm import models
from app.crm.tables import activities, contacts, deals, now_utc, organizations
from app.db import Conn, find
from app.errors import FieldError, NotFound

router = APIRouter(prefix="/activities")


def timeline(conn: Connection, *where, order=None, limit=None) -> list[dict]:
    """Activities with the names of what they belong to, newest first unless told otherwise."""
    deal_organization = organizations.alias()
    contact_organization = organizations.alias()
    joined = (
        activities.outerjoin(deals, activities.c.deal_id == deals.c.id)
        .outerjoin(contacts, activities.c.contact_id == contacts.c.id)
        .outerjoin(deal_organization, deals.c.organization_id == deal_organization.c.id)
        .outerjoin(contact_organization, contacts.c.organization_id == contact_organization.c.id)
    )
    query = (
        select(
            activities.c["id", "contact_id", "deal_id", "type", "description"],
            activities.c["happened_at", "follow_up_date", "done"],
            deals.c.name.label("deal_name"),
            contacts.c.name.label("contact_name"),
            deal_organization.c.name.label("deal_organization_name"),
            contact_organization.c.name.label("contact_organization_name"),
        )
        .select_from(joined)
        .where(*where)
        .order_by(*(order or (activities.c.happened_at.desc(), activities.c.id.desc())))
        .limit(limit)
    )
    rows = []
    for row in conn.execute(query).mappings():
        item = dict(row)
        item["happened_at"] = item["happened_at"].replace(tzinfo=UTC)
        deal_org = item.pop("deal_organization_name")
        item["organization_name"] = deal_org or item.pop("contact_organization_name")
        item.pop("contact_organization_name", None)
        rows.append(item)
    return rows


def contact_timeline(conn: Connection, contact_id: int) -> list[dict]:
    """A contact's own entries and those of the deals they are the main contact for now (A3)."""
    their_deals = select(deals.c.id).where(deals.c.contact_id == contact_id)
    return timeline(
        conn,
        or_(activities.c.contact_id == contact_id, activities.c.deal_id.in_(their_deals)),
    )


def editable(conn: Connection, activity_id: int):
    activity = find(conn, activities, activity_id)
    if not activity:
        raise NotFound("activity")
    if activity["type"] == "Stage change":
        raise FieldError("type", "A stage change is a record of what happened and can't be changed")
    return activity


@router.post("", status_code=201)
def add(data: models.Activity, conn: Conn):
    if (data.contact_id is None) == (data.deal_id is None):
        raise FieldError("contact_id", "Choose a contact or a deal, not both")
    if data.contact_id is not None and not find(conn, contacts, data.contact_id):
        raise FieldError("contact_id", "This contact no longer exists")
    if data.deal_id is not None and not find(conn, deals, data.deal_id):
        raise FieldError("deal_id", "This deal no longer exists")
    values = data.model_dump()
    values["happened_at"] = values["happened_at"] or now_utc()
    new_id = conn.execute(insert(activities).values(values)).inserted_primary_key[0]
    return timeline(conn, activities.c.id == new_id)[0]


@router.patch("/{activity_id}")
def change(activity_id: int, data: models.ActivityChanges, conn: Conn):
    editable(conn, activity_id)
    if values := data.model_dump(exclude_unset=True):
        conn.execute(update(activities).where(activities.c.id == activity_id).values(values))
    return timeline(conn, activities.c.id == activity_id)[0]


@router.delete("/{activity_id}", status_code=204)
def remove(activity_id: int, conn: Conn):
    editable(conn, activity_id)
    conn.execute(delete(activities).where(activities.c.id == activity_id))
