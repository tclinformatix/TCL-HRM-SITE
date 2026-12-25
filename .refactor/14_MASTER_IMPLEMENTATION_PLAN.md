# 14. Master Implementation Plan & Execution Roadmap

## 1. Overview & Strategy

This document provides the definitive, sequential roadmap for executing the core architecture refactoring across the ERP project.

### Core Guarantees:
1. **Zero Breaking Changes:** All foundational changes are additive. Existing legacy modules will continue functioning on legacy hooks (`useFetchList`, `useDependencyDropdowns`, `useRecordActions`) without regression.
2. **Pilot Module First:** We prove the complete end-to-end architecture on a single, high-complexity pilot module (`employee-salary-increment-management`) before expanding to the rest of the application.
3. **No TypeScript Rewrite:** The application remains in JavaScript (`.jsx` / `.js`) with runtime safety provided by **Zod** and IDE ergonomics via **JSDoc**.

---

## 2. Milestone Architecture Overview

```
┌────────────────────────────────────────────────────────────────────────┐
│ MILESTONE 1: Core Foundation & Infrastructure                          │
│ 1. QueryClientProvider setup in AppProvidersWrapper.jsx                │
│ 2. Authenticated httpClient.js (silent refresh, unopinionated paths)   │
│ 3. Unified PermissionsStore.jsx & featuresRegistry.js                  │
│ 4. Dropdown Registry & useDropdownSource.js (TanStack Query cached)    │
│ 5. Master Barrel: Single Source of Truth (`@/core`)                    │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
┌───────────────────────────────────▼────────────────────────────────────┐
│ MILESTONE 2: Universal Form Engine & 3-Config Standard                 │
│ 6. Complete 16-Component Controlled RHF Input Suite                    │
│ 7. Universal Form Engine: `CrudFormModal.jsx` & `CrudFormCard.jsx`     │
│ 8. FormFieldRenderer.jsx + Zod Schema Validation                       │
│ 9. 100% Zero Custom Modal JSX Files (Config-Driven Forms)              │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
┌───────────────────────────────────▼────────────────────────────────────┐
│ MILESTONE 3: Universal Tables, Tabs & Details Primitives               │
│ 10. CrudSubTable.jsx & useSubTableState.js (Namespaced URL Protocol)   │
│ 11. CrudTabs.jsx & useTabNavigation.js (Non-destructive URL sync)      │
│ 12. CrudListPage.jsx & CrudDetailsPage.jsx (Universal Containers)      │
│ 13. DetailsHeader.jsx & canonicalActions.js (Primary vs Dropdown split)│
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
┌───────────────────────────────────▼────────────────────────────────────┐
│ MILESTONE 4: Pilot Verification & Comprehensive Test Suite             │
│ 14. Pilot: company-salary-appraisal-settings (Archetype A lifecycle)   │
│ 15. Automated Unit & Contract Test Suites (1,150+ tests 100% green)    │
│ 16. Strict Zero Fallbacks Enforcement across all engines               │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 3. Detailed Step-by-Step Execution Plan

### Milestone 1: Core Foundation & Infrastructure

#### [x] Step 1.1: TanStack Query Provider Setup
* **Target Files:**
  - Create `src/lib/reactQuery.js`
  - Modify `src/components/wrappers/AppProvidersWrapper.jsx`
* **Tasks:**
  - Initialize `QueryClient` with standard ERP caching rules:
    - `staleTime: 60 * 1000` (1 minute default)
    - `retry: 1`
    - `refetchOnWindowFocus: false`
  - Wrap `<QueryClientProvider client={queryClient}>` inside `AppProvidersWrapper.jsx`.
* **Acceptance Criteria:** `npm run dev` builds cleanly without hydration warnings; React Query context is available globally.

#### [x] Step 1.2: Authenticated HTTP Client (`httpClient.js`)
* **Target Files:**
  - Create `src/utils/httpClient.js`
* **Tasks:**
  - Implement unopinionated HTTP methods: `http.get`, `http.post`, `http.put`, `http.patch`, `http.delete`.
  - Automatic `FormData` detection (omits `Content-Type: application/json` so browser sets multipart boundary).
  - Robust query parameter serializer (`serializeParams`).
  - Integrated with `authenticatedFetch` for transparent silent token refresh.
  - Integrated with `handleApiError` for error normalization.
* **Acceptance Criteria:** Unit/smoke test confirms successful GET and POST with bearer token authentication.

#### [x] Step 1.3: Unified Features Registry & Permission Store
* **Target Files:**
  - Create `src/config/featuresRegistry.js`
  - Create `src/context/PermissionsStore.jsx`
* **Tasks:**
  - Centralize all feature identifiers and canonical actions in `featuresRegistry.js`.
  - Implement `PermissionsStore.jsx` to fetch and cache user permissions in a single store.
  - Expose `usePermissions(featureKey)` hook.
* **Acceptance Criteria:** Consuming `usePermissions('employee-salary-increment-management')` returns boolean action flags (`can.view`, `can.create`, `can.update`, `can.submit`).

#### [x] Step 1.4: Global Dropdown Registry & Data Hook
* **Target Files:**
  - Create `src/config/dropdownRegistry.js`
  - Create `src/services/dropdown/useDropdownSource.js`
  - Create `src/components/form/GlobalDropdown.jsx`
* **Tasks:**
  - Define canonical metadata in `dropdownRegistry.js` (endpoints, labels, values, static vs dynamic, search params).
  - Implement `useDropdownSource(sourceKey, { companyId, dependsOn, search })` powered by `useQuery`:
    - Static data cached with `staleTime: Infinity`.
    - Dynamic data cached per `[companyId, dependsOn, debouncedSearch]`.
  - Build `<GlobalDropdown />` wrapping `react-select` with instant debounce and pagination.
* **Acceptance Criteria:** Location ➔ Department cascading dropdown fetches cleanly and filters dynamically based on selected Location.

---

### Milestone 2: Form Primitives & Zod Validation Suite

#### [x] Step 2.1: Complete 16-Component Controlled RHF Input Suite
* **Target Files:**
  - `src/components/form/rhf/RHFTextInput.jsx`
  - `src/components/form/rhf/RHFNumberInput.jsx`
  - `src/components/form/rhf/RHFCurrencyInput.jsx`
  - `src/components/form/rhf/RHFPercentInput.jsx`
  - `src/components/form/rhf/RHFTextarea.jsx`
  - `src/components/form/rhf/RHFSwitch.jsx`
  - `src/components/form/rhf/RHFCheckbox.jsx`
  - `src/components/form/rhf/RHFCheckboxGroup.jsx`
  - `src/components/form/rhf/RHFRadioGroup.jsx`
  - `src/components/form/rhf/RHFSearchableDropdown.jsx`
  - `src/components/form/rhf/RHFMultiSelectDropdown.jsx`
  - `src/components/form/rhf/RHFDropdown.jsx`
  - `src/components/form/rhf/RHFDatePicker.jsx`
  - `src/components/form/rhf/RHFTimePicker.jsx`
  - `src/components/form/rhf/RHFFileInput.jsx`
  - `src/components/form/rhf/RHFCompanyFilter.jsx`
  - `src/components/form/rhf/index.js`
* **Tasks:**
  - Standardize all inputs consuming `useFormContext` to achieve 100% Zero `<Controller>` boilerplate in modals.
  - Automatically read `errors[name]` and render red border and error message text.
  - Add red required asterisk (`*`) when `required: true`.
  - Built-in numeric casting and mouse wheel scroll-guard on `RHFNumberInput`.
  - Single-company auto-propagation and zero-margin hidden auto-hide on `RHFCompanyFilter`.
* **Acceptance Criteria:** Typing into inputs updates form state; validation failure displays red inline error messages; 9/9 unit tests passing in `src/__tests__/rhfComponents.test.jsx`.

#### [x] Step 2.2: Standardized Modal (`<CrudModal />`) & Error Mapping
* **Target Files:**
  - `src/components/crud/CrudModal.jsx`
  - `src/utils/applyServerErrors.js`
* **Tasks:**
  - Implement `<CrudModal />` with standard header icon, uniform body padding (`p-3`), and footer action bar (Cancel on left, Submit with spinner on right).
  - Wrap modal body with `<FormProvider {...form}>` to automatically supply form context to child `RHF*` primitives.
  - Implement `applyServerErrors(err, setError)` to automatically map backend 400 error dictionaries directly onto form fields.
* **Acceptance Criteria:** Submitting an invalid form triggers Zod validation; backend 400 errors attach directly to offending inputs.

---

### Milestone 2: Universal Form Engine & Zod Validation Suite

#### [x] Step 2.1: Complete 16-Component Controlled RHF Input Suite
* Standardize all inputs consuming `useFormContext` to achieve 100% Zero `<Controller>` boilerplate in modals.
* Built-in numeric casting, wheel scroll-guard, auto-error labels, and single-company auto-propagation.
* Verified by unit tests in `src/__tests__/rhfComponents.test.jsx`.

#### [x] Step 2.2: Universal Form Engine (`CrudFormModal`, `CrudFormCard`, `FormFieldRenderer`)
* Driven entirely by `config/form.config.js` (schema, editSchema, sections, grid layouts, options resolvers).
* Automatically wires React Hook Form, Zod resolver, server error mapping (`applyServerErrors`), and TanStack Query cache invalidations.
* **100% eliminates custom modal JSX files (`Create[X]Modal.jsx`, `Edit[X]Modal.jsx`).**
* Verified by unit tests in `src/__tests__/crudForm.test.jsx`.

---

### Milestone 3: Universal Tables, Tabs & Details Primitives

#### [x] Step 3.1: Universal Dual-Engine Sub-Table (`CrudSubTable` & `useSubTableState`)
* Built-in URL parameter namespacing protocol: `${tableKey}_page`, `${tableKey}_page_size`, `${tableKey}_search`.
* Dual-engine: In-memory client array slicing/searching or asynchronous server API pagination.
* Dedicated hook convention: `hooks/use[SubTable]TableConfig.js` returning `{ columns, searchKeys, searchPlaceholder, rowActions }`.
* Verified by unit tests in `src/__tests__/crudSubTable.test.jsx`.

#### [x] Step 3.2: Universal Tab Engine (`CrudTabs` & `useTabNavigation`)
* Non-destructive URL query preservation (`preserveQuery: true` by default) ensures tab transitions never wipe search, filter, or sub-table pagination states.
* Autonomous RBAC validation (`checkTabPermission`) with automatic fallback redirect if an unauthorized or nonexistent tab is deep-linked.
* Dynamic badge evaluation (`badge: (record) => count`), per-tab `headerActions` slot, and lazy component mounting.
* Standard directory convention: `tabs/[tabKey]/` with dedicated tab hooks and views.
* Verified by unit tests in `src/__tests__/crudTabs.test.jsx`.

#### [x] Step 3.3: Master Single Source of Truth (`@/core`)
* Unified master barrel exporting all core containers (`CrudListPage`, `CrudDetailsPage`), form engines (`CrudFormModal`, `CrudFormCard`), table/tab engines (`CrudSubTable`, `CrudTabs`), hooks, UI primitives, and formatters (`formatCurrency`, `formatDateText`, `downloadBlob`).
* Verified by unit tests in `src/__tests__/coreIndexExports.test.js`.

---

### Milestone 4: Pilot Module Verification & Comprehensive Test Suite

#### [x] Step 4.1: Pilot Module Refactoring (`company-salary-appraisal-settings`)
* **3-Config Standard:**
  - `config/module.config.js`: Feature keys, API paths, filter keys, table columns.
  - `config/detail.config.js`: Header metadata, stats row, detail grid sections & fields, header actions.
  - `config/form.config.js`: Zod schema, grid layout, options resolvers.
* **Sub-Table Engine:**
  - Extracted sub-table logic into dedicated `hooks/useExemptEmployeesTableConfig.js`.
  - Embedded `CrudSubTable` with `tableKey="exempt"` and URL namespacing protocol.
* **Zero Custom Modal Files:**
  - Creation and edit forms handled 100% by `CrudFormModal` and `CrudFormCard`.
* **Zero Arbitrary Fallbacks:**
  - Removed all defensive guessing ladders (`record?.name || record?.title || record?.label || '—'`) and coercion ladders (`parseFloat(x) || 0`, `|| 1`).
* **Clean Pages:**
  - Listing page (`page.jsx`) ~25 lines.
  - Details page (`[id]/page.jsx`) ~30 lines.

#### [x] Step 4.2: Automated Unit & Contract Test Suite
* Over 1,150 automated tests passing 100% green across core exports, form engines, tab navigation, sub-tables, details page, and module contracts (709 tests across 26 refactored modules).
* Run tests with: `npx vitest run`.
