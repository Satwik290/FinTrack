# FinTrack dashboard + app shell redesign: final design

Date: 2026-12-16 · Status: final, awaiting Team Evatril approval · Scope: option B (dashboard + app shell)
Visual reference: [`2026-12-16-dashboard-redesign-mockup.html`](./2026-12-16-dashboard-redesign-mockup.html) (open in a browser and reload to replay the motion; hover ridges, ticker, notes and pebbles)

## 1. Intent and why

Team Evatril says the current dashboard "looks like a basic AI-generated dashboard" with "basic AI colour palettes": violet/indigo on navy, glow borders, glass cards, film grain, emoji icons, a uniform grid of equal boxes. They want it premium, at the level of Apple or a top SaaS product, but with real creativity and personality ("way above generic"), and with the phone experience designed in from the start.

The direction was reached in rounds. A colourful fintech reference, then a restrained Apple/SaaS version (judged "too plain"), then **V1 Aurora hero**, chosen and then pushed twice for more creativity. The mockup linked above is the agreed look.

The idea in one line: **a calm, warm, Apple-grade page with one living, data-driven hero, and small signature details that make your own money feel personal.**

## 2. Goals

1. Ship the look in the mockup for the dashboard, in light and dark, desktop and phone.
2. Every creative element is driven by the user's real data. Nothing is decorative noise and nothing is fabricated.
3. One design-token system for the whole app. The app shell (navigation) changes with it; other pages keep their layouts and inherit colours, fonts and nav.
4. Keep existing behaviour: privacy mode (mask amounts), refresh, Copilot omnibar, theme toggle, add transaction, loading and empty states.
5. Motion feels crafted, plays once, stays smooth on mid-range phones, and switches off for reduced-motion users.

## 3. Non-goals

- Redesigning the layouts of transactions, budget, goals, insights, wealth, copilot, settings, stocks, mutual funds, landing or auth (they only inherit tokens and nav).
- Backend changes other than one small read-only route (`GET /wealth/history`, §8).
- New animation or 3D libraries (no GSAP, Three.js, smooth-scroll). Built with framer-motion (installed), CSS and SVG.
- Licensed brand logos.

## 4. Anti-goals (a failure even if it works)

- Anything that still reads as generic AI output: violet/purple gradients, neon glow, glassmorphism on content cards, grain overlay, emoji as icons, uniform equal boxes.
- Creativity that hurts reading the numbers: motion that loops forever in view, effects behind body text, numbers that cannot be read at a glance.
- Fake data shown as real: mock insights, seed goals, invented events or invented prices.
- A phone view that is the desktop squeezed, with hover-only information, text under 12px, or tap targets under 44px.
- Dark mode as an afterthought.

## 5. Constraints

- Next.js 16.2.1 with breaking changes. Per `client/AGENTS.md`, read the relevant guide in `node_modules/next/dist/docs/` before writing code (especially `next/font` and app-router layouts). React 19 with React Compiler, Tailwind 4, TanStack Query, Zustand, recharts, framer-motion.
- Money is integer cents on the backend. All display goes through one shared formatter, which keeps INR/en-IN as the default and gains optional currency and locale parameters. Never hard-code `₹` in new components (global-product rule).
- Code facts that shape the work:
  - Two token systems: `--ft-*`, injected inline by `dashboard/page.tsx` along with about 200 lines of CSS and a Google Fonts `@import`, and `--bg-*`/`--text-*`/`--border` in `globals.css`.
  - Theme is applied globally by `components/Providers.tsx` (`data-theme` plus the `.dark` class) and duplicated in four other places.
  - Breakpoints disagree: 767px, 768px and 480px.
  - Four fonts are loaded by render-blocking `@import`.
  - `layout/Sidebar.tsx` and `layout/TopBar.tsx` appear unused; the real shell is `app/(app)/layout.tsx`.
  - `InsightsPanel` falls back to `MOCK_INSIGHTS`.
  - `useGoals` is local seed data (`INITIAL_GOALS`), not from the API.
  - Holdings data (`top5Performers`/`top5Losers`) has total P&L % but no day change or price series.

