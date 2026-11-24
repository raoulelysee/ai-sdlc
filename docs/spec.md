# Spec: the Accountable MVP

Requirements and design for the MVP described in `docs/intent.md`. Stack from `docs/TECH_STACK.md`, look from the `brand` skill (`.claude/skills/brand/SKILL.md`).

## Concerns

These need an answer from the owner, or are risks to keep an eye on. Where the spec has to pick something to move forward, the pick is marked **Default**. Concerns 1 to 4 were approved by the owner on 2026-11-17 and are marked **Decided**.

1. **A deal's organization is required, but deleting an organization keeps its deals with no organization.** Both are in the intent. **Decided:** the database allows a deal with no organization; the deal form requires one, so the next time such a deal is edited the user must pick one. Deals with no organization show "No organization" in the table and on their card.
2. **Stage-change entries are activities, but activities are a note, call or email that can be edited and deleted.** **Decided:** stage changes are a fourth, system-only activity type (`stage_change`). They appear in timelines and recent activity, cannot be created, edited or deleted by hand, and go with the deal when the deal is deleted.
3. **There are six stages and five brand colors for series.** **Decided:** the four open stages use Sea Green, Marigold, Coral and Cerulean in order; Won uses a dark Sea Green (`#04785A`, white text) and Lost uses Midnight at 40% (grey). Raspberry stays free for its brand meaning, alerts, which is how late deals and overdue follow-ups stand out.
4. **`AGENTS.md` points to `docs/BRAND.md`, which doesn't exist.** The brand lives in the `brand` skill. **Decided:** the pointer in `AGENTS.md` now names `.claude/skills/brand/SKILL.md`, so there is one copy of the brand.
5. **"One command, someone non-technical."** `npm run dev` needs Node 20.19 or later, npm and uv installed first, and `npm install` run once. **Default:** `npm run dev` runs `uv sync` itself and `docs/STATUS.md` lists the two installs and the one-time `npm install`. Installing Node and uv is still a technical step; if that's too much, it's a packaging question for a later intent.
6. **2,000 deal cards on one board.** Drag-and-drop libraries slow down with that many draggable items. **Default:** each column renders its cards in a virtualized list, and the plan includes a performance check with the full-size data set before the board is called done.
7. **Sample data ages.** Dates are generated relative to the day the database is seeded, so follow-ups are due "soon" on that day. A month later many of them are overdue. `npm run seed` brings it back. Fine for an MVP; worth knowing.
8. **"Today" and "this month" use the computer's local time zone.** Dates without times (close date, follow-up date) are stored as plain dates, compared with the local date in the browser.
9. **An activity linked to a contact and a deal at different organizations** is allowed; the intent doesn't forbid it. It appears in both organizations' timelines.
10. **Probability set by hand on a deal that is moved within its own column** is kept, because the stage doesn't change. Only a change of stage resets it.

## Requirements

Numbered so tests and the status file can refer to them.

### R1. Running it

- R1.1 `npm run dev` starts the backend (FastAPI on `127.0.0.1:8000`) and the frontend (Vite on `127.0.0.1:5173`) together, and opens on the dashboard. Works on Mac, Linux and Windows, offline.
- R1.2 On first start, if the database file doesn't exist, the backend creates it and fills it with the sample data.
- R1.3 `npm run seed` deletes the database and refills it with fresh sample data.
- R1.4 `npm test` runs Vitest, pytest and Playwright, against a separate test database. It fails if any test fails and never touches the user's data.
- R1.5 Every change is saved to SQLite straight away and is there after a refresh and a restart.

### R2. Records

| Record | Fields | Rules |
|---|---|---|
| Organization | name, website, industry, notes | name required; website looks like a web address if given |
| Contact | name, email, phone, job title, organization (optional), status | name required; email looks like an email if given; status is lead, qualified or customer, default lead |
| Deal | name, organization, main contact (optional), stage, value (USD), probability, close date, position | name and organization required in the form; value ≥ 0; probability 0–100; stage is one of the six |
| Activity | type, contact and/or deal, description, occurred at, follow-up date (optional), done | at least one of contact or deal; description required; type note, call or email (`stage_change` is system-only) |

