# Tax, Retirement and Estate (Project C) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the "not set up yet" pillar with real tax, retirement and estate checks driven by a versioned, reviewable rules table and pure calculators.

**Architecture:** Typed `TaxRules` per financial year with a validity window and a `reviewed` flag. Pure calculators (`maths/*`) take rules plus facts. The sixth pillar composes three sections (tax, retirement, estate) and stops with an honest `nodata` when the region is not IN, the table is out of date, or the table is not yet CA-reviewed.

**Tech Stack:** NestJS 11, Prisma 7, Zod, Jest; Next 16.2, React 19, React Query, Node test runner.

**Spec:** `docs/superpowers/specs/2026-12-22-tax-retirement-estate-design.md`. **Depends on:** project B merged (`UserProfile.incomeType`, `birthYear`, `region`, `riskProfile`; `Facts.profile`, `Facts.age`; seven-pillar report).

## Global Constraints

- **No tax value is invented.** Every number in the real rules file is read from the official Income Tax Department publication for that year, with its source URL recorded in the review checklist. Tests that check logic use a **fixture table with round numbers**, never the real table.
- The real table ships with `reviewed: false`. While false, the pillar returns `nodata` ("Tax checks are being reviewed") and no tax number is shown anywhere. Flipping it to `true` is a separate commit made only after Team Evatril records a CA sign-off.
- Migration is additive only; never apply to a shared database; stop and ask first (same rule as B).
- Never store PAN, Aadhaar or any government ID. Tax, retirement and estate fields never enter the Gemini snapshot (pillar headline only).
- Every figure says "estimate", names the financial year, and ends "confirm with your CA before filing". No filing, payment or ITR generation.
- Region logic only through rules files; a non-IN region gets `nodata`, not IN numbers.
- No AI model call. Client: read `client/node_modules/next/dist/docs/` first; 44 px targets; status never by colour alone.
- Every commit message ends with `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`.

## Review Focus

- Income exactly on a slab edge, exactly at the rebate limit, zero income, negative taxable income after deductions: correct tax, never negative, never `NaN` (Task 4).
- Today is the day a rules table expires, or a date between two financial years: the right table or an honest `nodata` (Task 2).
- Holding bought exactly one holding-period threshold ago, a holding with no purchase date, a loss (negative gain): correct class, no negative tax (Task 6).
- Retirement age already passed, age missing, zero expenses: no negative years, no `NaN` (Task 7).
- A user whose region is not IN, whose profile lacks `incomeType`, or who has the table `reviewed: false`: calm `nodata` with exactly what is missing (Task 10).

## File Structure

Server: `prisma/schema.prisma` + migration; `modules/health/rules/tax/types.ts`, `index.ts`, `fixture.ts` (test only), `IN-FY2026-27.ts`; `modules/health/maths/regime.ts`, `advance-tax.ts`, `business.ts`, `expense-rules.ts`, `capital-gains.ts`, `retirement.ts`, `estate.ts`; `modules/health/pillars/tax-retirement-estate.ts` (rewritten); `modules/tax/` (`tax-profile.*`, `retirement-accounts.*`, `estate-items.*`, `tax.module.ts`); edits to `health.types.ts`, `facts.ts`, `facts.loader.ts`, `copy.ts`.
Client: `lib/health/types.ts`, `hooks/useTaxProfile.ts`, `components/settings/TaxProfileForm.tsx`, `RetirementList.tsx`, `EstateChecklist.tsx`, `components/health/SectionList.tsx`, edits to `settings/page.tsx`, `PillarCard.tsx`.
Docs: `docs/superpowers/specs/tax-rules-review-checklist.md` (created in Task 3).

---

### Task 0: Branch and claim

- [ ] **Step 1:** Confirm B is merged on the base branch (`git log --oneline | grep -i profile`); if not, stop and say so. `gh pr list --state open`; claim the job.
- [ ] **Step 2:** `git switch -c feat/tax-retirement-estate` from the current base. No push.

### Task 1: Schema and migration

**Files:** Modify `prisma/schema.prisma`; create `prisma/migrations/<ts>_tax_retirement_estate/migration.sql`.

