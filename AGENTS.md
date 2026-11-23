# Accountable

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Where to find things

- `docs/intent.md`: what we're building
- `docs/TECH_STACK.md`: the stack
- `.claude/skills/brand/SKILL.md` (the `brand` skill): the look, for UI work
- `docs/STATUS.md`: what's done so far

## Testing

Run `npm test` from the repo root before calling any work done. It runs, in order:

- Vitest: frontend unit tests (`frontend/src/**/*.test.ts(x)`)
- pytest: backend unit tests (`backend/tests/`)
- Playwright: end-to-end tests (`e2e/`, the `e2e` project)
- with `npm test -- --perf`: also the performance tests (`e2e/perf/`, large data; alone: `npm run perf`)

It runs every suite even if one fails, prints a summary with PASS/FAIL and the passed/failed counts for each suite, and exits non-zero if any suite fails. Extra arguments go to Playwright (e.g. `npm test -- --grep "pipeline"`). Playwright starts its own backend and frontend on test ports, so no dev server is needed.

Update `docs/STATUS.md` when you finish a piece of work
