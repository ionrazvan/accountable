# Status

The MVP is built: all seven phases of `docs/changes/mvp/plan.md`. Dark mode is done too (`docs/changes/dark-mode/`).

## Running it

Needs Node.js 24 or later and [uv](https://docs.astral.sh/uv/). The end-to-end tests also need Google Chrome, and the checks need [gitleaks](https://github.com/gitleaks/gitleaks#installing).

| Command | What it does |
|---|---|
| `npm install` | One-time install, including the Python packages |
| `npm run dev` | Starts the app and opens it at http://127.0.0.1:5173. Ctrl+C stops it |
| `npm test` | All tests. They use their own database and ports, and can run while the app does |
| `npm run check` | Formatting, lint, types, a scan for secrets and all the tests. `npm run check:quick` leaves out the end-to-end tests |
| `npm run format` | Fixes the formatting |
| `npm run seed` | Replaces everything with fresh sample data (asks first; `npm run seed -- --yes` doesn't) |
| `npm run clear-data` | Deletes everything and leaves the app empty (asks first) |

The data is in `data/accountable.db`, created with sample data on first start.

Each commit formats the staged files and runs lint, types and gitleaks first, through lefthook. If a clone from before this was added doesn't do so, run `npm install` again.

## Differences from the plan

- **Keyboard dragging** uses its own rule (left/right for column, up/down for place), as dnd-kit's default didn't cross columns reliably.
- **Long pipeline columns** draw 12 cards and add more on scrolling, to keep dragging quick.

## Checked

- Screens at 1280 and 1440 wide, text contrast, no outside requests, Ctrl+C (on Windows).
- With the data sizes in R4: pages load within 1 second, and typing and sorting respond within 100 ms. On a production build, 95% of drag responses took under 28 ms and the slowest 127 ms, within the 150 ms limit. Dev mode is slower (slowest 147 ms) and isn't what R4 measures.

Dark mode, on Windows in Chrome:

- Every section and record page, the dialogs, picker, message and chart tooltips at 1280 and 1440 wide. Hover, focus, errors, a disabled field, a dragged card and an empty app at 1280.
- Light mode compared pixel by pixel with screenshots from before the change: only the toggle differs, apart from a few pixels of rendering noise that also vary between identical runs.
- The production build looks the same as `npm run dev`.
- Panels later changed from black to `#04232E`: the dashboard, pipeline, contacts, a contact page and its edit dialog looked at again at 1440, in dark mode only. The disabled field too, after its fix below.
- Light mode still falls short of 4.5:1 for chart tooltip values and placeholder text, as it did before. Dark mode passes.

## Not checked

- Since dark mode's panels changed color: the Organizations and Deals pages, the 1280 width, hover and a dragged card.
- Mac and Linux.
- With the computer's network actually disconnected.
- Success criteria 9 (a full working week), 10 (under 30 seconds, timed with a person) and 11 (a first-time user).

The dashboard and pipeline were compared with the option B mockup and their sizes and spacing matched to its CSS. The pipeline icon still differs (lucide has no exact match).

## Fixed after review

- A second activity logged from the same page no longer takes the previous save's time.
- A probability or date typed back to its old value is kept when the stage changes in the same save.
- A card can be dropped below the others in its own column.
- Dropping a card on a long column's heading or "Add deal" button puts it at the end.
- Dragging a card through the gap between two columns no longer crashes the board.
- The database connection is set up without SQL strings.
- A form can be saved again after the server refuses a value that has no input of its own, such as a deleted contact.
- A long pipeline column draws all its cards on a window too tall to scroll it.
- `.` or `-` typed as a value is refused instead of saved as $0.
- Two failed moves in a row leave the cards where they were last saved.
- An address such as `/deals/abc` says there is no such record.
- Leaving the pipeline page no longer logs errors now and then (found by the first CI run).
- In dark mode, a won or lost deal's locked probability looks different from the fields that can be changed.
- The light and dark mode button still works when the browser blocks local storage. The choice just isn't remembered.
