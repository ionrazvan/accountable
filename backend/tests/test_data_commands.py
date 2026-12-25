import sqlite3
from datetime import date

import pytest
from sqlalchemy import create_engine, func, select
from sqlalchemy.exc import OperationalError

from app import manage
from app.crm import sample_data
from app.crm.stages import OPEN, STAGES
from app.crm.tables import activities, contacts, deals, organizations
from app.dates import months_back
from app.db import lock, make_engine, open_database

TABLES = (organizations, contacts, deals, activities)


@pytest.fixture
def path(tmp_path, monkeypatch):
    path = tmp_path / "data" / "test.db"
    monkeypatch.setenv("ACCOUNTABLE_DB", str(path))
    return path


def counts(path):
    engine = open_database(path)
    with engine.begin() as conn:
        result = [conn.scalar(select(func.count()).select_from(table)) for table in TABLES]
    engine.dispose()
    return result


def test_a_new_database_is_filled(path):
    found = counts(path)
    assert found[:3] == [25, 60, 60]
    assert found[3] >= 200


def test_seed_replaces_everything(path):
    before = counts(path)
    engine = make_engine(path)
    with engine.begin() as conn:
        conn.execute(organizations.insert().values(name="Mine"))
    engine.dispose()
    assert manage.main(["seed", "--yes"]) == 0
    assert counts(path) == before


def test_clear_data_stays_empty_after_a_restart(path):
    counts(path)
    assert manage.main(["clear-data", "--yes"]) == 0
    assert counts(path) == [0, 0, 0, 0]
    assert counts(path) == [0, 0, 0, 0]


@pytest.mark.parametrize("command", ["seed", "clear-data"])
@pytest.mark.parametrize("answer", ["no", "", EOFError])
def test_both_stop_if_not_confirmed(path, monkeypatch, command, answer):
    counts(path)
    engine = make_engine(path)
    with engine.begin() as conn:
        conn.execute(organizations.insert().values(name="Mine"))
    engine.dispose()
    before = counts(path)

    def reply(_prompt):
        if answer is EOFError:
            raise EOFError
        return answer

    monkeypatch.setattr("builtins.input", reply)
    assert manage.main([command]) == 1
    assert counts(path) == before


@pytest.mark.parametrize("today", [date(2026, 1, 1), date(2026, 3, 31), date(2026, 12, 25)])
def test_the_sample_data_covers_what_it_should(tmp_path, today):
    engine = open_database(tmp_path / "sample.db")
    with engine.begin() as conn:
        sample_data.clear(conn)
        sample_data.fill(conn, today)
        rows = {t.name: conn.execute(select(t)).mappings().all() for t in TABLES}
    engine.dispose()
    found_deals, found_activities = rows["deals"], rows["activities"]

    assert len({o["industry"] for o in rows["organizations"]}) >= 8
    assert {c["status"] for c in rows["contacts"]} == {"Lead", "Qualified", "Customer"}
    assert {d["stage"] for d in found_deals} == set(STAGES)
    assert len([a for a in found_activities if a["type"] != "Stage change"]) == 200

    won = [d for d in found_deals if d["stage"] == "Won"]
    assert {d["close_date"].replace(day=1) for d in won} >= {
        months_back(today, n) for n in range(12)
    }
    assert all(d["close_date"] <= today for d in found_deals if d["stage"] not in OPEN)
    open_dates = [d["close_date"] for d in found_deals if d["stage"] in OPEN]
    assert 1 <= sum(day < today for day in open_dates) <= 5
    assert any(day > today for day in open_dates)

    follow_ups = [
        a["follow_up_date"] for a in found_activities if a["follow_up_date"] and not a["done"]
    ]
    assert any(day < today for day in follow_ups) and any(day > today for day in follow_ups)

    assert all(o["website"].endswith(".example.com") for o in rows["organizations"])
    assert all(c["email"].endswith("@example.com") for c in rows["contacts"])
    customers = {c["id"] for c in rows["contacts"] if c["status"] == "Customer"}
    assert {d["contact_id"] for d in won} <= customers


def test_the_sample_names_are_all_different():
    assert len(set(sample_data.DEAL_NAMES)) == len(sample_data.DEAL_NAMES) == 60


def test_foreign_keys_are_on_and_writers_take_turns(tmp_path):
    path = tmp_path / "locked.db"
    engine = open_database(path)
    other = create_engine(
        f"sqlite:///{path}", connect_args={"timeout": 0, "isolation_level": "IMMEDIATE"}
    )
    with engine.begin() as conn:
        dbapi_connection = conn.connection.dbapi_connection
        assert dbapi_connection is not None
        assert dbapi_connection.getconfig(sqlite3.SQLITE_DBCONFIG_ENABLE_FKEY)
        lock(conn)  # before anything is read, so nothing can change between a read and a write
        with pytest.raises(OperationalError, match="locked"), other.begin() as second:
            lock(second)
    engine.dispose()
    other.dispose()
