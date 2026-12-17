# Wealth "The Daily You" Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the 1,479-line Wealth page with "The Daily You": a seeded daily newspaper front page on desktop, and four swipeable sections on phone. It is built only from data the API already returns.

**Architecture:**
- Pure, tested logic lives in `client/src/lib/wealth/`: rows, payoff, cover, notes, edition and section.
- Presentational components live in `client/src/components/wealth/daily/`. That subfolder avoids the unused `components/wealth/*.tsx` files, which are left untouched.
- Styles are an `ft-paper` block appended to `globals.css`, the same pattern as the dashboard's `ft-*` classes.
- `app/(app)/wealth/page.tsx` becomes a thin assembly. `/stocks` and `/mutual-funds` become redirects.

**Tech Stack:** Next.js 16.2.1 App Router, React 19 + React Compiler, Tailwind 4 + `globals.css`, framer-motion 12, TanStack Query, Zustand, `node --test`.

**Spec:** `docs/superpowers/specs/2026-12-17-wealth-redesign-design.md`.

Mockups:
- `docs/superpowers/specs/2026-12-17-wealth-redesign-mockup-desktop.html`
- `docs/superpowers/specs/2026-12-17-wealth-redesign-mockup-phone.html`

## Global Constraints

- Read `client/node_modules/next/dist/docs/` before route or redirect code (`client/AGENTS.md`).
- **Fonts:** Geist (`--font-sans`), Geist Mono for listings, Instrument Serif (`--font-serif`) for display. No Syne, DM Sans or Space Mono. No page-local `GLOBAL_CSS`. No new dependencies.
- **Breakpoints:** phone <768 (`useIsPhone` from `components/dashboard/useIsPhone.ts`), tablet 768–1099, desktop ≥1100.
- **Text and contrast:** text ≥11px; WCAG AA in light and dark; no glows.
- **Money:** every figure goes through `formatMoney` / `formatPct` (`lib/format.ts`). No literal currency sign, "lakh" or "crore" in components or copy.
- **Units:** `Liability.*InCents` and `ManualAsset.currentValueInCents` are cents (divide by 100). Holdings, summary totals and insurance amounts are already whole currency.
- **No "today"/"day change" wording.** Percentages are "since you bought". Prices carry "as of HH:MM"; next check = that + 4h.
- **Masking:** read and write `useDashboardStore` `isMasked` / `togglePrivacyMode` from `hooks/useDashboard.ts`. Masked money shows `••••`; percentages stay.
- **Seed:** `hashSeed(\`${userId ?? 'guest'}:${localDate}\`)` and `mulberry32` from `lib/dashboard/seed.ts`. `userId` comes from `useAppStore().user?.id`. `localDate` is `YYYY-MM-DD` in local time.
- **Night:** dark tokens under `.dark, [data-theme="dark"]`: paper `#15141A`, ink `#EDE8DE`, body `#D9D3C8`, hair `#34313B`, muted `#A8A29A`, spot `#FF8A66`, up `#7FE3A8`, down `#FF9B85`.
- **Light tokens:** paper `#F4F0E8`, ink `#16151A`, body `#2A2723`, hair `#CFC7B9`, muted `#5C574F`, spot `#B23A1E`, up `#0E6B3A`, down `#B4321C`.
- **Motion:** `prefers-reduced-motion` stops the tape and every entrance animation.
- **Tests:** `cd client && npm test` runs `node --test "src/**/*.test.ts"`. Test imports use the `.ts` extension.
- **Commits:** end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. No push or PR without Team Evatril's OK. Nothing is hard-deleted.

## Review Focus

1. **Account with holdings but no history snapshots** (a new user): the chart shows "Your chart starts next month", not a broken line. *Task 7 test.*
2. **Loan with `emiInCents` missing or 0:** the Debt desk says "No fixed EMI" and hides the slider; no NaN dates. *Task 2 and Task 9 tests.*
3. **Only health/motor policies, no TERM_LIFE:** no cover-gap story, no "Wanted" ad, and the Cover card invites adding life cover. *Task 3 and Task 4 tests.*
4. **Masked mode:** no formatted money string anywhere in the edition text (story, headline, ads). *Task 4 test.*
5. **Holding with `pnlPct` = 0, or `investedAmount` = 0:** movers and ticker don't divide by zero or label it a loser. *Task 1 test.*

---

### Task 1: Holding rows, filters and movers

