"""Made-up sample data, with every date set relative to today (R3)."""

import random
from datetime import date, datetime, time, timedelta

from sqlalchemy import Connection, Table, delete

from app.crm.stages import OPEN, PROBABILITY, Stage
from app.crm.tables import activities, contacts, deals, insert_row, now_utc, organizations
from app.dates import months_back

ORGANIZATIONS = [
    ("Northwind Foods", "Food and drink"),
    ("Calder Logistics", "Transport"),
    ("Fernhill Dental", "Healthcare"),
    ("Bramble & Co", "Accounting"),
    ("Orchard Hotels", "Hospitality"),
    ("Tern & Tide", "Retail"),
    ("Greyfriars School", "Education"),
    ("Kestrel Engineering", "Manufacturing"),
    ("Dunmore Steel", "Construction"),
    ("Marlow Books", "Retail"),
    ("Halden Architects", "Architecture"),
    ("Lumen Interiors", "Design"),
    ("Aster Clinics", "Healthcare"),
    ("Birchwood Farms", "Agriculture"),
    ("Cobalt Systems", "Technology"),
    ("Driftwood Studios", "Media"),
    ("Elmsworth Legal", "Legal"),
    ("Foxglove Nurseries", "Agriculture"),
    ("Granite Bank", "Finance"),
    ("Harbor Freight Lines", "Transport"),
    ("Ivybridge Housing", "Property"),
    ("Juniper Catering", "Food and drink"),
    ("Larkspur Energy", "Energy"),
    ("Meridian Travel", "Travel"),
    ("Nettlecombe Brewery", "Food and drink"),
]
FIRST_NAMES = [
    "Priya",
    "Tom",
    "Amara",
    "Daniel",
    "Sofia",
    "Marcus",
    "Hana",
    "Luis",
    "Nadia",
    "Owen",
    "Grace",
    "Kenji",
    "Leila",
    "Peter",
    "Zoe",
    "Samuel",
    "Ines",
    "Ravi",
    "Clara",
    "Felix",
]
LAST_NAMES = [
    "Nair",
    "Okafor",
    "Lindqvist",
    "Moreno",
    "Hughes",
    "Tanaka",
    "Walsh",
    "Petrov",
    "Achebe",
    "Brandt",
    "Costa",
    "Doyle",
    "Ferreira",
]
JOB_TITLES = [
    "Operations manager",
    "Finance director",
    "Office manager",
    "Head of purchasing",
    "Owner",
    "Facilities lead",
    "Marketing manager",
]
DEAL_NAMES = [
    "Warehouse shelving refit",
    "Fleet tracking trial",
    "Clinic booking system",
    "Website rebuild",
    "Staff training days",
    "Kitchen refit",
    "Packaging redesign",
    "Solar panel survey",
    "Annual support plan",
    "Safety audit",
    "Delivery van lease",
    "Payroll setup",
    "Showroom lighting",
    "Cold storage unit",
    "Garden maintenance",
    "Machine servicing",
    "Loyalty app",
    "Steel framing order",
    "Reception redesign",
    "Conference fit-out",
    "Loading bay doors",
    "Window displays",
    "Studio extension",
    "Label printing",
    "Van wraps",
    "Intranet refresh",
    "Stock system",
    "Security cameras",
    "Office furniture",
    "Phone system",
    "Roof repairs",
    "Menu redesign",
    "Booking portal",
    "Forklift service",
    "Brand photography",
    "Heating upgrade",
    "Catering contract",
    "Data backup plan",
    "Signage package",
    "Lift inspection",
    "Water filtration",
    "Uniform order",
    "Event marquee",
    "Greenhouse lighting",
    "Card payments",
    "Fire door survey",
    "Delivery routing",
    "Lab benches",
    "Newsletter design",
    "Parking barriers",
    "Acoustic panels",
    "Cleaning contract",
    "Seasonal hampers",
    "Charging points",
    "Archive scanning",
    "Window film",
    "First aid training",
    "Planting scheme",
    "Kiosk screens",
    "Recycling service",
]
NOTES = {
    "Call": [
        "Talked through the options",
        "Agreed the scope, contract to follow",
        "Asked about delivery times",
        "Went over the budget",
        "Checked who signs off",
    ],
    "Email": [
        "Sent the proposal",
        "Sent a revised quote",
        "Shared case studies",
        "Confirmed the meeting time",
        "Sent the signed order and invoice details",
    ],
    "Note": [
        "Prefers delivery early in the month",
        "Comparing us with another supplier",
        "Budget is set each January",
        "Keen to start soon",
        "Wants a site visit first",
    ],
}
FOLLOW_UPS = [
    "Send the revised quote",
    "Confirm the launch date",
    "Ask for samples",
    "Call about contract terms",
    "Share the schedule",
    "Book a site visit",
    "Check the budget was approved",
    "Send references",
]

# How many deals were won in each of the last 12 months, this month first.
WINS_BY_MONTHS_AGO = [3, 2, 3, 3, 3, 2, 1, 2, 3, 2, 2, 2]
OPEN_DEALS = {"New": 7, "Qualified": 7, "Proposal": 6, "Negotiation": 5}
LOST_DAYS_AGO = [5, 24, 45, 80, 130, 210, 300]


