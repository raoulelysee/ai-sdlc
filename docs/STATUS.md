# Status

## How to install and run

You need two things installed once:

1. **Node.js 20.19 or later** (the current LTS is best): https://nodejs.org
2. **uv**, which runs the Python backend: https://docs.astral.sh/uv/getting-started/installation/

Then, in this folder:

```
npm install        # once
npm run dev        # starts Accountable and opens http://127.0.0.1:5173
```

`npm run dev` checks Node and uv, installs the Python packages (`uv sync`), starts the backend on port 8000 and the frontend on port 5173, and opens the dashboard. On first start it creates `data/accountable.db` and fills it with sample data. Stop it with Ctrl+C.

Other commands:

- `npm run seed`: replaces all data with fresh sample data (works while the app is running).
- `npm test`: runs Vitest, pytest and Playwright on a separate test database (in your temp folder, ports 8100/5180). It never touches `data/accountable.db`. The end-to-end tests need **Google Chrome** installed.
- `npm run check`: formatting, lint, complexity, types, secrets (gitleaks) and `npm test` with 80% unit coverage. `npm run check:quick` skips the end-to-end tests; `npm run format` fixes formatting. Needs **gitleaks** (https://github.com/gitleaks/gitleaks#installing; on Windows `winget install Gitleaks.Gitleaks` is enough). `npm install` also installs a lefthook pre-commit hook that formats staged files and runs lint, types and gitleaks.
- CI: `.github/workflows/ci.yml`, one job `check` on every push to any branch: gitleaks over the history first, then `npm run check` with the runner's Google Chrome; Playwright report uploaded on failure. Not yet run on GitHub.
- `npm run perf`: timings with the large data set (1,000 organizations, 5,000 contacts, 2,000 deals, 20,000 activities).

## Progress

- Plan: `docs/changes/mvp/intent.md` updated with the owner's interview answers (deletes, required links, stage probabilities, close dates, form checks, dashboard windows, Won/Lost on the board, organization timeline, sample-data business, scale, sign-off).
- Spec: `docs/spec.md` written (requirements R1-R10, design, build order). Concerns 1-4 approved by the owner; 5-10 are defaults and risks to watch.
- Mockups: three directions for the dashboard and pipeline in `docs/mockups/`. Owner chose dashboard B and `final-pipeline.html` (layout B, cards from C).
- Plan: `docs/changes/mvp/plan.md` written (files that change, order of work, risks, seven phases with their tests as proof).
- **Phase 1, scaffolding (2026-11-22):** done. npm workspaces, `uv` project (Python 3.12), FastAPI with `/api/health`, Vite + React shell with the five tabs, `npm test` running Vitest, pytest and Playwright in turn on their own database and ports. `npm run dev` checked on Windows: app at 127.0.0.1:5173, API through the Vite proxy. Breaks tried: a failing test in each runner makes `npm test` exit 1.
- **Phase 2, data and API (2026-11-22):** done. Four tables with foreign keys and indexes, the record APIs, `/deals/{id}/move`, delete-impact counts, activities and follow-ups, deterministic seed (`--reset`, `--today`, `--scale large`), seeding of a new database at startup, and the test-only reset endpoint. 109 pytest tests pass, including every case in `shared/validation-cases.json`. Breaks tried, each turned a test red: no probability reset, no `stage_change` entry, close date set on reopening, no renumbering, no transaction around deletes, seed using the real date.

- **Phase 3, shell, tables and forms (2026-11-22):** done. Brand tokens and bundled fonts, top bar with a search that jumps to any record, Organizations, Contacts and Deals tables (search, sort with `aria-sort`, row actions, rows virtualized from 150 rows), side-panel forms with Zod checks on leaving a field and on save, server errors under their fields, searchable pickers, delete dialogs with counts, status chips, late deals in Raspberry. Breaks tried, each turned a test red: website rule accepting "acme" (frontend and backend), money sorted as text, counts dropped from the delete dialog, saving with errors. Found and fixed while testing: after a delete, the app re-asked for the deleted record's delete counts (404).
- **Phase 4, record pages and activities (2026-11-22):** done. Organization, contact and deal pages with linked records and one timeline each; log, edit, delete and mark done; stage changes read-only; "New deal" from a page comes pre-filled. Breaks tried, each turned a test red: timelines oldest first (backend and frontend), contacts' activities left out of the organization timeline, stage changes editable (backend and frontend). Found and fixed: deals on a record page were in alphabetical stage order (Lost first); now pipeline order.
- **Phase 5, pipeline board (2026-11-22):** done. Six columns with count, value, expected revenue and share bar; cards as in `final-pipeline.html`; drag with mouse or keyboard (Space, arrows, Space) between and within columns; optimistic move with rollback and an error message; "+" per column; quick filters kept in the URL; card search; a toast after a stage change. Breaks tried, each turned a test red: Won counted in open totals, no rollback, position saved without the stage, filter not read from the URL.
  - **Spike result (large data, 2,000 deals):** with every card rendered, a drop took **1,172 ms** (median of 5) to update the totals, because dnd-kit re-renders every mounted card on each drag change. Columns with 40 or more cards are now virtualized (only cards in view, plus 6 either side, are mounted): **80 ms** median. dnd-kit and the virtualizer work together, so no design change was needed. A card can be dropped anywhere in view; in a long column the column scrolls while dragging near its edge.

- **Phase 6, dashboard (2026-11-22):** done. `GET /api/dashboard?today=` with every figure from SQL aggregates; revenue panel and line chart (dashed "so far" segment, one gradient), open pipeline bar with total box and the late link to `/pipeline?filter=late`, deals-won bar chart with won, lost and revenue in the tooltip (mouse and keyboard), follow-ups with an optimistic "Mark done", the last 15 activities, "View as table" on both charts, skeletons and empty states. `test_matches_plain_count` recomputes every figure in plain Python from the sample rows. Breaks tried, each turned a test red: window moved one month, Lost counted as won, the UTC date sent instead of the local date, stage changes dropped from recent activity. The UTC-date break needed a new test (`DashboardPage.test.tsx`, at 23:30 and 00:30 in both time zones), because the 10:00 test clock gives the same date either way.
- **Phase 7, performance and sign-off (2026-11-22): timings and tests done; walk-through and sign-off still to do.**
  - `npm test` green on Windows: Vitest 126, pytest 125, Playwright 39. The end-to-end suite ran 3 more times in a row with no failure (117 of 117).
  - Every break from phases 2 to 6 was re-run after the last changes: all 24 still turn a test red.
  - **Not run on Linux yet.** WSL on this machine has Node but no uv and no Google Chrome. To run it: install uv and Chrome in WSL (or use a CI runner), then `npm install && npm test`.

### Performance (`npm run perf`, 1,000 organizations / 5,000 contacts / 2,000 deals / 20,000 activities, median of 5, 2026-11-22, Windows, Chrome)

| Measure | Median | Target |
|---|---|---|
| Page load `/` (dashboard) | 268 ms | under 500 ms |
| Page load `/organizations` | 260 ms | under 500 ms |
| Page load `/contacts` | 312 ms | under 500 ms |
| Page load `/deals` | 320 ms | under 500 ms |
| Page load `/pipeline` | 311 ms | under 500 ms |
| Contacts search, typing "ann" to rows updated (three keystrokes) | 85 ms | under 100 ms |
| Deals sort by value, click to rows re-ordered | 25 ms | under 100 ms |
| Board drag, drop to totals updated | 41 ms | under 100 ms |
| `GET /api/dashboard`, timed on the server | 9.6 ms | under 200 ms |

Page load is from navigation start to the first panel showing its data. Two fixes came out of this check: board columns are virtualized (see phase 5), and table search filters rows the table already built instead of rebuilding them on each keystroke (search went from 99 ms to 85 ms).

### Walk-through (SC8, SC9): to do in a real browser

The end-to-end tests drive every item below in Chrome and fail on any console error, but the plan asks for a person to do it by eye. Tick each line with the date.

1. [ ] Fresh install following this file, then `npm run dev`: the app lands on the dashboard (SC1).
2. [ ] Each table: add, search, sort, edit, delete; refresh; restart the app (SC2).
3. [ ] Contacts filter, then each record page and its links (SC3).
4. [ ] Board: drag between and within columns; add with "+"; quick filters; the late cards (SC4).
5. [ ] Log a note, a call and an email with follow-ups; mark done; check the timelines and the dashboard (SC5, SC6).
6. [ ] Each form with bad input.
7. [ ] Each delete dialog.
8. [ ] `npm run seed` brings the sample data back.
9. [ ] Every screen compared with the brand and the chosen mockups, and the console checked on each one (SC7, SC8).
   - 2026-11-23: dashboard and pipeline compared with Playwright at 1440 × 900 against `b-dashboard.png` and `final-pipeline.png`, no console errors. Fixed: Deals and Pipeline tab icons (now `$` and a kanban board, as in the mockup), follow-up rows kept to one line with an ellipsis, the pipeline page no longer scrolls by 24px, thin column scrollbars on the board. Left as is: links stay dark Sea Green (spec `--primary-ink`) where the mockup shows grey; the board keeps its own "Filter cards" box beside the top-bar search; card dates show the year because deals close in 2026 and 2027.
   - 2026-11-23, owner's request: **the page fills the window at any width** (the 1376px cap from the spec is gone) and adapts to narrow windows (tab labels become icons below 1180px, panels stack below 900px, the board scrolls sideways instead of the page). Checked at 820, 1440, 1920 and 2560px.
   - Found while doing it: on wider boards a card dragged across the gap between two columns bounced between them ("Maximum update depth exceeded") and the drop was lost. Fixed in `Board.tsx`: the card or column under the mouse decides the target, the gap between columns targets nothing, and positions are re-measured during a drag. New test `e2e/pipeline-wide.spec.ts` stops the mouse in every gap at 1100, 1440, 1920 and 2560px; putting back the old targeting, or removing only the gap rule, turns it red. Board drag in `npm run perf`: 60 ms median (was 41 ms, target 100 ms).
   - 2026-11-23, owner's request: **board column headers are filled with their stage colour** (Midnight text on Sea Green, Marigold, Coral and Lost grey; white on Cerulean and Won green), **all six columns are the same width**, every header is the same height (closed stages keep an empty bar slot) and **every card is 110px** (deal name and organization on one line with an ellipsis, full text on hover). `npm test` green (126/125/43), `npm run perf` board drag 49 ms.
10. [ ] The owner's own run and sign-off (SC9).

## Review against `docs/REVIEW.md` (2026-11-23)

Branch `mvp` reviewed against `main` (bugs, security, spec and plan). Security: nothing found. Issues found, each to be fixed with a test that fails without the fix:

1. **Important.** Deleting a deal kept its stage-change entries on the deal's contact, with no deal, and they could not be deleted by hand (403). Spec Concern 2 (Decided) says stage changes go with the deal; plan.md's `test_deal_delete` said the opposite. Resolved in favour of the spec (the owner's decision).
2. A card dropped into a column showing no cards (a filter on, e.g. Late, which hides Won and Lost) was saved at position 1.0, tying an existing hidden card, instead of going to the top of the column.
3. After the server renumbered a column (a gap below 1e-6 after many drops), the board's cached positions were stale, so cards could show out of order until something else refreshed the list.
4. Very large numbers (an id of 10^20, a value of "1e30") answered 500 instead of a 422 field error (R5.2).
5. Nit: spec Concern 5 said Node 24+; the app asks for Node 20.19 or later (see the deviation below).
6. Nit: the dashboard's open expected revenue rounded each stage's total, the board rounded each deal, so the two could differ by a few cents (R8.7). The backend also rounded half-cents to even while the browser rounds them up.

**All six fixed (2026-11-23):**

1. `services/deletes.py`: a deal's stage changes are deleted with it, and the delete dialog counts them as deleted. Spec R3.3 and plan.md's `test_deal_delete` now say the same as Concern 2. New test `test_deal_delete_keeps_contact_activities` checks a note linked to both still stays with the contact.
2. `services/deals.py` and `lib/pipeline.ts`: a drop with no neighbours goes to the top of the column, like a new deal. Tests: `test_drop_with_no_visible_neighbours_goes_to_top`, and the same case in `pipeline.test.ts`.
3. `useMoveDeal.ts`: when the saved position differs from the one the browser worked out (a renumber), the deals list is fetched again. A move saved where expected still fetches nothing, so the board stays fast. Tests in `useMoveDeal.test.tsx`.
4. Ids are limited to 2^53 - 1 (exact in JavaScript and in SQLite) and values to $1,000,000,000,000 ("Value must be at most $1,000,000,000,000"), in `schemas.py` and the Zod schemas, with cases added to `shared/validation-cases.json`. An impossible id in the path (text, 0, too large) answers 404 "Record not found"; an impossible card id in a move answers the usual "These cards are not in that column"; `today` in year 9999 answers a field error. Tests in `test_validation.py`.
5. Spec Concern 5 now says Node 20.19 or later.
6. Expected revenue is worked out in whole cents with half a cent rounded up, the same way in Python, in the dashboard's SQL and in the browser. The dashboard adds up the per-deal figures, as the board does. Tests: `test_open_expected_matches_the_board` and `stages.test.ts`.

Each fix was undone in turn and its test went red (14 of 14), then put back. `npm test` green on Windows: Vitest 136, pytest 145, Playwright 43.

## Docs reorganized for future changes (2026-11-26, branch `harness`)

- `intent.md` and `plan.md` moved to `docs/changes/mvp/`. Each new change gets its own `docs/changes/<branch name>/` with an `intent.md` and a `plan.md`.
- `docs/spec.md` rewritten to describe the whole product as it stands: the problem statement from the MVP intent, the owner's later changes (full width, narrow windows, filled column headers, 110px cards), and the deviations listed below (seed in place, error shapes, edits sending only changed fields, extra files).
- `AGENTS.md`: spec.md is read first, then only the current branch's change folder. `docs/REVIEW.md`: new pass flagging code that spec.md doesn't describe.
- No code changed.

## Decisions and deviations from the plan

- **Extra files beyond the plan's list:** `backend/services/activities.py` (timelines, follow-ups, recent activity) and `backend/services/records.py` (list and page queries); `e2e/env.ts` (ports and paths), `e2e/backend-supervisor.mjs` (runs the test backend so a test can restart it), `e2e/helpers.ts` and `e2e/board.ts`. `useMoveDeal.test.tsx` is `.tsx` because it renders providers. `screens.spec.ts` was written in phase 3 for the eye checks, not phase 6. The perf spec lives in `e2e/perf/` and writes `perf/results.json`.
- **Test-only additions:** the reset endpoint also takes `book=large` (for `npm run perf`); every API answer carries a `Server-Timing` header (for the dashboard timing).
- **Sample data:** organization names come from a fixed list of 60 names with an industry word ("Brightwater Health", "Kestrel Freight") instead of Faker surnames, and deal names start with the organization's name, as in the mockups.

- **Node 20.19 instead of Node 24.** This machine has Node 20.19.4. Vite 7 and every library used run on 20.19, so `npm run dev` asks for 20.19 or later. Upgrading to Node 24 later needs no change.
- **Library versions.** Several libraries released new majors recently (React Router 8, TanStack Table 9, Vite 8, Zod 4). The build uses the previous, widely used majors (React Router 7, TanStack Table 8, Vite 7, Zod 3, Recharts 2), pinned exactly. Upgrades can happen between phases.
- **`npm run seed` rebuilds the database in place** (drops and recreates the tables) instead of deleting the file. On Windows a running app keeps the file open, so deleting it fails; rebuilding in place works while the app runs and the app sees the fresh data at once. `test_seed_reset` checks old rows are gone and the result equals a fresh seed.
- **Error shapes.** Field problems: 422 with `{field: message}`. Problems not tied to one field use the keys `link` ("Link it to a contact or a deal") and `position` ("These cards are not in that column").
- **Move API.** `POST /deals/{id}/move` takes `before_id` (the card just above the drop) and `after_id` (the card just below). A new deal, from the form or "+", goes to the top of its column.
- **Edits send only changed fields.** The deal form sends only what the user changed, so an untouched close date doesn't stop "Won sets the close date to today", and a probability is only "typed" if the user typed it (or the form filled it from a new stage).
- **Open question for the owner** (from the plan): if one form save changes the stage and types a probability, which wins? Until answered, the typed value wins (`test_stage_and_typed_probability_together`).
