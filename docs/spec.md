# Spec: Accountable

What Accountable is and how it works today. This is the reference for the whole product: when the code and this file disagree, one of them is wrong. Stack from `docs/TECH_STACK.md`, look from the `brand` skill (`.claude/skills/brand/SKILL.md`).

Each change has its own intent and plan in `docs/changes/<branch name>/`. A change that alters the product updates this file in the same branch, so it always describes the product as it stands.

## Problem

A small business keeps track of its customers and sales in spreadsheets, inboxes and people's heads. Nobody can see at a glance which companies we deal with, who our contacts are, what's in the sales pipeline, what happened last with a customer or what needs doing next.

## The product

Accountable is a business management system: a sales CRM that will grow into a full Business OS, including ERP. Today it is a complete sales CRM for one person, running on their own computer: a private Salesforce that does the everyday CRM essentials really well. It should feel sharp, modern and professional, and be a pleasure to use.

It has five sections: the **Dashboard** (the landing page), **Organizations**, **Contacts**, **Deals** and the **Pipeline** board. It keeps four kinds of record: organizations, contacts, deals and activities.

### Users and systems

- One salesperson, using Accountable on their own computer every day. The rest of the sales team joins later.
- No other systems are involved.

### Constraints

- The technology in `docs/TECH_STACK.md`.
- It runs locally with one documented command on Mac, Linux and Windows, and needs no internet connection to use.
- Every change is kept: it's still there after a browser refresh and after a restart.
- One documented command resets the data to the sample data.
- It stays fast for one busy salesperson: tables, search, the board and the dashboard feel instant with about 1,000 organizations, 5,000 contacts, 2,000 deals and 20,000 activities.
- The look follows the brand, which takes priority over any general design guidance. Light mode only, designed for a laptop or desktop screen.

## Decisions and known limits

Choices that shape the behaviour below, and risks to keep an eye on.

1. **A deal's organization is required in the form, but deleting an organization keeps its deals with no organization.** The database allows a deal with no organization; the next time such a deal is edited the user must pick one. Deals with no organization show "No organization" in the table and on their card.
2. **Stage changes are a fourth, system-only activity type (`stage_change`).** They appear in timelines and recent activity, cannot be created, edited or deleted by hand, and go with the deal when the deal is deleted.
3. **Stage colours.** The four open stages use Sea Green, Marigold, Coral and Cerulean in order; Won uses a dark Sea Green (`#04785A`, white text) and Lost uses Midnight at 40% (grey). Raspberry keeps its brand meaning, alerts: late deals and overdue follow-ups.
4. **Setup is still technical.** `npm run dev` needs Node 20.19 or later and uv installed first, and `npm install` run once (listed in `docs/STATUS.md`). Making that easier is a packaging question for later.
5. **Sample data ages.** Dates are generated relative to the day the database is seeded, so a month later many follow-ups are overdue. `npm run seed` brings it back.
6. **"Today" and "this month" use the computer's local time zone.** Dates without times (close date, follow-up date) are stored as plain dates and compared with the local date in the browser.
7. **An activity linked to a contact and a deal at different organizations** is allowed. It appears in both organizations' timelines.
8. **A probability set by hand on a deal moved within its own column** is kept, because the stage doesn't change. Only a change of stage resets it.
9. **One save that changes the stage and types a probability:** the typed value wins. Not yet confirmed by the owner.

## Requirements

Numbered so tests and the status file can refer to them.

### R1. Running it

- R1.1 `npm run dev` checks for Node 20.19 or later and uv, installs the Python packages (`uv sync`), starts the backend (FastAPI on `127.0.0.1:8000`) and the frontend (Vite on `127.0.0.1:5173`) together, and opens the dashboard. Works on Mac, Linux and Windows, offline.
- R1.2 On first start, if the database file doesn't exist, the backend creates it and fills it with the sample data.
- R1.3 `npm run seed` replaces all data with fresh sample data. It rebuilds the tables in place, so it works while the app is running and the app sees the new data at once.
- R1.4 `npm test` runs Vitest, pytest and Playwright against a separate test database in the temp folder, on ports 8100 and 5180. It runs every suite, prints a PASS/FAIL summary, fails if any test fails, and never touches the user's data. `npm run perf` (or `npm test -- --perf`) runs the large-data timings.
- R1.5 Every change is saved to SQLite straight away and is there after a refresh and a restart.

