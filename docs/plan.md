# Plan: the Accountable MVP

How to build `docs/spec.md`. IDs such as D5 refer to its requirements. The look comes from the brand skill and option B in `docs/mockups/`; the mockups are a visual guide, and none of their code is reused.

## Files that change

Everything is new except `docs/STATUS.md`. `README.md`, `course/` and `community_contributions/` stay as they are.

### Root

| File | Purpose |
|---|---|
| `package.json`, `package-lock.json` | The npm scripts and the frontend's packages (no npm workspace: see `docs/TECH_STACK.md`). `concurrently` runs both servers and stops both together |
| `pyproject.toml`, `uv.lock` | Python 3.12, FastAPI, SQLAlchemy and pytest. pytest only looks in `backend/tests` |
| `playwright.config.ts` | End-to-end tests in installed Chrome, one worker, with their own ports and database |
| `docs/STATUS.md` | How to install, run, test, reset and clear, and what's done |

`data/accountable.db` is created on first start. Git already ignores `*.db`.

### Backend: `backend/`

| File | Purpose |
|---|---|
| `app/main.py` | The app, its startup, the allowed host names and the error format. Adds the API of each area |
| `app/db.py` | The connection, foreign keys on, and creating and filling a new database |
| `app/manage.py` | `seed` and `clear-data`, which ask first unless given `--yes` |
| `app/crm/tables.py` | The four tables |
| `app/crm/models.py` | The checks on what comes in (Pydantic) |
| `app/crm/stages.py` | Stages, usual probabilities and the one function for the stage rules (D5 to D8) |
| `app/crm/organizations.py`, `contacts.py`, `deals.py`, `activities.py`, `dashboard.py` | The API addresses and queries for each section. `deals.py` includes moving a card |
| `app/crm/sample_data.py` | The sample data, relative to today (R3) |
| `tests/` | One test file for each area under Proof |

The sales code is in `crm/` so that a later area of the Business OS, such as invoicing, gets its own folder beside it. What every area shares stays in `app/`.

### Frontend: `frontend/`

| File | Purpose |
|---|---|
| `vite.config.ts`, `tsconfig.json`, `index.html` | Setup, including passing `/api` to the backend |
| `src/main.tsx`, `src/index.css` | Routes, fonts, and the brand's colors as the Tailwind theme |
| `src/api.ts` | Types, calls to the API, and the TanStack Query hooks |
| `src/format.ts` | Money, dates, and whether something is late or overdue |
| `src/pages/` | `Dashboard`, `Organizations`, `Organization`, `Contacts`, `Contact`, `Deals`, `Deal`, `Pipeline`, `NotFound` |
| `src/components/` | Shared parts: `Layout`, `DataTable`, `FormDialog`, `DeleteDialog`, `Picker`, `Timeline`, `ActivityForm`, `Badge`, `PageState` (loading, empty and error), `Funnel`, and a form for each kind of record |
| `src/board.ts` | Works out the columns and totals after a card moves |
| `src/**/*.test.ts(x)` | Unit tests, beside the code they test |

### End-to-end tests: `e2e/`

One file for each group under Proof.

## Order of work

Each phase ends with its tests passing, its screens checked in a real browser at 1280 and 1440 pixels wide with a clean console, and `docs/STATUS.md` updated.

### Phase 1: Skeleton

1. Set up the root, backend and frontend, with every script in `docs/TECH_STACK.md`.
2. Show the sidebar and empty pages, with the brand's fonts and colors.
3. Get one test of each kind running through `npm test`.

**Done when** `npm run dev` opens the app in the browser with one command, Ctrl+C stops both servers, both listen on `127.0.0.1` only, and C1 works.

### Phase 2: Data and API

1. Create the tables, with the delete rules in the database (C5).
2. Write the stage rules, test first. Every way of changing a deal goes through them.
3. Add the API for organizations, contacts, deals, activities and moving a card.
4. Add the sample data, `seed` and `clear-data`.

