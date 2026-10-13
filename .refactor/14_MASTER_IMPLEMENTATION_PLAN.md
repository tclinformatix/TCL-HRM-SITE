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
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
┌───────────────────────────────────▼────────────────────────────────────┐
│ MILESTONE 2: Form Primitives & Zod Validation Suite                    │
│ 5. RHF Input Suite (Text, Number, Currency, Textarea, GlobalDropdown)  │
│ 6. CrudModal.jsx + applyServerErrors.js (Backend 400 error mapping)    │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
┌───────────────────────────────────▼────────────────────────────────────┐
│ MILESTONE 3: Layout, Table & Details Primitives                        │
│ 7. Universal SubTable.jsx (Dual-engine server/client paginated table)  │
│ 8. CardTabsView.jsx & FilterTabs.jsx (Lazy-loaded declarative tabs)    │
│ 9. DetailsHeader.jsx & canonicalActions.js (Primary vs Dropdown split) │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
┌───────────────────────────────────▼────────────────────────────────────┐
│ MILESTONE 4: Pilot Module Refactoring & Browser Verification           │
│ 10. Refactor employee-salary-increment-management:                     │
│     ├── module.config.js, api.js, salaryIncrementSchema.js (Zod)       │
│     ├── Create/Edit modals (CrudModal + RHF inputs)                    │
│     ├── Listing page.jsx (CrudFilterBar + flicker-free table)          │
│     └── Details [id]/page.jsx (DetailsHeader + DetailsCard)            │
│ 11. End-to-end testing & zero-regression verification in browser       │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 3. Detailed Step-by-Step Execution Plan

### Milestone 1: Core Foundation & Infrastructure

#### [ ] Step 1.1: TanStack Query Provider Setup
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

#### [ ] Step 1.2: Authenticated HTTP Client (`httpClient.js`)
* **Target Files:**
  - Create `src/utils/httpClient.js`
* **Tasks:**
  - Implement unopinionated HTTP methods: `http.get`, `http.post`, `http.put`, `http.patch`, `http.delete`.
  - Automatic `FormData` detection (omits `Content-Type: application/json` so browser sets multipart boundary).
  - Robust query parameter serializer (`serializeParams`).
  - Integrated with `authenticatedFetch` for transparent silent token refresh.
  - Integrated with `handleApiError` for error normalization.
* **Acceptance Criteria:** Unit/smoke test confirms successful GET and POST with bearer token authentication.

#### [ ] Step 1.3: Unified Features Registry & Permission Store
* **Target Files:**
  - Create `src/config/featuresRegistry.js`
  - Create `src/context/PermissionsStore.jsx`
* **Tasks:**
  - Centralize all feature identifiers and canonical actions in `featuresRegistry.js`.
  - Implement `PermissionsStore.jsx` to fetch and cache user permissions in a single store.
  - Expose `usePermissions(featureKey)` hook.
* **Acceptance Criteria:** Consuming `usePermissions('employee-salary-increment-management')` returns boolean action flags (`can.view`, `can.create`, `can.update`, `can.submit`).

#### [ ] Step 1.4: Global Dropdown Registry & Data Hook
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

### Milestone 3: Tables, Layout & Details Primitives

#### [ ] Step 3.1: Universal Dual-Engine `<SubTable />`
* **Target Files:**
  - Create `src/components/table/SubTable.jsx`
* **Tasks:**
  - Engine A (Server): TanStack Query integration with `placeholderData: (prev) => prev` for zero-flicker pagination.
  - Engine B (Client): In-memory slicing (`(page - 1) * pageSize`) with instant client-side search.
  - URL namespacing via `urlPrefix` (e.g., `?emp_page=1&emp_search=doe`).
  - Modal-safe mode (`syncUrl={false}`) keeping state purely in local React state.
  - Declarative column formatters (`currency`, `date`, `datetime`, `number`, `monospace`).
* **Acceptance Criteria:** Table renders with pagination bar, debounced search, loading skeletons, and empty states.

#### [ ] Step 3.2: Declarative Tab Layouts (`<CardTabsView />` & `<FilterTabs />`)
* **Target Files:**
  - Create `src/components/tabs/CardTabsView.jsx`
  - Create `src/components/tabs/FilterTabs.jsx`
* **Tasks:**
  - Implement `<CardTabsView />` with automatic RBAC filtering, URL sync, and lazy component mounting.
  - Implement `<FilterTabs />` for listing status filters (`ALL`, `DRAFT`, `PENDING`, `APPROVED`).