**Files:**
- Create: `client/src/lib/wealth/rows.ts`
- Test: `client/src/lib/wealth/rows.test.ts`

**Interfaces:**
- Consumes: `WealthSummary`, `ManualAsset` from `hooks/usewealth.ts`.
- Produces:
  - `type Kind = 'stock' | 'crypto' | 'fund' | 'home'`
  - `type Filter = 'all' | 'stocks' | 'funds' | 'crypto' | 'home'`
  - `interface Row { id: string; kind: Kind; symbol: string; name: string; sub: string; value: number; invested: number | null; pnl: number | null; pct: number | null; price: number | null; checkedAt: string | null; schemeCode?: string; deleteAs: 'stock' | 'fund' | 'asset' }`
  - `toRows(s: WealthSummary): Row[]`: sorted by value, descending
  - `filterRows(rows: Row[], f: Filter): Row[]`
  - `movers(rows: Row[]): { up: Row[]; down: Row | null }`
  - `isCash(a: ManualAsset): boolean`

- [ ] **Step 1: Write failing tests** in `rows.test.ts`:
  - `toRows`:
    - NSE/US stocks → `kind 'stock'`; CRYPTO → `'crypto'`.
    - MF → `'fund'`, with `symbol` = the first two words of the scheme name and `price` = `currentNAV`.
    - Manual asset → `'home'`, with `value` = `currentValueInCents / 100` and `pct: null`.
  - `filterRows(rows, 'stocks')` returns only `'stock'`; `'all'` returns everything.
  - `movers`:
    - `up` = up to 2 rows with `pct > 0`, highest first.
    - `down` = the lowest row with `pct < 0`, or `null`.
    - A row with `pct === 0` is in neither.
    - A row with `pct === null` is ignored.
  - `isCash`:
    - true for type `'Fixed Deposit'`, and for names "Savings account", "Cash", "HDFC bank".
    - false for "Gold" and "Property".
- [ ] **Step 2: Run, watch it fail.** Run: `cd client && node --test src/lib/wealth/rows.test.ts`. Expected: FAIL, module not found.
- [ ] **Step 3: Implement `rows.ts`.**
  - `isCash` is `a.type === 'Fixed Deposit' || /\b(cash|savings?|bank)\b/i.test(a.name)`. Put a one-line comment saying this is the spec §6 cash rule.
  - `checkedAt`: `priceLastUpdated` / `navLastUpdated`, else `null`.
  - `pct`: from `pnlPct`, `null` when `investedAmount` is 0.
- [ ] **Step 4: Run, watch it pass.** Expected: PASS.
- [ ] **Step 5: Commit.** `feat(wealth): holding rows, filters, movers`

### Task 2: Loan payoff maths

**Files:**
- Create: `client/src/lib/wealth/payoff.ts`
- Test: `client/src/lib/wealth/payoff.test.ts`

**Interfaces:**
- Produces:
  - `monthsToClear(balance: number, annualRatePct: number, emi: number, extra?: number): { months: number; interest: number } | null`
  - `addMonths(from: Date, n: number): Date`
  - `extraSteps(emi: number): number[]`

- [ ] **Step 1: Failing tests:**
  - `monthsToClear(640000, 9.1, 16600)` → `months 46`, `Math.round(interest) 119910`.
  - `monthsToClear(640000, 9.1, 16600, 3000)` → `months 38`, `Math.round(interest) 98157`.
  - `monthsToClear(1200, 0, 100)` → `{ months: 12, interest: 0 }`.
  - `monthsToClear(100000, 12, 1000)` → `null`, because the payment only covers the interest.
  - `monthsToClear(5000, 9, 0)` → `null`.
  - `extraSteps(16600)`:
    - starts at 0 and ends at a value ≤ 8300 (50% of the EMI)
    - has at most 11 values
    - every step is a "nice" multiple: 1000 when the EMI is ≥10,000, 100 when it is ≥1,000, else 10
- [ ] **Step 2: Run, watch it fail.** `node --test src/lib/wealth/payoff.test.ts` → FAIL.
- [ ] **Step 3: Implement.** The algorithm, exactly (the numbers above depend on it):

  ```text
  r = annualRatePct / 1200; pay = emi + extra
  loop until balance <= 0.005 or months == 600:
    i = balance * r; if pay <= i return null
    interest += i; balance += i - pay; months++
  ```

  A 600-month cap returns `null`.
