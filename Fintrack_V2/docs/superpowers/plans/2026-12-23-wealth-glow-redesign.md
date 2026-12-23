# Wealth "Glow" redesign: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the newspaper wealth page with the approved Glow page, and make the monthly history correct.

**Architecture:** The server saves complete monthly totals and hides incomplete months. Pure helpers in `client/src/lib/wealth/` turn the summary and history into bars, a payoff line, due items and groups. New components in `client/src/components/wealth/glow/` draw them with `wg-*` styles.

**Tech Stack:** NestJS, Prisma 7, Postgres; Next.js 16.2.1, React 19 with React Compiler, TanStack Query, Zustand, SVG and CSS (no new packages).

**Spec:** `docs/superpowers/specs/2026-12-23-wealth-glow-redesign-design.md`. Look: "Chosen" page of https://claude.ai/artifact/AnauWRc4vAVRWCgXaNnuxq

## Global Constraints

- Read the matching guide in `client/node_modules/next/dist/docs/` before changing route code.
- Money only through `lib/format.ts`; no literal currency sign, lakh or crore in components. Hidden amounts show `••••` in text, chart labels and `aria-label`s.
- Geist only. Cards 24px radius, panel 28px, gaps 8px, no shadows. Text 12px or larger. Tap targets 44px or larger.
- Light: page `#EFEFEF`, card `#FCFCFC`. Dark: `#0E0D12`, `#18171D`. Up `#3A5BFF` (dark `#6D86FF`), down `#F26B2E`. Panel `#2F4BE0`, `#7A3FB8`, `#C2482A` with white text.
- Phone below 768px, tablet 768 to 1099px, desktop from 1100px.
- No "today's change" or live-price wording. Return is always "since bought".
- Client tests: `npm test` in `client` (imports end in `.ts`). Backend: `npm test` in `server/backend`.
- Old newspaper files stay in place, unused, until Team Evatril OKs the move to `_to_delete`.

## Review Focus

1. Snapshots are taken at 00:00 on the 1st, so in time zones west of the server they read as the last day of the month before. Labels must still name the right month. (Task 2)
2. An overdue premium must stay visible, not vanish once its date passes. (Task 3)
3. A loan due on day 31 must fall on the last day of shorter months. (Task 3)
4. A user whose stock data cannot be read must not get a wrong month saved. (Task 1)
5. Net worth crossing from negative to positive must draw inside the chart. (Task 2)

---

### Task 1: Correct monthly history

**Files:**
- Modify: `server/backend/prisma/schema.prisma` (NetWorthSnapshot), `server/backend/src/modules/wealth/wealth.service.ts`, `server/backend/src/modules/wealth/workers/snapshot.worker.ts`
- Create: `server/backend/prisma/migrations/20261223020000_complete_snapshots/migration.sql`
- Test: `server/backend/src/modules/wealth/wealth-history.spec.ts`, create `server/backend/src/modules/wealth/workers/snapshot.worker.spec.ts`

**Interfaces:**
- Produces: `WealthService.snapshotTotals(userId: string): Promise<{ assetsInCents: number; liabsInCents: number }>`, which rejects if any source fails. `SnapshotWorker` constructor becomes `(prisma, wealth: WealthService)`. `HistoryPoint` is unchanged.

- [ ] **Step 1: Write failing tests**
  - `snapshotTotals`: manual asset 10,00,000.00 + fund 5,00,000 + stock 1,00,000 and loan 3,00,000 gives `{ assetsInCents: 160000000, liabsInCents: 30000000 }`; rejects when `stocksService.getPortfolio` rejects.
  - worker: saves `BigInt` amounts with `includesInvestments: true`; a total of `300000000000` cents is saved unchanged; when user 1 rejects, user 2 is still saved and nothing is saved for user 1.
  - `getHistory`: with a stock or fund, `where` contains `includesInvestments: true`; with neither, it does not; `bigint` columns come back as plain numbers.
