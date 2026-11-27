# Plan: building the Accountable MVP

How we get from an empty repo to the MVP in `docs/changes/mvp/intent.md`, following `docs/spec.md` (requirements R1–R10, design) and the chosen mockups (`docs/mockups/b-dashboard.html`, `docs/mockups/final-pipeline.html`). No code is written yet.

"SC" numbers refer to the success criteria in `docs/changes/mvp/intent.md`; "R" numbers to the requirements in `docs/spec.md`.

## 1. Files that change

Everything below is new unless marked *edit*. `README.md` (the course's guide), `docs/changes/mvp/intent.md` and `docs/mockups/` stay as they are.

### Repo root

| File | Purpose |
|---|---|
| `package.json` | npm workspaces (`frontend`), scripts `dev`, `test`, `seed`, `perf` |
| `package-lock.json` | locked npm dependencies |
| `pyproject.toml`, `uv.lock` | Python 3.12 project for the backend (FastAPI, SQLAlchemy, Faker, pytest) |
| `scripts/dev.mjs` | checks Node and uv are installed (plain message if not), runs `uv sync`, starts backend and frontend with `concurrently` |
| `scripts/test.mjs` | runs Vitest, pytest and Playwright in turn, exits non-zero if any fails |
| `playwright.config.ts` | Playwright Test with `channel: "chrome"`, its own ports and test database |
| `.gitignore` *edit* | add `data/` (the database folder) and `perf/` output |
| `docs/STATUS.md` *edit* | how to install and run, progress per phase, performance timings |
| `docs/spec.md` *edit* | only if a phase finds a gap; every change noted in STATUS |

### Backend (`backend/`)

| File | Purpose |
|---|---|
| `app.py` | FastAPI app, routers, startup that creates and seeds a new database (R1.2) |
| `config.py` | database path from `ACCOUNTABLE_DB`, default `data/accountable.db` |
| `db.py` | engine (foreign keys on, WAL), the four tables, indexes |
| `schemas.py` | Pydantic models with the R2 checks; 422 errors as `{field: message}` |
| `services/stages.py` | stage probabilities, late rule, expected revenue (R2.1, R2.4, R2.5) |
| `services/deals.py` | stage change rules and positions: probability reset, close date, `stage_change` activity, midpoint and renumbering (R2.2, R2.3) |
| `services/deletes.py` | delete rules and the delete-impact counts (R3) |
| `services/dashboard.py` | all dashboard figures as SQL aggregates (R8) |
| `routers/organizations.py`, `contacts.py`, `deals.py`, `activities.py`, `pipeline.py`, `dashboard.py` | the API in the spec |
| `seed.py` | deterministic sample data, `--reset`, `--today`, `--scale large` (R9) |
| `tests/conftest.py` | temporary database per test, `TestClient`, fixed "today" |
| `tests/test_*.py` | backend unit tests (listed per phase below) |

### Frontend (`frontend/`)

| File or folder | Purpose |
|---|---|
| `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html` | Vite + React + TypeScript, `/api` proxy, Vitest with jsdom |
| `src/main.tsx`, `src/App.tsx`, `src/routes.tsx` | entry, TanStack Query provider, React Router routes |
| `src/styles/tokens.css`, `src/styles/base.css` | brand tokens and base styles; fonts via `@fontsource` |
| `src/api/` | typed fetch client and TanStack Query hooks per record |
| `src/lib/money.ts`, `dates.ts`, `stages.ts` | formatting, local "today", stage colours and probabilities |
| `src/lib/pipeline.ts` | column and board totals, quick-filter rules, client-side position midpoint |
| `src/lib/followUps.ts`, `timeline.ts` | overdue/upcoming, timeline ordering |
| `src/schemas/` | Zod schemas matching the backend checks |
| `src/components/layout/` | top bar with the five tabs, page title row |
| `src/components/ui/` | panel, button, tag, search box, side panel, confirm dialog, searchable picker, skeleton, toast |
| `src/components/table/DataTable.tsx` | TanStack Table + Virtual: search, sort, row actions |
| `src/features/organizations/`, `contacts/`, `deals/` | table page, form, record page |
| `src/features/activities/` | timeline, log-activity form, mark done |
| `src/features/pipeline/` | board, column, card, quick filters, drag with dnd-kit, optimistic move |
| `src/features/dashboard/` | revenue panel and line chart, open pipeline bar, deals-won chart, follow-ups, recent activity |
| `src/**/*.test.ts(x)` | frontend unit tests (listed per phase below) |
| `src/test/setup.ts`, `src/test/server.ts`, `src/test/miniBook.ts` | Vitest setup: Testing Library, a fake API with MSW (Mock Service Worker) that counts requests, and the mini book as frontend data |

### Shared by the tests

| File | Purpose |
|---|---|
| `shared/validation-cases.json` | one list of valid and invalid field values with the expected error; read by both pytest and Vitest so the backend and frontend checks can't drift apart |
| `backend/tests/mini_book.py` | the small hand-counted data set described in section 4 |
| `backend/routers/testing.py` | `POST /api/__test__/reset?book=sample|mini|empty`, mounted only when `ACCOUNTABLE_TEST=1`, so each end-to-end spec starts from known data |

### End-to-end (`e2e/`)

| File | Purpose |
|---|---|
| `fixtures.ts` | fresh seeded test database per spec file, fixed browser clock, console-error check on every page, helper to stop and restart the backend |
| `global-setup.ts` | builds the test database path and ports, refuses to run against `data/accountable.db` |
| `*.spec.ts` | one or more specs per success criterion (listed per phase below) |
| `perf/large-data.spec.ts` | timings with `--scale large`, run by `npm run perf`, not by `npm test` |

## 2. Order of work

```
Phase 1  Scaffolding ──► Phase 2  Data and API ──┬──► Phase 3  Shell, tables, forms ──► Phase 4  Record pages, activities
                                                 │                                              │
                                                 │                                              ▼
                                                 └────────────────────────────────► Phase 5  Pipeline board
                                                                                                │
                                                                                                ▼
                                                                                    Phase 6  Dashboard
                                                                                                │
                                                                                                ▼
                                                                    Phase 7  Performance, walk-through, sign-off
```

1. **Scaffolding first,** so every later phase lands with `npm test` already guarding it.
2. **Data and API before any screen.** The business rules (stages, positions, deletes, dashboard figures) live in the backend and are cheapest to test there.
3. **Shell, tables and forms** next: they give every later screen its layout, components and form pattern.
4. **Record pages and activities** before the board, because stage changes write timeline entries that the board's tests check.
5. **Pipeline board** before the dashboard, so the dashboard's tests can move deals and watch the figures change (SC6).
6. **Dashboard** last among the screens; it reads everything the others write.
7. **Performance check and the human walk-through** close the MVP (SC8, SC9).

Each phase ends with `npm test` green, a commit, and a line in `docs/STATUS.md`. A phase that touches UI also ends with screenshots checked by eye against the brand and the chosen mockups.

## 3. Risks and mitigation

| Risk | Mitigation |
|---|---|
| **Drag and drop with 2,000 cards** (Concern 6): dnd-kit across virtualized columns is the hardest piece; dropping into a part of a column that isn't rendered is fiddly. | Spike at the start of phase 5 with `--scale large`: measure plain rendering first and virtualize only if it is slow. Keep drop logic in `lib/pipeline.ts` so it can be tested without a browser. If virtualization and dnd-kit don't mix well, stop and bring the trade-off to the owner before changing the design. |
| **Card position drift:** float midpoints run out of precision after many drops in the same gap. | Renumber the column when a gap gets below a threshold, as the spec says; pytest drops 100 cards into the same gap and checks the order is still right. |
| **Optimistic updates disagree with the server** (R7.3). | One mutation hook for moves using TanStack Query's snapshot and rollback; e2e forces a failed save and checks the card goes back and the error shows. |
| **Dates and "today"** (Concerns 7, 8): month edges, time zones and seed date make tests flaky. | The browser sends its local date to `/dashboard`; seed takes `--today`; tests freeze both the seed date and the Playwright clock; unit tests cover the first and last day of a month and the 7-day follow-up boundary. |
| **Tests touching the user's data** (R1.4). | Tests always set `ACCOUNTABLE_DB` to a temporary file and use other ports; `global-setup.ts` and `conftest.py` refuse to start if the path is `data/accountable.db`. |
| **Windows, Mac and Linux differences** (R1.1). | Scripts are Node (`scripts/*.mjs`), no shell syntax in npm scripts; paths through `path`/`pathlib`; the full suite is run on Windows (this machine) at every phase, and Linux before sign-off. |
| **Setup is too technical** (Concern 5). | `npm run dev` checks Node and uv and prints a plain message with the install link if one is missing; STATUS lists the two installs and `npm install`. |
| **Playwright needs Google Chrome installed.** | `channel: "chrome"`; if Chrome is missing the test run stops with a clear message; STATUS says so. |
| **Dashboard figures not matching the data** (SC6, R8.7). | Figures come from SQL aggregates; pytest recomputes each one independently in plain Python from the seeded rows and compares. |
| **Delete rules leave orphans or delete too much** (R3). | Each delete runs in one transaction; one pytest per rule, plus one that forces an error mid-delete and checks nothing changed. |
| **Mockups show more than the spec** (e.g. "Show all 13"). | The spec is the source of truth; anything extra goes to the owner as a question, not into the build. |
| **Passing tests but a poor result** (SC7, SC8). | Every UI phase ends with screenshots checked by eye against the mockups; phase 7 is a full manual walk-through in a real browser. |
| **Library churn** (React, Recharts, dnd-kit versions). | Exact versions in the lockfiles; upgrades only between phases. |
| **End-to-end tests share one backend,** so one spec's changes could leak into the next. | Specs run one at a time (`workers: 1`) and each starts with `POST /api/__test__/reset`; that endpoint exists only when `ACCOUNTABLE_TEST=1`, and a pytest checks it is absent otherwise. |
| **Tests that pass whatever the code does.** | Each phase ends by breaking its main rules on purpose, one at a time, and checking that a test goes red (list in section 4); these breaks are never committed. |
| **A rule the spec leaves open shows up while writing a test.** | Stop and ask the owner; record the answer in the spec. Already found: if one form save changes the stage and types a probability, which wins? Until answered, the test expects the typed value. |

## 4. Work in phases

### How the tests work

**One command.** `npm test` runs Vitest, then pytest, then Playwright, prints a summary for each, and exits non-zero if any of them fails. Each runner can also run alone: `npm test -w frontend`, `uv run pytest`, `npx playwright test`.

**A fixed "today".** Unless a test says otherwise, today is **Wednesday 18 November 2026**:

- pytest passes `today` to the code under test (fixture `today`);
- the seed runs with `--today 2026-11-18`;
- Playwright freezes the browser clock with `page.clock.setFixedTime` before the page loads;
- Vitest uses fake timers.

Edge tests move today to 30 November 2026 (last day of a month), 1 December 2026 (first day of the next) and 1 January 2027 (year change).

**Time zones.** Vitest runs the date tests twice, with `TZ=America/Toronto` and `TZ=Pacific/Auckland`. A follow-up due "today" must stay "today" at 23:30 local time even when UTC is already tomorrow (Concern 8).

**Known data.** Three data sets:

- **Mini book:** a small hand-counted set, so every expected figure below is a number written in the test, not something computed by the code under test. Used by pytest and Vitest, and by end-to-end tests that check exact figures.
- **Sample book:** the normal seed (R9). Used by end-to-end tests that need a full, realistic app.
- **Empty book:** no records. Used for empty states.

**The mini book** (today 18 November 2026):

| Deal | Organization · contact | Stage | Value | Close date | Notes |
|---|---|---|---|---|---|
| Alpha | Acme Corp · Dana Ruiz | New | $10,000 | 15 Dec 2026 | expected $1,000 |
| Bravo | Acme Corp · Dana Ruiz | Qualified | $20,000 | 10 Nov 2026 | **late**, expected $5,000 |
| Charlie | Bluefin Travel · Priya Shah | Proposal | $40,000 | 30 Nov 2026 | expected $20,000 |
| Delta | Bluefin Travel · none | Negotiation | $8,000 | 20 Jan 2027 | expected $6,000 |
| Echo | Acme Corp · Dana Ruiz | Won | $30,000 | 5 Nov 2026 | won this month |
| Foxtrot | Bluefin Travel · Priya Shah | Won | $12,000 | 14 Oct 2026 | won last month |
| Golf | Acme Corp · Tom Becker | Lost | $25,000 | 2 Sep 2026 | lost |
| India | Cobalt Labs · none | Won | $7,000 | 1 Dec 2025 | first day of the 12-month window: **counted** |
| Hotel | Cobalt Labs · none | Won | $5,000 | 30 Nov 2025 | one day before the window: **not counted** |

Figures that follow from it:

- **Open totals:** $78,000 value and $32,000 expected; 4 open deals, 1 late (Bravo).
- **Share of open value:** New 13%, Qualified 26%, Proposal 51%, Negotiation 10%.
- **Last 12 months (Dec 2025 – Nov 2026):** $49,000 won from 3 deals and 1 deal lost, so the win rate is 75%.
- **This month and last month:** $30,000 won in November and $12,000 in October, which reads "$18,000 more than October".
- **Quick filters:** "Late" shows Bravo only. "Closing this month" shows Bravo, Charlie and Echo.

Contacts: Dana Ruiz (customer, Acme), Tom Becker (qualified, Acme), Priya Shah (lead, Bluefin), Sam Okoro (lead, no organization).

Activities (each with a known `occurred_at`):

| Activity | Linked to | Follow-up | Done | Expected on 18 Nov |
|---|---|---|---|---|
| F1 call | Dana | 17 Nov | no | overdue |
| F2 email | Charlie | 18 Nov | no | upcoming (today) |
| F3 note | Priya and Charlie | 25 Nov | no | upcoming (today + 7) |
| F4 call | Tom | 26 Nov | no | neither (today + 8) |
| F5 email | Bravo | 1 Nov | yes | neither (done) |
| N1 note | Sam | none | no | timeline only |
| S1 stage change | Echo and Dana | none | no | "Moved from Negotiation to Won" |

**Every page is checked for errors.** The Playwright fixture fails a test if any of these happens:

- the browser console logs an error, or the page throws;
- an `/api` request answers 5xx;
- an `/api` request answers 4xx that the test didn't expect (form tests expect their 422).

**How tests find things.** Elements are found by role and label (`getByRole`, `getByLabel`), the way a person finds them. `data-testid` is used only where there is no good label, for cards and chart segments.

**Names say what they cover.** Tests are named after the rule they check, for example `test_r2_2_stage_change_resets_probability` or `pipeline-drag.spec.ts › SC4 drag changes stage and probability`.

**No waiting by the clock.** Tests wait for a visible state, never for a fixed time. A test that fails now and then is treated as a bug, and no retries hide it.

**Testing the tests.** At the end of each phase, break each main rule on purpose, one at a time, run the suite, and check that at least one test goes red. The breaks to try are listed in each phase; none of them is ever committed.

### Phase 1. Scaffolding

**Work:**

- Root `package.json` with the `frontend` workspace and the scripts.
- `pyproject.toml` and `uv.lock`.
- An empty FastAPI app with `GET /api/health`.
- A Vite + React app showing the top bar and an empty dashboard.
- Vitest, pytest and Playwright wired into `npm test`, with a separate test database and ports (backend 8100, frontend 5180).
- `.gitignore` and STATUS updated.

**Done when:** on Windows, `npm install` then `npm run dev` opens the app at `127.0.0.1:5173`, and `npm test` passes.

**Proof: unit tests (pytest)**

| Test | Checks |
|---|---|
| `test_health.py::test_health` | `GET /api/health` answers 200 `{"status": "ok"}` |
| `test_config.py::test_db_path_from_env` | with `ACCOUNTABLE_DB=<tmp>/x.db` the engine uses that file |
| `test_config.py::test_default_db_path` | without it, the path is `data/accountable.db` |
| `test_config.py::test_tests_refuse_user_db` | under pytest, pointing at `data/accountable.db` raises "Tests must not use your data" |
| `test_testing_router.py::test_reset_absent_in_normal_mode` | without `ACCOUNTABLE_TEST=1`, `POST /api/__test__/reset` answers 404 |

**Proof: unit tests (Vitest)**

| Test | Checks |
|---|---|
| `money.test.ts` | values in tables: 48500 → `$48,500`, 0 → `$0`, 1234.5 → `$1,234.50` |
| `money.test.ts` | short form for axes and headline figures: 1240000 → `$1.2M`, 86500 → `$86.5k`, 50000 → `$50k`, 999 → `$999` |
| `App.test.tsx` | at `/`, the top bar shows the five tabs in order, and Dashboard has `aria-current="page"` |

**Proof: end-to-end**

| Spec | Steps | Expected |
|---|---|---|
| `shell.spec.ts` | open `/`, then click each tab | the URL changes to that section, the tab becomes current, no console errors |

**Breaks to try:**

- Make one Vitest test fail on purpose: `npm test` must exit with code 1.
- Do the same with one pytest test and one Playwright test.

### Phase 2. Data and API

**Work:**

- Tables and indexes, and the Pydantic checks.
- The record APIs, `/deals/{id}/move`, the delete-impact endpoints and the activities API.
- The deterministic seed with `--reset`, `--today` and `--scale large`, and seeding of a new database at startup.
- The test reset endpoint.

**Done when:** every R2, R3 and R9 rule has a passing test, and `npm run seed` rebuilds the sample data.

**Proof: unit tests (pytest)**

`test_schema.py`

| Test | Checks |
|---|---|
| `test_foreign_keys_on` | `PRAGMA foreign_keys` is 1 on every connection |
| `test_org_delete_sets_null` | deleting Acme's row directly leaves Dana, Tom, Alpha, Bravo, Echo and Golf with a null organization |
| `test_deal_without_org_allowed` | a deal row with no organization can be stored (Concern 1) |
| `test_activity_needs_a_link` | an activity with neither contact nor deal is refused by the database |

`test_validation.py`: every case in `shared/validation-cases.json`, sent through the API.

| Field | Refused (with its message) | Accepted |
|---|---|---|
| any name | `""`, `"   "` → "Name is required" | `"Acme Corp"` |
| website | `"acme"`, `"http://"`, `"acme .com"` → "Enter a web address, like acme.com" | empty, `"acme.com"`, `"https://acme.com/about"` |
| email | `"dana@"`, `"@example.com"`, `"dana example.com"` → "Enter an email, like dana@example.com" | empty, `"dana@example.com"`, `"dana+crm@example.co.uk"` |
| deal value | `-1`, `"abc"` → "Value must be 0 or more" | `0`, `150000`, `1234.50` |
| probability | `-1`, `101` → "Probability must be from 0 to 100" | `0`, `100` |
| stage | `"Closed"` → "Choose a stage" | the six stages |
| deal organization (create) | missing → "Choose an organization" | an existing id |
| contact status | `"vip"` → "Choose a status" | `lead`, `qualified`, `customer`; missing becomes `lead` |
| activity | description `""` → "Description is required"; type `stage_change` → "This type is added automatically" | `note`, `call`, `email` |

Plus `test_errors_all_at_once`: a deal with an empty name and a value of -1 gets both errors in one 422, as `{field: message}`.

`test_stage_rules.py`

| Test | Starting point | Action | Expected |
|---|---|---|---|
| `test_new_deal_takes_stage_probability` | none | create at Proposal without a probability | probability 50 |
| `test_new_deal_keeps_typed_probability` | none | create at Proposal with 60 | 60 |
| `test_stage_change_resets_probability` | Charlie, typed 60 | PATCH stage Negotiation | probability 75 |
| `test_stage_change_adds_activity` | Charlie | PATCH stage Negotiation | one `stage_change` "Moved from Proposal to Negotiation", linked to Charlie and Priya, at the current time |
| `test_stage_change_without_contact` | Delta | move to Won | the activity is linked to Delta only |
| `test_move_in_same_column_keeps_probability` | Charlie, typed 60 | move within Proposal | still 60, no new activity (Concern 10) |
| `test_other_edit_keeps_probability` | Charlie, typed 60 | PATCH value only | still 60, no new activity |
| `test_same_stage_is_not_a_change` | Charlie | PATCH stage Proposal | no new activity |
| `test_won_sets_close_date_today` | Alpha, closes 15 Dec | move to Won | close date 18 Nov 2026, probability 100 |
| `test_lost_sets_close_date_today` | Alpha | move to Lost | close date 18 Nov 2026, probability 0 |
| `test_reopen_keeps_close_date` | Echo, closed 5 Nov | move to Negotiation | close date still 5 Nov, probability 75, late is true |
| `test_late_rule` | Bravo, Charlie, Echo | read | Bravo late; Charlie not late (30 Nov); Echo not late (Won) |
| `test_late_boundary` | a deal closing 18 Nov | read on 18 Nov, then on 19 Nov | not late on the 18th, late on the 19th |
| `test_stage_and_typed_probability_together` | Charlie | one PATCH with stage Negotiation and probability 60 | 60, pending the owner's answer (see Risks) |

`test_positions.py`: a column holding A at 1.0, B at 2.0 and C at 3.0.

| Test | Action | Expected |
|---|---|---|
| `test_drop_between` | D between A and B | D at 1.5; order A, D, B, C |
| `test_drop_top` | D before A | D at 0.0; D first |
| `test_drop_bottom` | D after C | D at 4.0; D last |
| `test_drop_into_empty_column` | D into an empty Won column | D at 1.0 |
| `test_many_drops_renumber` | 100 drops into the gap just above B | the column is renumbered 1.0, 2.0, …; the final order matches the expected list exactly |
| `test_neighbours_must_match_stage` | `before_id` from another column | 422 "These cards are not in that column", nothing changes |
| `test_move_unknown_deal` | move deal 9999 | 404 |
| `test_move_applies_stage_rules` | Charlie into Won between two cards | position set, stage rules from `test_stage_rules.py` applied |

`test_deletes.py`: mini book.

| Test | Action | Expected |
|---|---|---|
| `test_org_delete_impact` | `GET /organizations/{Acme}/delete-impact` | `{contacts: 2, deals: 4, activities: 0}` |
| `test_org_delete` | delete Acme | Dana, Tom, Alpha, Bravo, Echo and Golf remain with no organization; all activities remain |
| `test_contact_delete` | delete Priya | F3 stays, linked to Charlie only; Charlie stays with no main contact; Foxtrot stays with no main contact |
| `test_contact_delete_removes_own_activities` | delete Sam | N1 is deleted |
| `test_deal_delete` | delete Echo | S1 (a stage change, also linked to Dana) is deleted with Echo (spec Concern 2); Echo is gone |
| `test_deal_delete_removes_own_activities` | delete Bravo | F5 (linked only to Bravo) is deleted |
| `test_activity_delete` | delete F2 | only F2 is gone |
| `test_delete_is_all_or_nothing` | make the last step fail during "delete Priya" | every row is as before |
| `test_delete_unknown` | delete organization 9999 | 404 |

`test_activities.py`

| Test | Checks |
|---|---|
| `test_create_on_contact`, `test_create_on_deal`, `test_create_on_both` | 201 with the right links |
| `test_create_without_link` | 422 "Link it to a contact or a deal" |
| `test_stage_change_is_read_only` | PATCH or DELETE on S1 answers 403 "Stage changes can't be edited" |
| `test_mark_done` | PATCH F1 with `done: true`: saved, and F1 is no longer a follow-up |

`test_follow_ups.py`, on 18 Nov:

| Test | Checks |
|---|---|
| `test_follow_up_groups` | overdue is F1; upcoming is F2, F3; F4 and F5 are in neither group |
| `test_follow_ups_on_last_day_of_month` | on 30 Nov, F4 is overdue too; on 25 Nov, F4 is upcoming |

`test_seed.py`

| Test | Checks |
|---|---|
| `test_seed_is_deterministic` | two seeds with `--today 2026-11-18` give identical rows (compared by a hash of every table) |
| `test_seed_moves_with_today` | seeding with `--today 2026-12-18` shifts every date by 30 days and changes nothing else |
| `test_seed_shape` | 35–45 organizations in 8 industries; 110–130 contacts, about half leads and a quarter each qualified and customer (±10 points), at least 3 with no organization; 85–95 deals from $5,000 to $150,000 at every stage; won and lost deals in at least 10 of the last 12 months; 5–7 late; 8 follow-ups upcoming and 5 overdue; 380–420 activities |
| `test_seed_refuses_existing_db` | seeding an existing database without `--reset` stops with a message and changes nothing |
| `test_seed_reset` | `--reset` deletes the file and rebuilds it |
| `test_seed_large` | `--scale large` gives 1,000 / 5,000 / 2,000 / 20,000 in under 60 seconds |

Other files:

| Test | Checks |
|---|---|
| `test_startup.py::test_new_db_is_seeded` | starting the app on a missing file creates and seeds it (R1.2) |
| `test_startup.py::test_existing_db_untouched` | starting the app on an existing file keeps its rows as they are |
| `test_persistence.py::test_survives_restart` | create a deal, close the engine, start a new app on the same file: the deal is there (R1.5) |
| `test_lists.py::test_org_list_counts` | Acme: 2 contacts, 2 open deals, $30,000 open pipeline value |
| `test_lists.py::test_contacts_status_filter` | `?status=lead` returns Priya and Sam |

**Proof: end-to-end.** None in this phase. The API is covered through FastAPI's `TestClient`.

**Breaks to try:** remove the probability reset; drop the `stage_change` insert; set the close date on reopening; skip the renumbering; remove the transaction around deletes; make the seed use the real date. Each break must turn at least one test above red.

### Phase 3. App shell, tables and forms

**Work:**

- Brand tokens and fonts, the top bar and page layout, and the shared UI components.
- The Organizations, Contacts and Deals tables: search, sort, virtualized rows and row actions.
- Side-panel forms with Zod checks and server errors.
- Delete dialogs with counts.
- The contact status filter, and late deals in the Deals table.

**Done when:** SC2 and the table half of SC3 pass in a real browser, and the screens match the brand by eye.

**Proof: unit tests (Vitest)**, using the mini book through MSW:

| Test | Checks |
|---|---|
| `schemas.test.ts` | every case in `shared/validation-cases.json` gives the same result and message as the backend |
| `DataTable.test.tsx › search` | typing "blu" leaves Bluefin Travel only; search is case-insensitive and also matches industry and website; an empty result shows `No organizations match "xyz"` |
| `DataTable.test.tsx › sort` | clicking Name sorts A→Z, again Z→A, a third time back to the original order; money sorts by number ($9,500 before $48,500); `aria-sort` follows |
| `ContactsTable.test.tsx` | chips read All 4, Lead 2, Qualified 1, Customer 1; clicking Lead shows Priya and Sam; counts stay for all contacts while searching |
| `DealsTable.test.tsx` | Bravo shows the "Late" tag and its date has the alert colour; Delta shows "—" for main contact; a deal with no organization shows "No organization" |
| `DealForm.test.tsx › blocks bad input` | Save with an empty form shows "Name is required" and "Choose an organization" under their fields, and MSW counts 0 requests |
| `DealForm.test.tsx › server errors` | a 422 `{value: "…"}` from the server shows under Value |
| `DealForm.test.tsx › stage fills probability` | choosing Negotiation fills 75 until the user types a value |
| `Picker.test.tsx › R5.3 search` | in the deal form's organization picker, typing "blu" leaves Bluefin Travel only, case-insensitive; arrow keys and Enter choose it and close the list; "xyz" shows `No organizations match "xyz"`; the contact picker works the same way with "pri" leaving Priya |
| `DeleteDialog.test.tsx` | with impact `{contacts: 2, deals: 4, activities: 0}` the text reads "Delete Acme Corp? Its 2 contacts and 4 deals will be kept with no organization. Its 0 activities will be deleted."; Cancel sends no DELETE |
| `dates.test.ts` | formats 18 Nov 2026 as "18 Nov 2026"; late rule as in `test_late_rule`, in both time zones |

**Proof: end-to-end** (sample book unless stated):

| Spec | Steps | Expected |
|---|---|---|
| `organizations.spec.ts` (SC2) | add "Test Org" with website "testorg.com"; search "test org"; sort by Name, then by open pipeline value; edit its industry; refresh; delete it and confirm | it appears; search shows only it; each sort order is right; the edit is kept after refresh; the dialog names the counts; after deleting and refreshing it is gone |
| `contacts.spec.ts` (SC2) | same steps for a contact with status Lead | same; the deleted organization's contacts are still listed, with no organization |
| `deals.spec.ts` (SC2) | same steps for a deal | same; probability follows the chosen stage |
| `persistence.spec.ts` (SC2) | add a deal, stop and restart the backend through the fixture, reload | the deal is still there |
| `seed.spec.ts` (SC2) | delete an organization, run the seed command on the test database, reload | the organization is back and the counts equal a fresh seed |
| `contacts-filter.spec.ts` (SC3) | click each status chip | every row shown has that status, and the chip's count equals the number of rows |
| `forms.spec.ts` | type a bad email, a bad website, value -5 and probability 120, one at a time | each shows its message under the field (linked by `aria-describedby`), and no POST or PATCH request is sent |
| `late-deals.spec.ts` (mini book) | open Deals | Bravo has the Late tag and a Raspberry date; Charlie doesn't |

**Breaks to try:** make the website rule accept "acme"; sort money as text; drop the counts from the delete dialog; save even when the form has errors.

### Phase 4. Record pages, timelines and activities

**Work:**

- Organization, contact and deal pages with their linked records and timelines.
- "Log activity" with a follow-up date.
- Edit, delete and mark done in timelines.
- A new deal started from a record page comes pre-filled.

**Done when:** the record-page half of SC3 and the timeline part of SC5 pass.

**Proof: unit tests (pytest)**

| Test | Checks |
|---|---|
| `test_timelines.py::test_org_timeline` | Acme's timeline holds F1, F4, F5 and S1 once each, newest first |
| `test_timelines.py::test_cross_org_activity` | an activity linking Dana (Acme) and Charlie (Bluefin) appears in both organizations' timelines (Concern 9) |
| `test_timelines.py::test_contact_and_deal_timelines` | Priya's timeline holds F3; Charlie's holds F2 and F3 |

**Proof: unit tests (Vitest)**

| Test | Checks |
|---|---|
| `timeline.test.ts` | newest first; ties broken by id; an activity linked to a contact and a deal of the same organization shows once |
| `followUps.test.ts` | the same groups as `test_follow_up_groups`, in both time zones, including 23:30 local on the 18th |
| `ActivityForm.test.tsx` | description is required; "When" defaults to now (fake timers); follow-up date is optional; the type list has Note, Call and Email only |
| `Timeline.test.tsx` | stage-change entries have no edit or delete buttons; follow-ups show "Mark done" |

**Proof: end-to-end** (mini book):

| Spec | Steps | Expected |
|---|---|---|
| `record-pages.spec.ts` (SC3) | open Acme, then Dana from its contacts, then Bravo from her deals | Acme lists Dana, Tom, Alpha, Bravo, Echo, Golf and its timeline; Dana's page links back to Acme; Bravo shows the Late tag |
| `record-pages.spec.ts › new deal from page` | on Acme, click "New deal" | the form opens with Acme already chosen |
| `activities.spec.ts` (SC5) | on Dana, log a call with follow-up 20 Nov; edit its text; mark it done; delete it | it appears first in the timeline; the edit shows; it is marked done; after confirming the delete it is gone, also after a refresh |
| `activities.spec.ts › on a deal` | on Charlie, log an email | it shows first in Charlie's timeline and in Bluefin's |
| `stage-history.spec.ts` (SC5) | edit Charlie's stage to Negotiation in the form | "Moved from Proposal to Negotiation" is first in Charlie's timeline, and the probability shows 75% |

**Breaks to try:** sort timelines oldest first; leave contacts' activities out of the organization timeline; allow editing a stage change.

### Phase 5. Pipeline board

**Work:**

- A spike on dnd-kit with `--scale large` first (see Risks), with its result recorded in STATUS.
- Six columns with counts, values and expected revenue.
- Cards as in `final-pipeline.html`.
- Drag between and within columns, with optimistic update and rollback.
- "+" on each column.
- Quick filters and search, with the filter kept in the URL (R7.6–R7.8).
- A toast after a move.

**Done when:** SC4 passes and the board matches `final-pipeline.html` by eye.

**Proof: unit tests (Vitest)**, mini book:

| Test | Checks |
|---|---|
| `pipeline.test.ts › column totals` | New $10,000 / $1,000 expected; Qualified $20,000 / $5,000; Proposal $40,000 / $20,000; Negotiation $8,000 / $6,000; Won $54,000 from 4 deals; Lost $25,000 from 1 |
| `pipeline.test.ts › open totals` | board $78,000 value and $32,000 expected; Won and Lost left out |
| `pipeline.test.ts › quick filters` | on 18 Nov, Late is Bravo and Closing this month is Bravo, Charlie and Echo; on 30 Nov the same; on 1 Dec, Closing this month is Alpha only |
| `pipeline.test.ts › filters and search` | Closing this month plus the search "char" gives Charlie; totals equal the unfiltered totals in every case |
| `pipeline.test.ts › positions` | the same cases as `test_positions.py`, computed in the browser |
| `useMoveDeal.test.ts › optimistic` | moving Charlie to Negotiation updates the cache at once: Proposal $0, Negotiation $48,000 with $36,000 expected, board expected $42,000 |
| `useMoveDeal.test.ts › rollback` | if the server answers 500, the cache returns exactly to its previous state and the error "Couldn't save the move. Try again." shows |
| `Card.test.tsx` | shows the value first with the probability on the same line, then the name, then "Bluefin Travel · Priya Shah" and the date; a late card has the tint, the Late tag and the alert date |

**Proof: end-to-end:**

| Spec | Data | Steps | Expected |
|---|---|---|---|
| `pipeline-drag.spec.ts` (SC4) | mini | drag Charlie from Proposal to Negotiation with the mouse | the card is in Negotiation and shows 75%; the toast reads "Charlie moved to Negotiation · probability now 75%"; Charlie's row in Deals shows Negotiation and 75% |
| `pipeline-drag.spec.ts › keyboard` | mini | focus Alpha, Space, arrow right, Space | Alpha moves to Qualified at 25% |
| `pipeline-drag.spec.ts › to Won` | mini | drag Delta to Won | the close date is 18 Nov 2026; board open totals drop to $70,000 and $26,000 expected |
| `pipeline-order.spec.ts` (SC4) | sample | drop a card at the top, middle and bottom of its own column, then into the middle of another column; refresh after each drop | each card is where it was dropped, before and after the refresh |
| `pipeline-totals.spec.ts` (SC4) | mini | delay the move request by 2 seconds and drag Charlie to Negotiation | the totals change before the request returns |
| `pipeline-totals.spec.ts › failed save` | mini | make the move request fail | Charlie goes back to Proposal, the totals go back, and the error message shows |
| `pipeline-add.spec.ts` (SC4) | mini | click "+" on Qualified and save "New lead deal" at $9,000 | the form had Qualified and 25% chosen; the card appears in Qualified; the totals go up by $9,000 and $2,250 expected |
| `pipeline-filters.spec.ts` (R7.5–R7.8) | sample | click Late; refresh; type in the search; click All deals | Late shows its count (6) and only late cards, with Won and Lost empty; the board says a filter is on and the totals still show all deals; the URL holds `?filter=late` and survives the refresh; the search narrows within the filter |
| `pipeline-history.spec.ts` (SC5) | mini | drag Charlie to Negotiation, then open Charlie | "Moved from Proposal to Negotiation" is first in the timeline |

**Breaks to try:** count Won in the open totals; skip the rollback; save the position but not the stage; ignore the filter in the URL.

### Phase 6. Dashboard

**Work:**

- `/api/dashboard` with SQL aggregates.
- The revenue panel and line chart.
- The open pipeline bar with its total box and the late link to `/pipeline?filter=late`.
- The deals-won chart.
- Follow-ups with "Mark done", and the recent activity cards.
- "View as table" on each chart, plus skeletons and empty states.

**Done when:** SC1, SC5 (dashboard part), SC6 and SC7 pass, and the page matches `b-dashboard.html` by eye.

**Proof: unit tests (pytest)** `test_dashboard.py`, mini book, today 18 Nov 2026 unless stated:

| Test | Expected |
|---|---|
| `test_revenue_12_months` | $49,000 from 3 deals (India counted, Hotel not) |
| `test_this_month_and_last` | November $30,000; October $12,000 |
| `test_win_rate` | 75 (3 won, 1 lost) |
| `test_win_rate_no_closed_deals` | empty book: `null`, not 0 |
| `test_monthly_series` | 12 points from Dec 2025 to Nov 2026: Dec $7,000, Oct $12,000, Nov $30,000, every other month $0; deals won 1, 1, 1 in those months; lost 1 in Sep |
| `test_window_moves_with_today` | today 1 Dec 2026: window Jan–Dec 2026, December $0, India no longer counted |
| `test_year_change` | today 1 Jan 2027: the first point is Feb 2026 |
| `test_open_pipeline` | stages and shares as in the mini book; 1 late |
| `test_follow_ups` | overdue F1; upcoming F2, F3 |
| `test_recent_activity` | at most 15, newest first, S1 included; with 20 activities only the 15 newest come back |
| `test_bad_today` | `?today=2026-13-01` answers 422 |
| `test_matches_plain_count` | sample book: every figure equals a count written in plain Python over the rows, independently of the SQL |

**Proof: unit tests (Vitest)**

| Test | Checks |
|---|---|
| `dashboardData.test.ts` | the API answer maps to 12 chart points with "Nov" last and marked "so far" |
| `dashboardData.test.ts › comparison text` | "$18,000 more than October"; "$5,000 less than October"; "Same as October" |
| `RevenuePanel.test.tsx` | win rate `null` shows "No closed deals yet" |
| `OpenPipelineBar.test.tsx` | segment widths are 13%, 26%, 51% and 10%; an empty stage gets a 4px stub and "$0"; the late line reads "1 deal past its close date" |
| `FollowUps.test.tsx` | Overdue comes first with its count; "Mark done" removes the row at once and lowers the count; an error brings the row back |
| `DealsWonChart.test.tsx › R8.3 tooltip` | hovering, then focusing with the keyboard, the Sep 2026 bar shows "Sep 2026 · 0 won · 1 lost · $0"; the Nov bar shows "Nov 2026 · 1 won · 0 lost · $30,000 · so far"; ticks are whole numbers only |
| `ViewAsTable.test.tsx` | the table shows the same 12 values as the chart |

**Proof: end-to-end:**

| Spec | Data | Steps | Expected |
|---|---|---|---|
| `dashboard-landing.spec.ts` (SC1) | sample | open `/` | the Dashboard heading shows; the line chart, bar chart and pipeline bar are visible; Overdue reads 5 and Next 7 days reads 8; there are 15 activity cards; no console errors |
| `dashboard-figures.spec.ts` (SC6) | mini | open `/` | the screen shows $49,000, 3 deals won, $30,000, "$18,000 more than October", 75%, $78,000 open, $32,000 expected and 1 late |
| `dashboard-figures.spec.ts › after a win` | mini | on the board drag Charlie to Won, then open `/` | $89,000 from 4 deals, $70,000 this month, open $38,000 |
| `dashboard-follow-ups.spec.ts` (SC5, SC6) | mini | log a follow-up for tomorrow on Tom, then one for yesterday; then mark F1 done | the first appears under Next 7 days (3), the second under Overdue (2); after "Mark done" F1 leaves and Overdue reads 1, also after a refresh |
| `dashboard-links.spec.ts` | sample | click "6 deals past their close date"; go back; click Proposal | the board opens with the Late filter and 6 cards; then the board opens unfiltered |
| `dashboard-empty.spec.ts` | empty | open `/` | the charts show their axes and "No deals won in the last 12 months yet."; win rate reads "No closed deals yet"; follow-ups read "Nothing due in the next 7 days" |
| `screens.spec.ts` (SC1, SC7) | sample | visit every route | no console errors; a screenshot of each screen saved to `test-results/screens/` for the eye check |

**Breaks to try:** move the window one month (an off-by-one on the start date); count Lost in the win rate as won; send the server's UTC date instead of the browser's local date; drop stage changes from recent activity.

### Phase 7. Performance, walk-through and sign-off

**Work:**

- Run `npm run perf` with `--scale large`, fix what is slow, and write the timings to STATUS.
- Do the manual walk-through below in a real browser, checking each screen by eye and the console.
- Fix and re-test what the walk-through finds, then hand over to the owner.

**Done when:**

- The timings meet the targets.
- The walk-through is complete with no console errors (SC8).
- The owner has used the app end to end and is happy with it (SC9).

**Proof: end-to-end** (`npm run perf`, not part of `npm test`): `perf/large-data.spec.ts` on 1,000 / 5,000 / 2,000 / 20,000. Each figure is the median of 5 runs, measured with `performance.now()` marks in the page.

| Measure | Target |
|---|---|
| Contacts search: from typing "ann" to the rows being updated | under 100 ms |
| Deals sort by value: from the click to the rows being re-ordered | under 100 ms |
| Page load for each route: from navigation to the first panel showing its data | under 500 ms |
| Board drag: from the drop to the totals being updated | under 100 ms |
| `GET /api/dashboard`, timed on the server | under 200 ms |

**Proof: full suite.** `npm test` green on Windows and on Linux (WSL or a CI runner).

**Proof: manual walk-through.** The checklist goes in `docs/STATUS.md`, one line per item, ticked with the date:

1. Fresh install following STATUS, then `npm run dev`: the app lands on the dashboard (SC1).
2. Each table: add, search, sort, edit, delete; refresh; restart the app (SC2).
3. Contacts filter, then each record page and its links (SC3).
4. Board: drag between and within columns; add with "+"; quick filters; the late cards (SC4).
5. Log a note, a call and an email with follow-ups; mark done; check the timelines and the dashboard (SC5, SC6).
6. Each form with bad input.
7. Each delete dialog.
8. `npm run seed` brings the sample data back.
9. Every screen compared with the brand and the chosen mockups, and the console checked on each one (SC7, SC8).
10. The owner's own run and sign-off, recorded with the date (SC9).

### Which tests prove each success criterion

| Success criterion | Tests |
|---|---|
| SC1 start and land on the dashboard with data | `test_startup.py`, `shell.spec.ts`, `dashboard-landing.spec.ts`, `screens.spec.ts`, walk-through 1 |
| SC2 add, find, sort, edit, delete; kept after refresh and restart; reset | `test_validation.py`, `test_deletes.py`, `test_persistence.py`, `test_seed.py`, `DataTable.test.tsx`, `organizations`/`contacts`/`deals`/`persistence`/`seed.spec.ts`, walk-through 2 and 8 |
| SC3 status filter and linked records | `test_lists.py`, `test_timelines.py`, `ContactsTable.test.tsx`, `contacts-filter.spec.ts`, `record-pages.spec.ts`, walk-through 3 |
| SC4 board: stage, probability, order, totals, add, late | `test_stage_rules.py`, `test_positions.py`, `pipeline.test.ts`, `useMoveDeal.test.ts`, `pipeline-*.spec.ts`, walk-through 4 |
| SC5 timelines and follow-ups | `test_activities.py`, `test_follow_ups.py`, `timeline.test.ts`, `followUps.test.ts`, `activities.spec.ts`, `stage-history.spec.ts`, `pipeline-history.spec.ts`, `dashboard-follow-ups.spec.ts`, walk-through 5 |
| SC6 dashboard figures match the data | `test_dashboard.py`, `dashboardData.test.ts`, `dashboard-figures.spec.ts`, `dashboard-follow-ups.spec.ts` |
| SC7 look and brand | `screens.spec.ts` screenshots plus the eye check at the end of each UI phase, walk-through 9 |
| SC8 used end to end in a real browser, no console errors | the console check in every spec, walk-through 1–9 |
| SC9 owner sign-off | walk-through 10 |

### Which phase delivers each requirement

Every requirement ID in `docs/spec.md`, the phase that builds it, and the tests that prove it. Built by listing every `R` ID in the spec and checking it against this plan, so no ID is missing. When the spec gains or changes an ID, add or change its row here in the same commit.

| ID | Requirement | Phase | Tests |
|---|---|---|---|
| R1.1 | `npm run dev` starts both servers and opens on the dashboard | 1 | phase 1 "Done when", `shell.spec.ts`, walk-through 1 |
| R1.2 | a missing database is created and seeded at startup | 2 | `test_startup.py::test_new_db_is_seeded`, `test_existing_db_untouched` |
| R1.3 | `npm run seed` rebuilds the sample data | 2 | `test_seed_reset`, `test_seed_refuses_existing_db`, `seed.spec.ts`, walk-through 8 |
| R1.4 | `npm test` runs all suites on a separate test database | 1 | `test_config.py::test_tests_refuse_user_db`, `global-setup.ts` guard |
| R1.5 | every change saved at once, kept after refresh and restart | 2 | `test_persistence.py::test_survives_restart`, `persistence.spec.ts` |
| R2 table | record fields and validation rules | 2 (API), 3 (forms) | `test_schema.py`, `test_validation.py`, `schemas.test.ts`, `forms.spec.ts` |
| R2.1 | probability by stage; a typed value wins on create | 2 | `test_new_deal_takes_stage_probability`, `test_new_deal_keeps_typed_probability` |
| R2.2 | stage change resets probability and logs a `stage_change` | 2 | `test_stage_change_resets_probability`, `test_stage_change_adds_activity`, `stage-history.spec.ts` |
| R2.3 | Won or Lost sets the close date; reopening keeps it | 2 | `test_won_sets_close_date_today`, `test_lost_sets_close_date_today`, `test_reopen_keeps_close_date` |
| R2.4 | late rule | 2 | `test_late_rule`, `test_late_boundary`, `dates.test.ts` |
| R2.5 | expected revenue; open totals count open stages only | 2 | `pipeline.test.ts › open totals`, `test_open_pipeline` |
| R2.6 | follow-ups overdue or upcoming | 2 | `test_follow_up_groups`, `test_follow_ups_on_last_day_of_month`, `followUps.test.ts` |
| R3.1 | deleting an organization keeps its contacts and deals | 2 (API), 3 (dialog) | `test_org_delete`, `test_org_delete_impact`, `DeleteDialog.test.tsx` |
| R3.2 | deleting a contact | 2, 3 | `test_contact_delete`, `test_contact_delete_removes_own_activities` |
| R3.3 | deleting a deal | 2, 3 | `test_deal_delete`, `test_deal_delete_removes_own_activities` |
| R3.4 | deleting an activity | 2, 4 | `test_activity_delete`, `activities.spec.ts` |
| R4.1 | table search as you type | 3 | `DataTable.test.tsx › search`, `organizations.spec.ts` |
| R4.2 | sort by column heading | 3 | `DataTable.test.tsx › sort`, `organizations.spec.ts` |
| R4.3 | New, edit, delete, row opens the record | 3 | `organizations`/`contacts`/`deals.spec.ts`, `record-pages.spec.ts` |
| R4.4 | contact status filter with counts | 3 | `test_lists.py::test_contacts_status_filter`, `ContactsTable.test.tsx`, `contacts-filter.spec.ts` |
| R4.5 | late deals stand out in the Deals table | 3 | `DealsTable.test.tsx`, `late-deals.spec.ts` |
| R4.6 | instant at full size, virtualized rows | 3 (built), 7 (measured) | `perf/large-data.spec.ts` |
| R5.1 | forms in a side panel, one form for create and edit | 3 | `organizations`/`contacts`/`deals.spec.ts` |
| R5.2 | field checks on leave and on save; server errors in the same shape | 3 | `DealForm.test.tsx › blocks bad input`, `› server errors`, `schemas.test.ts`, `forms.spec.ts` |
| R5.3 | searchable pickers; new deal from a record page pre-filled | 3 (pickers), 4 (pre-fill) | `Picker.test.tsx › R5.3 search`, `record-pages.spec.ts › new deal from page` |
| R6.1 | organization page with one combined timeline | 4 | `test_org_timeline`, `test_cross_org_activity`, `record-pages.spec.ts` |
| R6.2 | contact page | 4 | `test_contact_and_deal_timelines`, `record-pages.spec.ts` |
| R6.3 | deal page with late tag | 4 | `test_contact_and_deal_timelines`, `record-pages.spec.ts` |
| R6.4 | log, edit, delete and mark done activities | 4 | `test_activities.py`, `ActivityForm.test.tsx`, `activities.spec.ts` |
| R7.1 | six columns with count, value, expected revenue | 5 | `pipeline.test.ts › column totals`, `pipeline-totals.spec.ts` |
| R7.2 | drag between and within columns, position kept | 5 | `test_positions.py`, `pipeline.test.ts › positions`, `pipeline-drag.spec.ts`, `pipeline-order.spec.ts` |
| R7.3 | optimistic update and rollback | 5 | `useMoveDeal.test.ts`, `pipeline-totals.spec.ts › failed save` |
| R7.4 | "+" adds a deal at that stage | 5 | `pipeline-add.spec.ts` |
| R7.5 | late cards stand out | 5 | `Card.test.tsx`, `pipeline-filters.spec.ts` |
| R7.6 | search on the board, totals unchanged | 5 | `pipeline.test.ts › filters and search`, `pipeline-filters.spec.ts` |
| R7.7 | quick filters | 5 | `pipeline.test.ts › quick filters`, `pipeline-filters.spec.ts` |
| R7.8 | quick filter kept in the URL | 5 | `pipeline-filters.spec.ts`, `dashboard-links.spec.ts` |
| R8.1 | headline figures | 6 | `test_revenue_12_months`, `test_this_month_and_last`, `test_win_rate`, `RevenuePanel.test.tsx`, `dashboard-figures.spec.ts` |
| R8.2 | revenue line chart | 6 | `test_monthly_series`, `test_window_moves_with_today`, `test_year_change`, `dashboardData.test.ts`, `ViewAsTable.test.tsx` |
| R8.3 | deals-won bar chart with lost in the tooltip | 6 | `test_monthly_series`, `DealsWonChart.test.tsx › R8.3 tooltip` |
| R8.4 | open pipeline bar and total box | 6 | `test_open_pipeline`, `OpenPipelineBar.test.tsx`, `dashboard-links.spec.ts` |
| R8.5 | follow-ups with Done and links | 6 | `test_follow_ups`, `FollowUps.test.tsx`, `dashboard-follow-ups.spec.ts` |
| R8.6 | last 15 activities | 6 | `test_recent_activity`, `dashboard-landing.spec.ts` |
| R8.7 | one endpoint, SQL aggregates | 6 | `test_matches_plain_count`, `test_bad_today` |
| R9 | deterministic sample data, `--scale large` | 2 | `test_seed.py` (6 tests) |
| R10 | out of scope | none | no tests; nothing in this plan builds these |
