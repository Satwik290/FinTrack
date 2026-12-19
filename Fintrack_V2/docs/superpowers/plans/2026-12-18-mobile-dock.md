# Mobile Dock Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the phone bottom bar with a five-slot dock (Home, Copilot, centre +, Profile, More) whose + fans out quick-add actions that open the real forms in one shared sheet over the current page, plus a Copilot slide-up panel, a Profile sheet, and sheets that never move with page scroll.

**Architecture:** One shared `Sheet` shell owns scroll lock, keyboard lift and drag-dismiss. Form bodies (payment, budget) are extracted so the page sheets and a shell-level `QuickAddHost` share one copy. A tiny zustand store says what is open. Pure maths (fan geometry, lock counting) lives in `lib/nav/` under `node --test`.

**Tech Stack:** Next.js 16.2.1, React 19 (compiler rules), framer-motion 12, zustand, react-hook-form + zod, lucide-react, `node --test`.

**Spec:** `docs/superpowers/specs/2026-12-18-mobile-dock-design.md`

## Global Constraints
- Phone only (`max-width: 767px` branch of `(app)/layout.tsx`); desktop TopNav untouched.
- `lib/` files: plain TS, `.ts`-suffixed relative imports, `import type`, no JSX, no `@/` aliases. Tests: `cd client && npm test` (`node --test "src/**/*.test.ts"`).
- CSS only in `client/src/app/globals.css`, `ft-*` classes; reuse tokens (`--bg-surface`, `--ink`, `--border`, `--track`, `--accent-blue`).
- Dock must fit 320px with five slots; touch targets ≥ 44px; visible focus; `MotionConfig reducedMotion="user"` already wraps the app, so use framer-motion for motion, and wrap any CSS animation in `prefers-reduced-motion`.
- Client `AGENTS.md`: this Next.js differs from training data; read `client/node_modules/next/dist/docs/` before routing/metadata code (this plan adds none).
- No India-only values. Commit messages end with `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`. Never push or open a PR.

## Review Focus
1. Two sheets open at once (More then +, Copilot then Profile): one wins, scroll lock never leaks (page stays unscrollable after close, or scrolls while open).
2. Add from a page whose list should refresh (Transactions, Budget, Wealth): the list updates after save without reload (existing mutation hooks invalidate).
3. Keyboard open on a 320x568 phone: the focused field and the Save button stay visible.
4. Fan at 320px: no button clipped off-screen; Escape / outside tap / second + tap closes; focus returns to +.
5. Reduced motion: no spring, no stagger, still fully usable.
6. Copilot panel: server error or slow reply shows a message, input stays usable; no speech output (`muted`).

---

### Task 1: Fan geometry, lock counter, nav data

**Files:**
- Create: `client/src/lib/nav/fan.ts`, `client/src/lib/nav/fan.test.ts`, `client/src/lib/nav/scrollLock.ts`, `client/src/lib/nav/scrollLock.test.ts`
- Modify: `client/src/lib/nav/items.ts` (replace `PHONE_TAB_HREFS` with `MORE_HREFS`), `client/src/lib/nav/items.test.ts`, `client/src/components/shell/nav.ts`

**Interfaces:**
- Produces: `fanPositions(count: number, radius: number, halfWidth: number): { x: number; y: number }[]` (y is negative = above the +; x in px from the + centre; every `|x| ≤ halfWidth`; symmetric about x=0; items spread evenly over a 140° arc centred straight up; when `radius` would push an item past `halfWidth` its x is clamped).
- Produces: `createScrollLock(apply: (locked: boolean) => void): { lock(): () => void }` — ref-counted; `apply(true)` on first lock, `apply(false)` when the last release runs; each release function is idempotent.
- Produces: `MORE_HREFS = ['/transactions','/budget','/wealth','/goals','/insights','/tools'] as const`; `nav.ts` exports `MORE_TILES` built from it (order as listed) and drops `PHONE_TABS`; keep `CORE_ITEMS`, `EXPLORE_ITEMS`, `SETTINGS`, `ICONS`.

