# Graph Report - Fintrack_V2  (2026-12-17)

## Corpus Check
- Large corpus: 339 files · ~554,591 words. Semantic extraction will be expensive (many Claude tokens). Consider running on a subfolder.

## Summary
- 2180 nodes · 4257 edges · 125 communities (101 shown, 24 thin omitted)
- Extraction: 92% EXTRACTED · 8% INFERRED · 0% AMBIGUOUS · INFERRED: 356 edges (avg confidence: 0.84)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- Wealth Page Tests
- NestJS Backend Core
- Budget GraphQL Schema
- Search Domain Logic
- Swagger and Zod Validation
- Search Core Engine
- Awwwards Skill Docs
- Color and Contrast Utilities
- Apollo and Cron Services
- Reasoning Rules Engine
- Display and Catalog Tests
- Mutual Funds Module
- Anti-pattern Filters
- Design Token Generation
- Stack Guideline Search
- Community 15
- Community 16
- Community 17
- Community 18
- Community 19
- Community 20
- Community 21
- Community 22
- Community 23
- Community 24
- Community 25
- Community 26
- Community 27
- Community 28
- Community 29
- Community 30
- Community 31
- Community 32
- Community 33
- Community 34
- Community 35
- Community 36
- Community 37
- Community 38
- Community 39
- Community 40
- Community 41
- Community 42
- Community 43
- Community 44
- Community 45
- Community 46
- Community 47
- Community 48
- Community 49
- Community 50
- Community 51
- Community 52
- Community 53
- Community 54
- Community 55
- Community 56
- Community 57
- Community 58
- Community 59
- Community 60
- Community 61
- Community 62
- Community 63
- Community 64
- Community 65
- Community 66
- Community 67
- Community 68
- Community 69
- Community 70
- Community 71
- Community 72
- Community 73
- Community 74
- Community 75
- Community 76
- Community 77
- Community 78
- Community 79
- Community 80
- Community 81
- Community 82
- Community 83
- Community 84
- Community 85
- Community 86
- Community 87
- Community 88
- Community 89
- Community 90
- Community 91
- Community 92
- Community 93
- Community 94
- Community 95
- Community 96
- Community 97
- Community 98
- Community 99
- Community 100
- Community 101
- Community 102
- Community 103
- Community 104
- Community 105
- Community 106
- Community 107
- Community 108
- Community 109
- Community 110
- Community 111
- Community 112
- Community 113
- Community 114
- Community 115
- Community 116
- Community 117
- Community 118
- Community 119
- Community 120
- Community 121
- Community 122
- Community 123
- Community 124

## God Nodes (most connected - your core abstractions)
1. `search()` - 75 edges
2. `DesignSystemGenerator` - 60 edges
3. `CurrentUser` - 54 edges
4. `@nestjs/common` - 49 edges
5. `framer-motion` - 41 edges
6. `search_stack()` - 36 edges
7. `react` - 36 edges
8. `generate_design_system()` - 34 edges
9. `PrismaService` - 30 edges
10. `format_preview_html()` - 29 edges

## Surprising Connections (you probably didn't know these)
- `FinTrack README banner (glassmorphism analytics collage)` --semantically_similar_to--> `FinTrack premium dashboard screenshot`  [INFERRED] [semantically similar]
  docs/images/banner.png → client/src/app/fintrack_premium_dashboard.png
- `Dark glassmorphism analytics visual style` --semantically_similar_to--> `Dashboard layout: sidebar nav, KPI cards, portfolio treemap`  [INFERRED] [semantically similar]
  docs/images/banner.png → client/src/app/fintrack_premium_dashboard.png
- `Wealth page missing component modules` --conceptually_related_to--> `Page assembly and phone sections`  [INFERRED]
  client/build_errors.txt → docs/superpowers/plans/2026-12-17-wealth-redesign.md
- `Wealth Intelligence` --references--> `Universal net worth dashboard`  [INFERRED]
  README.md → docs/Features.md
