# Transactions "Spend river" Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the flat Transactions list with a find-and-check page: sticky search, day-grouped timeline, a continuous "spend river" down its left edge, an answer card, and in-place check / edit / delete.

**Architecture:** All logic that can be pure lives in `client/src/lib/transactions/` with `node --test` tests (search, day grouping, labels, answer, heavy days, river geometry, form schema). Thin React components in `client/src/components/transactions/` render it; the page composes them and owns filter state. The river is one SVG path built from measured day-header positions.

**Tech Stack:** Next.js 16.2 (App Router, React 19 + React Compiler), framer-motion 12, TanStack Query 5, react-hook-form + zod, Tailwind 4 alongside `ft-*` CSS in `globals.css`. Node 24 `node --test` on `.ts` files (imports use the `.ts` extension).

**Spec:** `docs/superpowers/specs/2026-12-17-transactions-redesign-design.md` (visual reference: `.superpowers/brainstorm/2046-1797501789/content/transactions-directions-v2.html`, direction B).

## Global Constraints

- Branch `feat/transactions-redesign`; commits end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. No push, no PR without Team Evatril's OK.
- No new dependencies. Before writing Next.js code, read the relevant guide in `client/node_modules/next/dist/docs/` (this Next differs from training data; `useSearchParams` in particular).
- Money only through `formatMoney` / `currencySymbol` (`lib/format.ts`). Never hard-code `₹`, `INR` or `en-IN`. Dates through `Intl.DateTimeFormat` with the runtime locale (tests pass an explicit locale).
- Tokens and fonts from the dashboard: `--bg-base`, `--bg-surface`, `--ink`, `--hero`, `--accent-ember`, `--warm-hi`, `--mint-hi`, `--text-muted`, `--font-sans` (Geist), `--font-serif` (Instrument Serif).
- Breakpoints: phone < 768, tablet 768–1099, desktop ≥ 1100. Use `useIsPhone()` from `components/dashboard/useIsPhone`.
- AA contrast (4.5:1) on all text; functional text ≥ 11px; no glow halos or coloured blurred shadows; `prefers-reduced-motion` turns off draw-in, morphs and open animations.
- Range is the dashboard's: `useDashboardStore((s) => s.range)` / `setRange`; privacy is `useDashboardStore((s) => s.isMasked)`.
- 1M = last 30 days (`inRange` in `lib/dashboard/period.ts`). Range sentences: "Last 30 days", "Last 3 months", "Last 12 months", "All time".
- Test command (client): `cd client && npm test`. Build: `cd client && npm run build`.

## Review Focus

1. **No spending in view** (new account, or an income-only range): every river width is the minimum, the path has no `NaN`, nothing is marked heavy. → Task 3 (`heavyDays` all-zero) and Task 4 (`riverAnchors` with zero max).
2. **A single day in view:** the river is one short capsule, still a valid path. → Task 4 (`riverPath` with one anchor).
3. **Searches with symbols or formatted money** (`₹1,200`, `1,200.50`, `c++`, `(`): no throw, and money-shaped queries match the amount. → Task 2 (`searchTxns`).
4. **Dates are local calendar days:** a `2026-12-01` payment groups under 1 Dec in every timezone, never 30 Nov. → Task 2 (`groupByDay` uses `localDate`).
5. **Income-only matches** ("salary"): the answer card says earned, not "₹0 spent". → Task 3 (`answer` kind).

---

### Task 0: Dev seed script

**Files:**
- Create: `server/backend/scripts/dev-seed.mjs`

**Interfaces:**
- Produces: a demo account `demo@fintrack.test` (6 months of payments including Uber, IndiGo Travel spike, Salary income, 4 budgets, assets, a car loan, 12 net-worth snapshots) and an empty account `empty@fintrack.test`; prints `DEMO_TOKEN=` and `EMPTY_TOKEN=` lines.

