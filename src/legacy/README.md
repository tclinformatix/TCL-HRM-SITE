# Legacy & Superseded Code Inventory

This directory holds the remaining legacy shims still referenced by HRM modules.
All ERP modules (100% across all 11 ERP domains), `permissions/`, and `settings/` have been migrated onto `@/core` (Architectures A–H), and all zero-caller legacy files (`DocumentParts.jsx`, `SignatoryApprovalButton.jsx`, `TreeTableView.jsx`, `CompanySelector.jsx`, `SearchableDropdown.jsx`, `SearchableFilterDropdown.jsx`, `CompanyConfigPage.jsx`, `GroupedSmartTableSection.jsx`, and all `*.bak` backups) have been permanently deleted and locked out in `src/__tests__/erpArchitectureGuard.test.js`.

---

## 1. Remaining HRM Legacy Components (`src/legacy/components/`)

| Legacy File | Replaced by in `@/core` | Removal Condition |
| :--- | :--- | :--- |
| `SearchableCheckboxList.jsx` | `RHFMultiSelectDropdown` | Once remaining HRM multi-select modals migrate |
| `RHFCompanyFilter.jsx` | `RHFCompanyField` / `RHFDropdown` (`type="company"`) | Kept for HRM backward-compat barrel export |
| `CompanyFilter.jsx` | `CrudFilterBar` / `GlobalDropdown` (`type="company"`) | Zero ERP callers; remaining HRM filter panels only |
| `TextFormInput.jsx` | `RHFTextInput` | Remaining HRM employee onboarding steps |
| `TextAreaFormInput.jsx` | `RHFTextarea` | Remaining HRM employee onboarding steps |

---

## 2. Remaining HRM Legacy Hooks (`src/legacy/hooks/`)

| Legacy File | Replaced by in `@/core` | Removal Condition |
| :--- | :--- | :--- |
| `useFetchList.js` | `useCrudList` | Remaining HRM list pages |
| `useModuleFilters.js` | `useCrudList` / `useWorkspaceScope` | Remaining HRM & nested Planning tab filters |
| `useDependencyDropdowns.js` | `RHFDropdown` (`resetFieldsOnChange`, `dependencies`) | Remaining HRM dependent forms |
| `useCompanyFilter.js` | `useCrudList` / `useCompanySolver` | Remaining HRM employee loan/advance pages & `useCrudList` shim |