- `Integer-cents precision accounting` --conceptually_related_to--> `Server architecture (NestJS 11)`  [INFERRED]
  README.md → docs/SRS.md

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **GSAP skill family** — _agents_skills_gsap_core_skill, _agents_skills_gsap_frameworks_skill, _agents_skills_gsap_performance_skill, _agents_skills_gsap_plugins_skill, _agents_skills_gsap_react_skill, _agents_skills_gsap_scrolltrigger_skill, _agents_skills_gsap_timeline_skill, _agents_skills_gsap_utils_skill [INFERRED 0.85]
- **Reduced-motion rules across skills** — _agents_skills_build_awwwards_quality_sites_skill_reduced_motion_bypass, _agents_skills_gsap_core_skill_matchmedia_reduced_motion, _agents_skills_ui_ux_pro_max_references_quick_reference_animation_rules, _agents_skills_emil_design_eng_skill_animation_decision_framework [INFERRED 0.75]
- **UI design and review pipeline** — _agents_skills_ui_ux_pro_max_skill, _agents_skills_ui_ux_pro_max_references_pro_rules, _agents_skills_ui_ux_pro_max_references_quick_reference [INFERRED 0.75]
- **GSAP skill family (core, timeline, ScrollTrigger, React, frameworks, plugins, performance, utils)** — claude_skills_gsap_core_skill, claude_skills_gsap_timeline_skill, claude_skills_gsap_scrolltrigger_skill, claude_skills_gsap_react_skill, claude_skills_gsap_frameworks_skill, claude_skills_gsap_plugins_skill, claude_skills_gsap_performance_skill, claude_skills_gsap_utils_skill [INFERRED 0.85]
- **UI quality gate (priority table, quick reference, pre-delivery checklist)** — claude_skills_ui_ux_pro_max_skill, claude_skills_ui_ux_pro_max_references_pro_rules, claude_skills_ui_ux_pro_max_references_quick_reference [EXTRACTED 1.00]
- **Dashboard seven signature elements** — docs_superpowers_specs_2026_12_16_dashboard_redesign_design_living_sky_weather_line, docs_superpowers_specs_2026_12_16_dashboard_redesign_design_ridge_line_horizon, docs_superpowers_specs_2026_12_16_dashboard_redesign_design_holdings_ticker, docs_superpowers_specs_2026_12_16_dashboard_redesign_design_your_rings, docs_superpowers_specs_2026_12_16_dashboard_redesign_design_month_calendar, docs_superpowers_specs_2026_12_16_dashboard_redesign_design_copilot_note_deck, docs_superpowers_specs_2026_12_16_dashboard_redesign_design_spending_pebbles [EXTRACTED 1.00]
- **Wealth edition pipeline** — docs_superpowers_plans_2026_12_17_wealth_redesign_rows_filters_movers, docs_superpowers_plans_2026_12_17_wealth_redesign_loan_payoff_maths, docs_superpowers_plans_2026_12_17_wealth_redesign_cover_chart_notes, docs_superpowers_plans_2026_12_17_wealth_redesign_edition_builder, docs_superpowers_plans_2026_12_17_wealth_redesign_section_parser_redirects, docs_superpowers_plans_2026_12_17_wealth_redesign_chart_geometry [INFERRED 0.85]
- **Backend and client type-check failures** — server_backend_tsc_prisma_models_missing, server_backend_tsc_all_exceptions_filter, server_backend_tsc_ignore_deprecations, server_backend_tsc_insurance_import_type [EXTRACTED 1.00]
- **Avatar state set (idle, speaking, thinking)** — client_public_avatars_idle, client_public_avatars_speaking, client_public_avatars_thinking [INFERRED 0.85]
- **Default create-next-app public assets** — client_public_file, client_public_globe, client_public_next, client_public_vercel, client_public_window [INFERRED 0.75]

## Communities (125 total, 24 thin omitted)

### Community 0 - "Wealth Page Tests"
Cohesion: 0.07
Nodes (52): Semantic quality contracts for the core UI/UX datasets., read_rows(), TestAccessibilityGuidance, TestChartsTypographyAndIcons, TestCurrentReactGuidance, TestSemanticColors, _catalog_date(), _check_app_interface_contract() (+44 more)

### Community 1 - "NestJS Backend Core"
Cohesion: 0.07
Nodes (38): @nestjs/common, @nestjs/config, @nestjs/schedule, @prisma/client, AppModule, Module, CopilotModule, Module (+30 more)

### Community 2 - "Budget GraphQL Schema"
Cohesion: 0.07
Nodes (32): Args, Mutation, CreateBudgetSchema, BudgetsController, RequestUser, ApiBearerAuth, ApiOperation, ApiParam (+24 more)

### Community 3 - "Search Domain Logic"
Cohesion: 0.05
Nodes (17): _normalize_rtl_level(), Resolve a deprecated in-domain alias, or expose a cross-domain redirect., Validate an rtl request. Returns None when RTL filtering is off., Row predicate for a validated rtl level ('all' accepts every level)., Main search function with auto-domain detection. rtl: None (off) or one of…, _rtl_row_filter(), search(), _style_search_destination() (+9 more)

