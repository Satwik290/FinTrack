# Financial Calculators Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship ten pure-math personal-finance calculators as public, search-friendly pages and as in-app tools that prefill from the user's data.

**Architecture:** One registry of calculator definitions (`lib/calculators/`), each with inputs, a pure `compute`, SEO text and optional `prefill`. One client template renders any definition. Public routes under `/calculators` (static, no login), in-app routes under `/tools` (inside `(app)`, prefill + save as goal).

**Tech Stack:** Next.js 16.2.1 App Router, React 19 (React Compiler), Tailwind 4 + `ft-*` classes, Recharts (lazy), TanStack Query, `node --test`.

**Spec:** `docs/superpowers/specs/2026-12-18-financial-calculators-design.md`

## Global Constraints

- Read `client/node_modules/next/dist/docs/` (routes, metadata, `generateStaticParams`, `sitemap`, `robots`, dynamic `params`) before writing any route code; `client/AGENTS.md` says this Next.js differs from older versions.
- Tests: `cd client && npm test` (`node --test "src/**/*.test.ts"`); test files import with `.ts` suffix. Calculator code must therefore be plain TypeScript with no JSX and no `@/` alias imports (use relative imports) so the Node test runner can load it.
- Money is formatted only with `formatMoney`/`currencySymbol` from `src/lib/format.ts`. No hard-coded currency sign, lakh or crore anywhere.
- Calculators work in **major currency units**. Wealth data arrives in cents (`*InCents`), so `prefill` divides by 100.
- Public pages: nothing is sent to our servers. Server HTML (intro, how-it-works, FAQ, JSON-LD) is currency-neutral prose with no amounts.
- Fonts Geist / Geist Mono / Instrument Serif only; no glows; text ≥ 11px; WCAG AA light and dark. Breakpoints: phone <768, tablet 768-1099, desktop ≥1100.
- Every page shows "Estimates only, not financial advice."
- Public URLs `/calculators`, `/calculators/<slug>`; in-app URLs `/tools`, `/tools/<slug>` (route groups do not change URLs, so the two must not share a path).
- Branch work: PR into the staging branch, never main (org rule 17). Check open PRs before branching.

## Review Focus

1. Rate of 0% (EMI, SIP, compound, mortgage): result must equal the plain division/sum, not `NaN` or `Infinity`. Pinned in Task 1 and Task 2.
2. Term of 0, empty or negative field, or a non-number: no result, an inline message, never `NaN`. Pinned in Task 1 (`validate`).
3. Debt payoff where the payment does not cover monthly interest: must say it never pays off, not loop forever. Pinned in Task 5.
4. Retirement age ≤ current age, or a savings goal date in the past: message instead of a negative or absurd answer. Pinned in Task 4.
5. A zero-decimal currency (JPY) and a very large amount (10 digits): formatting stays readable and the chart does not break. Pinned in Task 6.

---

## File structure

- `client/src/lib/calculators/types.ts`: shared types.
- `client/src/lib/calculators/math.ts`: finance helpers + `validate`.
- `client/src/lib/calculators/<slug>.ts` ×10: one definition each (inputs, compute, seo, prefill).
- `client/src/lib/calculators/index.ts`: `CALCULATORS`, `getCalculator(slug)`.
- `client/src/lib/calculators/*.test.ts`: tests beside each file.
- `client/src/components/calculators/CalculatorView.tsx`: client template (form, results, chart, currency picker).
- `client/src/components/calculators/Explainer.tsx`: server component: intro, how-it-works, FAQ, related links.
- `client/src/components/calculators/seo.ts`: `calculatorJsonLd(calc, url)`.
- `client/src/app/(public)/layout.tsx`, `calculators/page.tsx`, `calculators/[slug]/page.tsx`; `client/src/app/sitemap.ts`, `robots.ts`.
- `client/src/app/(app)/tools/page.tsx`, `tools/[slug]/page.tsx`; `client/src/hooks/useCalculatorPrefill.ts`.
- Modify `client/src/components/shell/nav.ts`.

---