- [ ] **Step 4: Run, watch it pass.**
- [ ] **Step 5: Commit.** `feat(wealth): loan payoff maths`

### Task 3: Life cover and chart notes

**Files:**
- Create:
  - `client/src/lib/wealth/cover.ts`
  - `client/src/lib/wealth/notes.ts`
- Test:
  - `client/src/lib/wealth/cover.test.ts`
  - `client/src/lib/wealth/notes.test.ts`

**Interfaces:**
- Produces:
  - `lifeCover(s: Pick<WealthSummary, 'insurancePolicies' | 'hlvMetrics'>): { have: number; need: number; gap: number } | null`: `null` when there is no active `TERM_LIFE` policy.
  - `interface Note { n: 1 | 2 | 3; at: string; label: string; amount: number; tone: 'ink' | 'spot' }`
  - `chartNotes(s: WealthSummary, from: Date, to: Date): Note[]`
  - Extend `MFHolding` in `hooks/useMutualFunds.ts` with `investedAt?: string` (the server already returns it).

- [ ] **Step 1: Failing tests:**
  - `lifeCover`:
    - with policies TERM_LIFE 1,00,00,000, HEALTH 10,00,000 and need 1,60,00,000 → `{ have: 10000000, need: 16000000, gap: 6000000 }`.
    - with only HEALTH → `null`.
    - an inactive TERM_LIFE is ignored.
    - when have > need, gap is 0.
  - `chartNotes`:
    - takes loans (`createdAt`, amount `totalPrincipalInCents / 100`, tone `'spot'`), manual assets (`createdAt`, tone `'ink'`) and MF lump sums with `investedAt` (tone `'ink'`).
    - keeps only those inside `[from, to]`.
    - returns at most 3, the largest by amount, then sorted by date and numbered 1..3.
    - a holding with no date is skipped.
  - Labels:
    - `` `${loanName} taken` ``
    - `` `Added ${asset.name}` ``
    - `` `Bought ${first two words of schemeName}` ``
- [ ] **Step 2: Run, watch them fail.**
- [ ] **Step 3: Implement both files.**
- [ ] **Step 4: Run, watch them pass.**
- [ ] **Step 5: Commit.** `feat(wealth): life cover check and chart notes`

### Task 4: The edition (stories, weather, classifieds)

**Files:**
- Create: `client/src/lib/wealth/edition.ts`
- Test: `client/src/lib/wealth/edition.test.ts`

**Interfaces:**
- Consumes:
  - `toRows`, `movers`, `isCash` (Task 1)
  - `monthsToClear` (Task 2)
  - `lifeCover` (Task 3)
  - `hashSeed`, `mulberry32`
- Produces:
  - `type StoryKind = 'mover' | 'cash' | 'debt' | 'cover' | 'crypto' | 'fallback'`
  - `type Weather = { icon: '☀' | '◐' | '☂' | '≋'; word: 'bright' | 'calm' | 'clearing' | 'unsettled' | 'gusty' }`
  - `interface Story { kind: StoryKind; kicker: string; lead: string; accent: string; paras: string[]; weather: Weather }`
  - `interface Ad { tag: string; title: string; body: string }`
  - `interface Edition { no: number; story: Story; ads: Ad[] }`
  - `buildEdition(s: WealthSummary, opts: { seedKey: string; date: Date; money: (n: number) => string }): Edition`
  - `candidates(s, money): Story[]`: exported for tests

- [ ] **Step 1: Failing tests** (fixtures as plain objects shaped like `WealthSummary`):
  - **Candidates:**
    - Empty summary → `candidates` is exactly `['fallback']` kinds, and the fallback lead mentions "first edition".
    - Profitable stock → includes `'mover'`.
    - A loan → `'debt'`.
    - A CRYPTO holding → `'crypto'`.
    - Cash asset → `'cash'`.
    - Life cover with gap > 0 → `'cover'`.
    - Only a HEALTH policy → no `'cover'`.
  - **Determinism:** the same `seedKey` gives a deep-equal `Edition` twice. Across 30 different seed keys, at least 2 distinct story kinds appear when there are ≥3 candidates.
  - **Weighting:** over 600 seeds with candidates `mover`+`debt`+`cash`, `mover` count is between 1.5× and 2.6× the `debt` count.
  - **Edition number:** `no` = day of year. `2026-12-17` → 351, `2026-01-01` → 1.
  - **Ads:** `ads.length === Math.min(3, available templates)`, with no duplicate tags. With no data, ads is `[]`.
  - **Masking:** with `money: () => '••••'`, `JSON.stringify(edition)` contains no `₹`, `$` or `€`, and every money mention is `••••`.
  - **Weather:**
    - `'mover'` with total gain >10% → `bright`; `'mover'` with ≤10% → `calm`
    - `'debt'` → `clearing`
    - `'cover'` → `unsettled`
    - `'crypto'` → `gusty`
    - `'cash'` / `'fallback'` → `calm`