- R2.1 Stage probabilities: New 10, Qualified 25, Proposal 50, Negotiation 75, Won 100, Lost 0. A new deal takes its stage's probability unless one is typed.
- R2.2 When a deal's stage changes (by the form or the board): its probability becomes the new stage's; a `stage_change` activity "Moved from X to Y" is added, linked to the deal and its main contact, dated now.
- R2.3 Moving to Won or Lost sets the close date to today. Moving from Won or Lost back to an open stage keeps that date.
- R2.4 A deal is late when its stage is open (not Won or Lost) and its close date is before today.
- R2.5 Expected revenue of a deal = value × probability / 100. Open totals count only open stages.
- R2.6 A follow-up is an activity with a follow-up date and done = false. It is overdue when the date is before today, upcoming when it is today or within the next 7 days.

### R3. Deleting

Deleting always asks first, in a dialog that names what will happen to linked records, with counts. For example: "Delete Acme Corp? Its 4 contacts and 6 deals will be kept with no organization. Its 0 activities will be deleted."

- R3.1 Organization: its contacts and deals stay, with no organization.
- R3.2 Contact: its deals stay, with no main contact. Activities linked only to the contact are deleted; activities also linked to a deal stay with the deal.
- R3.3 Deal: its stage changes and the activities linked only to the deal are deleted; other activities also linked to a contact stay with the contact.
- R3.4 Activity: just the activity.

### R4. Tables (Organizations, Contacts, Deals)

- R4.1 Search box filtering by text across the main columns, as you type.
- R4.2 Sort by clicking a column heading (ascending, descending, off).
- R4.3 "New" button opening a form; edit and delete on each row; clicking a row opens the record's page.
- R4.4 Contacts table: filter by status (All, Lead, Qualified, Customer), with a count on each.
- R4.5 Deals table: late deals stand out (Raspberry "Late" tag and date in Raspberry).
- R4.6 Feels instant at 1,000 organizations, 5,000 contacts, 2,000 deals: the whole list is loaded once, searched and sorted in the browser, with virtualized rows.

Columns:

- Organizations: name, industry, website, contacts (count), open deals (count), open pipeline value.
- Contacts: name, status, organization, job title, email, phone.
- Deals: name, organization, main contact, stage, value, probability, expected revenue, close date.

### R5. Forms

- R5.1 Open in a side panel (create and edit share one form).
- R5.2 Checked as you leave each field and again on save; each problem shows under its field; Save does nothing until all are fixed. The backend checks the same rules and returns field errors in the same shape.
- R5.3 Organization and contact pickers are searchable dropdowns. A new deal from an organization's or contact's page has those fields filled in.

### R6. Record pages

- R6.1 Organization: details, its contacts, its deals, and one timeline of all activities linked to it, its contacts or its deals, newest first.
- R6.2 Contact: details, its organization (link), its deals, its timeline.
- R6.3 Deal: details (with late tag if late), organization and main contact (links), its timeline.
- R6.4 Contact and deal pages have "Log activity": type, description, when (defaults to now), optional follow-up date. Activities in a timeline can be edited, deleted and, if they have a follow-up, marked done.

### R7. Pipeline board

- R7.1 Six columns in stage order, each with its count, total value and expected revenue. Board header shows the open total value and open expected revenue.
- R7.2 Drag a card to another column: stage changes (R2.2–R2.3). Drag within a column: order changes. The card stays exactly where it was dropped, after a refresh too.
- R7.3 Figures update at once (optimistic update); if the save fails the card goes back and an error message shows.
- R7.4 "+" at the top of each column adds a deal at that stage.
- R7.5 Late cards stand out (Raspberry tag and date).
- R7.6 A search box filters the cards shown; totals always reflect all deals, and say so when a filter is on.
- R7.7 Quick filters above the board, one active at a time: "All deals" (default), "Late" with its count (open deals whose close date is before today; Won and Lost columns show no cards), and "Closing this month" (deals in any column whose close date falls in the current calendar month). A quick filter combines with the search box. As in R7.6, column and board totals always reflect all deals, and the board says a filter is on.
- R7.8 The active quick filter is kept in the URL (`/pipeline?filter=late`), so the dashboard's late-deals link opens the board already filtered.

### R8. Dashboard

