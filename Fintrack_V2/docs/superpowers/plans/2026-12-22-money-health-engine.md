# Money Health Engine Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A rule-based `GET /health` engine that scores six money pillars from the user's real data, shown on the Insights page and used by the copilot greeting and fallback answers.

**Architecture:** `buildFacts` normalises raw Prisma rows into one unit (major currency) once. Six pure `check(facts, rules)` functions each return a `Pillar`. `HealthService` loads rows, runs the checks and aggregates a score. The client renders the report; hard-coded sample data is deleted.

**Tech Stack:** NestJS 11, Prisma 7, Jest (server, `*.spec.ts`), Next 16.2 + React 19 + React Query, Node test runner (client, `*.test.ts`).

**Spec:** `docs/superpowers/specs/2026-12-22-money-health-engine-design.md`

## Global Constraints

- No AI model call anywhere in A. Everything is rules and arithmetic.
- No schema changes, no migrations.
- Thresholds live only in `rules/<REGION>.ts`; default region `IN`; region id is a parameter of every check.
- `Transaction`, `Budget`, `Goal`, `MutualFundHolding`, `StockHolding` = plain currency units. `Asset`, `Liability`, `Insurance` = **cents** (`Int`/`BigInt`). Divide by 100 exactly once, in `buildFacts`.
- Fewer than `minCompletedMonths` (2) completed months of history → `nodata`, never a verdict.
- Score shown only with "based on N of 6 areas". Pillar points: good 100, watch 60, act 25; `nodata` excluded.
- `BigInt` must never reach JSON: convert with `Number()` in `buildFacts`.
- Client: read `client/node_modules/next/dist/docs/` before writing client code (`client/AGENTS.md`).
- Every commit message ends with `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`.
- Org rules: claim the job on the area to-do, check open PRs, branch from the latest `staging`, PR into `staging` (never `main`).

## Review Focus

- Brand-new user with zero rows: six `nodata`, `score: null`, page shows the empty state, nothing throws (Tasks 5, 7).
- Cents vs plain units mixed in one account: all metrics in one unit (Task 1).
- Only current-month data: thin-data `nodata`, not a verdict (Tasks 1, 2).
- Zero income or zero expenses: no `NaN` or `Infinity` in any metric string (Tasks 2 to 4).
- `null` EMI, `null` goal date, SIP fields null, `BigInt` insurance amounts, yearly budgets: handled without throwing and JSON-serialisable (Tasks 1, 3, 4, 5).

## File Structure

Server, new folder `server/backend/src/modules/health/`:
- `health.types.ts`: shared types (Task 1)
- `rules/IN.ts`, `rules/index.ts`: thresholds (Task 1)
- `facts.ts`: `buildFacts` pure normaliser (Task 1)
- `pillars/cashflow.ts`, `liquidity.ts`, `debt.ts`, `investing.ts`, `insurance.ts`, `tax-retirement-estate.ts` + `*.spec.ts` (Tasks 2 to 4)
- `facts.loader.ts`: Prisma reads (Task 5)
- `health.service.ts`, `health.controller.ts`, `health.module.ts` (Task 5)
- `copy.ts`: `greetingFrom`, `answerFrom` pure text helpers (Task 6)

Modify: `app.module.ts`, `copilot/copilot.module.ts`, `copilot/copilot.service.ts`, `copilot/copilot.controller.ts`.
Client: `src/lib/health/view.ts`, `src/hooks/useHealth.ts`, `src/components/health/ScoreRing.tsx`, `PillarCard.tsx`, `src/app/(app)/insights/page.tsx`, `src/store/useDockStore.ts`, `src/components/shell/CopilotPanel.tsx`.

---

### Task 0: Branch and claim

- [ ] **Step 1:** Run `gh pr list --state open` and confirm nothing overlaps `modules/health` or the Insights page. Record the job as claimed on the project's to-do.
- [ ] **Step 2:** `git fetch origin` then `git switch -c feat/money-health origin/staging`. If `origin/staging` does not exist, stop and ask Team Evatril (the repo currently lists only `main` and `feat/*`).

### Task 1: Types, rules, and `buildFacts`

