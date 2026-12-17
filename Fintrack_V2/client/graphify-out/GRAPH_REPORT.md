# Graph Report - client  (2026-12-17)

## Corpus Check
- 106 files · ~131,338 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 3 file(s) not represented in the graph (top: (none) 1, .ico 1, .css 1)

## Summary
- 563 nodes · 1203 edges · 25 communities (19 shown, 6 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 6 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- Dashboard Home
- Forms, Data and Budget
- Wealth Page and Modals
- Package and Lint Config
- App Shell and Layout
- Hero and Month Helpers
- Landing Page
- Mutual Funds
- Auth Page
- Wealth Asset List and Store
- TypeScript Config
- Copilot Avatar and Motion
- Copilot Chat
- Stocks
- Goals
- Global Styles and Fonts
- Spending Chart
- Goals Hook
- Net Worth Card
- Insights
- Landing Copilot Demo
- Integrations Strip
- UI Skeleton
- PostCSS Config

## God Nodes (most connected - your core abstractions)
1. `framer-motion` - 41 edges
2. `react` - 36 edges
3. `lucide-react` - 29 edges
4. `Hero()` - 23 edges
5. `useDashboardStore` - 19 edges
6. `next` - 18 edges
7. `useWealth()` - 17 edges
8. `formatMoney()` - 17 edges
9. `compilerOptions` - 17 edges
10. `api` - 16 edges

## Surprising Connections (you probably didn't know these)
- `ThemeSyncer()` --calls--> `useAppStore`  [EXTRACTED]
  src/components/Providers.tsx → src/store/useAppStore.ts
- `BudgetPage()` --calls--> `useBudgets()`  [EXTRACTED]
  src/app/(app)/budget/page.tsx → src/hooks/useBudgets.ts
- `TransactionsPage()` --calls--> `useTransactions()`  [EXTRACTED]
  src/app/(app)/transactions/page.tsx → src/hooks/useTransactions.ts
- `WealthPage()` --calls--> `useWealth()`  [EXTRACTED]
  src/app/(app)/wealth/page.tsx → src/hooks/usewealth.ts
- `AuthPage()` --calls--> `useAuth()`  [EXTRACTED]
  src/app/auth/page.tsx → src/hooks/useAuth.ts

## Import Cycles
- None detected.

## Communities (25 total, 6 thin omitted)

### Community 0 - "Dashboard Home"
Cohesion: 0.06
Nodes (62): DashboardPage(), ActivityList(), AVATAR, when(), BalanceCard(), Card(), Kind, PortfolioHeatmap() (+54 more)

### Community 1 - "Forms, Data and Budget"
Cohesion: 0.06
Nodes (42): @hookform/resolvers, react-hook-form, react-hot-toast, @tanstack/react-query, zod, BudgetPage(), CATEGORIES, errStyle (+34 more)

### Community 2 - "Wealth Page and Modals"
Cohesion: 0.07
Nodes (48): AddAssetModal(), AddInsuranceModal(), AddLiabilityModal(), AddMFModal(), AddStockModal(), ASSET_EMOJI, AssetsTab(), daysUntil() (+40 more)

### Community 3 - "Package and Lint Config"
Cohesion: 0.04
Nodes (47): eslintConfig, dependencies, axios, clsx, framer-motion, @hookform/resolvers, lucide-react, next (+39 more)

### Community 4 - "App Shell and Layout"
Cohesion: 0.09
Nodes (26): nextConfig, lucide-react, next, SECTION(), SettingsPage(), TabId, TABS, INSIGHTS (+18 more)

### Community 5 - "Hero and Month Helpers"
Cohesion: 0.10
Nodes (30): ref_node_assert, ref_node_test, Hero(), monthKey(), monthName(), angle(), DIGITS, Odometer() (+22 more)

### Community 6 - "Landing Page"
Cohesion: 0.10
Nodes (8): BOT_RESPONSES, CustomTooltipProps, FEATURES, FinTrackLanding(), FORECAST_DATA, INTEGRATIONS, PARTICLE_SEED, TESTIMONIALS

### Community 7 - "Mutual Funds"
Cohesion: 0.18
Nodes (17): AddHoldingModal(), fmt(), fmtNav(), HoldingCard(), L, MutualFundsPage(), NavChart(), MFHolding (+9 more)

### Community 8 - "Auth Page"
Cohesion: 0.10
Nodes (13): AuthPage(), errStyle, fadeUpVariant, inputStyle(), labelStyle, LoginForm, loginSchema, pwStrength() (+5 more)

### Community 9 - "Wealth Asset List and Store"
Cohesion: 0.16
Nodes (16): zustand, WealthPage(), AssetList(), fmtINR(), Props, fmtINR(), LiabilityHeatmap(), makeTooltip() (+8 more)

### Community 10 - "TypeScript Config"
Cohesion: 0.10
Nodes (19): compilerOptions, allowImportingTsExtensions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib (+11 more)

### Community 11 - "Copilot Avatar and Motion"
Cohesion: 0.15
Nodes (6): framer-motion, react, AvatarProps, cardVariants, assets, testimonials

### Community 12 - "Copilot Chat"
Cohesion: 0.15
Nodes (10): CopilotPage(), INITIAL_MESSAGE, LOADING_MESSAGE, Message, STATUS_META, SUGGESTIONS, CopilotState, useSpeechController() (+2 more)

### Community 13 - "Stocks"
Cohesion: 0.22
Nodes (13): AddStockModal(), EXCHANGE_CONFIG, fmt(), fmtPrice(), HoldingRow(), L, StocksPage(), StockPortfolio (+5 more)

### Community 14 - "Goals"
Cohesion: 0.22
Nodes (10): calcDaysLeft(), FilterKey, fmtCurrency(), Goal, GoalCard(), GoalsPage(), PRESET_COLORS, PRESET_ICONS (+2 more)

### Community 15 - "Global Styles and Fonts"
Cohesion: 0.18
Nodes (8): src_app_globals, metadata, sans, serif, PageLoader(), Providers(), queryClient, ThemeSyncer()

### Community 16 - "Spending Chart"
Cohesion: 0.20
Nodes (3): recharts, DATA, mockData

### Community 18 - "Goals Hook"
Cohesion: 0.33
Nodes (4): Goal, INITIAL_GOALS, NewGoalInput, NOW

### Community 19 - "Net Worth Card"
Cohesion: 0.60
Nodes (4): fmt(), NetWorthCard(), NetWorthCardProps, useCountUp()

## Knowledge Gaps
- **182 isolated node(s):** `eslintConfig`, `nextConfig`, `name`, `version`, `private` (+177 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 262 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **6 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `framer-motion` connect `Copilot Avatar and Motion` to `Dashboard Home`, `Forms, Data and Budget`, `Wealth Page and Modals`, `Package and Lint Config`, `App Shell and Layout`, `Hero and Month Helpers`, `Landing Page`, `Mutual Funds`, `Auth Page`, `Wealth Asset List and Store`, `Copilot Chat`, `Stocks`, `Goals`, `Global Styles and Fonts`, `Spending Chart`, `Loading Skeletons`, `Net Worth Card`, `Insights`, `Landing Copilot Demo`, `Integrations Strip`?**
  _High betweenness centrality (0.262) - this node is a cross-community bridge._
- **Why does `react` connect `Copilot Avatar and Motion` to `Dashboard Home`, `Forms, Data and Budget`, `Wealth Page and Modals`, `Package and Lint Config`, `App Shell and Layout`, `Hero and Month Helpers`, `Landing Page`, `Mutual Funds`, `Auth Page`, `Copilot Chat`, `Stocks`, `Goals`, `Global Styles and Fonts`, `Spending Chart`, `Loading Skeletons`, `Goals Hook`, `Net Worth Card`, `Landing Copilot Demo`?**
  _High betweenness centrality (0.213) - this node is a cross-community bridge._
- **Why does `lucide-react` connect `App Shell and Layout` to `Dashboard Home`, `Forms, Data and Budget`, `Wealth Page and Modals`, `Package and Lint Config`, `Mutual Funds`, `Wealth Asset List and Store`, `Copilot Avatar and Motion`, `Copilot Chat`, `Stocks`, `Goals`, `Spending Chart`, `Insights`, `Landing Copilot Demo`?**
  _High betweenness centrality (0.089) - this node is a cross-community bridge._
- **What connects `eslintConfig`, `nextConfig`, `name` to the rest of the system?**
  _182 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Dashboard Home` be split into smaller, more focused modules?**
  _Cohesion score 0.06400208986415883 - nodes in this community are weakly interconnected._
- **Should `Forms, Data and Budget` be split into smaller, more focused modules?**
  _Cohesion score 0.05875706214689266 - nodes in this community are weakly interconnected._
- **Should `Wealth Page and Modals` be split into smaller, more focused modules?**
  _Cohesion score 0.06954887218045112 - nodes in this community are weakly interconnected._