### Task 1: Types, math helpers, validation

**Files:** Create `lib/calculators/types.ts`, `math.ts`, `math.test.ts`.

**Interfaces:**
- Produces (`types.ts`):
  - `type Kind = 'money'|'percent'|'years'|'months'|'number'`
  - `interface InputDef { key: string; label: string; kind: Kind; default: number; min: number; max: number; step?: number; help?: string }`
  - `type Values = Record<string, number>`
  - `interface Row { label: string; value: number; kind: Kind }`
  - `interface Result { headline?: Row; rows: Row[]; series?: { x: number; [k: string]: number }[]; seriesKeys?: string[]; message?: string }` (`message` set means "no result, show this")
  - `interface PrefillData { liabilities: { name: string; balance: number; ratePct: number; emi?: number }[]; netWorth?: number; totalAssets?: number; totalLiabilities?: number; monthlySpend?: number; goals: { title: string; target: number; current: number; deadline: string }[]; mfSipMonthly?: number }`
  - `interface Calculator { slug: string; title: string; shortDescription: string; inputs: InputDef[]; compute(v: Values): Result; seo: { pageTitle: string; metaDescription: string; intro: string; howItWorks: string; faq: { q: string; a: string }[]; related: string[] }; prefill?(d: PrefillData): Partial<Values>; goal?(v: Values, r: Result): { title: string; target: number; deadline: string } }`
- Produces (`math.ts`):
  - `validate(inputs: InputDef[], v: Values): string | null` returns the first problem as a message ("<label> must be between <min> and <max>") or `null`.
  - `pmt(principal: number, annualRatePct: number, months: number): number`: level payment; rate 0 → `principal / months`.
  - `fv(monthly: number, annualRatePct: number, months: number, lump = 0): number`: future value of monthly deposits (end of month, monthly compounding) plus a lump sum; rate 0 → plain sum.
  - `monthlyFor(target: number, annualRatePct: number, months: number, lump = 0): number`: deposit needed to reach `target`, floored at 0.

- [ ] **Step 1: Write failing tests** in `math.test.ts`:
  - `pmt(100000, 12, 12)` ≈ `8884.88` (±0.01); `pmt(1200, 0, 12) === 100`.
  - `fv(1000, 12, 12)` ≈ `12682.50` (±0.01); `fv(1000, 0, 12) === 12000`; `fv(0, 12, 12, 1000)` ≈ `1126.83` (±0.01).
  - `monthlyFor(12000, 0, 12) === 1000`; `monthlyFor(100, 5, 12, 5000) === 0`.
  - `validate` returns `null` for in-range values; returns a message containing the input's label for `NaN`, `Infinity`, below-min and above-max.
- [ ] **Step 2:** Run `npm test` → FAIL (module missing).
- [ ] **Step 3:** Implement `types.ts` and `math.ts` per the signatures. Use the closed-form annuity formulas; branch on `annualRatePct === 0`.
- [ ] **Step 4:** Run `npm test` → PASS.
- [ ] **Step 5:** Commit `feat(calculators): types and finance math helpers`.

### Task 2: Loan/EMI and mortgage

**Files:** Create `lib/calculators/loan-emi.ts`, `mortgage.ts`, `loan.test.ts`.

**Interfaces:**
- Consumes: `Calculator`, `Values`, `Result` (Task 1), `pmt`, `validate`.
- Produces: `export const loanEmi: Calculator` (slug `loan-emi`), `export const mortgage: Calculator` (slug `mortgage`).

Inputs: `loan-emi`: `principal` (money), `ratePct` (percent, 0-60), `years` (years, 0.5-40). `mortgage`: `principal`, `ratePct`, `years` (1-50), `extra` (money, monthly extra payment, default 0). Outputs: headline = monthly payment; rows = total interest, total paid; mortgage adds "months saved" and "interest saved" versus no extra payment; `series` = balance by year (`x` = year, key `balance`). Prefill (both): the first liability by largest balance → `principal` = balance, `ratePct` = ratePct, `years` left at default. `seo` filled with the content rules in the box below.

