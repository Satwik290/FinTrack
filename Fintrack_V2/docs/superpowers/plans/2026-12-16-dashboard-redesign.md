# FinTrack Dashboard + Shell Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship the approved "V1 Remix" dashboard: a warm Apple-grade page with a living dark hero and seven data-driven signature elements, a new top-pill/phone-tab-bar app shell, and one unified token system in light and dark.

**Architecture:**
- All computation (formatting, seeded sky, ridges, events, calendar, totals, pebble packing) lives in pure TypeScript modules under `client/src/lib/dashboard/`, unit-tested with Node's built-in test runner.
- React components under `client/src/components/dashboard/` only render those results with framer-motion, CSS and SVG.
- One new read-only NestJS route, `GET /wealth/history`, feeds the ridges.

**Tech Stack:** Next.js 16.2.1 (App Router), React 19 + React Compiler, Tailwind 4, framer-motion 12, TanStack Query 5, Zustand 5, NestJS 11 + Prisma + Jest, Node 24 (`node --test` runs `.ts` natively).

**Spec:** `docs/superpowers/specs/2026-12-16-dashboard-redesign-design.md`. Visual reference: `docs/superpowers/specs/2026-12-16-dashboard-redesign-mockup.html`. Executors read both; the spec's tables (colours, §7.4 element rules) are the source of truth for values.

## Global Constraints

- Before writing any Next.js code, read the relevant guide in `client/node_modules/next/dist/docs/` (fonts, layouts, client components). Next 16 differs from training data (`client/AGENTS.md`).
- No new runtime dependencies. No GSAP, Three.js or smooth-scroll. Motion = framer-motion + CSS + SVG.
- Fonts: Geist + Instrument Serif (italic) via `next/font/google`, self-hosted. Delete every `@import url('https://fonts.googleapis.com…')`.
- Breakpoints, everywhere: phone `< 768px`, tablet `768–1099px`, desktop `≥ 1100px`.
- Money display only through `formatMoney` (Task 2). Never hard-code `₹` in new components; the INR/en-IN default lives in one place.
- No fabricated data: never render `MOCK_INSIGHTS`, `INITIAL_GOALS` or invented events or prices. Every element has the empty state from spec §7.4.
- Privacy mode (`useDashboardStore().isMasked`) masks every amount: hero, odometer, glass tiles, ticker, pebble amounts, activity list.
- Motion plays once. The only continuous motion is the sky drift (desktop only, paused when the tab is hidden or the hero is off-screen) and the ticker (paused on hover/focus). `useReducedMotion()` true means final states with no animation.
- Text minimum 12px, body 13–14px; tap targets ≥ 44px on phone; no hover-only information (tap equivalents).
- Colours: exact hex values from spec §7.1 tables. The hero background is `#0B0A12` in both themes.
- Theme source of truth: `client/src/components/Providers.tsx` (`data-theme` + `.dark`). No other file sets the theme.
- Branch `feat/dashboard-redesign`. Commits end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. No push or PR without Team Evatril's OK. The org rule says PR into `staging`, but no `staging` branch exists on the remote, so ask at PR time.

## Review Focus

1. **Brand-new user with no data** (no transactions, budgets, snapshots, holdings or insights). Every card shows its empty state; no `NaN`, `Infinity` or `₹0.0%` text. Pinned by tests in Tasks 2, 3 and 4 (`savingsRate` with zero income, `buildRidges` with fewer than 2 points, `weekendPattern` returns null, `spendShares` of `[]`).
2. **Negative net worth** (liabilities > assets). The hero shows `-₹…`, the sky still renders, and ridges normalise negatives. Pinned in Task 2 (`formatMoney(-150000)`) and Task 3 (`buildRidges` with negative values).
3. **Snapshot vs live mismatch.** `NetWorthSnapshot` excludes MF and stocks and is written monthly, so it can differ from the live summary. The front ridge must end at the live `netWorth`, and ridges show shape only (no axis numbers). Pinned in Task 3 (`buildRidges` appends `live`).
4. **Month and timezone edges.** Local-time bucketing, a month starting on Sunday, today being the last day, and transactions dated `YYYY-MM-DD` vs full ISO. Pinned in Task 4 (`monthCalendar` for Feb 2026 and `2026-03-31`).
5. **Very large and very small numbers** (₹12,34,56,789 and ₹0). The odometer and hero must not overflow on a 390px phone, and compact format is used on phone. Pinned in Task 2 (`formatMoney(123456789, {compact:true})` → `₹12.3Cr`), plus the Task 5 browser check at 390px.

---

## File Map

**Server**
- Modify `server/backend/src/modules/wealth/wealth.service.ts`: add `getHistory`.
- Modify `server/backend/src/modules/wealth/wealth.controller.ts`: add `GET history`.
- Create `server/backend/src/modules/wealth/wealth-history.spec.ts`.

**Client logic** (each with a sibling `*.test.ts`)
- `client/src/lib/format.ts`
- `client/src/lib/dashboard/seed.ts`
- `client/src/lib/dashboard/sky.ts`
- `client/src/lib/dashboard/ridges.ts`
- `client/src/lib/dashboard/events.ts`
- `client/src/lib/dashboard/period.ts`
- `client/src/lib/dashboard/calendar.ts`
- `client/src/lib/dashboard/pebbles.ts`

