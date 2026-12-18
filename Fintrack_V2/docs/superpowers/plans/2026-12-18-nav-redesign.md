# Navigation Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the flat 8-item top nav with five core links plus an Explore menu, add a command palette (search and page jump) at every width, add scroll shrink, and rework the phone tab bar and More sheet.

**Architecture:** Pure data and logic live in `client/src/lib/nav/` (testable with `node --test`). Shell components in `client/src/components/shell/` consume them. One zustand store opens a single `CommandPalette` mounted in the app layout.

**Tech Stack:** Next.js 16.2.1 App Router, React 19 + React Compiler, framer-motion 12, lucide-react, zustand, `node --test`.

**Spec:** `docs/superpowers/specs/2026-12-18-nav-redesign-design.md`

## Global Constraints

- Branch `feat/nav-redesign`, created from `feat/financial-calculators` (it already has the Calculators item in `nav.ts`). Open PRs first; PR target is confirmed with Team Evatril at finish (no `staging` branch exists on origin; never main).
- Read `client/AGENTS.md` and the relevant `client/node_modules/next/dist/docs/` guides before using routing hooks.
- Tests: `cd client && npm test` (`node --test "src/**/*.test.ts"`). Files under `src/lib/nav/` are plain TypeScript with no JSX, no `@/` alias imports, `.ts`-suffixed relative imports, `import type` for types.
- No setState inside effects for derived data; scroll state is set from event handlers. Subscriptions in effects are fine.
- Tokens only (`--bg-surface`, `--ink`, `--track`, `--border`, `--accent-blue`, radius and shadow tokens). Geist, Geist Mono, Instrument Serif. No glows, no emoji icons (lucide-react only), text at least 11 px, 44 px touch targets on phone, visible focus ring, contrast 4.5:1 in light and dark. `prefers-reduced-motion`: no animated transitions.
- Breakpoints: phone under 768, tablet 768-1099, desktop 1100 and up. Existing CSS variables: `--topbar-height: 64px`, `--mobile-topbar-height: 56px`, `--bottom-nav-height: 76px`. Pages use these for sticky offsets (for example `.ft-tx-sticky`), so the outer nav height must stay constant.
- New CSS goes in a clearly commented section of `client/src/app/globals.css`; edit the existing `.ft-topnav`, `.ft-seg*`, `.ft-tabbar`, `.ft-tab`, `.ft-sheet*`, `.ft-search`, `.ft-chip` rules only inside the nav block (around lines 575-660), nowhere else.
- Anything in the Spec's section 7 (calls) is binding: Dawn chip removed (palette name goes into the theme button title), phone tabs Home, Transactions, Add, Budget, Wealth, More; Add goes to `/transactions?add=1`; desktop shrink at 24 px with 52 px minimum; phone tab bar condenses after 80 px of downward scroll.
- Rulings added by the planner: (1) the palette shortcut (Ctrl or ⌘ + K) always opens the palette, even from inside a text field; (2) in the palette, matching pages come first and the "Search payments for '<q>'" row comes after them (it is first when no page matches); (3) the phone Add button duplicates the floating add button on the Transactions page, so on phone widths that page's floating button (`.ft-tx-fab`) is hidden by one CSS rule in the nav block.

## Review Focus

1. Shrink at the threshold must not move page content or flicker: hysteresis (24 down, 8 up) on desktop and an 8 px travel rule on phone. Pinned in Task 2 tests.
2. The ⌘ or Ctrl hint must match between server and first client render. Pinned in Task 3 (platform hint uses `useSyncExternalStore` with a server snapshot).
3. Active state on nested routes (`/tools/loan-emi`, `/transactions?q=…`) and never on look-alikes (`/budget-x` must not activate Budget). Pinned in Task 1 (`isActive` tests).
4. Palette input with spaces, symbols, empty and very long text: query is trimmed, payments search is URL-encoded, empty query shows all pages and no search row. Pinned in Task 1.
5. Phone bar at 320 px width with six slots, and the sheet and palette open together (shrink paused, scroll locked state restored). Checked in Task 5 by CSS review plus the manual checklist in Task 6.

