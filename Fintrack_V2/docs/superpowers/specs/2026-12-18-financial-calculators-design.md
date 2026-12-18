# Financial calculators section

## 1. Intent

Team Evatril wants one section that holds the personal-finance calculators (loan/EMI, SIP, retirement and so on), serving two jobs at once:

1. **Public pages for search.** People search "SIP calculator" or "mortgage calculator". Each calculator is its own public, indexable page that also reads well to AI answer engines. It brings new visitors to FinTrack.
2. **In-app tools with the user's own data.** A signed-in user opens the same calculator and the inputs are filled from their Goals, Wealth, Budget and Transactions data. They can then save the result as a goal.

Why: the public side earns visitors, the in-app side makes the product more useful to people who already have an account. One calculator definition serves both, so a fix or a new calculator is made once.

## 2. Goals, non-goals, anti-goals

**Goals**
1. Ten pure-math calculators in the first release (§5).
2. Every calculator available at a public URL and inside the app, from one definition.
3. Public pages that score well on SEO, AIO and GEO: static HTML, one title and description each, an explainer, a FAQ with FAQ schema, a sitemap entry, links to related calculators.
4. In-app prefill from the user's data, always editable, with a visible "from your data" marker on each prefilled field.
5. Global from day one: currency and locale are never hard-coded (§6).

**Non-goals (this release)**
- Rules-based calculators: income tax, tax-saving deposits, capital gains. They need per-country rules that change every year and carry liability if wrong. They come later, country by country.
- Backend changes. The section is client-only. Saving a goal reuses the existing `useGoals().addGoal`. Note: that hook keeps goals in local state with sample data and has no endpoint, so a saved goal lasts only for the session until the Goals page is given real storage.
- Saving calculator runs, sharing links with results, PDF export, user accounts for public visitors.
- A visitor-facing currency list beyond the few currencies `Intl` supports well (§6 sets the starting list).

**Anti-goals (a failure even if it works)**
- A public visitor's input is sent to our servers. The math runs in the browser and nothing is posted.
- An India-only default leaking into the public pages (₹, lakh, crore, Indian rates as the only example).
- Results that look like financial advice. Every page states that the numbers are estimates.
- Ten near-identical page files that drift apart.
- Prefilled values silently overriding what the user typed.

## 3. Constraints

- Next.js 16.2.1 App Router. Read the relevant guide in `client/node_modules/next/dist/docs/` before writing route, metadata, sitemap or static-generation code (see `client/AGENTS.md`). Do not rely on older Next.js habits.
- React 19 with React Compiler, Tailwind 4, the `ft-*` classes and tokens in `globals.css`, TanStack Query for data. Geist, Geist Mono, Instrument Serif only. No glows, text at least 11px, WCAG AA in light and dark.
- Breakpoints: phone <768, tablet 768-1099, desktop ≥1100.
- The in-app routes live in `app/(app)/` behind login. The public routes need their own layout that does not require login. `app/page.tsx` (landing) and `app/auth/` are the only public routes today, so there is no public layout to reuse beyond `components/landing/LandingNavbar.tsx`. Login is enforced only in the `(app)` layout (a client-side token check, no middleware), so new public routes need no allow-list.
- A liability already carries `interestRate`, `remainingBalanceInCents` and optional `emiInCents` (`hooks/usewealth.ts`), so the loan calculators can prefill fully. Where a field is missing for a user (for example no EMI), that input stays at its default with no tag; no data-model change.
- Existing hooks that can supply prefill: `useGoals`, `useWealth` / `useWealthSummary`, `useBudgets`, `useTransactions`, `useStockPortfolio`, `useMFPortfolio`. The exact fields each calculator reads are for the builder to confirm against those hooks.
- Money and numbers: `lib/format.ts` (`formatMoney`, `formatPct`, `currencySymbol`) is the one place currency formatting lives. Its default is INR / en-IN until a user setting exists.
- Tests: `npm test` runs `node --test "src/**/*.test.ts"` with `.ts` import suffixes. Each calculator's math gets a test.
- Global product: 3-region audience, no India-only values. The public pages compute in the browser, so the 3-region data-residency rule holds for them with no extra work. Prefill goes through the existing authenticated API like every other page.

## 4. Approaches

- **A. One shared engine with a registry. CHOSEN by Team Evatril.** Each calculator is a definition: inputs, a pure compute function, result display, and its SEO text. One page template renders any calculator. Public at `/calculators/[slug]`, statically generated; in-app at `/calculators` and `/calculators/[slug]` inside `(app)`, with prefill and "save as goal". Trade-off: the shared template limits unusual layouts, so a definition may supply its own results component (for example a custom chart). Chosen because SEO and in-app use come from the same code and new calculators cost one file.
- **B. A hand-built page per calculator.** Total freedom per page, but ten copies of layout, SEO markup and prefill code that drift apart, and every fix is repeated ten times. Not chosen.
- **C. In-app only now, public pages later.** Fastest to ship, but gives up search traffic (a stated goal), and public pages added later mean reworking every calculator. Not chosen.

## 5. Scope: the first ten calculators

All pure math, same formulas everywhere, only currency and number formatting vary.

