# Wealth page redesign: "Glow"

Date: 2026-12-23. Status: approved by Team Evatril on 2026-12-23.
Replaces the page design in `2026-12-17-wealth-redesign-design.md` ("The Daily You").
Agreed look: page "Chosen" on https://claude.ai/artifact/AnauWRc4vAVRWCgXaNnuxq (light and dark, desktop and phone). Its amounts are samples.

## 1. Intent

Team Evatril asked for a completely new look: creative, simple, elegant, attractive. They supplied a portfolio dashboard as the reference and chose the version in FinTrack's blue and orange.

The page answers three questions at a glance: what do I own, what do I owe, am I covered?

## 2. Goals and limits

- Ship the agreed look for desktop, tablet and phone, in light and dark.
- Keep every current action: add (stock, fund, SIP, asset, loan, policy), remove, mark a premium paid, hide amounts, refresh, the "pay extra" loan slider.
- Show only numbers FinTrack has. No daily change and no live-price claims.
- Not in this round: editing a holding or loan, new price sources, restyling other pages.
- It fails if: past months are shown with wrong totals, text on the coloured panel is hard to read, or the phone is a squeezed desktop.

## 3. Approaches

| | What | Trade-off |
|---|---|---|
| **A (recommended)** | New screens in `components/wealth/glow/`; keep the hooks, forms and tested logic | Clean result, no old styles carried over |
| B | Restyle the newspaper components in place | Fewer new files, but their structure (stories, columns, ads) does not fit this layout |
| C | Add this as a second view beside the newspaper | Two wealth pages to maintain |

The look was chosen by Team Evatril. Approach A is the builder's recommendation and is approved with this document.

## 4. The page

**Desktop (1100px and up)**, top to bottom:
1. Title, "Prices as of", Hide amounts, Refresh, Add.
2. Five tiles: You own, You owe, Invested, Gain since bought, Return.
3. Net worth: the large number, then one bar per month from the previous month's value to this month's. Blue is up, orange is down. Choosing a bar shows that month. Ranges: 1Y and All.
4. How much is yours (net worth as a share of what you own, by month) and What you own (ring and legend).
5. Coloured panel on the right: Life cover, Loans, Coming up.
6. Everything you own: the full list. A row opens to show bought-at price, gain, share of total, price time and Remove.

**Tablet (768 to 1099px):** the coloured panel moves below the net worth chart at full width.

**Phone (below 768px):** coloured net worth card, four tiles, next 30 days, the list, then Loans and Life cover. One scrolling page; the old section tabs go.

**Details**
- Loans: total owed, a year-by-year payoff line at today's payments, and each loan's clear date. Opening it shows the "pay extra" slider and Remove. A loan without an EMI, or whose EMI does not cover interest, is left out of the line and says so.
- Life cover: `lifeCover()` as today (term life only). No arc without a life policy; it offers "Add a life policy". If the need is 0 because no budgets are set, it shows the cover amount without a target.
- All other policies are listed in Life cover's opened view with Mark paid and Remove.
- Coming up: EMIs, SIPs and premiums due in the next 30 days, plus the next premium with Mark paid. Loan due dates may be a full date or just a day ("15"); both roll forward monthly. An EMI with no due date is not counted.

## 5. States

- **Empty account:** the coloured panel becomes a welcome, "Add the first thing you own", with the six add choices. No zero-filled charts.
- **No loans:** "You own all of it", 100%. No loans line.
- **Owes more than owns:** net worth is negative, "How much is yours" shows 0%, the chart scale includes values below zero.
- **History under 2 points:** today's number and "Your chart grows each month".
- **Hidden amounts:** `••••` everywhere, including chart labels and screen-reader text. Bars and percentages stay.
- **Loading:** grey tiles in the same layout. **Error:** "Couldn't load your wealth" and Try again.

## 6. Look

- Geist only, numbers in regular weight. Cards 24px radius, panel 28px, 8px gaps, no shadows.
- Light: page `#EFEFEF`, card `#FCFCFC`. Dark: the existing `#0E0D12` and `#18171D`.
- Up `#3A5BFF` (dark `#6D86FF`), down `#F26B2E`. Panel blends `#2F4BE0`, `#7A3FB8`, `#C2482A`; white text on each is at least 4.5:1.
- This panel is a deliberate exception to the 16 December "no violet gradient" rule, for this page only.
- Colour is never the only signal: the chart also says "Up" or "Down". Tap targets are 44px or more. Reduced motion turns movement off. The only motion is the bars growing once on load.
- Money goes through `lib/format.ts`. No component writes a currency sign or lakh/crore.

## 7. Backend fix the chart needs

Found while checking the data:
- `snapshot.worker.ts` saves only manual assets and loans each month. **Stocks and funds are missing**, so past net worth is too low for anyone who invests.
- The snapshot columns are 32-bit and stop at about ₹2.14 crore. A larger total fails to save, and because one `try` wraps the whole loop, every user after that one is skipped too.

Fix:
1. Save manual assets plus stocks and funds, minus loans. If any part cannot be read, skip that user this month instead of saving a wrong total.
2. Handle each user separately, so one failure is logged and the rest continue.
3. Migration: the three amount columns become `BigInt`; add `includesInvestments Boolean @default(false)`, set to true by the fixed job.
4. `GET /wealth/history` returns only flagged months to users with stocks or funds. Users without them keep their full history. Filtering on the server corrects the dashboard chart too, with no page change.

Old months cannot be repaired, because past holdings were never stored. **Investors will see the chart start fresh and gain one bar a month.**

## 8. Code

- New pure, tested helpers in `lib/wealth/`: month bars and scale, payoff line, coming up.
- Reused: `rows.ts`, `cover.ts`, `payoff.ts`, `section.ts`, `forms.tsx`, all hooks. `/stocks` and `/mutual-funds` redirects keep working and scroll to the list, filtered.
- `forms.tsx` is shared with the app-wide quick-add, so it is restyled once and checked in both places.
- The newspaper components, their unused logic and `wp-*` styles are removed from use. Files move to `_to_delete`, not hard-deleted, after Team Evatril's OK.
- Branch: `feat/wealth-glow`, started from staging after PR #13 was merged.

## 9. Done means

- Unit tests: bars (up, down, flat, negative, one point), payoff line (no EMI, EMI below interest), coming up (both date forms, month ends), history filter, snapshot job (includes investments, large totals, one user failing).
- Client tests, backend tests, lint and build pass.
- Checked in the browser at 390, 768, 1280 and 1920px, light and dark, with full, empty, no-loan and hidden-amount accounts.
