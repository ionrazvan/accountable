# Spec: Accountable

What Accountable is and does today: the requirements and design of the whole product, on the stack in `docs/TECH_STACK.md`. Requirement IDs (such as D4) are for plans and tests to refer to. A change updates this file to match what it builds.

## Problem

A small business keeps track of its customers and sales in spreadsheets, inboxes and people's heads. Nobody can see at a glance which companies we deal with, who our contacts are, what's in the sales pipeline, what happened last with a customer or what needs doing next.

## The product

Accountable is a sales CRM for one person, running on their own computer, built to grow into a fuller business management system. It does the everyday CRM essentials well and looks sharp, modern and professional. The user is a salesperson who knows terms such as pipeline and stage but isn't technical: someone may help install it, and after that they run it alone.

It has five sections: Dashboard, Organizations, Contacts, Deals and Pipeline. A lead is a contact with the Lead status, so there's no separate list of leads.

Not included: sign-in, user accounts or several users; a layout for phones; following the computer's own dark mode setting; AI features; email, calendar or phone integrations; currencies other than US dollars; reports beyond the dashboard; tags or custom fields; changing the pipeline stages; importing or exporting data.

## Requirements

### Common to the whole app

- **C1** A sidebar links to Dashboard, Organizations, Contacts, Deals and Pipeline, and marks the current one. The app opens on the Dashboard. Every page and record has its own address, so refresh, back and bookmarks work.
- **C2** Each table (Organizations, Contacts, Deals) has a search box, sorting by clicking any column heading (again to reverse), an add button, and edit and delete on each row. Search ignores case and matches any text column. Tables show 50 rows a page. Search, sort, filter and page are kept in the address, so going back from a record returns to the same view.
- **C3** Adding and editing happen in a dialog, used the same way everywhere. Only the name is required. Problems are shown beside the field, and nothing typed is lost when a save fails. Closing a dialog with unsaved changes asks first.
- **C4** Deleting always asks first, naming the record and what happens to its linked records, with counts. For example: "Delete Northwind Foods? Its 3 contacts and 2 deals will be kept, with no organization."
- **C5** Deleting a record removes it and the activities logged on it, including their follow-ups. Linked records stay and lose the link.
- **C6** Every change is saved at once, and is still there after a refresh and a restart.
- **C7** Pages with nothing to show say so and offer the next step, such as "No contacts yet" with an add button. If a page can't load, or a change can't be saved, a plain message says so and offers to try again.
- **C8** Money is in US dollars, such as `$12,500`, with cents only when there are some. Totals and charts are rounded to whole dollars. Dates look like `14 Mar 2026`. "Today" is the date on the computer.
- **C9** A button at the top of the sidebar, on every page, switches between light and dark mode. The whole app changes at once, including charts, dialogs and messages, and nothing typed is lost. The app starts in light mode, remembers the choice after a refresh and a restart, and opens in the chosen mode without flashing the other one first.

### Organizations

- **O1** Fields: name, website, industry, notes. A website is saved with `https://` added if missing, and only web addresses are accepted.
- **O2** The table shows name, industry, website, number of contacts, number of open deals and their value.
- **O3** The organization's page shows its details, contacts and deals, each linking to its own page. A contact or deal added from here is already linked to the organization.

### Contacts

- **T1** Fields: name, email, phone, job title, organization, status (Lead, Qualified, Customer). A new contact is a Lead unless changed. An email has to look like one, such as `name@example.com`; a phone number can be any text.
- **T2** The table shows name, job title, organization, email, phone and status, with a filter: All, Leads, Qualified, Customers, each with its count.
- **T3** In the contact and deal forms, typing a company name that isn't in the organization picker offers to add it, such as "Add Northwind Foods". It's saved together with the contact or deal, with only its name filled in.
- **T4** The contact's page shows their details, organization, deals and timeline.

### Deals

