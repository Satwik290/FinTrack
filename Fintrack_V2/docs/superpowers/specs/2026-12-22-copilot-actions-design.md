# Copilot Actions: rule-based commands + UX redesign

Status: DRAFT, awaiting approval from Team Evatril. Date: 2026-12-22. Branch: `feat/nav-redesign` (build on a new branch, PR into `staging`).

## Intent and why

Today the copilot (`server/backend/src/modules/copilot/copilot.service.ts`) only talks. One Gemini call per question, no actions, no memory. Team Evatril wants it to **act**: add transactions, set budgets, create goals. The AI API is on a free tier, so these actions must **not depend on an AI model**, yet the copilot must still *feel* like an AI doing the work.

So: a deterministic command engine (rules, dictionaries, regex) turns a sentence into a structured action, shows a preview card, and on confirm calls the existing services. Gemini stays only as an optional fallback for open questions, and degrades to a canned answer built from the user's own numbers when quota is gone.

## Goals

1. "spent 450 on swiggy yesterday" → previewed, confirmed, saved as a transaction. Same for budgets and goals.
2. Zero model calls for any action. Same input gives the same output.
3. One implementation on the server, shared by web, PWA and future apps.
4. Redesigned copilot panel and full page: calm, fast, obviously "smart", safe (nothing is written without a confirm tap).
5. Works for a global user: currency symbols and number words are not India-only.

## Non-goals

- No free-form understanding. Unrecognised sentences fall through to Q&A, they are not guessed at.
- No editing or deleting existing records by voice/text in v1 (add only).
- No new model, no on-device model, no vector search, no chat history storage on the server.
- No change to auth, schema or existing REST endpoints.

## Anti-goals (failure even if it "works")

- Writing data the user did not confirm.
- Marketing or UI copy that claims a named AI model powers the actions.
- A wrong parse saved silently (e.g. 450 read as 4.5 lakh).
- India-only strings or ₹ hard-coded in the parser or cards.

## Constraints

- Backend is NestJS 11 + Prisma. Existing services to reuse: `TransactionsService.create`, `BudgetsService.create`, `GoalService.create`. DTOs/Zod: transaction `{amount, category, type, merchant, date YYYY-MM-DD, note?}`, budget `{category, limit, period monthly|yearly}`, goal `{title, target, deadline ISO, icon?, color?}`.
- All routes sit behind `JwtAuthGuard`; user id from `@CurrentUser().sub`.
- Client is Next 16.2 / React 19. `client/AGENTS.md` says this Next has breaking changes: **read the relevant guide in `client/node_modules/next/dist/docs/` before writing client code.**
- Free-tier Gemini: expect 429s. Must never block actions.
- Organization rules: global product (no India-only values), SEO/AIO/GEO on public pages (copilot is in-app, so not applicable), PR into `staging` only.

## Approaches considered

| | What | Trade-off |
|---|---|---|
| **A. Server rule-based engine (chosen)** | Parser module in the backend; client sends text, gets back a preview, then confirms | Free, instant, deterministic, shared by every client. Only knows phrasings we cover; grows via dictionary edits |
| B. Same parser in the browser | Faster, no round trip | Duplicated per client (web, PWA, apps). Rejected |
| C. Small on-device model | "Real AI" feel | Big download, slow on cheap phones, no benefit over A. Rejected |
| D. Gemini function calling | Most flexible | Needs the paid/limited API Team Evatril ruled out. Rejected |

Team Evatril picked A.

## Design

### 1. Backend: `modules/copilot/command/`

Two endpoints added to `CopilotController`, beside existing `chat` and `greeting`:

- `POST /copilot/command` body `{ text, locale?, currency? }` → **parse only, writes nothing**. Returns either
  - `{ kind: 'action', action: <Action>, steps: string[], reply: string }`, or
  - `{ kind: 'clarify', missing: 'amount'|'category'|..., reply, partial }`, or
  - `{ kind: 'none' }` meaning the client should fall back to `POST /copilot/chat`.
- `POST /copilot/command/confirm` body `{ action }` (possibly edited by the user) → re-validates with the existing Zod schemas, calls the matching service, returns `{ ok, record, reply }`.

`Action` is a tagged union: `add_transaction | set_budget | create_goal`. Confirm never trusts the preview blindly: it validates again with the same schemas the REST endpoints use.