**Files:** Create `health.types.ts`, `rules/IN.ts`, `rules/index.ts`, `facts.ts`, `facts.spec.ts` under `server/backend/src/modules/health/`.

**Interfaces:**
- Produces (`health.types.ts`):
  - `type Status = 'good'|'watch'|'act'|'nodata'`; `type PillarId = 'cashflow'|'liquidity'|'debt'|'investing'|'insurance'|'tax-retirement-estate'`
  - `interface Metric { label: string; value: string }`; `interface NextAction { label: string; kind: 'open'|'ask'; target: string }`
  - `interface Pillar { id: PillarId; name: string; advisor: 'CA'|'CFA'; status: Status; headline: string; metrics: Metric[]; next?: NextAction; note?: string; dataNeeded?: string[] }`
  - `interface HealthReport { score: number|null; covered: number; total: 6; region: string; pillars: Pillar[] }`
  - `interface Rules { region: string; emergencyMonthsTarget: 6; emergencyMonthsMin: 3; savingsRateTarget: 0.2; savingsRateMin: 0.1; emiToIncomeLimit: 0.4; emiToIncomeWatch: 0.3; highInterestRate: 12; concentrationLimit: 0.25; termCoverMultiple: 10; minCompletedMonths: 2; shortGoalMonths: 24; leakGrowth: 0.3; dueSoonDays: 30 }` (field types `number`; the literals above are the `IN` values).
  - `interface RawData { transactions: {amount:number;type:string;category:string;date:string}[]; budgets: {category:string;limit:number;period:string}[]; goals: {name:string;targetAmount:number;currentAmount:number;targetDate:Date|null}[]; assets: {name:string;type:string;currentValueInCents:number}[]; liabilities: {loanName:string;category:string;remainingBalanceInCents:number;emiInCents:number|null;interestRate:number}[]; stocks: {companyName:string;quantity:number;currentPrice:number}[]; funds: {schemeName:string;units:number;currentNAV:number;isSIP:boolean;sipAmount:number|null}[]; insurance: {type:string;sumInsured:bigint;premiumAmount:bigint;frequency:string;nextDueDate:Date;isActive:boolean}[] }`
  - `interface Facts` with: `now: Date; region: string; completedMonths: number; thin: boolean; avgIncome: number; avgExpense: number; currentMonth: {key:string;income:number;expense:number;byCategory:Record<string,number>}; categoryAvg3m: Record<string,number>; budgets: {category:string;monthlyLimit:number}[]; goals: {name:string;targetAmount:number;currentAmount:number;monthsLeft:number|null}[]; liquid: number; liabilities: {name:string;category:string;balance:number;emi:number;rate:number}[]; holdings: {name:string;type:'stock'|'fund'|'manual';value:number}[]; sipCount: number; sipMonthly: number; insurance: {type:string;sumInsured:number;premium:number;nextDueDate:Date}[]`
- Produces: `getRules(region: string): Rules` (`rules/index.ts`, unknown region falls back to `IN`); `buildFacts(raw: RawData, now: Date, region: string): Facts` (`facts.ts`).

- [ ] **Step 1: Write failing tests in `facts.spec.ts`:**
  - `converts cents and plain units to one unit`: a 5,000,000-cent Manual asset and a 12000 income transaction give `liquid === 50000` and `avgIncome === 12000` (months complete), with a ₹450 expense not scaled.
  - `thin when under two completed months`: transactions only in `now`'s month → `completedMonths === 0`, `thin === true`, `avgIncome` equals the current month's income.
  - `yearly budget becomes monthly`: `{limit: 12000, period: 'yearly'}` → `monthlyLimit === 1000`.
  - `tolerates nulls and bigint`: `emiInCents: null` → `emi === 0`; `targetDate: null` → `monthsLeft === null`; `sumInsured: 1000000n` → `10000` as a `number`; `JSON.stringify(facts)` does not throw.
  - `inactive insurance excluded`.
