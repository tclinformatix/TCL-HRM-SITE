# HRM Architecture-Wise Finalization Roadmap (6 Phases — Remaining 23 Modules)

> **STATUS:** **COMPLETE — All 6 HRM Phases Signed Off (`6 / 6 ✅ Done`)**  
> **BASELINE:** **100% of ERP** (`37 / 37` phases across all 11 ERP domains), **100% of Platform/Auth** (`permissions`, `settings`, `notifications`, `profile`, `dashboards`, `(other)/auth`), and **100% of HRM** (`90 / 90` modules across all 13 HRM domains) are fully standardized on `@/core` with **zero** remaining legacy files or deprecated hooks.  
> **COMPANION GUIDES:**
> - [MODULE_REFACTORING_GUIDE.md](./MODULE_REFACTORING_GUIDE.md) — Single Source of Truth for all 8 `@/core` Architectures (A–H), Living Catalog, and global setup synchronization rules.
> - [ERP_REFACTORING_PHASED_ROADMAP.md](./ERP_REFACTORING_PHASED_ROADMAP.md) — Completed 37-phase ERP + Platform roadmap (`37 / 37 ✅ Done`).

---

## Working Cadence (One Phase at a Time — Developer + SQA Sign-Off Loop)

Every phase follows the same disciplined single-phase loop established in the ERP roadmap:
1. **Automated Gate:** `npx vitest run` + architecture guard + batched ESLint (`--max-warnings=0`) + `npx tsc --noEmit` + `npm run build` pass with zero errors.
2. **Developer Check:** Developer reviews the diff and verifies every touched HRM API call (`BaseURL` / port 8000 via `http` from `@/core`) in Browser DevTools.
3. **SQA Handoff:** Developer hands the phase's exact route & flow scope to SQA for manual testing.
4. **Phase Lock:** Once signed off, the phase's modules are locked into `src/__tests__/erpArchitectureGuard.test.js` (or unified `architectureGuard`) and the next phase begins.

---

## Architecture-Wise Classification of All 23 Remaining HRM Modules

Zero new `@/core` engines are required — every remaining HRM module maps cleanly onto the existing **8 Single-Source-of-Truth Architectures (A–H)** plus a Dead/Superseded Route Triage step:

| Architecture | Target `@/core` Engine | Modules (23 dirs) | Key Standardization Work |
|---|---|---|---|
| **Triage — Dead / Superseded Routes** *(4 routes)* | Verify zero live links / backend `Feature` keys, then retire *(or keep thin redirect if a live Feature key exists)* | `payroll/pay-period-prev`, `payroll/payment-method-management`, `employees/employee-loan-request`, `employees/employee-salary-advance-request` | All 4 are `menu=false`, `registry=false` and superseded by `payroll/pay-period`, `loan/*`, and `salary/*`. Retiring them eliminates the oldest `PageAccessGuard`, `useFetchList`, `useCompanyFilter`, raw `fetch()`, and `<Modal>` code. |
| **Arch A — Full Lifecycle CRUD** *(7 modules / 8 dirs)* | `CrudListPage`, `CrudDetailsPage`, `CrudTabTable`, `RHFMultiSelectDropdown`, `RHFCompanyField`, `RHFDropdown` | `employees/employee-list` + `employees/[employeeId]`, `business-company/company`, `business-company/company-department`, `business-company/designation`, `mess-fooding/mess-fooding-management`, `salary/emergency-advance-payouts`, `payroll/payroll-run-management` | Swap remaining `SearchableCheckboxList` → `RHFMultiSelectDropdown`, `CompanyFilter` → `RHFCompanyField` / `GlobalDropdown`, `react-hot-toast` → `showToast`, `useDependencyDropdowns` → `RHFDropdown`, and any raw `fetch()` → `http`. |
| **Arch B — Master Data / Modal CRUD** *(5 modules)* | `CrudListPage` (`isNavigation={false}`), `CrudFormModal`, `CrudDetailModal`, `WorkflowActionModal`, `http` | `payroll/payroll-signatory`, `payroll/payroll-approval`, `payroll/payroll-record-management`, `payroll/payroll-groups`, `attendance/manual-attendance` | Rewrite `payroll-signatory` & `payroll-approval` off `PageAccessGuard` + raw `fetch()` + `<Modal>` onto `CrudListPage` + `http` + `featuresRegistry`; replace raw `<Modal>` in `payroll-record-management`; swap `SearchableCheckboxList` → `RHFMultiSelectDropdown` in `payroll-groups` & `manual-attendance`. |
| **Arch E — Multi-Tab Workspace Hub** *(1 module)* | `CrudWorkspaceHub` + `useWorkspaceScope` | `loan/loan-calculator` | Replace manual `CrudTabs` + `CompanyFilter` shell with `CrudWorkspaceHub` (`companyScope`). |
| **Arch F — Company-Singleton Configuration** *(2 modules)* | `CrudConfigPage` + `useCrudConfig` | `attendance/attendance-settings`, `payroll/payroll-settings` | Consolidate onto `CrudConfigPage` (using `extraTabs` for `payroll-settings`), removing `CompanyFilter` and manual config shells. |
| **Arch H — Specialized Interactive Workbenches & Wizards** *(3 modules)* | `CrudWorkbenchPage`, `AppModal`/`CrudModal`, `RHFTextInput`, `RHFTextarea`, `RHFDropdown`, `RHFCompanyField` | `employees/add-employee` *(onboarding wizard)*, `core-hr/generate-documents` *(document generator)*, `payroll/bank-advice-templates` *(template studio)* | Migrate `add-employee` off `TextFormInput`/`TextAreaFormInput`/`CompanyFilter`/`useDependencyDropdowns`; migrate `generate-documents` off raw `<Modal>` + `CompanyFilter` + raw `fetch()`; replace `CompanyFilter` in `bank-advice-templates`. |