- R8.1 Headline figures: revenue won over the last 12 months with the number of deals won, revenue won this month so far (compared with last month), and win rate over the last 12 months. Open pipeline value and open expected revenue appear in the pipeline panel (R8.4).
- R8.2 Line chart: revenue won per month, last 12 months including this one, by close date.
- R8.3 Bar chart: deals won per month, last 12 months, with the number lost in each month's tooltip.
- R8.4 Open pipeline: one bar split by open stage, segment width by value, with each stage's value, count, expected revenue and share of open value, plus a total box with open value, expected revenue and the number of late deals.
- R8.5 Follow-ups: overdue first (Raspberry), then upcoming, each with a "Done" button and a link to its contact or deal.
- R8.6 Recent activity: last 15 activities across everything, stage changes included.
- R8.7 All figures come from one backend endpoint computed with SQL aggregates, so they always match the data.

### R9. Sample data

Generated by a seeded random generator (same input, same data) relative to the seed date. A small B2B firm selling software subscriptions and consulting.

- About 40 organizations across 8 industries, 120 contacts (roughly half leads, a quarter qualified, a quarter customers, a few with no organization), 90 deals from $5,000 to $150,000.
- Deals at every stage: won and lost over the past 12 months (enough to give the charts a shape), open deals closing over the next 4 months, about 6 late.
- About 400 activities, with 8 follow-ups due in the next 7 days, 5 overdue and the rest done.
- A separate `--scale large` option generates the full-size set (1,000 / 5,000 / 2,000 / 20,000) for the performance check. Not the default.

### R10. Out of scope

Sign-in, users, dark mode, phone layout, AI, integrations, currencies other than USD, reports beyond the dashboard, tags, custom fields, editing stages, import and export.

## Design

### Architecture

```
browser ── React (Vite, :5173) ──/api proxy──► FastAPI (:8000) ── SQLAlchemy Core ── SQLite (data/accountable.db)
```

- Vite proxies `/api` to the backend, so there's no CORS setup.
- The database file lives in `data/` (git-ignored). Path comes from `ACCOUNTABLE_DB` so tests can point elsewhere.
- Root `package.json` scripts use `concurrently` for `dev`; `seed` runs `uv run python -m backend.seed --reset`.

### Backend (`backend/`)

| File | Role |
|---|---|
| `app.py` | FastAPI app, routers, startup that creates and seeds a new database |
| `db.py` | engine (`PRAGMA foreign_keys=ON`, WAL), `MetaData` with the four tables |
| `schemas.py` | Pydantic models for input and output, with the R2 checks |
| `routers/` | one module per record, plus `pipeline.py` and `dashboard.py` |
| `services/deals.py` | stage change rules (R2.2–R2.3) and positions, in one place |
| `services/deletes.py` | delete rules and the "what will happen" counts (R3) |
| `seed.py` | sample data generator (Faker with a fixed seed) |

Tables:

- `organizations(id, name, website, industry, notes, created_at, updated_at)`
- `contacts(id, name, email, phone, job_title, organization_id → organizations ON DELETE SET NULL, status, created_at, updated_at)`
- `deals(id, name, organization_id → organizations ON DELETE SET NULL, contact_id → contacts ON DELETE SET NULL, stage, value_cents, probability, close_date, position, created_at, updated_at)`
- `activities(id, type, contact_id, deal_id, description, occurred_at, follow_up_date, done, created_at, updated_at)`, with a check that contact_id or deal_id is set

Deletes of contacts and deals run in one transaction: first delete activities linked only to the record, then clear the link on the rest, then delete the record. Indexes on every foreign key, `deals(stage, position)`, `activities(follow_up_date, done)` and `activities(occurred_at)`.

Money is stored as integer cents and sent as a number of dollars with two decimals. `position` is a float: a dropped card gets the midpoint of its neighbours; when a gap gets too small the column is renumbered.

API (all under `/api`, JSON):

| Method and path | Purpose |
|---|---|
| `GET/POST /organizations`, `GET/PATCH/DELETE /organizations/{id}` | list (with counts), create, read (with contacts, deals, timeline), update, delete |
| `GET /organizations/{id}/delete-impact` | counts for the delete dialog; same for contacts and deals |
| `GET/POST /contacts`, `GET/PATCH/DELETE /contacts/{id}` | as above, list takes `?status=` |
| `GET/POST /deals`, `GET/PATCH/DELETE /deals/{id}` | as above; PATCH with a new stage applies R2.2–R2.3 |
| `POST /deals/{id}/move` | `{stage, before_id, after_id}` from the board; returns the updated deal |
| `GET/POST /activities`, `PATCH/DELETE /activities/{id}` | create and edit note/call/email; `stage_change` rejected |
| `GET /dashboard?today=YYYY-MM-DD` | all dashboard figures; the browser sends its local date |