- [ ] **Step 2: Run, watch it fail.**
- [ ] **Step 3: Implement.**
  - Weighting: `mover` has weight 2; everything else weight 1.
  - Ad templates are the six in spec §6, each built only when its data exists:
    - For hire: cash > 0
    - Wanted: life gap > 0
    - Lost & found: `movers().down`
    - Notice: the steadiest asset, meaning the smallest |pct| among rows with `pct` not null
    - Free to a good home: the largest loan with an EMI, saying "one extra EMI a year saves N months", computed with `monthsToClear` using extra = emi/12
    - Seen around town: the first SIP's `sipDay`
  - Copy is short and playful, in the voice of the mockup.
- [ ] **Step 4: Run, watch it pass.**
- [ ] **Step 5: Commit.** `feat(wealth): seeded daily edition`

### Task 5: Section parser and the old routes

**Files:**
- Create:
  - `client/src/lib/wealth/section.ts`
  - `client/src/lib/wealth/section.test.ts`
- Modify (whole file replaced with a redirect):
  - `client/src/app/(app)/stocks/page.tsx`
  - `client/src/app/(app)/mutual-funds/page.tsx`

**Interfaces:**
- Produces:
  - `type Section = 'front' | 'markets' | 'debt' | 'cover'`
  - `parseSection(s: string | null, f: string | null): { section: Section; filter: Filter }`
  - `sectionHref(section: Section, filter?: Filter): string`
  - `SECTION_ANCHOR: Record<Section, string>` = `{ front: 'wp-front', markets: 'wp-markets', debt: 'wp-debt', cover: 'wp-cover' }`

- [ ] **Step 1: Failing tests:**
  - `parseSection(null, null)` → `{ section: 'front', filter: 'all' }`.
  - `('markets', 'stocks')` → markets/stocks.
  - `('MARKETS', 'x')` → markets/all: case-insensitive, and unknown values fall back.
  - `('nope', null)` → front.
  - `sectionHref('markets', 'funds') === '/wealth?s=markets&f=funds'`.
  - `sectionHref('front') === '/wealth'`.
- [ ] **Step 2: Run, watch it fail.**
- [ ] **Step 3: Implement the parser.**
  - Replace each old page with a server component that calls `redirect(sectionHref('markets', 'stocks'))` (or `'funds'` for mutual funds). Use the API the Next 16 docs give for `redirect` in a page.
  - The old page bodies stay in git history; no file deletion.
- [ ] **Step 4: Run tests → PASS.** Then `cd client && npx tsc --noEmit -p .` shows no new errors in these files.
- [ ] **Step 5: Commit.** `feat(wealth): section parser; /stocks and /mutual-funds redirect to Wealth`

### Task 6: Paper styles, masthead, tape and skeleton

**Files:**
- Modify: `client/src/app/globals.css` (append a `/* Wealth: The Daily You */` block)
- Create in `client/src/components/wealth/daily/`:
  - `Masthead.tsx`
  - `Tape.tsx`
  - `WealthSkeleton.tsx`

**Interfaces:**
- Consumes: `Row`, `formatMoney`, `formatPct`, `useDashboardStore`.
- Produces:
  - `<Masthead no={number} date={Date} asOf={string | null} weather={Weather} netWorth={number} onRefresh={() => void} refreshing={boolean} compact?={boolean} />`
    - `compact` is the 40px phone masthead without motto or dateline.
  - `<Tape rows={Row[]} />`
  - `<WealthSkeleton />`
  - CSS classes:
    - `.ft-paper` with the `--wp-*` tokens from the Global Constraints, light and dark
    - `.wp-tape` and `.wp-tape.is-paused`
    - `.wp-kicker`, `.wp-hl`, `.wp-sec`, `.wp-mono`, `.wp-serif`
    - `.wp-up`, `.wp-dn`
    - `.wp-hatch-1`…`.wp-hatch-4` (the four print patterns from the mockup)