- [ ] **Step 1: Write failing tests** in `loan.test.ts`: `loanEmi.compute({principal:100000, ratePct:12, years:1}).headline.value` ≈ `8884.88`; total interest ≈ `6618.55`; with `ratePct: 0` headline = `100000/12` and total interest `0`; `years: 0` returns `message` and no headline; `mortgage.compute` with `extra: 0` reports `0` months saved and with `extra: 500` reports months saved > 0 and interest saved > 0; `loanEmi.prefill({liabilities:[{name:'a',balance:5000,ratePct:9},{name:'b',balance:9000,ratePct:11}], goals:[]})` returns `{principal: 9000, ratePct: 11}`.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement both definitions. The mortgage payoff loop runs month by month with a hard cap of `years*12 + 1` iterations.
- [ ] **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `feat(calculators): loan EMI and mortgage`.

> **SEO content rules (apply to every calculator task).** `seo.pageTitle` ≤ 60 chars; `metaDescription` 120-160 chars; `intro` and `howItWorks` written as plain, specific prose for this calculator (no text shared between calculators); `faq` has 4-6 entries; `related` lists 2-3 existing slugs. No currency symbols, digits-with-currency or lakh/crore anywhere in `seo` text. Rates are described as "example", never as a country's rate. Task 7 adds a registry test enforcing these.

### Task 3: Compound interest, SIP, inflation

**Files:** Create `compound-interest.ts`, `sip.ts`, `inflation.ts`, `growth.test.ts`.

**Interfaces:** Consumes Task 1 helpers. Produces `compoundInterest`, `sip`, `inflation` (`Calculator`, slugs `compound-interest`, `sip`, `inflation`).

- `compound-interest`: inputs `principal`, `ratePct`, `years`, `compoundsPerYear` (number, 1-365, default 12), `monthlyAdd` (money, default 0). Headline = final amount; rows = total contributed, interest earned; series by year (`balance`, `contributed`).
- `sip`: inputs `monthly`, `ratePct`, `years`, `stepUpPct` (percent, yearly increase of the deposit, default 0). Headline = future value; rows = invested, gains. Prefill `monthly` from `mfSipMonthly`.
- `inflation`: inputs `amount`, `ratePct`, `years`; headline = future cost of `amount`; rows = "what today's amount buys then" (`amount / (1+r)^years`).

- [ ] **Step 1: Write failing tests:** `compoundInterest.compute({principal:1000, ratePct:10, years:1, compoundsPerYear:1, monthlyAdd:0}).headline.value === 1100` (±0.01); same with `ratePct: 0` returns `1000`; `sip.compute({monthly:1000, ratePct:12, years:1, stepUpPct:0}).headline.value` ≈ `12682.50`; `stepUpPct: 10` over 2 years invests `12000 + 13200 = 25200`; `inflation.compute({amount:100, ratePct:6, years:10}).headline.value` ≈ `179.08`; `ratePct: 0` returns `100`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `feat(calculators): compound interest, SIP, inflation`.

### Task 4: Savings goal, emergency fund, retirement

**Files:** Create `savings-goal.ts`, `emergency-fund.ts`, `retirement.ts`, `planning.test.ts`.

**Interfaces:** Produces `savingsGoal`, `emergencyFund`, `retirement` (slugs `savings-goal`, `emergency-fund`, `retirement`). Each defines `goal(v, r)` returning `{title, target, deadline}` (ISO date) for "save as goal".

