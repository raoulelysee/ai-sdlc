"""Deterministic sample data (R9).

    uv run python -m backend.seed [--reset] [--today YYYY-MM-DD] [--scale large]

Every date is today plus a fixed number of days, chosen by a seeded random generator, so the same
`--today` always gives the same rows and another `--today` shifts every date and changes nothing else.
"""

import argparse
import random
import sys
from dataclasses import dataclass
from datetime import date, datetime, time, timedelta
from pathlib import Path

from faker import Faker
from sqlalchemy import insert
from sqlalchemy.engine import Engine

from . import clock, config
from .db import activities, contacts, create_tables, deals, drop_tables, make_engine, organizations
from .services.stages import PROBABILITY, STAGE_NAMES

SEED = 20261118

INDUSTRIES = [
    "Software", "Healthcare", "Logistics", "Retail",
    "Financial services", "Manufacturing", "Education", "Hospitality",
]
ORG_BASES = [
    "Northgate", "Halvorsen", "Brightwater", "Tidewell", "Copperleaf", "Pinecrest", "Larkspur", "Ironbridge",
    "Bluewater", "Meridian", "Kestrel", "Silverline", "Evergreen", "Summit", "Oakridge", "Harbor",
    "Granite", "Cobalt", "Northwind", "Redwood", "Clearwater", "Stonebridge", "Fairhaven", "Westbrook",
    "Ashford", "Brookfield", "Highmark", "Lakeshore", "Riverside", "Sterling", "Beacon", "Cedar",
    "Falcon", "Juniper", "Maple", "Orion", "Pioneer", "Quarry", "Sparrow", "Thistle",
    "Vantage", "Willow", "Alder", "Birchwood", "Crescent", "Driftwood", "Elmstead", "Foxglove",
    "Glenmore", "Hawthorn", "Keystone", "Linden", "Marlow", "Netherby", "Osprey", "Prairie",
    "Rookwood", "Saltmarsh", "Trident", "Upland",
]
INDUSTRY_SUFFIXES = {
    "Software": ["Software", "Labs", "Systems"],
    "Healthcare": ["Health", "Clinics", "Medical"],
    "Logistics": ["Logistics", "Freight", "Shipping"],
    "Retail": ["Retail", "Stores", "Market"],
    "Financial services": ["Bank", "Capital", "Finance"],
    "Manufacturing": ["Manufacturing", "Industries", "Works"],
    "Education": ["Schools", "Academy", "Learning"],
    "Hospitality": ["Hotels", "Travel", "Foods"],
}
DEAL_NAMES = [
    "Platform subscription, {n} seats", "Annual renewal", "Data migration consulting", "Onboarding workshop",
    "Analytics add-on", "Support renewal", "Reporting suite, {n} seats", "Workflow automation pilot",
    "Security review", "CRM integration", "Data warehouse build", "Process redesign", "Training programme",
    "Multi-year licence", "Consulting retainer", "Platform rollout, phase 2", "Integration package",
    "Enterprise licence", "Pilot licence", "Implementation services",
]
ORG_NOTES = [
    "Prefers quarterly invoicing.", "Renewal decisions sit with the finance team.",
    "Met at the regional trade fair.", "Moving off a legacy system next year.",
    "Wants everything in one contract.", "Security review needed before any new tool.",
    "Two offices, one buyer.", "Asked for a case study from their industry.",
]
JOB_TITLES = [
    "Head of Operations", "Finance Director", "IT Manager", "Chief Technology Officer", "Procurement Lead",
    "Sales Director", "Operations Manager", "Data Lead", "Office Manager", "VP Engineering", "COO", "CFO",
]
NOTE_TEXTS = [
    "Shared pricing for the next tier", "Asked about onboarding timelines", "Budget confirmed for next quarter",
    "Wants a reference customer in the same industry", "Legal is reviewing the contract",
    "Interested in the analytics add-on", "Needs sign-off from the finance director", "Sent case study",
]
CALL_TEXTS = [
    "Call about seat count", "Discovery call", "Check-in call", "Call to review the proposal",
    "Call with the finance team", "Call about renewal terms", "Intro call",
]
EMAIL_TEXTS = [
    "Sent revised quote", "Sent proposal", "Followed up on the pilot results", "Sent contract redlines",
    "Shared the onboarding plan", "Sent meeting notes", "Asked for the signed order form",
]
FOLLOW_UP_TEXTS = [  # (type, text)
    ("call", "Call back about seat count"), ("email", "Send revised quote"), ("email", "Chase signed order form"),
    ("call", "Book onboarding date"), ("call", "Confirm budget owner"), ("email", "Send proposal"),
    ("note", "Demo for finance team"), ("email", "Follow up on pilot results"), ("call", "Introductory call"),
    ("note", "Review contract redlines"), ("call", "Check in after trial"), ("note", "Schedule kickoff"),
]