- [ ] **Step 1: Write failing tests.**
  - `fan.test.ts`: `fanPositions(3, 110, 140)` has length 3, middle item `x === 0` and `y < 0`, outer two mirror each other (`x` opposite), all `y <= 0`. `fanPositions(6, 100, 130)` has every `Math.abs(x) <= 130`. `fanPositions(1, 100, 130)` is `[{x:0,y:-100}]`. `fanPositions(0, 100, 130)` is `[]`.
  - `scrollLock.test.ts`: two `lock()` calls call `apply(true)` once; releasing one keeps it locked; releasing the second calls `apply(false)` once; calling the same release twice does not unlock early (still counts once).
  - `items.test.ts`: replace the PHONE_TAB_HREFS test with: `MORE_HREFS` has 6 unique hrefs, each exists in `NAV_ITEMS`.
- [ ] **Step 2: Run `cd client && npm test`.** Expected: FAIL (modules / export missing).
- [ ] **Step 3: Implement** `fan.ts` (angle for i of n: `-70° + 140° * i/(n-1)` from vertical, `x = radius*sin`, `y = -radius*cos`, clamp x; n=1 → straight up), `scrollLock.ts`, `items.ts` change, `nav.ts` change (remove `PHONE_TABS`; `PhoneTabBar.tsx` and `MoreSheet.tsx` will be rewritten in later tasks, so make them compile by leaving `PHONE_TABS` out only after Task 5; until then export `PHONE_TABS = [] as ShellItem[]` temporarily — remove in Task 5).
- [ ] **Step 4: Run `npm test`, `npx tsc --noEmit`.** Expected: all pass.
- [ ] **Step 5: Commit** `feat(dock): fan geometry, scroll lock counter and nav data`.

### Task 2: Shared Sheet shell (scroll lock, keyboard lift, drag-dismiss)

**Files:**
- Modify: `client/src/components/ui/Sheet.tsx`, `client/src/components/shell/MoreSheet.tsx` (use lock only), `client/src/app/globals.css`
- Create: `client/src/components/ui/useScrollLock.ts`

**Interfaces:**
- Consumes: `createScrollLock` from Task 1 (import with `@/lib/nav/scrollLock` — components may use aliases).
- Produces: `useScrollLock(active: boolean): void` (module-level lock whose `apply` sets `document.documentElement.style.overflow = 'hidden'` and `overscrollBehavior = 'contain'`, restoring previous values on unlock). `Sheet` props unchanged (`title`, `onClose`, `children`) so Goals and Calculators keep working; it now locks scroll while mounted, sets CSS var `--kb` (px the keyboard covers, from `window.visualViewport`) on its panel, and on phones can be dragged down (framer-motion `drag="y"`, close at offset > 80).

- [ ] **Step 1:** Implement `useScrollLock`; use it in `Sheet` (always active while mounted) and in `MoreSheet` (`useScrollLock(open)`).
- [ ] **Step 2:** In `Sheet`, subscribe to `visualViewport` `resize`/`scroll` and write `--kb` = `window.innerHeight - vv.height - vv.offsetTop` (min 0) onto the panel via ref (no state). CSS: `.ft-tx-sheet { padding-bottom: calc(24px + env(safe-area-inset-bottom) + var(--kb, 0px)); max-height: calc(100dvh - 24px); overscroll-behavior: contain; }` in the phone query; panel scrolls internally.
- [ ] **Step 3:** Make the panel a `motion.div` with slide-in `initial {y:'100%'}` → `{y:0}` spring, `drag="y"`, `dragConstraints {top:0,bottom:0}`, `dragElastic {top:0,bottom:.6}`, `onDragEnd` closes at > 80. Drag only on the grip/header (`dragListener={false}` + `useDragControls`, start on grip/header `onPointerDown`) so form scrolling is never hijacked.
- [ ] **Step 4:** Remove the temporary `body:has(dialog[open])` rule only if the Wealth `<dialog>` also calls `useScrollLock(open)` (add it in `wealth/daily/AddSheet.tsx`); otherwise keep it.
- [ ] **Step 5:** Verify `npm test`, `npx tsc --noEmit`, `npx eslint` on touched files. Expected: clean. Commit `feat(dock): shared sheet scroll lock, keyboard lift, drag dismiss`.

### Task 3: Extract payment and budget form bodies