### Community 4 - "Swagger and Zod Validation"
Cohesion: 0.07
Nodes (31): ref_express, @nestjs/swagger, nestjs-zod, ref_zod, AuthenticatedRequest, JwtAuthGuard, JwtPayload, Injectable (+23 more)

### Community 5 - "Search Core Engine"
Cohesion: 0.06
Nodes (48): _contains_phrase(), _domain_keywords(), _exact_match_diagnostic(), _exact_row_identity(), _file_signature(), _get_bm25(), _legacy_successor_guidance(), _load_csv() (+40 more)

### Community 6 - "Awwwards Skill Docs"
Cohesion: 0.05
Nodes (47): build-awwwards-quality-sites agents/openai.yaml, build-awwwards-quality-sites SKILL.md, Awwwards-quality acceptance bar, Honest asset system (provenance, icons, logos, photo avatars), Reduced-motion bypass (render final states, skip scrub and smooth scroll), Single smooth-scroll engine (Lenis or Locomotive, never both), emil-design-eng SKILL.md, Animation decision framework (animate? purpose, easing, duration) (+39 more)

### Community 7 - "Color and Contrast Utilities"
Cohesion: 0.07
Nodes (31): Path, Path, _button_outline_text_color(), _contrast_ratio(), Write fully to a temp file, then publish atomically., WCAG contrast ratio for two hex colors, or None if either is invalid., Primary for outline-button text when it is readable, else the foreground., _write_persisted_file() (+23 more)

### Community 8 - "Apollo and Cron Services"
Cohesion: 0.05
Nodes (43): @apollo/server, class-transformer, class-validator, cron, dotenv-cli, eslint-config-prettier, @eslint/eslintrc, @fastify/static (+35 more)

### Community 9 - "Reasoning Rules Engine"
Cohesion: 0.07
Nodes (14): apply_decision_rules(), _object_without_duplicates(), parse_decision_rules(), Return deterministic mutations and an audit trail; never execute data., Closed, non-executable grammar for design-system decision rules., Parse the canonical condition -> action-array representation., _validate_action(), read_rows() (+6 more)

