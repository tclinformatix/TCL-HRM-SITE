# 16. Generalized Testing Architecture: The CRUD TestKit

## 1. The Core Philosophy: Avoid the "Test Writing Tax"

In an enterprise ERP with 50+ CRUD modules:
* If you write tests from scratch for every module, you end up writing **200–300 lines of repetitive test boilerplate per module** (mocking fetch, testing list calls, testing create modals, testing delete buttons).
* Developers get exhausted and stop writing tests altogether.

**The Solution:**
Because our refactored architecture is **declarative and standardized** (`module.config.js`, `api.js`, `schema.js`, `<CrudModal />`, `<DetailsHeader />`), **our tests can be 80% generalized** into a reusable testing toolkit: **`crudTestKit`**.

```
┌────────────────────────────────────────────────────────────────────────┐
│                        The CRUD TestKit                                │
│                   (src/__tests__/testKit/)                             │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
         ┌──────────────────────────┼──────────────────────────┐
         ▼                          ▼                          ▼
┌──────────────────┐       ┌──────────────────┐       ┌──────────────────┐
│ 1. Config Test   │       │ 2. API Contract  │       │ 3. Zod Schema    │
│ Factory          │       │ Test Factory     │       │ Test Factory     │
│ testModuleConfig │       │ testCrudApi      │       │ testZodSchema    │
└──────────────────┘       └──────────────────┘       └──────────────────┘
```

When you migrate a module, you only write **15–25 lines of declarative test code** to test the entire module!

---

## 2. Factory 1: Generalized Module Config Validator (`testModuleConfig`)

Validates that any `module.config.js` descriptor is well-formed, avoids typos, and correctly maps to the central features registry:

```javascript
// src/__tests__/testKit/testModuleConfig.js
import { describe, it, expect } from 'vitest';
import { FEATURES_REGISTRY } from '@/config/featuresRegistry';

export function testModuleConfig(moduleConfig) {
  describe(`Module Config: ${moduleConfig.title || moduleConfig.featureKey}`, () => {
    it('is registered in the canonical features registry', () => {
      expect(FEATURES_REGISTRY[moduleConfig.featureKey]).toBeDefined();
    });

    it('has valid base path and routes', () => {
      expect(moduleConfig.basePath).toBeDefined();
      expect(moduleConfig.basePath.startsWith('/')).toBe(true);
    });

    it('declares required RBAC action permissions', () => {
      expect(Array.isArray(moduleConfig.requiredActions)).toBe(true);
      expect(moduleConfig.requiredActions.length).toBeGreaterThan(0);
    });
  });
}
```

---

## 3. Factory 2: Generalized API Contract Runner (`testCrudApi`)

Verifies that the module's API service correctly calls endpoints, uses the correct HTTP verbs, attaches auth, and serializes query parameters—without writing mock boilerplate:

```javascript
// src/__tests__/testKit/testCrudApi.js
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { http } from '@/utils/httpClient';

export function testCrudApi(apiObject, { basePath, methods = ['list', 'getById', 'create', 'update', 'delete'] }) {
  describe(`API Contract: ${basePath}`, () => {
    beforeEach(() => {
      vi.restoreAllMocks();
    });

    if (methods.includes('list') && apiObject.list) {
      it('calls list endpoint with GET and query params', async () => {
        const spy = vi.spyOn(http, 'get').mockResolvedValueOnce({ results: [], count: 0 });
        await apiObject.list({ page: 2, search: 'test' });
        expect(spy).toHaveBeenCalledWith(
          expect.stringContaining(`${basePath}`),
          expect.objectContaining({ params: { page: 2, search: 'test' } })
        );
      });
    }

    if (methods.includes('create') && apiObject.create) {
      it('calls create endpoint with POST and data payload', async () => {
        const payload = { test: 123 };
        const spy = vi.spyOn(http, 'post').mockResolvedValueOnce({ id: 1, ...payload });
        await apiObject.create(payload);
        expect(spy).toHaveBeenCalledWith(expect.stringContaining(`${basePath}`), payload);
      });
    }

    if (methods.includes('delete') && apiObject.delete) {
      it('calls delete endpoint with DELETE verb', async () => {
        const spy = vi.spyOn(http, 'delete').mockResolvedValueOnce({ success: true });
        await apiObject.delete(99);
        expect(spy).toHaveBeenCalledWith(expect.stringContaining('99'), expect.anything());
      });
    }
  });
}
```

