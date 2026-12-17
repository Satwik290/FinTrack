# FinTrack Transactions page redesign: design

Status: for Team Evatril's approval · 2026-12-17
Branch: `feat/transactions-redesign` (cut from `feat/dashboard-redesign`, which carries the new shell, tokens and fonts)
Visual reference: `.superpowers/brainstorm/2046-1797501789/content/transactions-directions-v2.html`, direction **B, Spend river**

## 1. Intent and why

The dashboard now looks like a crafted product. Every other page still looks like a generic generated admin screen, and Transactions is the page people reach most often, straight from the dashboard's "View all →" and "+" buttons. Team Evatril chose to redesign the remaining pages one at a time, each at the dashboard's level, starting here.

The page's job, in Team Evatril's words: **find and check**. "Did that payment go through? What did I spend at Uber?" The design leads with fast search and a timeline grouped by day. It is not a reporting page; the dashboard already covers the big picture.

## 2. Goals

- Find any transaction in seconds by merchant, category, note or amount.
- Answer "how much at X?" directly while searching, without arithmetic.
- Read history as a diary: days, not rows of a spreadsheet.
- A signature moment that belongs to this page: the **spend river**.
- Check a payment in place, and fix it (edit) or remove it (delete) there.
- Phone is first-class, as on the dashboard.

## 3. Non-goals

- Paging, infinite loading or server-side search. The page loads all transactions, as today.
- Bulk select, CSV import or export, receipts, attachments, recurring rules.
- Charts or period review beyond the search answer card (that is the dashboard's and Insights' job).
- Changing the transactions API, except what the client already has (GET list, POST, PATCH `:id`, DELETE `:id`).

## 4. Anti-goals (a failure even if it works)

- Looks like a table with a skin: zebra rows, column headers, emoji icons.
- The river is decoration that says nothing: its width must be that day's spend, honestly scaled.
- Hard-coded ₹ or `en-IN`; India-only values (org rule: global product).
- Glow halos, gradient text or other default "AI dashboard" tells (the impeccable hook flags them).
- Motion that delays finding something: search results never wait for an animation.

## 5. Constraints

- Next.js 16 (read `client/node_modules/next/dist/docs/` before code), React 19 + React Compiler, framer-motion 12, TanStack Query, Tailwind 4 alongside the `ft-*` CSS in `globals.css`. No new dependencies.
- Reuse the dashboard's tokens (`--bg-base #F2EFEA`, `--ink`, `--accent-ember`, `--mint-hi`, `--warm-hi`, `--hero`), fonts (Geist `--font-sans`, Instrument Serif `--font-serif`), `Card`, `useIsPhone`, `formatMoney` / `currencySymbol` from `lib/format.ts`, `Range` / `inRange` / `localDate` from `lib/dashboard/period.ts`, and the dashboard store's privacy (`masked`) flag.
- Category tints: one fixed tint per category, shared by both pages, in `lib/dashboard/categories.ts`. Named categories match the pebbles' table (Food blue, Transport/Travel teal, Shopping orange, Bills purple, Entertainment yellow); any other name gets a tint picked by a stable hash of the name, so a category never changes colour between ranges or pages. The dashboard's pebbles switch to this (their order-based `tintsFor` goes).
- Breakpoints as the dashboard: phone < 768, tablet 768–1099, desktop ≥ 1100.
- AA contrast for all text; 11px minimum for functional text; `prefers-reduced-motion` respected everywhere.
- Light first, dark kept.
- Transactions store a date only (`YYYY-MM-DD`), no time of day. The mockup showed times; the build shows category and note instead.

## 6. Approaches considered

For the river (Team Evatril picked 1):

1. **One continuous ribbon (chosen).** A single SVG path drawn through measured day positions, narrow on quiet days, swelling on heavy ones, smooth curves between. Draws downward as you scroll. A pure, tested function builds the path; the page re-measures on resize and when a row opens. Matches the chosen mockup.
2. **A capsule per day.** One rounded bar per day joined by a thin line. Simpler, no measuring, but reads as beads on a string, closer to the generic look.

Direction A (Diary spine, a thin line with dots) was shown and not chosen.

## 7. Design

### 7.1 Page, top to bottom (desktop)

Two columns: timeline (1fr) and a 300px side column. Max width as the dashboard.