---

### Task 1: Nav data and palette logic (pure)

**Files:** Create `client/src/lib/nav/items.ts`, `client/src/lib/nav/items.test.ts`.

**Interfaces:**
- Produces:
  - `type NavGroup = 'core' | 'explore'`
  - `type IconName = 'LayoutDashboard' | 'ArrowLeftRight' | 'PiggyBank' | 'Sparkles' | 'Target' | 'Landmark' | 'Bot' | 'Calculator' | 'Settings'`
  - `interface NavItem { href: string; label: string; desc: string; group: NavGroup; keywords: string[]; icon: IconName }`
  - `const NAV_ITEMS: NavItem[]` in this order: Dashboard (`/dashboard`), Transactions (`/transactions`), Budget (`/budget`), Wealth (`/wealth`), Goals (`/goals`) with group `core`; Insights (`/insights`), Copilot (`/copilot`), Calculators (`/tools`) with group `explore`. Each has a one-line `desc` (plain words, no currency amounts) and keywords (examples: Calculators → `['emi','sip','loan','mortgage','retirement','tools']`; Transactions → `['spend','payments','expenses','income']`; Budget → `['spend','limits','categories']`; Wealth → `['net worth','assets','stocks','funds','debt']`).
  - `const SETTINGS_ITEM: NavItem` (`/settings`, label Settings, group `explore`, icon `Settings`, keywords `['account','theme','profile']`), used only by the palette and the More sheet.
  - `const PHONE_TAB_HREFS = ['/dashboard','/transactions','/budget','/wealth'] as const`
  - `function isActive(pathname: string, href: string): boolean`: true when `pathname === href` or `pathname` starts with `href + '/'`.
  - `interface PaletteEntry { id: string; label: string; hint: string; href: string; kind: 'page' | 'search' }`
  - `function paymentsSearchHref(q: string): string`: `'/transactions?q=' + encodeURIComponent(q.trim())`.
  - `function paletteEntries(query: string): PaletteEntry[]`: trims the query. Empty → all pages (core, explore, then Settings), no search row. Non-empty → pages where every whitespace-separated token is a substring (case-insensitive) of the label or any keyword, in the same order, then one `search` entry with label `Search payments for "<trimmed query>"` and `href` from `paymentsSearchHref`. Query is cut to 80 characters before use.

- [ ] **Step 1: Write the failing tests** (`items.test.ts`): `NAV_ITEMS` has 8 items, five `core` then three `explore`, hrefs unique; `isActive('/tools/loan-emi','/tools')` true, `isActive('/budget-x','/budget')` false, `isActive('/budget','/budget')` true; `paletteEntries('')` returns 9 page entries and none of kind `search`; `paletteEntries('emi')` returns Calculators as the first entry and the search entry last; `paletteEntries('coffee')` returns only the search entry with href `/transactions?q=coffee`; `paletteEntries('  rent & bills ')` search href is `/transactions?q=rent%20%26%20bills`; `paletteEntries('net worth')` matches Wealth (multi-word keyword); a 200-character query produces a search href with at most 80 encoded source characters; `paletteEntries('BUD')` matches Budget case-insensitively.
- [ ] **Step 2:** Run `npm test` → FAIL (module missing).
- [ ] **Step 3:** Implement `items.ts` per the signatures.
- [ ] **Step 4:** Run `npm test` → PASS.
- [ ] **Step 5:** Commit `feat(nav): nav item data and palette matching`.

### Task 2: Scroll shrink logic and hooks

**Files:** Create `client/src/lib/nav/shrink.ts`, `client/src/lib/nav/shrink.test.ts`, `client/src/components/shell/useScrollShrink.ts`.