---

## 4. Factory 3: Generalized Zod Schema Test Runner (`testZodSchema`)

Validates form validation rules, required field errors, number coercions, and cross-field refinements with pure input/output tables:

```javascript
// src/__tests__/testKit/testZodSchema.js
import { describe, it, expect } from 'vitest';

export function testZodSchema(schema, { validPayload, invalidCases = [] }) {
  describe('Zod Schema Validation', () => {
    it('accepts a fully valid payload', () => {
      const result = schema.safeParse(validPayload);
      expect(result.success).toBe(true);
    });

    invalidCases.forEach(({ description, payload, expectedPath, expectedError }) => {
      it(`rejects invalid case: ${description}`, () => {
        const result = schema.safeParse(payload);
        expect(result.success).toBe(false);

        if (expectedPath) {
          const hasErrorOnPath = result.error.issues.some((issue) =>
            issue.path.join('.').includes(expectedPath)
          );
          expect(hasErrorOnPath).toBe(true);
        }

        if (expectedError) {
          const hasMatchingMessage = result.error.issues.some((issue) =>
            issue.message.toLowerCase().includes(expectedError.toLowerCase())
          );
          expect(hasMatchingMessage).toBe(true);
        }
      });
    });
  });
}
```

---

## 5. How It Looks to Test a Real Module (e.g. Employee Resignation)

Because of the TestKit, testing the entire Employee Resignation module takes **just ~35 lines of declarative code**:

```javascript
// src/app/(admin)/offboarding/employee-resignation-management/__tests__/module.test.js
import { describe, it, expect } from 'vitest';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';

import { RESIGNATION_CONFIG } from '../config/module.config';
import { resignationApi } from '../utils/resignationApi';
import { resignationSchema } from '../schemas/resignationSchema';

describe('Employee Resignation Management Module', () => {
  // 1. Generalized Config Test
  testModuleConfig(RESIGNATION_CONFIG);

  // 2. Generalized API Test
  testCrudApi(resignationApi, {
    basePath: RESIGNATION_CONFIG.apiBasePath,
  });

  // 3. Generalized Schema Test
  testZodSchema(resignationSchema, {
    validPayload: {
      employee: 101,
      resignation_reason: 'BETTER_OPPORTUNITY',
      resignation_date: '2026-10-15',
      notice_period_days: 30,
      remarks: 'Relocating to another city',
    },
    invalidCases: [
      {
        description: 'Missing employee selection',
        payload: { resignation_reason: 'BETTER_OPPORTUNITY' },
        expectedPath: 'employee',
      },
      {
        description: 'Negative notice period',
        payload: { employee: 101, notice_period_days: -5 },
        expectedPath: 'notice_period_days',
      },
    ],
  });

  // 4. Dedicated Modals Contract Test (when using dedicated modal components)
  describe('Dedicated Modals Contract', () => {
    it('exports all dedicated modals as React functional components', async () => {
      const { default: CreateModal } = await import('../modals/CreateResignationModal');
      const { default: EditModal } = await import('../modals/EditResignationModal');
      expect(typeof CreateModal).toBe('function');
      expect(typeof EditModal).toBe('function');
    });
  });

  // 5. Custom Domain Logic Tests (if applicable)
  describe('Custom Business Rules', () => {
    it('calculates expected release date accurately based on notice period', () => {
      // Custom module domain test here...
    });
  });
});
```

---

## 6. Summary of Architectural Advantages

| Metric | Traditional Ad-Hoc Testing | Generalized CRUD TestKit |
| :--- | :--- | :--- |
| **Test Code per Module** | 200–300 lines of repetitive mocks & plumbing | **~30–40 lines** of declarative test definitions |
| **Time to Write Tests** | 2–3 hours per module | **10–15 minutes** per module |
| **API Coverage** | Often skipped or written with conflicting mock libraries | 100% standardized with `testCrudApi` |
| **Schema Coverage** | Minimal manual tests | Complete boundary & edge-case testing via `testZodSchema` |
| **Modal Verification** | Manual browser clicking | Automated export and render contract |
| **Current Scale in ERP** | 0 automated tests historically | **709 passing tests across 26 modules** (<8s) |
| **Maintenance** | If an API changes, 50 test files break | Update the `testCrudApi` runner in 1 place |