* **Acceptance Criteria:** Inactive tabs do not execute API queries until clicked; invalid URLs fall back to default tab.

#### [ ] Step 3.3: Generalized Details Header & Action Resolver
* **Target Files:**
  - Create `src/components/details/canonicalActions.js`
  - Create `src/components/details/resolveAction.js`
  - Create `src/components/details/DetailsHeader.jsx`
* **Tasks:**
  - Define canonical actions catalog (`submit`, `approve`, `reject`, `edit`, `cancel`, `reverse`, `delete`, `exportPdf`, `exportExcel`, `history`).
  - Implement 3-tier resolver: `RBAC ➔ API method ➔ Backend record flag / statusFallback`.
  - Implement `<DetailsHeader />` with primary (outside) vs dropdown (inside) split, integrated confirmation/reason modal, and blob export runner.
* **Acceptance Criteria:** Primary buttons render outside in colored variants; secondary actions render inside "Actions ▾"; confirmations require zero page boilerplate.

---

### Milestone 4: Pilot Module Refactoring (`employee-resignation-management` in Offboarding)

#### [ ] Step 4.1: Module Configuration & API Setup
* **Target Files:**
  - Create `src/app/(admin)/offboarding/employee-resignation-management/config/module.config.js`
  - Refactor `.../utils/resignationApi.js` using `http`
  - Create `.../schemas/resignationSchema.js` using Zod
* **Tasks:**
  - Centralize feature name, paths, filter keys, and search placeholders in `module.config.js`.
  - Rewrite API service to use `http` (cutting ~150 lines of duplicate code).
  - Define Zod schema for resignation creation and approval workflows.

#### [ ] Step 4.2: Modals Refactoring
* **Target Files:**
  - Refactor `.../modals/CreateResignationModal.jsx`
  - Refactor `.../modals/EditResignationModal.jsx` (if applicable)
* **Tasks:**
  - Replace raw modal ceremony with `<CrudModal />` + RHF inputs.
  - Wire `useMutation` with `queryClient.invalidateQueries`.
  - Use `<GlobalDropdown />` for company, employee, and reason selections.

#### [ ] Step 4.3: Listing Page Refactoring
* **Target Files:**
  - Refactor `.../page.jsx`
* **Tasks:**
  - Replace manual `useFetchList` with TanStack Query `useQuery` (`placeholderData: keepPreviousData`).
  - Replace manual filter bar with `<CrudFilterBar />`.
  - Eliminate all `fetchList` prop-drilling into modals.

#### [ ] Step 4.4: Details Page Refactoring
* **Target Files:**
  - Refactor `.../[id]/page.jsx`
* **Tasks:**
  - Replace page header with `<DetailsHeader />` passing declarative action list (`submit`, `approve`, `reject`, `cancel`, `delete`, `history`).
  - Use `<DetailsCard />` and `<DetailsField />` for the layout.

---

## 4. Pilot Module Verification Checklist (Browser Testing)

Before declaring the refactor ready for broader rollout, execute this manual testing protocol on Employee Resignation Management:

1. **Company Context & Static/Dynamic Dropdowns:**
   - [ ] Select Company A ➔ verify employees belong to Company A.
   - [ ] Verify static resignation reasons and notice period policies load instantly from cached utils.
2. **Zod Validation Feedback:**
   - [ ] Attempt to submit empty resignation form ➔ verify all required inputs turn red with inline messages.
   - [ ] Verify effective resignation date rules trigger validation feedback on invalid input.
3. **Record Creation & Cache Invalidation:**
   - [ ] Submit valid resignation request ➔ verify modal closes, success toast appears, and listing table automatically updates without page reload.
4. **Listing Page Performance & Filtering:**
   - [ ] Change page ➔ verify smooth, flicker-free page turn (`keepPreviousData`).
   - [ ] Search by employee name or reason ➔ verify debounced search filters accurately.
5. **Details View & Actions:**
   - [ ] Open resignation details page ➔ verify `DetailsHeader` displays status and correct buttons.
   - [ ] Click "Submit for Approval" (outside green button) ➔ verify confirm dialog appears and updates status.
   - [ ] Click "Actions ▾" ➔ "Record Audit History" ➔ verify audit history opens.
6. **Zero Regressions Check:**
   - [ ] Visit an un-refactored module (e.g. `vendors` or `salary-structures`) ➔ verify it continues working 100% normally.
