# Plan: dark mode

How to build `intent.md`, as described in `docs/spec.md` (C9 and Visual design). No new dependencies, and no backend changes.

## Approach

- **Tokens by role.** `index.css` holds every color. Today one token often does two jobs: `midnight` is both the text color and the Won block, and `white` is both panels and text. Each job gets its own token, and dark mode only gives those tokens new values, under `:root[data-theme='dark']`. Components never ask which mode is on.
- **The mode** is a `data-theme` attribute on `<html>`, so dialogs and pickers, which are drawn outside the app's root, follow it too. The choice is saved in local storage under `theme`.
- **No flash.** A one-line script in the head of `index.html` sets the attribute before anything is drawn. The stylesheet is linked there too, because with `npm run dev` it now arrives with the JavaScript, after a white page.

### Tokens

| Token | For | Light | Dark |
|---|---|---|---|
| `ink` | Text, checkboxes | `#073B4C` | `#CDD8DB` |
| `muted` | Secondary text | `#4A6872` | `#9DB2B9` |
| `page` | Page, soft fills in dialogs | `#F0F4F5` | `#04232E` |
| `panel` | Panels, cards, sidebar, fields | White | `#04232E` |
| `soft` | Soft fills on panels, row hover | `#F0F4F5` | `#0B3442` |
| `raised` | Dialogs, pickers, chart tooltips, record edit and delete buttons | White | `#0B3442` |
| `column` | Pipeline columns, chart grid lines | `#E3EAEC` | `#0B3442` |
| `hover` | Hovered buttons | `#E3EAEC` | `#124556` |
| `column-hover` | The hovered "Add deal" button in a column | `#CDD8DB` | `#04232E` |
| `disabled` | Fields that can't be changed | `#F0F4F5` | `#124556` |
| `underline` | Link underlines | `#CDD8DB` | `#4A6872` |
| `won`, `on-won` | Won, Follow-ups due, messages, selected filter | `#073B4C`, white | `#CDD8DB`, `#073B4C` |
| `lost`, `on-lost` | Lost | `#CDD8DB`, `#073B4C` | `#4A6872`, white |
| `raspberry-text` | Small raspberry text | `#C4274D` | `#FF8FA8` |
| `focus` | Focus ring | `#0D6E8F` | `#118AB2` |
| `placeholder` | "Search" and "Type to search" | As today | `#9DB2B9` |
| `tooltip-revenue` | The revenue chart's tooltip value | `#118AB2` | `#CDD8DB` |
| `scrim` | Behind dialogs | Midnight at 40% | Black at 60% |

The brand colors, `midnight`, `cerulean-ink` and `raspberry-ink` (now only a background for white text) stay the same in both modes. The hex and `rgb()` values now in components, and the two button hover colors in `index.css`, become tokens too. Unused tokens are removed. The green, amber and coral text colors in the spec have no use in the app today, so they get no dark tokens until something needs them.

## Files that change

All in `frontend/` unless shown.

| File | Change |
|---|---|
| `index.html` | The script that sets the mode, and the stylesheet link |
| `src/main.tsx` | No longer imports `index.css` |
| `src/index.css` | The tokens, their dark values and `color-scheme`, so date pickers, menus and scrollbars go dark. The shared classes use the new tokens |
| `src/components/ThemeToggle.tsx` | **New.** The button: switches the attribute and saves the choice |
| `src/components/Layout.tsx` | The toggle beside the name. Sidebar and current section colors |
| `src/stages.ts`, `src/components/Badge.tsx` | Stage and status colors, each with its own text color |
| `src/pages/Dashboard.tsx` | Headline figures, both charts and their tooltips. The "overdue" badge sets its own white text |
| `src/components/Funnel.tsx` | Section, text and gap colors |
| `src/components/DashboardLists.tsx`, `Timeline.tsx` | "Show all" background, and the "Stage change" icon |
| `src/pages/Pipeline.tsx` | Cards, the heading panels, and the column's add button |
| `src/pages/Contacts.tsx` | The selected filter |
| `src/components/DataTable.tsx` | Sortable headings on hover |
| `src/components/FormDialog.tsx`, `DeleteDialog.tsx`, `Picker.tsx`, `Toast.tsx` | Raised surfaces, scrims, shadows and messages |
| `src/components/ActivityForm.tsx`, `Record.tsx` | Error text, and the edit and delete buttons |
| `src/components/ThemeToggle.test.tsx`, `src/theme-colors.test.ts` | **New.** Unit tests |
| `e2e/11-dark-mode.spec.ts` | **New.** End-to-end tests |
| `docs/spec.md` | Adds the dark hover color to the color table, and anything else that changes while building |
| `docs/STATUS.md` | Dark mode is done, and what was checked |
| `docs/changes/dark-mode/*.png` | Four screenshots |

## Order of work