**Client hooks and store**
- Create `client/src/hooks/useWealthHistory.ts`.
- Modify `client/src/hooks/useDashboard.ts`: add `range` to the store.

**Client UI**
- Theme and fonts:
  - Modify `client/src/app/globals.css`.
  - Modify `client/src/app/layout.tsx`.
  - Modify `client/src/components/Providers.tsx`.
- Shell:
  - Create `client/src/components/shell/TopNav.tsx`, `PhoneTabBar.tsx` and `MoreSheet.tsx`.
  - Rewrite `client/src/app/(app)/layout.tsx`.
- Dashboard (create in `client/src/components/dashboard/`):
  - `Card.tsx`
  - `Hero.tsx`, `Sky.tsx`, `Odometer.tsx`, `Ridges.tsx`
  - `HoldingsTicker.tsx`, `RingsCard.tsx`, `MonthCalendar.tsx`, `NoteDeck.tsx`
  - `Pebbles.tsx`, `ActivityList.tsx`, `BalanceCard.tsx`
  - `DashboardHeader.tsx`, `DashboardSkeleton.tsx`
  - Restyle the existing `components/PortfolioHeatmap.tsx`.
- Rewrite `client/src/app/(app)/dashboard/page.tsx`.
- Delete after grep confirms they are unused:
  - `components/layout/Sidebar.tsx` and `components/layout/TopBar.tsx`
  - `components/dashboard/components/{Shard,KpiRow,MacroBento,CommandHero,IncomeChart,InsightsPanel,RecentTransactions,ChartTip,Dashboardloader}.tsx`
  - `utils/dashboard/tokens.ts`
  - `hooks/usetheme.tsx`
  - `components/dashboard/components/provider.tsx`

---

### Task 0: Workspace setup

**Files:**
- Create `.gitignore` (repo root).
- Modify `client/package.json` (scripts) and `client/tsconfig.json`.

- [ ] **Step 1:** `git checkout -b feat/dashboard-redesign` from `main`.
- [ ] **Step 2:** Install the declared dependencies with `cd client && npm install`, then `cd ../server/backend && npm install`. Expected: both finish with exit code 0, and `client/node_modules/next/dist/docs/` exists.
- [ ] **Step 3:** Create a root `.gitignore` containing `.superpowers/`.
- [ ] **Step 4:** In `client/tsconfig.json` add `"allowImportingTsExtensions": true`, which is valid because `noEmit` is already true. In `client/package.json` add the script `"test": "node --test \"src/**/*.test.ts\""`.
- [ ] **Step 5:** Run `cd client && npm run build`. Expected: the build succeeds on the untouched app (baseline). If it fails, record the pre-existing errors in the task report and do not fix unrelated code.
- [ ] **Step 6:** Commit the `.gitignore`, tsconfig, package.json, and `docs/superpowers/specs/*` and `docs/superpowers/plans/*` with the message `chore: set up dashboard redesign workspace`.

---

### Task 1: `GET /wealth/history`

**Files:**
- Modify `server/backend/src/modules/wealth/wealth.service.ts` and `wealth.controller.ts`.
- Test: `server/backend/src/modules/wealth/wealth-history.spec.ts`

**Interfaces:**
- Produces: `GET /wealth/history?range=1M|3M|1Y|ALL` (JWT-guarded like the other wealth routes). Response: `{ timestamp: string; netWorth: number; totalAssets: number; totalLiabilities: number }[]` in rupees (cents ÷ 100), ascending by timestamp. A missing `range` means `1Y`; an unknown value returns 400.
- Service: `getHistory(userId: string, range: HistoryRange, now: Date = new Date()): Promise<HistoryPoint[]>`, with `export type HistoryRange = '1M' | '3M' | '1Y' | 'ALL'`. Days back: 1M=30, 3M=90, 1Y=365; ALL means no lower bound.

- [ ] **Step 1: Write the failing test.** Construct `WealthService` with a fake `prisma` whose `netWorthSnapshot.findMany` is a `jest.fn()`. Pass whatever other constructor args the service has as `{}` casts.

```ts
it('filters 3M from now, converts cents to rupees, sorts ascending', async () => {
  findMany.mockResolvedValue([{ timestamp: new Date('2026-11-01'), netWorthInCents: 43000000, totalAssetsInCents: 57986500, totalLiabsInCents: 15000000 }]);
  const out = await svc.getHistory('u1', '3M', new Date('2026-12-16T00:00:00Z'));
  expect(findMany).toHaveBeenCalledWith({ where: { userId: 'u1', timestamp: { gte: new Date('2026-09-17T00:00:00Z') } }, orderBy: { timestamp: 'asc' } });
  expect(out).toEqual([{ timestamp: '2026-11-01T00:00:00.000Z', netWorth: 430000, totalAssets: 579865, totalLiabilities: 150000 }]);
});
it('ALL has no lower bound', async () => {
  findMany.mockResolvedValue([]);
  await svc.getHistory('u1', 'ALL');
  expect(findMany).toHaveBeenCalledWith({ where: { userId: 'u1' }, orderBy: { timestamp: 'asc' } });
});
it('negative net worth passes through', async () => {
  findMany.mockResolvedValue([{ timestamp: new Date('2026-12-01'), netWorthInCents: -1500000, totalAssetsInCents: 0, totalLiabsInCents: 1500000 }]);
  expect((await svc.getHistory('u1', '1Y'))[0].netWorth).toBe(-15000);
});
```

