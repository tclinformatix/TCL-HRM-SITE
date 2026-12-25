# Architecture Refactor Initiative (.refactor)

## Branch: `refactor/core-architecture`

### 1. Vision & Purpose
This folder contains the complete architectural blueprints, design specifications, and implementation plans for refactoring the frontend codebase.

The goal is to transition from **imperative, repetitive, copy-pasted module code (~1,500–2,500 lines per module)** to a **composable, declarative "Lego-brick" system (~60–120 lines per module)** following the **DRY (Don't Repeat Yourself)** principle and **Strict Contract Enforcement (Zero Arbitrary Fallbacks)**.

---

### 2. Core Architectural Pillars

```
┌────────────────────────────────────────────────────────────────────────┐
│ 1. Unified Master Barrel: Single Source of Truth (`@/core`)            │
│    - One single import source for all Core components, hooks, & utils  │
│    - Re-exports formatters, UI primitives, CRUD containers & engines   │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
┌───────────────────────────────────▼────────────────────────────────────┐
│ 2. The 3-Config Standard + Tab Structure (06_MODULE_CONFIG_...md)      │
│    - module.config.js  (Feature keys, API paths, filters, columns)     │
│    - detail.config.js  (Header metadata, stats, detail grid, actions)  │
│    - form.config.js    (Zod schema, grid layouts, options resolvers)   │
│    - tabs/ subfolders  (Dedicated tab modules with archetype hooks)    │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
┌───────────────────────────────────▼────────────────────────────────────┐
│ 3. Flexible HTTP Client & TanStack Query (02_API_LAYER_...md)          │
│    - Unopinionated httpClient (flexible paths, silent token refresh)   │
│    - TanStack Query v5 for server state, deduplication, & invalidation │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
┌───────────────────────────────────▼────────────────────────────────────┐
│ 4. Dropdown & Backend Utils Engine (01_DROPDOWN_AND_UTILS_SYSTEM.md)   │
│    - Single source of truth: Global Dropdown Registry                  │
│    - Static data cached globally via TanStack Query (staleTime: Inf)   │
│    - Server search & pagination with zero UI freeze                    │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
         ┌──────────────────────────┼──────────────────────────┐
         ▼                          ▼                          ▼
┌──────────────────┐       ┌──────────────────┐       ┌──────────────────┐
│ 5. Universal     │       │ 6. Universal     │       │ 7. Universal     │
│ Form Engine      │       │ Listing & Tables │       │ Details & Tabs   │
│ (03_FORMS_...md) │       │ (04_LISTING_..md)│       │ (08_DETAILS_..md)│
│ (09_INPUTS_...md)│       │ (11_TABLES_...md)│       │ (10_TABS_...md)  │
│ - CrudFormModal  │       │ - CrudListPage   │       │ - CrudDetailsPage│
│ - CrudFormCard   │       │ - CrudSubTable   │       │ - CrudTabs       │
│ - Zero modal JSX │       │ - URL namespace  │       │ - Non-destruct URL│
└──────────────────┘       └──────────────────┘       └──────────────────┘
```

---

### 3. Planning Documents Directory

| Document | Topic | Key Benefit |
|---|---|---|
| [ARCHITECTURE_BENEFITS.md](./ARCHITECTURE_BENEFITS.md) | **Architecture Transformation & Benefits Guide** | Full breakdown of architectural evolution, 3-Config system, domain separation, and quantitative comparison |
| [MODULE_REFACTORING_SPECIFICATION.md](./MODULE_REFACTORING_SPECIFICATION.md) | **Module Refactoring Specification & Blueprint** | Practical step-by-step implementation guide for every refactored module |
| [17_DEVELOPER_GUIDE_AND_MAINTENANCE_CHEATSHEET.md](./17_DEVELOPER_GUIDE_AND_MAINTENANCE_CHEATSHEET.md) | **Developer Migration & Maintenance Guide** (How-To Cookbooks, Canonical Templates, Golden Rules) | Definitive step-by-step practical manual for developers modifying or creating modules |
| [14_MASTER_IMPLEMENTATION_PLAN.md](./14_MASTER_IMPLEMENTATION_PLAN.md) | **Master Execution Roadmap** (4 Milestones, Step-by-Step Checklist, Pilot Test Protocol) | Definitive sequential execution guide from foundation to pilot module verification |
| [15_TESTING_STRATEGY_AND_PLAN.md](./15_TESTING_STRATEGY_AND_PLAN.md) | **Testing Strategy & Plan** (Vitest Unit Tests + Playwright Smoke Tests) | Verifies core primitives, schemas, sub-tables, and tabs with zero regressions |
| [16_GENERALIZED_TESTING_ARCHITECTURE.md](./16_GENERALIZED_TESTING_ARCHITECTURE.md) | **Generalized CRUD TestKit** (`testModuleConfig`, `testCrudApi`, `testZodSchema`, Dedicated Modals Contract) | Enables testing any CRUD module in 30 lines of code; 709 module tests passing across 26 modules |
| [13_SCHEMA_VALIDATION_ZOD.md](./13_SCHEMA_VALIDATION_ZOD.md) | Standardized schema validation using Zod with `react-hook-form` and `@hookform/resolvers/zod` | Eliminates manual toast soups; powers declarative form schemas in `form.config.js` |
| [12_DESIGN_SYSTEM_AND_THEME_STANDARDS.md](./12_DESIGN_SYSTEM_AND_THEME_STANDARDS.md) | Universal design system tokens, Dark Mode compliance, and canonical layout components | Prevents visual theme drift; guarantees dark mode compatibility across all new modules |
| [11_PAGINATED_TABLES_AND_SUB_TABLES.md](./11_PAGINATED_TABLES_AND_SUB_TABLES.md) | Universal `<CrudSubTable />` and `useSubTableState` engine | URL parameter isolation (`${tableKey}_page`), dedicated hook convention, zero inline column boilerplate |
| [10_TABBED_DESIGNS_ARCHITECTURE.md](./10_TABBED_DESIGNS_ARCHITECTURE.md) | Universal `<CrudTabs />` and `useTabNavigation` engine | Non-destructive URL sync, RBAC auto-fallback redirect, per-tab `headerActions`, and `tabs/[tabKey]/` architecture |
| [09_REUSABLE_FORM_INPUTS_DESIGN_SYSTEM.md](./09_REUSABLE_FORM_INPUTS_DESIGN_SYSTEM.md) | Standardized 16-component RHF form family (Zero Controller boilerplate, auto FormProvider binding) | 100% eliminates manual Controller boilerplate; powers universal FormFieldRenderer |
| [08_DETAILS_PAGE_ARCHITECTURE.md](./08_DETAILS_PAGE_ARCHITECTURE.md) | Universal `<CrudDetailsPage />`, `detail.config.js`, and declarative action resolver | Replaces 1,500-line `DetailsActionsRenderer` with pure resolver and 30-line container |
| [07_UNIFIED_PERMISSIONS_AND_NAVIGATION_STORE.md](./07_UNIFIED_PERMISSIONS_AND_NAVIGATION_STORE.md) | Single Feature Registry & Unified Permission Store for Sidebar, Page Search, and RBAC | Shrinks `PageSearch.jsx` from 2,576 lines to 60 lines; eliminates duplicate permission queries |
| [06_MODULE_CONFIG_AND_PERMISSIONS_DRY.md](./06_MODULE_CONFIG_AND_PERMISSIONS_DRY.md) | Centralized 3-Config Standard (`module.config`, `detail.config`, `form.config`) | Eliminates hardcoded feature strings, actions, and repetitive schemas across files |
| [04_LISTING_PAGES_AND_FILTERS.md](./04_LISTING_PAGES_AND_FILTERS.md) | Universal `<CrudListPage />`, declarative filter bar, and TanStack Query integration | Reduces 350-line pages down to 20–30 lines with zero flicker and built-in modal wiring |
| [03_FORMS_AND_MODALS.md](./03_FORMS_AND_MODALS.md) | Universal Form Engine (`<CrudFormModal />`, `<CrudFormCard />`) | 100% eliminates separate modal JSX files; fully config-driven modal forms |
| [02_API_LAYER_AND_CRUD_FACTORY.md](./02_API_LAYER_AND_CRUD_FACTORY.md) | Unopinionated HTTP client, silent token refresh, TanStack Query keys | Supports non-standard endpoints with transparent token refresh |
| [01_DROPDOWN_AND_UTILS_SYSTEM.md](./01_DROPDOWN_AND_UTILS_SYSTEM.md) | Dropdown Registry, backend `/utils/` protocol, TanStack Query caching, cascading dependencies | Centralizes formatting, search, and pagination rules in 1 place |
| [05_MIGRATION_AND_ROADMAP.md](./05_MIGRATION_AND_ROADMAP.md) | **Migration & Rollout Roadmap** (26 Migrated Modules, 9 Suites, Phased Roadmap) | Zero breaking changes; tracks progressive adoption and 100% test coverage across 26 modules |
