from datetime import date, datetime

import pytest
from sqlalchemy import insert

from app.crm.dashboard import dashboard
from app.crm.tables import activities, deals, metadata
from app.db import make_engine

TODAY = date(2026, 3, 15)


@pytest.fixture
def conn(tmp_path):
    engine = make_engine(tmp_path / "dashboard.db")
    with engine.begin() as conn:
        metadata.create_all(conn)
        yield conn
    engine.dispose()


def add_deal(conn, stage, value, probability, close_date=None):
    conn.execute(
        insert(deals).values(
            name=stage,
            stage=stage,
            value_cents=value,
            probability=probability,
            close_date=close_date,
        )
    )


def add_activity(conn, description, hour, **values):
    conn.execute(
        insert(activities).values(
            deal_id=1,
            type="Note",
            description=description,
            happened_at=datetime(2026, 3, 1, hour),
            **values,
        )
    )


def test_every_figure(conn):
    add_deal(conn, "New", 1000, 5)
    add_deal(conn, "Qualified", 2000, 15)
    add_deal(conn, "Proposal", 3001, 30)
    add_deal(conn, "Negotiation", 4001, 55)
    add_deal(conn, "Won", 500, 100, date(2026, 3, 15))  # this month
    add_deal(conn, "Won", 700, 100, date(2026, 2, 28))  # last month
    add_deal(conn, "Won", 900, 100, date(2025, 4, 1))  # first day of the 12 months
    add_deal(conn, "Won", 10_000, 100, date(2025, 3, 31))  # the day before them
    add_deal(conn, "Lost", 80_000, 0, date(2026, 3, 1))

    result = dashboard(conn, TODAY)

    assert result["won_this_month"] == {"month": "2026-03", "value_cents": 500, "count": 1}
    assert result["won_last_month"] == {"month": "2026-02", "value_cents": 700, "count": 1}
    assert result["open"] == {"value_cents": 10_002, "count": 4}
    # 50 + 300 + 900.3 + 2200.55 = 3450.85, rounded once
    assert result["expected_cents"] == 3451
    assert [m["month"] for m in result["months"]] == [
        "2025-04",
        "2025-05",
        "2025-06",
        "2025-07",
        "2025-08",
        "2025-09",
        "2025-10",
        "2025-11",
        "2025-12",
        "2026-01",
        "2026-02",
        "2026-03",
    ]
    assert [m["value_cents"] for m in result["months"]] == [900] + [0] * 9 + [700, 500]
    assert [m["count"] for m in result["months"]] == [1] + [0] * 9 + [1, 1]
    assert [(s["stage"], s["value_cents"], s["count"]) for s in result["funnel"]] == [
        ("New", 12_102, 7),
        ("Qualified", 11_102, 6),
        ("Proposal", 9102, 5),
        ("Negotiation", 6101, 4),
        ("Won", 2100, 3),
    ]


def test_follow_ups_and_recent_activity(conn):
    add_deal(conn, "New", 1000, 5)
    add_activity(conn, "later", 1, follow_up_date=date(2026, 3, 20))
    add_activity(conn, "today", 2, follow_up_date=TODAY)
    add_activity(conn, "overdue", 3, follow_up_date=date(2026, 3, 14))
    add_activity(conn, "long overdue", 4, follow_up_date=date(2026, 1, 1))
    add_activity(conn, "done", 5, follow_up_date=date(2026, 1, 1), done=True)
    for hour in range(6, 14):
        add_activity(conn, f"note {hour}", hour)

    result = dashboard(conn, TODAY)

    assert [f["description"] for f in result["follow_ups"]] == [
        "long overdue",
        "overdue",
        "today",
        "later",
    ]
    assert result["follow_ups_due"] == {"overdue": 2, "today": 1}
    assert [a["description"] for a in result["recent"]] == [
        f"note {h}" for h in range(13, 5, -1)
    ] + ["done", "long overdue"]


def test_an_empty_database(conn):
    result = dashboard(conn, TODAY)
    assert result["open"] == {"value_cents": 0, "count": 0}
    assert result["expected_cents"] == 0
    assert len(result["months"]) == 12
    assert all(step["value_cents"] == step["count"] == 0 for step in result["funnel"])
    assert result["follow_ups"] == result["recent"] == []
