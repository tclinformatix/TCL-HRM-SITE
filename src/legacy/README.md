# Legacy & Superseded Code Inventory

This directory holds legacy files being phased out during the architectural simplification.
Once all modules are refactored to consume the new system from `@/core`, everything in this directory (and their corresponding deprecation proxy files) will be permanently deleted.

---

## 1. Legacy Components (`src/legacy/components/`)

| Legacy File | Replaced by in `@/core` | Removal Condition |
| :--- | :--- | :--- |
| `SearchableCheckboxList.jsx` | `RHFMultiSelectDropdown` | Once all employee/multi-select modals are migrated |
| `RHFCompanyFilter.jsx` | `RHFDropdown` (`type="company"`, `autoSelectSingle`) | Once all create/edit modals use standard RHFDropdown |
| `CompanyFilter.jsx` | `CrudFilterBar` | Once all table listing pages use CrudFilterBar |
| `CompanySelector.jsx` | `CrudFilterBar` | Once all table listing pages use CrudFilterBar |
| `SearchableFilterDropdown.jsx` | `CrudFilterBar` + `DROPDOWN_REGISTRY` | Once table filters are fully unified |
| `SearchableDropdown.jsx` | `RHFDropdown` / `RHFSearchableDropdown` | Once non-RHF legacy forms are migrated |
| `TextFormInput.jsx` | `RHFTextInput` | Once non-RHF legacy forms are migrated |
| `TextAreaFormInput.jsx` | `RHFTextarea` | Once non-RHF legacy forms are migrated |

---

## 2. Legacy Hooks (`src/legacy/hooks/`)

| Legacy File | Replaced by in `@/core` | Removal Condition |
| :--- | :--- | :--- |
| `useFetchList.js` | `useCrudList` | Once all listing pages consume `useCrudList` |
| `useModuleFilters.js` | `useCrudList` | Once all listing pages consume `useCrudList` |
| `useDependencyDropdowns.js` | `RHFDropdown` (`resetFieldsOnChange`, `dependencies`) | Once dependent forms use declarative RHFDropdown |
| `useCompanyFilter.js` | `useCrudList` (for tables) & `useCompanySolver` (for forms) | Once all pages and modals are migrated |

---

## 3. Superseded Dashboard Pages (.bak)

| File | Replaced by |
| :--- | :--- |
| `employee-dashboard-page.jsx.bak` | `/dashboards/analytics` |
| `hr-dashboard-page.jsx.bak` | HR Analytics Tab |
| `my-attendance-report-page.jsx.bak` | Analytics Workspace |
| `utils-dashboardApi.js.bak` | Unused |