- [ ] **Step 2:** `cd server/backend && npx jest src/modules/wealth/wealth-history.spec.ts`. Expected: FAIL, because `getHistory` is not a function.
- [ ] **Step 3:** Implement `getHistory` in the service. Add `@Get('history')` with `@Query('range') range = '1Y'` to the controller; it throws `BadRequestException('range must be 1M, 3M, 1Y or ALL')` for other values and adds `@ApiOperation`.
- [ ] **Step 4:** Re-run the spec. Expected: 3 passing.
- [ ] **Step 5:** Run `npx tsc --noEmit -p tsconfig.json`. Expected: no errors in the wealth files.
- [ ] **Step 6:** Commit with the message `feat(wealth): read-only net worth history route`.

---

### Task 2: Formatter, seed, sky and weather line

**Files:**
- Create `client/src/lib/format.ts`, `client/src/lib/dashboard/seed.ts` and `client/src/lib/dashboard/sky.ts`.
- Each gets a sibling `.test.ts` (tests import with the `.ts` extension, using `node:test` and `node:assert/strict`).

**Interfaces (produced):**

```ts
// format.ts
export interface MoneyOpts { currency?: string; locale?: string; compact?: boolean; masked?: boolean }
export function formatMoney(amount: number, opts?: MoneyOpts): string   // defaults INR / en-IN, 0 decimals; compact → max 1 decimal; masked → '••••'
export function formatPct(pct: number, signed?: boolean): string        // 1 decimal; signed → '+12.0%'

// seed.ts
export function hashSeed(s: string): number                             // FNV-1a 32-bit, unsigned
export function mulberry32(seed: number): () => number                   // [0,1)

// sky.ts
export type Mood = 'neutral' | 'calm' | 'warm' | 'hot'
export type DayPart = 'dawn' | 'day' | 'dusk' | 'night'
export interface Blob { color: string; x: number; y: number; size: number; opacity: number }  // x,y in % of hero, size in px
export function moodFor(budgetUsedPct: number | null): Mood   // null→neutral, <80 calm, 80–100 warm, >100 hot
export function dayPart(hour: number): DayPart                 // 5–10 dawn, 11–16 day, 17–20 dusk, else night
export function skyBlobs(mood: Mood, part: DayPart, seed: number): Blob[]   // exactly 3
export function weatherLine(i: { budgetUsedPct: number | null; daysLeft: number; netWorthDeltaPct: number | null }): string
```

Palettes, in order [main, second, accent]:
- calm `['#3A5BFF','#12C2A4','#FF8A4C']`
- warm `['#3A5BFF','#FF8A4C','#12C2A4']`
- hot `['#FF8A4C','#FF5D73','#3A5BFF']`
- neutral `['#3A5BFF','#12C2A4','#7FA7FF']`

Opacity multipliers: dawn 0.75, day 0.85, dusk 0.8, night 0.6.

Weather copy (exact; uses percentages only, so it never leaks amounts):
- used `< 80`: `Clear skies. You're ${round(100-used)}% under budget with ${daysLeft} days to go.`
- `80–100`: `Clouds gathering. ${round(used)}% of budget used, ${daysLeft} days to go.`
- `> 100`: `Storm warning. You're ${round(used-100)}% over budget.`
- used `null` and delta `≥ 0`: `Fair weather. Net worth is up ${delta.toFixed(1)}% this period.`
- delta `< 0`: `Cloudy. Net worth is down ${abs.toFixed(1)}% this period.`
- both null: `Your sky fills in as you add transactions.`

- [ ] **Step 1: Write failing tests (key assertions):**

```ts
assert.equal(formatMoney(430000), '₹4,30,000');
assert.equal(formatMoney(430000, { compact: true }), '₹4.3L');
assert.equal(formatMoney(123456789, { compact: true }), '₹12.3Cr');
assert.equal(formatMoney(-150000), '-₹1,50,000');
assert.equal(formatMoney(430000, { masked: true }), '••••');
assert.equal(formatMoney(430000, { currency: 'USD', locale: 'en-US', compact: true }), '$430K');
assert.equal(formatPct(12), '12.0%'); assert.equal(formatPct(12, true), '+12.0%');
assert.deepEqual(skyBlobs('calm','dusk',hashSeed('2026-12-16:u1')), skyBlobs('calm','dusk',hashSeed('2026-12-16:u1')));
assert.notDeepEqual(skyBlobs('calm','dusk',hashSeed('2026-12-16:u1')), skyBlobs('calm','dusk',hashSeed('2026-12-17:u1')));
assert.equal(skyBlobs('hot','day',1)[0].color, '#FF8A4C');
assert.deepEqual([null,79.9,80,100,100.1].map(moodFor), ['neutral','calm','warm','warm','hot']);
assert.deepEqual([4,5,16,17,21].map(dayPart), ['night','dawn','day','dusk','night']);
assert.equal(weatherLine({ budgetUsedPct: 82, daysLeft: 15, netWorthDeltaPct: null }), 'Clouds gathering. 82% of budget used, 15 days to go.');
assert.equal(weatherLine({ budgetUsedPct: 70, daysLeft: 15, netWorthDeltaPct: 3 }), "Clear skies. You're 30% under budget with 15 days to go.");
assert.equal(weatherLine({ budgetUsedPct: null, daysLeft: 15, netWorthDeltaPct: null }), 'Your sky fills in as you add transactions.');
```