## 6. Approaches considered

| | What | Trade-off |
|---|---|---|
| A | Dashboard page only; keep sidebar | Safest, but the look stays split between old shell and new content |
| **B (chosen)** | Dashboard + app shell + unified tokens | Consistent everywhere; other pages need a quick visual pass |
| C | Whole app redesign | Most consistent, far larger; better as follow-on projects |

Visual directions explored: colourful reference, then plain Apple/SaaS, then V1 Aurora hero vs V2 soft bento. **V1 was chosen and pushed twice** into the mockup.

## 7. Design

### 7.1 Visual system

**Light (default)**

| Token | Value | Use |
|---|---|---|
| page | `#F2EFEA` | warm stone background |
| card | `#FFFFFF` | content cards, radius 24px, 1px hairline `rgba(0,0,0,.07)`, soft warm shadow |
| text / muted | `#141416` / `#68676C` | |
| track | `#E5E1DA` | segmented controls, empty bars |
| hero | `#0B0A12` | the one dark stage, in both themes |
| gain / loss | `#168A4C` / `#D2382B` | change only |
| accent blue / teal / ember | `#3A5BFF` / `#12C2A4` / `#FF8A4C` | sky, rings, charts |
| warm highlight | `#FFD3AE` | serif ₹ in hero, "you are here" dot |

**Dark**

| Token | Value |
|---|---|
| page | `#0E0D12` |
| card | `#18171D` |
| raised | `#222128` |
| text / muted | `#F4F2EE` / `#9B99A1` |
| track | `#2A2930` |
| hairline | `rgba(255,255,255,.08)` |
| gain / loss | `#3BD580` / `#FF6B60` |

Notes and pebbles use deep tints of the same hues, such as `#2A2414` for the yellow note, keeping text at AA contrast.

**Type**
- Geist (UI and numbers, tabular figures) plus Instrument Serif italic, used only as an accent: the ₹ in the hero, the user's name, the weather line, and Copilot note headlines.
- Both self-hosted via `next/font`. Inter, Syne, DM Sans and Space Mono are removed.
- Ramp: display 76/62, title 32, card number 20, body 13–14, label 12 minimum. Display lines may use a 1.0 line height; body uses 1.5.

**Shape and depth**
- Radii: cards 24, hero 30, inner tiles 16, pills full.
- Depth comes from warm soft shadows, not borders or glow.
- Glass (backdrop blur) is allowed only on the hero's stat tiles, the sticky nav and the phone tab bar. Never on content cards.

**Icons**
- lucide icons, plus letter or glyph avatars in soft category tints for transactions.
- Category icons replace the emoji map.

**Breakpoints**
- One set: phone under 768px, tablet 768–1099px, desktop 1100px and up.

### 7.2 App shell

- **Desktop/tablet:** logo (`Fin` + serif `track`), a segmented pill nav with the active item in solid black (Dashboard, Transactions, Budget, Insights, Goals, Wealth, Copilot, the same seven items as today), and on the right: search/Copilot, theme toggle, bell, avatar menu (Settings, Logout). The sidebar is removed. A time-of-day chip shows the current palette (dawn, day, dusk, night).
- **Phone:** large-title greeting, then a floating dark tab bar with 5 tabs (Home, Transactions, Budget, Wealth, Copilot) and a "More" sheet for Insights, Goals and Settings. This replaces the hamburger drawer. Respects safe-area insets.
- Stocks and Mutual Funds stay out of the nav, as today.

### 7.3 Dashboard, top to bottom (desktop)