### R2. Records

| Record | Fields | Rules |
|---|---|---|
| Organization | name, website, industry, notes | name required; website looks like a web address if given |
| Contact | name, email, phone, job title, organization (optional), status | name required; email looks like an email if given; status is lead, qualified or customer, default lead |
| Deal | name, organization, main contact (optional), stage, value (USD), probability, close date, position | name and organization required in the form; value from $0 to $1,000,000,000,000; probability 0–100; stage is one of the six |
| Activity | type, contact and/or deal, description, occurred at, follow-up date (optional), done | at least one of contact or deal; description required; type note, call or email (`stage_change` is system-only) |

A lead is a contact with the lead status; there is no separate list of leads. Record ids are at most 2^53 − 1, so they stay exact in JavaScript and SQLite.

- R2.1 Stages, in order: New, Qualified, Proposal, Negotiation, Won, Lost. Their probabilities: New 10, Qualified 25, Proposal 50, Negotiation 75, Won 100, Lost 0. A new deal takes its stage's probability unless one is typed.
- R2.2 When a deal's stage changes (by the form or the board): its probability becomes the new stage's (unless the same save types one, Decision 9); a `stage_change` activity "Moved from X to Y" is added, linked to the deal and its main contact, dated now.
- R2.3 Moving to Won or Lost sets the close date to today, unless the same save sets a close date. Moving from Won or Lost back to an open stage keeps that date as the expected close date.
- R2.4 A deal is late when its stage is open (not Won or Lost) and its close date is before today.
- R2.5 Expected revenue of a deal = value × probability / 100, in whole cents with half a cent rounded up, the same way in the backend, the dashboard's SQL and the browser. Open totals count only open stages and add up the per-deal figures.
- R2.6 A follow-up is an activity with a follow-up date and done = false. It is overdue when the date is before today, upcoming when it is today or within the next 7 days.

### R3. Deleting

Deleting always asks first, in a dialog that names what will happen to linked records, with counts. For example: "Delete Acme Corp? Its 4 contacts and 6 deals will be kept with no organization. Its 0 activities will be deleted." Deleting never takes other records' history with it.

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
- R4.6 Feels instant at full size: the whole list is loaded once, searched and sorted in the browser; tables of 150 rows or more render only the rows in view.

Columns:

- Organizations: name, industry, website, contacts (count), open deals (count), open pipeline value.
- Contacts: name, status, organization, job title, email, phone.
- Deals: name, organization, main contact, stage, value, probability, expected revenue, close date.

### R5. Forms

- R5.1 Open in a side panel (create and edit share one form).
- R5.2 Checked as you leave each field and again on save; each problem shows under its field; Save does nothing until all are fixed. The backend checks the same rules and returns field errors in the same shape.
- R5.3 Organization and contact pickers are searchable dropdowns. A new deal from an organization's or contact's page has those fields filled in.
- R5.4 An edit sends only the fields the user changed, so an untouched close date doesn't block R2.3, and a probability counts as typed only if the user typed it.
- R5.5 Saving, deleting and marking done confirm with a short message (toast); a failure shows an error message.

### R6. Record pages

- R6.1 Organization: details, its contacts, its deals, and one timeline of all activities linked to it, its contacts or its deals, newest first.
- R6.2 Contact: details, its organization (link), its deals, its timeline.
- R6.3 Deal: details (with late tag if late), organization and main contact (links), its timeline.
- R6.4 Contact and deal pages have "Log activity": type, description, when (defaults to now), optional follow-up date. Activities in a timeline can be edited, deleted and, if they have a follow-up, marked done. Stage changes are read-only.
- R6.5 Deals listed on a record page are in pipeline stage order.