**Done when** the API does everything in the spec except the dashboard, and its unit tests pass.

### Phase 3: Tables and forms

1. Build the shared table, form dialog, delete dialog and picker with Organizations.
2. Reuse them for Contacts, with the status filter, and for Deals.
3. Add new organizations from the picker (T3).

**Done when** all three kinds of record can be added, found, sorted, edited and deleted (C2 to C8, O1, O2, T1 to T3, D1 to D4).

### Phase 4: Record pages and timelines

1. Build the three record pages with their linked records.
2. Add the timeline, logging an activity, and marking a follow-up done.

**Done when** O3, T4, D9 and A1 to A4 work.

### Phase 5: Pipeline

1. Show the columns, cards and totals.
2. Add dragging by mouse and keyboard, updating at once and going back if the save fails.
3. Add deals from a column.

**Done when** P1 to P6 work, including after a refresh.

### Phase 6: Dashboard

1. Add `/api/dashboard`.
2. Build the headline figures, charts, funnel and lists to match option B.

**Done when** B1 to B7 work and the page matches the mockup, side by side.

### Phase 7: Finish

1. Check speed with the data sizes in R4, on a production build (`vite build`, then `vite preview`), and that the app works with the internet disconnected (R1).
2. Check the keyboard, contrast, reduced motion, empty pages and error messages.
3. Use the whole app by hand as a salesperson would, against the 11 success criteria in `docs/intent.md`.

**Done when** `npm test` passes and every criterion is ticked or its gap reported. Criteria 9 and 11 need a person to try the app, so they're left for the user.

## Risks

The riskiest step is dragging in Phase 5, followed by the stage rules in Phase 2.

| Risk | What we do |
|---|---|
| **A dropped card jumps, or lands in the wrong place.** The screen changes before the save finishes, and Won and Lost hide older deals | Send the card it was dropped below, not a number. The backend renumbers the whole column, hidden deals included, in one transaction. Ignore older responses while a move is being saved |
| **Stage rules differ between the form, the board and new deals** | One backend function, tested for every case. The forms preview its effects, but the backend decides |
| **Reopening a deal loses its expected date**, especially after Won, then Lost, then reopened | Set `previous_close_date` only when leaving an open stage, and clear it on reopening |
| **Dashboard figures disagree with the pages** | Use the same definitions everywhere: value in cents, expected revenue rounded once, months by close date. Tests compare them |
| **Dates are a day out**, because times are in UTC and "today" is local | Dates stay plain `YYYY-MM-DD` text and never become UTC times. Backend functions take today's date as an input, so tests can fix it |
| **Commands behave differently on Windows**, such as leaving a server running or failing to delete an open database | `seed` and `clear-data` empty the tables in one transaction and leave the file in place. Scripts use no shell-specific syntax. Only Windows can be tried here, so Mac and Linux stay unchecked until someone runs them |
| **Tests change the user's data** | Tests always set `ACCOUNTABLE_DB` to a temporary file and use ports 8001 and 5174. The app uses 8000 and 5173 and says so if one is taken |
| **Libraries have new major versions**, such as React Router 8, TanStack Table 9 and TypeScript 7, so remembered examples may be wrong | Read the current documentation before using each one, and pin versions in the lock files |
| **The board or tables feel slow with 1,000 records** | Tables show 50 rows, and only cards that change are redrawn. Measured in Phase 7, but tried with the large data set as each page is built |

### Decided against

- **Searching and sorting in the backend:** whole lists are small enough at the sizes in R4.
- **Recharts for the funnel:** it needs smooth sides and a minimum width for each name, so it's a small SVG component. The other charts use Recharts.
- **Radix alone for the picker:** Radix has no searchable picker. We add `cmdk`, which is built on Radix, inside a Radix popover. This is the one library beyond the spec's list for the app itself.
- **Database migrations:** there's no earlier version to upgrade from. They'll be needed at the first change to the tables after people have real data.