Validation errors come back as 422 with `{field: message}` so the form can show them in place.

### Frontend (`frontend/`)

Libraries:

| Need | Library |
|---|---|
| Routing | React Router |
| Server data and caching | TanStack Query |
| Tables, sort, search | TanStack Table + TanStack Virtual |
| Forms and checks | React Hook Form + Zod |
| Drag and drop | dnd-kit (core + sortable) |
| Charts | Recharts |
| Dialogs, dropdowns, side panels | Radix UI primitives |
| Dates | date-fns |
| Icons | Lucide |

Fonts are bundled with `@fontsource` packages so the app works offline (no Google Fonts call at runtime).

Routes: `/` dashboard, `/organizations`, `/organizations/:id`, `/contacts`, `/contacts/:id`, `/deals`, `/deals/:id`, `/pipeline`.

Layout (chosen mockup B): a top bar in a white panel holds the Accountable wordmark, five tabs with icons (the active tab is Midnight with white text), the search box and the "New deal" button. Content sits below it, max width 1376px, centred, on the `#F0F4F5` page background, in white rounded panels with no outline and a soft shadow. Each page has a title row below the top bar.

### Visual design (from the brand)

Tokens, as CSS custom properties:

| Token | Value | Use |
|---|---|---|
| `--bg` | `#F0F4F5` | page |
| `--panel` | `#FFFFFF` | panels, cards, top bar |
| `--ink` | `#073B4C` | text |
| `--ink-muted` | Midnight at 60% | secondary text |
| `--primary` | `#06D6A0` | primary buttons (Midnight text), chart series 1 |
| `--primary-ink` | dark Sea Green (about `#04785A`) | links and small green text on white |
| `--secondary` | `#FFC145` | series 2, "qualified" |
| `--secondary-ink` | dark Marigold (about `#9A6B00`) | small Marigold text |
| `--tertiary` | `#F78C6B` | series 3 |
| `--info` | `#118AB2` | series 4, info tags (white text) |
| `--alert` | `#EF476F` | late, overdue, delete (white text) |

- **Type:** Instrument Sans for everything; Instrument Serif for the one accent line in the dashboard title row ("November so far") and the empty-state messages; JetBrains Mono for money, percentages, dates in tables and counts, with tabular figures so columns line up.
- **Panels:** 12px radius, no borders, no one-edge borders, no top-of-page rule. Separation comes from the background contrast and a soft shadow.
- **Status tags:** pill shapes. Lead = Cerulean, Qualified = Marigold, Customer = Sea Green. Stage tags use the stage colors from Concern 3.
- **Gradients:** at most one, a soft fill under the revenue line chart.
- **Money:** always with currency: `$48,500` in tables; `$1.2M` short form only on chart axes and headline figures, with "USD" in the figure label.
- **Copy:** short labels ("New deal", "Log activity", "Mark done"), no exclamation marks, plain empty states ("No deals at this stage yet").

Pipeline card (chosen mockup: `docs/mockups/final-pipeline.html`): value first (mono) with the probability on the same line, then the deal name, then "organization · contact", then the close date. No colored edge on the card (brand rule); the stage color shows as a dot in the column header. Late cards get a light Raspberry tint, a Raspberry date and a "Late" tag.

### Dashboard design

The landing page, following mockup B (`docs/mockups/b-dashboard.html`). It answers four questions in reading order: how much did we win, what's in the pipeline, what do I need to do, and what just happened.