def clear(conn: Connection) -> None:
    for table in (activities, deals, contacts, organizations):
        conn.execute(delete(table))


def add(conn: Connection, table: Table, **values) -> int:
    return insert_row(conn, table, values)


def slug(name: str) -> str:
    return "".join(character for character in name.lower() if character.isalnum())


def fill(conn: Connection, today: date) -> None:
    pick = random.Random(7)
    now = now_utc()

    def moment(day: date) -> datetime:
        return min(datetime.combine(day, time(pick.randint(8, 17), pick.randrange(60))), now)

    organization_ids = [
        add(
            conn,
            organizations,
            name=name,
            industry=industry,
            website=f"https://{slug(name)}.example.com",
            notes="Met at a trade show." if pick.random() < 0.2 else "",
        )
        for name, industry in ORGANIZATIONS
    ]

    # Deals first as plain values, so that contacts of won deals can be made customers.
    plan: list[tuple[Stage, date]] = []
    for months_ago, wins in enumerate(WINS_BY_MONTHS_AGO):
        first = months_back(today, months_ago)
        last = min(today, months_back(today, months_ago - 1) - timedelta(days=1))
        for _ in range(wins):
            plan.append(("Won", first + timedelta(days=pick.randint(0, (last - first).days))))
    plan += [("Lost", today - timedelta(days=days)) for days in LOST_DAYS_AGO]
    open_stages = [stage for stage in OPEN for _ in range(OPEN_DEALS[stage])]
    late = {8, 14, 21}  # places in open_stages of the deals that are running late
    for number, stage in enumerate(open_stages):
        days = -pick.randint(3, 20) if number in late else pick.randint(5, 110)
        plan.append((stage, today + timedelta(days=days)))

    contact_organizations = [
        organization_ids[number % len(organization_ids)] for number in range(60)
    ]
    deal_contacts = [pick.randrange(60) for _ in plan]
    customers = {contact for contact, (stage, _) in zip(deal_contacts, plan) if stage == "Won"}

    contact_ids = []
    for number, organization_id in enumerate(contact_organizations):
        first = FIRST_NAMES[number % len(FIRST_NAMES)]
        last = LAST_NAMES[number % len(LAST_NAMES)]
        status = "Customer" if number in customers else ("Lead", "Qualified")[number % 3 == 0]
        contact_ids.append(
            add(
                conn,
                contacts,
                name=f"{first} {last}",
                email=f"{first}.{last}@example.com".lower(),
                phone=f"(555) 01{number:02d}-{pick.randint(1000, 9999)}",
                job_title=pick.choice(JOB_TITLES),
                organization_id=organization_id,
                status=status,
            )
        )

    deal_ids = []
    places = dict.fromkeys(PROBABILITY, 0)
    for name, (stage, close_date), contact in zip(DEAL_NAMES, plan, deal_contacts, strict=True):
        deal_ids.append(
            add(
                conn,
                deals,
                name=name,
                organization_id=contact_organizations[contact],
                contact_id=contact_ids[contact],
                stage=stage,
                value_cents=pick.randint(6, 90) * 50_000,
                probability=PROBABILITY[stage],
                close_date=close_date,
                position=places[stage],
            )
        )
        places[stage] += 1

    # Stage changes, so that timelines and recent activity show them.
    for deal_id, (stage, close_date) in zip(deal_ids, plan):
        if stage in ("Won", "Lost") and close_date > today - timedelta(days=120):
            add(
                conn,
                activities,
                deal_id=deal_id,
                type="Stage change",
                description=f"Moved from Negotiation to {stage}",
                happened_at=moment(close_date),
            )
        elif stage in ("Proposal", "Negotiation"):
            before = "Qualified" if stage == "Proposal" else "Proposal"
            add(
                conn,
                activities,
                deal_id=deal_id,
                type="Stage change",
                description=f"Moved from {before} to {stage}",
                happened_at=moment(today - timedelta(days=pick.randint(1, 40))),
            )

    # 200 activities. The first 30 have follow-ups: some done, some overdue, some still to come.
    due_in = [-12, -7, -4, -1, 0, 0, 1, 2, 3, 5, 6, 8, 10, 14, 18, 25]
    for number in range(200):
        kind = pick.choice(list(NOTES))
        days_ago = number // 2 if number < 40 else pick.randint(15, 330)
        happened = today - timedelta(days=days_ago)
        values: dict[str, object] = {
            "type": kind,
            "description": pick.choice(NOTES[kind]),
            "happened_at": moment(happened),
        }
        if number < 30:
            done = number >= len(due_in)
            due = today + timedelta(days=-pick.randint(1, 30) if done else due_in[number])
            values |= {"description": pick.choice(FOLLOW_UPS), "follow_up_date": due, "done": done}
            values["happened_at"] = moment(min(happened, due))
        if number % 5 < 3:
            values["deal_id"] = pick.choice(deal_ids)
        else:
            # Each contact gets one in turn, so none has an empty history.
            values["contact_id"] = contact_ids[
                (number // 5 * 2 + number % 5 - 3) % len(contact_ids)
            ]
        add(conn, activities, **values)
