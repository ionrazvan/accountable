"""The connection, and creating and filling a new database."""

import os
from datetime import date
from pathlib import Path
from typing import Annotated

from fastapi import Depends, Request
from sqlalchemy import Connection, Engine, create_engine, event, inspect, select

from app.crm import sample_data
from app.crm.tables import metadata

DEFAULT_PATH = Path(__file__).parents[2] / "data" / "accountable.db"


def database_path() -> Path:
    return Path(os.environ.get("ACCOUNTABLE_DB") or DEFAULT_PATH)


def make_engine(path: Path) -> Engine:
    path.parent.mkdir(parents=True, exist_ok=True)
    engine = create_engine(f"sqlite:///{path}")

    # Python's sqlite3 starts transactions late and leaves foreign keys off. These two hooks are
    # SQLAlchemy's documented way to fix both. BEGIN IMMEDIATE makes writers take turns, so a
    # read followed by a write (such as renumbering a column) can't be interleaved.
    @event.listens_for(engine, "connect")
    def on_connect(dbapi_connection, _record):
        dbapi_connection.isolation_level = None
        dbapi_connection.execute("PRAGMA foreign_keys=ON")

    @event.listens_for(engine, "begin")
    def on_begin(conn):
        conn.exec_driver_sql("BEGIN IMMEDIATE")

    return engine


def open_database(path: Path) -> Engine:
    """Open the database, first creating it with the sample data if it is new."""
    engine = make_engine(path)
    with engine.begin() as conn:
        if not inspect(conn).has_table("organizations"):
            metadata.create_all(conn)
            sample_data.fill(conn, date.today())
    return engine


def get_connection(request: Request):
    """One transaction per request: saved if it succeeds, undone if anything fails."""
    with request.app.state.engine.begin() as conn:
        yield conn


# scope="function" commits before the response is sent, not after.
Conn = Annotated[Connection, Depends(get_connection, scope="function")]


def find(conn: Connection, table, record_id: int):
    return conn.execute(select(table).where(table.c.id == record_id)).mappings().first()