- [ ] **Step 1: Write the CSS block.** Values are copied from the desktop mockup's `<style>`, renamed to the `--wp-*` / `.wp-*` prefixes. The tape reuses the existing `@keyframes ft-marquee` and gets `animation: none` under `prefers-reduced-motion`.
- [ ] **Step 2: Build `Masthead`.**
  - Strip:
    - Left: "Markets edition · No. {no}".
    - Right: "Prices as of {HH:MM} · next check {HH:MM+4h}", or "Prices not checked yet".
  - Masthead and motto.
  - Dateline:
    - Weather.
    - The date via `toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })`.
    - "One reader · {money(netWorth)}".
    - An eye toggle (aria-label "Hide amounts" / "Show amounts") wired to `togglePrivacyMode`.
    - A Refresh button (aria-busy while refreshing).
- [ ] **Step 3: Build `Tape`.**
  - Items, in order:
    1. Stock, crypto and fund rows: symbol, price formatted with `formatMoney`, and `formatPct(pct, true)` with ▲/▼.
    2. Home rows: their value.
    3. Loans: "{name} {money} left".
  - Show the list twice, the second copy `aria-hidden`.
  - A real `<button aria-pressed>` labelled "Pause ticker" / "Play ticker" toggles `.is-paused`. Hover and focus-within also pause.
  - Under reduced motion the tape is a static, scrollable row and the button is hidden.
  - Render nothing when there are no rows.
- [ ] **Step 4: Build `WealthSkeleton`.** It mirrors the masthead and lead using `Skeleton` from `components/ui/Skeleton.tsx`.
- [ ] **Step 5: Verify.**
  - Run `cd client && npx tsc --noEmit -p .`. Expected: no errors in the new files.
  - Run `npm test`. Expected: all pass.
- [ ] **Step 6: Commit.** `feat(wealth): paper styles, masthead, tape, skeleton`

### Task 7: Engraved net-worth chart

**Files:**
- Create:
  - `client/src/lib/wealth/chart.ts`
  - `client/src/lib/wealth/chart.test.ts`
  - `client/src/components/wealth/daily/NetWorthChart.tsx`

**Interfaces:**
- Consumes: `HistoryPoint` (`hooks/useWealthHistory.ts`), `Note` (Task 3).
- Produces:
  - `chartGeometry(points: { t: number; v: number }[], w: number, h: number): { path: string; area: string; ticks: { y: number; v: number }[]; xs: number[] } | null`: returns `null` when there are fewer than 2 points.
  - `<NetWorthChart history={HistoryPoint[]} now={number} notes={Note[]} variant="desktop" | "phone" />`

- [ ] **Step 1: Failing tests:**
  - `chartGeometry([{t:1,v:5}], 760, 230)` → `null`.
  - Two points give a path starting with `M` and an area path ending with `Z`.
  - There are exactly 3 ticks, evenly spaced in value from min to max, rounded to "nice" numbers.
  - A flat series doesn't divide by zero (all y values are finite).
- [ ] **Step 2: Run, watch it fail.**
- [ ] **Step 3: Implement `chartGeometry`** with smooth curves, the same look as the mockup's cubic `S` segments.
- [ ] **Step 4: Build `NetWorthChart`.**
  - Data: `history` plus `{ now }` as the last point.
  - When `chartGeometry` returns `null`, render the box "Your chart starts next month".
  - Desktop shows the 760×280 view:
    - Hatched area, 2.4px ink line, dashed gridlines.
    - y labels via `formatMoney(v, { compact: true })`.
    - Month labels via `toLocaleDateString(undefined, { month: 'short' })`.
    - Note stems with italic serif labels; spot tone for loans.
    - A red-hatched band over the month a loan note falls in.
    - The "You are here · {money}" dot with a ring.
  - Phone:
    - Shows a 280×120 view with numbered circles.
    - Under it, a chip row of the note labels. Tapping a chip sets the active note, which gets a thicker ring.
  - `role="img"` with aria-label "Net worth over the last 12 months, from {first} to {last}". Masked → "Net worth over the last 12 months".
- [ ] **Step 5: Run `npm test` → PASS.** Commit: `feat(wealth): engraved net-worth chart`

### Task 8: Lead story and side column