**Interfaces — Produces (Prisma):**
- `TaxProfile { id String @id @default(uuid()); userId String @unique (User relation, onDelete Cascade); regime String?; grossAnnualIncome Float?; deductionsDeclared Json?; presumptive Boolean @default(false); presumptiveRate Float?; financialYear String; updatedAt DateTime @updatedAt }`
- `RetirementAccount { id; userId (relation, Cascade, @@index); type String; balance Float; monthlyContribution Float?; updatedAt }`
- `EstateItem { id; userId (relation, Cascade, @@index); kind String; label String; hasNominee Boolean @default(false); nomineeName String?; lastReviewed DateTime? }`
- `UserProfile.retirementAge Int?`; `User` back-relations `taxProfile TaxProfile?`, `retirementAccounts RetirementAccount[]`, `estateItems EstateItem[]`.

- [ ] **Step 1:** Edit the schema; `cd server/backend && npx prisma validate` → "is valid".
- [ ] **Step 2:** Generate the SQL offline between the old schema (`git show HEAD:...schema.prisma > $SCRATCH/old.prisma`) and the new one with `npx prisma migrate diff ... --script` (flag names from `--help`); write it to the migration folder.
- [ ] **Step 3:** `grep -nE "DROP|ALTER COLUMN|TYPE " <migration.sql>` → no matches. **Step 4:** `npx prisma generate`; `npx tsc --noEmit -p .` clean. **Step 5:** Commit `feat(db): tax profile, retirement account and estate item tables`. Not applied anywhere.

### Task 2: Rules types and selector

**Files:** Create `rules/tax/types.ts`, `rules/tax/index.ts`, `rules/tax/fixture.ts`, `rules/tax/index.spec.ts`.

**Interfaces — Produces (`types.ts`):**
- `Slab { upTo: number | null; rate: number }` (rate as a fraction; `null` = no upper bound)
- `RegimeRules { slabs: Slab[]; standardDeduction: number; rebate: { incomeUpTo: number; maxRebate: number } | null; surcharge: { above: number; rate: number }[]; cess: number }`
- `TaxRules { region: string; fy: string; validFrom: string; validTo: string; reviewed: boolean; regimes: { old: RegimeRules; new: RegimeRules }; deductions: { section: string; label: string; limit: number; regimes: ('old'|'new')[] }[]; capitalGains: Record<'listedEquity'|'equityFund'|'debtFund'|'other', { longTermAfterDays: number; shortRate: number; longRate: number; annualExemption: number }>; advanceTax: { schedule: { due: string; cumulativePct: number }[]; presumptiveSchedule: { due: string; cumulativePct: number }[]; minimumLiability: number }; depreciation: Record<string, number>; retirement: { defaultAge: number; inflation: number; returnRate: number; corpusMultiple: number }; estate: { items: { kind: string; label: string }[]; reviewMonths: number; nomineeMinBalance: number } }` (`due` is `MM-DD`, dates `YYYY-MM-DD`).
- `getTaxRules(region: string, on: Date, tables?: TaxRules[]): { rules: TaxRules } | { reason: 'region'|'expired'|'unreviewed' }`: unknown region → `region`; no table with `validFrom <= on <= validTo` → `expired`; found but `reviewed === false` → `unreviewed`.
- `fixture.ts` exports `FIXTURE_RULES: TaxRules` with **round, obviously fake numbers** (for example slabs at 100,000 / 200,000 / above with rates 0, 10%, 20%; limit 50,000) and `reviewed: true`.

- [ ] **Step 1: Write failing tests:** `picks the table whose window contains the date`, `the last day of validTo still counts`, `the day after validTo is expired`, `a gap between two tables is expired`, `non-IN region returns region`, `unreviewed table returns unreviewed`.
- [ ] **Step 2:** `npx jest src/modules/health/rules/tax` → FAIL. **Step 3:** Implement. **Step 4:** PASS. **Step 5:** Commit `feat(tax): rules types and selector`.

### Task 3: The real India table, gated

**Files:** Create `rules/tax/IN-FY2026-27.ts`; create `docs/superpowers/specs/tax-rules-review-checklist.md`; modify `rules/tax/index.ts` to register it.

