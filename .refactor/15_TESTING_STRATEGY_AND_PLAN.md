# 15. Testing Strategy & Implementation Plan

## 1. The Verdict: YES, We Must Implement Testing

Testing is vital for ensuring the refactored architecture remains solid and regression-free as new modules are migrated.

### Current State of Testing in the Codebase:
1. **Tooling is Already Installed:**
   - **Unit Testing:** `vitest` (`^3.2.7`) + `jsdom` (`^26.1.0`)
   - **End-to-End Testing:** `@playwright/test` (`^1.63.0`)
2. **Configuration Status: RESOLVED**
   The testing infrastructure is fully operational:
   * **`vitest.config.mjs` Configured:** Vitest executes cleanly in `jsdom` environment with `@` path alias mapped to `./src`.
   * **Test Collision Solved:** `vitest.config.mjs` includes only `src/**/*.{test,spec}.{js,jsx}` and strictly excludes Playwright's `tests/**`, preventing collision.
   * **`npm test` Operational:** Script `"test": "vitest run"` runs and passes 1,150+ unit and contract tests in <8s.

---

## 2. The 3-Tier Testing Pyramid for the ERP

We implement a pragmatic, high-ROI testing strategy:

```
        ▲
       / \
      / E2E \        Tier 3: Playwright Smoke Tests (Critical user journeys)
     /───────\
    /  Integ  \      Tier 2: Component Integration Tests (RHF, Modals, DetailsHeader)
   /───────────\
  /  Unit Tests \    Tier 1: Core Primitives, Resolvers, Schemas & Utils (Vitest)
 /───────────────\
```

---

## 3. Tier 1: Unit Tests (Vitest + jsdom) - High Speed, High ROI

These tests run in under 2 seconds and test pure logic in isolation:

| Target | What We Test | Example Test File |
| :--- | :--- | :--- |
| **`httpClient.js`** | Parameter serialization (`serializeParams`), bearer token attachment, automatic `FormData` detection, error response normalization | `src/__tests__/httpClient.test.js` |
| **`resolveAction.js`** | 3-tier action availability: RBAC check, API method presence, record `can_edit`/`can_delete` flags vs `statusFallback` | `src/__tests__/resolveAction.test.js` |
| **`dropdownRegistry.js`** | Static vs dynamic flags, cascading parameter mappings (Location ➔ Department) | `src/__tests__/dropdownRegistry.test.js` |
| **Zod Schemas** | Form validation rules: required fields, numeric coercion, `.refine()` cross-field rules (`final_amount > current_salary`) | `src/app/(admin)/salary-appraisal/.../schemas/__tests__/schema.test.js` |
| **`SubTable.js` Engine** | Slicing in-memory arrays for client mode, fuzzy search filtering across text columns | `src/__tests__/subTableEngine.test.js` |

---

## 4. Tier 2: Component Integration Tests (Vitest + jsdom)

Testing composable layout blocks in isolation:
* **`<CrudModal />`:** Test that clicking Cancel triggers `onHide`, submitting valid data calls `onSubmit`, and invalid data displays Zod validation errors without closing.
* **`<DetailsHeader />`:** Test that `placement: 'primary'` actions render outside as buttons, while `placement: 'dropdown'` actions render inside the Actions menu.
* **`<CardTabsView />`:** Test that invalid URL tabs fall back to the default tab and inactive tabs do not mount their components.

---

## 5. Tier 3: End-to-End Smoke Tests (Playwright)

Run via `npm run test:e2e` for critical end-to-end flows:
* **Pilot Module Journey (`tests/salary-increment-management.spec.js`):**
  1. Login with test credentials.
  2. Navigate to `/salary-appraisal/employee-salary-increment-management`.
  3. Verify table loads with records.
  4. Open "Create Salary Increment" modal.
  5. Select Employee, verify current salary displays, input proposed amount, submit.
  6. Verify table refreshes and record appears.
  7. Open details view and trigger "Submit for Approval".

---

## 6. The Execution Plan for Testing

### Step 1: Fix Vitest Configuration (`vitest.config.mjs`) [x] COMPLETED
Configured `vitest.config.mjs` with `jsdom`, `@` alias to `./src`, and strict exclusion of Playwright `tests/**`.

### Step 2: Fix Existing Failing Unit Tests [x] COMPLETED
All legacy tests (`secureTokenManager.test.js`, `permissionSession.test.js`, `legacyHooks.test.js`) passing cleanly.

### Step 3: Implement Unit Tests for Refactored Primitives [x] COMPLETED
* `src/__tests__/httpClient.test.js` (9/9 passing)
* `src/__tests__/coreIndexExports.test.js` (8/8 passing)
* `src/__tests__/rhfComponents.test.jsx` (12/12 passing)
* `src/__tests__/crudListPage.test.jsx` (6/6 passing)
* `src/__tests__/crudDetailsPage.test.jsx` (7/7 passing)
* `src/__tests__/crudSubTable.test.jsx` (13/13 passing)
* `src/__tests__/crudTabs.test.jsx` (7/7 passing)
* `src/__tests__/crudForm.test.jsx` (9/9 passing)
* `src/__tests__/crudFilterBar.test.jsx` (13/13 passing)
* `src/__tests__/useRecordActions.test.jsx` (10/10 passing)

### Step 4: Scale Generalized Contract Testing Across All Modules [x] COMPLETED
Using `crudTestKit` (`testModuleConfig`, `testCrudApi`, `testZodSchema`, and Dedicated Modals Contract):
* **26 modules** fully tested across 9 business suites.
* **709 module unit and contract tests** passing with 0 regressions.
* **1,150+ total tests** passing project-wide in <8 seconds.

---

## 7. Summary of Advantages

1. **Catches Regressions Instantly:** Any change to dropdown cascade logic, permissions, or API serialization is caught before code reaches staging.
2. **Confidence During Rollout:** As each subsequent module is migrated, running `npm run test` gives 100% confidence that existing functionality was not broken.
3. **No Added Dependencies:** Vitest, JSDOM, and Playwright are **already in package.json**; we only need proper configuration.
