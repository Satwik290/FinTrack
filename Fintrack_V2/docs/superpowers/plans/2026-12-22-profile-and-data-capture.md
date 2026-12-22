# Profile and Missing-Data Capture (Project B) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a user profile, a liquidity flag, income streams, credit score, document notes and derived habits, so the Money Health pillars give personal verdicts, plus a seventh "Habits and hygiene" pillar.

**Architecture:** One additive Prisma migration (3 new tables, 3 nullable columns). Small CRUD endpoints for profile, credit scores and document notes. A's `buildFacts` gains pure `derive/*` helpers; the pillar checks read the richer `Facts`. Client gets Settings forms and calm "Add your..." actions.

**Tech Stack:** NestJS 11, Prisma 7 (PostgreSQL/Neon), Zod, Jest; Next 16.2, React 19, React Query, Node test runner.

**Spec:** `docs/superpowers/specs/2026-12-22-profile-and-data-capture-design.md` (builds on `2026-12-22-money-health-engine-design.md`, already merged).

## Global Constraints

- Migration is **additive only**: `CREATE TABLE` and `ADD COLUMN`, all nullable or defaulted. No `DROP`, no type changes.
- **Never apply the migration to a shared database** (`db:push:neon`, `migrate deploy`, `migrate dev` against Neon). Stop and ask Team Evatril first. Unit tests mock Prisma and need no database.
- No AI model call. Sensitive fields (`birthYear`, `dependents`, credit scores, document notes) **must not** appear in the Gemini snapshot.
- Money: cents for `Asset`, `Liability`, `Insurance`; plain units elsewhere; convert only in `buildFacts` (A's rule).
- Thresholds only in `rules/<REGION>.ts` and data files; nothing India-only in code paths.
- Never a verdict on data the user did not enter; "I have no loans/insurance" is an explicit confirmation.
- Client: read `client/node_modules/next/dist/docs/` before client code (`client/AGENTS.md`). Touch targets 44 px, labelled fields, status never by colour alone.
- Every commit message ends with `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`.
- Org rules: claim the job, check open PRs, PR target is `staging` (does not exist yet: ask before pushing anything).

## Review Focus

- Existing users with no profile, no flags, no new rows: every pillar behaves exactly as in A, nothing throws, nothing becomes a verdict (Tasks 5, 8, 9).
- `isLiquid` null on every asset: A's Manual-assets rule still applies (Task 5).
- Age edge cases: `birthYear` in the future, age under 18 or over 100, missing risk profile: target equity clamps or asks for the profile, never `NaN` (Task 7).
- Subscription detection on noisy data: two merchants with the same name, one missed month, amounts that vary by 11% (Task 7).
- Another user's credit score or document note can never be read or deleted (Tasks 2, 3).

## File Structure

Server: `prisma/schema.prisma`, `prisma/migrations/<ts>_profile_and_capture/migration.sql`; new `modules/profile/` (`profile.schema.ts`, `profile.service.ts`, `profile.controller.ts`, `credit-scores.*`, `document-notes.*`, `profile.module.ts`); in `modules/health/`: `derive/buckets.ts`, `derive/subscriptions.ts`, `derive/lifestyle.ts`, `derive/allocation.ts`, `rules/category-buckets.ts`, `pillars/habits.ts` plus edits to `health.types.ts`, `facts.ts`, `facts.loader.ts`, `rules/IN.ts`, the five pillars, `health.service.ts`, `copy.ts`.
Client: `lib/health/types.ts`, `hooks/useProfile.ts`, `components/settings/ProfileForm.tsx`, `RecordsList.tsx`, edits to `settings/page.tsx`, `AddAssetModal.tsx` (and `wealth/daily/forms.tsx` if mounted), `Addliabilitymodal.tsx`, `TxnFormFields.tsx`, `lib/transactions/schema.ts`.

---

### Task 0: Branch and claim

- [ ] **Step 1:** `gh pr list --state open`; confirm nothing overlaps. Claim the job on the project to-do.
- [ ] **Step 2:** `git switch -c feat/profile-capture` from the current `feat/nav-redesign` (no `staging` exists; the earlier decision stands). No push.

### Task 1: Schema and migration

**Files:** Modify `server/backend/prisma/schema.prisma`; create `prisma/migrations/<timestamp>_profile_and_capture/migration.sql`.

**Interfaces — Produces (Prisma models, used by Tasks 2 to 5):**
- `UserProfile { id String @id @default(uuid()); userId String @unique; user User @relation(onDelete: Cascade); birthYear Int?; riskProfile String?; incomeType String?; dependents Int?; region String @default("IN"); currency String @default("INR"); confirmedNoLoans Boolean @default(false); confirmedNoInsurance Boolean @default(false); createdAt DateTime @default(now()); updatedAt DateTime @updatedAt }`
- `CreditScoreEntry { id String @id @default(uuid()); userId String; user User @relation(onDelete: Cascade); score Int; bureau String @default("CIBIL"); recordedAt DateTime @default(now()); @@index([userId, recordedAt]) }`
- `DocumentNote { id String @id @default(uuid()); userId String; user User @relation(onDelete: Cascade); kind String; location String; updatedAt DateTime @updatedAt; @@index([userId]) }`
- `Asset.isLiquid Boolean?`, `Transaction.stream String?`, `Liability.creditLimitInCents Int?`; `User` gains the three back-relations (`profile UserProfile?`, `creditScores CreditScoreEntry[]`, `documentNotes DocumentNote[]`).

- [ ] **Step 1:** Edit the schema as above. Run `cd server/backend && npx prisma validate` → Expected: "is valid".
- [ ] **Step 2:** Generate the SQL **offline** from the two schema files (no database): save the previous schema with `git show HEAD:Fintrack_V2/server/backend/prisma/schema.prisma > $SCRATCH/old.prisma`, then run `npx prisma migrate diff` from `$SCRATCH/old.prisma` to the new schema with `--script` (read `npx prisma migrate diff --help` for this Prisma version's flag names). Write the output to the new migration folder.
- [ ] **Step 3:** Verify it is additive: `grep -nE "DROP|ALTER COLUMN|TYPE " <migration.sql>` → Expected: no matches. Read the SQL once end to end.
- [ ] **Step 4:** `npx prisma generate` → Expected: client generated; `npx tsc --noEmit -p .` → no errors.
- [ ] **Step 5:** Commit `feat(db): profile, credit score and document note tables`. Do **not** apply the migration anywhere.

### Task 2: Profile endpoints

**Files:** Create `modules/profile/profile.schema.ts`, `profile.service.ts`, `profile.controller.ts`, `profile.module.ts`, `profile.service.spec.ts`, `profile.schema.spec.ts`; modify `app.module.ts`.

**Interfaces — Produces:** `profileSchema` (Zod): `birthYear` int 1900..current year (optional, nullable), `riskProfile` enum `conservative|balanced|growth` (nullable), `incomeType` enum `salaried|self_employed|business` (nullable), `dependents` int 0..20 (nullable), `region` string 2 letters upper, `currency` string 3 letters upper, `confirmedNoLoans` boolean, `confirmedNoInsurance` boolean; `ProfileService.get(userId): Promise<UserProfile | null>`, `ProfileService.put(userId, dto): Promise<UserProfile>` (upsert); routes `GET /profile`, `PUT /profile` behind `JwtAuthGuard`.

- [ ] **Step 1: Write failing tests.** Schema: `rejects birthYear in the future`, `rejects dependents 21`, `rejects unknown riskProfile`, `accepts an empty object (every field optional)`. Service (Prisma mocked): `put upserts on userId`, `get returns null when no profile`, `put never writes another user's id` (assert the `where.userId` equals the caller).
- [ ] **Step 2:** `npx jest src/modules/profile` → FAIL (modules missing).
- [ ] **Step 3:** Implement per the Interfaces block; register `ProfileModule` in `AppModule`.
- [ ] **Step 4:** Re-run → PASS; `npx tsc --noEmit -p .` clean. **Step 5:** Commit `feat(profile): GET/PUT /profile`.

### Task 3: Credit scores and document notes

**Files:** Create `credit-scores.service.ts`, `credit-scores.controller.ts`, `document-notes.service.ts`, `document-notes.controller.ts` and `.spec.ts` for each service in `modules/profile/`; register in `profile.module.ts`.

**Interfaces — Produces:** `CreditScoresService.list(userId)` (newest first), `.add(userId, {score:number; bureau?:string})` (score within `getRules(region).scoreRange`, default IN 300..900), routes `GET/POST /credit-scores`. `DocumentNotesService.list(userId)`, `.add(userId, {kind: 'will'|'insurance'|'tax'|'property'|'bank'|'investment'; location: string (1..200)})`, `.remove(userId, id)` (`findFirstOrThrow({where:{id,userId}})` first), routes `GET/POST /document-notes`, `DELETE /document-notes/:id`.

- [ ] **Step 1: Write failing tests.** `rejects score 250 and 950`, `accepts 750`, `list is newest first`, `remove throws for another user's note and deletes nothing`, `add rejects a location over 200 characters`, `add rejects an unknown kind`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement; add `scoreRange` to `Rules`/`rules/IN.ts` (`{ min: 300, max: 900 }`) in this task. **Step 4:** Re-run → PASS. **Step 5:** Commit `feat(profile): credit score and document note endpoints`.

### Task 4: Optional fields on existing endpoints

**Files:** Modify `modules/transactions/transaction.schema.ts` (+ update DTO), `modules/wealth/wealth.controller.ts` (`AddAssetBody`, `AddLiabilityBody`), `modules/wealth/wealth.service.ts` (`addAsset`, `addLiability` data types), `transactions.service.ts` if it filters fields; add `modules/transactions/transaction.schema.spec.ts`.

**Interfaces — Produces:** `createTransactionSchema` accepts `stream: z.enum(['active','passive']).optional()`; `addAsset` accepts `isLiquid?: boolean | null`; `addLiability` accepts `creditLimitInCents?: number`; all pass through to Prisma unchanged.

- [ ] **Step 1: Write failing tests.** `stream active/passive accepted`, `stream "side" rejected`, `omitting stream still validates`; a `WealthService.addAsset` test (Prisma mocked) that `isLiquid: true` reaches `prisma.asset.create`; same for `creditLimitInCents`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** Run the transactions and wealth specs → PASS (the pre-existing boilerplate failures in `transactions.*.spec.ts` stay as they were; list them by name, do not "fix" them here). **Step 5:** Commit `feat: optional stream, liquidity and credit limit fields`.

### Task 5: Engine inputs (types, loader, facts)

**Files:** Modify `health.types.ts`, `facts.ts`, `facts.loader.ts`, `facts.spec.ts`.

**Interfaces — Produces:**
- `RawData` gains `profile: {birthYear:number|null; riskProfile:string|null; incomeType:string|null; dependents:number|null; region:string; confirmedNoLoans:boolean; confirmedNoInsurance:boolean} | null`, `creditScores: {score:number; bureau:string; recordedAt:Date}[]`, `documentNotes: {kind:string}[]`, `snapshotAt: Date | null`; `transactions[].stream: string|null` and `.merchant: string`; `assets[].isLiquid: boolean|null`; `liabilities[].creditLimitInCents: number|null`; `funds[].category: string`.
- `Facts` gains `profile` (same shape or null), `age: number | null` (`now.getFullYear() - birthYear`, null if birthYear missing or in the future), `creditScore: {latest:number; bureau:string} | null`, `cardUtilisation: number | null` (sum balance / sum limit over liabilities that have a limit, null if none), `documentKinds: string[]`, `snapshotAgeDays: number | null`, `needsExpense: number`, `buckets: {need:number; want:number; saving:number; unsorted:number}` (monthly averages), `passiveIncomeAvg: number`, `subscriptions: {merchant:string; monthly:number; months:number}[]`, `lifestyleGap: number | null`; `Facts.liabilities[]` gains `limit: number | null`; `Facts.holdings[]` gains `assetClass: 'equity'|'debt'|'other'`.
- Liquid rule: `liquid` = sum of assets with `isLiquid === true`; if **no** asset has `isLiquid !== null`, fall back to A's rule (type `Manual`). Assets with `isLiquid === true` are **excluded** from `holdings`.
- `loadRaw` fetches profile (`findUnique`), credit scores, document notes, and the latest `netWorthSnapshot` timestamp.
- Derived fields call `derive/*` (Task 7); until then this task wires them as `needsExpense: 0`, empty arrays and `null`, with the real calls added in Task 7.

- [ ] **Step 1: Write failing tests (in `facts.spec.ts`, empty-defaults helper extended):** `isLiquid true counts as cash and is excluded from holdings`, `all-null isLiquid falls back to Manual assets`, `age is null for a future birthYear`, `cardUtilisation is balance over limit and null without limits`, `snapshotAgeDays counts days since the latest snapshot`, `a user with no profile and no new rows gets the same facts as before` (deep-equal on the A fields), and the existing A tests still pass.
- [ ] **Step 2:** `npx jest src/modules/health/facts.spec.ts` → FAIL. **Step 3:** Implement. **Step 4:** Run `npx jest src/modules/health` → PASS (A's pillar specs use `fixture.ts`; extend `baseFacts` with the new fields' neutral defaults). **Step 5:** Commit `feat(health): profile and capture inputs in facts`.

### Task 6: Rules and category data

**Files:** Modify `health.types.ts` (`Rules`), `rules/IN.ts`; create `rules/category-buckets.ts`, `rules/category-buckets.spec.ts`.

**Interfaces — Produces:** `Rules` gains `scoreBands: {good:number; watch:number}` (IN `750`, `700`), `utilisationWatch: 0.3`, `equityMin: 20`, `equityMax: 80`, `riskAdjustment: {conservative:-15; balanced:0; growth:15}`, `healthCoverMinimum: 1000000`, `lifestyleGapPoints: 5`, `snapshotStaleDays: 45`, `subscriptionMinMonths: 3`, `subscriptionTolerance: 0.1`, `driftWatch: 10`, `needsShareWatch: 0.6`, `budgetSplit: {need:0.5; want:0.3; saving:0.2}`. `bucketOf(category: string): 'need'|'want'|'saving'|'unsorted'` (case-insensitive, trims) and `isPassiveCategory(category: string): boolean` (Dividend, Rent, Interest, case-insensitive).

- [ ] **Step 1: Write failing tests:** `Groceries and Rent are need`, `Entertainment and Dining are want`, `Investments and Savings are saving`, `unknown category is unsorted`, `matching ignores case and spaces`, `Dividend is passive and Salary is not`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement; start the dictionary from the category names in the transaction form's category list (read it in `TxnFormFields.tsx` and `lib/transactions/` first). **Step 4:** PASS. **Step 5:** Commit `feat(health): rules and category buckets`.

### Task 7: Derived computations

**Files:** Create `derive/buckets.ts`, `derive/subscriptions.ts`, `derive/lifestyle.ts`, `derive/allocation.ts` with a `.spec.ts` each; modify `facts.ts` to call them.

**Interfaces — Produces:**
- `splitBuckets(txns: RawData['transactions'], monthKeys: string[]): {need:number; want:number; saving:number; unsorted:number}` (monthly average of expenses, by `bucketOf`).
- `passiveIncomeAverage(txns, monthKeys): number` (`stream === 'passive'`, else `isPassiveCategory`).
- `detectSubscriptions(txns, now, rules): {merchant:string; monthly:number; months:number}[]` (expense rows grouped by lower-cased trimmed merchant; amounts within `subscriptionTolerance` of the group median; at least `subscriptionMinMonths` **consecutive** months ending in the last or current month).
- `lifestyleGap(txns, monthKeys): number | null` (expense growth % minus income growth % between the first and last third of the months; null under 6 completed months).
- `targetEquity(age: number | null, risk: string | null, rules: Rules): number | null` (`clamp(100 − age + riskAdjustment[risk], equityMin, equityMax)`; null if age or risk is missing; age clamped to 18..100); `equityShare(holdings): number`; `allocationDrift(actual: number, target: number): number` (points).

- [ ] **Step 1: Write failing tests.** Buckets: `splits a month into need/want/saving/unsorted and averages over months`. Passive: `stream passive wins over category`, `Dividend category counts as passive`. Subscriptions: `Netflix three months running at ±5% is found with a yearly-cost monthly figure`, `a missed month breaks the run`, `an 11% price change is not matched`, `two merchants with the same name differ only by case and are one group`, `two months is not enough`. Lifestyle: `expenses growing 20% while income grows 5% gives a gap of 15`, `null with under 6 months`. Allocation: `age 30 balanced = 70`, `age 30 growth = 80 (clamped)`, `age 60 conservative = 25`, `age 95 conservative clamps to 20`, `age null returns null`, `birthYear in the future (age null) returns null`, `drift is actual minus target`.
- [ ] **Step 2:** Run each → FAIL. **Step 3:** Implement; wire `facts.ts` to fill the fields promised in Task 5. **Step 4:** `npx jest src/modules/health` → PASS. **Step 5:** Commit `feat(health): bucket, subscription, lifestyle and allocation derivations`.

### Task 8: Pillars cashflow and liquidity

**Files:** Modify `pillars/cashflow.ts`, `pillars/liquidity.ts` and their specs.

**Interfaces — Consumes:** Task 5 and 7 `Facts` fields. **Produces:** same function names and ids as A.

- [ ] **Step 1: Write failing tests.** Cashflow: `adds a 50/30/20 metric ("Needs / wants / savings" like "55 / 28 / 17")`, `needs share above 60% caps status at watch even at 25% savings`, `reports passive share of income when above zero`, `lists subscriptions with a yearly total in the note`, `adds the lifestyle note when the gap is at least 5 points`, `unsorted categories above 30% say so and do not change status`, `A's seven cases still pass unchanged`. Liquidity: `uses needs-only expenses when buckets are sorted`, `falls back to all expenses and says so when nothing is sorted`, `isLiquid true money counts and a savings account is no longer investing` (a facts-level case).
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. Keep the first two metrics' labels (`Savings rate`, `Budgets over limit`) because the Insights card shows only the first two. **Step 4:** PASS. **Step 5:** Commit `feat(health): richer cashflow and liquidity checks`.

### Task 9: Pillars debt, investing, insurance

**Files:** Modify `pillars/debt.ts`, `investing.ts`, `insurance.ts` and their specs.

- [ ] **Step 1: Write failing tests.** Debt: `confirmedNoLoans with no loans is good`, `score 780 good, 720 watch, 650 act via scoreBands`, `utilisation 45% is at least watch`, `no score recorded adds a "add your score" next action, not a verdict`, `A's cases still pass`. Investing: `reports target equity and drift when age and risk are known`, `drift 15 above target says direct new SIPs to debt, not sell`, `drift 15 below target says direct new SIPs to equity`, `missing age or risk asks for the profile and returns a note, not NaN`, `still never returns act`. Insurance: `term cover is not required when dependents is 0`, `term cover is required when dependents is 2`, `health cover below healthCoverMinimum is watch`, `confirmedNoInsurance with no policies is a calm watch that names health cover first`, `dependents unknown adds a profile note`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement (holdings `assetClass` comes from Task 5: stock = equity, fund category containing "Equity" = equity, "Debt"/"Liquid" = debt, else other). **Step 4:** PASS. **Step 5:** Commit `feat(health): credit, allocation and dependants-aware checks`.

### Task 10: Habits pillar and seven-pillar report

**Files:** Create `pillars/habits.ts`, `pillars/habits.spec.ts`; modify `health.types.ts` (`PillarId` adds `'habits'`; `HealthReport.total: number`), `health.service.ts`, `health.service.spec.ts`, `copy.ts`, `copy.spec.ts`, client `lib/health/types.ts`.

**Interfaces — Produces:** `checkHabits(f: Facts, r: Rules): Pillar` (`id: 'habits'`, `name: 'Habits and hygiene'`, `advisor: 'CA'`). Status: `nodata` when there are no document notes and `snapshotAgeDays` is null; otherwise `watch` when the snapshot is older than `snapshotStaleDays` or any of `will`, `insurance`, `tax` has no document note; else `good`. `note` always ends with "Scam safety: no bank or tax office will ask for your OTP or PIN." `buildReport` reports `total: 7` and the service returns seven pillars (habits last). `answerFrom` routes `document|where is my|scam|snapshot` to habits.

- [ ] **Step 1: Write failing tests.** Habits: `nodata with nothing recorded`, `watch when a snapshot is 60 days old`, `watch when the will note is missing`, `good with fresh snapshot and all three notes`, `note carries the scam line`. Service: `empty account returns seven nodata pillars and score null`, `covered counts habits when it has data`. Copy: `a question about where documents are kept routes to habits`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. Client types: `PillarId` adds `'habits'`, `total: number`. **Step 4:** Server and client suites for health PASS. **Step 5:** Commit `feat(health): habits pillar and seven-pillar report`.

### Task 11: Copilot privacy guard

**Files:** Modify `copilot/copilot.service.spec.ts` (and `copilot.service.ts` only if the test finds a leak).

- [ ] **Step 1: Write the failing test.** With `GEMINI_API_KEY` set, replace the service's `genAI` with a fake whose `generateContent` records its prompt; Prisma and Health mocked so a profile (`birthYear: 1990`, `dependents: 3`), a credit score `812` and a document note `"locker 4"` exist. Assert the recorded prompt contains none of `1990`, `812`, `locker 4`.
- [ ] **Step 2:** Run. If it passes immediately, the snapshot never read those tables: keep the test as the guard and ledger that it passed on first run. If it fails, remove the leaking field from the snapshot and re-run. **Step 3:** Commit `test(copilot): sensitive profile data never reaches the model prompt`.

### Task 12: Client forms and entry points

**Files:** Create `hooks/useProfile.ts`, `components/settings/ProfileForm.tsx`, `components/settings/RecordsList.tsx`; modify `app/(app)/settings/page.tsx`, `components/wealth/AddAssetModal.tsx` (and `wealth/daily/forms.tsx` if the live Wealth page mounts it: check which is mounted), `components/wealth/Addliabilitymodal.tsx`, `components/transactions/TxnFormFields.tsx`, `lib/transactions/schema.ts`, and the Insights page link targets.

**Interfaces — Produces:** hooks `useProfile(): UseQueryResult<Profile | null>`, `useSaveProfile()` (mutation, invalidates `['profile']` and `['health']`), `useCreditScores()`, `useAddCreditScore()`, `useDocumentNotes()`, `useAddDocumentNote()`, `useRemoveDocumentNote()`; every mutation that changes health inputs (including the existing asset, liability and transaction mutations) also invalidates `['health']` (fixes the A review's stale-empty-state note). `profileView.ts` pure helpers in `lib/health/` with tests: `profileCompleteness(p: Profile | null): { done: number; total: 5; missing: string[] }`, `parseTabParam(value: string | null): TabId`.

- [ ] **Step 1: Write failing tests (`lib/health/profileView.test.ts`):** `completeness counts birthYear, riskProfile, incomeType, dependents, region`, `completeness of null is 0 of 5 with all five missing`, `parseTabParam accepts known ids and falls back to profile`.
- [ ] **Step 2:** `node --test src/lib/health/profileView.test.ts` → FAIL. **Step 3:** Implement helpers and hooks. Settings: the existing `profile` tab gains a "Your money profile" section (fields with labels and hints, one Save button, "I have no loans" and "I have no insurance" switches reusing the page's `Switch`); add a `records` tab (document locations list with add and remove, credit score entry and history); tab id read from `?tab=` via `useSearchParams` (read the Next docs first). Add-asset: select "Can you use this within a week?" (Yes, No, Not sure = null). Add-liability: category select including "Credit card" and a credit limit field shown only for it. Transaction form: Active/Passive radios shown for `income`, default left unselected (server infers). Insights: pillar `next.target` values `/settings?tab=profile` and `/settings?tab=records` already work through `router.push`.
- [ ] **Step 4:** Run `node --test src/lib/health/profileView.test.ts` → PASS; `npm --prefix client run lint`, `npx tsc --noEmit` in `client` clean; `npm --prefix client test` all pass. **Step 5:** Commit `feat(settings): money profile, records and capture fields`.

### Task 13: Verification and hand-off

- [ ] **Step 1:** `cd server/backend && npx jest` → all new and A specs pass; list any failure by name and check it also fails on `git stash`-free base (the five boilerplate specs in transactions and auth are known).
- [ ] **Step 2:** `npx prisma validate`; `grep -nE "DROP|ALTER COLUMN" prisma/migrations/*_profile_and_capture/migration.sql` → no matches.
- [ ] **Step 3:** Client `npm test`, `npx next build`.
- [ ] **Step 4:** Tell Team Evatril the migration is **not applied** anywhere and ask where to apply it (local scratch DB first). With a database available and the migration applied, run the app and check: an existing user sees the same Insights as before; saving a profile changes Investing and Insurance cards; a credit score appears on the Debt card.
- [ ] **Step 5:** Do not push or open a PR; ask where it goes. Record the decision in the area record and the MKB change log.