- [ ] **Step 1: Port the dashboard work's seed** (`C:\Users\Evatril Official\AppData\Local\Temp\claude\s\648045962551\scratchpad\seed.mjs`, if still present; otherwise write the same shape) into `dev-seed.mjs`. Password comes from `process.env.DEV_SEED_PASSWORD`; exit 1 with "Set DEV_SEED_PASSWORD" if missing. API base from `process.env.API_URL ?? 'http://localhost:3001/api'`. Liability category is `'Car Loan'`.
- [ ] **Step 2: Run it** against Docker (`docker compose up -d` in `Fintrack_V2`, backend on 3001).
  Run: `DEV_SEED_PASSWORD=<any> node server/backend/scripts/dev-seed.mjs` (re-running on a seeded DB may 409 on signup; it then logs in)
  Expected: `seeded 85 transactions`, `INSERT 0 12`, two token lines.
- [ ] **Step 3: Commit** `chore(server): dev seed script for local Docker testing`.

### Task 1: One fixed tint per category

**Files:**
- Create: `client/src/lib/dashboard/categories.ts`
- Test: `client/src/lib/dashboard/categories.test.ts`
- Modify: `client/src/components/dashboard/Pebbles.tsx` (delete `TINTS`, `OTHER`, `tintsFor`), `client/src/components/dashboard/ActivityList.tsx` (delete `AVATAR`)

**Interfaces:**
- Produces: `export type Tint = [bg: string, fg: string]`; `export function tintFor(category: string): Tint`; `export const CATEGORY_OPTIONS: string[]` = `['Food','Transport','Travel','Shopping','Bills','Health','Entertainment','Salary','Investment','Other']`.

- [ ] **Step 1: Write the failing tests**

```ts
test('named categories keep their dashboard colours', () => {
  assert.deepEqual(tintFor('Food'), ['#DCE5FF', '#1E4FB8']);
  assert.deepEqual(tintFor('Groceries'), ['#DCE5FF', '#1E4FB8']);
  assert.deepEqual(tintFor('Travel'), ['#D3F3EC', '#0B6B5C']);
  assert.deepEqual(tintFor('Shopping'), ['#FFE6D6', '#9E4418']);
  assert.deepEqual(tintFor('Bills'), ['#F3E3F7', '#7B3A8C']);
  assert.deepEqual(tintFor('Entertainment'), ['#FFF0C2', '#7a6420']);
  assert.deepEqual(tintFor('Salary'), ['#E3F7EA', '#0E6B3A']);
  assert.deepEqual(tintFor('Other'), ['#ECE8E1', '#55534F']);
});
test('unnamed categories get a stable tint from their name alone', () => {
  assert.deepEqual(tintFor('Pets'), tintFor('Pets'));
  assert.ok(PALETTE.some((p) => p[0] === tintFor('Pets')[0]));
});
test('every tint pair meets AA (4.5:1)', () => {
  for (const [bg, fg] of [...PALETTE, OTHER_TINT]) assert.ok(contrast(fg, bg) >= 4.5, `${fg} on ${bg}`);
});
```
(`PALETTE`, `OTHER_TINT` exported for the test; `contrast` is a small WCAG helper inside the test file.)

- [ ] **Step 2: Run** `cd client && npm test` — Expected: FAIL, `tintFor` not exported.
- [ ] **Step 3: Implement** `categories.ts`. Ordered regex table: the five pebble rows unchanged, plus `[/salary|income|freelance|refund|interest|dividend/i, '#E3F7EA', '#0E6B3A']` and `[/health|pharma|medic|doctor|clinic/i, '#FFE4EC', '#9C2350']`. `Other` → `OTHER_TINT ['#ECE8E1','#55534F']`. Unmatched → `PALETTE[hashSeed(name) % PALETTE.length]` (`hashSeed` from `./seed.ts`); `PALETTE` = all table tints plus `['#E0F2FE','#075985']`.
- [ ] **Step 4: Run** `npm test` — Expected: PASS (all suites).
- [ ] **Step 5: Switch Pebbles and ActivityList to `tintFor`** (Activity avatars: income keeps the Salary tint). `npm run build` — Expected: success.
- [ ] **Step 6: Commit** `refactor(dashboard): one fixed tint per category, shared`.

