# Status

The MVP is built: all seven phases of `docs/plan.md`.

## Running it

Needs Node.js 24 or later and [uv](https://docs.astral.sh/uv/). The end-to-end tests also need Google Chrome.

| Command | What it does |
|---|---|
| `npm install` | One-time install, including the Python packages |
| `npm run dev` | Starts the app and opens it at http://127.0.0.1:5173. Ctrl+C stops it |
| `npm test` | All tests. They use their own database and ports, and can run while the app does |
| `npm run seed` | Replaces everything with fresh sample data (asks first; `npm run seed -- --yes` doesn't) |
| `npm run clear-data` | Deletes everything and leaves the app empty (asks first) |

The data is in `data/accountable.db`, created with sample data on first start.

## Differences from the plan

- **No npm workspace.** The development drive is exFAT, which can't hold the link a workspace needs, so the root `package.json` lists the frontend's packages too.
- **Keyboard dragging** uses its own rule (left/right for column, up/down for place), as dnd-kit's default didn't cross columns reliably.
- **Long pipeline columns** draw 12 cards and add more on scrolling, to keep dragging quick.

## Checked

- Screens at 1280 and 1440 wide, text contrast, no outside requests, Ctrl+C (on Windows).
- With the data sizes in R4: pages load within 1 second, and typing and sorting respond within 0.1 second. Dragging takes about 0.08 to 0.13 seconds per response in dev mode, so it's at the limit.

## Not checked

- Mac and Linux.
- With the computer's network actually disconnected.
- Success criteria 9 (a full working week), 10 (under 30 seconds, timed with a person) and 11 (a first-time user).

The dashboard and pipeline were compared with the option B mockup and their sizes and spacing matched to its CSS. The pipeline icon still differs (lucide has no exact match).