- [ ] **Step 2:** `cd client && npm test`. Expected: FAIL (modules missing).
- [ ] **Step 3:** Implement the three modules. Blob positions and sizes come from `mulberry32(seed)`: x in 0–80, y in −40–20, size 220–320.
- [ ] **Step 4:** `npm test`. Expected: all pass.
- [ ] **Step 5:** Commit with the message `feat(dashboard): formatter, seeded sky and weather line`.

---

### Task 3: Ridges and auto-detected events

**Files:**
- Create `client/src/lib/dashboard/ridges.ts` and `client/src/lib/dashboard/events.ts`, each with tests.

**Interfaces (produced):**

```ts
// ridges.ts
export interface Pt { t: number; v: number }                         // t = epoch ms
export function buildRidges(history: Pt[], live: Pt | null, count?: number): number[][]
// events.ts
export interface MonthAgg { key: string; income: number; byCategory: Record<string, number> }   // key 'YYYY-MM'
export interface RidgeEvent { key: string; label: string }
export function detectEvents(months: MonthAgg[]): RidgeEvent[]       // ≤ 2, distinct keys
```

`buildRidges` algorithm (not determined by tests alone):

```
series = history sorted by t, then live appended if given
if series.length < 2 → return [[0.5, 0.5]]
n = min(count ?? 6, series.length)
ridge k (k = 0..n-1, last is "now"): cut = series.length - n + k
  values[i] = series[min(i, cut)].v for i in 0..series.length-1   // held flat after its cut
normalise every value with global min/max across all ridges → (v-min)/(max-min); if max==min → 0.5
```

`detectEvents`:
- **Income jump:** the month i with the largest `income[i] − income[i−1]` where the rise is ≥ 10% of the previous month and the previous month > 0. Label `Income jump`.
- **Category spike:** the month/category where `amount ≥ 1.5 × mean(that category in other months)` and that mean > 0, choosing the largest excess. Label `${category} spike`.
- Return the income jump first. Skip a spike that lands in the same month.

- [ ] **Step 1: Failing tests:**

```ts
assert.deepEqual(buildRidges([{t:1,v:100}], null), [[0.5,0.5]]);
const r = buildRidges([{t:1,v:100},{t:2,v:200}], {t:3,v:400});
assert.equal(r.length, 3); assert.deepEqual(r[2], [0, 1/3, 1]);   // front ridge ends at live
assert.deepEqual(r[0], [0, 0, 0]);
assert.deepEqual(buildRidges([{t:1,v:-500},{t:2,v:-100}], null)[1], [0, 1]);   // negatives normalise
assert.deepEqual(buildRidges([{t:1,v:5},{t:2,v:5}], null)[1], [0.5, 0.5]);
assert.deepEqual(detectEvents([
  { key:'2026-07', income:50000, byCategory:{ Travel:2000, Food:6000 } },
  { key:'2026-08', income:50000, byCategory:{ Travel:30000, Food:6000 } },
  { key:'2026-09', income:65000, byCategory:{ Travel:2000, Food:6000 } },
]), [{ key:'2026-09', label:'Income jump' }, { key:'2026-08', label:'Travel spike' }]);
assert.deepEqual(detectEvents([]), []);
```