**Files:**
- Create in `client/src/components/wealth/daily/`:
  - `LeadStory.tsx`
  - `Rail.tsx`

**Interfaces:**
- Consumes: `Story`, `Weather`, `Row`, `movers`, `NetWorthChart`, `lifeCover`, `WealthSummary`.
- Produces:
  - `<LeadStory story={Story} chart={ReactNode} filedAt={string} collapsible?={boolean} />`
  - `<Rail s={WealthSummary} rows={Row[]} variant="desktop" | "phone" />`. Phone: the quote as three tiles (own / owe / cover) and movers as a sideways scroll-snap row; no breakdown.
  - `<Breakdown allocation={AllocationSlice[]} />`: exported from `Rail.tsx`, also used at the top of phone Markets.

- [ ] **Step 1: Build `LeadStory`.**
  - Kicker; headline `{lead} <em>{accent}</em>`.
  - Byline: "By your portfolio desk · {N} min read · Filed {HH:MM}". N = max(1, round(words / 200)).
  - Then the chart, then the story paragraphs. Two columns with a drop cap on desktop.
  - With `collapsible` (phone), show the first paragraph plus a "Read the full story" button with `aria-expanded`.
- [ ] **Step 2: Build `Rail`.**
  - **Quote box:**
    - The big net worth.
    - "▲ {money(totalPnl)} on investments ({pct})". Coloured by sign, with ▼ when negative.
    - Then You own `totalAssets`, You owe `totalLiabilities`, and "Insured for (all policies)" `totalInsuranceCoverage`.
  - **Movers:** `movers(rows)`, each with a big serif arrow. Hidden when both are empty.
  - **Breakdown:** a stacked bar from `s.allocation`. The four largest slices get `.wp-hatch-1..4`, the rest merge into a paper "Other". Each has a legend entry "{label} {pct}%".
- [ ] **Step 3: Verify.** `npx tsc --noEmit -p .` is clean for these files.
- [ ] **Step 4: Commit.** `feat(wealth): lead story and side column`

### Task 9: Markets listings, Debt desk, Cover desk

**Files:**
- Create in `client/src/components/wealth/daily/`:
  - `Listings.tsx`
  - `HoldingRow.tsx`
  - `DebtDesk.tsx`
  - `CoverDesk.tsx`
- Test: `client/src/lib/wealth/payoff.test.ts`. Add a test there for `loanView`, below.
- Modify: `client/src/lib/wealth/payoff.ts`

**Interfaces:**
- Consumes:
  - `Row`, `filterRows`, `Filter`
  - `monthsToClear`, `addMonths`, `extraSteps`, `lifeCover`
  - `useDeleteStock`, `useDeleteMFHolding`, `useDeleteAsset`, `usePayPremium`, `useDeleteInsurance`, `useMFNavHistory` from `hooks/usewealth.ts`
- Produces:
  - `loanView(l: Liability, today: Date): { done: number; balance: number; principal: number; emi: number | null; base: { months: number; interest: number } | null; freeOn: Date | null }`: in `payoff.ts`.
  - `<Listings rows={Row[]} filter={Filter} onFilter={(f) => void} variant="desktop" | "phone" />`
  - `<DebtDesk liabilities={Liability[]} />`
  - `<CoverDesk s={WealthSummary} />`

- [ ] **Step 1: Failing `loanView` tests:**
  - Principal 800000_00 cents, balance 640000_00 cents, EMI 16600_00 cents, rate 9.1 → `done 0.2`, `emi 16600`, `base.months 46`.
  - `emiInCents` undefined → `emi null`, `base null`, `freeOn null`.
  - `emiInCents` 0 → same as undefined.
- [ ] **Step 2: Run, watch it fail; implement `loanView`; run, watch it pass.**
- [ ] **Step 3: Build `Listings` and `HoldingRow`.**
  - **Phone:**
    - Filter chips: All · Stocks · Funds · Crypto · Home.
    - Each row: symbol, sub, value, ▲/▼ pct, and a trend line.
      - Funds: `useMFNavHistory(schemeCode, '1Y')`, fetched only when the row is in view (IntersectionObserver) or expanded.
      - Stocks: a straight line from `invested / qty` to `price`.
      - Home: no line.
    - The row is a `<button aria-expanded>`. Only one row is open at a time.
    - Expanded, it shows: Bought at, Up/Down by, Share of you (`value / totalAssets`), Price checked, and **Remove**. Remove uses `window.confirm`, then the matching delete hook.
  - **Desktop:** columns as in the mockup:
    - Stocks: stock + crypto rows.
    - Funds: fund rows, with a SIP sub-line "SIP {money} on the {day}".
    - At home: home rows.
    - Same rows, expanding inline.