**Interfaces:**
- Produces (`shrink.ts`, pure):
  - `function desktopShrunk(prev: boolean, y: number): boolean`: `true` when `y > 24`, `false` when `y < 8`, otherwise `prev`.
  - `interface PhoneBarState { condensed: boolean; anchor: number }`
  - `const PHONE_BAR_START: PhoneBarState = { condensed: false, anchor: 0 }`
  - `function phoneBarNext(prev: PhoneBarState, y: number): PhoneBarState`: if `y <= 80` → `{ condensed: false, anchor: y }`. Otherwise: moving down means `y > prev.anchor`; the anchor follows `y` upward only while condensing, and downward only while expanding. Concretely: if `y - prev.anchor > 8` → `{ condensed: true, anchor: y }`; else if `prev.anchor - y > 8` → `{ condensed: false, anchor: y }`; else if `prev.condensed` and `y > prev.anchor` → `{ condensed: true, anchor: y }`; else if `!prev.condensed` and `y < prev.anchor` → `{ condensed: false, anchor: y }`; else `prev`.
- Produces (`useScrollShrink.ts`, `'use client'`): `useDesktopShrink(): boolean` and `usePhoneCondense(paused: boolean): boolean`. Each subscribes to `window` scroll with a passive listener throttled by `requestAnimationFrame`, applies the pure function, and sets state from the handler (never from the effect body, except an initial read of `window.scrollY` inside the handler path via a first call after mount). When `paused` is true the phone hook returns `false` and ignores events.

- [ ] **Step 1: Write the failing tests** (`shrink.test.ts`): `desktopShrunk(false, 20)` false; `(false, 25)` true; `(true, 10)` true (hysteresis); `(true, 7)` false; `(true, 0)` false. Phone: from `PHONE_BAR_START`, `y=60` stays expanded; `y=100` stays expanded until a move of more than 8 px (`y=100` from anchor 0 → anchor jumps? State: first call `y=100` with anchor 0 gives `condensed: true` since 100 - 0 > 8; assert that); then `y=104` (small down move) stays condensed with anchor 104; `y=98` (6 px up) stays condensed; `y=90` (14 px up from anchor 104) → expanded with anchor 90; `y=70` → expanded, anchor 70; returning to `y=0` always expanded.
- [ ] **Step 2:** Run `npm test` → FAIL.
- [ ] **Step 3:** Implement `shrink.ts` and the hooks file.
- [ ] **Step 4:** Run `npm test` → PASS; `npx tsc --noEmit` clean.
- [ ] **Step 5:** Commit `feat(nav): scroll shrink logic and hooks`.

### Task 3: Command palette

**Files:** Create `client/src/store/usePaletteStore.ts`, `client/src/components/shell/CommandPalette.tsx`, `client/src/components/shell/usePlatformHint.ts`; modify `client/src/app/(app)/layout.tsx` (mount once, both phone and desktop branches); append palette CSS to the nav block of `globals.css`.