- [ ] **Step 2:** `cd server/backend && npx jest src/modules/health/facts.spec.ts` → FAIL (module missing).
- [ ] **Step 3:** Implement the types, `rules/IN.ts` (values from the Interfaces block), `getRules`, and `buildFacts`. Before writing `liquid` and `holdings`, read `wealth/wealth.service.ts` and mirror how it avoids double counting `Asset` rows of type `Market` against `StockHolding`/`MutualFundHolding`; write that rule as a comment. Liquid estimate = `Manual` assets. Averages use completed months among the last 12, falling back to the current month when `thin`. `categoryAvg3m` = per-category expense average over the 3 months before the current one.
- [ ] **Step 4:** Re-run the spec → PASS.
- [ ] **Step 5:** `git add server/backend/src/modules/health && git commit -m "feat(health): types, region rules and facts normaliser"`.

### Task 2: Pillars `cashflow` and `liquidity`

**Files:** Create `pillars/cashflow.ts`, `pillars/liquidity.ts`, `pillars/cashflow.spec.ts`, `pillars/liquidity.spec.ts`.

**Interfaces:**
- Consumes: `Facts`, `Rules`, `Pillar` (Task 1).
- Produces: `checkCashflow(f: Facts, r: Rules): Pillar` (`advisor: 'CA'`, `id: 'cashflow'`, `name: 'Income and cash flow'`); `checkLiquidity(f: Facts, r: Rules): Pillar` (`advisor: 'CFA'`, `id: 'liquidity'`, `name: 'Saving and liquidity'`). Add a shared helper `fmt(n: number): string` and `pct(n: number): string` in `pillars/format.ts`; both return plain strings with no `NaN`/`Infinity`.

- [ ] **Step 1: Write failing tests.** Cashflow: `good at 25% savings rate`, `watch at 12%`, `act at 3%`, `nodata when thin`, `nodata when income is zero` (assert no metric value matches `/NaN|Infinity/`), `watch when a budget is overspent even at 30% savings`, `names the leak category growing 30% over its 3-month average` (note contains the category). Liquidity: `good at 7 months`, `watch at 4`, `act at 1`, `nodata when avgExpense is 0`, `nodata when thin`, `lists goals due within 24 months in the note`, `metric labelled estimate`.
- [ ] **Step 2:** `npx jest src/modules/health/pillars/cashflow.spec.ts src/modules/health/pillars/liquidity.spec.ts` → FAIL.
- [ ] **Step 3:** Implement per spec §Design: savings rate = (avgIncome − avgExpense)/avgIncome against `savingsRateTarget`/`savingsRateMin`; months = `liquid / avgExpense` against `emergencyMonthsTarget`/`emergencyMonthsMin`. `nodata` results set `dataNeeded` and a "keep logging" note. Give each non-`nodata` result a `next` action (`open` `/budget` or `/goals`, or `ask` with a question string).
- [ ] **Step 4:** Re-run → PASS.
- [ ] **Step 5:** Commit `feat(health): cashflow and liquidity checks`.

### Task 3: Pillars `debt` and `investing`

**Files:** Create `pillars/debt.ts`, `pillars/investing.ts` and their `.spec.ts`.

**Interfaces:**
- Consumes: Task 1 types, `fmt`/`pct` (Task 2).
- Produces: `checkDebt(f, r): Pillar` (`advisor: 'CA'`, `id: 'debt'`, `name: 'Debt and credit'`); `checkInvesting(f, r): Pillar` (`advisor: 'CFA'`, `id: 'investing'`, `name: 'Investing'`).

- [ ] **Step 1: Write failing tests.** Debt: `no loans recorded is good with a note to add loans`, `good at 15% EMI-to-income`, `watch at 35%`, `act at 45%`, `high-interest balance (rate ≥ 12) makes it at least watch`, `payoff order lists highest rate first` (note names loans in order), `zero income does not produce NaN` (falls back to the rate check only). Investing: `nodata with no holdings`, `good with 4 even holdings`, `watch when one holding is 40%`, `watch with fewer than 3 holdings`, `never returns act`, `counts SIPs and totals monthly SIP` (metrics), `allocation percentages sum to 100`.
- [ ] **Step 2:** Run both specs → FAIL.
- [ ] **Step 3:** Implement. Debt: EMI-to-income vs `emiToIncomeWatch`/`emiToIncomeLimit`; avalanche order by `rate` desc, name the smallest-balance alternative in the note. Investing: allocation by `holdings.type`, concentration vs `concentrationLimit` only when ≥ 3 holdings, SIP metrics from `sipCount`/`sipMonthly`.
- [ ] **Step 4:** Re-run → PASS. **Step 5:** Commit `feat(health): debt and investing checks`.