- [ ] **Step 2: Run** `npx jest wealth snapshot` in `server/backend`. Expected: new tests FAIL.
- [ ] **Step 3: Migration and schema.** `ALTER COLUMN` the three amounts to `BIGINT`; add `"includesInvestments" BOOLEAN NOT NULL DEFAULT false`. Run `npx prisma migrate dev` on the local Docker database only, then `npx prisma generate`.
- [ ] **Step 4: Implement.** `getHistory` counts `stockHolding` and `mutualFundHolding` for the user, then filters.
- [ ] **Step 5: Run** the tests again, then `npm run build`. Expected: PASS. Check no response serialises a raw `bigint` (`grep -rn netWorthSnapshot src`).
- [ ] **Step 6: Commit** `fix(wealth): save stocks and funds in monthly history`

### Task 2: Month bars

**Files:** Create `client/src/lib/wealth/bars.ts`, `client/src/lib/wealth/bars.test.ts`

**Interfaces:**
- Consumes: `HistoryPoint` from `hooks/useWealthHistory.ts`
- Produces:
  - `interface MonthBar { key: string; month: Date; from: number; to: number; share: number | null }`
  - `monthBars(history: HistoryPoint[], live: Omit<HistoryPoint, 'timestamp'>): MonthBar[]`
  - `barScale(bars: MonthBar[]): { lo: number; hi: number; ticks: number[] }`

A bar runs from one snapshot to the next and is named after the month the first one opens; the last bar ends at the live value. `share` is net worth over assets at the bar's end, limited to 0..1, or `null` without assets. To name the month, add 2 days to the timestamp and read it in UTC.

- [ ] **Step 1: Write failing tests**
  - snapshots 1 Nov (50) and 1 Dec (54), live 53: bars `2026-11` 50 to 54 and `2026-12` 54 to 53
  - timestamp `2026-11-30T18:30:00Z` is named `2026-12`; `2026-12-01T05:00:00Z` is named `2026-12`
  - no history gives `[]`; one snapshot gives one bar
  - `share`: assets 100, net 66 gives 0.66; net -20 gives 0; assets 0 gives `null`
  - `barScale`: -10 to 20 has `lo <= -10`, `hi >= 20`, 3 to 5 ticks, all inside; all values equal still gives `hi > lo`
- [ ] **Step 2: Run** `npm test`. Expected: FAIL, module not found.
- [ ] **Step 3: Implement.** Ticks use steps of 1, 2 or 5 times a power of ten.
- [ ] **Step 4: Run** `npm test`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(wealth): month bars from history`

### Task 3: Payoff line, coming up, groups

**Files:** Create `payoffLine.ts`, `comingUp.ts`, `groups.ts` and a `.test.ts` for each, in `client/src/lib/wealth/`

**Interfaces:**
- Consumes: `loanView` from `payoff.ts`; `Row`, `isCash` from `rows.ts`
- Produces:
  - `payoffLine(loans: Liability[], today: Date): { points: { year: number; balance: number }[]; clears: { id: string; name: string; on: Date }[]; left: { id: string; name: string; why: 'no-emi' | 'never' }[] }`
  - `comingUp(s: WealthSummary, today: Date, days?: number): { items: DueItem[]; total: number; nextPremium: DueItem | null }` with `DueItem { id: string; kind: 'emi' | 'sip' | 'premium'; name: string; date: Date; amount: number; overdue: boolean }`
  - `type Group = 'property' | 'funds' | 'cash' | 'shares' | 'other'`; `groupOf(row: Row): Group`; `groupRows(rows: Row[]): { group: Group; label: string; value: number; pct: number }[]`, largest first, no empty groups

- [ ] **Step 1: Write failing tests**
  - payoff: 31,00,000 at 8.5% with EMI 42,000 and 3,00,000 at 9.2% with EMI 16,500, from 23 Dec 2026: clears September 2035 and August 2028, first point 34,00,000, last point 0. No EMI gives `no-emi`; EMI below interest gives `never`; neither is in the points. No loans gives empty lists.
  - coming up, today 23 Dec 2026: `dueDate` `'15'` gives 15 Jan; `'2026-10-10'` rolls to 10 Jan; `'31'` seen on 1 Feb 2027 gives 28 Feb; no `dueDate`, no EMI or zero balance gives nothing; SIP day 5 gives 5 Jan; premium due 20 Dec is included with `overdue: true`; premium due 3 Mar is only `nextPremium`; inactive policies are ignored; items sorted by date; `total` is their sum.
  - groups: Property, Fixed Deposit and Gold (`cash`), stock and crypto (`shares`), fund, Vehicle (`other`); percentages add to 100.
- [ ] **Step 2: Run** `npm test`. Expected: FAIL.
- [ ] **Step 3: Implement.** Read `'YYYY-MM-DD'` as a local date. Labels: Property, Funds, Cash and gold, Shares and crypto, Other.
- [ ] **Step 4: Run** `npm test`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(wealth): payoff line, coming up and groups`