Parser pipeline (pure functions, no I/O, unit-testable):

1. **Normalise**: lowercase, collapse whitespace, strip filler ("please", "can you", "hey copilot").
2. **Intent** by ordered keyword rules:
   - income verbs (`got`, `received`, `earned`, `salary`, `credited`) → transaction/income
   - spend verbs (`spent`, `paid`, `bought`, `ordered`, `debited`) → transaction/expense
   - `budget` / `limit` → set_budget
   - `goal` / `save for` / `target` → create_goal
   - nothing matches → `none`
3. **Amount**: digits with separators, `k`, `m`, `lakh/lac`, `crore/cr`, `million`, `thousand`; currency symbol or code (`₹ $ € £ INR USD …`) captured as the unit. The stored amount is the plain number; no conversion in v1.
4. **Date**: `today` (default), `yesterday`, `day before yesterday`, `last <weekday>`, `<n> days ago`, ISO or `12 dec` forms. Output `YYYY-MM-DD`. Future dates are rejected for transactions.
5. **Category and merchant**: a dictionary file (`categories.ts`) mapping keywords/merchants to the user's existing category names (`swiggy`, `zomato` → Food, `uber`, `ola` → Transport, etc.). Unknown merchant → merchant kept as typed, category asked via `clarify` with the user's most-used categories as quick replies.
6. **Budget**: `set food budget to 8000`, `budget 5k for travel monthly` → category + limit + period (default monthly).
7. **Goal**: `save 3 lakh for emergency fund by december 2027` → title, target, deadline (month-year → last day of month). Missing deadline → `clarify`.

Each parse also emits a `steps` array (e.g. `["Read amount ₹450", "Matched Swiggy → Food", "Date: yesterday"]`). The client plays these as the "thinking" animation.