```
Greeting "Good evening, Thanos." (serif name)          [1M 3M 1Y All]  + existing actions
┌───────────────── HERO (dark stage, living sky) ───────────────────────┐
│ ① Net worth  ₹ 4,30,000 (odometer)          [glass] Assets  ▬▬▬▬     │
│ "Clear skies. You're 18% under budget…"      [glass] Liabilities ▬   │
│ ② ridge-line horizon of past months, this month in white, ● you are here │
└────────────────────────────────────────────────────────────────────────┘
③ holdings ticker (dark pill, scrolling)
[ ④ Your rings ]  [ ⑤ Month calendar of dots ]  [ ⑥ Copilot note deck ]
[ Recent activity ]                    [ ⑦ Where it went: pebbles ]
[ Portfolio heatmap, restyled, full width ]
```

Existing actions (Copilot omnibar, Add transaction, Refresh, Privacy) sit at the right of the greeting row, as compact icon buttons with labels on desktop.

### 7.4 The seven signature elements

| # | Element | What it does | Data | Fallback / rule |
|---|---|---|---|---|
| ① | **Living sky + weather line** | Three blurred colour fields drift slowly behind the hero. Hues come from a seed of (date, user id), so each day is different but stable within the day. Palette set by budget health: under 80% used gives blue/teal (calm); 80–100% adds ember; over 100% is warm ember/rose. Time of day shifts brightness and warmth. A one-line serif "forecast" sums it up ("Clear skies. You're 18% under budget with 15 days to go."). | budgets + transactions + client clock | No budget: neutral blue/teal and a net-worth-based line. On phones the fields are static, rendered once with no animated blur. |
| — | **Odometer net worth** | Digits roll into place on load and when the value changes. | `useWealth().netWorth` | Privacy mode shows `••••` with no roll. |
| ② | **Ridge-line horizon** | Past months of net worth as stacked ridges across the hero's bottom. They draw in one by one (about 100ms apart), highlight on hover with a month label, and this month is the white front ridge ending in a pulsing "you are here" dot (pulse stops after about 3s). Up to two annotations mark auto-detected events. | `GET /wealth/history` (§8) | Fewer than 2 months: a single ridge plus "Your horizon builds month by month". Annotations are detected, never invented: the largest month-on-month rise in income, and the month with the largest single-category spend spike, labelled with the category ("Travel spike"). |
| ③ | **Holdings ticker** | A slow marquee (about 26s per loop) of holdings with name and P&L %, coloured up/down. Pauses on hover and focus. A mini sparkline appears only where a price series already exists. | `top5Performers` + `top5Losers` | No holdings: hidden. Reduced motion: static, horizontally scrollable row. Labelled "Total return", since the data has no day change. |
| ④ | **Your rings** | Three concentric rings sweep closed on load: savings rate, financial freedom %, and budget remaining. A ring reaching 100% fires one small burst, once per session. | transactions, `useWealth`, budgets | When goals come from the API, the inner ring becomes the nearest goal. Until then, seed goals are never shown. |
| ⑤ | **Month calendar** | Current month as a 7-column calendar of dots sized by daily spend, weekends shaded, today glowing, future days faint. One computed pattern line below, such as "Weekends cost you 2.4× weekdays" or the top weekday. | transactions | Fewer than 7 days of data: no pattern line. |
| ⑥ | **Copilot note deck** | Up to 3 real insights as stacked notes at small, seeded random angles (±1–5°), in soft tints by severity. Serif headline with a hand-drawn underline on the key figure. Fans out on hover (desktop); swipe or tap through on phones. The front note is the highest severity. | `useInsights` (severity-sorted) | Mock insights are never used. No insights: one calm note, "Nothing needs your attention." |
| ⑦ | **Spending pebbles** | Categories as circles sized by share of spend (top 5 plus "Other"), packed together. They drop in with a bounce, swell on hover or tap, can be dragged (framer-motion `drag`, springs back) and show the amount on tap. | transactions in range | No spend: an empty-state pebble. Screen readers get a plain list of category and share. |

### 7.5 Phone (first-class)

Order:
1. Greeting.
2. Hero (odometer, weather line, 3 ridges).
3. Note deck (swipe).
4. Rings card.
5. Calendar.
6. Pebbles.
7. Recent activity (5, "View all").
8. Ticker as a horizontal scroll row.
9. Assets and liabilities.
10. Heatmap as a ranked list.

