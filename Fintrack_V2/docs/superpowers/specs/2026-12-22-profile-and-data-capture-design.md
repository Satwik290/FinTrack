# Profile and missing-data capture (project B)

Status: DRAFT, awaiting approval from Team Evatril. Date: 2026-12-22.
Builds on: `2026-12-22-money-health-engine-design.md` (A, merged on `feat/nav-redesign`). Feeds: project C (`2026-12-22-tax-retirement-estate-design.md`).

## Intent and why

A shows honest "not enough data" cards because the app has nowhere to record what the checks need. B adds those inputs, and fixes the minor problems the A review left open. After B, every pillar except tax/retirement/estate (C) can give a real verdict, and the advice is personal (age, risk, dependents) instead of one-size-fits-all.

## Goals

1. One **profile** per user: birth year, risk profile, income type, dependents, region, currency, and "I have no loans" / "I have no insurance" confirmations.
2. **Liquidity flag** on assets so savings are counted as cash, not as investments.
3. **Income streams** (active or passive) and **needs / wants / savings** buckets, so budgeting can be judged against 50/30/20.
4. **Subscriptions and lifestyle inflation** detected from existing transactions, with no new data entry.
5. **Credit**: credit score entries and card utilisation.
6. **Target allocation** from age and risk profile; the investing check reports drift and what to do next.
7. **Insurance adequacy** that depends on dependents.
8. A seventh pillar, **Habits and hygiene**: net-worth tracking freshness, where important documents are kept, and a scam-safety checklist.

## Non-goals

- No tax, retirement or estate logic (C).
- No bank, SMS or email import; no document file uploads (we store where a document is, never the document).
- No push notifications or emails.
- No new currency conversion.

## Anti-goals