- [ ] **Step 2:** `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement both modules.
- [ ] **Step 4:** `npm test`. Expected: PASS.
- [ ] **Step 5:** Commit with the message `feat(dashboard): ridge builder and event detection`.

---

### Task 4: Period totals, calendar and pebbles

**Files:**
- Create `client/src/lib/dashboard/period.ts`, `client/src/lib/dashboard/calendar.ts` and `client/src/lib/dashboard/pebbles.ts`, each with tests.

**Interfaces (produced)** (`Txn` = `{ date: string; type: 'income'|'expense'; amount: number; category: string }`, a structural subset of `Transaction` in `hooks/useTransactions.ts`; dates are parsed as **local** dates from their `YYYY-MM-DD` prefix):

```ts
// period.ts
export type Range = '1M' | '3M' | '1Y' | 'ALL'
export interface Totals { income: number; expense: number; net: number; savingsRate: number; prevIncome: number; prevExpense: number }
export function periodTotals(txns: Txn[], range: Range, now: Date): Totals    // days 30/90/365; ALL → prev* = 0; savingsRate = income>0 ? net/income*100 : 0
export function budgetUsedPct(limits: number[], expense: number): number | null   // null when sum(limits) == 0
export function monthAggs(txns: Txn[]): MonthAgg[]                               // for detectEvents (Task 3 type)
// calendar.ts
export interface DayCell { day: number; spend: number; weekend: boolean; today: boolean; future: boolean }
export function monthCalendar(txns: Txn[], today: Date): (DayCell | null)[]       // Monday-first, leading nulls
export function dotSize(spend: number, maxSpend: number): number                  // px, 3 + 15*sqrt(spend/max); 3 when max==0
export function weekendPattern(txns: Txn[], today: Date): string | null
// pebbles.ts
export interface Share { category: string; amount: number; share: number }
export function spendShares(txns: Txn[]): Share[]                                  // expenses only, top 5 + 'Other' if remainder > 0
export interface Pebble extends Share { x: number; y: number; r: number }
export function packPebbles(shares: Share[], w: number, h: number): Pebble[]
```

Copy and rules for `weekendPattern` (only past days of the current month count; fewer than 7 days that have spend → `null`). Let `ratio = avg weekend-day spend ÷ avg weekday spend`:
- `ratio ≥ 1.3`: `Weekends cost you ${ratio.toFixed(1)}× weekdays.`
- `ratio ≤ 0.77`: `Weekdays cost you ${(1/ratio).toFixed(1)}× weekends.`
- otherwise: `${Weekday}s are your biggest spending day.` (full English weekday name with the highest total)

`packPebbles`: radius ∝ √share, scaled so the largest is ≤ 0.36·min(w,h). Placement is left to the builder (greedy spiral is fine). Tests pin the invariants.

- [ ] **Step 1: Failing tests:**

```ts
const now = new Date(2026, 11, 16);
assert.deepEqual(periodTotals([], '1M', now), { income:0, expense:0, net:0, savingsRate:0, prevIncome:0, prevExpense:0 });
const t = periodTotals([{date:'2026-12-10',type:'income',amount:10000,category:'Salary'},{date:'2026-12-11',type:'expense',amount:966,category:'Food'},{date:'2026-11-01',type:'income',amount:9500,category:'Salary'}], '1M', now);
assert.equal(t.income, 10000); assert.equal(t.prevIncome, 9500); assert.equal(Math.round(t.savingsRate*10)/10, 90.3);
assert.equal(budgetUsedPct([], 500), null); assert.equal(budgetUsedPct([5000, 5000], 966), 9.66);
const feb = monthCalendar([], new Date(2026, 1, 28));            // Feb 2026 starts on Sunday
assert.equal(feb.filter(c => c === null).length, 6); assert.equal(feb.at(-1)!.today, true);
const mar = monthCalendar([{date:'2026-03-31T18:30:00.000Z',type:'expense',amount:100,category:'Food'}], new Date(2026, 2, 31));
assert.equal(mar.at(-1)!.spend, 100);   // full ISO string: the YYYY-MM-DD prefix decides the day, not the UTC instant
assert.equal(dotSize(0, 0), 3); assert.equal(dotSize(100, 100), 18);
assert.equal(weekendPattern([], now), null);
assert.deepEqual(spendShares([]), []);
const sh = spendShares(['A','B','C','D','E','F','G'].map((c,i)=>({date:'2026-12-01',type:'expense' as const,amount:10*(i+1),category:c})));
assert.equal(sh.length, 6); assert.equal(sh.at(-1)!.category, 'Other'); assert.equal(Math.round(sh.reduce((s,x)=>s+x.share,0)*1000), 1000);
const pb = packPebbles(sh, 260, 150);
for (const a of pb) { assert.ok(a.x-a.r >= 0 && a.x+a.r <= 260 && a.y-a.r >= 0 && a.y+a.r <= 150);
  for (const b of pb) if (a !== b) assert.ok(Math.hypot(a.x-b.x, a.y-b.y) >= a.r+b.r - 0.5); }
```

- [ ] **Step 2:** `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement the three modules. Share `Txn` from `period.ts` via an import with the `.ts` extension.
- [ ] **Step 4:** `npm test`. Expected: PASS.
- [ ] **Step 5:** Commit with the message `feat(dashboard): period totals, month calendar, spend pebbles`.

---

### Task 5: Tokens, fonts, theme, app shell

**Files:**
- Modify `client/src/app/globals.css`, `client/src/app/layout.tsx` and `client/src/components/Providers.tsx`.
- Rewrite `client/src/app/(app)/layout.tsx`.
- Create `client/src/components/shell/{TopNav,PhoneTabBar,MoreSheet}.tsx`.
- Delete `components/layout/Sidebar.tsx`, `components/layout/TopBar.tsx` and `hooks/usetheme.tsx` after `grep` shows no imports (`TopBar.tsx` also sets the theme).

**Interfaces:**
- Produces CSS variables, keeping the old names other pages use with new values (spec §7.1): `--bg-base`, `--bg-surface`, `--bg-surface-2/3`, `--text-primary/secondary/muted`, `--border`, `--success`, `--danger`.
- Adds new variables: `--hero #0B0A12`, `--accent-blue #3A5BFF`, `--accent-teal #12C2A4`, `--accent-ember #FF8A4C`, `--warm-hi #FFD3AE`, `--track`, `--radius-card 24px`, `--radius-hero 30px`, `--shadow-card`, and `--font-sans` / `--font-serif` (set by `next/font` `variable`).
- Provides both light (`:root`) and dark (`.dark`, `[data-theme="dark"]`).
- Nav items, in order: Dashboard, Transactions, Budget, Insights, Goals, Wealth, Copilot.
- Phone tabs: Home(/dashboard), Transactions, Budget, Wealth, Copilot, plus a More button that opens `MoreSheet` with Insights, Goals, Settings and Logout.