- [ ] **Step 4: Build `DebtDesk`.**
  - The largest loan by balance, built from `loanView`:
    - Road bar: hatched done part; car marker 🚗 at `done`; 🏁 at the end.
    - "Taken {Mon YYYY} · {principal}" and "Free {Mon YYYY}".
  - **Slider:**
    - `<input type="range">` over `extraSteps(emi)`, labelled "Extra each month".
    - Output: "Free by", and "Saves {interest} in interest, N months sooner". At 0: "Your current plan".
  - `emi null` → "No fixed EMI", and no slider.
  - `base null` with an EMI → "At this EMI the loan doesn't shrink".
  - Other loans are listed below. "Next up" lists each loan's `dueDate`, when it is set.
  - No loans → a quiet "No loans. Nice." line.
- [ ] **Step 5: Build `CoverDesk`.**
  - **Have vs need:** from `lifeCover`. When it is `null`, show an invitation "Add a life policy to check your family's cover" that opens Add → Policy (an `onAdd` prop).
  - **Ticket stubs, one per active policy:**
    - Name, cover and premium/frequency.
    - The stub side shows the `nextDueDate` day and month.
    - `.is-due` (red) when within 30 days.
    - Actions: **Mark paid** (`usePayPremium`), and **Remove** with a confirm.
- [ ] **Step 6: Run `npm test` → PASS;** `npx tsc --noEmit -p .` clean.
- [ ] **Step 7: Commit.** `feat(wealth): markets listings, debt desk, cover desk`

### Task 10: Classifieds and the Add sheet

**Files:**
- Create in `client/src/components/wealth/daily/`:
  - `Classifieds.tsx`
  - `AddSheet.tsx`
  - `forms.tsx`

**Interfaces:**
- Consumes:
  - `Ad`
  - `useAddStock`, `useStockSearch`, `useAddMFLumpsum`, `useAddMFSip`, `useMFSearch`, `useAddAsset`, `useAddLiability`, `useAddInsurance` (`hooks/usewealth.ts`)
- Produces:
  - `<Classifieds ads={Ad[]} max={number} />`
  - `type AddKind = 'stock' | 'fund' | 'sip' | 'asset' | 'loan' | 'policy'`
  - `<AddSheet open={boolean} kind={AddKind | null} onClose={() => void} />`

- [ ] **Step 1: Build `Classifieds`.** A boxed ad per item: tag, serif title, body. Nothing renders for an empty list.
- [ ] **Step 2: Move the five forms.**
  - Move `AddStockModal`, `AddMFModal`, `AddAssetModal`, `AddLiabilityModal` and `AddInsuranceModal` out of the old `wealth/page.tsx` (lines ~1184–1385) into `forms.tsx`, as `StockForm`, `FundForm({ sip })`, `AssetForm`, `LoanForm` and `PolicyForm`.
  - Keep their fields, payloads and hooks exactly.
  - Restyle them with the paper tokens.
  - Replace every "(₹)" label with `currencySymbol()` from `lib/format.ts`.
  - Each takes `onDone`.
- [ ] **Step 3: Build `AddSheet`.**
  - It is a `<dialog>`, opened with `showModal()`, so Escape and focus trapping come from the browser.
  - It is a bottom sheet on phone, centred on desktop. Clicking the backdrop closes it.
  - It starts on a type picker (Stock · Fund · SIP · Asset · Loan · Policy), or straight on `kind` when that is given.
  - It closes when a form calls `onDone`.
- [ ] **Step 4: Verify.** `npx tsc --noEmit -p .` is clean.
- [ ] **Step 5: Commit.** `feat(wealth): classifieds and add sheet`

### Task 11: Page assembly, phone sections, shared masking

**Files:**
- Modify: `client/src/app/(app)/wealth/page.tsx` (the whole file is replaced)
- Create: `client/src/components/wealth/daily/PhoneSections.tsx`

**Interfaces:**
- Consumes: everything above, plus:
  - `useWealth`, `useWealthHistory('1Y')`, `useAppStore`, `useDashboardStore`, `useIsPhone`
  - `useSearchParams` and `useRouter` (Next 16; check the docs for whether a Suspense boundary is needed)
