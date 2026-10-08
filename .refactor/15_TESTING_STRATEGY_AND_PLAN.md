# 15. Testing Strategy & Implementation Plan

## 1. The Verdict: YES, We Must Implement Testing

Testing is vital for ensuring the refactored architecture remains solid and regression-free as new modules are migrated.

### Current State of Testing in the Codebase:
1. **Tooling is Already Installed:**
   - **Unit Testing:** `vitest` (`^3.2.7`) + `jsdom` (`^26.1.0`)
   - **End-to-End Testing:** `@playwright/test` (`^1.63.0`)
2. **The Current Failure:**
   When running `npm run test`, **all tests currently fail** due to two configuration bugs:
   * **Missing `vitest.config.mjs`:** Without configuration, Vitest runs in the `node` environment instead of `jsdom`. As a result, tests in `src/__tests__/` fail with `ReferenceError: localStorage is not defined` and `ReferenceError: window is not defined`.
   * **Test Collision:** Vitest automatically globs `**/*.spec.js`, meaning it tries to execute Playwright browser tests in `tests/*.spec.js`, causing unhandled process exit crashes.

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

### Step 1: Fix Vitest Configuration (`vitest.config.mjs`)
Create `vitest.config.mjs` in the root directory:
```javascript
import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
  test: {
    environment: 'jsdom',
    globals: true,
    // Only run unit tests in src/, NEVER run Playwright tests in tests/
    include: ['src/**/*.{test,spec}.{js,jsx}'],
    exclude: ['node_modules', 'tests/**', '.next/**'],
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
});
```

### Step 2: Fix Existing Failing Unit Tests
Verify existing tests in `src/__tests__/` (`secureTokenManager.test.js`, `permissionSession.test.js`) pass with `jsdom` active.

### Step 3: Implement Unit Tests for Refactored Primitives (During Milestone 1–3)
* `src/__tests__/httpClient.test.js`
* `src/__tests__/resolveAction.test.js`
* `src/__tests__/dropdownRegistry.test.js`
* `src/app/(admin)/salary-appraisal/employee-salary-increment-management/schemas/__tests__/salaryIncrementSchema.test.js`

### Step 4: Add Playwright Smoke Test for Pilot Module (During Milestone 4)
* `tests/pilot-salary-increment.spec.js`

---

## 7. Summary of Advantages

1. **Catches Regressions Instantly:** Any change to dropdown cascade logic, permissions, or API serialization is caught before code reaches staging.
2. **Confidence During Rollout:** As each subsequent module is migrated, running `npm run test` gives 100% confidence that existing functionality was not broken.
3. **No Added Dependencies:** Vitest, JSDOM, and Playwright are **already in package.json**; we only need proper configuration.