- A verdict on data the user never entered (A's anti-goal still holds). "I have no loans" is an explicit answer, not a guess.
- Sensitive fields (credit score, birth year, dependents, document locations) leaving our servers. They are never added to the Gemini snapshot.
- Asking for a long form before the app is useful. Profile questions are optional and asked in context.

## Constraints and facts found in the code

- Prisma + Postgres on Neon, migrations under `server/backend/prisma/migrations` (latest `20260401192357_sync_insurance_and_goals`). A had no schema change; B does.
- `Asset.type` is `Market | Manual`, no liquidity concept. `Transaction` has no stream or bucket. `Liability` has no credit limit. `User` has no profile.
- Settings page (`client/src/app/(app)/settings/page.tsx`, tabbed) is the home for the profile. Add-asset form is `components/wealth/AddAssetModal.tsx`; transaction form is `components/transactions/TxnFormFields.tsx` with Zod schema `lib/transactions/schema.ts` (server schema in `transaction.schema.ts`).
- A's `HealthReport.total` is the literal `6` on the server and a label on the client. B changes it to `7`.
- Next 16.2: read `client/node_modules/next/dist/docs/` before client code.
- Global product: thresholds and score bands stay in `rules/<REGION>.ts`; nothing India-only in code.
- Data residency: three regions. New tables hold personal data, so they follow the same residency as `User`.

## Approaches considered

- **B1. Extend existing tables, add small new ones, compute everything else (chosen).** New: `UserProfile`, `CreditScoreEntry`, `DocumentNote`. New nullable columns: `Asset.isLiquid`, `Transaction.stream`, `Liability.creditLimitInCents`. Subscriptions, lifestyle inflation and buckets are computed from existing rows.
- B2. One generic key-value "answers" table. Rejected: no types, no validation, hard to query.
- B3. Onboarding wizard that asks everything up front. Rejected: users leave; ask in context instead.

## Design

### Schema (one migration)

- `UserProfile` (1:1 with `User`, `userId` unique): `birthYear Int?`, `riskProfile String?` (`conservative|balanced|growth`), `incomeType String?` (`salaried|self_employed|business`), `dependents Int?`, `region String @default("IN")`, `currency String @default("INR")`, `confirmedNoLoans Boolean @default(false)`, `confirmedNoInsurance Boolean @default(false)`, timestamps.
- `CreditScoreEntry`: `id`, `userId`, `score Int`, `bureau String @default("CIBIL")`, `recordedAt DateTime`. Several rows per user (trend).
- `DocumentNote`: `id`, `userId`, `kind String` (`will|insurance|tax|property|bank|investment`), `location String` (free text, max 200), `updatedAt`.
- `Asset.isLiquid Boolean?` (null = unknown, A's rule applies). `Transaction.stream String?` (`active|passive`, null = infer). `Liability.creditLimitInCents Int?`.
- No backfill needed; all new columns are nullable or defaulted.

### API (all behind `JwtAuthGuard`)

- `GET /profile`, `PUT /profile` (Zod: `birthYear` 1900..current year, `dependents` 0..20, enums as above).
- `GET /credit-scores`, `POST /credit-scores` (`score` 300..900 for `CIBIL`; range from the rules file).
- `GET /document-notes`, `POST /document-notes`, `DELETE /document-notes/:id`.
- Existing asset, liability and transaction endpoints accept the new optional fields.

### Engine changes (`modules/health/`)

- `RawData`/`Facts` gain `profile`, `creditScores`, `documentNotes`, `asset.isLiquid`, `transaction.stream`, `liability.creditLimit`.
- Liquid cash = assets with `isLiquid === true`; if every asset is null, fall back to A's rule (Manual). Liquid assets are **excluded** from investing holdings (fixes the A review's double-count).
- Buckets: a data file `rules/category-buckets.ts` maps category names to `need|want|saving`; unknown categories are `unsorted` and reported as "x% not sorted". Essential expenses (needs) feed the emergency-fund months instead of all expenses.
- Passive income: `stream === 'passive'`, else category in `{Dividend, Rent, Interest}` (data list).
- Subscriptions: same merchant, amount within 10% of the median, seen in 3 or more consecutive months. Listed with a yearly cost.
- Lifestyle inflation: 12-month expense growth minus income growth above `lifestyleGapPoints` (rules, default 5) adds a note.
- Pillar changes: `cashflow` adds 50/30/20 metric, passive share, subscriptions and lifestyle notes. `liquidity` uses needs-only expenses and liquid flag. `debt` adds score band and card utilisation (above 30% = watch); "no loans" with `confirmedNoLoans` is `good`. `investing` adds target equity share = clamp(100 − age + riskAdjustment, `equityMin`, `equityMax`) with adjustments −15/0/+15, drift versus actual, and "direct new SIPs to <asset class>" before any "sell". `insurance`: term cover is required only when `dependents > 0`; health minimum cover from `rules.healthCoverMinimum`; `confirmedNoInsurance` turns "none recorded" into a calm verdict.
- New pillar `habits` (advisor CA): net-worth snapshot age (last snapshot older than 45 days = watch), document notes present for `will`, `insurance`, `tax` (missing = watch), and a fixed scam-safety checklist in `note`. `HealthReport.total` becomes 7.
- New rules keys: `scoreBands`, `utilisationWatch 0.30`, `equityMin 20`, `equityMax 80`, `riskAdjustment`, `healthCoverMinimum`, `lifestyleGapPoints`, `snapshotStaleDays 45`. Values are rules of thumb for a CA to review.

### Frontend

- Settings gets a **Profile** tab (age, risk, income type, dependents, "I have no loans", "I have no insurance") and a **Records** tab (document locations).
- Add-asset modal: "Can you use this money within a week?" (yes / no / not sure → null).
- Income rows in the transaction form: Active/Passive radios, default inferred.
- Insights cards show a calm "Add your <thing>" button for missing inputs; the Debt card has "Add credit score".
- Copy and settings strings are plain words; touch targets 44 px; labels on every field.

### Privacy

- Profile, credit scores and document notes are excluded from the copilot's Gemini snapshot. Only pillar headlines already in A are sent.
- All new endpoints only ever return the signed-in user's rows.

### Tests

- Migration applies on a copy of the dev schema; nothing existing breaks.
- Pure-function specs for: bucket mapping, passive inference, subscription detection (3-month run, ±10%, a gap breaks it), lifestyle gap, target equity (age and risk table, clamps), drift, term-cover-with-dependents, utilisation, score bands, snapshot staleness.
- Zod specs for profile and credit score ranges.
- A regression: A's empty-account behaviour and cents/plain units still pass.

## Decisions made by the designer (Team Evatril did not choose these)

- Birth year, not full date of birth. Equity target = `100 − age` with ±15 for risk, clamped 20 to 80.
- Subscriptions need 3 consecutive months within ±10%.
- Habits becomes the seventh pillar, not part of cash flow.
- Default health cover minimum 1,000,000 in the region's currency units, flagged for CA review.
- "Not sure" on liquidity stays null and falls back to A's rule.

## Left to the builder

- Exact category dictionary contents (start from the categories already in the transaction form).
- Wording of every note and checklist line.
- Settings tab layout.

## Record

Record this in the area record and the MKB change log (the MKB could not be opened this session).