### R7. Pipeline board

- R7.1 Six columns of equal width in stage order, each with its count, total value and expected revenue. Board header shows the open total value and open expected revenue. Won and Lost deals count in their own column's figures but not in the open totals.
- R7.2 Drag a card to another column: stage changes (R2.2–R2.3). Drag within a column: order changes. Works with the mouse and the keyboard (Space, arrows, Space). The card stays exactly where it was dropped, after a refresh too. A card dropped where no other card shows (a filter hides them) goes to the top of the column.
- R7.3 Figures update at once (optimistic update). A move shows a message naming the new stage and probability; if the save fails the card goes back and an error message shows. If the server renumbered the column, the board fetches the deals again.
- R7.4 "+" at the top of each column adds a deal at that stage. A new deal, from the form or "+", goes to the top of its column.
- R7.5 Late cards stand out (Raspberry tag and date).
- R7.6 A "Filter cards" box filters the cards shown; totals always reflect all deals, and say so when a filter is on.
- R7.7 Quick filters above the board, one active at a time: "All deals" (default), "Late" with its count (open deals whose close date is before today; Won and Lost columns show no cards), and "Closing this month" (deals in any column whose close date falls in the current calendar month). A quick filter combines with the filter box. As in R7.6, column and board totals always reflect all deals, and the board says a filter is on.
- R7.8 The active quick filter is kept in the URL (`/pipeline?filter=late`), so the dashboard's late-deals link opens the board already filtered.
- R7.9 Columns with 40 cards or more render only the cards in view (plus 6 either side); a long column scrolls while a card is dragged near its edge.

### R8. Dashboard

- R8.1 Headline figures: revenue won over the last 12 months with the number of deals won, revenue won this month so far (compared with last month), and win rate over the last 12 months. Open pipeline value and open expected revenue appear in the pipeline panel (R8.4).
- R8.2 Line chart: revenue won per month, last 12 months including this one, by close date.
- R8.3 Bar chart: deals won per month, last 12 months, with the number lost in each month's tooltip.
- R8.4 Open pipeline: one bar split by open stage, segment width by value, with each stage's value, count, expected revenue and share of open value, plus a total box with open value, expected revenue and the number of late deals.
- R8.5 Follow-ups: overdue first (Raspberry), then upcoming, each with a "Done" button and a link to its contact or deal.
- R8.6 Recent activity: last 15 activities across everything, stage changes included.
- R8.7 All figures come from one backend endpoint computed with SQL aggregates, so they always match the data.

### R9. Sample data

Generated by a seeded random generator (same input, same data) relative to the seed date. It looks like the book of a small B2B firm selling software subscriptions and consulting.

- About 40 organizations across 8 industries, named from a fixed list of 60 names with an industry word ("Brightwater Health", "Kestrel Freight"); 120 contacts (roughly half leads, a quarter qualified, a quarter customers, a few with no organization); 90 deals from $5,000 to $150,000, named after their organization.
- Deals at every stage: won and lost over the past 12 months (enough to give the charts a shape), open deals closing over the next 4 months, about 6 late.
- About 400 activities, with 8 follow-ups due in the next 7 days, 5 overdue and the rest done.
- A separate `--scale large` option generates the full-size set (1,000 / 5,000 / 2,000 / 20,000) for the performance check. Not the default.

### R10. Out of scope

Sign-in, users or several people sharing data, a record of who did what, dark mode, a phone layout (narrow desktop windows do adapt, see Layout), AI, email, calendar or phone integrations, currencies other than USD, reports beyond the dashboard, tags, custom fields, editing stages, import and export, and making Accountable available beyond the computer it runs on.

## Design

### Architecture

```
browser ── React (Vite, :5173) ──/api proxy──► FastAPI (:8000) ── SQLAlchemy Core ── SQLite (data/accountable.db)
```