- [ ] **Step 1:** Read `client/node_modules/next/dist/docs/` on fonts and layouts. Note anything that differs from `next/font/google` + `variable` usage in the task report.
- [ ] **Step 2:** Replace the token values in `globals.css` (light and dark, from spec §7.1), set `body { font-family: var(--font-sans) }`, and delete both `@import url(...)` lines. Load Geist and Instrument Serif (italic, weight 400) in `app/layout.tsx` with `variable` names `--font-sans` and `--font-serif`.
- [ ] **Step 3:** Remove the comment that references TopBar from `Providers.tsx` and keep `ThemeSyncer` as the single theme setter. Update the Toaster `fontFamily` to `var(--font-sans)`.
- [ ] **Step 4:** Build the shell:
  - `TopNav` (≥ 768px): logo `Fin` + serif italic `track`; segmented pill nav with the active item black (`#141416`, white text) and a framer-motion `layoutId` sliding indicator; right side: a time-of-day chip (`dayPart(new Date().getHours())` from Task 2, labelled `Dawn`/`Day`/`Dusk`/`Night palette`), search input (same behaviour as today), theme toggle, bell, avatar menu (Settings, Logout). Sticky, with backdrop blur.
  - `PhoneTabBar` (< 768px): floating dark pill `rgba(20,20,22,.88)` with blur, `bottom: max(9px, env(safe-area-inset-bottom))`, tap targets ≥ 44px.
  - `(app)/layout.tsx` keeps the existing auth redirect and `matchMedia('(max-width: 767px)')` switch. Its main padding is 28px/32px on desktop and 16px on phone, plus bottom padding for the tab bar.
- [ ] **Step 5:** `npm run build`. Expected: success.
- [ ] **Step 6:** Browser check (`npm run dev`; use the `run` skill to drive it). At 1280 and 390px, in light and dark, open every route in the nav and confirm:
  - the nav works and the active state is correct;
  - no page has broken colours or an unreadable surface;
  - the More sheet opens and closes;
  - the theme toggle persists across reload.

  Fix regressions on other pages by token values only, not layout rewrites.
- [ ] **Step 7:** Commit with the message `feat(shell): unified tokens, Geist + Instrument Serif, top pill nav and phone tab bar`.

---

### Task 6: Hero (sky, odometer, ridges, weather) + history hook + range

**Files:**
- Create `client/src/hooks/useWealthHistory.ts` and `client/src/components/dashboard/{Card,Hero,Sky,Odometer,Ridges,DashboardHeader}.tsx`.
- Modify `client/src/hooks/useDashboard.ts`.

**Interfaces:**
- Consumes Task 1's route and Tasks 2–4's `formatMoney`, `hashSeed`, `moodFor`, `dayPart`, `skyBlobs`, `weatherLine`, `buildRidges`, `detectEvents`, `monthAggs`, `periodTotals` and `budgetUsedPct`.
- Produces:
  - `useWealthHistory(range: Range)`: a TanStack query with key `['wealth-history', range]` that returns `HistoryPoint[]` (unwrap `res.data?.data ?? res.data`).
  - Store fields `range: Range` (default `'3M'`, persisted) and `setRange(r: Range)`.
  - `<Card>`: radius 24, white/dark card token, `--shadow-card`, 1px hairline, padding 16px.
  - `<Odometer value: number; masked: boolean; compact?: boolean>`: digit columns roll with `translateY` over 1.8s at `cubic-bezier(.16,1,.3,1)`, staggered about 0.08s; renders static text when reduced motion is on or `masked` is true. The ₹ glyph is in `var(--font-serif)` italic, coloured `--warm-hi`; the symbol comes from the formatter output, not hard-coded.
  - `<Sky blobs: Blob[]>`: absolutely positioned blurred circles.
    - Desktop: CSS `drift` keyframes, 13–19s, alternating.
    - Phone or reduced motion: static.
    - Pause: add `animation-play-state: paused` when `document.hidden` or when an IntersectionObserver reports the hero off-screen.
  - `<Ridges ridges: number[][]; events: RidgeEvent[]>`: SVG with `preserveAspectRatio="none"` and stacked polylines filled `--hero`. Back ridges have stroke `rgba(255,255,255,.32)` and the front ridge is `#fff` at 2px.
    - Draw-in uses `pathLength=1` and dashoffset, about 0.1s apart.
    - A hovered or focused ridge strokes `--warm-hi` and shows its month label.
    - The end dot pulses for about 3s, then stops.
    - Event annotations are in serif italic, placed at their month's x position.
    - No axis numbers.
  - `<Hero>`: dark stage, height 300 on desktop and auto on phone.
    - Left side: the label `Net worth`, the `<Odometer>`, then the weather line in serif 20px (13px on phone) with the key phrase in italic `#9FF0D6`.
    - Right side, desktop only: glass tiles for Assets and Liabilities, each with a bar that grows in.
    - Bottom: `<Ridges>`, 150px desktop and 56px phone with 3 ridges.
  - `<DashboardHeader>`: `Good evening, <serif italic name>.` (greeting by hour, as in the current `CommandHero`). On the right sit the 1M/3M/1Y/All segmented control and compact actions: Copilot omnibar (reuse `CopilotOmnibar`), Add transaction (→ `/transactions`), Refresh (`useWealth().refetch`), Privacy toggle.