1. **Heading.** "Every payment, *day by day.*" (Geist 34px, serif italic accent). Under it one sentence for the selected range: "Last 30 days: ₹48,210 spent, ₹1,18,000 earned, across 31 payments." The range words match what `inRange` actually keeps: "Last 30 days" (1M), "Last 3 months" (3M), "Last 12 months" (1Y), "All time" (All). Fixes today's wrong "N transactions this month".
2. **Search bar** (sticky under the top nav while scrolling): large pill, placeholder "Search merchant, note or amount", `/` focuses it, `Esc` clears it. To its right the 1M / 3M / 1Y / All switch. It **shares the dashboard's range** (`useDashboardStore().range`, saved in localStorage), so changing it on either page changes both.
3. **Chips:** All / Spent / Earned, a divider, then categories present in the data, most-used first, with "+ N" to show the rest. Single-select per group. **Chips filter**: rows that don't fit are removed and the river is rebuilt from the days that remain (widths from the remaining payments). Typed search is different (§7.2): it highlights within the chip-filtered view.
4. **Timeline card** with the river down its left edge (§7.2). Day groups:
   - Header: serif italic day name ("Today", "Yesterday", weekday within the last 7 days, otherwise "Mon 15 Dec" in the user's locale), small date beside it, and on the right that day's spend and, if any, income in green.
   - Rows: tinted initial avatar (category tint), merchant (bold), category chip plus note if present, amount right-aligned in tabular figures (spend `−`, income `+` green).
5. **Side column:** the **answer card** (dark `--hero`, as in the mockup) and, below it, the "+ Add transaction" button.
   - Not searching: the card summarises the range: total spent, the top category, and a 6-month mini bar chart of spend.
   - Searching: the card answers the query: total for matches in the selected range, count and average ("14 trips, about ₹660 each"), and the mini chart for the matches.
   - The mini chart **always covers the last 6 calendar months**, whatever the range, and is labelled with its month names, so it is never mistaken for the range total above it. `answer()` therefore takes all transactions plus the range.

### 7.2 The spend river (signature)

- A ribbon centred on a gutter 36px from the timeline's left edge. At each day's header its width is `minW + (maxW − minW) · sqrt(spend / maxSpendInView)`, with `minW 6px`, `maxW 44px` desktop / `36px` phone. Square-root scaling so one big day doesn't flatten the rest. Income-only days keep `minW`.
- Shape: one SVG path; between day anchors, cubic curves so the edges flow. Built by a pure function `riverPath(anchors: {y, w}[], cx): string`, tested.
- Fill: a soft vertical gradient (lavender → mint → pale blue). **Heavy days**, at or above the 90th percentile of daily spend in view, and only when that day is at least 3× the median, turn ember (`--accent-ember` to `--warm-hi`). No glow, no shadow.
- Positions come from measuring the day headers (one `ResizeObserver` on the list; re-measure when a row opens or closes, filters change, or the window resizes).
- **Draw-in:** each stretch of the river draws downward **once**, the first time it scrolls into view (IntersectionObserver per day group), and stays drawn. It is not tied to scroll position and does not undraw. Reduced motion: drawn at once.
- **While searching:** the river keeps the **whole day's spend** as its width (it is not rebuilt for the query); days with no match fade to 25% opacity and their headers say "no matches", so matches stand out down the whole history. Days with matches show "N match(es) · amount" and, small and muted, "of ₹X that day".
- Dark theme: the same ribbon on the dark surface with the gradient at lower lightness; ember stays.

### 7.3 Checking and fixing a payment

- Tap or click a row (or Enter on it) to open it in place: a soft surface showing the note in serif italic, the full date, and Edit / Delete. One row open at a time; Esc closes.
- **Edit** turns the open row into an inline form (amount, type, category, merchant, date, note) using the same validation as Add. Save sends PATCH `/transactions/:id`. Cancel restores the row.
- **Delete** asks inside the row ("Delete this payment? Undo is not possible.", Delete / Keep), then DELETE `/transactions/:id`.
- **Add** opens a side sheet on desktop and a bottom sheet on phone with the same form. `/transactions?add=1` opens it directly, so the dashboard's "+" lands in the form instead of the list.
- The amount field label uses the user's currency symbol (`currencySymbol()`), not "(₹)".

### 7.4 Phone

- Heading shortens to "Every payment, *day by day.*" with the range sentence below in one line.
- Search pill full width, sticky; the range switch moves into a "Range" chip at the start of the chip row; chips scroll sideways.
- River gutter 26px from the left, max width 36px; day headers show the day name and the total (the small date hides).
- The answer card appears only while searching, as a compact dark strip pinned under the search bar (total · count · average); no mini chart.
- "+ Add" is a round ink button floating above the phone tab bar, bottom-right, on this page only (Team Evatril's choice); it opens the bottom sheet. The shared tab bar does not change.

### 7.5 States

- **Loading:** a skeleton of three day groups with a pale static river.
- **Error:** "Couldn't load your payments." with Retry.
- **No transactions at all:** the river is a single thin line; the card says "Your first payment starts the river." with Add.
- **No matches:** "Nothing matches “uber” in the last 3 months." with "Search all time" (switches range to All).
- **Masked (privacy on):** amounts show "••••"; the river keeps its shape (shape only, no figures).

### 7.6 Motion

- Page entrance: heading, bar, card stagger in, as the dashboard (`i·0.04s`).
- River draw-in as §7.2. Opening a row: height and opacity, 200ms, ease-out. Search: non-matching days fade (120ms); widths do not change. Chip or range change: rows leave and enter with a quick fade (120ms) and the river's widths morph to the new view (300ms). Never delay results behind motion.
- `prefers-reduced-motion`: no draw-in, no morph, instant open.

## 8. Data

- Source: `useTransactions()` (all transactions), plus the existing create and delete mutations; add a `useUpdateTransaction()` for PATCH.
- Pure functions (tested, in `client/src/lib/transactions/`):
  - `searchTxns(txns, query)`: case-insensitive match on merchant, category, note; a numeric query also matches amounts (exact or by prefix of the formatted figure).
  - `groupByDay(txns)`: local-date buckets, newest first, with spend and income per day.
  - `dayLabel(date, now, locale)`: Today / Yesterday / weekday within 7 days / short date.
  - `answer(txns, now)`: total, count, average, top category, 6-month series.
  - `riverAnchors(days, maxW, minW)` and `riverPath(anchors, cx)`.
  - `heavyDays(days)`: the p90 and 3× median rule.
- Range filtering reuses `inRange` from `lib/dashboard/period.ts`.

## 9. Calls made for Team Evatril to check

1. **Range starts at 3M** for a new user (the dashboard's default); after that it is whatever was last picked on either page.
2. **Times are not shown**, because transactions have no time of day. Rows show category and note instead.
3. **Square-root scaling** for river width, so a single flight doesn't flatten every other day.
4. **"Heavy day" rule:** top 10% of days in view and at least 3× the median day.
5. **Edit happens inline in the row**, not in a modal; Add uses a sheet.
6. **The top nav's search box** (currently does nothing) sends its text to `/transactions?q=…`.
7. **The range is shared with the dashboard** rather than kept separately per page.
8. **1M means the last 30 days** (as on the dashboard), and the heading says so, rather than "December so far".
9. **Chips filter; typed search highlights.** Chips remove rows and reshape the river; search fades non-matching days and leaves the river's shape alone.
10. **The river draws in once per stretch** as it scrolls into view, rather than being tied to scroll position.
11. **The mini chart is always the last 6 months.**
12. **Fixed tint per category**, which also changes how the dashboard's pebbles pick colours (same colours for named categories; others stop shifting).
13. **The answer card shows a range summary when not searching**, so the side column is never empty.

## 10. Left to the builder

- Exact curve tension of the river path, gradient stops, and spacing values, within the mockup's look.
- Component split and file names inside `components/transactions/`.
- How the sticky search bar and the top nav share the top edge.
- Keyboard details beyond those listed (arrow keys between rows are welcome, not required).
- In the edit form, a category outside the fixed list stays selectable as its current value.
- Row order within a day: as the API returns it (newest created first).
- Pointing the dashboard's "+" at `/transactions?add=1`, and wiring the top-nav search.

## 11. Done means

- Client `npm test` green, including tests for every function in §8; `npm run build` passes.
- A dev seed script is committed at `server/backend/scripts/dev-seed.mjs` (from the dashboard work's seed: demo account with 6 months of payments including Uber, plus an empty account; it reads the password from an env var, never hard-coded). Run against the Docker Postgres from `docker-compose.yml`.
- Browser checks at 390 / 768 / 1280 / 1920, light and dark, motion on and off, against the Docker backend with the seeded demo and empty accounts: no NaN / undefined / null text, no horizontal scroll, no console errors.
- Search finds by merchant, category, note and amount; the answer card is right for "uber" on the seed data; Edit and Delete round-trip through the API; `/transactions?add=1` opens the form.
- AA contrast on all text, including on the river and chips.
- A fresh reviewer reads the whole branch before any PR.
