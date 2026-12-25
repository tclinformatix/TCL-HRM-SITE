# System Architecture & Technical Specifications

Welcome to the enterprise frontend architecture documentation for the ERP / HRM portal. This directory provides the comprehensive blueprint of the system's core architecture, design patterns, and end-to-end data flows.

---

## 1. Architectural Vision & Core Pillars

The application is built on a composable, declarative **"Lego-brick" architecture** designed to transition legacy monoliths (~1,500–2,500 lines per module) into clean, declarative modules (~60–120 lines) with zero regressions, strict type contracts, and sub-second test execution.

```
┌────────────────────────────────────────────────────────────────────────┐
│ Layer 1: Foundation & Infrastructure                                   │
│ • httpClient.js (Silent token refresh, unopinionated HTTP verbs)       │
│ • TanStack Query v5 (Automatic caching, deduplication & invalidation)  │
│ • PermissionsStore & Features Registry (Single source of truth RBAC)   │
│ • Global Dropdown Registry (Backend /utils/ protocol & caching)        │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
┌───────────────────────────────────▼────────────────────────────────────┐
│ Layer 2: Master Single Source of Truth (`@/core`)                      │
│ • Unified barrel re-exporting containers, primitives, formatters       │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
┌───────────────────────────────────▼────────────────────────────────────┐
│ Layer 3: The 3-Config Standard & Validation Schemas                    │
│ • module.config.js (Feature keys, API paths, filter keys, columns)     │
│ • detail.config.js (Header metadata, stats, detail grid, actions)      │
│ • form.config.js / schemas (Zod validation schemas, grid layouts)      │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
┌───────────────────────────────────▼────────────────────────────────────┐
│ Layer 4: Universal CRUD Engines                                        │
│ • CrudListPage (Listing, smart filter bar, auto-wired tables)          │
│ • CrudDetailsPage (Details layout, canonical action resolver)          │
│ • CrudFormModal / CrudModal (Zero Controller boilerplate form engine)  │
│ • CrudSubTable (Dual engine, namespaced URL query protocol)            │
│ • CrudTabs (Non-destructive URL preservation, RBAC auto-redirect)      │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
┌───────────────────────────────────▼────────────────────────────────────┐
│ Layer 5: Business Modules (`src/app/(admin)/...`)                      │
│ • 26 migrated modules across 9 suites (Offboarding, Salary Appraisal, │
│   Salary Core, Investments, Loans, Salary Advances, Company, Fooding)  │
└────────────────────────────────────────────────────────────────────────┘
```

<details>
<summary>Click to view Mermaid Architecture diagram</summary>

```mermaid
graph TD
    subgraph L1["Layer 1: Foundation & Infrastructure"]
        HTTP["Unopinionated HTTP Client (httpClient.js)"]
        AUTH["Silent Token Refresh & Secure Token Manager"]
        RQ["TanStack Query Client (v5 Server State)"]
        PERM["Unified Permissions Store & Features Registry"]
        DROP["Global Dropdown Registry & Engine"]
    end

    subgraph L2["Layer 2: Master Single Source of Truth"]
        CORE["Unified Master Barrel (@/core)"]
    end

    subgraph L3["Layer 3: The 3-Config Standard & Schemas"]
        MCONF["module.config.js (Endpoints, RBAC, Filters, Columns)"]
        DCONF["detail.config.js (Header, Stats, Grid Sections, Actions)"]
        FCONF["form.config.js / schemas (Zod Validation & Layouts)"]
    end

    subgraph L4["Layer 4: Universal Engines"]
        LIST["CrudListPage & Filter Engine"]
        DET["CrudDetailsPage & Actions Resolver"]
        FORM["CrudFormModal & Standardized RHF Input Suite"]
        TAB["CrudTabs (Non-destructive URL Sync)"]
        SUB["CrudSubTable (Namespaced URL Protocol)"]
    end

    subgraph L5["Layer 5: Business Modules (src/app/(admin)/...)"]
        APP1["Offboarding Suite (Resignation, Termination, Policies)"]
        APP2["Salary Appraisal Suite (Increment Mgmt, Requests, Settings)"]
        APP3["Salary Core Suite (Structures, Grades, Bonus, Allowances)"]
        APP4["Investment & Loan Suites (Management & Requests)"]
        APP5["Company & Business Suite (Company Group, Industry)"]
    end

    L1 --> L2
    L2 --> L3
    L3 --> L4
    L4 --> L5
```
</details>

---

## 2. Directory Navigation

This architecture documentation is split into specialized modules:

| Document | Purpose | Key Topics |
| :--- | :--- | :--- |
| **[CORE_ARCHITECTURE.md](./CORE_ARCHITECTURE.md)** | **Core Architectural Blueprint** | Layer breakdown, Master Barrel (`@/core`), 3-Config standard, Archetype A vs Archetype B, design system tokens, and strict Zero Fallbacks principle. |
| **[DATA_FLOW.md](./DATA_FLOW.md)** | **End-to-End Data Flow & Lifecycles** | Sequence diagrams for page loading, URL-query sync, form mutations, server cache invalidation, workflow approvals, and silent token refresh. |
| **[COMPONENT_HIERARCHY.md](./COMPONENT_HIERARCHY.md)** | **Component Hierarchy & Composition** | Tree diagrams and structural composition for `CrudListPage`, `CrudDetailsPage`, `CrudModal`, `CrudTabs`, and the 16-component RHF suite. |

---

## 3. Key Architectural Metrics

| Metric | Legacy Codebase | Modern Core Architecture | Impact |
| :--- | :--- | :--- | :--- |
| **Code Volume per Module** | 1,500 – 2,500 lines | **60 – 150 lines** | **~90–95% reduction** |
| **Listing Controller (`page.jsx`)** | 250 – 400 lines | **25 – 45 lines** | Standardized via `CrudListPage` |
| **Modal Plumbing** | 300 – 500 lines manual state | **0 lines** (`CrudFormModal`) or clean `CrudModal` | Zero `<Controller>` boilerplate |
| **Details Controller (`[id]/page.jsx`)** | 300 – 500 lines | **25 – 35 lines** | Standardized via `CrudDetailsPage` |
| **State Synchronization** | Manual `fetchList` prop-drilling | **TanStack Query invalidations** | Zero prop-drilling |
| **Data Integrity** | Defensive guessing ladders (`record.name \|\| '—'`) | **Strict Zero Fallbacks** | Early bug capture, strict contracts |
| **Regression Safety** | 0 tests historically | **1,150+ automated unit & contract tests** | 100% green test suite in <8s |