**Files:**
- Create: `client/src/components/quickadd/PaymentForm.tsx`, `client/src/components/quickadd/BudgetForm.tsx`
- Modify: `client/src/components/transactions/AddSheet.tsx`, `client/src/app/(app)/budget/page.tsx`

**Interfaces:**
- Produces: `PaymentForm({ onDone }: { onDone: () => void })` and `BudgetForm({ onDone }: { onDone: () => void })` — the existing form JSX, hooks (`useCreateTransaction`, `useCreateBudget`), validation, autofocus and submit buttons, minus the scrim/sheet/title chrome. They must keep the current ids (`bg-cat`, `bg-limit`, `save-budget-btn`, `add-*` prefix).
- Consumes: `Sheet` from Task 2.

- [ ] **Step 1:** Move the form JSX from `AddSheet.tsx`'s `AddDialog` into `PaymentForm.tsx` and from budget's `AddDialog` into `BudgetForm.tsx` unchanged in behaviour.
- [ ] **Step 2:** Rebuild both page sheets as `<Sheet title="Add a payment|Add a budget" onClose><PaymentForm|BudgetForm onDone={onClose} /></Sheet>`, still mounted only while open (`open ? … : null`). Drop their own scrim/Escape/grip code (Sheet has it).
- [ ] **Step 3:** `npm test`, `npx tsc --noEmit`, eslint on touched files. Expected: clean. Commit `refactor(dock): share payment and budget forms`.

### Task 4: Quick-add store and host

**Files:**
- Create: `client/src/store/useQuickAddStore.ts`, `client/src/components/shell/QuickAddHost.tsx`
- Modify: `client/src/app/(app)/layout.tsx` (phone branch only)

**Interfaces:**
- Produces: `type QuickKind = 'payment' | 'budget' | 'stock' | 'fund' | 'sip' | 'asset' | 'loan' | 'policy'`; `useQuickAddStore` with `{ kind: QuickKind | null; fanOpen: boolean; open(kind: QuickKind): void; close(): void; setFan(v: boolean): void }` — `open` also closes the fan; `close` clears `kind`.
- Produces: `QuickAddHost()` renders nothing when `kind` is null; otherwise a `Sheet` titled "Add a payment" / "Add a budget" / "Add stock" etc. containing `PaymentForm`, `BudgetForm`, or the matching form from `components/wealth/daily/forms.tsx` (`StockForm`, `FundForm sip={false|true}`, `AssetForm`, `LoanForm`, `PolicyForm`), all with `onDone={close}`.

- [ ] **Step 1:** Write the store (no test file needed beyond a type-checked `node --test` smoke is not possible with zustand `'use client'` import; keep the store logic trivial).
- [ ] **Step 2:** Implement `QuickAddHost`; mount `<QuickAddHost />` beside `<CommandPalette />` in the phone branch.
- [ ] **Step 3:** `npx tsc --noEmit`, eslint. Commit `feat(dock): quick-add store and shared host`.

### Task 5: The dock and the fan

**Files:**
- Create: `client/src/components/shell/QuickAddFan.tsx`
- Modify: `client/src/components/shell/PhoneTabBar.tsx` (full rewrite), `client/src/components/shell/nav.ts` (remove temporary `PHONE_TABS`), `client/src/app/globals.css` (replace the `.ft-tabbar` / `.ft-tab*` block)

**Interfaces:**
- Consumes: `fanPositions`, `useQuickAddStore`, `usePaletteStore` (not needed), `useScrollLock`.
- Produces: `PhoneTabBar()` — `<nav class="ft-dock" aria-label="Main">` with five slots: Home (`Link /dashboard`, active when `isActive`), Copilot (button, opens `CopilotPanel` via local state lifted to a small `useDockStore`: `{ panel: null | 'copilot' | 'profile' | 'more'; setPanel }` created in this task in `store/useDockStore.ts`), centre + (button `aria-expanded={fanOpen}`, `aria-label="Quick add"`, rotates 45° to × when open, long-press ≥ 450ms calls `open('payment')`), Profile (button, avatar initials), More (button, active when pathname matches `MORE_HREFS` or `/settings`). A spring pill (`layoutId="ft-dock-pill"`) sits behind the active slot. Only one panel may be open: `setPanel` closes the fan and the others.
- Produces: `QuickAddFan()` rendered inside the dock when `fanOpen`: scrim with blur (click closes), first ring of three round buttons (Payment, Budget, Wealth) placed with `fanPositions(3, 96, half)`; choosing Wealth swaps to a ring of six (`fanPositions(6, 112, half)`, `half = min(window.innerWidth/2 - 30, 150)`); each button has a visible label under it, spring-staggered entry (delay `i*0.04`), Escape closes and returns focus to +. Light feedback: `navigator.vibrate?.(8)` on open and select.

