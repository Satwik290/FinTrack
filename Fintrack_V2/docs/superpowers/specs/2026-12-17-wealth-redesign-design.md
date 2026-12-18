# Wealth page redesign: "The Daily You"

Visual reference:
- Desktop: [`2026-12-17-wealth-redesign-mockup-desktop.html`](./2026-12-17-wealth-redesign-mockup-desktop.html). Press "Next edition" and "Night edition" to see both.
- Phone: [`2026-12-17-wealth-redesign-mockup-phone.html`](./2026-12-17-wealth-redesign-mockup-phone.html). Each phone scrolls; the tabs, ticker pause, chart notes, holdings and slider work.

The mockups are the agreed look. Their numbers are sample data.

## 1. Intent

Wealth today is a 1,479-line page:
- six tabs (overview, stocks, mutual funds, assets, liabilities, insurance)
- its own fonts (Syne, DM Sans, Space Mono), aurora glows and CSS
- two unlinked copies of its tabs at `/stocks` and `/mutual-funds`

It looks like a different app from the redesigned dashboard.

The new page is a personal markets newspaper, **The Daily You**. It answers three questions: what do I own, what do I owe, am I covered? It answers them as a front page written from the user's real numbers. A new "edition" each day (headline, money weather, classifieds) gives a reason to come back. The financial-ticker feel the team asked for comes from the tape, the stock-quote net worth and the listings.

How we got here:
- Directions shown: Terminal, Market map, Departure board.
- Then two remixes. Remix 2, the newspaper, was chosen.
- It was made richer (v3), and the phone view was reworked as swipeable sections.

## 2. Goals, non-goals, anti-goals

**Goals**
1. Ship the look in the mockups, desktop and phone, light and dark.
2. One Wealth page. It replaces the old page and absorbs `/stocks` and `/mutual-funds`.
3. Keep everything users can do today: add or remove a stock, fund (lump sum or SIP), asset, loan or policy; mark a premium paid; hide amounts; refresh.
4. Honest numbers. Every price has an "as of" time; every percentage says what it is measured against.

**Non-goals (this round)**
- Editing a holding, or "sell some". The backend has no update endpoints; only Remove is offered.
- Intraday prices or any change to the 4-hour price worker.
- Backend changes. This is client-only (§9 lists the one allowed exception).

**Anti-goals (a failure even if it works)**
- Implying live trading data. No "today" or "day change" anywhere: prices refresh every 4 hours, and no day-change field exists.
- Hard-coding India: the ₹ sign, lakh and crore must come from the user's locale and currency.
- A story that states something the data doesn't support (for example a cover gap when no life cover data exists).
- Motion that can't be stopped.

## 3. Constraints

- Next.js 16.2.1 App Router. Read `client/node_modules/next/dist/docs/` before writing route or redirect code (see `client/AGENTS.md`).
- React 19 with React Compiler, Tailwind 4 plus the `ft-*` classes in `globals.css`, framer-motion 12, TanStack Query, Zustand.
- Tokens and fonts come from the dashboard redesign:
  - Geist for body and numbers, Geist Mono for listings, Instrument Serif for display.
  - No Syne, DM Sans or Space Mono.
  - No page-local `GLOBAL_CSS`.
- Breakpoints: phone <768, tablet 768–1099, desktop ≥1100.
- Text at least 11px. WCAG AA contrast in both themes. No glows.
- Client tests: `npm test` (`node --test "src/**/*.test.ts"`, imports with `.ts`).
- Global product: a 3-region audience. SEO metadata stays on the route.
- Currency and locale come from `lib/format.ts`. It is the single place the INR / en-IN default lives, as on the dashboard, until a user setting exists. No component writes a currency sign or lakh/crore itself; that is what "no hard-coding" means for this round.

## 4. Approaches

- **A. New page built from small parts. CHOSEN by Team Evatril.** New components in `components/wealth/` plus pure logic in `lib/wealth/` with tests. The old page file is replaced. The add-form logic is moved out of it into one Add sheet, keeping the same hooks and fields.
- B. Restyle the old page in place. Least churn, but it keeps one giant file and the old visual system. Rejected.
- C. Keep the old tabs and add the newspaper as a separate view. Two Wealth pages to maintain. Rejected.

