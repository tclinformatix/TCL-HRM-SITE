# Architecture Transformation & Benefits Guide

## 1. Executive Summary

This document explains the technical rationale, architectural improvements, and quantifiable benefits of the refactored frontend architecture (`.refactor`).

Prior to this initiative, frontend modules were written **imperatively and monolithically**, resulting in 1,500 to 2,500 lines of repetitive, copy-pasted code per module. The new architecture transitions the entire system to a **declarative, composable "Lego-brick" pattern**, shrinking module code down to 150–250 lines while drastically improving maintainability, reliability, and developer velocity.

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                           BEFORE (Imperative Legacy)                            │
│  - 1,500–2,500 lines per module (scattered state, raw fetch, manual toasts)    │
│  - Duplicated filter logic, prop-drilled fetchList callbacks                    │
│  - No automated tests; high fear of breaking adjacent features                  │
└────────────────────────────────────────┬────────────────────────────────────────┘
                                         │
                                   TRANSFORMATION
                                         │
┌────────────────────────────────────────▼────────────────────────────────────────┐
│                            AFTER (Declarative Engine)                           │
│  - 150–250 lines per module (85% reduction in code volume)                      │
│  - Single source of truth registries (features, dropdowns, permissions)        │
│  - 100% automated regression safety (1,150+ tests; 709 module tests in ~8 seconds) │
└─────────────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Core Architectural Benefits

### 2.1. Archetype Specialization (Archetype A vs. Archetype B)

#### The Problem Before:
Legacy development treated every module identically. Even tiny master data tables with only 3–4 fields (like Salary Grades, Allowance Types, Deduction Types, and Bonus Types) had heavy `[id]/page.jsx` routes, forcing users through unnecessary page transitions and requiring hundreds of lines of duplicate header, card, and layout boilerplate.

#### The New Solution:
Modules are strictly divided into two purpose-built archetypes:

| Dimension | Archetype A (Full Lifecycle & Workflow) | Archetype B (Configuration / Master Data) |
|---|---|---|
| **Typical Use Cases** | Resignation, Termination, Loan Management, Appraisal | Salary Grades, Bonus Types, Allowance Types, Deduction Types |
| **Complexity** | Multi-step approval workflows, signatory layers, audit tabs | Simple configuration attributes, lookup tables, threshold caps |
| **Route Structure** | Dedicated `[id]/page.jsx` route | **No `[id]` folder**; lives entirely on list page |
| **Detail Interaction** | Full details container with cards & tabs | In-modal quick-view preview via `<DetailsModal />` & `<DetailsGrid />` |
| **Table Behavior** | `isNavigation={true}`, Primary `<Link>` with right-click support | `isNavigation={false}`, row click opens quick-view modal |
| **Maintenance Impact** | Full isolation for complex document lifecycles | **50% fewer files to maintain**; zero route bloat |

---

### 2.2. Domain-Driven Separation (HRM vs. ERP) & Zero Boilerplate

#### The Problem Before:
Modules frequently hardcoded `isHrm: true` or `isHrm: false` across API files, signatory components, and configuration files, leading to mismatched flags, approvals routed to the wrong backend API (`/api/signatory/` vs `/api/system-manager/`), and DRY violations.

#### The New Solution:
The system automatically separates features at the root registry level in `featuresRegistry.js`:

```javascript
// HRM features automatically receive isHrm: true
export const HRM_FEATURES = defineFeatureGroup(true, {
  [FEATURE_KEYS.SALARY_GRADE]: { ... },
  [FEATURE_KEYS.BONUS_TYPE]: { ... },
});

// ERP features automatically receive isHrm: false
export const ERP_FEATURES = defineFeatureGroup(false, {
  // Accounting, Requisitions, Project Management...
});

export const FEATURES_REGISTRY = { ...HRM_FEATURES, ...ERP_FEATURES };
```

* **Zero Duplicate Code:** Developers **never** have to write `isHrm` in individual `module.config.js` files.
* **Automatic Inheritance:** `defineModuleConfig()` inherits the domain flag directly from the registry.
* **Zero Configuration Mismatches:** Placing a module in `HRM_FEATURES` guarantees correct routing across all signatory cards and details headers.