```
┌──────────────────────────────────────────────────────────────────────────────┐
│ [A] Accountable  Dashboard Organizations Contacts Deals Pipeline  [Search][+] │
└──────────────────────────────────────────────────────────────────────────────┘
  Dashboard  Wednesday 18 November 2026                       November so far
┌──────────────────────────────────────────────────────────────────────────────┐
│ Revenue won, last 12 months · USD │ Revenue won per month, USD  View as table│
│ $933,700                          │                                 ╭─●      │
│ 41 deals won                      │          ╭──╮       ╭─╮     ╭─╯ so far   │
│                                   │  ╭───╮ ╭─╯  ╰──╮ ╭─╯ ╰────╯             │
│ This month so far   $86,500       │ ─╯   ╰─╯       ╰─╯                       │
│ ▲ $12,000 more than October       │                                          │
│ Win rate, last 12 months   57%    │ Dec  Jan  …                         Nov  │
│ 41 won · 31 lost                  │                                          │
└──────────────────────────────────────────────────────────────────────────────┘
┌──────────────────────────────────────────────────────────────────────────────┐
│ Open pipeline             Share of open value by stage · click to open board │
│ █████████████████████▌███████████████████▌██████████▌████████████████        │
│ ● New       › ● Qualified › ● Proposal  › ● Negotiation │ Open total, 34    │
│ $412,000      $356,500      $291,000      $187,500      │ $1,247,000        │
│ 11 · $41,200  9 · $89,125   8 · $145,500  6 · $140,625  │ Expected $416,450 │
│ 33% of value  29%           23%           15%           │ ⚠ 6 late          │
└──────────────────────────────────────────────────────────────────────────────┘
┌───────────────────────────────┐ ┌────────────────────────────────────────────┐
│ Deals won per month           │ │ Follow-ups                     Show all 13 │
│ ▇ ▅ ▆ ▃ ▇ ▅ ▂ ▆ ▇ ▅ ▆ ▄       │ │ (5) Overdue          │ (8) Next 7 days     │
│ D J F M A M J J A S O N       │ │ Call Dana Ruiz  3 Nov│ Send proposal 19 Nov│
│                               │ │ 15 days late       ✓ │ tomorrow          ✓ │
└───────────────────────────────┘ └────────────────────────────────────────────┘
┌──────────────────────────────────────────────────────────────────────────────┐
│ Recent activity                                                      Last 15 │
│ ┌ ⇄ Stage change · 2h ─┐ ┌ ☎ Call · yesterday ─┐ ┌ ✉ Email ─┐ ┌ ✎ Note ─┐    │
│ │ Northwind moved to   │ │ Call with Priya Shah │ │ …        │ │ …       │    │
│ │ Negotiation          │ │ Acme Corp            │ │          │ │         │    │
│ └──────────────────────┘ └──────────────────────┘ └──────────┘ └─────────┘    │
└──────────────────────────────────────────────────────────────────────────────┘
```

**Layout.** Max width 1376px, centred, 24px between panels. Rows: the revenue panel (full width, a 300px figure column beside the chart); the open pipeline panel (full width); deals won (5 of 12 columns) beside follow-ups (7 of 12); recent activity (full width). Below 1280px the deals-won and follow-ups panels stack. Every block is a white panel, 12px radius, no outline, 24–28px padding, title in Instrument Sans 16px semibold with a muted subtitle naming the unit ("USD", "last 12 months").

**Title row.** "Dashboard" (30px semibold), today's date in muted text, and on the right "November so far" in Instrument Serif, the page's one accent line.

**Revenue panel.** Left column, top to bottom:

- Revenue won over the last 12 months: label (13px muted), figure in JetBrains Mono 44px Midnight, then "N deals won".
- This month so far: figure in mono 22px, then "▲ $X more than October" (or "▼ $X less"). Arrows are Midnight, never green or red, so a slow month reads as a fact, not an alarm.
- Win rate: won ÷ (won + lost) by close date over the last 12 months, in mono 22px, then "N won · M lost". Shows "No closed deals yet" instead of 0% when both are zero.

Right column: the revenue line chart, with its title and "View as table" above it.

**Revenue line chart.** One series: revenue won per month by close date, 12 points, oldest left, this month right.

- 2px line in deep Sea Green `#05A87E`, round joins, 8px dot only on the last point, with a direct label of its value. No legend (one series; the title names it).
- One soft gradient fill under the line, `#06D6A0` at 18% fading to 0%. This is the only gradient on the page.
- Y axis starts at 0, 4 ticks, labels in short money form (`$50k`) with "USD" in the title. Gridlines are horizontal, Midnight at 8%. No vertical gridlines.
- Hover: a vertical crosshair snaps to the month; tooltip shows the month, revenue won and the number of deals won.
- The current month is drawn with a dashed segment from the previous point and a "so far" label, because the month isn't over.

**Open pipeline panel.** One segmented bar instead of a funnel. Won and Lost are left out, because they are no longer pipeline.