**Interfaces:**
- Consumes: `paletteEntries`, `isActive` (Task 1).
- Produces:
  - `usePaletteStore` (zustand): `{ open: boolean; openPalette(): void; closePalette(): void; toggle(): void }`.
  - `usePlatformHint(): 'Ctrl K' | '⌘K'`, built on `useSyncExternalStore` with server snapshot `'Ctrl K'` and client snapshot `'⌘K'` when `navigator.platform` or `userAgent` indicates Apple.
  - `<CommandPalette />` (client): subscribes to the store; installs the Ctrl/⌘ + K listener (always toggles, calls `preventDefault`); renders nothing when closed; when open mounts a dialog (`role="dialog"`, `aria-modal`, labelled) with a combobox input (`role="combobox"`, `aria-expanded`, `aria-controls`, `aria-activedescendant`), a listbox of entries (`role="option"`, one `aria-selected`), a scrim that closes on click, Escape closes, Up/Down move (wrap), Enter activates, hover sets the active row. Focus goes to the input on open and returns to the previously focused element on close. Each row shows icon (for pages), label and hint (the item's `desc`, or "Press Enter to search" for the search row). Activating a page entry calls `router.push(href)`; activating the search entry calls `window.history.pushState(null,'',href)` when the current path starts with `/transactions`, otherwise `router.push(href)` (same behavior as the old top-bar search; keep its explanatory comment). Closes after activating. While open, body scroll is not locked (the dialog is small); no focus trap code is needed because focus stays in the input.

- [ ] **Step 1:** Implement the store, platform hint and `CommandPalette`; style `.ft-pal-*` in the nav block (centered card, max width 560 px, phone: top-aligned with 12 px margins; selected row uses `--track` background; hint text `--text-muted`; works in light and dark).
- [ ] **Step 2:** Mount `<CommandPalette />` in `(app)/layout.tsx`.
- [ ] **Step 3:** Run `npx tsc --noEmit`, `npx eslint` on the touched files, and `npm test` → all pass.
- [ ] **Step 4:** Commit `feat(nav): command palette with Ctrl/⌘ K`.

### Task 4: Desktop top bar and Explore menu

**Files:** Create `client/src/components/shell/ExploreMenu.tsx`; modify `client/src/components/shell/nav.ts` (icon map and derived lists), `TopNav.tsx`, and the nav block of `globals.css`.

**Interfaces:**
- Consumes: `NAV_ITEMS`, `SETTINGS_ITEM`, `PHONE_TAB_HREFS`, `isActive`, `IconName` (Task 1); `useDesktopShrink` (Task 2); `usePaletteStore`, `usePlatformHint` (Task 3).
- Produces (`nav.ts`): `ICONS: Record<IconName, LucideIcon>`; `CORE_ITEMS`, `EXPLORE_ITEMS`, `PHONE_TABS` (the four `PHONE_TAB_HREFS` items, with Dashboard labelled `Home`), `MORE_TILES` (Goals, Insights, Copilot, Calculators), each item carrying its `icon` component. Remove the old `NAV`, `MORE_ITEMS` exports only after `PhoneTabBar` and `MoreSheet` stop using them (Task 5 does that); keep temporary aliases until then so the build passes at this commit.
- `<ExploreMenu pathname={string} />`: trigger button `aria-haspopup="menu"` and `aria-expanded`; when the current path matches an explore item the trigger shows that item's label with the active pill (same `layoutId` pill as the core links); menu is a small card listing the three explore items (icon, label, desc) as links with `role="menuitem"`; Arrow Up/Down move focus, Home/End jump, Escape closes and returns focus to the trigger, click outside closes, selecting closes; opens with a short fade and 4 px rise (instant under reduced motion).

TopNav layout: outer `header.ft-topnav` keeps height `var(--topbar-height)` and stays sticky; an inner `.ft-topnav-bar` holds logo, `nav.ft-seg` (five core links then `<ExploreMenu />`), and the right cluster (search pill, theme toggle, bell, avatar). The search pill is a button showing a magnifier icon, the text "Search" and the `usePlatformHint()` keycap; it calls `openPalette()`. Below 1100 px the pill shows the icon only (40 px). The "Dawn palette" chip is removed; `AccountControls` gets the palette name through the theme button `title` and `aria-label` text ("Switch to dark mode (Dawn palette)"; use the same `dayPart` logic currently in TopNav). When shrunk (`data-shrunk="true"` on the header from `useDesktopShrink`): inner bar height 52 px, logo scaled to about 0.92, background more opaque, hairline border and a soft shadow visible. Transition about 200 ms ease, none under reduced motion. The old `.ft-search` input and `.ft-chip` rules are deleted.

- [ ] **Step 1:** Update `nav.ts` and implement `ExploreMenu.tsx`.
- [ ] **Step 2:** Rewrite `TopNav.tsx` and the nav CSS as described.
- [ ] **Step 3:** Run `npx tsc --noEmit`, eslint on touched files, `npm test`, `npm run build` → all pass.
- [ ] **Step 4:** Commit `feat(nav): core links, Explore menu and shrinking top bar`.

### Task 5: Phone header, tab bar and More sheet

**Files:** Modify `client/src/components/shell/PhoneTabBar.tsx`, `MoreSheet.tsx`, `client/src/app/(app)/layout.tsx` (phone header), `AccountControls.tsx` only if needed for the search icon placement, and the nav block of `globals.css`.

**Interfaces:**
- Consumes: `PHONE_TABS`, `MORE_TILES`, `SETTINGS_ITEM`, `isActive`, `usePhoneCondense` (Task 2), `usePaletteStore` (Task 3).
- Phone header (in `(app)/layout.tsx` phone branch): logo left; right side search icon button (44 px, `aria-label="Search"`, opens the palette) followed by the existing `AccountControls showBell={false}`. Sticky; after the page scrolls more than 8 px it gets blur and a hairline (reuse `desktopShrunk` state or a tiny local check; no height change).
- `PhoneTabBar`: six slots in this order: Home, Transactions, Add, Budget, Wealth, More. Home, Transactions, Budget, Wealth are links (active state from `isActive`); the active tab shows a sliding indicator (`layoutId`, spring bounce 0.18 duration 0.45); Add is a raised round button (inverse of the bar: light fill, dark icon, 44-48 px) that goes to `/transactions?add=1` using `window.history.pushState` when already on `/transactions` and `router.push` otherwise (same pattern as the palette search); More opens the sheet and is active when the path matches any More tile or `/settings`. Condensed state (`usePhoneCondense(sheetOpen)`): `data-condensed="true"` hides labels, bar height 62 → 54 px, Add stays; transition about 200 ms, none under reduced motion. Bar must fit 320 px width with all six slots at least 44 px wide.
- `MoreSheet`: drag handle as before; a two-column grid of tiles (icon, label, one-line `desc`) for `MORE_TILES`, each at least 72 px tall and a link that closes the sheet; below, rows for Settings (link) and Logout (danger button), as before.
- One CSS rule in the nav block hides `.ft-tx-fab` at widths under 768 px (the tab bar now has Add).

- [ ] **Step 1:** Implement the phone header, tab bar, sheet and CSS.
- [ ] **Step 2:** Remove the temporary `NAV` and `MORE_ITEMS` aliases from `nav.ts`; grep `client/src` to confirm nothing else imports them (fix any other importer in this task).
- [ ] **Step 3:** Run `npx tsc --noEmit`, eslint on touched files, `npm test`, `npm run build` → all pass.
- [ ] **Step 4:** Commit `feat(nav): phone header, six-slot tab bar and tile More sheet`.

### Task 6: Verification and hand-off

- [ ] **Step 1:** `npm test`, `npm run lint` (new and touched files clean; note pre-existing errors elsewhere), `npx tsc --noEmit`, `npm run build` all pass.
- [ ] **Step 2:** Run a production server on a free port; with curl confirm `/dashboard`, `/tools` and `/calculators/sip` return 200 (app routes are client-gated, so only the shell can be checked). Stop the server by PID.
- [ ] **Step 3:** Grep: no remaining references to `ft-chip`, `ft-search`, `Dawn palette` chip text, `NAV` or `MORE_ITEMS` imports in `client/src`.
- [ ] **Step 4:** Write in the report which behaviors were verified only by reading code (shrink feel, menu focus handling, palette keyboard, hydration of the key hint, 320 px phone bar, dark mode) and give Team Evatril a short manual checklist: resize 700-1200 px (no overflow); scroll a long page on desktop (bar shrinks once, no jump); open Explore with keyboard; Ctrl or ⌘ + K from inside an input; phone: scroll down and up on Transactions, tap Add, open More, switch theme.
- [ ] **Step 5:** Open a PR only after Team Evatril confirms the base branch.

---

## Self-review

- **Spec coverage:** goals 1 → Tasks 1, 4; 2 → Tasks 1, 3, 4, 5; 3 → Tasks 2, 4, 5; 4 → Tasks 1, 5; 5 → Tasks 3, 4, 5 and CSS rules in Global Constraints. Spec calls 1-6 appear in Global Constraints.
- **Ambiguity resolved:** the spec's wording on shortcut handling and on the "Search payments" row order is settled in the planner rulings above.
- **Type consistency:** `NavItem`, `IconName`, `PaletteEntry`, `PhoneBarState` are defined in Tasks 1-2 and used unchanged in Tasks 3-5. `nav.ts` keeps temporary aliases between Tasks 4 and 5 so every commit builds.
- **Proportion:** the plan states interfaces, signatures, behaviors and the values the spec pins; component bodies and CSS are left to the implementer.