- `savings-goal`: inputs `target`, `saved`, `months` (months, 1-600), `ratePct`. Headline = `monthlyFor(target, ratePct, months, saved)`. Prefill from the goal with the nearest deadline: `target`, `saved` (= `current`), `months` from days to deadline (min 1).
- `emergency-fund`: inputs `monthlySpend`, `monthsCover` (default 6, 1-36), `saved`. Headline = target (`monthlySpend × monthsCover`); rows = still needed, months of cover you have. Prefill `monthlySpend`.
- `retirement`: inputs `currentAge`, `retireAge`, `monthlySpend` (today's money), `saved`, `monthlySaving`, `returnPct`, `inflationPct`, `withdrawalPct` (default 4). Corpus needed = `monthlySpend×12×(1+inflation)^years / (withdrawalPct/100)`; projected = `fv(monthlySaving, returnPct, years×12, saved)`; headline = shortfall (0 if none); rows = corpus needed, projected corpus, extra monthly saving needed (`monthlyFor`). Prefill `saved` from `netWorth`, `monthlySpend`.

- [ ] **Step 1: Write failing tests:** `savingsGoal.compute({target:12000, saved:0, months:12, ratePct:0}).headline.value === 1000`; target already met (`saved: 20000`) → headline `0`; `emergencyFund.compute({monthlySpend:2000, monthsCover:6, saved:5000}).headline.value === 12000` and "still needed" `7000`; `retirement.compute` with `retireAge <= currentAge` returns `message` mentioning age; with `{currentAge:30, retireAge:31, monthlySpend:1000, saved:0, monthlySaving:0, returnPct:0, inflationPct:0, withdrawalPct:4}` corpus needed = `300000`; `savingsGoal.goal(...)` returns a `deadline` that is `months` after today (ISO `YYYY-MM-DD`).
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `feat(calculators): savings goal, emergency fund, retirement`.

### Task 5: Debt payoff and net worth

**Files:** Create `debt-payoff.ts`, `net-worth.ts`, `debt.test.ts`.

**Interfaces:** Produces `debtPayoff`, `netWorth` (slugs `debt-payoff`, `net-worth`).

- `debt-payoff`: fixed three debt slots keyed `d1Balance,d1Rate,d1Min,d2…,d3…` (a zero balance means unused) plus `extra` (monthly extra, default 0). Computes months and total interest for **avalanche** (highest rate first) and **snowball** (smallest balance first); headline = months saved by the better method; rows = months and interest per method. A debt whose payment cannot cover its monthly interest, with no extra to help, yields `message: "Payments do not cover the interest, so this never pays off."`. Prefill fills slots from the three largest liabilities (`balance`, `ratePct`, `emi` as min).
- `net-worth`: inputs `assets`, `liabilities`; headline = difference; rows = both totals. Prefill from `totalAssets`, `totalLiabilities` of `PrefillData`.

- [ ] **Step 1: Write failing tests:** one debt `{d1Balance:1000,d1Rate:12,d1Min:100}`, `extra:0` → both methods report `11` months; `{d1Balance:1000,d1Rate:12,d1Min:5}` returns the "never pays off" message (monthly interest is 10 > 5) and the test finishes (no infinite loop); two debts where avalanche interest ≤ snowball interest; `netWorth.compute({assets:500, liabilities:200}).headline.value === 300` and negative results are allowed.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement with a month cap of 1200. **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `feat(calculators): debt payoff and net worth`.

### Task 6: Registry and content checks

**Files:** Create `lib/calculators/index.ts`, `index.test.ts`.

**Interfaces:** Produces `CALCULATORS: Calculator[]` (the ten, in the spec §5 order) and `getCalculator(slug: string): Calculator | undefined`.

- [ ] **Step 1: Write failing tests:** exactly ten calculators with unique slugs; every `related` slug exists; each `seo` obeys the content rules (title ≤ 60, description 120-160, 4-6 FAQ entries, no `[$€£₹¥]` and no `lakh`/`crore` in any seo string); no two calculators share an identical `intro`; every calculator's `compute` runs on its own `default` values and returns a headline or rows with no `NaN`/`Infinity`; every input has `min ≤ default ≤ max`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement the index. **Step 4:** Run → PASS (fix any seo text the checks reject).
- [ ] **Step 5:** Commit `feat(calculators): registry and content checks`.

### Task 7: Template, explainer, JSON-LD

**Files:** Create `components/calculators/CalculatorView.tsx`, `Explainer.tsx`, `seo.ts`, `lib/calculators/currency.ts` (+ `currency.test.ts`).

**Interfaces:**
- Produces `currency.ts`: `CURRENCIES = ['USD','EUR','GBP','INR','AED','SGD','AUD','CAD'] as const`; `defaultCurrency(browserLocale: string | undefined): string`, maps the locale's region to a listed currency (`en-GB`→GBP, `en-IN`→INR, …), else `'USD'`.
- Produces `<CalculatorView calc={Calculator} prefill?: Partial<Values> onSaveGoal?: (g:{title:string;target:number;deadline:string}) => void />` (client component) and `<Explainer calc={Calculator} />` (server component), and `calculatorJsonLd(calc: Calculator, url: string): object[]` returning a `WebApplication` and a `FAQPage` object.

`CalculatorView`: renders inputs from `calc.inputs` (labels, units, `currencySymbol` for money inputs), runs `validate` then `compute` on change, shows `message` when set, headline + rows via `formatMoney`/`formatPct`, a lazy-loaded Recharts line/area chart when `series` exists, a currency `<select>` (default from `defaultCurrency(navigator.language)`), the "from your data" tag on prefilled fields (cleared on edit), a "Reset to my data" button when prefill is given, a sticky headline bar on phone, and the "Estimates only, not financial advice." line. A "Save as goal" button shows when both `calc.goal` and `onSaveGoal` exist.

- [ ] **Step 1: Write failing tests** for `currency.ts`: `defaultCurrency('en-GB') === 'GBP'`, `'en-IN' → 'INR'`, `'de-DE' → 'EUR'`, `undefined → 'USD'`, `'xx-YY' → 'USD'`. Add a test that `calculatorJsonLd` output contains a `FAQPage` whose `mainEntity` length equals the calculator's FAQ count (put in `seo` test file only if it can import without JSX; otherwise verify in Task 8's build check).
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement `currency.ts`, `seo.ts`, `Explainer.tsx`, `CalculatorView.tsx`. Format with `formatMoney(v, { currency, locale: undefined })`; a zero-decimal currency must show no decimals and a 10-digit amount must switch to `compact`.
- [ ] **Step 4:** Run `npm test` → PASS; run `npm run lint` → clean.
- [ ] **Step 5:** Commit `feat(calculators): shared template, explainer and JSON-LD`.

