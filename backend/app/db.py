"""The connection, and creating and filling a new database."""

import os
import sqlite3
from datetime import date
from pathlib import Path
from typing import Annotated

from fastapi import Depends, Request
from sqlalchemy import Connection, Engine, create_engine, delete, event, false, inspect, select

from app.crm import sample_data
from app.crm.tables import metadata, organizations

DEFAULT_PATH = Path(__file__).parents[2] / "data" / "accountable.db"


def database_path() -> Path:
    return Path(os.environ.get("ACCOUNTABLE_DB") or DEFAULT_PATH)


def make_engine(path: Path) -> Engine:
    path.parent.mkdir(parents=True, exist_ok=True)
    # SQLite leaves foreign keys off. sqlite3 turns them on as a setting of the connection, and
    # with this isolation level it starts each transaction with the write lock (see `lock`).
    engine = create_engine(f"sqlite:///{path}", connect_args={"isolation_level": "IMMEDIATE"})

    @event.listens_for(engine, "connect")
    def on_connect(dbapi_connection, _record):
        dbapi_connection.setconfig(sqlite3.SQLITE_DBCONFIG_ENABLE_FKEY, True)

    return engine


def lock(conn: Connection) -> None:
    """Take the write lock now, so writers take turns and a read followed by a write (such as
    renumbering a column) can't be interleaved. sqlite3 begins a transaction at the first change,
    so this is a delete that matches nothing."""
    conn.execute(delete(organizations).where(false()))


def open_database(path: Path) -> Engine:
    """Open the database, first creating it with the sample data if it is new."""
    engine = make_engine(path)
    with engine.begin() as conn:
        is_new = not inspect(conn).has_table(organizations.name)
        # Creating tables is saved at once; the sample data then goes in all together.
        metadata.create_all(conn)
        if is_new:
            sample_data.fill(conn, date.today())
    return engine


def get_connection(request: Request):
    """One transaction per request: saved if it succeeds, undone if anything fails."""
    with request.app.state.engine.begin() as conn:
        lock(conn)
        yield conn


# scope="function" commits before the response is sent, not after.
Conn = Annotated[Connection, Depends(get_connection, scope="function")]


def find(conn: Connection, table, record_id: int):
    return conn.execute(select(table).where(table.c.id == record_id)).mappings().first()