@dataclass
class Scale:
    organizations: int
    contacts: int
    no_org_contacts: int
    won: int
    lost: int
    open_by_stage: tuple[int, int, int, int]
    late: int
    activities: int
    upcoming: int
    overdue: int


NORMAL = Scale(40, 120, 5, 30, 22, (11, 10, 9, 8), 6, 400, 8, 5)
LARGE = Scale(1000, 5000, 120, 600, 450, (300, 260, 220, 170), 120, 20000, 160, 100)


def _deal_name(org_name: str, kind: str) -> str:
    """"Hayes analytics add-on": the organization's first word, then the kind of deal."""
    first_word = kind.split()[0]
    lowered = kind if first_word.isupper() else f"{kind[0].lower()}{kind[1:]}"  # keep "CRM" as it is
    return f"{org_name.split()[0]} {lowered}"


def _at(day: date, minutes: int) -> datetime:
    return datetime.combine(day, time(8, 0)) + timedelta(minutes=minutes)


def generate(today: date, scale: Scale = NORMAL) -> dict[str, list[dict]]:
    rng = random.Random(SEED)
    fake = Faker("en_US")
    fake.seed_instance(SEED)

    def stamp(days_ago: int) -> datetime:
        return _at(today - timedelta(days=days_ago), rng.randrange(0, 600))

    # Organizations -------------------------------------------------------------
    orgs, used_names = [], set()
    bases = ORG_BASES[:]
    rng.shuffle(bases)
    for i in range(scale.organizations):
        industry = INDUSTRIES[i % len(INDUSTRIES)]
        base = bases[i % len(bases)]
        name = f"{base} {rng.choice(INDUSTRY_SUFFIXES[industry])}"
        if name in used_names:  # only at --scale large, where names repeat
            name = f"{name} {i // len(bases) + 1}"
        used_names.add(name)
        domain = f"{base.lower()}{'' if i < len(bases) else i // len(bases) + 1}.com"
        created = stamp(rng.randrange(200, 400))
        orgs.append({
            "id": i + 1, "name": name,
            "website": domain if rng.random() < 0.9 else None,
            "industry": industry,
            "notes": rng.choice(ORG_NOTES) if rng.random() < 0.4 else None,
            "created_at": created, "updated_at": created,
        })

    # Contacts: half leads, a quarter qualified, a quarter customers -------------
    n = scale.contacts
    statuses = ["lead"] * (n // 2) + ["qualified"] * (n // 4)
    statuses += ["customer"] * (n - len(statuses))
    rng.shuffle(statuses)
    no_org = set(rng.sample([i for i in range(n) if statuses[i] == "lead"], scale.no_org_contacts))
    people = []
    for i in range(n):
        first, last = fake.first_name(), fake.last_name()
        org = None if i in no_org else orgs[i % len(orgs)]
        domain = org["website"] if org and org["website"] else "example.com"
        created = stamp(rng.randrange(100, 380))
        people.append({
            "id": i + 1, "name": f"{first} {last}",
            "email": f"{first}.{last}@{domain}".lower().replace("'", ""),
            "phone": fake.numerify("(###) ###-####"),
            "job_title": rng.choice(JOB_TITLES),
            "organization_id": org["id"] if org else None,
            "status": statuses[i],
            "created_at": created, "updated_at": created,
        })
    by_org: dict[int, list[dict]] = {}
    for p in people:
        if p["organization_id"]:
            by_org.setdefault(p["organization_id"], []).append(p)

    # Deals ---------------------------------------------------------------------
    plan: list[tuple[str, int]] = []  # (stage, days from today for the close date)
    for i in range(scale.won):  # spread over the last ~11 months, newest ones up to today
        plan.append(("won", -int((i + rng.random()) * 335 / scale.won)))
    for i in range(scale.lost):
        plan.append(("lost", -int((i + rng.random()) * 335 / scale.lost)))
    open_stages = ["new", "qualified", "proposal", "negotiation"]
    open_plan = [s for s, count in zip(open_stages, scale.open_by_stage) for _ in range(count)]
    late_idx = set(rng.sample(range(len(open_plan)), scale.late))
    for i, stage in enumerate(open_plan):
        plan.append((stage, -rng.randint(1, 25) if i in late_idx else rng.randint(1, 120)))

    deal_rows, positions = [], {s: 0.0 for s in PROBABILITY}
    for i, (stage, offset) in enumerate(plan):
        org = orgs[rng.randrange(len(orgs))]
        staff = by_org.get(org["id"], [])
        contact = rng.choice(staff) if staff and rng.random() < 0.9 else None
        value = rng.randrange(10, 301) * 500  # $5,000 to $150,000
        positions[stage] += 1.0
        created = stamp(max(5, -offset + rng.randrange(20, 90)))
        deal_rows.append({
            "id": i + 1,
            "name": _deal_name(org["name"], rng.choice(DEAL_NAMES).format(n=rng.choice([10, 20, 25, 50, 75, 120]))),
            "organization_id": org["id"],
            "contact_id": contact["id"] if contact else None,
            "stage": stage,
            "value_cents": value * 100,
            "probability": PROBABILITY[stage],
            "close_date": today + timedelta(days=offset),
            "position": positions[stage],
            "created_at": created, "updated_at": created,
        })

    # Activities ----------------------------------------------------------------
    acts: list[dict] = []

    def add(kind: str, text: str, contact_id, deal_id, days_ago: int, follow_up=None, done=False):
        when = stamp(days_ago)
        acts.append({
            "id": len(acts) + 1, "type": kind, "contact_id": contact_id, "deal_id": deal_id,
            "description": text, "occurred_at": when,
            "follow_up_date": follow_up, "done": done,
            "created_at": when, "updated_at": when,
        })

    def target():
        """A contact, a deal or both, picked at random."""
        if rng.random() < 0.55:
            deal = deal_rows[rng.randrange(len(deal_rows))]
            return deal["contact_id"] if rng.random() < 0.6 else None, deal["id"]
        return people[rng.randrange(len(people))]["id"], None

    # Stage changes for closed deals and some open ones.
    for deal in deal_rows:
        if deal["stage"] in ("won", "lost"):
            days_ago = max(0, (today - deal["close_date"]).days)
            add("stage_change", f"Moved from Negotiation to {STAGE_NAMES[deal['stage']]}",
                deal["contact_id"], deal["id"], days_ago)
        elif deal["stage"] in ("proposal", "negotiation") and rng.random() < 0.5:
            prev = "Qualified" if deal["stage"] == "proposal" else "Proposal"
            add("stage_change", f"Moved from {prev} to {STAGE_NAMES[deal['stage']]}",
                deal["contact_id"], deal["id"], rng.randrange(1, 40))

    # Open follow-ups: some upcoming (today to today + 7), some overdue.
    for i in range(scale.upcoming):
        c, d = target()
        add(*rng.choice(FOLLOW_UP_TEXTS), c, d, rng.randrange(1, 14), follow_up=today + timedelta(days=i % 8), done=False)
    for i in range(scale.overdue):
        c, d = target()
        late_by = 1 + (i * 3) % 15
        add(*rng.choice(FOLLOW_UP_TEXTS), c, d, late_by + rng.randrange(3, 10), follow_up=today - timedelta(days=late_by), done=False)

    # The rest: notes, calls and emails over the last year, follow-ups among them already done.
    texts = {"note": NOTE_TEXTS, "call": CALL_TEXTS, "email": EMAIL_TEXTS}
    while len(acts) < scale.activities:
        kind = rng.choice(["note", "call", "email"])
        c, d = target()
        days_ago = rng.randrange(0, 365)
        follow_up = today - timedelta(days=days_ago) + timedelta(days=rng.randrange(2, 10)) if rng.random() < 0.25 else None
        add(kind, rng.choice(texts[kind]), c, d, days_ago, follow_up=follow_up, done=follow_up is not None)

    return {"organizations": orgs, "contacts": people, "deals": deal_rows, "activities": acts}


def load(engine: Engine, data: dict[str, list[dict]]) -> None:
    with engine.begin() as conn:
        for table in (organizations, contacts, deals, activities):
            rows = data[table.name]
            for start in range(0, len(rows), 5000):
                conn.execute(insert(table), rows[start:start + 5000])


def clear(engine: Engine) -> None:
    """Empty the database in place: drop and recreate the tables."""
    drop_tables(engine)
    create_tables(engine)


def seed_sample(engine: Engine, today: date | None = None, scale: Scale = NORMAL) -> None:
    create_tables(engine)
    load(engine, generate(today or clock.today(), scale))


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Fill the Accountable database with sample data.")
    parser.add_argument("--reset", action="store_true", help="replace the data in an existing database")
    parser.add_argument("--today", type=date.fromisoformat, help="date the sample data is built around (YYYY-MM-DD)")
    parser.add_argument("--scale", choices=["normal", "large"], default="normal")
    args = parser.parse_args(argv)

    path: Path = config.db_path()
    if path.exists() and not args.reset:
        print(f"{path} already exists. Run with --reset to replace its data with fresh sample data.", file=sys.stderr)
        return 1
    engine = make_engine(path)
    try:
        # Rebuild in place rather than deleting the file: a running app holds it open (Windows refuses
        # to delete it), and it then sees the fresh data straight away.
        clear(engine)
        seed_sample(engine, args.today, LARGE if args.scale == "large" else NORMAL)
    finally:
        engine.dispose()
    print(f"Sample data written to {path}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