- [ ] **Step 1:** Implement the hook and store change. Run `npm run build`. Expected: success.
- [ ] **Step 2:** Implement the components. The seed is `hashSeed(`${todayISODate}:${user.id}`)`. `netWorthDeltaPct` is the change between the first history point in range and the live value (null if there is no history).
- [ ] **Step 3:** Temporarily mount `<DashboardHeader/><Hero/>` at the top of the existing dashboard page so it can be checked in the browser.
- [ ] **Step 4:** Browser check at 1280 and 390px, light and dark:
  - the odometer rolls once, then stays;
  - privacy shows `••••`;
  - the sky drifts on desktop only and is static with reduced motion (DevTools → Rendering → `prefers-reduced-motion: reduce`);
  - with no history the ridge shows a flat line and the text `Your horizon builds month by month` (spec wording, adjusted to monthly snapshots);
  - ₹12,34,56,789 does not overflow at 390px (compact on phone);
  - contrast of the weather line and labels on the hero is AA.
- [ ] **Step 5:** Commit with the message `feat(dashboard): living hero with odometer, sky, ridges and weather line`.

---

### Task 7: Ticker, rings, calendar, note deck

**Files:**
- Create `client/src/components/dashboard/{HoldingsTicker,RingsCard,MonthCalendar,NoteDeck}.tsx`.

**Interfaces:**
- Consumes `useWealth()` (`top5Performers`, `top5Losers`, `financialFreedomPct`), `useTransactions`, `useBudgets`, `useInsights` and `useDashboardStore().dismissedInsights`. Also uses Task 4's `periodTotals`, `budgetUsedPct`, `monthCalendar`, `dotSize` and `weekendPattern`.
- `HoldingsTicker`:
  - A dark pill showing the de-duplicated performers and losers, as `name`, then `pnlPct` coloured `#5BE39A`/`#FF7A70`, with an aria label `Total return`.
  - A 26s marquee from duplicated content, paused on hover and focus-within.
  - Hidden when there are no holdings. With reduced motion or on phone, it becomes a static horizontally scrollable row.
  - Masked mode hides nothing here (percentages only).
- `RingsCard`:
  - Three rings sweep in once (framer `pathLength`, 1.8s, staggered 0.15s): outer = savings rate (`--success`), middle = financial freedom % (`--accent-blue`), inner = budget remaining % (`--accent-ember`), each clamped 0–100.
  - A ring at 100 fires one burst, once per session (`sessionStorage` key `ft-ring-burst-<ring>-<YYYY-MM>`).
  - A legend lists the three values. `INITIAL_GOALS` is never used.
- `MonthCalendar`: a 7-column grid with weekends shaded, dots sized by `dotSize`, today's dot `#FF7A3D` with a halo pulse for about 3s, future dots faint. The pattern line appears below when `weekendPattern` is non-null. Each cell has an `aria-label` such as `Dec 3: ₹420` (masked when private).
- `NoteDeck`:
  - Up to 3 insights from `useInsights()`, excluding dismissed ones, sorted danger, then warning, then info, then success. Never `MOCK_INSIGHTS`.
  - Angles come from `mulberry32(hashSeed(insight.id))` in ±1–5°.
  - Tints by severity: danger `#FFE6DA`, warning `#FFF5D6`, info `#E3F4FF`, success `#E3F7EA`. In dark mode use deep tints at AA contrast, such as `#2A2414` for warning.
  - The headline is serif italic 25px. The first number in the title gets a hand-drawn SVG underline that draws in.
  - Desktop: fans out on hover and focus. Phone: swipe with framer `drag="x"`, plus Next/Previous buttons for accessibility.
  - Empty state: one note, `Nothing needs your attention.`

- [ ] **Step 1:** Implement the four components and mount them temporarily under the hero.
- [ ] **Step 2:** `npm run build`. Expected: success.
- [ ] **Step 3:** Browser check at 1280 and 390px, light and dark, with reduced motion on and off:
  - the ticker pauses on hover and is static with reduced motion;
  - the burst fires once, then not again after reload;
  - the calendar starts on Monday;
  - the note deck swipes on phone and the buttons work;
  - an empty insights API shows the calm note;
  - privacy masks the calendar labels.
- [ ] **Step 4:** Commit with the message `feat(dashboard): holdings ticker, rings, month calendar, note deck`.

---

### Task 8: Pebbles, activity, balance card, heatmap

**Files:**
- Create `client/src/components/dashboard/{Pebbles,ActivityList,BalanceCard}.tsx`.
- Modify `client/src/components/dashboard/components/PortfolioHeatmap.tsx`. Restyle it with the new tokens; on phones it becomes a ranked list.

