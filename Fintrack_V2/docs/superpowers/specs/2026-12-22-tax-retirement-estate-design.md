# Tax, retirement and estate (project C)

Status: DRAFT, awaiting approval from Team Evatril. Date: 2026-12-22.
Builds on: A (`2026-12-22-money-health-engine-design.md`) and B (`2026-12-22-profile-and-data-capture-design.md`, needs `UserProfile.incomeType`, `birthYear`, `region`). Order: A, B, then C.

## Intent and why

Pillar 6 is the only one still showing "not set up yet". C turns it into real checks for the three kinds of user Team Evatril named (salaried, self-employed, business owner): which tax regime saves money, what advance tax is due, what a business can claim, whether retirement savings are on track, and whether nominees and a will are in place. Everything comes from a **region rules table plus arithmetic**, no AI model, so it stays free and repeatable.

## Goals

1. Salaried: compare old and new regime from declared income and deductions; show deduction headroom (for example how much of the 80C limit is unused).
2. Self-employed and business: estimate tax for the year, show the advance-tax calendar and what is still due; answer "can I claim this?" from a curated lookup.
3. Capital gains awareness: for each stock and fund holding, short-term or long-term, days until it turns long-term, and an indicative tax if sold today.
4. Retirement: target corpus versus projected corpus, with the monthly gap.
5. Estate: nominee and will checklist across accounts, policies and retirement accounts.
6. Pillar 6 becomes three sub-results inside one card (tax, retirement, estate) and the copilot (CA persona) can answer these from the same rules.

## Non-goals

- No filing, no payment, no e-filing integration, no ITR generation, no GST returns.
- No storing PAN, Aadhaar, bank account numbers or any government ID.
- No other country in v1. A non-IN region sees "Tax checks are not available for your region yet" (honest `nodata`); the engine is built so another country is a new rules file.
- No advice on specific funds, stocks or insurance products.

## Anti-goals

- A wrong tax number presented as fact. Every figure says "estimate", names the rules year, and ends "confirm with your CA before filing".
- Rules that are out of date. If today is past the table's validity date, the pillar says so and stops giving numbers.
- Tax or retirement details reaching the Gemini snapshot. Only the pillar headline is shared, same as A.

## Constraints and facts found in the code

- A's engine: pure `check(facts, rules)` per pillar, `HealthReport`, `rules/<REGION>.ts`. C adds a rules table that is **versioned per financial year**, not a single constant.
- The retirement math already exists, tested, in `client/src/lib/calculators/retirement.ts` (also `compound-interest.ts`, `sip.ts`). The server needs the same math. Decision: copy the pure functions into `modules/health/maths/` with parity tests against the client versions (shared package later).
- `StockHolding` has `createdAt` only; `MutualFundHolding` has `investedAt`. Holding period uses `investedAt ?? createdAt` and says "estimated from when you added it" when it is the fallback.
- `Insurance` has no nominee field.
- Same privacy and region-residency rules as B. Next 16.2 docs rule applies to client code.

## Approaches considered

- **C1. Versioned rules table + pure calculators + small new tables (chosen).** Transparent, testable, free, and a CA can review the table as data.
- C2. Call a third-party tax API. Rejected: cost, data leaves our servers, availability.
- C3. Hard-code slabs in code. Rejected: changes every year and is not reviewable by a non-developer.

## Design

### Rules table (`modules/health/rules/tax/IN-FY2026-27.ts`, one file per financial year)

Typed `TaxRules`: `fy`, `validFrom`, `validTo` (end of filing window plus a grace period), `regimes.old` and `regimes.new` (slabs, standard deduction, rebate rule, surcharge, cess), `deductions` (sections and limits, such as 80C, 80D, NPS extra), `capitalGains` (holding-period thresholds, rates, annual exemption, by asset class), `advanceTax` (due dates and cumulative percentages, presumptive-scheme rule, minimum liability), `depreciation` (block rates), `retirement` (default retirement age, inflation and return assumptions, corpus multiple), `estate` (checklist items). **The builder must source every value from the official Income Tax Department publication for that year and have a CA sign off before release; the doc does not set the numbers.** `getTaxRules(region, date)` picks the table covering `date`; none found = `nodata` with "rules table out of date".

### Schema (one migration)