- A 14px bar split into one segment per open stage, New → Negotiation, segment width by total value, 3px gap between segments, 4px rounded ends. Colours are the stage colours in deeper steps so they read on white: New `#05A87E`, Qualified `#D99A1A`, Proposal `#E0603A`, Negotiation `#118AB2`.
- Under the bar, one column per stage, separated by "›": a colour dot and the stage name, the value in mono 22px, "N deals · $X expected", and "N% of open value". Names and figures are direct labels, so colour is never the only way to tell stages apart (the validator flags Qualified and Proposal as close in hue, ΔE 14.1).
- A total box on the right, on the page-background tint: open total with the deal count, expected revenue, and "⚠ N deals past their close date" in Raspberry when N > 0. Clicking that line opens the board with the Late filter (R7.8).
- Clicking a stage or a segment opens the Pipeline board. Segment tooltip: stage, count, value, expected revenue.
- Empty stage: its segment is a 4px stub and its column shows "$0", so the stage is still visible.

**Deals won bar chart.** One series: count of deals won per month, same 12 months as the line.

- Bars in deep Sea Green `#05A87E`, 4px rounded tops, 2px gap of white between bars, baseline at 0, value labels above each bar, month initials below.
- Integer ticks only. Hover tooltip: month, deals won, deals lost, revenue won.
- The current month bar is lighter (`#06D6A0` at 50%) with "so far" in the tooltip.
- Why not won and lost side by side: the validator (`dataviz` skill) shows Sea Green and Coral can't be told apart by people with red-green colour blindness (ΔE 2.5 protan). Lost appears in the tooltip and next to the win rate instead.

**Follow-ups.** Two columns side by side: Overdue (count in a Raspberry pill) and Next 7 days (count in a Cerulean pill), up to 4 rows each, with "Show all N" in the header. Each row is a tinted block: the activity's first line, who it's for (contact or deal, linked), and on the right the due date in mono with "N days late" (Raspberry) or "tomorrow" / "in N days" below it, plus a "Mark done" check button. Marking done fades the row out and updates the counts at once (optimistic). Empty state: "Nothing due in the next 7 days" in Instrument Serif.

**Recent activity.** The last 15 activities, newest first, as a grid of small cards (4 per row, page-background tint). Each card: type icon and "Type · relative time" on top (full date on hover), the one-line description, and the linked contact or deal. Stage changes name both stages and colour their icon with the new stage's colour.

**Loading and empty data.** While loading, each panel shows a grey skeleton of its own shape, not a spinner. With no data at all (after deleting everything), charts show their axes and the line "No deals won in the last 12 months yet."

**Accessibility.** Every chart has a "View as table" toggle in its panel header showing the same figures. Chart text uses ink colours, never the series colour. Tooltips also open on keyboard focus.

**Library mapping.** Recharts `AreaChart` (line with gradient fill) and `BarChart` (won per month). The open-pipeline bar is plain flex `div`s, no chart library needed. Tooltips are custom components styled as white panels. Data comes from `GET /api/dashboard` in one request.

### Testing

- **pytest:** stage rules, probability override kept and reset, close-date rules, positions and renumbering, each delete rule with its counts, form checks, dashboard figures against hand-counted data, seed is deterministic.
- **Vitest:** Zod schemas, money and date formatting, late and follow-up logic, board totals, quick filters (Late and Closing this month at month edges, combined with search, totals unchanged).
- **Dashboard figures:** pytest checks each headline figure, each month of both charts and each open-pipeline stage against counts made directly from the seeded data, including win rate with no closed deals and the current month marked "so far".
- **Playwright** (installed Google Chrome, test database, starts the app itself): one test per success criterion in `docs/intent.md`, with the browser console checked for errors on every page.
- **Performance:** with `--scale large`, timings for table search, sort, board drag and dashboard load, written to `docs/STATUS.md`. Target: under 100 ms for search and sort, under 500 ms for page loads.

### Build order

1. Repo scaffolding, `npm run dev`, `npm test`, `npm run seed` working on an empty app.
2. Schema, seed, and the record APIs with their rules and tests.
3. App shell with the brand, then the three tables and forms.
4. Record pages, timelines and activity logging.
5. Pipeline board.
6. Dashboard.
7. Large-data performance check, then the end-to-end walk-through in a real browser (success criterion 8).