### Task 2: Search and days

**Files:**
- Create: `client/src/lib/transactions/days.ts`, `client/src/lib/transactions/search.ts`
- Test: `client/src/lib/transactions/days.test.ts`, `client/src/lib/transactions/search.test.ts`

**Interfaces:**
- Consumes: `Txn`, `localDate` from `lib/dashboard/period.ts`.
- Produces:
  - `export type LedgerTxn = Txn & { id: string; merchant: string; note?: string }`
  - `export interface Day<T extends LedgerTxn = LedgerTxn> { key: string; spend: number; income: number; txns: T[] }` (key `YYYY-MM-DD`)
  - `groupByDay<T extends LedgerTxn>(txns: T[]): Day<T>[]` (newest day first; input order kept within a day)
  - `dayLabel(key: string, now: Date, locale?: string): { name: string; sub: string }`
  - `searchTxns<T extends LedgerTxn>(txns: T[], query: string): T[]`

- [ ] **Step 1: Write the failing tests**

```ts
// days.test.ts (now = new Date(2026, 11, 17), a Thursday; locale 'en-GB')
test('groups by local day, newest first, with spend and income', () => {
  const d = groupByDay([t('a','2026-12-01','expense',100), t('b','2026-12-17','expense',50), t('c','2026-12-17','income',900), t('d','2026-12-01','expense',20)]);
  assert.deepEqual(d.map((x) => [x.key, x.spend, x.income, x.txns.map((y) => y.id)]),
    [['2026-12-17', 50, 900, ['b','c']], ['2026-12-01', 120, 0, ['a','d']]]);
});
test('dayLabel: today, yesterday, this week, older, other year', () => {
  assert.deepEqual(dayLabel('2026-12-17', now, 'en-GB'), { name: 'Today', sub: 'Thu 17 Dec' });
  assert.deepEqual(dayLabel('2026-12-16', now, 'en-GB'), { name: 'Yesterday', sub: 'Wed 16 Dec' });
  assert.deepEqual(dayLabel('2026-12-13', now, 'en-GB'), { name: 'Sunday', sub: '13 Dec' });
  assert.deepEqual(dayLabel('2026-12-01', now, 'en-GB'), { name: 'Tue 1 Dec', sub: '' });
  assert.deepEqual(dayLabel('2025-11-03', now, 'en-GB'), { name: 'Mon 3 Nov 2025', sub: '' });
});
// search.test.ts
test('matches merchant, category and note, ignoring case', ...);   // 'uber' → Uber rows; 'HEALTH' → Health; 'prescr' → note match
test('money-shaped queries match amounts', ...);                   // '879', '₹879', '1,200', '1200.00' match 879 / 1200; '12' matches 1200 (prefix)
test('symbols never throw and empty query returns everything', ...); // 'c++', '(', '   ' 
```

