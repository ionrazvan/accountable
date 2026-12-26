# Accountable

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Where to find things

- `docs/spec.md`: what the product is and does today. Read this first
- `docs/TECH_STACK.md`: the stack
- `docs/STATUS.md`: what's done so far
- `docs/STANDARDS.md`: how code is written here. Read it before writing code
- `docs/REVIEW.md`: the review policy
- `docs/changes/<branch name>/`: the current change, with its `intent.md` (what and why) and `plan.md` (how). Read only the folder named after the current branch, not other changes' folders

Update `docs/STATUS.md` when you finish a piece of work. A change also updates `docs/spec.md` to match what it builds.

At Deploy, after the review fixes and before the merge, follow `docs/IMPROVE.md`.

Then advise the person to push the change's branch to `origin` first. Once CI passes on it, they merge it into `main` and push `main`.


## Checks and tests

- `npm run check`: formatting, lint, types, secrets and all the tests. It must pass before a piece of work is finished
- `npm run check:quick`: the same without the end-to-end tests, for use while working
- `npm run format`: fixes the formatting
- `npm test`: all the unit and end-to-end tests. Unit test coverage must be at least 80%

## Hooks and CI

- `lefthook.yml`: before each commit, formats the staged files, then runs lint, types and gitleaks. `npm install` sets it up
- `.github/workflows/ci.yml`: GitHub Actions runs `npm run check` on every push, and uploads the Playwright report if it fails
- `.claude/settings.json` and `.claude/hooks/`, for Claude Code only: `npm run check:quick` runs at the end of each turn that changed anything but documents, and a failure is sent back once to fix. Edits to `.env` are blocked, as is any shell command that names it