Rules:
- Tap targets 44px or more; body 14px; labels 12px minimum.
- No hover-only information: tap replaces hover everywhere.
- Floating tab bar with safe-area padding.

### 7.6 Motion rules

- Library: framer-motion plus CSS/SVG. Easing `cubic-bezier(.16,1,.3,1)` for entrances; springs for pebbles and notes.
- Load choreography under about 1.8s total: cards stagger in at about 40ms steps; the odometer, ridges, rings and pebbles start together within that window.
- Everything plays **once**. The only continuous motion is the hero sky drift (desktop only, paused when the tab is hidden or the hero is off-screen) and the ticker (paused on hover/focus).
- `prefers-reduced-motion`: no drift, roll, draw, drop, burst or marquee; final states render instantly.
- The 524-line `Dashboardloader` splash is replaced by skeleton cards plus the load choreography.

### 7.7 Theme behaviour

The hero stays dark in both themes, as the "stage". Light and dark only change the page, cards, notes, pebbles and text tokens. The existing theme toggle and `Providers.tsx` remain the single source of truth; the four duplicate theme setters are removed.

## 8. Data

- **New read-only route (decided by Team Evatril):** `GET /wealth/history?range=1M|3M|1Y|ALL` in the wealth module returns the signed-in user's `NetWorthSnapshot` rows in range (timestamp, assets, liabilities, net worth, in cents). Use JWT auth like the other wealth routes and add a client hook. There is no schema change. The client groups snapshots by month for the ridges.
- **Range control (1M/3M/1Y/All):** drives the history, the income/expense figures used by the weather line, and the pebbles. The calendar always shows the current month.
- **Definitions (reuse `KpiRow` logic):** savings rate = (income − expenses) ÷ income for the period; budget used = expenses ÷ total budget limits; financial freedom = `financialFreedomPct` from the wealth summary.
- **No fabricated data anywhere** (see the fallbacks in §7.4).

## 9. Calls made for Team Evatril to check

1. The hero stays dark in light mode, as a deliberate contrast stage.
2. A warm stone page (`#F2EFEA`) replaces cool grey.
3. Geist plus Instrument Serif replace four fonts.
4. Annotations, the weather line and the calendar pattern are generated from real data by simple rules (§7.4).
5. The ticker shows total P&L %, not day change, because that is the data available.
6. The third ring is budget remaining until goals are real (goals are seed data today).
7. Motion plays once, the sky drift is desktop only, and everything respects reduced motion.
8. The splash loader is replaced by skeletons and the load choreography.
9. A 5-tab phone bar plus a "More" sheet, and the same seven nav items as today.
10. Other pages keep their variable names with new values (aliasing), so they pick up the new look without rewrites. Only the dashboard leaves `--ft-*`, which is then deleted.
11. Single breakpoint set (768 / 1100).

## 10. Left to the builder

- Component file structure and naming.
- How to pack the pebbles.
- The exact seeded-random and palette functions.
- Chart internals.
- The "More" sheet interaction.
- Fixing visual regressions on other pages from the token change.
- Deleting dead code after confirming it is unused: `Sidebar.tsx`, `TopBar.tsx`, `--ft-*`, `THEME_CSS`, the duplicate theme setters, and the emoji map.

## 11. Done means

- `next build` and `eslint` pass with no console errors. The new route has a test, and the backend tests pass.
- Checked in a real browser at 390, 768, 1280 and 1920px, in light and dark, with reduced motion on and off, and against the mockup.
- Each other page gets one visual pass.
- Text meets WCAG AA contrast, including on the hero and the tinted notes and pebbles.
- Privacy mode, refresh, theme toggle, add transaction and the Copilot omnibar all still work.
- Phone: smooth scrolling on a mid-range device profile (no long tasks over 50ms during the load choreography in the Chrome performance panel).
