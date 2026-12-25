"""Everything the dashboard shows (B1 to B5)."""

from datetime import date
from typing import Any

from fastapi import APIRouter
from sqlalchemy import Connection, select

from app.crm import activities
from app.crm.stages import OPEN, STAGES
from app.crm.tables import activities as activity_table
from app.crm.tables import deals
from app.dates import months_back
from app.db import Conn

router = APIRouter(prefix="/dashboard")

FUNNEL = STAGES[: STAGES.index("Won") + 1]


def dashboard(conn: Connection, today: date) -> dict:
    rows = conn.execute(select(*deals.c["stage", "value_cents", "probability", "close_date"])).all()

    months = [months_back(today, back) for back in range(11, -1, -1)]
    won_by_month: dict[date, dict[str, Any]] = {
        month: {"month": month.strftime("%Y-%m"), "value_cents": 0, "count": 0} for month in months
    }
    funnel: list[dict[str, Any]] = [
        {"stage": stage, "value_cents": 0, "count": 0} for stage in FUNNEL
    ]
    open_value = open_count = weighted = 0

    for deal in rows:
        is_open = deal.stage in OPEN
        if is_open:
            open_count += 1
            open_value += deal.value_cents
            weighted += deal.value_cents * deal.probability
        elif deal.stage == "Won":
            month = won_by_month.get(deal.close_date.replace(day=1))
            if month is None:
                continue  # won before the last 12 months
            month["count"] += 1
            month["value_cents"] += deal.value_cents
        else:
            continue  # lost deals are left out of the funnel
        for step in funnel[: FUNNEL.index(deal.stage) + 1]:
            step["count"] += 1
            step["value_cents"] += deal.value_cents

    by_month = list(won_by_month.values())
    follow_ups = activities.timeline(
        conn,
        activity_table.c.follow_up_date.is_not(None),
        activity_table.c.done.is_(False),
        order=(activity_table.c.follow_up_date, activity_table.c.happened_at, activity_table.c.id),
    )
    return {
        "deal_count": len(rows),
        "won_this_month": by_month[-1],
        "won_last_month": by_month[-2],
        "open": {"value_cents": open_value, "count": open_count},
        "expected_cents": (weighted + 50) // 100,  # added up first, rounded once
        "follow_ups_due": {
            "overdue": sum(item["follow_up_date"] < today for item in follow_ups),
            "today": sum(item["follow_up_date"] == today for item in follow_ups),
        },
        "months": by_month,
        "funnel": funnel,
        "follow_ups": follow_ups,
        "recent": activities.timeline(conn, limit=10),
    }


@router.get("")
def read(conn: Conn):
    return dashboard(conn, date.today())