---

### 2.3. Single Source of Truth Registries

#### 1. Features Registry (`featuresRegistry.js`)
* Unifies permissions, routes, titles, search keywords, and required actions.
* Eliminates hardcoded feature strings scattered across pages and navigation menus.

#### 2. Dropdown Registry (`dropdownRegistry.js`)
* Centralizes dropdown options, query parameter bindings, static options, and server-side lookup adapters (e.g., employee search, notice policy lookups).
* Adding a filter to a module is as simple as adding its key to `filterKeys: ['category', 'calculation_type', 'is_active']`. The UI, query params, and cascading updates render automatically.

#### 3. Module Descriptor (`module.config.js`)
* A compact, 15-line descriptor per module defining its entity name, base API path, and filter keys.

---

### 2.4. Reactive Server State via TanStack Query v5 (`useCrudList`)

#### The Problem Before:
* 30–50 lines of manual `useState(loading)`, `useEffect(...)`, URL search param parsing, and manual pagination math per page.
* After creating or editing a record, developers had to prop-drill a `fetchList` callback through 4 layers of components.
* Pages suffered from flickering loading states and race conditions on filter changes.

#### The New Solution:
* The universal `useCrudList(CONFIG, api)` hook orchestrates:
  1. Company filter context synchronization.
  2. Browser URL search query parameter synchronization.
  3. TanStack Query caching with automatic garbage collection and query deduplication.
  4. Server-side pagination with `placeholderData: keepPreviousData` (zero screen flicker during pagination).
* **Automatic Cache Invalidation:** Creating or updating a record invalidates `[CONFIG.queryKey]`, updating the table instantly without callback prop-drilling.

---

### 2.5. Type-Safe Schema Validation (Zod v4 + React Hook Form)

#### The Problem Before:
Forms relied on manual validation inside `handleSubmit`:
```javascript
// ❌ Legacy fragile validation soup
if (!formData.title) { showToast('Title required', 'error'); return; }
if (formData.calc_type === 'PERCENTAGE' && Number(formData.amount) > 100) { ... }
```
Errors were shown as disconnected toasts rather than inline helper text under the responsible input fields.

#### The New Solution:
* Declarative Zod schemas (`myModuleSchema`) validate data structures with type safety.
* Complex contextual rules use `.superRefine((data, ctx) => ...)` (e.g., ensuring percentages are ≤ 100% or that baseline amounts are provided for fixed modes).
* **Edit Schema Isolation:** `editMyModuleSchema` isolates update fields so users aren't forced to re-select immutable attributes (like company or employee).
* **Universal Server Error Mapper:** Backend DRF error dictionaries are seamlessly mapped directly onto input borders and validation labels using `applyServerErrors`.

---

### 2.6. Native "Open in New Tab" & Accessibility Standard

#### The Problem Before:
Table rows relied exclusively on JavaScript `onClick` (`router.push`). When power users right-clicked or middle-clicked on a row to open a details page in a new browser tab, the browser only showed standard page options (Back, Reload, Inspect).

#### The New Solution:
For Archetype A modules (which have dedicated details pages), the primary identifier column (Employee Name, Code, or Title) is rendered using Next.js `<Link>`:
* **Normal Left-Click:** Handled by Next.js client router without page reload.
* **Right-Click:** Native browser context menu displays **"Open link in new tab"**, **"Open in new window"**, and **"Copy link address"**.
* **Middle-Click (Wheel Click) / Ctrl + Click:** Instantly opens the record in a new tab.
* **Row Click Anywhere Else:** Seamlessly navigates via `onRowClick`.

---

### 2.7. Automated TestKit & 100% Regression Safety

#### The Problem Before:
There were virtually no unit tests. Verifying a module required clicking 20 buttons manually across multiple browsers, and refactoring core components carried high risk of breaking existing screens.

#### The New Solution:
The generalized CRUD TestKit (`@/__tests__/testKit/`) enables comprehensive module testing in **under 40 lines of test code**:

```javascript
describe('My Module Test Suite', () => {
  // 1. Validates registry contracts, base paths, and isHrm alignment
  testModuleConfig(MY_MODULE_CONFIG);

  // 2. Validates REST API contracts (get, getById, create, update, delete)
  testCrudApi(myModuleApi, { basePath: MY_MODULE_CONFIG.apiBasePath });

  // 3. Validates Zod boundary conditions (required fields, caps, coercions)
  testZodSchema(myModuleSchema, { validPayload, invalidCases });
});
```

* **Instant Execution:** Over **200+ unit and contract tests run in ~2.3 seconds**.
* **Continuous Confidence:** Adding a new feature or altering a shared hook immediately verifies every refactored module in the application.

---

### 2.8. Universal Workflow Decision Modals (`<ApproveModal />` & `<RejectModal />`)

#### The Problem Before:
Approval and rejection dialogs were copy-pasted imperatively across dozens of details pages. Every page maintained:
* Manual boilerplate: 120–160 lines of raw `<Modal>`, `<Modal.Header>`, `<Modal.Title>`, `<Modal.Body>`, `<Form.Group>`, `<Modal.Footer>`, and `<AppButton>` JSX.
* Manual state: `const [actionRemarks, setActionRemarks] = useState('')` and manual reset handling on open/close.
* **Frequent Business-Logic Bugs:** Rejection reasons are mandatory in most backend workflows. When written manually, developers frequently forgot validation (`!remarks.trim()`), causing the backend to reject requests with `400 Bad Request` or saving empty reasons in the audit log.
* **Inconsistent UX:** Inconsistent button colors, arbitrary icons (`danger-triangle` vs `close-circle`), and mismatched textarea rows.

#### The New Solution:
Workflow decisions are standardized into two reusable global components in `@/components/modals` powered by the universal `DecisionModal` and `AppModal`:

| Action Tone | Component | Default Variant & Icon | Remarks Policy | Primary Button |
|---|---|---|---|---|
| **Positive Actions** (Approve, Mark as Paid, Accept, Verify) | `<ApproveModal />` | `success` • `solar:shield-check-bold` | **Optional** (can hide with `showRemarks={false}`) | `Confirm Approval` (or custom `confirmLabel`) |
| **Negative Actions** (Reject, Decline, Return, Disapprove) | `<RejectModal />` | `danger` • `solar:close-circle-broken` | **Mandatory** (`*`) — Disables submit on empty/whitespace input | `Confirm Rejection` (or custom `confirmLabel`) |

```jsx
// 🌟 Clean, declarative workflow decision in 10 lines of code:
<ApproveModal
  show={showApproveModal}
  onHide={() => setShowApproveModal(false)}
  onConfirm={handleConfirmApprove}
  title="Approve Bonus Record"
  submitting={submitting}
  message={<>Are you sure you want to approve this bonus of <strong>{amount}</strong> for <strong>{employee}</strong>?</>}
/>

<RejectModal
  show={showRejectModal}
  onHide={() => setShowRejectModal(false)}
  onConfirm={handleConfirmReject}
  title="Reject Bonus Record"
  submitting={submitting}
  message={<>You are about to reject the bonus record of <strong>{amount}</strong> for <strong>{employee}</strong>.</>}
/>
```

* **Zero Page-Level State:** Remarks are managed internally by the modal, reset automatically when reopened, and passed directly to the callback: `handleConfirmReject = async (remarks) => { ... }`.
* **Zero 400 Validation Errors:** Rejection reason validation is strictly baked into the component contract.
* **100% Theme & Accessibility Uniformity:** Shares all `AppModal` animations, footer alignments, loading spinners, debouncing, and textarea `Enter` key handling.

---

## 3. Quantitative Comparison: Before vs. After