Each phase ends with `npm run check:quick` passing.

### Phase 1: Record light mode as it is

1. Before any change, start the app on a temporary database with sample data, never `data/accountable.db`.
2. Take screenshots at 1280 and 1440 wide of every section, a record page of each kind, an add dialog with an open picker, a delete dialog, a message and both chart tooltips. Keep them, and the database, outside the repo.

### Phase 2: Tokens, with light mode only

1. Split the tokens by role in `index.css`, with light values only.
2. Move every component to them, and replace the hardcoded colors.
3. Set Midnight text on every Sea Green, Marigold and Coral block, which now inherit it from the page.
4. Take the phase 1 screenshots again and compare them pixel by pixel. They must be identical.

### Phase 3: Dark mode and the toggle

1. Add the dark values and `color-scheme`.
2. Add the script and stylesheet link to `index.html`.
3. Build the toggle: a moon in light mode, a sun in dark, labelled "Switch to dark mode" or "Switch to light mode".
4. Write the unit and end-to-end tests.

### Phase 4: Check every screen in dark mode

1. Go through the phase 1 list in dark mode in a real browser at 1280 and 1440 wide, with hover, focus, errors, disabled fields, a dragged card and an empty app.
2. Correct token values where something is hard to read or see, and update the spec's table to match.
3. Compare light mode with phase 1 again. Only the toggle may differ.

### Phase 5: Finish

1. Save `dashboard-light.png`, `dashboard-dark.png`, `pipeline-light.png` and `pipeline-dark.png` in `docs/changes/dark-mode/`.
2. Update `docs/STATUS.md`, and read `docs/spec.md` against the result.
3. Run `npm run check`.

## Risks

| Risk | What we do about it |
|---|---|
| Light mode changes by accident, as nearly every component is touched | Phase 2 changes no color, and is proved by pixel comparison before dark mode starts |
| Text on a bright block turns pale in dark mode, because it inherits the page's text color | Every colored block sets its own text color. Checked by the end-to-end test and in phase 4 |
| A white flash on opening, mostly with `npm run dev`, which is how the app is really run | The stylesheet is linked in `index.html`. An end-to-end test holds back the app's code and checks that the page is already dark |
| Linking the stylesheet changes the order of styles, or breaks the production build | Phase 3 checks the app with `npm run dev` and as a production build |
| Recharts has its own colors: a white tooltip, and values in the line's color | The tooltip's background and text are set from tokens. SVG colors use `var(--color-...)`, which redraws without a refresh |
| Dark panels and shadows leave dialogs, cards and hovers hard to tell apart | `raised` and `hover` are lighter than what's behind them. Checked by eye in phase 4 |
| New code brings back hardcoded colors | A unit test fails on a hex or `rgb()` color outside `index.css` |

**Left as it is:** light mode already breaks the 4.5:1 rule in two places: the values in chart tooltips (revenue 4.0:1, deals won 2.4:1) and placeholder text (about 2.9:1). The intent says light mode stays exactly as it is, so this change leaves both alone and only gets them right in dark mode.

## Proof

### Unit tests

`ThemeToggle.test.tsx`

- Starts in light mode when nothing is saved, and offers "Switch to dark mode".
- Clicking switches the page to dark, saves the choice and changes the label. Clicking again goes back.
- Starts with the right label when the page opened in dark mode.

`theme-colors.test.ts`, which reads `index.css` and the source files

- In dark mode, each text color has a contrast of at least 4.5:1 on every surface it's used on, including Won, Lost and the hover color.
- In light mode, the same pairs pass, apart from the two listed under Risks.
- In both modes, each fill, such as a hovered row or a locked field, stands out from what's behind it.
- No component has a hardcoded hex or `rgb()` color.

The existing unit tests pass unchanged, and coverage stays at 80% or more.

### End-to-end tests

`11-dark-mode.spec.ts`

- **The toggle works and is remembered** (success criterion 2): the app opens in light mode; the toggle turns the page dark; it's still dark after a reload and in every section; switching back to light is remembered too.
- **It works from the keyboard,** with focus staying on the button.
- **No flash:** with dark mode saved and the app's code held back, the page background is already dark.
- **Everything follows:** in dark mode, a panel, an open dialog, a picker, a failed-save message, a chart tooltip and the Won heading have their dark colors, and text on the Sea Green figure is still Midnight.
- **Nothing typed is lost:** a half-written activity on a deal's page is still there after switching.

The existing end-to-end tests pass unchanged.

### By hand

- The light mode screenshots from before and after are identical, apart from the toggle.
- The phase 4 list, looked at in dark mode.
- `npm run seed` and `npm run clear-data` leave the choice alone. This holds by design, as they only touch the database.
- The four screenshots are in `docs/changes/dark-mode/` (success criterion 3).
- `npm run check` passes (success criterion 1).
