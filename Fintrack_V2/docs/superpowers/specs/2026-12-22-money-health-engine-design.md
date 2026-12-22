# Money Health engine (project A of A, B, C)

Status: DRAFT, awaiting approval from Team Evatril. Date: 2026-12-22.
Order agreed with Team Evatril: **A** (this doc) → **B** (capture missing data) → **C** (tax, retirement, estate). B and C get their own design docs after A ships.
Related: `2026-12-22-copilot-actions-design.md` (copilot commands, CA/CFA advisors). A feeds it.

## Intent and why

Team Evatril wants the app to cover all six pillars of personal finance (income and cash flow, saving and liquidity, debt and credit, investing, insurance, tax/retirement/estate), in the screens and in the copilot. Today:

- Real data exists for parts of pillars 1 to 5. Pillar 6 has no in-app data.
- `GET /dashboard/insights` already runs real rules, but they cover spending only (anomalies, budget alerts, savings rate).
- The **Insights page does not use it**. `client/src/app/(app)/insights/page.tsx` shows hard-coded sample cards and stats (for example "₹935 avg daily spend"). Users see invented numbers.
- The copilot answers only from a data dump sent to a free-tier model.

A builds one rule-based engine that turns the user's real data into a status per pillar, and uses it everywhere. No AI model is involved.

## Goals

1. `GET /health` returns an honest status for each of the six pillars, computed from the user's own data.
2. The Insights page shows real Money Health, with no hard-coded numbers anywhere.
3. The copilot greeting and "how am I doing" style questions use the same results (rules, not the model), so they work when the free quota is out.
4. Pillars without enough data say so and say what is needed, instead of guessing.
5. Thresholds live in a per-region rules file, not in code (global-product rule).

## Non-goals

- No schema changes and no new tables in A (B adds data capture).
- No tax, retirement, nominee or estate logic (C). Pillar 6 shows "not set up yet" with an honest explanation.
- No score history, push notifications or emails.
- No new copilot actions (separate design).

## Anti-goals

- Any number on screen that is not computed from the user's records.
- A confident verdict on thin data (for example "emergency fund: bad" with two days of history).
- Treating cents and plain currency units as the same (see constraints).
- A single "score" that hides which pillars were left out.

## Constraints and facts found in the code

- **Mixed units.** `Transaction`, `Budget`, `Goal`, `MutualFundHolding`, `StockHolding` hold plain currency numbers. `Asset`, `Liability`, `Insurance` hold **cents** (Int or BigInt, `*InCents`, `sumInsured`, `premiumAmount`). `StockHolding.currentPrice` is already converted to ₹. The facts loader must convert everything to one unit once, so no check ever sees mixed units.
- `Transaction.date` is a `YYYY-MM-DD` string; `Transaction.type` is `income` or `expense`.
- `Asset.type` is only `Market` or `Manual`; there is no "liquid/cash" flag. A treats Manual assets as the liquid estimate and labels it an estimate. B adds an explicit flag.
- There is no user age, risk profile, region or currency on `User`. A uses a default region (`IN`) in the rules file, with the region id passed in so more regions are a data addition.
- Existing pieces to reuse: `DashboardService.getInsights` (keep as the "alerts" feed, do not rewrite), `useDashboard` hooks, the `WealthModule` services for asset totals, `PrismaService`.
- JWT guard and `@CurrentUser()` as in other controllers.
- Client is Next 16.2: **read `client/node_modules/next/dist/docs/` before writing client code** (see `client/AGENTS.md`).

## Approaches considered

- **A1. One server engine of pure check functions (chosen).** `FactsLoader` reads and normalises data; each pillar is a pure function `(facts, rules) => Pillar`. Used by the Insights page and the copilot alike, easy to test, no network beyond the database.
- A2. Compute in the browser from existing endpoints. Rejected: the copilot and future apps could not reuse it and the unit mixing would be repeated per client.
- A3. Grow `getInsights` into everything. Rejected: it is spending-focused, mixes alert generation with scoring, and would become one large method.

## Design

### Backend: `modules/health/`