*(Architectures **C**, **D**, and **G** have `0` remaining HRM modules — all HRM report hubs and hierarchy screens are already clean.)*

---

## Phased Execution Plan (6 Phases)

| Phase | Architecture Focus | Exact Deliverables | Developer API & Codebase Check | SQA Handoff Scope | Status |
|---|---|---|---|---|---|
| **HRM Phase 1** | **Triage + Arch B (Payroll Core)** *(7 routes)* | 1. Verify zero live menu/deep links & backend `Feature` dependencies for `payroll/pay-period-prev`, `payroll/payment-method-management`, `employees/employee-loan-request`, `employees/employee-salary-advance-request`; delete dead routes (or keep guarded redirects if live Feature keys exist).<br>2. Register & refactor `payroll/payroll-signatory` and `payroll/payroll-approval` onto Arch B (`CrudListPage` + `CrudFormModal`/`WorkflowActionModal` + `http` + `featuresRegistry`).<br>3. Replace raw `<Modal>` & raw `fetch()` in `payroll/payroll-record-management` with `AppModal`/`CrudModal` + `http`. | Verify `/api/service_payroll/*` signatory, approval, and payroll record endpoints via `http`; verify `npm run build` has zero broken links to retired routes. | Manual CRUD & workflow testing on Payroll Signatory, Payroll Approval, and Payroll Record Management; confirm Loan & Salary Advance menu links work cleanly. | ✅ Done |
| **HRM Phase 2** | **Arch A (Payroll Run) + Arch B Swaps** *(3 modules)* | 1. Clean `payroll/payroll-run-management`: replace `react-hot-toast` → `showToast`, `SearchableCheckboxList` → `RHFMultiSelectDropdown`, `useDependencyDropdowns` → `RHFDropdown`, and any raw `fetch()` → `http`.<br>2. Clean `payroll/payroll-groups` & `attendance/manual-attendance`: replace `SearchableCheckboxList` → `RHFMultiSelectDropdown` and any raw `fetch()` → `http`. | Verify Payroll Run creation/detail/recalculation/disbursement tabs, Payroll Group member assignment, and Manual Attendance bulk entry APIs. | Manual E2E check of Payroll Run Management, Payroll Groups, and Manual Attendance. | ✅ Done |
| **HRM Phase 3** | **Arch F (Settings) & Arch E (Calculator)** *(3 modules)* | 1. Migrate `attendance/attendance-settings` onto `CrudConfigPage` (Arch F).<br>2. Migrate `payroll/payroll-settings` onto `CrudConfigPage` with `extraTabs` (Arch F).<br>3. Migrate `loan/loan-calculator` onto `CrudWorkspaceHub` (`companyScope`, Arch E). | Verify Attendance Settings & Payroll Settings load/edit/save/history (`http`) and Loan Calculator EMI / eligibility / settlement tabs across company switches. | Full manual check of Attendance Settings, Payroll Settings, and Loan Calculator. | ✅ Done |
| **HRM Phase 4** | **Arch A — Organization, Employees & Borrowing Swaps** *(6 modules / 7 dirs)* | 1. `business-company/company`, `company-department`, `designation`: replace `SearchableCheckboxList` → `RHFMultiSelectDropdown`, `CompanyFilter` → `GlobalDropdown`/`RHFCompanyField`, raw `fetch()` → `http`.<br>2. `employees/employee-list` + `employees/[employeeId]`: replace `SearchableCheckboxList`, `CompanyFilter`, `useDependencyDropdowns`, raw `fetch()`.<br>3. `mess-fooding/mess-fooding-management` & `salary/emergency-advance-payouts`: replace `CompanyFilter` & raw `fetch()` → `http`. | Verify Company/Department/Designation assign modals, Employee list/profile detail edits & exports, Mess Fooding tabs, and Emergency Advance Payout flows. | Manual regression of Company, Department, Designation, Employee List/Profile, Mess Fooding Management, and Emergency Advance Payouts. | ✅ Done |
| **HRM Phase 5** | **Arch H — Specialized Wizards & Workbenches** *(3 modules)* | 1. `employees/add-employee`: migrate all onboarding wizard steps off `TextFormInput`, `TextAreaFormInput`, `CompanyFilter`, and `useDependencyDropdowns` onto `@/core` `RHFTextInput`, `RHFTextarea`, `RHFCompanyField`, `RHFDropdown`.<br>2. `core-hr/generate-documents`: migrate onto `CrudWorkbenchPage` / `AppModal` + `http`, removing raw `<Modal>`, `CompanyFilter`, and raw `fetch()`.<br>3. `payroll/bank-advice-templates`: replace `CompanyFilter` with `GlobalDropdown`/`CrudWorkbenchPage`. | Verify full Add Employee wizard submission (all steps + validation + file uploads), Generate Documents preview/PDF/template actions, and Bank Advice Template CRUD/preview. | Full manual E2E of Add Employee onboarding wizard, Generate Documents, and Bank Advice Templates. | ✅ Done |
| **HRM Phase 6** | **Complete `src/legacy/` Purge, Planning Hook Retirement & 100% Full-App Guard** | 1. Migrated all 23 remaining legacy callers across core/shared components (`FilterContainer`, `CrudFilterBar`, `CrudFilterPanel`, `ModuleSettingsPage`, `ScopeBar`, `BulkAssignEmployeesModal`, `ReportFilterPanel`, `useCrudList`), final 6 HRM stragglers, `permissions/`, and `procurement-management/` onto `@/core`.<br>2. Added `@/core` `useWorkspaceList`, migrated all 61 `planning-forecasting/` callers off `useFetchList`, `useDependencyDropdowns`, and `useModuleFilters` onto `useWorkspaceList`, `GlobalDropdown`, `RHFDropdown`, and `useDropdownSource`, and extracted Next.js `page.jsx` named exports into `config/tabs.config.js` so standalone `npx tsc --noEmit` exits `0` on warm `.next/types`.<br>3. Permanently deleted `src/legacy/` plus all 13 retired legacy shims/guards/hooks (`CompanyFilter`, `SearchableCheckboxList`, `TextFormInput`, `TextAreaFormInput`, `RHFCompanyFilter`, `useCompanyFilter`, `PageAccessGuard`, `ModuleStateGuard`, `useFetchList`, `useDependencyDropdowns`, `useModuleFilters`, `useUrlParamSync`, `dropdownConfigs`).<br>4. Locked **100% of HRM (13 domains) + ERP (11 domains) + Platform** in `src/__tests__/erpArchitectureGuard.test.js` with zero legacy exceptions, synced [MODULE_REFACTORING_GUIDE.md](./MODULE_REFACTORING_GUIDE.md), and passed full-repo Vitest + ESLint + `npm run build` + standalone `npx tsc --noEmit`. | Zero legacy components or deprecated hooks anywhere in `src/`, full `npx vitest run`, batched ESLint (`--max-warnings=0`), `npm run build`, and standalone `npx tsc --noEmit`. | Final cross-HRM + ERP smoke test across Auth, Employee Onboarding, Attendance, Payroll, Loan/Salary Advance, Core HR, Permissions, Procurement modals, and Planning-Forecasting Construction/Workspace tabs. | ✅ Done |

