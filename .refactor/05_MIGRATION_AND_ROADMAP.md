# 05. Migration Strategy & Rollout Roadmap

## 1. Core Migration Principles

To ensure complete safety and stability on this codebase:

1. **Zero Breaking Changes:**
   * Existing components, hooks (`useDependencyDropdowns`, `useFetchList`, `useRecordActions`), and legacy API files will remain completely operational and un-touched during foundation setup.
2. **Coexistence by Design:**
   * The new composable primitives (`@/core`, `apiFactory`, `dropdownRegistry`, `CrudListPage`, `CrudDetailsPage`, `CrudFormModal`, `CrudTabs`, `CrudSubTable`) coexist alongside existing code without conflicting.
3. **Progressive Adoption:**
   * Rather than a risky "big bang" rewrite of 200+ modules, we adopt the new architecture **module-by-module**.
   * Any new feature created adopts the new architecture immediately.
   * Existing modules are upgraded whenever they are touched for feature work or bug fixes.

---

## 2. Phased Rollout Roadmap

```mermaid
gantt
    title Refactoring Execution Timeline
    dateFormat  YYYY-MM-DD
    section Phase 1: Foundations
    API Factory & Dropdown Registry       :done,    p1, 2026-10-08, 1d
    Static Caching Engine                 :done,    p2, 2026-10-08, 1d

    section Phase 2: Form Primitives
    GlobalDropdown & RHF Components       :done,    p3, 2026-10-08, 1d
    CrudModal Shell & RHF Suite           :done,    p4, 2026-10-08, 1d

    section Phase 3: List & Details Primitives
    CrudFilterBar & CrudListPage          :done,    p5, 2026-10-09, 1d
    CrudDetailsPage, SubTable & Tabs      :done,    p5b, 2026-10-09, 1d

    section Phase 4: Pilot Module
    Migrate employee-salary-increment-mgmt:done,    p6, 2026-10-09, 2d
    Verify with Backend & Unit Test Suites:done,    p7, 2026-10-10, 1d

    section Phase 5: Progressive Rollout (Completed)
    Rollout to Salary Appraisal Modules   :done,    p8, 2026-10-11, 2d
    Rollout to Offboarding & Loan Modules :done,    p9, 2026-10-13, 3d
    Rollout to Salary Core & Investment   :done,    p10, 2026-10-15, 2d
    Rollout to Business Company & Fooding :done,    p11, 2026-10-18, 2d

    section Phase 6: Active Upcoming Rollout
    Attendance Execution & Workshifts     :active,  p12, 2026-10-20, 3d
    Leave Management & Encashment Suites  :         p13, 2026-10-23, 4d
    Payroll Execution & Accounting        :         p14, 2026-10-27, 5d
```

---

## 3. The Pilot Module: `employee-salary-increment-management`

We selected [salary-appraisal/employee-salary-increment-management](file:///d:/Projects/ERP%20Project/Frontend/TCL-HRM-SITE/src/app/(admin)/salary-appraisal/employee-salary-increment-management/page.jsx) as our testbed because it includes the full spectrum of complex ERP requirements:
* Global company filtering.
* Dependent cascaded dropdowns (Location ➔ Department).
* Server-side paginated & searchable dropdowns (Employees, Designations, Structures).
* Live calculated business logic (Increment amount & percentage based on base salary).
* Creation flow, row actions, view page navigation, audit history.

### Pilot Verification Checklist:
* [x] **Listing Page:** Filters by company, employee, and status accurately.
* [x] **URL Sync:** Changing filters or search terms updates URL query string and preserves state on page reload.
* [x] **Server Search:** Typing in employee dropdown triggers debounced server search (`employee_search`) without UI freeze.
* [x] **Cascading Reset:** Selecting a Location correctly re-fetches and filters Departments.
* [x] **Live Math:** Typing a final amount updates increment percentage and final salary in real-time.
* [x] **Creation Submission:** Submitting a valid form triggers the API, displays success toast, closes modal, and updates table.
* [x] **Network Verification:** Verified in Network Tab that `?static=true` is only requested once, and not repeatedly on every modal open.

---

## 4. Rollout Progress & Completed Modules

### ✅ Completed Suites (26 Modules, 100% Test Coverage, 0 Regressions)

| Suite | Modules Migrated | Architecture Archetype | Tests Status |
| :--- | :--- | :--- | :--- |
| **Offboarding Suite** | `employee-resignation-management`<br>`my-resignation-requests`<br>`employee-termination-management`<br>`resignation-policy`<br>`termination-policy` | Archetype A & B | ✅ 157/157 passing |
| **Salary Appraisal Suite** | `employee-salary-increment-management` (Pilot)<br>`employee-salary-increment-request`<br>`hr-salary-appraisal`<br>`company-salary-appraisal-settings`<br>`automated-salary-appraisal` | Archetype A | ✅ 135/135 passing |
| **Salary Core Suite** | `bonus-types`<br>`bonus-records`<br>`salary-structures`<br>`salary-grades`<br>`salary-deduction-type`<br>`salary-allowance-type` | Archetype A & B | ✅ 157/157 passing |
| **Investment Suite** | `employee-investment-management`<br>`my-investment-requests` | Archetype A | ✅ 58/58 passing |
| **Loan Suite** | `loan-management`<br>`my-loans` | Archetype A | ✅ 61/61 passing |
| **Salary Advance Suite** | `salary-advance-management`<br>`my-advances` | Archetype A | ✅ 52/52 passing |
| **Business Company Suite** | `company-group`<br>`industry` | Archetype A (Tabs & Sub-Tables) & Archetype B | ✅ 51/51 passing |
| **Mess Fooding Suite** | `mess-fooding-config` | Archetype B | ✅ 17/17 passing |
| **Attendance Suite** | `attendance-settings` | Company-Scoped Configuration (100% RHF migration, 0 Controller boilerplate, empty-state callout, 404 resilience) | ✅ 21/21 passing |
| **Form Inputs & Filter Core** | Global RHF Component Family (16 components) & FilterContainer Smart Auto-Suppression | Global Architecture Core | ✅ 20/20 passing |
| **Core Architecture & Primitives** | Master barrel (`@/core`), `httpClient`, `CrudListPage`, `CrudDetailsPage`, `CrudSubTable`, `CrudTabs`, `useRecordActions` | Core Engines | ✅ 250+ passing |

> **Total Module Tests:** 709/709 passing tests across 26 modules (in ~8 seconds).  
> **Total Project Tests:** 1,150+ passing tests across 54+ test suites.

---

## 5. Upcoming Batches

1. **Attendance Execution & Regularization Suites:**
   * `workshifts`
   * `record-attendance`
   * `manual-attendance`
   * `attendance-regularization-request`
   * `attendance-regularization`
   * `attendance-reports`
2. **Leave Management & Encashment Suites:**
   * `leave-policy`
   * `leave-signatory-layers`
   * `leave-balance`
   * `my-leave-requests`
   * `employee-leave-management`
   * `employee-encashment`
   * `hr-encashment`
   * `leave-reports`
3. **Payroll Execution & Disbursement Suites:**
   * `payroll-accounting`
   * `payroll-disbursement`
4. **Planning & Forecasting Suites:**
   * `resources`
   * `structure`
   * `templates`

This methodical, battle-tested approach guarantees that every migration delivers immediate code reduction, cleaner architecture, and zero risk to live business logic.