### Community 10 - "Display and Catalog Tests"
Cohesion: 0.11
Nodes (26): Regression tests for display-column padding in design_system.py (issue #609…, Offline contract tests for deterministic upstream catalog refreshes., The catalog snapshot must not depend on the checkout's line endings. Regression…, Regression tests for Traditional Chinese search aliases and Chinese-script…, Cross-file semantic contracts for curated design data., Regression tests for density dial and internal/dashboard app-shell coherence in…, Regression tests for the dropped --stack flag in --design-system mode (issue…, Tests for --tokens dtcg|css export from the design-system generator. Stdlib-… (+18 more)

### Community 11 - "Mutual Funds Module"
Cohesion: 0.08
Nodes (19): @nestjs/axios, rxjs, AddLumpsumDto, AddSipDto, calcSipInstallments(), MutualFundsService, nextSipDate(), Injectable (+11 more)

### Community 12 - "Anti-pattern Filters"
Cohesion: 0.07
Nodes (23): ast, _filter_anti_patterns_for_mode(), hex_to_ansi(), _light_mode_search_query(), _query_wants_dark(), WCAG relative luminance of a #RRGGBB string, or None if unparseable., True when a styles.csv row describes itself as dark-first., True when the query explicitly asks for a dark theme. (+15 more)

### Community 13 - "Design Token Generation"
Cohesion: 0.08
Nodes (19): build_design_tokens(), format_tokens_css(), format_tokens_dtcg(), generate_design_system(), persist_design_system(), W3C DTCG document for a generated design system. Invents nothing beyond CSS…, Pretty-print a DTCG document as JSON., CSS custom properties matching generate-tokens.cjs generateCSS(). (+11 more)

### Community 14 - "Stack Guideline Search"
Cohesion: 0.09
Nodes (11): _exact_stack_identifier(), Resolve a standalone API identifier even when its BM25 IDF is low., Search stack-specific guidelines, search_stack(), Freshness and migration contracts for native, desktop, and 3D stacks., _rows(), TestNativeDesktopStackFreshness, Freshness and generation-isolation contracts for web stack guidance. (+3 more)

### Community 15 - "Community 15"
Cohesion: 0.09
Nodes (21): CreateTransactionDto, ApiProperty, TransactionsController, ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags (+13 more)

### Community 16 - "Community 16"
Cohesion: 0.13
Nodes (24): Hero(), monthKey(), monthName(), RidgeMark, Ridges(), Sky(), useWealthHistory(), detectEvents() (+16 more)

### Community 17 - "Community 17"
Cohesion: 0.15
Nodes (22): DashboardPage(), BalanceCard(), Card(), Kind, PortfolioHeatmap(), tone(), DashboardHeader(), RANGES (+14 more)

### Community 18 - "Community 18"
Cohesion: 0.12
Nodes (17): GoalsController, ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags, Body, Controller (+9 more)

### Community 19 - "Community 19"
Cohesion: 0.08
Nodes (30): argparse, _css_font_family(), _detect_page_type(), _flatten_tokens(), format_page_override_md(), _generate_intelligent_overrides(), _is_negated_dark(), _matches_phrase() (+22 more)

### Community 20 - "Community 20"
Cohesion: 0.08
Nodes (15): AvatarProps, CopilotOmnibar(), V, fmt(), NetWorthCard(), NetWorthCardProps, useCountUp(), cardVariants (+7 more)

### Community 21 - "Community 21"
Cohesion: 0.14
Nodes (23): HEAD, MonthCalendar(), clamp(), EASE, R, RingsCard(), dailySpend(), DayCell (+15 more)

### Community 22 - "Community 22"
Cohesion: 0.10
Nodes (14): ApiBearerAuth, ApiOperation, ApiTags, Body, Controller, Delete, Get, Param (+6 more)

### Community 23 - "Community 23"
Cohesion: 0.11
Nodes (9): DesignSystemGenerator, _palette_is_dark(), True when a colors.csv row's Background is a dark surface., Generates design system recommendations from aggregated searches., Load reasoning rules from CSV., TestReasoningMatch, Check color-mode coherence for real design-system queries., TestEndToEndCoherence (+1 more)

### Community 24 - "Community 24"
Cohesion: 0.07
Nodes (30): dependencies, @apollo/server, axios, bcrypt, class-transformer, class-validator, cron, dotenv (+22 more)

### Community 25 - "Community 25"
Cohesion: 0.09
Nodes (10): BM25, BM25 ranking algorithm for text search, Lowercase, normalize synonyms, split, remove punctuation, filter stopwords, Build BM25 index from documents, Score all documents against query, All indexed terms, for suggestion/typo-recovery purposes., Regression tests for Chinese and Japanese product search aliases (issue #609…, TestCjkProductSearchAliases (+2 more)

### Community 26 - "Community 26"
Cohesion: 0.07
Nodes (29): devDependencies, dotenv-cli, eslint, eslint-config-prettier, @eslint/eslintrc, @eslint/js, eslint-plugin-prettier, globals (+21 more)

### Community 27 - "Community 27"
Cohesion: 0.11
Nodes (28): build-awwwards-quality-sites openai.yaml, build-awwwards-quality-sites SKILL, Honest asset system (provenance, no fake people or logos), Reduced-motion bypass of smooth scroll and scrubbed timelines, One smooth-scroll engine rule (Lenis or Locomotive), Three.js only with purpose, emil-design-eng SKILL, Animation decision framework (frequency, purpose, easing, duration) (+20 more)

### Community 28 - "Community 28"
Cohesion: 0.12
Nodes (15): InsuranceController, ReqUser, ApiBearerAuth, ApiOperation, ApiTags, Body, Controller, Delete (+7 more)

### Community 29 - "Community 29"
Cohesion: 0.14
Nodes (14): nextConfig, INSIGHTS, testimonials, Logo(), MoreSheet(), MORE_ITEMS, NAV, PHONE (+6 more)

### Community 30 - "Community 30"
Cohesion: 0.10
Nodes (16): StocksController, ApiBearerAuth, ApiOperation, ApiQuery, ApiTags, Body, Controller, Delete (+8 more)

### Community 31 - "Community 31"
Cohesion: 0.13
Nodes (19): CATEGORIES, errStyle, fmt(), FormData, getCategoryEmoji(), labelStyle, schema, TransactionsPage() (+11 more)

### Community 32 - "Community 32"
Cohesion: 0.08
Nodes (24): compilerOptions, allowSyntheticDefaultImports, baseUrl, declaration, emitDecoratorMetadata, esModuleInterop, experimentalDecorators, forceConsistentCasingInFileNames (+16 more)

### Community 33 - "Community 33"
Cohesion: 0.10
Nodes (16): AddAssetModal(), AddInsuranceModal(), AddLiabilityModal(), AddStockModal(), ASSET_EMOJI, EXCHANGE_CFG, LIAB_EMOJI, LIABILITY_CATEGORIES (+8 more)

### Community 34 - "Community 34"
Cohesion: 0.10
Nodes (15): _collect_dial_conflicts(), _pattern_is_landing(), Bucket a 1-10 dial value into its tier config. Returns None if value is None., Return True when a style relies on glass/blur translucency unsuitable for dense…, Return True when a pattern row describes a marketing/landing structure., Report any remaining tension between requested dials and the resolved style., Return the typography.csv row with this Font Pairing Name ({} if absent)., Execute searches across multiple domains. (+7 more)

### Community 35 - "Community 35"
Cohesion: 0.15
Nodes (17): WealthPage(), AssetList(), fmtINR(), Props, fmtINR(), LiabilityHeatmap(), makeTooltip(), Props (+9 more)

### Community 36 - "Community 36"
Cohesion: 0.15
Nodes (14): CurrentUser, MutualFundsController, ApiBearerAuth, ApiOperation, ApiQuery, ApiTags, Body, Controller (+6 more)

### Community 37 - "Community 37"
Cohesion: 0.10
Nodes (8): BOT_RESPONSES, CustomTooltipProps, FEATURES, FinTrackLanding(), FORECAST_DATA, INTEGRATIONS, PARTICLE_SEED, TESTIMONIALS

### Community 38 - "Community 38"
Cohesion: 0.10
Nodes (9): format_markdown(), format_master_md(), _mode_support_labels(), Format design system as markdown., Format design system as MASTER.md with hierarchical override logic., Light/dark support labels that agree with the product's anti-patterns. A light…, TestDensityAndAppShellCoherence, A light result that avoids dark mode must not also call dark "supported". (+1 more)

### Community 39 - "Community 39"
Cohesion: 0.10
Nodes (13): AuthPage(), errStyle, fadeUpVariant, inputStyle(), labelStyle, LoginForm, loginSchema, pwStrength() (+5 more)

### Community 40 - "Community 40"
Cohesion: 0.16
Nodes (5): detect_domain(), Auto-detect the most relevant domain from query. Matches are weighted by…, Stdlib-only regression tests for core.py / design_system.py (unittest, not…, TestDiagnosticsContracts, TestDomainDetection

### Community 41 - "Community 41"
Cohesion: 0.17
Nodes (15): ansi_ljust(), _char_display_width(), display_width(), format_ascii_box(), add_wrapped(), wrap_text(), Create a Unicode section separator: ├─── NAME ───...┤, Split a long word into display-width-bounded chunks without breaking combining… (+7 more)

### Community 42 - "Community 42"
Cohesion: 0.10
Nodes (18): eslintConfig, axios, eslint, @types/node, typescript, zod, name, private (+10 more)

### Community 43 - "Community 43"
Cohesion: 0.18
Nodes (16): AddHoldingModal(), fmt(), fmtNav(), HoldingCard(), L, MutualFundsPage(), NavChart(), MFPortfolio (+8 more)

### Community 44 - "Community 44"
Cohesion: 0.10
Nodes (19): compilerOptions, allowImportingTsExtensions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib (+11 more)

### Community 45 - "Community 45"
Cohesion: 0.11
Nodes (19): Next.js breaking changes rule, Claude instructions import of AGENTS.md, Dashboard global constraints, Period totals, calendar and pebbles, Tokens, fonts, theme and app shell, Ticker, rings, calendar and note deck, Paper styles, masthead and tape, Section parser and old-route redirects (+11 more)

### Community 46 - "Community 46"
Cohesion: 0.12
Nodes (8): client_src_app_globals, metadata, sans, serif, PageLoader(), Providers(), queryClient, ThemeSyncer()

### Community 47 - "Community 47"
Cohesion: 0.11
Nodes (19): scripts, build, db:push, db:push:neon, db:reset, db:reset:neon, db:studio, db:studio:neon (+11 more)

### Community 48 - "Community 48"
Cohesion: 0.15
Nodes (10): bcrypt, @nestjs/jwt, @nestjs/testing, AuthModule, Module, LoginDto, LoginSchema, SignupDto (+2 more)

### Community 49 - "Community 49"
Cohesion: 0.16
Nodes (10): DashboardController, ApiBearerAuth, ApiOperation, ApiTags, Controller, Get, UseGuards, DashboardService (+2 more)

### Community 50 - "Community 50"
Cohesion: 0.16
Nodes (11): CopilotState, UseSpeechControllerOptions, UseSpeechControllerReturn, FormData, L, FormData, L, api (+3 more)

### Community 51 - "Community 51"
Cohesion: 0.16
Nodes (9): Contract and search tests for ambient / continuous-decoration motion presets., read_ambient_rows(), TestAmbientMotionPresets, Every script invocation in the shipped skill markdown resolves from the skill…, Return (target, None) for a skill-relative path, or (None, reason)., resolve(), shipped_invocations(), SkillScriptPathsTest (+1 more)

### Community 52 - "Community 52"
Cohesion: 0.18
Nodes (13): BudgetPage(), CATEGORIES, errStyle, fmt(), FormData, getCatEmoji(), getProgressColor(), labelStyle (+5 more)

### Community 53 - "Community 53"
Cohesion: 0.22
Nodes (13): AddStockModal(), EXCHANGE_CONFIG, fmt(), fmtPrice(), HoldingRow(), L, StocksPage(), StockPortfolio (+5 more)

### Community 54 - "Community 54"
Cohesion: 0.16
Nodes (10): AuthController, ApiOperation, ApiResponse, ApiTags, Body, Controller, HttpCode, Post (+2 more)

### Community 56 - "Community 56"
Cohesion: 0.13
Nodes (15): dependencies, axios, clsx, framer-motion, @hookform/resolvers, lucide-react, next, react (+7 more)

### Community 57 - "Community 57"
Cohesion: 0.26
Nodes (9): SECTION(), SettingsPage(), TabId, TABS, AccountControls(), useAuth(), AppState, useAppStore (+1 more)

### Community 58 - "Community 58"
Cohesion: 0.16
Nodes (9): CopilotController, Body, Controller, Get, Post, UseGuards, CopilotService, fmtShort() (+1 more)

### Community 60 - "Community 60"
Cohesion: 0.27
Nodes (10): ActivityList(), AVATAR, when(), DIGITS, Odometer(), useTransactions(), currencySymbol(), formatMoney() (+2 more)

### Community 61 - "Community 61"
Cohesion: 0.22
Nodes (10): calcDaysLeft(), FilterKey, fmtCurrency(), Goal, GoalCard(), GoalsPage(), PRESET_COLORS, PRESET_ICONS (+2 more)

### Community 62 - "Community 62"
Cohesion: 0.21
Nodes (12): AddMFModal(), MFHolding, StockHolding, AllocationSlice, InsurancePolicy, Liability, ManualAsset, TopHolding (+4 more)

### Community 63 - "Community 63"
Cohesion: 0.21
Nodes (8): Catch, @nestjs/core, @nestjs/platform-fastify, AllExceptionsFilter, Response, TransformInterceptor, Injectable, bootstrap()

### Community 64 - "Community 64"
Cohesion: 0.18
Nodes (12): frontend-design LICENSE.txt (Apache License 2.0), frontend-design SKILL, Generic AI design tells to avoid, One memorable element, disciplined restraint, Two-pass design plan (brainstorm, then review against brief), ui-ux-pro-max pro-rules.md, Pre-delivery checklist for app UI, ui-ux-pro-max quick-reference.md (+4 more)

### Community 65 - "Community 65"
Cohesion: 0.20
Nodes (7): _chinese_script(), _infer_chinese_lang(), Return zh-Hant, zh-Hans or zh for Chinese text, None otherwise. Japanese (kana)…, Map a BCP 47 tag to "hant" / "hans" (None when not a scripted Chinese tag)., Resolve preview language and direction; only letters count for inference., resolve_preview_locale(), TestChineseScriptInference

### Community 66 - "Community 66"
Cohesion: 0.23
Nodes (7): _derive_dark_palette(), _derive_light_palette(), Keep product brand tokens while deriving accessible dark surfaces., Keep the product colors and replace dark semantic surfaces with light ones., Pick the highest-ranked palette matching the resolved mode. Explicit light…, _select_palette_for_mode(), TestPaletteSelection

### Community 67 - "Community 67"
Cohesion: 0.17
Nodes (4): _parse(), _TagCollector, TestPreviewStructure, HTMLParser

### Community 68 - "Community 68"
Cohesion: 0.18
Nodes (7): CopilotPage(), INITIAL_MESSAGE, LOADING_MESSAGE, Message, STATUS_META, SUGGESTIONS, useSpeechController()

### Community 69 - "Community 69"
Cohesion: 0.24
Nodes (12): AssetsTab(), fmtINR(), fmtPct(), fmtShort(), LiabilitiesTab(), MutualFundsTab(), NetWorthHeader(), OverviewTab() (+4 more)

### Community 70 - "Community 70"
Cohesion: 0.24
Nodes (3): _run_search(), TestPreviewCli, TestPreviewEscaping

### Community 71 - "Community 71"
Cohesion: 0.20
Nodes (4): Canonical regression contracts for resilient UI text layouts., read_rows(), TestTextLayoutDataContracts, TestTextLayoutRetrieval

### Community 72 - "Community 72"
Cohesion: 0.31
Nodes (9): OTHER, Pebbles(), TINTS, tintsFor(), packPebbles(), Pebble, Share, spendShares() (+1 more)

### Community 73 - "Community 73"
Cohesion: 0.22
Nodes (7): ComparisonMonth, DashboardStore, ForecastMonth, InsightAlert, HistoryPoint, Range, @tanstack/react-query

### Community 74 - "Community 74"
Cohesion: 0.20
Nodes (11): Real-time investment sync, Universal net worth dashboard, Cron workers for prices and snapshots, Server architecture (NestJS 11), Strict DTO validation with nestjs-zod, WealthModule and DashboardModule, Background price and snapshot workers, Integer-cents precision accounting (+3 more)

### Community 75 - "Community 75"
Cohesion: 0.29
Nodes (5): AppController, Controller, Get, AppService, Injectable

### Community 76 - "Community 76"
Cohesion: 0.20
Nodes (10): devDependencies, babel-plugin-react-compiler, eslint, eslint-config-next, tailwindcss, @tailwindcss/postcss, @types/node, @types/react (+2 more)

### Community 77 - "Community 77"
Cohesion: 0.20
Nodes (3): DATA, mockData, recharts

### Community 78 - "Community 78"
Cohesion: 0.28
Nodes (3): Retrieve the form error-handling guidelines and keep generic queries on generic…, TestFormErrorHandling, ux_rows()

### Community 79 - "Community 79"
Cohesion: 0.22
Nodes (9): jest, collectCoverageFrom, coverageDirectory, moduleFileExtensions, rootDir, testEnvironment, testRegex, transform (+1 more)

### Community 80 - "Community 80"
Cohesion: 0.29
Nodes (7): format_output(), Reject flags that only apply to --design-system mode., Reject incompatible option combinations instead of silently ignoring flags., UI/UX Pro Max Search - BM25 search engine for UI/UX style guides Usage: python…, Format results for Claude consumption (token-optimized), _require_design_system(), validate_args()

### Community 82 - "Community 82"
Cohesion: 0.32
Nodes (8): Wealth page missing component modules, Privacy mode, Privacy mode store (isMasked), Page assembly and phone sections, The Daily You newspaper concept, Desktop front page mockup, Phone section pager mockup, Privacy-first design

### Community 84 - "Community 84"
Cohesion: 0.29
Nodes (7): Masked formatter signature mismatch on dashboard, Formatter, seeded sky and weather line, Seeded daily randomness (hashSeed, mulberry32), Seeded daily edition builder, Living sky and weather line, Honest daily edition randomness, Preview editions rotation (sample data)

### Community 85 - "Community 85"
Cohesion: 0.33
Nodes (6): AddAssetBody, AddLiabilityBody, ReqUser, HISTORY_RANGES, HistoryRange, LiabilityCategory

### Community 86 - "Community 86"
Cohesion: 0.40
Nodes (3): CatalogSummaryLineEndingsTest, _load_generator(), Simulate a Windows checkout: the recorded hashes must still validate.

### Community 89 - "Community 89"
Cohesion: 0.33
Nodes (6): scripts, build, dev, lint, start, test

### Community 90 - "Community 90"
Cohesion: 0.33
Nodes (4): Goal, INITIAL_GOALS, NewGoalInput, NOW

### Community 91 - "Community 91"
Cohesion: 0.33
Nodes (5): collection, compilerOptions, deleteOutDir, $schema, sourceRoot

### Community 95 - "Community 95"
Cohesion: 0.40
Nodes (5): fmtINRPrecise(), MiniNavChart(), StocksTab(), useDeleteStock(), useMFNavHistory()

### Community 96 - "Community 96"
Cohesion: 0.40
Nodes (5): Hero, odometer and ridges components, Ridges and auto-detected events, Wealth history route (GET /wealth/history), Odometer net worth, Ridge-line horizon

### Community 97 - "Community 97"
Cohesion: 0.40
Nodes (4): @eslint/js, eslint-plugin-prettier, globals, typescript-eslint

### Community 98 - "Community 98"
Cohesion: 0.40
Nodes (4): @nestjs/apollo, @nestjs/graphql, GqlModule, Module

### Community 101 - "Community 101"
Cohesion: 0.83
Nodes (4): Three-state AI avatar (idle, speaking, thinking), Avatar idle state image (Synthesis AI brand), Avatar speaking state image (purple pulse rings), Avatar thinking state image (holographic processing sphere)

### Community 103 - "Community 103"
Cohesion: 0.50
Nodes (4): daysUntil(), InsuranceTab(), useDeleteInsurance(), usePayPremium()

### Community 104 - "Community 104"
Cohesion: 0.67
Nodes (4): FinTrack premium dashboard screenshot, Dashboard layout: sidebar nav, KPI cards, portfolio treemap, FinTrack README banner (glassmorphism analytics collage), Dark glassmorphism analytics visual style

### Community 106 - "Community 106"
Cohesion: 0.50
Nodes (4): Engraved chart geometry, Life cover check and chart notes, Engraved net-worth chart, Life cover gap rule (do not use server gap)

### Community 107 - "Community 107"
Cohesion: 0.50
Nodes (4): Holding rows, filters and movers, Cash recognition rule, Holdings listings (Markets), No today or day-change wording

### Community 108 - "Community 108"
Cohesion: 0.50
Nodes (3): ./tsconfig.json, exclude, extends

### Community 109 - "Community 109"
Cohesion: 0.67
Nodes (3): File document icon (default asset, grey), Globe icon (default asset, grey), Browser window icon (default asset, grey)

### Community 110 - "Community 110"
Cohesion: 0.67
Nodes (3): Framer Motion variant type mismatch, Client architecture (Next.js 16), Technology stack

### Community 111 - "Community 111"
Cohesion: 0.67
Nodes (3): Self-driving insurance module, Self-driving automation, Insurance controller type-only import

### Community 112 - "Community 112"
Cohesion: 1.00
Nodes (3): Loan payoff maths (monthsToClear), Debt what-if slider, Phone debt what-if mockup

### Community 114 - "Community 114"
Cohesion: 0.67
Nodes (3): All-exceptions filter unknown error types, Second TypeScript error report, Third TypeScript error report

## Knowledge Gaps
- **430 isolated node(s):** `eslintConfig`, `nextConfig`, `name`, `version`, `private` (+425 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 867 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **24 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `@nestjs/common` connect `NestJS Backend Core` to `Community 98`, `Budget GraphQL Schema`, `Swagger and Zod Validation`, `Apollo and Cron Services`, `Community 75`, `Mutual Funds Module`, `Community 48`, `Community 85`, `Community 28`, `Community 63`?**
  _High betweenness centrality (0.090) - this node is a cross-community bridge._
- **Why does `framer-motion` connect `Community 20` to `Community 16`, `Community 17`, `Community 21`, `Community 29`, `Community 31`, `Community 33`, `Community 35`, `Community 37`, `Community 39`, `Community 42`, `Community 43`, `Community 46`, `Community 50`, `Community 52`, `Community 53`, `Community 57`, `Community 60`, `Community 61`, `Community 68`, `Community 72`, `Community 77`, `Community 102`?**
  _High betweenness centrality (0.074) - this node is a cross-community bridge._
- **Why does `react` connect `Community 20` to `Community 16`, `Community 17`, `Community 21`, `Community 29`, `Community 31`, `Community 33`, `Community 37`, `Community 39`, `Community 42`, `Community 43`, `Community 46`, `Community 50`, `Community 52`, `Community 53`, `Community 57`, `Community 61`, `Community 68`, `Community 72`, `Community 77`, `Community 90`?**
  _High betweenness centrality (0.054) - this node is a cross-community bridge._
- **Are the 43 inferred relationships involving `search()` (e.g. with `.generate()` and `._multi_domain_search()`) actually correct?**
  _`search()` has 43 INFERRED edges - model-reasoned connections that need verification._
- **Are the 37 inferred relationships involving `DesignSystemGenerator` (e.g. with `TestChineseTypographySelection` and `.setUpClass()`) actually correct?**
  _`DesignSystemGenerator` has 37 INFERRED edges - model-reasoned connections that need verification._
- **What connects `eslintConfig`, `nextConfig`, `name` to the rest of the system?**
  _430 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Wealth Page Tests` be split into smaller, more focused modules?**
  _Cohesion score 0.06586538461538462 - nodes in this community are weakly interconnected._