- **D1** Fields: name, organization, main contact, stage, value, probability of close (0 to 100%), close date. The date is labelled "Expected close" on an open deal and "Closed on" on a won or lost one. A new deal is at New, with that stage's probability, unless changed. A deal with no value counts as $0, and a value can't be negative. Choosing a main contact fills in their organization if it's empty. The two can differ, such as when the contact is a consultant.
- **D2** Each stage's usual probability of close is New 5%, Qualified 15%, Proposal 30%, Negotiation 50%, Won 100% and Lost 0%.
- **D3** The table shows name, organization, main contact, stage, value, probability and close date.
- **D4** A deal is late when it's open and its expected close date is before today. It's marked "Late" in the table, on its page and on its card.
- **D5** Changing the stage, by dragging or in the form, does all of this in one step:
  - the probability becomes the new stage's usual one
  - "Moved from Proposal to Negotiation" is added to the timeline
  - on moving to Won or Lost, the close date becomes today
  - on moving to Won, the main contact becomes a Customer
  - on moving back to an open stage, the expected close date from before comes back (or is empty if there wasn't one, as for a deal added straight at Won or Lost), and the main contact stays a Customer
- **D6** A probability or close date entered in the same save as a stage change is kept. A probability set by hand stays until the next stage change.
- **D7** A deal added straight at Won or Lost follows the same date and customer rules, with no "Moved" entry.
- **D8** A won or lost deal always has a close date, today or earlier, and its probability is fixed at 100% or 0%.
- **D9** The deal's page shows its details, links to its organization and main contact, and its timeline.

### Activities, timelines and follow-ups

- **A1** From a contact's or deal's page, log a note, call or email: type, description, when it happened (now, unless changed, and never in the future) and an optional follow-up date. The description is required.
- **A2** Timelines are newest first. Activities can be edited and deleted. "Moved" entries are the record of what happened and can't be changed.
- **A3** A contact's timeline also shows the activities and "Moved" entries of the deals they are the main contact for now, each labelled with its deal.
- **A4** An activity with a follow-up date is an open follow-up until it's marked done, on the dashboard or in the timeline. This can be undone. It's overdue when its date is before today.

### Pipeline

- **P1** One column per stage: New, Qualified, Proposal, Negotiation, Won, Lost. Won and Lost show deals closed in the last 90 days, with "Last 90 days" in the heading, and their totals cover those deals. The Deals table has every deal.
- **P2** A card shows the deal's name, organization, value, probability and close date, and "Late" when it is. Clicking it opens the deal.
- **P3** A card can be dropped anywhere in any column, including an empty one, and stays there after a refresh. Dragging also works from the keyboard.
- **P4** The board's heading shows the total value and expected revenue of all open deals. Each column shows its number of deals, total value and expected revenue. Expected revenue is value times probability.
- **P5** The card and every total change as soon as the card is dropped. If the save fails, the card goes back and a message says so.
- **P6** Each column has an add button that opens the deal form at that stage. New deals, and deals moved from the form, go to the top of the column.

### Dashboard

- **B1** Four headline figures: revenue won this month (with the number of deals and last month's revenue), open pipeline value (with the number of deals), expected revenue, and follow-ups due today or overdue.
- **B2** A line chart of revenue won per month, and a bar chart of the number of deals won per month, both for the last 12 months including this one. A won deal counts in the month of its close date. Months with none show zero.
- **B3** A funnel of value reaching each stage, from New to Won. Each open deal, and each deal won in the last 12 months including this one, counts towards its current stage and every stage before it. Lost deals are left out. Each stage shows its value and number of deals.
- **B4** Open follow-ups, overdue first and then by date, each with its description, contact or deal, date and a "Done" checkbox. The first 8 show, with "Show all" for the rest.
- **B5** The 10 latest activities and "Moved" entries, each linking to its contact or deal.
- **B6** All figures match the data each time the dashboard is opened, and after a follow-up is marked done.
- **B7** With no deals yet, the funnel's panel shows a short message and an "Add deal" button in place of the funnel.

### Running it

- **R1** After a one-time install, `npm run dev` starts everything and opens the app in the browser, on Mac, Linux and Windows. From then on it needs no internet connection.
- **R2** A new database is filled with sample data. `npm run seed` replaces everything with fresh sample data. `npm run clear-data` deletes everything and leaves the app empty, ready for the salesperson's own data, and it stays empty after a restart. Both ask for confirmation first, because the data can't be brought back.
- **R3** The sample data covers about 25 organizations across several industries, 60 contacts at every status, 60 deals at every stage and 200 activities. Deals were won in each of the last 12 months, some are expected to close in the months ahead and a few are late. Follow-ups are both upcoming and overdue. Dates are set relative to the day it's created. Names are made up, and email and web addresses use `example.com`.
- **R4** With 500 organizations, 1,000 contacts, 1,000 deals and 5,000 activities, every page shows its data within one second, and typing and sorting respond within 100 milliseconds and dragging within 150 milliseconds. Speed is measured on a production build of the frontend, not in development mode.

## Technical design

### Shape

The browser app in `frontend/` calls a JSON API under `/api`, served by FastAPI in `backend/`. Vite passes `/api` calls on to the backend, so the browser only sees one address. Both listen on `127.0.0.1` only, and the backend refuses requests addressed to any other host name.

The data is in `data/accountable.db`, which git ignores. An environment variable, `ACCOUNTABLE_DB`, points the tests at their own file.

### Libraries

| For | Library |
|---|---|
| Pages and addresses | React Router |
| Loading, saving and refreshing data | TanStack Query |
| Tables | TanStack Table |
| Charts | Recharts |
| Drag and drop | dnd-kit (`@dnd-kit/core` and `@dnd-kit/sortable`) |
| Dialogs, menus and pickers | Radix UI |
| Forms | React Hook Form |
| Styling | Tailwind CSS, with the brand's colors and fonts as its theme. Every color is a token defined in one place, with a light and a dark value where they differ, and charts use the same tokens |
| Icons | Lucide |
| Fonts, bundled so they work offline | Fontsource |

### Data

Close and follow-up dates are plain dates; times are stored in UTC. Every table also has `id`, `created_at` and `updated_at`.

| Table | Columns |
|---|---|
| `organizations` | `name`, `website`, `industry`, `notes` |
| `contacts` | `name`, `email`, `phone`, `job_title`, `organization_id`, `status` |
| `deals` | `name`, `organization_id`, `contact_id`, `stage`, `value_cents`, `probability`, `close_date`, `previous_close_date`, `position` |
| `activities` | `contact_id` or `deal_id` (exactly one), `type` (note, call, email or stage change), `description`, `happened_at`, `follow_up_date`, `done` |

- The database enforces the delete rules in C5: links to organizations and contacts are cleared, and activities go with their contact or deal. SQLite has foreign keys off by default, so they're turned on for every connection.
- Money is stored in whole cents, so sums are exact. Expected revenue is added up first and rounded once.
- `position` is a card's place in its column. A drop renumbers the column in the same transaction as the move.
- `previous_close_date` holds the expected date while a deal is won or lost.
- The choice of light or dark mode (C9) is kept in the browser's local storage, so it needs no API, and `npm run seed` and `npm run clear-data` leave it alone.

### API

| Address | Methods |
|---|---|
| `/api/organizations`, `/api/contacts`, `/api/deals` | `GET` the list, `POST` a new one |
| `/api/organizations/{id}`, `/api/contacts/{id}`, `/api/deals/{id}` | `GET` with linked records and timeline, `PATCH`, `DELETE` |
| `/api/deals/{id}/move` | `POST` the new stage and the card it now sits below, or none for the top |
| `/api/activities`, `/api/activities/{id}` | `POST` a new one; `PATCH` (including done), `DELETE` |
| `/api/dashboard` | `GET` everything the dashboard shows |

- Lists come back whole, and the browser does the searching, sorting and filtering. That's simple, and fast enough for the sizes in R4.
- `POST` and `PATCH` for contacts and deals accept a new organization's name in place of an organization, and save both in one transaction (T3).
- `PATCH` sends only the fields that changed. That's how the backend knows which values were entered by hand (D6).
- The stage rules (D5 to D8) live in one backend function, used by the form, the board and new deals.
- The backend checks every rule and returns 422 with a message for each field, or 404 for a missing record.

## Visual design

Follows the brand skill, which takes priority over any general design guidance. Light and dark mode, for screens 1280 pixels wide and up.

The look is option B in `docs/mockups/`: `option-b-dashboard.html` and `option-b-pipeline.html`, each with a screenshot. The headline figures, the funnel and the pipeline's stage headings are solid blocks of brand color. The mockups show light mode; dark mode has the same layout with the colors below. Where a mockup and this spec disagree, the spec wins.

### Layout

- **Frame:** a sidebar on the left, in the panel color, with the Accountable name and the five sections, each with an icon. Beside the name is a small icon button for the mode: a moon in light mode, a sun in dark. The rest is the page background with rounded panels and no outlines.
- **Dashboard:** the page title with a short tagline in Instrument Serif, then the four headline figures in a row. Below them, the revenue line chart with follow-ups on its right. Last, the funnel as the centerpiece, with the deals won bar chart on its left and recent activity on its right. The funnel runs from New at the top to Won at the bottom, narrowing smoothly, and its width at each stage is the value that reached it. Stage names sit inside the funnel, over their color, so a section is never narrower than its name needs, even at $0. The exact value is always beside it. The two lists scroll inside their panels, so they never make a row taller.
- **Tables:** one panel per page. Search and filters are on the left above the table, the add button on the right. The name links to the record. Numbers are right-aligned.
- **Record pages:** the name, status or stage, and edit and delete at the top. Details and linked records are on the left, the timeline on the right with the form to log an activity above it.
- **Pipeline:** the six columns share the full width and scroll separately. Cards are in the panel color, on a column a shade apart from the page. A dragged card lifts, and a gap shows where it will land.

### Type and color

- Instrument Sans for headings and text, JetBrains Mono for money, figures and dates, and Instrument Serif for the dashboard's tagline only.
- The main button on each page is Sea Green with Midnight text.

These colors change with the mode:

| Used for | Light mode | Dark mode |
|---|---|---|
| Page background | `#F0F4F5` | `#04232E` |
| Panels, cards and the sidebar | White | `#04232E`, the same as the page |
| Soft fills on panels, such as table stripes and hovered rows | `#F0F4F5` | `#0B3442` |
| Dialogs, pickers, chart tooltips, and the edit and delete buttons on record pages | White | `#0B3442` |
| Pipeline columns | `#E3EAEC` | `#0B3442` |
| Hovered buttons | `#E3EAEC` | `#124556` |
| Fields that can't be changed | `#F0F4F5` | `#124556` |
| Text | Midnight `#073B4C` | Sea Mist `#CDD8DB` |
| Secondary text | `#4A6872` | `#9DB2B9` |
| Won | Midnight `#073B4C`, white text | Sea Mist `#CDD8DB`, Midnight text |
| Lost | Sea Mist `#CDD8DB`, Midnight text | `#4A6872`, white text |
| Follow-ups due figure, messages and the selected contact filter | As Won | As Won |
| Small raspberry text | `#C4274D` | `#FF8FA8` |
| Small green, amber or coral text | `#057A5C`, `#8A5A00`, `#B0452A` | `#5CE6C0`, `#FFD27A`, `#FBB49E` |
| Focus ring | `#0D6E8F` | Cerulean `#118AB2` |

These are the same in both modes:

| Used for | Color |
|---|---|
| New | Sea Green `#06D6A0` |
| Qualified (deal) | Marigold `#FFC145` |
| Proposal | Coral `#F78C6B` |
| Negotiation | Cerulean `#118AB2` |
| Customer, Lead, Qualified (contact) | Sea Green, Marigold, Coral |
| Late, overdue and delete | Raspberry `#EF476F` |

- Raspberry is kept for things that need attention, so Won and Lost use the brand's ink colors. They change in dark mode because Midnight nearly disappears on dark surfaces.
- Text on Sea Green, Marigold and Coral is Midnight in both modes. Small white text sits on `#0D6E8F` in place of Cerulean and `#C4274D` in place of Raspberry.
- Color never carries the meaning alone: stages, statuses, "Late" and "Overdue" always have their word. Charts show their values as text on the chart or on hover.

### Using it

- Text has a contrast of at least 4.5:1 in both modes. Everything works from the keyboard, with a visible focus ring.
- The first field is ready to type in when a dialog opens, and Enter saves.
- Motion is brief, explains a change (a card landing, a dialog opening), and is off when the computer asks for reduced motion.
- Wording is plain and short, such as "Add deal", "Log activity" and "Mark as done".