## Proof

`npm test` runs everything below and fails if any test fails.

### Backend unit tests (pytest)

- **Stage rules:** every bullet in D5, plus D6 to D8. Includes Won to Lost to open, a deal added straight at Won and then reopened, a probability or date sent with the stage, a future date refused on a closed deal, and no "Moved" entry when the stage stays the same.
- **Moving cards:** to the top, middle and bottom, within a column, between columns, into an empty column, and in Won with older deals hidden.
- **Deleting:** each kind of record keeps its linked records, clears the link and removes only its own activities.
- **Lists:** each organization's number of contacts, open deals and their value (O2).
- **Checks on input:** `https://` added to a website without it. Missing name, bad email or website, negative value, probability outside 0 to 100, activity in the future, activity with both or neither of contact and deal. Each returns 422 naming the field; a missing record returns 404.
- **New organization from a form:** saved with the contact or deal, and neither is saved if one fails.
- **Timelines:** order, and a contact's timeline including their deals' entries, which follow the deal when its main contact changes.
- **Dashboard:** every figure against a small, hand-worked data set. Includes months with nothing, the edges of the 12 months, the funnel leaving out lost deals and older wins, follow-up order, and an empty database.
- **Data commands:** a new database is filled, `seed` replaces everything, `clear-data` stays empty after a restart, both stop if not confirmed, and the sample data meets R3.
- **Host names:** a request for another host is refused.

### Frontend unit tests (Vitest)

- **Formatting:** money with and without cents, dates, and late or overdue on the day before, the day itself and the day after.
- **Board:** order and totals after a move, going back when a save fails, and Won and Lost showing only the last 90 days.
- **Table:** search in any column ignoring case, sorting both ways with empty values, 50 rows a page, and the view kept in the address.
- **Forms:** name required, errors beside the field, typed text kept after a failed save, a question before closing with changes, and only changed fields sent. Choosing a main contact fills in an empty organization and leaves a chosen one alone (D1).
- **Picker:** offers to add a name only when it isn't there already.
- **Dashboard lists:** the first 8 follow-ups, then the rest with "Show all" (B4), and the 10 latest activities (B5).
- **Funnel:** widths follow the values, never go below the minimum, and handle $0.

### End-to-end tests (Playwright, in Chrome)

Each run starts the app on a new database of sample data. Tests add their own records, and every test fails on a browser console error, except those the test causes on purpose.

1. **Start:** the app opens on the dashboard with sample data, and every section opens from the sidebar.
2. **Records:** add, find, sort, edit and delete an organization, a contact and a deal. Changes survive a refresh, the delete question gives the right counts, and linked records are kept after a delete.
3. **Contacts:** the status filter and its counts, and adding a contact with a new organization.
4. **Pages:** links between an organization, its contact and its deal work, as do back and refresh.
5. **Activities:** log a call with a follow-up on a deal. It appears in the deal's and the main contact's timelines and on the dashboard. Mark it done, undo it, edit it and delete it.
6. **Pipeline:** drag a card to another column and within its own, by mouse and by keyboard. Totals change at once, and the place, stage and probability hold after a refresh. Add a deal from a column, and see a late one marked on its card, in the table and on its page.
7. **Failed save:** when a move can't be saved, the card goes back and a message says so.
8. **Winning a deal:** move it to Won. Its close date is today, its contact is a customer, its timeline has the entry, and the dashboard's revenue, deals won and open pipeline change by the right amounts. Reopening it brings the date back.
9. **Restart:** changes are still there after the backend stops and starts again.
10. **Empty app:** after `clear-data`, every page says what to do next, and a first deal can be added from the dashboard.

### By hand

The browser checks at the end of each phase, and the full run-through and speed check in Phase 7. Passing tests alone isn't enough to call it done.
