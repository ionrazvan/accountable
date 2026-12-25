from datetime import date

from fastapi import APIRouter
from sqlalchemy import Connection, bindparam, delete, func, insert, select, update

from app.crm import activities, models, organizations
from app.crm.stages import apply_stage_rules
from app.crm.tables import activities as activity_table
from app.crm.tables import contacts, deals, insert_row, now_utc
from app.crm.tables import organizations as organization_table
from app.db import Conn, find
from app.errors import FieldError, NotFound

router = APIRouter(prefix="/deals")


def list_deals(conn: Connection, *where) -> list[dict]:
    """Deals in board order: by their place in the column, newest first where places tie."""
    query = (
        select(
            *deals.c["id", "name", "organization_id", "contact_id", "stage"],
            *deals.c["value_cents", "probability", "close_date", "previous_close_date", "position"],
            organization_table.c.name.label("organization_name"),
            contacts.c.name.label("contact_name"),
            select(func.count())
            .where(activity_table.c.deal_id == deals.c.id)
            .scalar_subquery()
            .label("activity_count"),
        )
        .select_from(
            deals.outerjoin(organization_table).outerjoin(
                contacts, deals.c.contact_id == contacts.c.id
            )
        )
        .where(*where)
        .order_by(deals.c.position, deals.c.id.desc())
    )
    return [dict(row) for row in conn.execute(query).mappings()]


def get_deal(conn: Connection, deal_id: int) -> dict:
    rows = list_deals(conn, deals.c.id == deal_id)
    if not rows:
        raise NotFound("deal")
    return rows[0] | {"timeline": activities.timeline(conn, activity_table.c.deal_id == deal_id)}


def top_of_column(conn: Connection, stage: str) -> int:
    lowest = conn.scalar(select(func.min(deals.c.position)).where(deals.c.stage == stage))
    return 0 if lowest is None else lowest - 1


def save_deal(conn: Connection, old, changes: dict, today: date) -> int:
    """Every new or changed deal comes through here, so the stage rules always apply."""
    changes = organizations.link_organization(conn, changes)
    if changes.get("contact_id") is not None and not find(conn, contacts, changes["contact_id"]):
        raise FieldError("contact_id", "This contact no longer exists")
    if "value_cents" in changes:
        changes["value_cents"] = changes["value_cents"] or 0

    outcome = apply_stage_rules(old, changes, today)
    values = outcome.values
    if old is None or outcome.moved:
        values["position"] = top_of_column(conn, values["stage"])

    if old is None:
        deal_id = insert_row(conn, deals, values)
    else:
        deal_id = old["id"]
        conn.execute(update(deals).where(deals.c.id == deal_id).values(values))

    if outcome.moved:
        conn.execute(
            insert(activity_table).values(
                deal_id=deal_id,
                type="Stage change",
                description=outcome.moved,
                happened_at=now_utc(),
            )
        )
    contact_id = values.get("contact_id", old["contact_id"] if old else None)
    if outcome.won and contact_id is not None:
        conn.execute(update(contacts).where(contacts.c.id == contact_id).values(status="Customer"))
    return deal_id


def move_deal(
    conn: Connection, deal_id: int, stage: str, after_id: int | None, today: date
) -> None:
    """Drop a card below another one (or at the top) and renumber the whole column."""
    old = find(conn, deals, deal_id)
    if not old:
        raise NotFound("deal")
    column = select(deals.c.id).where(deals.c.stage == stage, deals.c.id != deal_id)
    ids = list(conn.scalars(column.order_by(deals.c.position, deals.c.id.desc())))
    if after_id is not None and after_id not in ids:
        raise FieldError("after_id", "The board has changed. Refresh the page and try again")
    ids.insert(0 if after_id is None else ids.index(after_id) + 1, deal_id)

    save_deal(conn, old, {"stage": stage}, today)
    renumber = (
        update(deals).where(deals.c.id == bindparam("deal")).values(position=bindparam("place"))
    )
    conn.execute(renumber, [{"deal": each, "place": place} for place, each in enumerate(ids)])


@router.get("")
def read_all(conn: Conn):
    return list_deals(conn)


@router.post("", status_code=201)
def add(data: models.Deal, conn: Conn):
    return get_deal(conn, save_deal(conn, None, data.model_dump(), date.today()))


@router.get("/{deal_id}")
def read(deal_id: int, conn: Conn):
    return get_deal(conn, deal_id)


@router.patch("/{deal_id}")
def change(deal_id: int, data: models.DealChanges, conn: Conn):
    old = find(conn, deals, deal_id)
    if not old:
        raise NotFound("deal")
    if changes := data.model_dump(exclude_unset=True):
        save_deal(conn, old, changes, date.today())
    return get_deal(conn, deal_id)


@router.post("/{deal_id}/move")
def move(deal_id: int, data: models.Move, conn: Conn):
    move_deal(conn, deal_id, data.stage, data.after_id, date.today())
    return get_deal(conn, deal_id)


@router.delete("/{deal_id}", status_code=204)
def remove(deal_id: int, conn: Conn):
    if not conn.execute(delete(deals).where(deals.c.id == deal_id)).rowcount:
        raise NotFound("deal")