Q&A fallback hardening (small, in scope): in `copilot.service.ts`, on Gemini 429/error return a template answer from the snapshot already built (net worth, this month's spend vs budget) instead of the current "check GEMINI_API_KEY" message. Remove the `'dummy_key'` default so a missing key is explicit.

### 2. Frontend: copilot UX redesign

Applies to `components/shell/CopilotPanel.tsx` (dock sheet) and `app/(app)/copilot/page.tsx` (full page). Keep the existing `PanelSheet`, dock store and speech controller; keep the ft- CSS naming.

**Interaction flow**

```
 type or speak
      │
 POST /copilot/command
      │
 ┌────┴───────────────┬──────────────┐
 action               clarify         none
 │                    │               │
 step ticks (≈150ms   ask one          existing /copilot/chat
 each) → preview card question +       (Gemini or canned)
 [Confirm][Edit][✕]   quick chips
 │
 POST /command/confirm → saved toast + "Undo" (60s) + record chip
```

**Layout (phone sheet, desktop the same column)**

```
┌ Copilot                  ⤢ full ┐
│ ✦ Today: Food is at 82% of     │  ← one proactive line (existing greeting)
│   budget. Want to raise it?     │
│                                 │
│            spent 450 on swiggy ▸│  user bubble
│ ✓ Amount ₹450                   │  step ticks, fade in one by one
│ ✓ Swiggy → Food                 │
│ ✓ Yesterday                     │
│ ┌ Add expense ───────────────┐  │  preview card
│ │ ₹450        Food           │  │
│ │ Swiggy · 21 Dec            │  │
│ │ [ Confirm ] [ Edit ]       │  │
│ └────────────────────────────┘  │
│ chips: + Expense  + Budget  + Goal│  starter actions, hide after first use
│ ┌ Ask or tell me…        ⌘K  ↑ ┐│
└─────────────────────────────────┘
```

**Behaviours**

- **Starter chips are actions**, not questions: `Add expense`, `Add income`, `Set budget`, `New goal`, plus the old Q&A prompts. Tapping a chip pre-fills a template with the amount selected, e.g. `Spent ___ on ___`.
- **Preview card** is the only way a write happens. Fields are tappable to edit inline (amount, category from a list, date picker via native `<input type="date">`). Confirm button is the primary action and has focus after the steps finish.
- **Looks like AI**: steps fade in, reply text streams character by character on the client (typed effect over the already-received string; no server streaming needed). Respect `prefers-reduced-motion`: show everything at once.
- **Errors and clarify**: one question at a time, with tap-to-answer chips. "Couldn't find an amount. How much?" Never an empty failure.
- **Undo**: after confirm, a toast with Undo for 60 s that calls the existing `DELETE` endpoints for that record id.
- **After save**: invalidate the same React Query keys the quick-add forms already invalidate, so the dashboard updates live.
- **Accessibility**: message list stays `role="log"` with `aria-live`; preview card is a labelled group; all controls reachable by keyboard; touch targets ≥ 44 px; contrast per existing tokens.
- **Honest labelling**: the header says "Copilot". No model names. No "AI generated" claims on rule-based answers.

### 3. Tests (one runnable check each)

- `command/parser.spec.ts`: table of ~40 sentences → expected action (amounts incl. `2k`, `1.5 lakh`, `$20`; dates incl. `yesterday`, `last friday`; each intent; clarify cases; the `none` case). Fails if any rule regresses.
- `copilot.controller` e2e-style spec: `/command` writes nothing; `/command/confirm` with a tampered negative amount is rejected.
- Client: one component test that the preview card does not call confirm until the button is pressed.

## Addendum 2026-12-22: two advisors, uploads, tax by profile (DRAFT, needs approval)

Asked for by Team Evatril after the first mockup. Still no paid model for any of it.

- **Two advisors, CA and CFA.** A switch at the top of the copilot. CA: bills, budgets, tax. CFA: investments, goals, allocation. The router (same rule engine) picks the advisor from the sentence or the upload type and shows a "Handing this to your CFA" line when it switches. Accent colour changes with the advisor (warm for CA, mint for CFA).
- **Uploads (bill, portfolio screenshot, tax document).** Text is read **on the user's device** with free in-browser text recognition (Tesseract.js, WASM). No API, no cost, and the image never leaves the phone, which is also the privacy answer. Only the extracted text goes to the same parser, which returns a preview card like any other action.
  - Bills: total, GST/tax, merchant, date by pattern rules. Reliable on clear photos.
  - Portfolio screenshots: layouts differ by broker, so v1 supports a short list of known layouts and always shows an editable table before import. Unknown layout → "I could not read this reliably, add it by hand".
  - Tax documents (Form 16, AIS): field-by-field templates, same edit-before-save rule.
  - Poor photos get a "retake" message, never a guess.
- **Tax doubts by profile (salaried, self-employed, business owner).** A "Filing as" selector. Answers come from a **versioned rules table per region** (slabs, deduction limits, advance-tax calendar, depreciation rates), loaded as data and updated yearly, plus a small curated Q&A list per profile. The first region pack is India; the engine takes a region id so other countries are data additions, not code (global-product rule).
- **Safety.** Every tax answer shows "illustrative / confirm with your CA", names the rules year, and never files or pays anything. Writes still need Confirm.
- **Premium UX.** Dark glass surfaces, serif numerals, one accent per advisor, steps and cards as in the mockup.

New risks: OCR accuracy on poor photos; the rules table goes stale if nobody updates it yearly (needs an owner and a date check that warns in-app when the table is out of date); tax advice liability wording needs Team Evatril sign-off.

Not in this addendum: cloud vision models, auto-filing, bank/SMS import.

## Decisions made by the designer (not by Team Evatril)

- Add-only in v1 (no edit/delete by text).
- Date defaults to today; future dates rejected for transactions.
- Budget period defaults to monthly.
- No currency conversion; the symbol is parsed and shown but the number is stored as typed, because the schema has no currency column. A per-user currency field is a follow-up.
- Client-side typing effect instead of server streaming.
- Undo window 60 s, using existing delete endpoints.

## Left to the builder

- Exact dictionary contents and wording of replies/steps.
- CSS details inside the existing `ft-cpp-*` system.
- Whether the full page and the dock sheet share one `<CopilotChat>` component (recommended) or stay separate.
- Locale support beyond English in v1 (dictionary is structured so more languages are added as data).

## Open follow-ups (out of scope now)

- Per-user currency + 3-region data residency check for the Gemini fallback (the full financial snapshot currently goes to a third-party model without a consent step).
- Recurring-transaction commands, receipt/SMS capture, proactive nudges.
- Record this decision in the area record and the MKB change log (could not open the MKB this session).
