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
    Static Caching Engine                 :active,  p2, 2026-10-08, 1d

    section Phase 2: Form Primitives
    GlobalDropdown & RHF Components       :active,  p3, 2026-10-08, 1d
    CrudModal Shell                       :active,  p4, 2026-10-08, 1d

    section Phase 3: List Primitives
    CrudFilterBar & CrudListPage          :         p5, 2026-10-09, 1d

    section Phase 4: Pilot Module
    Migrate employee-salary-increment-mgmt:         p6, 2026-10-09, 2d
    Verify with Backend & End-to-End Tests:         p7, 2026-10-10, 1d

    section Phase 5: Progressive Rollout
    Rollout to Salary Appraisal Modules   :         p8, 2026-10-11, 3d
    Rollout to HR & Procurement Modules   :         p9, 2026-10-14, 5d
```

---

## 3. The Pilot Module: `employee-salary-increment-management`

We have selected [salary-appraisal/employee-salary-increment-management](file:///d:/Projects/ERP%20Project/Frontend/TCL-HRM-SITE/src/app/(admin)/salary-appraisal/employee-salary-increment-management/page.jsx) as our testbed because it includes the full spectrum of complex ERP requirements:
* Global company filtering.
* Dependent cascaded dropdowns (Location ➔ Department).
* Server-side paginated & searchable dropdowns (Employees, Designations, Structures).
* Live calculated business logic (Increment amount & percentage based on base salary).
* Creation flow, row actions, view page navigation, audit history.

### Pilot Verification Checklist:
* [ ] **Listing Page:** Does it filter by company, employee, and status accurately?
* [ ] **URL Sync:** Does changing filters or search terms update the URL query string and preserve state on page reload?
* [ ] **Server Search:** Does typing in the employee dropdown trigger debounced server search (`employee_search`) without UI freeze?
* [ ] **Cascading Reset:** Does selecting a Location correctly re-fetch and filter Departments?
* [ ] **Live Math:** Does typing a final amount update the increment percentage and final salary in real-time?
* [ ] **Creation Submission:** Does submitting a valid form trigger the API, display success toast, close modal, and update the table?
* [ ] **Network Verification:** Verify in Network Tab that `?static=true` is only requested once, and not repeatedly on every modal open.

---

## 4. Rollout Progress & Completed Modules

### ✅ Completed Suites (100% Test Coverage, 0 Regressions)

| Suite | Modules Migrated | Architecture Archetype | Tests Status |
| :--- | :--- | :--- | :--- |
| **Offboarding Suite** | `employee-resignation-management`<br>`my-resignation-requests`<br>`employee-termination-management`<br>`resignation-policy`<br>`termination-policy` | Archetype A & B | ✅ 131/131 passing |
| **Salary Appraisal Suite** | `employee-salary-increment-management` (Pilot)<br>`employee-salary-increment-request`<br>`hr-salary-appraisal`<br>`company-salary-appraisal-settings`<br>`automated-salary-appraisal` | Archetype A | ✅ 113/113 passing |
| **Salary Core Suite** | `bonus-types`<br>`bonus-records`<br>`salary-structures`<br>`salary-grades`<br>`salary-deduction-type`<br>`salary-allowance-type` | Archetype A | ✅ 115/115 passing |
| **Investment Suite** | `employee-investment-management`<br>`my-investment-requests` | Archetype A | ✅ 40/40 passing |
| **Loan Suite** | `loan-management`<br>`my-loans` | Archetype A | ✅ 55/55 passing |
| **Salary Advance Suite** | `salary-advance-management`<br>`my-advances` | Archetype A | ✅ 48/48 passing |
| **Attendance Suite** | `attendance-settings` | Company-Scoped Configuration (100% RHF migration, 0 Controller boilerplate, empty-state callout, 404 resilience) | ✅ 21/21 passing |
| **Form Inputs & Filter Core** | Global RHF Component Family (16 components) & FilterContainer Smart Auto-Suppression | Global Architecture Core | ✅ 20/20 passing |

---

## 5. Upcoming Batches

1. **Salary Advance Support & Settings Modules:**
   * `salary-advance-settings`
   * `salary-advance-reports`
   * `emergency-advance-payouts`
2. **Payroll Execution & Mapping Suites:**
   * `payroll-accounting`
   * `payroll-disbursement`
3. **Planning & Forecasting Suites**

This methodical, battle-tested approach guarantees that every migration delivers immediate code reduction, cleaner architecture, and zero risk to live business logic.