### Task 8: Public routes, sitemap, robots

**Files:** Create `app/(public)/layout.tsx`, `app/(public)/calculators/page.tsx`, `app/(public)/calculators/[slug]/page.tsx`, `app/sitemap.ts`, `app/robots.ts`.

**Interfaces:** Consumes `CALCULATORS`, `getCalculator`, `CalculatorView`, `Explainer`, `calculatorJsonLd`. Site origin read from `process.env.NEXT_PUBLIC_SITE_URL` (a fallback constant is acceptable for local builds).

- `(public)/layout.tsx`: server layout with `LandingNavbar` and a footer; no auth check.
- `[slug]/page.tsx`: `generateStaticParams` returns every slug; `generateMetadata` sets title, description, canonical, Open Graph; the page renders `CalculatorView`, `Explainer`, JSON-LD in a `<script type="application/ld+json">`, and, for signed-in visitors only (client check of `localStorage` token in a small client component), the line "Open with your own numbers" linking to `/tools/<slug>`. Unknown slug → `notFound()`.
- `calculators/page.tsx`: index grid linking to all ten, with its own metadata.
- `sitemap.ts`: `/`, `/calculators`, and every `/calculators/<slug>`. `robots.ts`: allow `/calculators`, disallow the app areas.

- [ ] **Step 1:** Read the Next.js docs for the metadata, `generateStaticParams`, `sitemap` and `robots` file conventions in this version.
- [ ] **Step 2:** Implement the files above.
- [ ] **Step 3:** Run `npm run build`. Expected: build succeeds and lists `/calculators/<slug>` ×10 as static (●/○), `/sitemap.xml` and `/robots.txt`.
- [ ] **Step 4:** Run `npm run start`, open `/calculators/sip` logged out, and confirm: page shows without login, the FAQ and intro are present in the raw HTML (`curl` the URL and grep for a FAQ question), `/sitemap.xml` lists eleven calculator URLs plus `/` (twelve entries total).
- [ ] **Step 5:** Commit `feat(calculators): public calculator pages, sitemap, robots`.

