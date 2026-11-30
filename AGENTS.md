# Accountable

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Where to find things

- `docs/spec.md`: read this first. What Accountable is and how it works today, for the whole product.
- `docs/changes/<branch name>/`: one folder per change, named after its git branch, with the change's `intent.md` (what it's for) and `plan.md` (how it gets built). Read only the current change's folder, the one for the branch you're on; the others are history (`docs/changes/mvp/` is the first build). A change that alters the product updates `docs/spec.md` in the same branch.
- `docs/TECH_STACK.md`: the stack
- `docs/STANDARDS.md`: the coding standards, for any code you write
- `.claude/skills/brand/SKILL.md` (the `brand` skill): the look, for UI work
- `docs/STATUS.md`: what's done so far

## Testing

Run `npm test` from the repo root before calling any work done. It runs, in order:

- Vitest: frontend unit tests (`frontend/src/**/*.test.ts(x)`)
- pytest: backend unit tests (`backend/tests/`)
- Playwright: end-to-end tests (`e2e/`, the `e2e` project)
- with `npm test -- --perf`: also the performance tests (`e2e/perf/`, large data; alone: `npm run perf`)

It runs every suite even if one fails, prints a summary with PASS/FAIL and the passed/failed counts for each suite, and exits non-zero if any suite fails. Extra arguments go to Playwright (e.g. `npm test -- --grep "pipeline"`). Playwright starts its own backend and frontend on test ports, so no dev server is needed.

## Checks

Run `npm run check` from the repo root before calling any work done; it must pass. It runs every step even if one fails, prints a PASS/FAIL summary and exits non-zero if any step fails:

- Prettier and ESLint for the frontend (TypeScript, React Hooks and accessibility rules)
- ruff format and ruff check for the backend
- a maximum cyclomatic complexity of 15 per function (ESLint `complexity`, ruff `C901`)
- tsc for the frontend and ty for the backend
- gitleaks over the working tree and the git history (only the git-ignored `.env` and installed or generated folders are allowed, see `.gitleaks.toml`); needs gitleaks installed (on the PATH, or by winget)
- `npm test`, failing below 80% unit test coverage

GitHub Actions (`.github/workflows/ci.yml`, job `check`) runs gitleaks and then `npm run check` on every push to any branch, and uploads the Playwright report when it fails.

`npm run check:quick` runs the same without the end-to-end tests. `npm run format` fixes the formatting. Don't weaken a rule or silence a finding (no `eslint-disable`, `noqa`, `type: ignore`); if a rule doesn't suit the project, ask the owner first.

## Hooks

- Git pre-commit (lefthook, `lefthook.yml`, installed by `npm install`): formats the staged files and stages the result, then runs lint, types and gitleaks on the staged changes. No tests, so it stays quick.
- Claude Code (`.claude/settings.json`, scripts in `scripts/hooks/`): when a turn ends, `npm run check:quick` runs and any failure is sent back to fix, once per stop. Any edit to `.env` is blocked, and so is any shell command that names it.

Update `docs/STATUS.md` when you finish a piece of work