- `facts.loader.ts`: one query batch (transactions for the last 12 months, budgets, goals, assets, liabilities, stocks, mutual funds, insurance, latest net-worth snapshot). Returns a `Facts` object in **major currency units** with derived values: monthly income and expense averages over completed months (falls back to the current month with a `thin: true` flag when under 2 completed months), liquid estimate, total debt, total EMI, holdings by type.
- `rules/IN.ts` (and a `rules/index.ts` selecting by region id): thresholds as data: emergency fund months (target 6, minimum 3), savings rate target 20%, EMI-to-income limit 40%, high-interest rate 12%, single-holding concentration 25%, term cover 10× annual income, minimum months of history 2.
- `pillars/*.ts`, one file per pillar, each exports `check(facts, rules): Pillar`:
  1. `cashflow`: savings rate, income vs expense trend, budget adherence (spend vs limit per category), top category. Flags the single largest "leak" category by growth versus its 3-month average.
  2. `liquidity`: months of essential expenses covered by the liquid estimate; short-term goals (target date within 24 months) listed as "keep out of market risk".
  3. `debt`: EMI-to-income ratio, share of debt above the high-interest rate, payoff order by highest rate first (avalanche) with the smallest-balance alternative named.
  4. `investing`: allocation by asset type, largest single holding share, SIP count and monthly SIP total. Reports allocation and concentration only; target-mix advice needs age and risk profile (B).
  5. `insurance`: has active health cover; has active term life; term sum insured against income × multiplier; premiums due in 30 days.
  6. `tax-retirement-estate`: always `nodata` in A, with `dataNeeded` listing what C will ask for.
- `Pillar` shape: `{ id, name, advisor: 'CA'|'CFA', status: 'good'|'watch'|'act'|'nodata', headline, metrics: [{label, value}], next: { label, kind: 'open'|'ask', target } , note?, dataNeeded? }`. Advisor mapping: CA = cashflow, debt, insurance, tax/estate; CFA = liquidity, investing.
- `health.service.ts`: runs the six checks and builds `{ score, covered, total, pillars }`. Score = mean of pillar points over pillars that have data (good 100, watch 60, act 25), `covered` = how many of the six had data. The score is shown only with "based on N of 6 areas".
- `health.controller.ts`: `GET /health`, behind `JwtAuthGuard`.
- Thin data rule: any check with under `minMonths` of history returns `nodata` with a "keep logging for N more weeks" note, not a verdict.

### Copilot hook (small)

- `CopilotService`: add `health` (the pillar list) to the snapshot it already builds, and make the greeting a rule-built sentence from the worst `act` pillar (or the best `good` one), no model call.
- Answers to "how am I doing", "emergency fund", "can I afford ..." style questions are templated from the matching pillar when the model quota is out. The command parser design owns the wider intent routing.

### Frontend: Insights page

- Replace the hard-coded `INSIGHTS` and `STATS` with data from `GET /health` (new `useHealth` hook, same React Query pattern as `useDashboard`) and the existing `useInsights` alerts.
- Layout: header with the score ring and "based on N of 6 areas"; six pillar cards (status chip, headline, two metrics, one next-action button); below, the existing alert list. Empty state when there is no data at all: "Add a few transactions and I will start checking your money."
- `nodata` cards are visually calm (not red) and show what to add. Status never relies on colour alone (icon + text label).
- Next actions open the right screen (`/budget`, `/wealth`, `/goals`) or the copilot with a prefilled question.
- Accessibility: card list is a labelled region, touch targets at least 44 px, contrast per existing tokens, reduced motion respected for the ring animation.

### Tests

- `pillars/*.spec.ts`: table-driven good / watch / act / nodata cases per pillar, including the thin-data case.
- `facts.loader.spec.ts`: a user with cents-based assets and plain-number transactions yields consistent major units (the bug this design is built to prevent).
- `health.service.spec.ts`: score ignores `nodata` pillars; `covered` is correct; empty account returns six `nodata` and no score.
- Client: one test that the page renders no card text when the API returns no data other than the empty state (no sample numbers left).

## Decisions made by the designer (Team Evatril did not choose these)

- Manual assets count as the liquid estimate until B adds a flag; the card says "estimate".
- Default thresholds (6 months, 20%, 40%, 12%, 25%, 10× income) are common rules of thumb, kept in the region file so Team Evatril or a CA can tune them.
- Default region `IN` until a user setting exists.
- Score weights are equal across pillars.
- Behaviour/hygiene topics (impulse spending, document locations, scam safety) are left to B.

## Left to the builder

- Exact wording of headlines and notes (plain words, one example number each).
- Query batching and the last-12-months window size.
- Component split inside the Insights page.

## What A leaves for B and C

- B: income stream tag (active/passive), recurring and subscription detection, credit score and utilisation, liquidity flag on assets, target allocation by age and risk, insurance adequacy refinements, behaviour and hygiene checks.
- C: tax regimes and deductions, capital gains, retirement corpus, nominees and will checklist; the region rules table with its yearly update owner.

Record this decision in the area record and the MKB change log (the MKB could not be opened this session).
