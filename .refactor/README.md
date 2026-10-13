# Architecture Refactor Initiative (.refactor)

## Branch: `refactor/core-architecture`

### 1. Vision & Purpose
This folder contains the complete architectural blueprints, design specifications, and implementation plans for refactoring the frontend codebase.

The goal is to transition from **imperative, repetitive, copy-pasted module code (~1,500–2,500 lines per module)** to a **composable, declarative "Lego-brick" system (~150–200 lines per module)** following the **DRY (Don't Repeat Yourself)** principle.

---

### 2. Core Architectural Pillars

```
┌────────────────────────────────────────────────────────────────────────┐
│ 1. Unified Feature Registry & Permission Store                         │
│    (07_UNIFIED_PERMISSIONS_AND_NAVIGATION_STORE.md)                    │
│    - One single store for Sidebar Menu, Page Search, and Page RBAC     │
│    - PageSearch shrinks from 2,576 lines down to 60 lines!             │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
┌───────────────────────────────────▼────────────────────────────────────┐
│ 2. Module Config & DRY Descriptors (06_MODULE_CONFIG_...md)            │
│    - One module.config.js per module                                   │
│    - Eliminates duplicate feature strings, action keys, & search keys  │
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
│ 5. Forms/Inputs  │       │ 6. Listing Pages │       │ 7. Details Pages │
│ (03_FORMS_...md) │       │ (04_LISTING_..md)│       │ (08_DETAILS_..md)│
│ (09_INPUTS_...md)│       │ CrudFilterBar    │       │ isActionAvailable│
│ Unified RHF suite│       │ keepPreviousData │       │ 3-tier fallback  │
└──────────────────┘       └──────────────────┘       └──────────────────┘
```

---

### 3. Planning Documents Directory

| Document | Topic | Key Benefit |
|---|---|---|
| [ARCHITECTURE_BENEFITS.md](./ARCHITECTURE_BENEFITS.md) | **Architecture Transformation & Benefits Guide** | Full breakdown of architectural evolution, Archetypes A & B, domain separation, and quantitative comparison |
| [MODULE_REFACTORING_SPECIFICATION.md](./MODULE_REFACTORING_SPECIFICATION.md) | **Module Refactoring Specification & Blueprint** | Practical step-by-step implementation guide for every refactored module |
| [17_DEVELOPER_GUIDE_AND_MAINTENANCE_CHEATSHEET.md](./17_DEVELOPER_GUIDE_AND_MAINTENANCE_CHEATSHEET.md) | **Developer Migration & Maintenance Guide** (How-To Cookbooks, Canonical Templates, Golden Rules) | Definitive step-by-step practical manual for developers modifying or creating modules |
| [14_MASTER_IMPLEMENTATION_PLAN.md](./14_MASTER_IMPLEMENTATION_PLAN.md) | **Master Execution Roadmap** (4 Milestones, Step-by-Step Checklist, Pilot Test Protocol) | Definitive sequential execution guide from foundation to pilot module verification |
| [15_TESTING_STRATEGY_AND_PLAN.md](./15_TESTING_STRATEGY_AND_PLAN.md) | **Testing Strategy & Plan** (Vitest Unit Tests + Playwright Smoke Tests) | Fixes Vitest jsdom config; verifies core primitives & schemas with zero regressions |
| [16_GENERALIZED_TESTING_ARCHITECTURE.md](./16_GENERALIZED_TESTING_ARCHITECTURE.md) | **Generalized CRUD TestKit** (`testModuleConfig`, `testCrudApi`, `testZodSchema`) | Enables testing any CRUD module in 30 lines of code; eliminates repetitive test mocks |
| [13_SCHEMA_VALIDATION_ZOD.md](./13_SCHEMA_VALIDATION_ZOD.md) | Standardized schema validation using Zod with `react-hook-form` and `@hookform/resolvers/zod` | Eliminates 40 lines of manual `if(!val) showToast()` soup; provides inline errors and type inference |
| [12_DESIGN_SYSTEM_AND_THEME_STANDARDS.md](./12_DESIGN_SYSTEM_AND_THEME_STANDARDS.md) | Universal design system tokens, Dark Mode compliance, and 5 canonical layout components | Prevents visual theme drift; guarantees dark mode compatibility across all new modules |
| [09_REUSABLE_FORM_INPUTS_DESIGN_SYSTEM.md](./09_REUSABLE_FORM_INPUTS_DESIGN_SYSTEM.md) | Standardized 16-component RHF form family (Zero Controller boilerplate, auto FormProvider binding, wheel guards, single-company auto-hide) | 100% eliminates manual Controller boilerplate; guarantees uniform styles & inline validation |
| [10_TABBED_DESIGNS_ARCHITECTURE.md](./10_TABBED_DESIGNS_ARCHITECTURE.md) | Declarative tabbed layouts (`<CardTabsView />`, `<FilterTabs />`, `<FormTabs />`) | Eliminates ternary soup, enforces RBAC tab guards, enables lazy data loading |
| [11_PAGINATED_TABLES_AND_SUB_TABLES.md](./11_PAGINATED_TABLES_AND_SUB_TABLES.md) | Universal `<SubTable />` component for details pages, tabs, and modals | Eliminates 120 lines of pagination boilerplate; supports server and client modes with URL isolation |
| [08_DETAILS_PAGE_ARCHITECTURE.md](./08_DETAILS_PAGE_ARCHITECTURE.md) | Details page rendering, `can_edit`/`can_delete` 3-tier resolution, and composable layout | Solves complex details rendering; replaces 1,500-line `DetailsActionsRenderer` with pure resolver |
| [07_UNIFIED_PERMISSIONS_AND_NAVIGATION_STORE.md](./07_UNIFIED_PERMISSIONS_AND_NAVIGATION_STORE.md) | Single Feature Registry & Unified Permission Store for Sidebar, Page Search, and RBAC | Shrinks `PageSearch.jsx` from 2,576 lines to 60 lines; eliminates duplicate permission queries |
| [06_MODULE_CONFIG_AND_PERMISSIONS_DRY.md](./06_MODULE_CONFIG_AND_PERMISSIONS_DRY.md) | Centralized `module.config.js` descriptor | Eliminates hardcoded feature strings, actions, and search placeholders |
| [01_DROPDOWN_AND_UTILS_SYSTEM.md](./01_DROPDOWN_AND_UTILS_SYSTEM.md) | Dropdown Registry, backend `/utils/` protocol, TanStack Query caching, cascading dependencies | Centralizes formatting, search, and pagination rules in 1 place |
| [02_API_LAYER_AND_CRUD_FACTORY.md](./02_API_LAYER_AND_CRUD_FACTORY.md) | Unopinionated HTTP client (handling diverse endpoints), silent token refresh, TanStack Query keys | Supports non-standard endpoints with transparent token refresh |
| [03_FORMS_AND_MODALS.md](./03_FORMS_AND_MODALS.md) | Standardized form modals, `react-hook-form` schemas, `useMutation` invalidation | Cuts modal code by 80%; eliminates prop-drilling `fetchList` |
| [04_LISTING_PAGES_AND_FILTERS.md](./04_LISTING_PAGES_AND_FILTERS.md) | Declarative filter bar, `useQuery` listing with `keepPreviousData`, smart table integration | Reduces 350-line pages down to 25–30 lines with zero flicker |
| [05_MIGRATION_AND_ROADMAP.md](./05_MIGRATION_AND_ROADMAP.md) | Step-by-step rollout plan, pilot module verification, backward compatibility strategy | Zero breaking changes to existing working modules |