### Task 9: In-app section, prefill, save as goal, nav

**Files:** Create `app/(app)/tools/page.tsx`, `app/(app)/tools/[slug]/page.tsx`, `hooks/useCalculatorPrefill.ts`; modify `components/shell/nav.ts`.

**Interfaces:**
- Produces `useCalculatorPrefill(calc: Calculator): { values: Partial<Values>; ready: boolean }`: builds `PrefillData` from `useWealthSummary()` (liabilities: cents → major units, `interestRate` → `ratePct`; `totalAssets`/`totalLiabilities`/`netWorth` as given), `useTransactions()` (monthlySpend = average monthly expense over the last 3 full months of data, or `undefined` with no expenses), `useGoals()`, and `useWealth` or the mutual-fund hook for `mfSipMonthly`; then calls `calc.prefill?.(data)`. Confirm each field's unit and name against the hook return types before mapping; leave a field `undefined` when it cannot be mapped.
- Consumes `useGoals().addGoal(data: NewGoalInput)` for "save as goal". **Known limit:** `useGoals` keeps goals in local component state seeded with sample data (`hooks/useGoals.ts`), so a saved goal shows in the session but is not stored. The button is wired to `addGoal` and shows "Added to Goals"; true saving is the existing Goals page's job to fix.
- `nav.ts`: add `{ href: '/tools', icon: Calculator, label: 'Calculators' }` (lucide `Calculator`) to `NAV`; it is not in `PHONE`, so it lands in `MORE_ITEMS`.

- [ ] **Step 1:** Add the nav item; run `npm test` (no nav test exists; this is a safe check) and confirm the sidebar shows it in `npm run dev`.
- [ ] **Step 2:** Implement `useCalculatorPrefill` and a pure helper `averageMonthlyExpense(transactions, now): number | undefined` in `lib/calculators/prefillData.ts` with a test: three months of expenses of 100/200/300 → `200`; no expenses → `undefined`; income rows ignored.
- [ ] **Step 3:** Implement the two `tools` pages: index of calculators; detail page passing `values` and `onSaveGoal` to `CalculatorView`. No data for a calculator → defaults, no tags.
- [ ] **Step 4:** Run `npm test`, `npm run lint`, `npm run build` → all pass.
- [ ] **Step 5:** Manual check in `npm run dev` logged in: `/tools/loan-emi` opens prefilled from the largest liability and shows the tags; editing a field clears its tag; "Reset to my data" restores; `/tools/savings-goal` → "Save as goal" adds a goal visible on `/goals` in the same session.
- [ ] **Step 6:** Commit `feat(calculators): in-app tools with prefill and goal saving`.

### Task 10: Final verification

- [ ] **Step 1:** `npm test`, `npm run lint`, `npm run build` all pass with no warnings introduced.
- [ ] **Step 2:** Check each public page with the browser's accessibility tree or an axe pass: labelled inputs, visible focus, contrast in light and dark, phone width 375px with no horizontal scroll.
- [ ] **Step 3:** Confirm no network request carries input values from a public page (browser network tab while typing).
- [ ] **Step 4:** Open a PR into the staging branch, never main, describing the section and listing the "save as goal is session-only" limit.

---

## Self-review

- **Spec coverage:** goals 1-5 → Tasks 2-9; non-goals respected (no backend, no tax); §6 registry/routes/template/currency/prefill → Tasks 1, 6-9; anti-goals (no data sent, no India-only, no drift, no silent override) → Tasks 7, 8, 10.
- **Spec correction found:** the spec says "save as goal" reuses the existing goals endpoint. `useGoals` is local state with sample data and has no endpoint, so Task 9 wires to `addGoal` and flags the limit. The spec doc should be updated to match.
- **Type consistency:** `Calculator`, `Values`, `Result`, `PrefillData`, `compute`, `prefill`, `goal` are defined in Task 1 and used unchanged afterwards.
