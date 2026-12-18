# Navigation redesign: "Core 5 + Explore", with scroll shrink

Size: small-to-medium change, client-only. Direction chosen by Team Evatril: option A (core items plus an Explore menu), with the scroll shrink from the floating-island idea.

## 1. Intent

The top nav today is a flat pill bar of 8 equal items. With Calculators added it overflows between 768 and 1100 px, and the last items scroll away behind a hidden scrollbar. Search exists only at 1100 px and wider, so phones have none. Nothing tells a user that Dashboard and Budget matter more than Calculators.

The redesign makes the nav calmer and more premium on both sizes: fewer visible choices, one fast way to jump anywhere (search and a keyboard command palette), and motion that confirms what the user did without getting in the way.

## 2. Goals, non-goals, anti-goals

**Goals**
1. Desktop (768 px and up): five core items always visible (Dashboard, Transactions, Budget, Wealth, Goals) and an **Explore** menu holding Insights, Copilot and Calculators, each with a one-line description. No overflow at any width from 768 up.
2. One **search / command palette** at every width: a trigger pill on desktop ("Search  ⌘K", or "Ctrl K" on other systems), a search icon on phones, and the Ctrl or ⌘ + K shortcut. It lists pages and offers "Search payments for <text>", which keeps today's behaviour (goes to `/transactions?q=<text>`, and uses a history push when already on Transactions).
3. **Scroll shrink.** Desktop bar condenses after the page scrolls, with no layout jump. The phone tab bar condenses to icons while scrolling down and restores when scrolling up or at the top.
4. Phone tab bar: Home, Transactions, a centre **Add** button, Budget, Wealth, More. The More sheet becomes grouped tiles (Goals, Insights, Copilot, Calculators) plus Settings and Logout rows.
5. Keyboard and screen-reader complete (§5), light and dark theme, reduced-motion respected.

**Non-goals**
- No new routes, no auth changes, no page-layout changes, no left rail.
- The notification bell stays a placeholder. The public calculator header is out of scope.
- No new dependencies (framer-motion 12 and lucide-react are already installed).

**Anti-goals**
- Layout jump when the bar shrinks (the page content must not move).
- Hydration mismatch (the ⌘ or Ctrl hint, scroll state).
- A palette that steals typing from inputs elsewhere, or a focus trap that cannot be escaped.
- Slower navigation, or motion that cannot be turned off.

## 3. Constraints

- Next.js 16.2.1, React 19 with React Compiler. Read `client/AGENTS.md` and the Next docs before touching routing hooks. No setState inside effects for derived data; update scroll state from event handlers.
- Use the app's tokens and `ft-*` classes in `globals.css` (`--bg-surface`, `--ink`, `--track`, `--border`, `--accent-blue`, radius and shadow tokens; Geist plus Instrument Serif for the logo). The Evatril UI rules (Playfair, ivory, red) belong to the invitation marketing pages, not this app, so they are not used here. Behaviour rules from them that do apply: 44 px touch targets, visible focus ring, text contrast 4.5:1, Lucide icons only (no emoji), `prefers-reduced-motion`.
- No glows (earlier dashboard spec). Text at least 11 px. Breakpoints: phone under 768, tablet 768-1099, desktop 1100 and up.
- Existing files: `components/shell/` (`TopNav.tsx`, `PhoneTabBar.tsx`, `MoreSheet.tsx`, `AccountControls.tsx`, `Logo.tsx`, `nav.ts`) and the `ft-topnav`, `ft-seg*`, `ft-tabbar`, `ft-tab`, `ft-sheet*` rules in `globals.css`. Search currently lives in `TopNav.tsx`.

## 4. Approaches

- **A. Core 5 + Explore, plus command palette. CHOSEN.** Fixes overflow and hierarchy with no page-layout change.
- **B. Floating island.** Not chosen alone; only its shrink-on-scroll idea is taken into A.
- **C. Left rail.** Not chosen: every page assumes full width under a top bar, so it is a much larger, riskier change.

## 5. Design (decisions)

**Data (`nav.ts`).** Each item gets `desc` and `group: 'core' | 'explore'`. Exports for desktop core, desktop explore, phone tabs, phone More tiles. One source of truth for labels and icons.