**Interfaces:**
- `Pebbles`:
  - Built from `spendShares` and `packPebbles`, using transactions in the selected `range` and a 260×150 viewBox.
  - Category tints: Food `#DCE5FF/#1E4FB8`, Transport `#D3F3EC/#0E7C6B`, Shopping `#FFE6D6/#B4501C`, Bills/Utilities `#F3E3F7/#7B3A8C`, Entertainment `#FFF0C2/#7a6420`, Other `#ECE8E1/#55534F`.
  - Drop in with a spring, staggered about 0.12s.
  - Hover or tap scales to 1.06 and shows the amount (masked when private). Drag with framer `drag` and `dragSnapToOrigin`.
  - Include a visually hidden `<ul>` of category and share for screen readers.
  - Empty state: one grey pebble, `No spending yet`.
- `ActivityList`: the latest 5 transactions. Each row has a round tinted avatar (first letter, or `₹` for income), merchant, then `category · time`, and the amount via `formatMoney` (income green with `+`). Includes `View all →` to `/transactions`.
- `BalanceCard`: assets and liabilities from `useWealth()` with bars, plus a debt-to-asset line.

- [ ] **Step 1:** Implement, mount, and run `npm run build`. Expected: success.
- [ ] **Step 2:** Browser check:
  - pebbles never overlap or overflow at 390px and 1920px;
  - drag springs back;
  - screen-reader list is present (DevTools accessibility tree);
  - empty states render;
  - heatmap is a ranked list under 768px.
- [ ] **Step 3:** Commit with the message `feat(dashboard): spend pebbles, activity list, balance card, heatmap restyle`.

---

### Task 9: Assemble the page, loader, cleanup

**Files:**
- Rewrite `client/src/app/(app)/dashboard/page.tsx` and create `client/src/components/dashboard/DashboardSkeleton.tsx`.
- Delete the old dashboard files listed in the File Map after `grep` shows no imports. If other pages import `tokens.ts` helpers, point them at `lib/format.ts` instead.

**Layout:**
- **Desktop (≥ 1100):**
  - `DashboardHeader`, then `Hero`, then `HoldingsTicker`;
  - a 3-column row of `RingsCard 1fr | MonthCalendar 1.15fr | NoteDeck 1fr`;
  - a 2-column row of `ActivityList 1fr | Pebbles 1.2fr`;
  - `BalanceCard` + `PortfolioHeatmap` full width.

  Gaps are 12px, and the page `max-width` is 1320.
- **Tablet:** 2 columns, same order.
- **Phone (spec §7.5 order):**
  1. header
  2. Hero
  3. NoteDeck
  4. RingsCard
  5. MonthCalendar
  6. Pebbles
  7. ActivityList
  8. HoldingsTicker (scroll row)
  9. BalanceCard
  10. Heatmap list

**Loading:**
- No splash. `DashboardSkeleton` renders card-shaped placeholders matching the layout while `useWealth`/`useTransactions` load.
- Then cards enter with a framer stagger (0.04s steps, y 12 → 0, opacity 0 → 1, total under about 1.8s). Skipped with reduced motion.

- [ ] **Step 1:** Rewrite `page.tsx`, deleting the inline `<style>` block, the `data-theme` effect, the grain overlay and the `--ft-*` variables.
- [ ] **Step 2:** Run `grep -rn "ft-\|tokens'\|Shard\|MOCK_INSIGHTS\|Dashboardloader\|usetheme\|layout/TopBar\|layout/Sidebar" client/src`. Expected: no hits outside files being deleted. Then delete those files.
- [ ] **Step 3:** Run `npm run build && npm run lint && npm test`. Expected: all pass.
- [ ] **Step 4:** Commit with the message `feat(dashboard): assemble redesigned dashboard, remove splash and legacy theme code`.

---

### Task 10: Full verification

- [ ] **Step 1:** Run `cd client && npm run build && npm run lint && npm test`, then `cd ../server/backend && npx jest src/modules/wealth`. Expected: all green. Paste the output in the task report.
- [ ] **Step 2:** Do the browser matrix:
  - widths 390, 768, 1280 and 1920;
  - light and dark;
  - reduced motion on and off;
  - the dashboard compared side by side with `docs/superpowers/specs/2026-12-16-dashboard-redesign-mockup.html`.

  Record a screenshot per cell.
- [ ] **Step 3:** Do the Review Focus pass with a fresh test account that has no data, and with an account whose liabilities exceed its assets. Confirm items 1–5.
- [ ] **Step 4:** Confirm privacy mode, refresh, theme toggle, Add transaction and the Copilot omnibar all work. Then open each other page once in both themes.
- [ ] **Step 5:** Run a contrast check on hero text, note tints and pebble labels (DevTools or the `impeccable` audit). Fix anything below AA.
- [ ] **Step 6:** Phone performance: in the Chrome Performance panel with 4× CPU throttling at 390px, confirm no long task over 50ms during the load choreography.
- [ ] **Step 7:** Commit any fixes. Then stop and report to Team Evatril with the results and screenshots. Push or PR only after their OK, and ask which base branch to use, since `staging` does not exist.