| Metric | Legacy Imperative Code | Early Declarative Refactor | Modern Core Architecture (`@/core` + 3 Configs) | Total Improvement |
|---|---|---|---|---|
| **Lines of Code per Module** | 1,500 – 2,500 lines | 150 – 250 lines | **60 – 120 lines** | **~95% code reduction** |
| **Listing Controller (`page.jsx`)** | 250 – 400 lines | 80 – 120 lines | **20 – 30 lines** (`CrudListPage`) | **~92% reduction** |
| **Modal JSX Files** | 300 – 400 lines (manual state) | 80 – 130 lines (`CrudModal` + RHF) | **0 lines** (`CrudFormModal`) or ~50 lines (`CrudModal` + RHF) | **~90–100% eliminated** |
| **Details Controller (`[id]/page.jsx`)** | 300 – 500 lines | 120 – 180 lines | **25 – 35 lines** (`CrudDetailsPage`) | **~92% reduction** |
| **Workflow Decision Modals** | 120 – 160 lines of raw JSX per action | 10 – 15 lines (`<ApproveModal>` / `<RejectModal>`) | **Automatic** (integrated in `DetailsHeader`) | **~95% reduction** |
| **Sub-Table Pagination** | 120+ lines per sub-table | 60 lines manual hook | **15 lines** (`useSubTableState` + `CrudSubTable`) | **~88% reduction** |
| **Tab Navigation & Guards** | 80+ lines ternary soup & RBAC | 40 lines CardTabsView | **10 lines** (`CrudTabs` + `useTabNavigation`) | **~88% reduction** |
| **API Client (`api.js`)** | 200 – 350 lines (raw `fetch`, manual tokens) | 35 – 50 lines (`httpClient` / factory) | **10 – 20 lines** (`createModuleApi`) | **~93% reduction** |
| **State Synchronization** | Manual `fetchList` prop-drilling | Automatic TanStack Query caching | **Zero prop-drilling** (query invalidation) | **Zero prop-drilling** |
| **Contract Integrity** | Defensive guessing ladders masking bugs | Semi-strict | **Strict Zero Fallbacks** (explicit schemas) | **Zero silent errors** |
| **Imports** | 15–25 fragmented import lines across dirs | 8–12 lines | **Single Master Source (`@/core`)** | **Clean, unified DX** |
| **Test Coverage & Speed** | Zero tests (manual verification) | Pilot tests | **1,150+ automated tests (709 module tests across 26 modules)** | **100% green regression lock** |

---

## 4. Developer Golden Rules

When creating or modifying modules under this architecture, adhere to these golden principles:

1. **Master Single Source of Truth (`@/core`)**:
   * Always import core components (`CrudListPage`, `CrudDetailsPage`, `CrudFormModal`, `CrudTabs`, `CrudSubTable`), hooks, formatters, and primitives directly from `@/core`.

2. **The 3-Config Standard**:
   * Every module is defined by `module.config.js`, `detail.config.js`, and `form.config.js`. Avoid writing custom JSX modal files or manual page controllers.

3. **Strict Zero Arbitrary Fallbacks**:
   * Never fallback values using defensive guessing ladders (`record?.name || record?.title || record?.label || '—'`) or type-coercion fallbacks (`parseFloat(x) || 0`, `company_id || 1`).
   * Explicit schemas and contracts catch bugs early instead of silently rendering corrupted or empty states.

4. **Never Hardcode `isHrm` in `module.config.js`**:
   * Register the feature under `HRM_FEATURES` or `ERP_FEATURES` in `featuresRegistry.js`. Domain flags are inherited automatically.

5. **Sub-Table URL Namespacing Protocol**:
   * Sub-tables must use `useSubTableState(tableKey)` and `CrudSubTable` with `${tableKey}_page`, `${tableKey}_page_size`, and `${tableKey}_search` to avoid colliding with parent page parameters.
   * Put sub-table column and action definitions in dedicated hooks (`hooks/use[SubTable]TableConfig.js`).

6. **Non-Destructive Tab Navigation**:
   * Use `CrudTabs` and `useTabNavigation`. Tab transitions must preserve existing search, filter, and pagination parameters in the URL (`preserveQuery: true`), and auto-redirect when an unauthorized tab is deep-linked.

7. **Always Use Universal `zodResolver`**:
   * Handled automatically by `CrudFormModal` and `form.config.js`. If used manually, import exclusively from `@/utils/zodResolver`.

8. **Lock Contracts with TestKit**:
   * Pair every new module with a `<name>.test.js` file using `testModuleConfig`, `testCrudApi`, and `testZodSchema`.