### Task 4: Pillars `insurance` and `tax-retirement-estate`

**Files:** Create `pillars/insurance.ts`, `pillars/tax-retirement-estate.ts` and their `.spec.ts`.

**Interfaces:**
- Produces: `checkInsurance(f, r): Pillar` (`advisor: 'CA'`, `id: 'insurance'`, `name: 'Insurance'`); `checkTaxRetirementEstate(f, r): Pillar` (`advisor: 'CA'`, `id: 'tax-retirement-estate'`, `name: 'Tax, retirement and estate'`).

- [ ] **Step 1: Write failing tests.** Insurance: `good with health and term cover ≥ 10× annual income`, `watch when term cover is below 10×`, `act when health exists but term is missing`, `act when term exists but health is missing`, `watch with a note to add policies when none recorded`, `lists premiums due within 30 days`, `skips the cover multiple and says why when income is unknown`. Tax: `always nodata`, `dataNeeded contains the four items in the spec` (income type, tax regime, retirement accounts, nominees and will).
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement; term/health detected by `type === 'TERM_LIFE'` / `'HEALTH'`; annual income = `avgIncome * 12`.
- [ ] **Step 4:** Re-run → PASS. **Step 5:** Commit `feat(health): insurance check and tax placeholder`.

### Task 5: `HealthService`, loader, controller, module

**Files:** Create `facts.loader.ts`, `health.service.ts`, `health.controller.ts`, `health.module.ts`, `health.service.spec.ts`. Modify `src/app.module.ts` (add `HealthModule`).

**Interfaces:**
- Consumes: all `check*` functions, `buildFacts`, `getRules`, `PrismaService`.
- Produces: `loadRaw(prisma: PrismaService, userId: string): Promise<RawData>` (transactions limited to the last 12 months by `date >= YYYY-MM-01` string compare, plus the current month; `insurance` filtered to `isActive: true`); `HealthService.getReport(userId: string, now?: Date): Promise<HealthReport>`; `GET /health` returning the report. Export `HealthService` from `HealthModule`.