| Slug | Calculator | In-app prefill (where the data exists) |
|---|---|---|
| `loan-emi` | Loan / EMI | Liabilities (balance, rate, EMI) |
| `mortgage` | Mortgage with extra payments | Liabilities |
| `compound-interest` | Compound interest | none |
| `sip` | SIP / recurring investment growth | Mutual fund SIPs |
| `savings-goal` | Savings goal: how much per month | Goals (target, deadline, saved so far) |
| `retirement` | Retirement and FIRE | Net worth, monthly spend from Transactions |
| `emergency-fund` | Emergency fund | Monthly spend from Transactions or Budget |
| `debt-payoff` | Debt payoff (snowball vs avalanche) | Liabilities |
| `inflation` | Inflation: future cost and today's value | none |
| `net-worth` | Net worth | Assets and liabilities from Wealth |

The slug list and the order are a starting point; the builder may merge or split a calculator if the math reads more clearly (note it in the plan).

## 6. Design

**Registry and engine**
- `lib/calculators/` holds one file per calculator and an index that exports the list. A definition has: `slug`, `title`, `shortDescription`, `inputs` (label, key, type, default, min/max, unit), a pure `compute(values)` returning numbers and a schedule or series, a `seo` block (page title, meta description, intro, how-it-works text, 4-6 FAQ entries, related slugs), and an optional `prefill(data)` that maps the user's data to input values.
- `compute` is pure and has a test with a few hand-checked cases (including zero rate and zero term).
- Inputs are validated at the edge of the form (finite numbers, sensible bounds). Invalid input shows a message and no result, never `NaN`.

**Routes**
- Public: `app/(public)/calculators/page.tsx` (index of all calculators) and `app/(public)/calculators/[slug]/page.tsx` (one calculator). URLs: `/calculators` and `/calculators/<slug>` on the main domain. Static generation for every slug. Each page sets its own metadata, canonical URL, Open Graph tags, `SoftwareApplication` or `WebApplication` structured data and `FAQPage` structured data. `app/sitemap.ts` and `app/robots.ts` list them.
- In-app: `app/(app)/tools/page.tsx` and `app/(app)/tools/[slug]/page.tsx`, so URLs are `/tools` and `/tools/<slug>`. Route groups do not change URLs, so the in-app section cannot also use `/calculators` (the build would fail on the clash). Same template component, with prefill and "save as goal" turned on.
- A signed-in visitor on a public calculator page sees one extra line, "Open with your own numbers", linking to `/tools/<slug>`. The public page itself stays static and identical for everyone.
- Sidebar: add "Calculators" (linking to `/tools`) to `NAV` in `components/shell/nav.ts`. It goes in the "More" list on phone, like Insights and Goals.
- The public pages link to sign-up with a plain line ("use your own numbers automatically"), not a pop-up.

**Template**
- Desktop: inputs on the left, results and chart on the right. Phone: inputs first, then results below, with a sticky summary of the main result.
- Result charts use Recharts, loaded lazily on the client so the page stays fast.
- The explainer, FAQ and related links render as server HTML so crawlers and AI engines read them without running JavaScript.
- A visible line on every page: "Estimates only, not financial advice."

**Currency and locale (global)**
- Money uses `formatMoney` from `lib/format.ts`; no component writes a currency sign.
- Server-rendered copy (explainer, FAQ, structured data) is currency-neutral prose with no amounts, so each page has one URL and no per-currency variants. Worked examples with amounts appear only in the interactive result, in the selected currency.
- Public: a small currency selector (starting list: USD, EUR, GBP, INR, AED, SGD, AUD, CAD) with the default taken from the visitor's browser locale, falling back to USD. The in-app section uses the app's default from `lib/format.ts` and also shows the selector, so a non-India user is never stuck with the INR default.
- Example amounts and default values in the public copy are written in the selected currency, not in rupees only. Default inputs are neutral numbers (for example 100,000 principal), not tied to one country's rates.
- Interest-rate defaults are labeled as examples ("5% is an example, enter your own rate").

**Prefill (in-app only)**
- On load, `prefill(data)` fills inputs from the user's data. Each prefilled field shows a small "from your data" tag and can be edited; editing clears the tag. A "reset to my data" action restores it.
- If the user has no data for a calculator, it opens with the neutral defaults and no tags.
- "Save as goal" (`savings-goal`, `retirement`, `emergency-fund`) creates a goal through the existing goals hook, after the user confirms the name, amount and date.

## 7. What is left to the builder

- Exact field mapping for each `prefill`, checked against the real hook return types.
- The chart choice per calculator and the final wording of the explainer and FAQ text (written to read as human, not templated; no duplicated paragraphs between pages).
- The currency list's final order and how the choice is remembered (local storage is fine).
- Whether `mortgage` and `loan-emi` share one engine.
- Page-level performance work (budgets for largest content paint on the public pages) and accessibility details of the inputs and results.
- Analytics: none specified in this release.

## 8. Calls made while writing this (change any of them)

1. Public pages at `/calculators/...` on the main domain; in-app at `/tools/...` (route clash otherwise).
2. Public pages carry one plain sign-up line, no banner or pop-up. Banners can be added after seeing traffic.
3. Starting currency list as in §6.
4. Lacking a field for a user, a prefill is left empty, never a data-model change.
5. Server HTML is currency-neutral; amounts show only in the interactive part.