- [ ] **Step 1:** Open the official Income Tax Department publications for the current financial year (slabs for both regimes, standard deduction, rebate, surcharge, cess, deduction limits, capital gains holding periods and rates, advance tax dates, depreciation rates) and encode **every** field of `TaxRules`. `reviewed: false`. Put each value's source URL as a trailing comment.
- [ ] **Step 2:** Write the checklist: one row per value (path in the file, value, official source URL, "CA initials and date: ____"). Add the line "Set `reviewed: true` only after every row is signed."
- [ ] **Step 3: Write a failing test** in `rules/tax/index.spec.ts`: `the shipped IN table is registered, covers its fy window, and is unreviewed so getTaxRules returns unreviewed` → FAIL before registration. **Step 4:** Register; PASS. **Step 5:** Commit `feat(tax): India rules table (unreviewed) and CA review checklist`. Tell Team Evatril the checklist exists and the pillar stays gated until it is signed.

### Task 4: Regime tax, comparison and deduction headroom

**Files:** Create `maths/regime.ts`, `maths/regime.spec.ts`.

**Interfaces — Produces:** `regimeTax(r: RegimeRules, taxableIncome: number): { tax: number; cess: number; total: number }` (slabs, then rebate, then surcharge without marginal relief, then cess; result never below 0); `taxableFor(regime: 'old'|'new', rules: TaxRules, gross: number, deductions: Record<string, number>): number` (gross − that regime's standard deduction − for `old` only the declared deductions each capped at its `limit`; floor 0); `compareRegimes(rules, gross, deductions): { old: number; new: number; best: 'old'|'new'; saving: number }` (totals incl. cess); `deductionHeadroom(rules, declared): { section: string; label: string; limit: number; used: number; left: number }[]` (old-regime sections only).

- [ ] **Step 1: Write failing tests against `FIXTURE_RULES`** (hand-computed from its round numbers, values written in the test): `zero income is zero tax`, `income exactly on a slab edge uses the lower rate for that rupee`, `one unit above the edge adds the next rate on that unit only`, `income exactly at the rebate limit pays nothing and one unit above pays tax`, `deductions above the limit are capped`, `negative taxable income becomes zero`, `new regime ignores declared deductions`, `compareRegimes names the cheaper regime and the saving equals the difference`, `headroom shows left = limit − used, never negative`, `no NaN with undefined deductions`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** PASS. **Step 5:** Commit `feat(tax): regime tax, comparison and deduction headroom`.

### Task 5: Advance tax, business estimate and expense lookup

**Files:** Create `maths/advance-tax.ts`, `maths/business.ts`, `maths/expense-rules.ts` and a `.spec.ts` each.

**Interfaces — Produces:**
- `advanceTaxPlan(rules: TaxRules, estimatedTax: number, paidSoFar: number, today: Date, presumptive: boolean): { applicable: boolean; overdue: { due: string; amount: number } | null; next: { due: string; amount: number } | null; schedule: { due: string; cumulativePct: number; cumulativeAmount: number }[] }` (`applicable` false when `estimatedTax < minimumLiability`; amounts are cumulative target minus paid, floored at 0; due dates are in the financial year containing `today`).
- `estimateBusinessTax(txns: {type:string; amount:number; date:string}[], today: Date, rules: TaxRules, regime: 'old'|'new', presumptiveRatePct: number | null): { annualProfit: number; tax: number; basis: 'actual'|'presumptive' } | null` (null with fewer than 3 months of rows; annualises otherwise; presumptive uses `rate% × annual income`).
- `expenseRule(query: string, rules: TaxRules): { item: string; treatment: string; rate: number | null; note: string } | null` from a curated `EXPENSE_RULES` list (about 15 entries: computer/laptop depreciation, vehicle, furniture, software subscription, rent, client meals, travel, phone and internet, professional fees, insurance premium, training, office supplies, advertising, interest on business loan, repairs). Rates come from `rules.depreciation`, never typed in the lookup. Every `note` ends "Confirm with your CA before claiming."

- [ ] **Step 1: Write failing tests (fixture rules):** advance: `below the minimum liability is not applicable`, `on a due date that has passed with nothing paid it is overdue`, `next shows the cumulative target minus paid`, `paid more than the target means no amount due`, `presumptive uses the single-instalment schedule`. Business: `fewer than 3 months returns null`, `6 months of data is doubled to a year`, `presumptive 8% of income`, `expenses above income give profit 0 tax 0`. Expense: `"laptop" finds the computer entry and uses the fixture depreciation rate`, `"coffee machine for the office" returns null`, `case-insensitive match`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** PASS. **Step 5:** Commit `feat(tax): advance tax, business estimate, expense lookup`.

### Task 6: Capital gains

**Files:** Create `maths/capital-gains.ts`, `maths/capital-gains.spec.ts`; modify `health.types.ts` (`Facts.holdings[]` gains `acquiredAt: Date | null`, `cost: number`; `assetClass` from B maps to a capital-gains class).

**Interfaces — Produces:** `holdingPeriod(acquiredAt: Date | null, cls: keyof TaxRules['capitalGains'], today: Date, rules: TaxRules): { known: boolean; days: number; isLongTerm: boolean; daysToLongTerm: number }` (`known: false` when no date); `indicativeGainTax(rules, h: { cost: number; value: number; cls: ...; acquiredAt: Date | null }, today): { gain: number; tax: number; exemptionApplied: number; term: 'short'|'long'|'unknown' }` (loss gives tax 0; annual exemption applies per class once across `portfolioGainTax(rules, holdings, today): { total: number; items: ...[] }`).

- [ ] **Step 1: Write failing tests (fixture rules):** `exactly at the threshold is long-term`, `one day before is short-term with daysToLongTerm 1`, `no purchase date returns known false and term unknown`, `a loss pays no tax`, `the annual exemption reduces long-term gain once across holdings of one class`, `short-term uses the short rate`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** PASS. **Step 5:** Commit `feat(tax): holding period and indicative gain tax`.

### Task 7: Retirement plan

**Files:** Create `maths/retirement.ts`, `maths/retirement.spec.ts`.

**Interfaces — Produces:** `retirementPlan(i: { age: number | null; retireAge: number | null; annualExpense: number; currentCorpus: number; monthlySaving: number }, r: TaxRules['retirement']): { yearsLeft: number; targetCorpus: number; projectedCorpus: number; paceRatio: number; monthlyGap: number } | null` (null when `age` is null or `annualExpense <= 0`; `retireAge` falls back to `r.defaultAge`; `yearsLeft` floors at 0; target = annual expense inflated to retirement × `corpusMultiple`; projection = current corpus compounded plus monthly savings annuity at `returnRate`; `paceRatio` = projected / target; `monthlyGap` = extra monthly saving to reach target, floored at 0).

- [ ] **Step 1: Parity data first.** Read `client/src/lib/calculators/retirement.ts` and run it in Node (`node --experimental-strip-types`) on five fixed inputs; record the five outputs in the test file as literals with a comment naming the client function. Write failing tests: `matches the client calculator on the five recorded inputs` (within 0.5), `already past retirement age gives yearsLeft 0 and no NaN`, `age null returns null`, `zero expenses returns null`, `no savings and no corpus gives paceRatio 0 and a positive gap`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement (port the client formula; adapt the signature). **Step 4:** PASS. **Step 5:** Commit `feat(retirement): server retirement plan with client parity`.

### Task 8: Estate score

**Files:** Create `maths/estate.ts`, `maths/estate.spec.ts`.

**Interfaces — Produces:** `estateScore(items: { kind: string; hasNominee: boolean; lastReviewed: Date | null }[], now: Date, rules: TaxRules['estate']): { total: number; withNominee: number; hasWill: boolean; stale: number; pct: number }` (`will` items do not count toward nominee totals; `hasWill` true when any `will` item exists; `stale` counts items whose `lastReviewed` is null or older than `reviewMonths`; `pct` is 0 for an empty list, never `NaN`).

- [ ] **Step 1: Write failing tests:** `empty list gives pct 0 and hasWill false`, `three of four with nominee is 75`, `a will item sets hasWill and is not counted in the nominee share`, `review older than 24 months is stale`, `never reviewed is stale`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** PASS. **Step 5:** Commit `feat(estate): nominee and will score`.

### Task 9: Endpoints

**Files:** Create `modules/tax/tax-profile.{schema,service,controller}.ts`, `retirement-accounts.{schema,service,controller}.ts`, `estate-items.{schema,service,controller}.ts`, `tax.module.ts`, a `.spec.ts` per service and schema; modify `app.module.ts`.

**Interfaces — Produces:** `GET/PUT /tax-profile` (Zod: `regime` `old|new` nullable, `grossAnnualIncome` ≥ 0, `deductionsDeclared` record of section → number ≥ 0, `presumptive` boolean, `presumptiveRate` 0..100, `financialYear` `^\d{4}-\d{2}$`); `GET/POST/DELETE /retirement-accounts` (`type` `EPF|PPF|NPS|OTHER`, `balance` ≥ 0, `monthlyContribution` ≥ 0); `GET/POST/PATCH/DELETE /estate-items` (`kind` per the spec, `label` 1..80, `hasNominee`, `nomineeName` ≤ 80, `lastReviewed`). Every service scopes by `userId` and uses `findFirstOrThrow({where:{id,userId}})` before update or delete. `UserProfile` schema from B gains `retirementAge` int 40..80 nullable.

- [ ] **Step 1: Write failing tests:** schema: `negative balance rejected`, `unknown account type rejected`, `financialYear "2026-27" accepted and "2026" rejected`, `retirementAge 30 rejected`; services (Prisma mocked): `put upserts tax profile on userId`, `delete of another user's estate item throws and deletes nothing`, `list returns only the caller's rows`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement; register `TaxModule`. **Step 4:** PASS. **Step 5:** Commit `feat(tax): tax profile, retirement account and estate item endpoints`.

### Task 10: Facts and the sixth pillar

**Files:** Modify `health.types.ts`, `facts.ts`, `facts.loader.ts`, `pillars/tax-retirement-estate.ts`, `health.service.ts`; update `pillars/tax-retirement-estate.spec.ts`, `facts.spec.ts`, `health.service.spec.ts`.

**Interfaces — Produces:**
- `Pillar` gains optional `sections?: { id: 'tax'|'retirement'|'estate'; title: string; status: Status; headline: string; metrics: Metric[]; note?: string; next?: NextAction; dataNeeded?: string[] }[]`.
- `RawData` gains `taxProfile`, `retirementAccounts`, `estateItems`, stocks `{createdAt, avgBuyPrice}`, funds `{investedAt, avgNAV, createdAt}`; `Facts` gains `taxProfile`, `retirementAccounts` (balances), `estateItems`, `retirementAge`, holdings `acquiredAt` and `cost`, `annualExpense` (`avgExpense × 12`), `monthlySaving` (`max(0, avgIncome − avgExpense)`).
- `checkTaxRetirementEstate(f: Facts, r: Rules, now?: Date, tables?: TaxRules[]): Pillar`: gate order is region (`f.profile?.region !== 'IN'` → "Tax checks are not available for your region yet"), table via `getTaxRules` (`expired` → "Tax rules for this year are out of date", `unreviewed` → "Tax checks are being reviewed"), then profile completeness (needs `incomeType`; salaried also `grossAnnualIncome`). Each gate returns `nodata` with `dataNeeded`/note and no numbers. Past the gates: **tax** section (salaried: `compareRegimes` and headroom; self-employed or business: `estimateBusinessTax` and `advanceTaxPlan`; plus `portfolioGainTax` metric when holdings exist), **retirement** section (`retirementPlan`; `nodata` without age or expenses), **estate** section (`estateScore`; `nodata` with no items). Overall `status` = worst of the non-`nodata` sections (`act` > `watch` > `good`), `nodata` when all three are. Status rules: tax `act` when an advance-tax instalment is overdue or the cheaper regime saves more than 10% of the tax and is not the declared regime; retirement `good` ≥ 1.0 pace, `watch` ≥ 0.5, else `act`; estate `good` when every account item has a nominee, a will exists and nothing is stale, `act` when no will and nominee share under 50%, else `watch`. Every figure's `note` carries "estimate for FY <fy>, confirm with your CA before filing".

- [ ] **Step 1: Write failing tests (with `FIXTURE_RULES` passed via `tables`):** `region ≠ IN is nodata with the region message and no numbers`, `expired table is nodata`, `unreviewed table is nodata (the shipped table, unmodified)`, `missing incomeType lists what to add`, `salaried with the new regime cheaper and declared old is act and names the saving`, `self-employed with an overdue instalment is act`, `retirement pace 0.4 is act, 0.8 is watch, 1.2 is good`, `estate with no will and no nominees is act`, `overall status is the worst section`, `all three sections nodata gives nodata`, `no NaN or Infinity in any section`, `the empty-account report from B still returns seven nodata and score null`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement and add the loader reads; `HealthService` passes `new Date()` through. **Step 4:** `npx jest src/modules/health` → PASS; `npx tsc --noEmit -p .` clean. **Step 5:** Commit `feat(health): tax, retirement and estate pillar`.

### Task 11: Copilot answers and privacy guard

**Files:** Modify `copy.ts`, `copy.spec.ts`, `copilot/copilot.service.spec.ts`.

**Interfaces — Produces:** `answerFrom` returns, for the `tax-retirement-estate` pillar, the headline plus the section matching the question (`/regime|80c|deduct|advance|gst|claim|tax/` → tax, `/retire|pension|corpus/` → retirement, `/nominee|will|estate/` → estate), including its `note`; when the pillar is `nodata` it returns the gate message instead of `null` for these keywords (so the user learns why).

- [ ] **Step 1: Write failing tests:** `"old or new regime" returns the tax section headline`, `"how is my retirement" returns the retirement section`, `a nodata pillar returns its gate message for a tax question`, and the privacy guard: with a tax profile (`grossAnnualIncome: 2345678`), a retirement account balance `987654` and an estate nominee name `"Meera"`, the recorded Gemini prompt contains none of those three values.
- [ ] **Step 2:** Run → FAIL (the three routing tests; the guard may pass first time, ledger it if so). **Step 3:** Implement. **Step 4:** PASS. **Step 5:** Commit `feat(copilot): tax, retirement and estate answers from the rules`.

### Task 12: Client

**Files:** Create `hooks/useTaxProfile.ts`, `components/settings/TaxProfileForm.tsx`, `RetirementList.tsx`, `EstateChecklist.tsx`, `components/health/SectionList.tsx`, `lib/health/sections.ts` and `sections.test.ts`; modify `lib/health/types.ts` (`sections?`), `PillarCard.tsx`, `settings/page.tsx` (tabs `tax`, `retirement`, `estate`).

**Interfaces — Produces:** hooks `useTaxProfile`, `useSaveTaxProfile`, `useRetirementAccounts` (+ add/remove), `useEstateItems` (+ add/update/remove), each invalidating `['health']`; `sectionsOf(p: Pillar): Section[]` (empty array when `sections` is absent) and `needsDetails(s: Section): boolean` (`status === 'nodata' && !!dataNeeded?.length`).

- [ ] **Step 1: Write failing tests (`sections.test.ts`):** `sectionsOf returns [] for a pillar without sections`, `needsDetails is true for a nodata section with dataNeeded and false otherwise`.
- [ ] **Step 2:** `node --test src/lib/health/sections.test.ts` → FAIL. **Step 3:** Implement; the pillar card shows an "Open details" disclosure (a real `<button aria-expanded>`) revealing `SectionList` for the sixth pillar; each section shows its status icon and word, headline, metrics, note, and an "Add your details" button linking to the right Settings tab via `?tab=`. Settings forms: labelled fields, a one-line "why we ask", Save buttons, estate checklist add/remove rows with nominee toggle.
- [ ] **Step 4:** `node --test` (all), `npm --prefix client run lint`, `npx tsc --noEmit`, `npx next build` all clean. **Step 5:** Commit `feat(insights): tax, retirement and estate sections and settings`.

### Task 13: Verification and release gate

- [ ] **Step 1:** `cd server/backend && npx jest`; every new spec passes; list any other failure by name and confirm it is one of the five known boilerplate specs.
- [ ] **Step 2:** `npx prisma validate`; the migration `grep` for `DROP|ALTER COLUMN` finds nothing; client tests and `next build` pass.
- [ ] **Step 3:** Confirm the shipped IN table has `reviewed: false` and that with it the pillar returns `nodata` with "Tax checks are being reviewed" and shows no tax number anywhere (read the Insights card text in the running app if a database is available; otherwise via the service test).
- [ ] **Step 4:** Report to Team Evatril: migration not applied, table unreviewed, the checklist path, the open items (rules owner and CA, legal wording, whether retirement assumptions are user-editable).
- [ ] **Step 5:** Do not push or open a PR; ask where it goes. Record the decision in the area record and the MKB change log.
