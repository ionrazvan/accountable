from fastapi import APIRouter
from sqlalchemy import Connection, delete, func, insert, select, update

from app.crm import contacts, deals, models
from app.crm.stages import OPEN
from app.crm.tables import contacts as contact_table
from app.crm.tables import deals as deal_table
from app.crm.tables import organizations
from app.db import Conn, find
from app.errors import FieldError, NotFound

router = APIRouter(prefix="/organizations")


def list_organizations(conn: Connection, *where) -> list[dict]:
    def per_organization(column, table, *extra):
        query = select(column).where(table.c.organization_id == organizations.c.id, *extra)
        return query.scalar_subquery()

    is_open = deal_table.c.stage.in_(OPEN)
    query = select(
        organizations.c["id", "name", "website", "industry", "notes"],
        per_organization(func.count(), contact_table).label("contact_count"),
        per_organization(func.count(), deal_table).label("deal_count"),
        per_organization(func.count(), deal_table, is_open).label("open_deal_count"),
        per_organization(
            func.coalesce(func.sum(deal_table.c.value_cents), 0), deal_table, is_open
        ).label("open_value_cents"),
    )
    query = query.where(*where).order_by(func.lower(organizations.c.name), organizations.c.id)
    return [dict(row) for row in conn.execute(query).mappings()]


def link_organization(conn: Connection, values: dict) -> dict:
    """For a contact or deal being saved: add the new organization named, or check the chosen one."""
    name = values.pop("organization_name", None)
    if name:
        values["organization_id"] = conn.execute(
            insert(organizations).values(name=name)
        ).inserted_primary_key[0]
    elif values.get("organization_id") is not None:
        if not find(conn, organizations, values["organization_id"]):
            raise FieldError("organization_id", "This organization no longer exists")
    return values


def get_organization(conn: Connection, organization_id: int) -> dict:
    rows = list_organizations(conn, organizations.c.id == organization_id)
    if not rows:
        raise NotFound("organization")
    return rows[0] | {
        "contacts": contacts.list_contacts(conn, contact_table.c.organization_id == organization_id),
        "deals": deals.list_deals(conn, deal_table.c.organization_id == organization_id),
    }


@router.get("")
def read_all(conn: Conn):
    return list_organizations(conn)


@router.post("", status_code=201)
def add(data: models.Organization, conn: Conn):
    new_id = conn.execute(insert(organizations).values(data.model_dump())).inserted_primary_key[0]
    return get_organization(conn, new_id)


@router.get("/{organization_id}")
def read(organization_id: int, conn: Conn):
    return get_organization(conn, organization_id)


@router.patch("/{organization_id}")
def change(organization_id: int, data: models.OrganizationChanges, conn: Conn):
    get_organization(conn, organization_id)
    if values := data.model_dump(exclude_unset=True):
        query = update(organizations).where(organizations.c.id == organization_id)
        conn.execute(query.values(values))
    return get_organization(conn, organization_id)


@router.delete("/{organization_id}", status_code=204)
def remove(organization_id: int, conn: Conn):
    query = delete(organizations).where(organizations.c.id == organization_id)
    if not conn.execute(query).rowcount:
        raise NotFound("organization")