- Vite proxies `/api` to the backend, so there's no CORS setup.
- The database file lives in `data/` (git-ignored). Path comes from `ACCOUNTABLE_DB` so tests can point elsewhere.
- Root `package.json` scripts: `dev` runs `scripts/dev.mjs`, `test` runs `scripts/test.mjs`, `seed` runs `uv run python -m backend.seed --reset`, `perf` runs the Playwright `perf` project.

### Backend (`backend/`)

| File | Role |
|---|---|
| `app.py` | FastAPI app, routers, startup that creates and seeds a new database |
| `db.py` | engine (`PRAGMA foreign_keys=ON`, WAL), `MetaData` with the four tables |
| `schemas.py` | Pydantic models for input and output, with the R2 checks |
| `errors.py` | turns validation errors into the `{field: message}` shape |
| `routers/` | one module per record, plus `pipeline.py`, `dashboard.py` and the test-only `testing.py` |
| `services/deals.py` | stage change rules (R2.2–R2.3) and positions, in one place |
| `services/deletes.py` | delete rules and the "what will happen" counts (R3) |
| `services/activities.py` | timelines, follow-ups, recent activity |
| `services/records.py` | list and page queries |
| `seed.py` | sample data generator (fixed seed; `--reset`, `--today`, `--scale large`) |

Tables:

- `organizations(id, name, website, industry, notes, created_at, updated_at)`
- `contacts(id, name, email, phone, job_title, organization_id → organizations ON DELETE SET NULL, status, created_at, updated_at)`
- `deals(id, name, organization_id → organizations ON DELETE SET NULL, contact_id → contacts ON DELETE SET NULL, stage, value_cents, probability, close_date, position, created_at, updated_at)`
- `activities(id, type, contact_id, deal_id, description, occurred_at, follow_up_date, done, created_at, updated_at)`, with a check that contact_id or deal_id is set

Deletes of contacts and deals run in one transaction: first delete activities linked only to the record, then clear the link on the rest, then delete the record. Indexes on every foreign key, `deals(stage, position)`, `activities(follow_up_date, done)` and `activities(occurred_at)`.

Money is stored as integer cents and sent as a number of dollars with two decimals. `position` is a float: a dropped card gets the midpoint of its neighbours; when a gap gets too small (below 1e-6) the column is renumbered.

API (all under `/api`, JSON):

| Method and path | Purpose |
|---|---|
| `GET/POST /organizations`, `GET/PATCH/DELETE /organizations/{id}` | list (with counts), create, read (with contacts, deals, timeline), update, delete |
| `GET /organizations/{id}/delete-impact` | counts for the delete dialog; same for contacts and deals |
| `GET/POST /contacts`, `GET/PATCH/DELETE /contacts/{id}` | as above, list takes `?status=` |
| `GET/POST /deals`, `GET/PATCH/DELETE /deals/{id}` | as above; PATCH with a new stage applies R2.2–R2.3 |
| `POST /deals/{id}/move` | `{stage, before_id, after_id}` from the board (`before_id` is the card just above the drop, `after_id` the card just below); returns the updated deal |
| `GET/POST /activities`, `PATCH/DELETE /activities/{id}` | create and edit note/call/email; `stage_change` rejected |
| `GET /dashboard?today=YYYY-MM-DD` | all dashboard figures; the browser sends its local date |
| `GET /health` | the app is up |
| `POST /__test__/reset?book=sample\|mini\|empty\|large` | test only: exists only when `ACCOUNTABLE_TEST=1` |

Errors:

- Validation errors come back as 422 with `{field: message}` so the form can show them in place. Problems not tied to one field use the keys `link` ("Link it to a contact or a deal") and `position` ("These cards are not in that column").
- An impossible id in the path (text, 0, too large) answers 404 "Record not found". An impossible `today` answers a field error.
- Every answer carries a `Server-Timing` header, used by the performance check.

### Frontend (`frontend/`)

Libraries, pinned exactly:

| Need | Library |
|---|---|
| Routing | React Router 7 |
| Server data and caching | TanStack Query |
| Tables, sort, search | TanStack Table 8 + TanStack Virtual |
| Forms and checks | React Hook Form + Zod 3 |
| Drag and drop | dnd-kit (core + sortable) |
| Charts | Recharts 2 |
| Dialogs, dropdowns, side panels | Radix UI primitives |
| Dates | date-fns |
| Icons | Lucide |

Fonts are bundled with `@fontsource` packages so the app works offline (no Google Fonts call at runtime). The form rules live in Zod schemas that match `schemas.py`; `shared/validation-cases.json` holds cases both sides are tested against.

Routes: `/` dashboard, `/organizations`, `/organizations/:id`, `/contacts`, `/contacts/:id`, `/deals`, `/deals/:id`, `/pipeline`.

Layout (from mockup B, `docs/mockups/b-dashboard.html`): a top bar in a white panel holds the Accountable wordmark, five tabs with icons (the active tab is Midnight with white text), a search box that jumps to any organization, contact or deal by name, and the "New deal" button. Content sits below it on the `#F0F4F5` page background, in white rounded panels with no outline and a soft shadow. Each page has a title row below the top bar.

The page fills the window at any width (no maximum width) and adapts to narrow windows:

- below 1280px the dashboard's deals-won and follow-ups panels stack;
- below 1180px the tab labels become icons only, the open-pipeline stages and recent activity go to two columns, and the board scrolls sideways (columns at least 190px wide) instead of the page;
- below 900px panels and record-page columns stack, and the side panel and dialogs fit the window;
- below 600px the top bar wraps and grids go to one column.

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

- **Type:** Instrument Sans for everything; Instrument Serif for the one accent line in the dashboard title row ("November so far", with the current month) and the empty-state messages; JetBrains Mono for money, percentages, dates in tables and counts, with tabular figures so columns line up.
- **Panels:** 12px radius, no borders, no one-edge borders, no top-of-page rule. Separation comes from the background contrast and a soft shadow.
- **Status tags:** pill shapes. Lead = Cerulean, Qualified = Marigold, Customer = Sea Green. Stage tags use the stage colours (Decision 3).
- **Gradients:** at most one, a soft fill under the revenue line chart.
- **Money:** always with currency: `$48,500` in tables; `$1.2M` short form only on chart axes and headline figures, with "USD" in the figure label.
- **Copy:** short labels ("New deal", "Log activity", "Mark done"), no exclamation marks, plain empty states ("No deals at this stage yet").

### Pipeline board design

From `docs/mockups/final-pipeline.html` (layout B, cards from C), with the owner's later changes.

- **Column header:** filled with its stage colour (Midnight text on Sea Green, Marigold, Coral and Lost grey; white text on Cerulean and Won green), with the stage name, count, total value, expected revenue and a share bar. Every header is the same height; Won and Lost keep an empty bar slot.
- **Card:** every card is 110px high. Value first (mono), with the probability on the same line for open stages only (Won and Lost are always 100% and 0%); then the deal name, then "organization · contact", each on one line with an ellipsis and the full text on hover; then the close date (with the year). No coloured edge on the card (brand rule). Late cards get a light Raspberry tint, a Raspberry date and a "Late" tag.
- **Dragging:** the card or column under the pointer decides the target; the gap between two columns targets nothing, so a card never bounces between them. Positions are re-measured during a drag. Columns scroll with thin scrollbars.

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

**Layout.** Full width, 24px between panels. Rows: the revenue panel (full width, a 300px figure column beside the chart); the open pipeline panel (full width); deals won (5 of 12 columns) beside follow-ups (7 of 12); recent activity (full width). Narrow windows follow the Layout rules above. Every block is a white panel, 12px radius, no outline, 24–28px padding, title in Instrument Sans 16px semibold with a muted subtitle naming the unit ("USD", "last 12 months").

**Title row.** "Dashboard" (30px semibold), today's date in muted text, and on the right "<Month> so far" in Instrument Serif, the page's one accent line.

**Revenue panel.** Left column, top to bottom:

- Revenue won over the last 12 months: label (13px muted), figure in JetBrains Mono 44px Midnight, then "N deals won".
- This month so far: figure in mono 22px, then "▲ $X more than <last month>" (or "▼ $X less"). Arrows are Midnight, never green or red, so a slow month reads as a fact, not an alarm.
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
- Under the bar, one column per stage, separated by "›": a colour dot and the stage name, the value in mono 22px, "N deals · $X expected", and "N% of open value". Names and figures are direct labels, so colour is never the only way to tell stages apart (Qualified and Proposal are close in hue, ΔE 14.1).
- A total box on the right, on the page-background tint: open total with the deal count, expected revenue, and "⚠ N deals past their close date" in Raspberry when N > 0. Clicking that line opens the board with the Late filter (R7.8).
- Clicking a stage or a segment opens the Pipeline board. Segment tooltip: stage, count, value, expected revenue.
- Empty stage: its segment is a 4px stub and its column shows "$0", so the stage is still visible.

**Deals won bar chart.** One series: count of deals won per month, same 12 months as the line.

- Bars in deep Sea Green `#05A87E`, 4px rounded tops, 2px gap of white between bars, baseline at 0, value labels above each bar, month initials below.
- Integer ticks only. Hover or keyboard-focus tooltip: month, deals won, deals lost, revenue won.
- The current month bar is lighter (`#06D6A0` at 50%) with "so far" in the tooltip.
- Won and lost are not side by side because Sea Green and Coral can't be told apart by people with red-green colour blindness (ΔE 2.5 protan). Lost appears in the tooltip and next to the win rate instead.

**Follow-ups.** Two columns side by side: Overdue (count in a Raspberry pill) and Next 7 days (count in a Cerulean pill), up to 4 rows each, with "Show all N" in the header. Each row is a tinted block on one line with an ellipsis: the activity's first line, who it's for (contact or deal, linked), and on the right the due date in mono with "N days late" (Raspberry) or "tomorrow" / "in N days" below it, plus a "Mark done" check button. Marking done fades the row out and updates the counts at once (optimistic). Empty state: "Nothing due in the next 7 days" in Instrument Serif.

**Recent activity.** The last 15 activities, newest first, as a grid of small cards (4 per row, page-background tint). Each card: type icon and "Type · relative time" on top (full date on hover), the one-line description, and the linked contact or deal. Stage changes name both stages and colour their icon with the new stage's colour.

**Loading and empty data.** While loading, each panel shows a grey skeleton of its own shape, not a spinner. With no data at all (after deleting everything), charts show their axes and the line "No deals won in the last 12 months yet."

**Accessibility.** Every chart has a "View as table" toggle in its panel header showing the same figures. Chart text uses ink colours, never the series colour. Tooltips also open on keyboard focus.

**Library mapping.** Recharts `AreaChart` (line with gradient fill) and `BarChart` (won per month). The open-pipeline bar is plain flex `div`s, no chart library needed. Tooltips are custom components styled as white panels. Data comes from `GET /api/dashboard` in one request.

### Testing

- **pytest:** stage rules, probability override kept and reset, close-date rules, positions and renumbering, each delete rule with its counts, form checks (including `shared/validation-cases.json`), dashboard figures against hand-counted data, seed is deterministic.
- **Vitest:** Zod schemas, money and date formatting, late and follow-up logic, board totals, quick filters (Late and Closing this month at month edges, combined with search, totals unchanged), the board's optimistic move and rollback.
- **Dashboard figures:** pytest checks each headline figure, each month of both charts and each open-pipeline stage against counts made directly from the seeded data, including win rate with no closed deals and the current month marked "so far".
- **Playwright** (installed Google Chrome, test database, starts the app itself): every section and action above end to end, with the browser console checked for errors on every page, plus board drags at several window widths.
- **Performance** (`npm run perf`, `--scale large`): timings for table search, sort, board drag and dashboard load, written to `docs/STATUS.md`. Target: under 100 ms for search, sort and drag, under 500 ms for page loads.

Each change adds tests for what it adds or changes; its plan says which.