### Task 4: Styles, forms and Add sheet

**Files:**
- Move: `components/wealth/daily/forms.tsx` and `AddSheet.tsx` to `components/wealth/glow/`
- Modify: `client/src/app/globals.css` (add a `wg-*` block), `components/shell/QuickAddHost.tsx`

**Interfaces:**
- Produces: `AddSheet` and all form exports with today's props; class `wg` (page tokens) and `wg-form` (form tokens, used by both the Add sheet and quick add).

- [ ] **Step 1:** Add tokens and styles; swap `wp-*` classes in the two files for `wg-*`. Fields, validation and submitted data do not change. Sheet label becomes "Add to your wealth".
- [ ] **Step 2: Run** `npm test && npm run lint && npx tsc --noEmit`. Expected: PASS for files this branch touches.
- [ ] **Step 3: Commit** `feat(wealth): restyle add forms`

### Task 5: The page

**Files:**
- Create in `client/src/components/wealth/glow/`: `Tiles.tsx`, `NetWorthBars.tsx`, `YoursCard.tsx`, `OwnRing.tsx`, `CoverPanel.tsx`, `LoansPanel.tsx`, `ComingUp.tsx`, `Holdings.tsx`, `Welcome.tsx`, `GlowSkeleton.tsx`
- Modify: `client/src/app/(app)/wealth/page.tsx`, `client/src/lib/wealth/section.ts` and its test

**Interfaces:**
- Consumes: everything from Tasks 2 to 4, `lifeCover`, `monthsToClear`, `extraSteps`, `toRows`, `filterRows`, and the existing hooks
- Produces: `SECTION_ANCHOR` ids `wg-top`, `wg-list`, `wg-loans`, `wg-cover`; URLs unchanged

- [ ] **Step 1:** Change the anchor test first, see it FAIL, then change `section.ts`.
- [ ] **Step 2:** Build the components to match the board. Bars, rows, Loans and Life cover are real buttons with `aria-pressed` or `aria-expanded`. Bars grow once on load, not under reduced motion.
- [ ] **Step 3:** Assemble `page.tsx`: one tree, CSS handles layout; `useIsPhone` only picks the coloured net worth card. States from spec section 5: empty, no loans, owes more than owns, short history, hidden, loading, error. `?s=` scrolls to its section and `?f=` sets the list filter.
- [ ] **Step 4: Run** `npm test && npm run lint && npm run build` in `client`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(wealth): Glow page`

### Task 6: Check and open the PR

- [ ] **Step 1:** Run both apps on the local Docker database. Check 390, 768, 1280 and 1920px in light and dark, with full, empty, no-loan and hidden accounts, plus reduced motion, `/stocks`, `/mutual-funds`, quick add and an empty console. Compare with the board and fix differences.
- [ ] **Step 2:** Run every client and backend test and both builds once more.
- [ ] **Step 3:** One fresh reviewer reads the whole branch; fix what is confirmed.
- [ ] **Step 4:** Push `feat/wealth-glow` and open a PR into `staging`, never `main`. State the migration and the fresh-start chart in the description. Do not merge.