**Desktop bar**
- Left: logo. Centre: the five core links in the existing sliding pill (framer-motion `layoutId`), then the Explore trigger. Right: search trigger pill, theme toggle, bell, avatar (as today).
- The "Dawn palette" chip is removed (it explains nothing a user can act on). The time-of-day palette keeps working; its name moves into the theme button's tooltip text.
- **Explore** is a button (`aria-haspopup="menu"`, `aria-expanded`) opening a small card menu with icon, name and one line for Insights, Copilot and Calculators. Arrow keys move, Enter opens, Escape closes and returns focus, click outside closes. When the current page is one of these, the trigger shows the active pill with that page's name (for example "Copilot") so the user never loses their place.
- **Shrink.** The `header` keeps a fixed outer height so content never moves. An inner bar animates: height from the full top-bar height to 52 px, logo scales down, hairline border and a soft shadow appear, background gets more opaque. It shrinks when scroll passes 24 px and expands again under 8 px (hysteresis, so it does not flicker). Scroll handler is passive and frame-throttled. With reduced motion the size still changes but without transition.
- 768-1099: search trigger becomes an icon, and nav item padding tightens, so nothing overflows (six controls fit).

**Command palette** (`CommandPalette` component, mounted only while open)
- Dialog with a labelled search input. Empty query lists all pages (core, explore, Settings). Typing filters by label and keywords (for example "emi" and "sip" match Calculators, "spend" matches Transactions and Budget). The first row after pages, when the query is not empty, is "Search payments for '<query>'". Up and Down arrows and Enter work; Escape closes; focus is trapped and restored to the trigger.
- Opened by the trigger, by the phone search icon, and by Ctrl or ⌘ + K (shortcut ignored while typing inside another text field only if it is not that exact combination; the combination always opens it). The platform hint is decided after mount so server and client HTML match.
- Navigation uses `router.push`, except the payments search on the Transactions page, which keeps the existing history push.

**Phone**
- Header: logo left; search icon button (44 px) and the existing theme toggle and avatar right. Sticky, with blur and a hairline after scroll.
- Tab bar (floating, as today): Home, Transactions, **Add**, Budget, Wealth, More. Add is a round, raised, filled button that goes to `/transactions?add=1` (the existing add-transaction trigger). Active tab shows a sliding indicator (`layoutId`) instead of a static background.
- **Shrink.** While scrolling down past 80 px the bar condenses to icons only (labels hide, height 62 to 54 px, Add stays); scrolling up or reaching the top restores it. Hysteresis of 8 px of travel. Not applied when the More sheet is open.
- More sheet: drag handle as today; a 2-column tile grid (icon, label, one line) for Goals, Insights, Copilot and Calculators; below it Settings and Logout rows. The More tab shows active when the current page is any of these.

**Accessibility and motion.** All controls are real buttons or links, 44 px targets on phone, visible focus ring, `aria-current="page"` on the active link, menu and dialog roles as above, all animations off or instant under `prefers-reduced-motion`. Colour uses theme tokens so light and dark both pass contrast; the phone bar stays dark in both themes, as today.

## 6. Left to the builder

- Exact sizes, easing and spring values (follow the existing nav's spring: bounce 0.18, 0.45 s).
- Keyword lists for the palette.
- Whether the Explore menu and palette share a small popover/dialog primitive.
- Verifying that `/transactions?add=1` still opens the add sheet as the earlier Transactions work intended.

## 7. Calls made while writing this (change any of them)

1. The Evatril marketing UI rules are not applied; the FinTrack app tokens are.
2. "Dawn palette" chip removed from the nav.
3. Phone tabs are Home, Transactions, Add, Budget, Wealth, More. Copilot leaves the tab bar and sits in More (tile grid).
4. Add goes to `/transactions?add=1`.
5. Desktop shrink triggers at 24 px with a 52 px minimum height; phone tab bar condenses to icons after 80 px of downward scroll.
6. The work goes on a new branch `feat/nav-redesign` based on `feat/financial-calculators`, because `nav.ts` already contains the Calculators item. If that branch merges first, the new branch rebases cleanly onto main.