---

## Final Legacy Purge Summary (Signed Off — 100% Zero Exceptions)

All legacy files and retired proxy/guard/hook shims have been permanently deleted and locked out repo-wide via `src/__tests__/erpArchitectureGuard.test.js`:
- **Permanently Deleted:**
  - Entire `src/legacy/` directory (`README.md` + all 9 legacy component/hook files)
  - `src/components/ui/CompanyFilter.jsx` → replaced by `@/core` `GlobalDropdown` / `RHFCompanyField` / `UniversalSearchableDropdown`
  - `src/components/form/SearchableCheckboxList.jsx` → replaced by `@/core` `UniversalMultiSelectDropdown` / `RHFMultiSelectDropdown`
  - `src/components/form/TextFormInput.jsx` → replaced by `@/core` `RHFTextInput` / `RHFDatePicker`
  - `src/components/form/TextAreaFormInput.jsx` → replaced by `@/core` `RHFTextarea`
  - `src/components/form/rhf/RHFCompanyFilter.jsx` *(plus barrel exports removed from `@/core` and `@/components/form/rhf`)* → replaced by `@/core` `RHFCompanyField` / `GlobalDropdown`
  - `src/hooks/useCompanyFilter.js` *(list company bootstrapper inlined into `src/core/hooks/useCrudList.js`)*
  - `src/components/guards/PageAccessGuard.jsx` & `src/components/guards/ModuleStateGuard.jsx` → replaced by `@/core` `ModuleGuard`
  - `src/hooks/useFetchList.js`, `src/hooks/useModuleFilters.js`, `src/hooks/useUrlParamSync.js` → replaced across all `planning-forecasting/` hubs by `@/core` `useWorkspaceList` (TanStack Query + `useUrlFilter`)
  - `src/hooks/useDependencyDropdowns.js` & `src/utils/dropdownConfigs.js` → replaced across all `planning-forecasting/` tabs/modals by `@/core` `GlobalDropdown`, `RHFDropdown`, and `useDropdownSource`