- `TaxProfile` (1:1 with `User`): `regime String?` (`old|new`), `grossAnnualIncome Float?` (declared, salaried), `deductionsDeclared Json?` (map of section → amount), `presumptive Boolean @default(false)`, `financialYear String`.
- `RetirementAccount`: `id`, `userId`, `type` (`EPF|PPF|NPS|OTHER`), `balance Float`, `monthlyContribution Float?`, `updatedAt`.
- `EstateItem`: `id`, `userId`, `kind` (`bank|insurance|retirement|investment|property|will`), `label`, `hasNominee Boolean`, `nomineeName String?`, `lastReviewed DateTime?`.
- `UserProfile.retirementAge Int?` added to B's profile. Nullable columns only; no backfill.

### Calculators (`modules/health/maths/`, pure, tested)

- `regimeTax(rules, regime, grossIncome, deductions): { tax, cess, total }`; `compareRegimes(...)`.
- `deductionHeadroom(rules, declared): { section, limit, used, left }[]`.
- `advanceTaxPlan(rules, estimatedTax, paidSoFar, today): { nextDue, amountDue, schedule }`.
- `estimateBusinessTax(...)`: annualised (income − expenses) from the last 12 months of transactions, or presumptive percentage when `presumptive`.
- `holdingPeriod(holding, today)` and `indicativeGainTax(rules, holding, today)`.
- `retirementPlan(...)`: years left, inflated annual expense, target corpus (`corpusMultiple ×`), projected corpus from holdings, `RetirementAccount`s and ongoing SIPs, monthly gap. Reuse the math from `lib/calculators/retirement.ts`.
- `estateScore(items)`: share of items with a nominee, will present, items not reviewed in 24 months.
- `expenseRule(item)`: lookup in `expense-rules.ts` (about 15 curated entries: laptop/computer depreciation, client entertainment, vehicle, software, rent, etc.), each with treatment, rate or limit, and a "confirm with your CA" line. Unknown item = "I do not have a rule for that, ask your CA".

### Pillar 6 behaviour

- No profile `incomeType` or region not IN: `nodata`, with exactly what to add.
- Status rules: `good` when the right regime is chosen, nothing is overdue, retirement is on track (at least 100% of target pace) and estate is complete; `watch` for gaps under thresholds; `act` for a missed advance-tax date, a clearly cheaper regime not in use, retirement under 50% of pace, or no nominee on an account holding more than the rules' threshold.
- `metrics`: up to three (best regime and saving, next tax due, retirement pace). `note`: top two findings. `next`: the single highest-impact step.
- The card can expand into three sections on the Insights page (Tax, Retirement, Estate), each with its own "Add your details" action.

### Frontend

- Settings: **Tax profile** tab (regime, declared income and deductions, presumptive toggle), **Retirement** (accounts), **Estate** (checklist). Each field optional; each tab explains why it is asked.
- Insights: Pillar 6 card expands into the three sections; each shows its "estimate / FY / confirm with your CA" line.
- Copilot (CA): the intent router from the copilot-actions design maps tax questions to these calculators by profile ("old or new regime", "advance tax", "can I claim a laptop").

### Tests

- Calculator specs with worked examples taken from the official table's own illustrations, one per slab edge and rebate edge, for both regimes.
- Rules-validity spec: `getTaxRules` returns `null` outside `validFrom..validTo`.
- Parity spec: `retirementPlan` equals the client calculator on 5 fixed inputs.
- Pillar specs: each status path, each `nodata` path (no profile, wrong region, expired table), no `NaN`/`Infinity`.
- Privacy spec: the Gemini snapshot contains no tax, retirement or estate fields.

## Decisions made by the designer (Team Evatril did not choose these)

- One rules file per financial year with an explicit validity window and an in-app "out of date" stop.
- Copy retirement math to the server with parity tests instead of a shared package for now.
- Holding period falls back to `createdAt` and says so.
- v1 supports India only; other regions are an honest `nodata`.
- Pillar 6 stays one card with three expandable sections.

## Open items before launch (not blocking design approval)

- **Who owns the yearly rules update**, with a date each year, and which CA reviews it. Without an owner the table goes stale; the in-app stop is the safety net, not the plan.
- Legal wording for the "estimate, confirm with your CA" lines.
- Whether the retirement assumptions (inflation, return, corpus multiple) are fixed by Team Evatril or editable by the user.

## Left to the builder

- Reading the official sources and encoding the table; the CA review checklist.
- Wording of notes and checklists; layout of the three sections.

## Record

Record this in the area record and the MKB change log (the MKB could not be opened this session).