- Produces:
  - `<PhoneSections section={Section} onSection={(s) => void}>{{ front, markets, debt, cover }}</PhoneSections>`

- [ ] **Step 1: Write `page.tsx`.**
  - Loading → `WealthSkeleton`.
  - Error → the quiet "Couldn't load your paper" box with Try again (`refetch`).
  - Otherwise:
    - Compute `rows = toRows(data)` and `edition = buildEdition(data, { seedKey: \`${user?.id ?? 'guest'}:${localDate}\`, date: now, money: (n) => formatMoney(n, { masked }) })`.
    - Compute `notes = chartNotes(data, now − 12 months, now)` and `asOf` = the newest of `lastSynced.stocks` / `lastSynced.mutualFunds`.
  - **Desktop and tablet**, in the spec §5.1 order, each section wrapped in `id={SECTION_ANCHOR[...]}`:
    1. Masthead, then Tape.
    2. A 12-column grid: LeadStory (8) and Rail (4).
    3. The fold, 4 columns: Listings (desktop), DebtDesk, CoverDesk.
    4. Classifieds (`max 3`).
    5. A header "+ Add" button that opens AddSheet.

    On mount, if `?s` is not `front`, `scrollIntoView` the anchor (`f=funds` → the Funds column).
  - **Phone:** `Masthead compact` plus `PhoneSections`:
    - **Front:** Tape, LeadStory `collapsible` with the phone chart, `Rail variant="phone"`, and Classifieds `max 2`.
    - **Markets:** Breakdown, then Listings phone.
    - **Debt:** DebtDesk.
    - **Cover:** CoverDesk.
    - A floating "+ Add" button sits above the tab bar.
  - Delete the old page's `GLOBAL_CSS`, fonts and `useWealthStore` use along with the old file contents.
- [ ] **Step 2: Build `PhoneSections`.**
  - The pinned masthead tabs are `role="tablist"`, with four `role="tab"` buttons ("Front · Markets · Debt · Cover").
  - Below them is a horizontal `scroll-snap-type: x mandatory` track with four full-width `role="tabpanel"` panels, each scrolling vertically.
  - Tapping a tab scrolls the track. A scroll settling on a panel calls `onSection`. The page mirrors the section to `?s=` with `router.replace` (`scroll: false`).
  - Arrow keys move between tabs.
  - The "A1 ● ○ ○ ○" pager pill sits above the tab bar.
- [ ] **Step 3: Verify.**
  - Run `npx tsc --noEmit -p .` and `npm test`: both clean.
  - Run `npx eslint "src/app/(app)/wealth" src/components/wealth/daily src/lib/wealth`: clean.
- [ ] **Step 4: Commit.** `feat(wealth): assemble The Daily You page with phone sections and shared masking`

### Task 12: Verification against Docker

**Files:** none (fix commits only if checks fail).

- [ ] **Step 1: Start the stack.**
  - `docker compose up -d`: Postgres `fintrack-pg-local` on 5434.
  - Backend: `server/backend` on 3001.
  - Client: `npm run build && npx next start -p 3123`.
  - Make sure the demo account has at least one each of: NSE stock, US stock, crypto, a fund with SIP, a fund lump sum, the cash asset "Savings account", Gold, a loan with an EMI, TERM_LIFE and HEALTH. Add any that are missing through the API with the demo token.
- [ ] **Step 2: Screenshots.** Capture `/wealth` at 390, 768, 1280 and 1920px, in light and dark, with reduced motion on and off. Also capture `?s=markets&f=funds`, `?s=debt` and `?s=cover`, and the empty account. Expected: no console errors, layout matches the mockups, and none of these show:
  - overflow
  - a "today" label
  - a literal currency outside `formatMoney`
- [ ] **Step 3: Interactions.**
  - Pause the ticker.
  - Expand a holding, then Remove it (on a throwaway holding).
  - Move the slider.
  - Mark a premium paid.
  - Add one stock through the Add sheet.
  - Hide amounts on Wealth, then open the dashboard: amounts are hidden there too.
  - `/stocks` and `/mutual-funds` land on Markets.
- [ ] **Step 4: Contrast.** Run the contrast checker on light and dark. Expected: 0 AA failures.
- [ ] **Step 5: Final test run.** `npm test`: all pass. Record the results in the ledger.
