"""The four tables. The delete rules are here, so the database itself enforces them."""

from datetime import UTC, datetime

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Column,
    Connection,
    Date,
    DateTime,
    ForeignKey,
    Integer,
    MetaData,
    Table,
    Text,
    insert,
)

metadata = MetaData()


def now_utc() -> datetime:
    """UTC without a time zone, which is how SQLite gets it back."""
    return datetime.now(UTC).replace(tzinfo=None)


def insert_row(conn: Connection, table: Table, values: dict) -> int:
    """Add one record and return its id."""
    key = conn.execute(insert(table).values(values)).inserted_primary_key
    assert key is not None  # only an insert of many rows has none
    return key[0]


def table(name: str, *columns) -> Table:
    return Table(
        name,
        metadata,
        Column("id", Integer, primary_key=True),
        *columns,
        Column("created_at", DateTime, nullable=False, default=now_utc),
        Column("updated_at", DateTime, nullable=False, default=now_utc, onupdate=now_utc),
        # Never reuse the id of a deleted record, so an old address can't open a new one.
        sqlite_autoincrement=True,
    )


def text_column(name: str) -> Column:
    return Column(name, Text, nullable=False, default="")


def link(name: str, target: str, ondelete: str) -> Column:
    return Column(name, ForeignKey(target, ondelete=ondelete), index=True)


organizations = table(
    "organizations",
    Column("name", Text, nullable=False),
    text_column("website"),
    text_column("industry"),
    text_column("notes"),
)

contacts = table(
    "contacts",
    Column("name", Text, nullable=False),
    text_column("email"),
    text_column("phone"),
    text_column("job_title"),
    link("organization_id", "organizations.id", "SET NULL"),
    Column("status", Text, nullable=False, default="Lead"),
)

deals = table(
    "deals",
    Column("name", Text, nullable=False),
    link("organization_id", "organizations.id", "SET NULL"),
    link("contact_id", "contacts.id", "SET NULL"),
    Column("stage", Text, nullable=False),
    Column("value_cents", Integer, nullable=False, default=0),
    Column("probability", Integer, nullable=False),
    Column("close_date", Date),
    Column("previous_close_date", Date),
    Column("position", Integer, nullable=False, default=0),
)

activities = table(
    "activities",
    link("contact_id", "contacts.id", "CASCADE"),
    link("deal_id", "deals.id", "CASCADE"),
    Column("type", Text, nullable=False),
    Column("description", Text, nullable=False),
    Column("happened_at", DateTime, nullable=False),
    Column("follow_up_date", Date),
    Column("done", Boolean, nullable=False, default=False),
    CheckConstraint("(contact_id IS NULL) <> (deal_id IS NULL)", name="one_parent"),
)
