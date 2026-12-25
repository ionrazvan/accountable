from fastapi import APIRouter
from sqlalchemy import Connection, delete, func, insert, select, update

from app.crm import activities, deals, models, organizations
from app.crm.tables import activities as activity_table
from app.crm.tables import contacts
from app.crm.tables import deals as deal_table
from app.crm.tables import organizations as organization_table
from app.db import Conn
from app.errors import NotFound

router = APIRouter(prefix="/contacts")


def list_contacts(conn: Connection, *where) -> list[dict]:
    query = select(
        contacts.c["id", "name", "email", "phone", "job_title", "organization_id", "status"],
        organization_table.c.name.label("organization_name"),
        select(func.count())
        .where(deal_table.c.contact_id == contacts.c.id)
        .scalar_subquery()
        .label("deal_count"),
        select(func.count())
        .where(activity_table.c.contact_id == contacts.c.id)
        .scalar_subquery()
        .label("activity_count"),
    ).outerjoin(organization_table)
    query = query.where(*where).order_by(func.lower(contacts.c.name), contacts.c.id)
    return [dict(row) for row in conn.execute(query).mappings()]


def get_contact(conn: Connection, contact_id: int) -> dict:
    rows = list_contacts(conn, contacts.c.id == contact_id)
    if not rows:
        raise NotFound("contact")
    return rows[0] | {
        "deals": deals.list_deals(conn, deal_table.c.contact_id == contact_id),
        "timeline": activities.contact_timeline(conn, contact_id),
    }


@router.get("")
def read_all(conn: Conn):
    return list_contacts(conn)


@router.post("", status_code=201)
def add(data: models.Contact, conn: Conn):
    values = organizations.link_organization(conn, data.model_dump())
    new_id = conn.execute(insert(contacts).values(values)).inserted_primary_key[0]
    return get_contact(conn, new_id)


@router.get("/{contact_id}")
def read(contact_id: int, conn: Conn):
    return get_contact(conn, contact_id)


@router.patch("/{contact_id}")
def change(contact_id: int, data: models.ContactChanges, conn: Conn):
    get_contact(conn, contact_id)
    values = organizations.link_organization(conn, data.model_dump(exclude_unset=True))
    if values:
        conn.execute(update(contacts).where(contacts.c.id == contact_id).values(values))
    return get_contact(conn, contact_id)


@router.delete("/{contact_id}", status_code=204)
def remove(contact_id: int, conn: Conn):
    if not conn.execute(delete(contacts).where(contacts.c.id == contact_id)).rowcount:
        raise NotFound("contact")