- [ ] **Step 2: Run** `npm test` — Expected: FAIL (modules missing).
- [ ] **Step 3: Implement.** `dayLabel`: Today / Yesterday by local-day difference; 2–6 days ago → long weekday name with `sub` = day + short month; older → short weekday + day + short month (+ year if not `now`'s year), `sub` ''. `searchTxns`: a row matches on plain `includes` over lower-cased merchant, category and note (no RegExp from user input), OR, when the query contains a digit, on amount: strip everything except digits and `.`, then match when `String(amount)` or `amount.toFixed(2)` starts with it.
- [ ] **Step 4: Run** `npm test` — Expected: PASS.
- [ ] **Step 5: Commit** `feat(transactions): day grouping, labels and search`.

### Task 3: Filters, answer and heavy days

**Files:**
- Create: `client/src/lib/transactions/filters.ts`, `client/src/lib/transactions/answer.ts`
- Test: `client/src/lib/transactions/filters.test.ts`, `client/src/lib/transactions/answer.test.ts`

**Interfaces:**
- Consumes: `inRange`, `Range` (period.ts); `searchTxns`, `LedgerTxn` (Task 2).
- Produces:
  - `export type Kind = 'all' | 'expense' | 'income'`
  - `applyFilters<T extends LedgerTxn>(txns: T[], f: { range: Range; kind: Kind; category: string | null; now: Date }): T[]`
  - `categoriesByUse(txns: LedgerTxn[]): string[]` (most payments first, ties by name)
  - `export const RANGE_LABEL: Record<Range, string>` (`Last 30 days` / `Last 3 months` / `Last 12 months` / `All time`)
  - `export interface Answer { kind: 'spent' | 'earned'; total: number; count: number; avg: number; topCategory: string | null; months: { key: string; total: number }[] }`
  - `answer(all: LedgerTxn[], range: Range, query: string, now: Date): Answer`
  - `heavyDays(days: { key: string; spend: number }[]): Set<string>`

- [ ] **Step 1: Write the failing tests**

```ts
test('applyFilters combines range, kind and category', ...);  // 3M + expense + 'Food' keeps only recent Food spends
test('categoriesByUse orders by count', ...);
test('answer totals spend matches in range; months are the last 6 calendar months regardless of range', () => {
  // fixture: Uber 731 on 2026-12-17 and 2026-12-13, Uber 600 on 2026-09-10, Salary 118000 income on 2026-12-01, Food spends
  const a = answer(fixture, '1M', 'uber', now);
  assert.equal(a.kind, 'spent'); assert.equal(a.count, 2); assert.equal(a.total, 1462); assert.equal(a.avg, 731);
  assert.deepEqual(a.months.map((m) => m.key), ['2026-07','2026-08','2026-09','2026-10','2026-11','2026-12']);
  assert.equal(a.months.at(-1).total, 1462); assert.ok(a.months[2].total > 0); // older Uber outside 1M still charted
});
test('income-only matches answer as earned', ...);     // 'salary' → kind 'earned', total = income
test('no query: answer summarises the range', ...);     // topCategory = largest spend category in range
test('heavyDays: top 10% and at least 3× the median', () => {
  assert.deepEqual([...heavyDays([...Array(9)].map((_, i) => ({ key: `d${i}`, spend: 100 })).concat({ key: 'big', spend: 1000 }))], ['big']);
  assert.equal(heavyDays([{ key: 'a', spend: 100 }, { key: 'b', spend: 120 }, { key: 'c', spend: 130 }]).size, 0);
  assert.equal(heavyDays([{ key: 'a', spend: 0 }, { key: 'b', spend: 0 }]).size, 0);
});
```

- [ ] **Step 2: Run** `npm test` — Expected: FAIL.
- [ ] **Step 3: Implement.** `heavyDays` works over days with spend > 0: p90 by nearest rank, median of the same; heavy when `spend >= p90 && spend >= 3 * median`. `answer`: matches = `searchTxns(all, query)`; in-range set via `inRange`; kind 'earned' only when in-range matches have income and no spend; `months` from all matches (any date) bucketed by `YYYY-MM` over the 6 calendar months ending at `now`'s month.
- [ ] **Step 4: Run** `npm test` — Expected: PASS.
- [ ] **Step 5: Commit** `feat(transactions): filters, answer card data and heavy days`.

### Task 4: River geometry

**Files:**
- Create: `client/src/lib/transactions/river.ts`
- Test: `client/src/lib/transactions/river.test.ts`

**Interfaces:**
- Produces:
  - `export interface Anchor { y: number; w: number }`
  - `riverAnchors(days: { y: number; spend: number }[], o: { minW: number; maxW: number }): Anchor[]` — `w = minW + (maxW − minW) · sqrt(spend / maxSpend)`; `maxSpend = 0` → all `minW`.
  - `riverPath(anchors: Anchor[], cx: number, bottom: number): string` — closed path: right edge from `y = 0` (first anchor's width) down through each anchor to `bottom` (last width), left edge back up, `Z`. Cubic curves between anchors with both control points at the vertical midpoint so edges flow. `[]` → `''`.

- [ ] **Step 1: Write the failing tests**

```ts
test('widths use square-root scaling between min and max', () => {
  assert.deepEqual(riverAnchors([{ y: 0, spend: 100 }, { y: 50, spend: 25 }, { y: 90, spend: 0 }], { minW: 6, maxW: 44 }).map((a) => a.w), [44, 25, 6]);
});
test('zero spend everywhere gives minimum widths, never NaN', () => {
  assert.deepEqual(riverAnchors([{ y: 0, spend: 0 }, { y: 40, spend: 0 }], { minW: 6, maxW: 44 }).map((a) => a.w), [6, 6]);
});
test('path is closed, symmetric about cx, and finite', () => {
  const d = riverPath([{ y: 20, w: 10 }, { y: 100, w: 40 }], 36, 140);
  assert.ok(d.startsWith('M 41 0')); assert.ok(d.includes(' 56 100')); assert.ok(d.includes(' 16 100'));
  assert.ok(d.trim().endsWith('Z')); assert.ok(!/NaN|Infinity/.test(d));
});
test('one anchor is a valid capsule; none is empty', () => {
  assert.ok(!/NaN/.test(riverPath([{ y: 10, w: 6 }], 26, 60))); assert.equal(riverPath([], 26, 60), '');
});
```

- [ ] **Step 2: Run** `npm test` — Expected: FAIL. **Step 3: Implement.** **Step 4: Run** — Expected: PASS.
- [ ] **Step 5: Commit** `feat(transactions): river geometry`.

### Task 5: Form schema and update hook

**Files:**
- Create: `client/src/lib/transactions/schema.ts`; Test: `client/src/lib/transactions/schema.test.ts`
- Modify: `client/src/hooks/useTransactions.ts`

**Interfaces:**
- Produces: `export const txnSchema` (zod: `type` enum, `amount` coerced positive number, `category` non-empty, `merchant` non-empty "Merchant is required", `date` `/^\d{4}-\d{2}-\d{2}$/`, `note` optional); `export type TxnForm = z.infer<typeof txnSchema>`; `useUpdateTransaction()` → mutation `({ id, ...patch }: { id: string } & Partial<TxnForm>)` doing `PATCH /transactions/:id`, invalidating `['transactions']`.

- [ ] **Step 1: Failing test:** `'12.50'` → `12.5`; `0` and `''` rejected with "Amount must be positive"; `'2026-12-1'` rejected; missing merchant → "Merchant is required".
- [ ] **Step 2: Run** — FAIL. **Step 3: Implement** the schema and the hook. Toasts become plain text with no emoji: "Payment added", "Payment updated", "Payment deleted", "Couldn't save the payment", "Couldn't delete the payment". **Step 4: Run** — PASS; `npm run build` — success.
- [ ] **Step 5: Commit** `feat(transactions): shared form schema and update hook`.

### Task 6: Header, search bar and chips

**Files:**
- Create: `client/src/components/transactions/{TxnHeader,SearchBar,FilterChips}.tsx`
- Modify: `client/src/app/globals.css` (new `/* ── TRANSACTIONS ── */` section; all classes `ft-tx-*`)

**Interfaces:**
- Consumes: `RANGE_LABEL`, `Kind`, `categoriesByUse` (Task 3); `formatMoney`; dashboard store range / masked.
- Produces:
  - `<TxnHeader range spend income count masked />` — "Every payment, *day by day.*" and "{RANGE_LABEL}: {spend} spent, {income} earned, across {count} payments."
  - `<SearchBar value onChange />` — sticky pill, `/` focuses (ignored while typing in a field), `Esc` clears and blurs; range switch beside it (desktop/tablet), reusing the dashboard's segmented style.
  - `<FilterChips kind onKind category onCategory categories range onRange isPhone />` — All / Spent / Earned | top categories + "+ N"; on phone a leading "Range" chip cycles 1M → 3M → 1Y → All; the row scrolls sideways.

- [ ] **Step 1: Build the three components and CSS** per spec §7.1 and §7.4 and the mockup's sizes (search 50px tall desktop / 44px phone, chips 13px).
- [ ] **Step 2:** `npm run build` — Expected: success. **Step 3: Commit** `feat(transactions): header, search bar and filter chips`.

### Task 7: The river component

**Files:**
- Create: `client/src/components/transactions/River.tsx`

**Interfaces:**
- Consumes: `riverAnchors`, `riverPath` (Task 4).
- Produces: `<River listRef days dimmed isPhone />` where `listRef: RefObject<HTMLElement>`, `days: { key: string; spend: number; heavy: boolean }[]`, `dimmed: Set<string>`. Day headers in the list carry `data-day={key}`.

- [ ] **Step 1: Implement.**
  - Measure each `[data-day]` header's `offsetTop` (centre of the header) inside `listRef` and the list's height; re-measure via one `ResizeObserver` on the list (covers rows opening, filters, resize).
  - `cx` 36 desktop / 26 phone; `minW` 6, `maxW` 44 desktop / 36 phone.
  - Fill: `linearGradient` in user space (top→bottom) lavender `#CFC9FF` → mint `#9FF0D6` → pale blue `#DCE5FF`; for each heavy day, extra stops at its `y ± 48px` ramping to `--accent-ember` / `--warm-hi`. No filters, no shadows.
  - Dimming: an SVG `mask` (white rect) with a `#404040` rect over each dimmed day's span (its header to the next header), giving 25%.
  - Draw-in: one `IntersectionObserver` on the day headers; the clip rect's height follows the furthest header seen (+ one day), animated with framer (500ms, ease `[0.16, 1, 0.3, 1]`), never shrinks. Reduced motion → full height at once.
  - Range or chip changes: the `d` attribute morphs (300ms) unless reduced motion; search dimming never changes `d`.
  - `aria-hidden` on the SVG (the day totals carry the information).
- [ ] **Step 2:** `npm run build` — success. **Step 3: Commit** `feat(transactions): spend river`.

### Task 8: Day groups and rows (check, edit, delete)

**Files:**
- Create: `client/src/components/transactions/{DayGroup,TxnRow,TxnFormFields}.tsx`

**Interfaces:**
- Consumes: `Day`, `dayLabel` (Task 2); `tintFor`, `CATEGORY_OPTIONS` (Task 1); `txnSchema`, `useUpdateTransaction` (Task 5); `useDeleteTransaction`; `currencySymbol`, `formatMoney`.
- Produces:
  - `<DayGroup day now masked query dimmed openId onOpen />` — header `data-day`, serif italic name, small `sub`, right side spend (and green income). While searching: "N match(es) · amount" plus muted "of {day spend} that day"; a dimmed day shows "no matches" and no rows.
  - `<TxnRow txn open onToggle masked />` — `role="button"`, `tabIndex=0`, Enter / Space toggle, Esc closes; open state shows the note (serif italic), full date (`dateStyle: 'full'`), Edit and Delete; Edit swaps in `<TxnFormFields>` (react-hook-form + `txnSchema`) and saves via `useUpdateTransaction`; Delete asks in the row ("Delete this payment? It can't be undone." Delete / Keep).
  - `<TxnFormFields form />` — shared by edit and add; category select = `CATEGORY_OPTIONS` plus the current value if missing; amount label `Amount (${currencySymbol()})`.
- [ ] **Step 1: Implement** (open/close animates height + opacity 200ms; reduced motion instant).
- [ ] **Step 2:** `npm run build` — success. **Step 3: Commit** `feat(transactions): day groups and rows with inline edit and delete`.

### Task 9: Answer card, add sheet, floating add

**Files:**
- Create: `client/src/components/transactions/{AnswerCard,AddSheet}.tsx`

**Interfaces:**
- Consumes: `answer`, `Answer` (Task 3); `TxnFormFields` (Task 8); `useCreateTransaction`.
- Produces:
  - `<AnswerCard data query masked compact />` — dark `--hero` card. No query: range total spent, top category, 6-month bars. With query: "{total}", "{count} payments, about {avg} each" (or "earned"), bars for the matches, month labels under the bars (11px). `compact` (phone, only while searching): one-line strip "total · count · avg", no bars. Masked → `••••`, bars keep their shape.
  - `<AddSheet open onClose />` — `role="dialog"`, `aria-modal`, focus moves to Amount, Esc and backdrop close; side sheet (420px, right) desktop/tablet, bottom sheet phone.
- [ ] **Step 1: Implement.** Phone: a round ink `+` button (`.ft-tx-fab`, 56px, bottom = `calc(var(--bottom-nav-height) + 16px)`, right 16px, `aria-label="Add transaction"`), on this page only. Desktop/tablet: "+ Add transaction" button under the answer card.
- [ ] **Step 2:** `npm run build` — success. **Step 3: Commit** `feat(transactions): answer card and add sheet`.

### Task 10: Page assembly, states and entry points

**Files:**
- Modify: `client/src/app/(app)/transactions/page.tsx` (rewrite), `client/src/components/dashboard/DashboardHeader.tsx` (`+` → `/transactions?add=1`), `client/src/components/shell/TopNav.tsx` (search input inside a `<form>`; submit → `/transactions?q=<encoded>`), `client/src/app/globals.css`

**Interfaces:**
- Consumes: everything above.

- [ ] **Step 1: Rewrite the page.** State: `query` (initial from `?q=`), `kind`, `category`, `openId`, `addOpen` (initial from `?add=1`). Read the Next 16 docs for `useSearchParams` (wrap in `<Suspense>` if the docs require it). Pipeline: `applyFilters` → `groupByDay` → river days (`heavyDays` over the filtered days) → `searchTxns` for matches → dimmed set = days without a match. Layout: timeline `1fr` + side 300px on desktop; side column below the header on tablet; phone single column. Entrance stagger `i * 0.04` as the dashboard.
- [ ] **Step 2: States** (spec §7.5): skeleton of three day groups with a pale static river; error "Couldn't load your payments." + Retry (`refetch`); no transactions: thin river, card "Your first payment starts the river." + Add; no matches: "Nothing matches “{q}” in the {range label, lower-cased}." + "Search all time" (`setRange('ALL')`); masked amounts `••••`.
- [ ] **Step 3: Remove dead code**: the page's old emoji map, `fmt`, inline styles and `CATEGORY_COLORS` if nothing else imports it (grep first; budget, CategoryPieChart, RecentTransactions, useBudgets still do — then keep it).
- [ ] **Step 4:** `npm test` and `npm run build` — Expected: all pass.
- [ ] **Step 5: Commit** `feat(transactions): assemble spend-river page, wire dashboard add and top-nav search`.

### Task 11: Verification against the real backend

**Files:** none new (fixes go in the files they belong to, each with its own commit).

- [ ] **Step 1:** Docker Postgres + backend + `next start -p 3123`, seeded by Task 0.
- [ ] **Step 2: Browser matrix** (headless Chrome, as for the dashboard): 390 / 768 / 1280 / 1920 × light / dark × motion on / reduced, demo and empty accounts. Expected: no `NaN|Infinity|undefined|null` text, no horizontal scroll, no console errors, river path `d` finite.
- [ ] **Step 3: Behaviour:** search "uber" → answer total equals the sum from `docker exec fintrack-pg-local psql -U fintrack -c "select sum(amount) …"` for that range; `/transactions?q=uber` pre-fills; `/transactions?add=1` opens the sheet; add a payment, edit its amount, delete it — each visible after reload; Esc closes row, sheet; `/` focuses search; privacy toggle masks every amount.
- [ ] **Step 4: Contrast:** all text pairs ≥ 4.5 (chips, day headers, answer card, river-adjacent text); resolve any impeccable-hook findings on the new files.
- [ ] **Step 5: Phone performance** at 390px, 4× CPU throttle: record long tasks during load and while scrolling the river; log the result in the ledger (dashboard precedent: hydration tasks are known).
- [ ] **Step 6:** `npx eslint src/components/transactions src/lib/transactions "src/app/(app)/transactions"` — Expected: 0 problems.
- [ ] **Step 7:** Final whole-branch review by a fresh reviewer, one fix pass, then ask Team Evatril before any push or PR.
