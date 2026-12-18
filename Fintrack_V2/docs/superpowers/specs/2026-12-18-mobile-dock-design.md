# Mobile dock redesign — design

Date: 2026-12-18 · Branch: `feat/nav-redesign` (phone only; desktop untouched)

## Intent
Make the phone bottom bar feel like an AI-native SaaS app: five slots, one centre "+" that adds anything in two taps from any page, an AI panel that slides up without leaving the page, and sheets that never move with page scroll.

## Goals
1. Bar slots, left to right: **Home, Copilot, + (centre), Profile, More**. Two each side of the +.
2. **+ opens a quick-add fan** (round buttons spring out of the +, backdrop blurs): Payment, Budget, Wealth. Wealth opens a second ring: Stock, Fund, SIP, Asset, Loan, Policy. Long-press + goes straight to a new payment.
3. Choosing an action opens that form as a bottom sheet **over the current page, no navigation**. One sheet component hosts all forms.
4. **Copilot tab opens a slide-up panel**: greeting, 3 quick prompts, text box, replies in place, "Open full Copilot" link. Reuses the existing `/copilot` API and `useSpeechController` (text path only; no voice in the panel).
5. **Profile tab opens a sheet**: name/email, theme toggle, Settings, Logout (moved out of the phone header; header keeps logo + search).
6. **More sheet** holds the pages that left the bar: Transactions, Budget, Wealth, Goals, Insights, Calculators, Settings.
7. Motion: spring indicator that slides between tabs, + rotates to ×, staggered fan, sheet drag-to-dismiss, light `navigator.vibrate` tap feedback. All motion off under `prefers-reduced-motion` (already covered by `MotionConfig reducedMotion="user"`).
8. **Sheets/forms never move with scroll**: one shared sheet shell locks page scroll while open (`overflow:hidden` on `html`/`body` via a ref-counted lock, covering fixed panels, `<dialog>` and the More sheet), `overscroll-behavior: contain`, `100dvh` sizing, and lifts above the on-screen keyboard (`visualViewport`).

## Non-goals
- No desktop changes. No smart "type it and AI fills the form" box (later, on top of this). No Goal form in the fan this round (Goals keeps its own page form). No voice in the panel.

## Anti-goals (failure even if it works)
- Two copies of a form. A tab bar that needs six slots at 320px. Motion that can't be turned off. A sheet that still scrolls the page behind it. Adding a payment losing the user's place on the current page.

## Approaches
- A) Shared "open form X" signal, forms stay in their pages — smallest, but adding from another page navigates first (jumpy).
- **B) Forms mounted once in the app shell as one shared sheet (chosen)** — fewest taps, one place to fix scrolling; cost is moving Budget and Wealth forms out of their pages.
- C) Free-text smart add box — most AI-native, needs new server endpoint; deferred as an upgrade on B.

## How (decided)
- `store/useQuickAddStore.ts` (zustand): `{ kind: null | 'payment' | 'budget' | WealthKind, open(kind), close() }`; also `fanOpen`.
- `components/shell/QuickAddHost.tsx` mounted once in the phone branch of `(app)/layout.tsx`; renders the shared sheet and the right form from `kind`.
- Move forms into reusable components: payment form (extract from `components/transactions/AddSheet.tsx`), budget form (extract `AddDialog` from `budget/page.tsx`), wealth forms already live in `components/wealth/daily/forms.tsx`. Pages that had their own sheet now call `useQuickAddStore.open(kind)` (their in-page buttons keep working, desktop included).
- Shared sheet shell `components/ui/Sheet.tsx` gains the scroll lock, keyboard lift, drag-dismiss and focus handling; the wealth `<dialog>` sheet and budget/transactions fixed panels switch to it.
- Dock: rewrite `PhoneTabBar.tsx`; new `QuickAddFan.tsx`, `CopilotPanel.tsx`, `ProfileSheet.tsx`; `MoreSheet.tsx` tiles updated; `PHONE_TAB_HREFS`/tests in `lib/nav/items.ts` updated (Home only is a link tab; the others are actions).
- Replaces the earlier `ft:add-payment` event and `/transactions?add=1` Add behaviour (the URL still works as a deep link).
- Phone header drops `AccountControls`; keeps logo + search icon.

## Left to the builder
Exact spring values, fan geometry (arc vs. column on 320px), icon choices, copy of quick prompts, haptic strength, how the lock handles nested sheets (ref count).

## Constraints
Next.js 16 / React 19 compiler rules (no setState-in-effect for derived data), framer-motion 12, `lib/` files plain TS with `.ts` imports and `node --test` tests, `ft-*` CSS in `globals.css`, 44px targets, visible focus, no India-only values.