- [ ] **Step 1: Write failing tests (`health.service.spec.ts`, Prisma mocked with the repo's existing `Test.createTestingModule` style):**
  - `empty account returns six nodata, score null, covered 0`.
  - `score is the mean of non-nodata pillar points` (two good + one act → `Math.round((100+100+25)/3)`).
  - `covered counts pillars with data`.
  - `report is JSON-serialisable with bigint insurance rows`: `JSON.stringify(report)` does not throw.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement `getReport` (region constant `'IN'` with a comment pointing to the future user setting); controller uses `@UseGuards(JwtAuthGuard)` and `@CurrentUser()` like `DashboardController`.
- [ ] **Step 4:** Re-run → PASS, then `npx tsc --noEmit -p .` in `server/backend` → no errors.
- [ ] **Step 5:** Start the backend (`npm --prefix server/backend run start:dev`), call `GET /health` with a valid token, confirm six pillars in the response. Commit `feat(health): GET /health endpoint`.

### Task 6: Copilot uses the report

**Files:** Create `copy.ts` and `copy.spec.ts` in `modules/health/`. Modify `copilot.module.ts` (import `HealthModule`), `copilot.service.ts`, `copilot.controller.ts`.

**Interfaces:**
- Produces: `greetingFrom(report: HealthReport): string` (worst `act` pillar's headline; else best `good`; else "Add a few transactions and I will start checking your money."); `answerFrom(transcript: string, report: HealthReport): string|null` (keyword routing: emergency|fund|liquid → liquidity; debt|loan|emi → debt; invest|portfolio|sip → investing; insurance|cover → insurance; budget|spend|saving → cashflow; tax|retire|nominee|will → tax-retirement-estate; returns `"<name>: <headline>. <next.label>"`, or `null` when nothing matches).

- [ ] **Step 1: Write failing tests (`copy.spec.ts`):** `greeting names the act pillar first`, `greeting falls back to a good pillar`, `greeting for empty report is the add-transactions line`, `answerFrom routes "how many months of emergency fund do I have" to liquidity`, `answerFrom returns null for an unrelated question`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement `copy.ts`. In `CopilotService`: add `health: report.pillars` (id, status, headline, metrics only) to the snapshot; in the `catch` of `processQuery` return `answerFrom(...) ?? <existing generic message>` and drop the `'dummy_key'` default (log a clear warning instead). In `CopilotController.greeting` return `{ response: greetingFrom(report) }` with no model call.
- [ ] **Step 4:** Re-run → PASS; `npx tsc --noEmit` clean. **Step 5:** Commit `feat(copilot): greeting and fallback answers from Money Health`.

### Task 7: Insights page (client)

**Files:** Create `client/src/lib/health/view.ts`, `view.test.ts`, `client/src/hooks/useHealth.ts`, `client/src/components/health/ScoreRing.tsx`, `PillarCard.tsx`. Modify `client/src/app/(app)/insights/page.tsx` (remove the hard-coded `INSIGHTS` and `STATS`), `client/src/store/useDockStore.ts`, `client/src/components/shell/CopilotPanel.tsx`.

**Interfaces:**
- Produces (`view.ts`, with the same types as the server mirrored in `useHealth.ts`): `statusMeta(s: Status): { label: string; tone: 'ok'|'warn'|'bad'|'calm' }` (labels "On track", "Keep an eye", "Needs action", "Not enough data yet"); `coverageLabel(r: HealthReport): string|null` (`"Based on 4 of 6 areas"`; `null` when `covered === 0`); `isEmpty(r: HealthReport): boolean`. `useHealth(): UseQueryResult<HealthReport>` (key `['health']`, same `res.data?.data ?? res.data` unwrap as `useDashboard`). Dock store gains `copilotPrefill: string|null` and `setCopilotPrefill(q: string|null)`; `CopilotPanel` sends the prefill once on open, then clears it.

- [ ] **Step 1: Write failing tests (`view.test.ts`, Node test runner like `seo.test.ts`):** `statusMeta covers all four statuses`, `coverageLabel is null with no data`, `coverageLabel reads "Based on 4 of 6 areas"`, `isEmpty true for six nodata pillars`.
- [ ] **Step 2:** `cd client && node --test src/lib/health/view.test.ts` → FAIL.
- [ ] **Step 3:** Implement `view.ts`, `useHealth.ts`, the two components, and the page: score ring with coverage label, six pillar cards (status icon and text, headline, two metrics, one next button, `nodata` cards calm with the `dataNeeded` list), then the existing `useInsights` alerts list; empty state text "Add a few transactions and I will start checking your money." `next.kind === 'open'` uses `router.push(target)`; `'ask'` calls `setCopilotPrefill(target)` and `setPanel('copilot')`. Touch targets ≥ 44 px, status never by colour alone, ring animation off under `prefers-reduced-motion`. Read the Next docs before writing.
- [ ] **Step 4:** Re-run the test → PASS; `npm --prefix client run lint` clean; `npx tsc --noEmit` in `client` clean.
- [ ] **Step 5:** `grep -nE "[0-9]{3,}|₹[0-9]" "client/src/app/(app)/insights/page.tsx"` returns no sample numbers. Commit `feat(insights): real Money Health page`.

### Task 8: End-to-end check and PR

- [ ] **Step 1:** Run all server tests: `cd server/backend && npx jest` → all pass (note any failure that predates this branch separately).
- [ ] **Step 2:** `npm run dev` from the repo root, sign in, open Insights. Confirm: new account shows the empty state; an account with data shows real pillars; copilot greeting is the rule sentence; with `GEMINI_API_KEY` unset, "how many months of emergency fund do I have" returns the pillar answer.
- [ ] **Step 3:** Open a PR into `staging` (not `main`), named with the author, body ending `🤖 Generated with [Claude Code](https://claude.ai/code)`. Do not merge. Add the decision to the area record and the MKB change log (date, seat, what, where).