- [ ] **Step 1:** Write the store, fan and dock; slot widths flex 1, + is 56px and lifted 14px, dock `bottom: calc(env(safe-area-inset-bottom) + 14px)`, `left/right: 14px`, blur surface, hairline highlight, shadow, label font 10.5px so five slots fit 320px.
- [ ] **Step 2:** Drop the condense-on-scroll behaviour from the dock (remove `usePhoneCondense` use; leave the hook file for the header's shrink only if still used, otherwise delete it and its export).
- [ ] **Step 3:** Keep `.ft-app .ft-tx-fab { display:none }` rule; remove the `ft:add-payment` dispatch and the `?add=1` push from the dock (the URL deep link still works on the page).
- [ ] **Step 4:** `npm test`, `npx tsc --noEmit`, eslint, `npm run build`. Commit `feat(dock): five-slot dock with quick-add fan`.

### Task 6: Copilot panel, Profile sheet, More sheet, header

**Files:**
- Create: `client/src/components/shell/CopilotPanel.tsx`, `client/src/components/shell/ProfileSheet.tsx`
- Modify: `client/src/components/shell/MoreSheet.tsx`, `client/src/components/shell/PhoneHeader.tsx`, `client/src/app/(app)/layout.tsx`, `client/src/app/globals.css`

**Interfaces:**
- Consumes: `useDockStore` (Task 5), `useSpeechController` from `@/app/(app)/copilot/useSpeechController` (options `{ onReply, muted: true }`, returns `status`, `submitTextQuery`), `api.get('/copilot/greeting')`, `useAppStore`, `useAuth`.
- Produces: `CopilotPanel()` — slide-up panel (uses `Sheet`-style lock and drag) with greeting (fallback text on error), three quick prompts ("How is my portfolio doing?", "Am I on track with my budget?", "What's my savings rate?"), message list, a text input + send button disabled while `status === 'thinking'`, and a link "Open full Copilot" to `/copilot` that closes the panel. If no reply arrives within 20s show "Copilot is taking too long. Try again." and re-enable input.
- Produces: `ProfileSheet()` — account email, theme toggle (`useAppStore`), Settings link, Logout button.
- Modifies: `MoreSheet` shows `MORE_TILES` (six) + Settings row + Logout is removed (Logout lives in Profile); both sheets and More are driven by `useDockStore.panel`. `PhoneHeader` drops `AccountControls` and shows logo + search button only. `layout.tsx` mounts the three panels in the phone branch.

- [ ] **Step 1:** Implement the panels reusing `Sheet`'s lock/drag helpers (extract a `SheetShell` from Task 2 if `Sheet`'s title chrome does not fit; keep one implementation).
- [ ] **Step 2:** Update `MoreSheet`, `PhoneHeader`, layout.
- [ ] **Step 3:** `npm test`, `npx tsc --noEmit`, eslint on touched files, `npm run build`. Commit `feat(dock): copilot panel, profile sheet, more tiles`.

### Task 7: Verify and hand over

- [ ] **Step 1:** `npm test`, `npm run lint` (compare error count to the 17 pre-existing), `npx tsc --noEmit`, `npm run build`.
- [ ] **Step 2:** `npx next start -p 3118` in background (record the PID by port), `curl` 200 on `/dashboard`, `/transactions`, `/budget`, `/wealth`; stop that process by PID.
- [ ] **Step 3:** grep for leftovers: `PHONE_TABS`, `usePhoneCondense`, `ft:add-payment`, `.ft-tab-add`, `ft-tabbar`.
- [ ] **Step 4:** Write the browser checklist (Review Focus items plus: long-press +, each of the 8 add actions on 3 different pages, keyboard on 320x568, drag-dismiss, reduced motion). No PR; ask Team Evatril about the base branch.