## 5. The page

### 5.1 Desktop and tablet (one long front page)

1. **Strip:** "Markets edition · No. N" on the left; "Prices as of HH:MM · next check HH:MM" on the right.
   - The edition number is the day of the year (1–366) of the local date. The client can't see when the account was created, and backend changes are out of scope.
   - The "as of" time is the newest `priceLastUpdated` / `lastSynced`. "Next check" is that time + 4h.
   - If no price was ever checked, the right side says "Prices not checked yet".
2. **Masthead:**
   - "The Daily *You*", Instrument Serif, double rule below.
   - Motto: "Everything you own, everything you owe, every morning."
3. **Dateline:**
   - Money weather: icon and a word from the edition, plus investment gain %.
   - The long date in the user's locale.
   - "One reader · {net worth}".
   - Next to it sit the existing **hide amounts** toggle and a **Refresh** button (same as today's sync: refetch).
4. **Ticker tape:**
   - Dark band, one item per holding: symbol, price, and % since bought, coloured by direction.
   - Prices are shown in the user's currency, because the server stores every price already converted (`priceInr`). The original USD price isn't stored, so it isn't shown anywhere, in the ticker or the listings.
   - Funds show NAV. Gold, other assets and loans close the run.
   - A visible **pause button**. It also pauses on hover and on keyboard focus.
   - No animation under `prefers-reduced-motion`.
   - Everything in it also appears in the listings, so nothing lives only in the moving strip.
5. **Lead story** (8 of 12 columns), from the edition (§6):
   - kicker, headline (serif, accent italic), byline "By your portfolio desk · N min read · Filed HH:MM"
   - **Chart:** 12-month net worth (§7)
   - **Story:** two-column text, red drop cap
6. **Side column** (4 of 12):
   - **Net worth quote:** the big number; gain on investments (amount and %); then You own, You owe, Insured for.
   - **Movers:** the top 2 gainers and the top loser "since you bought", with big arrows. Fewer holdings means fewer rows.
   - **The breakdown:** a print-style hatched stacked bar of the allocation, with a legend.
7. **Below the fold**, four columns under a double rule:
   - **Stocks:** includes crypto.
   - **Funds** and **At home:** manual assets.
   - **Debt desk:** the largest loan by remaining balance. With more than one loan, it lists the rest below.
   - **Cover:** policies, plus the cover check.
8. **Classifieds:** 3 small ads from the edition (§6).
9. **Add:** a primary "+ Add" button in the page header opens the Add sheet (§8.4).

On tablet the lead story and side column stack, and the fold becomes 2 × 2.

### 5.2 Phone

- **Pinned masthead:** issue line, "The Daily *You*" at 40px, and four section tabs: **Front · Markets · Debt · Cover**. It stays fixed while the section scrolls.
- **Sections:**
  - Swipe left or right, or tap a tab, to switch.
  - The current section lives in the address as `?s=front|markets|debt|cover`; the default is front.
  - A page indicator ("A1 ● ○ ○ ○") floats above the tab bar.
- **Front:**
  - Ticker with pause, then kicker and headline.
  - Net-worth quote card with three tiles (own / owe / cover).
  - Chart with numbered notes, and chips under it naming each note. Tapping a chip highlights its note.
  - Movers as cards that swipe sideways.
  - The story's first paragraph, then "Read the full story" to expand.
  - Two classifieds.
- **Markets:**
  - The breakdown bar.
  - Filter chips: All · Stocks · Funds · Crypto · Home.
  - Holding rows, each with a small trend line (§8.1). Tap to expand in place (§8.1).
- **Debt:** headline, loan card with the road-trip bar, the "what if" slider (§8.2), and a "Next up" list (EMI dates).
- **Cover:** headline, the have-vs-need bar (§8.3), and the policies as ticket stubs.
- The floating "+ Add" button sits above the tab bar on every section.

### 5.3 Night

The night edition is the app's dark theme, driven by the existing theme switch. There is no separate toggle on the page. The paper is `#15141A`, ink `#EDE8DE`, accent `#FF8A66`, matching the mockup.

## 6. The edition (daily randomness that is honest)

`lib/wealth/edition.ts` is pure and tested.

- **Seed:** `hashSeed(userId + localDate)` with `mulberry32`, both from `lib/dashboard/seed.ts`. The same user on the same day always gets the same paper. The next day's paper is different.
- **Story candidates.** Each is built only when its data exists. Each has a kicker, a headline with one italic phrase, a 2–3 paragraph story and a weather word:
  - **Top mover:** the holding with the highest gain since bought, when at least one holding is in profit.
  - **Cash cushion:** cash and deposits as a share of assets, when manual assets include them.
    - How cash is recognised, by asset type or name, is the builder's call. Write it down in the code.
  - **Debt progress:** % of principal repaid on the largest loan, when there is a loan.
  - **Cover gap:** life cover only (§8.3), only when there is a life policy and the gap is above 0.
  - **Crypto:** when there is a crypto holding.
  - **Fallback**, always available:
    - With no holdings: "Your first edition is waiting", plus an invitation to add something.
    - With holdings: a net-worth summary.
- **Picking:** the seed chooses among the candidates, weighted so the top mover is chosen about twice as often as each of the others.
- **Weather:** comes from the chosen story plus the sign of the total gain:
  - bright (gain above 10%)
  - calm
  - clearing (debt story)
  - unsettled (cover gap)
  - gusty (crypto)
- **Classifieds:** pick 3, by seed, from templates whose data exists:
  - For hire: idle cash
  - Wanted: cover gap
  - Lost & found: the biggest loser
  - Notice: the steadiest asset
  - Free to a good home: one extra EMI a year and the months it saves
  - Seen around town: the SIP day

  Copy follows the mockup's voice: playful, short, never alarming.
- **Card tilt:** in the mockups the seed tilts only decorative stickers, by up to ±1.5°. Data cards never tilt.
- **Writing:** all story and classified copy uses `formatMoney` / `formatPct`, never a literal currency sign.

## 7. The chart

- **Data:** `useWealthHistory('1Y')` (monthly snapshots), with today's net worth from the summary as the last point.
  - With fewer than 2 points, show a quiet "Your chart starts next month" box instead.
- **Style:** engraved. Hatched area under a 2.4px ink line, dashed gridlines, three money labels on the y axis, months along the bottom, and a red "You are here" dot with a ring.
- **Notes:** up to 3 numbered notes, taken from dated events inside the window:
  - loans (`Liability.createdAt`, in red)
  - manual assets (`createdAt`)
  - fund lump sums (`investedAt`, when present)

  A holding with no date gets no note. The 3 notes are the largest by amount. On desktop the label sits beside the note; on phone it goes in the chip row.
- **Shaded band:** the month a loan began is shaded with red hatching, and the caption explains it.
- Accessible name: "Net worth over the last 12 months, from X to Y".

## 8. Interactions

### 8.1 Holdings (Markets)

- **A row shows:**
  - the symbol or short name
  - a sub-line with the name, exchange and quantity
  - the value in the user's currency
  - % since bought
  - a small trend line
- **Trend lines:**
  - Funds use `useMFNavHistory(schemeCode, '1Y')`. Load it only when the row is visible or expanded.
  - Stocks have no price history, so they show a straight line from buy price to current price. **This is a builder call to confirm.** Showing no line is also acceptable.
- **Tap or Enter expands the row in place:**
  - Bought at
  - Up or down by (amount)
  - Share of you (% of total assets)
  - Price checked (time)
  - **Remove**, which confirms first and uses the existing delete hooks
- One row is open at a time.
- **Filters:**
  - All
  - Stocks (NSE and US)
  - Funds
  - Crypto
  - Home (manual assets)

### 8.2 Debt "what if"

- The road-trip bar: done share = 1 − remaining / principal. A car marker sits at the done point and a flag at the end. Below it: "Taken {month year} · {principal}" and "Free {month year}".
- `lib/wealth/payoff.ts` is pure and tested. `monthsToClear(balance, annualRatePct, emi, extra)` runs a monthly amortisation loop with a 600-month cap. It returns months and total interest. It returns `null` if the payment doesn't cover the interest.
- **Slider:** extra per month from 0 to 50% of the EMI, rounded to sensible steps.
  - Shows "Free by {month year}" and "Saves {interest} in interest, N months sooner". At 0 it says "Your current plan".
- **Hidden** when the loan has no EMI. The card says "No fixed EMI" instead.
- If the EMI never clears the loan, the card says "At this EMI the loan doesn't shrink". No date is shown.

### 8.3 Cover

- **Have vs need:**
  - "have" = the sum of `sumInsured` over active `TERM_LIFE` policies only. "need" = `hlvMetrics.requiredCoverage`. gap = max(0, need − have), worked out on the client.
  - **Do not use `hlvMetrics.gap`.** The server subtracts every policy type (health, motor, home), which understates the life gap. Raise a backend ticket to fix the server gap; it is not part of this round.
  - "Insured for" in the net-worth quote is the sum of all active policies and is labelled as such. It is a different number from life cover, on purpose.
  - A hatched "have" bar with a red "need" tick, and a one-line explanation.
  - With no life policy, the card invites the user to add one, and no gap number is shown.
- **Ticket stubs:**
  - Policy name, cover and premium per frequency.
  - The torn-off side shows the next due date.
  - It turns red when due within 30 days.
  - It has a **Mark paid** action (existing `usePayPremium`) and **Remove**.

### 8.4 Add sheet

- One sheet: a bottom sheet on phone, a centred dialog on desktop.
- It starts with a type picker: Stock · Fund · SIP · Asset · Loan · Policy.
- Each form keeps today's fields, search (`useStockSearch`, `useMFSearch`) and hooks (`useAddStock`, `useAddMFLumpsum`, `useAddMFSip`, `useAddAsset`, `useAddLiability`, `useAddInsurance`).
- Validation stays as today or tighter. The sheet closes on success.
- Escape and the backdrop close it. Focus is trapped while open.

### 8.5 States

- **Loading:** a skeleton of the masthead and lead, using the dashboard's skeleton style.
- **Error:** a quiet box ("Couldn't load your paper") with Try again.
- **Empty account:** the fallback edition, the "chart starts next month" box, and an empty Markets section with an Add invitation.
- **Hidden amounts:** one switch for the whole app. The page reads and writes the dashboard's `isMasked` (`useDashboardStore` in `hooks/useDashboard.ts`), so hiding on either page hides on both. This page no longer uses `useWealthStore`. Every money figure shows `••••`, including the ticker, story text and classifieds. Percentages stay visible.

## 9. Routes and cleanup

- `/wealth` renders the new page.
- `/stocks` → `/wealth?s=markets&f=stocks`.
- `/mutual-funds` → `/wealth?s=markets&f=funds`.
- The redirects use the Next 16 way (check the docs).
- The old tabs never had URLs, so there are no other links to keep.
- **On desktop and tablet**, `s` scrolls to the matching section: Markets → the Stocks/Funds columns, Debt → Debt desk, Cover → Cover. `f=funds` scrolls to Funds instead of Stocks. The desktop columns have no filter chips. One parser, `lib/wealth/section.ts`, serves both layouts.
- The old page and its unused helpers (`components/wealth/*.tsx`, none of which are imported anywhere) are **not hard-deleted**. They move to the project's `_to_delete` area, or are left in place untouched until Team Evatril OKs the move.
- The one allowed backend change: none planned. If a stock holding needs its `createdAt` for chart notes, leave it out (§7) rather than changing the API.

## 10. Testing and done

- `node --test` units:
  - `edition.ts`: candidates only appear when their data exists; the same seed gives the same paper; the empty account gets the fallback; masked mode never shows a figure.
  - `payoff.ts`: known amortisation values; no EMI; an EMI below the interest; extra = 0.
  - Chart notes: at most 3, only inside the window, undated holdings skipped.
  - The `?s=` section parser.
- Browser checks against the Docker backend (seed accounts demo/empty):
  - 390, 768, 1280 and 1920px, light and dark, reduced motion on and off.
  - Console clean; the contrast script shows 0 fails; screenshots compared with the mockups.
- Lint clean in the files this branch touches.

## 11. Left to the builder

- Component split inside `components/wealth/`, and file names.
- Exact copy for the story and classified templates, within the voice in §6.
- How swipe is done on phone: scroll-snap preferred, no new dependency.
- How cash is recognised among manual assets (§6), written down in code.
- The stock trend line (§8.1): straight buy-to-now line or none.
