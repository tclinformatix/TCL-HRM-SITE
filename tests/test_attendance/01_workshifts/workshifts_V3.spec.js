/**
 * Work Shifts — Edge-Case & Enterprise Coverage Suite (V3)
 *
 * Completes 100% coverage of all 10 Frontend SQA Checklist categories
 * when combined with `workshifts.spec.js` and `workshifts_V1.spec.js`:
 *
 *   - TC-WS-V3-001: Empty-State Handling (Checklist Cat 5)
 *   - TC-WS-V3-002: API Error Handling — 500 on Fetch & 400 on Create (Checklist Cat 4)
 *   - TC-WS-V3-003: Unauthenticated User Redirect to /auth/sign-in (Checklist Cat 9)
 *   - TC-WS-V3-004: Read-Only Permission Guard Hides Create Action (Checklist Cat 9)
 *   - TC-WS-V3-005: Responsive Mobile (375x812) & Tablet (768x1024) Layout Check (Checklist Cat 8)
 */

import { test, expect } from '@playwright/test';
import {
  setupAttendanceMockRoutes,
  MOCK_WORKSHIFTS,
} from '../helpers/attendance_test_base';
import {
  assertNoConsoleErrors,
  openDropdownByLabel,
  getOpenDropdownMenu,
} from '../helpers/checklist_assertions';

const READ_ONLY_MOCK_JWT =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyX2lkIjoyLCJlbXBsb3llZV9pZCI6IlRDTDEwMDk5IiwidXNlcm5hbWUiOiJ2aWV3ZXIiLCJuYW1lIjoiUmVhZCBPbmx5IFVzZXIiLCJlbWFpbCI6InZpZXdlckB0Y2wuY29tIiwic3VwZXJfdXNlciI6ZmFsc2UsImlzX3N1cGVydXNlciI6ZmFsc2UsImlhdCI6MTcwMDAwMDAwMCwiZXhwIjoyNTI0NjA4NDAwfQ.e2e_mock_signature_readonly';

async function mockWorkShiftUtils(page) {
  await page.route('**/api/service_attendance/workshifts/utils/**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        companies: [{ id: 1, name: 'Tanvir Constructions Limited', code: 'TCL' }],
        locations: {
          results: [{ id: 10, name: "Motijheel Children's Park", location_code: 'MCP-01', company: 1 }],
          count: 1,
          next: null,
        },
        departments: {
          results: [{ id: 20, name: 'Project Accounts', department_code: 'PA-01', company: 1 }],
          count: 1,
          next: null,
        },
      }),
    });
  });
}

test.describe('Work Shifts V3 — Edge-Case, Error Handling, Auth & Responsive Suite', () => {
  // =========================================================================
  // 1. EMPTY STATE (Checklist Cat 5)
  // =========================================================================
  test('TC-WS-V3-001: Empty workshift list renders clean empty-state message without crashing [Checklist Cat 5]', async ({ page }) => {
    const { consoleErrors } = await setupAttendanceMockRoutes(page);
    await mockWorkShiftUtils(page);

    await page.route('**/api/service_attendance/workshifts/fetch-all/**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          results: [],
          count: 0,
          current_page: 1,
          total_pages: 1,
          next: null,
          previous: null,
        }),
      });
    });

    await page.goto('/attendance/workshifts');
    await page.waitForLoadState('domcontentloaded');

    const tableBody = page.locator('table tbody').first();
    await expect(tableBody).toBeVisible({ timeout: 10000 });
    await expect(tableBody).toContainText(/no work shifts found|no records found|no data/i, { timeout: 10000 });

    assertNoConsoleErrors(consoleErrors);
  });

  // =========================================================================
  // 2. API ERROR HANDLING — 500 on Fetch & 400 on Create (Checklist Cat 4)
  // =========================================================================
  test('TC-WS-V3-002: Frontend handles 500 fetch error and 400 create validation error gracefully [Checklist Cat 4]', async ({ page }) => {
    await setupAttendanceMockRoutes(page);
    await mockWorkShiftUtils(page);

    // Part A: 500 Server Error on fetch-all must not white-screen or crash the app
    let failFetch = true;
    await page.route('**/api/service_attendance/workshifts/fetch-all/**', async (route) => {
      if (failFetch) {
        await route.fulfill({
          status: 500,
          contentType: 'application/json',
          body: JSON.stringify({ detail: 'Internal server error' }),
        });
      } else {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            results: MOCK_WORKSHIFTS,
            count: MOCK_WORKSHIFTS.length,
            current_page: 1,
            total_pages: 1,
          }),
        });
      }
    });

    await page.goto('/attendance/workshifts');
    await page.waitForLoadState('domcontentloaded');

    // App shell and error alert/toast or empty table remain intact (no unhandled crash screen)
    await expect(page.locator('body')).not.toContainText(/application error: a client-side exception/i);
    await expect(page.locator('.alert, [role="alert"], [role="status"], table').first()).toBeVisible({ timeout: 10000 });

    // Part B: 400 Bad Request on POST /workshifts/create/ keeps modal open and shows error feedback
    failFetch = false;
    let createAttempted = false;
    await page.route('**/api/service_attendance/workshifts/create/**', async (route) => {
      createAttempted = true;
      await route.fulfill({
        status: 400,
        contentType: 'application/json',
        body: JSON.stringify({
          error: 'Work shift with this name already exists.',
          name: ['Work shift with this name already exists.'],
        }),
      });
    });

    await page.reload();
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('table tbody')).toContainText('General Day Shift', { timeout: 10000 });

    const createBtn = page.getByRole('button', { name: /create work shift/i }).first();
    await createBtn.click();

    const modal = page.locator('.modal-dialog, [role="dialog"]').first();
    await expect(modal).toBeVisible({ timeout: 8000 });

    await openDropdownByLabel(modal, 'Location');
    await getOpenDropdownMenu(page).getByText("Motijheel Children's Park").first().click();

    await openDropdownByLabel(modal, 'Department');
    await getOpenDropdownMenu(page).getByText('Project Accounts').first().click();

    const nameInput = modal.locator('input[name="name"], input[placeholder*="Morning Shift"], input[placeholder*="Shift Name"]').first();
    await nameInput.fill('Duplicate Shift Name');

    const submitBtn = modal.getByRole('button', { name: /create work shift/i }).first();
    await expect(submitBtn).toBeEnabled({ timeout: 5000 });
    await submitBtn.click();

    await expect.poll(() => createAttempted, { timeout: 8000 }).toBe(true);
    // Modal stays open so user doesn't lose entered data, and error feedback is displayed
    await expect(modal).toBeVisible();
    await expect(page.locator('.invalid-feedback, .text-danger, [role="status"], [role="alert"]').filter({ hasText: /already exists|failed|error/i }).first()).toBeVisible({ timeout: 5000 });
  });

  // =========================================================================
  // 3. AUTHENTICATION GUARD — Unauthenticated Redirect (Checklist Cat 9)
  // =========================================================================
  test('TC-WS-V3-003: Unauthenticated user accessing /attendance/workshifts is redirected to /auth/sign-in [Checklist Cat 9]', async ({ browser }) => {
    // Fresh context with zero cookies / zero localStorage / zero sessionStorage
    const unauthContext = await browser.newContext({
      storageState: { cookies: [], origins: [] },
    });
    const page = await unauthContext.newPage();

    await page.route('**/api/auth/token/refresh/**', async (route) => {
      await route.fulfill({
        status: 401,
        contentType: 'application/json',
        body: JSON.stringify({ detail: 'Authentication credentials were not provided.' }),
      });
    });

    await page.goto('/attendance/workshifts');
    await expect(page).toHaveURL(/\/auth\/sign-in/, { timeout: 15000 });

    await unauthContext.close();
  });

  // =========================================================================
  // 4. PERMISSION GUARD — Read-Only User Cannot See Create (Checklist Cat 9)
  // =========================================================================
  test('TC-WS-V3-004: Read-only user with view-only permission sees table but cannot see Create button [Checklist Cat 9]', async ({ browser }) => {
    const readOnlyContext = await browser.newContext({
      storageState: { cookies: [], origins: [] },
    });
    const page = await readOnlyContext.newPage();

    // Inject non-superuser JWT before page scripts execute
    await page.addInitScript(({ token }) => {
      sessionStorage.setItem('sec_access_token', token);
      localStorage.setItem('sec_access_token', token);
      localStorage.setItem('auth_session', '1');
      localStorage.setItem('employee_id', 'TCL10099');
      localStorage.setItem(
        'user_data',
        JSON.stringify({
          id: 2,
          employee_id: 'TCL10099',
          name: 'Read Only User',
          super_user: false,
          is_superuser: false,
        })
      );
    }, { token: READ_ONLY_MOCK_JWT });

    await page.route('**/api/auth/token/refresh/**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ access: READ_ONLY_MOCK_JWT }),
      });
    });

    await page.route('**/api/**/branding/**', async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ app_name: 'Nexora HRM' }) });
    });
    await page.route('**/api/**/notifications/**', async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ results: [], count: 0 }) });
    });

    // Grant ONLY view=true; deny create, update, delete, audit-view-model
    await page.route('**/api/service_permission/**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          results: [
            { feature_name: 'workshifts', action_name: 'view', has_permission: true },
            { feature_name: 'workshifts', action_name: 'create', has_permission: false },
            { feature_name: 'workshifts', action_name: 'update', has_permission: false },
            { feature_name: 'workshifts', action_name: 'delete', has_permission: false },
            { feature_name: 'workshifts', action_name: 'audit-view', has_permission: false },
            { feature_name: 'workshifts', action_name: 'audit-view-model', has_permission: false },
          ],
        }),
      });
    });

    await mockWorkShiftUtils(page);
    await page.route('**/api/service_attendance/workshifts/fetch-all/**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          results: MOCK_WORKSHIFTS,
          count: MOCK_WORKSHIFTS.length,
          current_page: 1,
          total_pages: 1,
        }),
      });
    });

    await page.goto('/attendance/workshifts');
    await page.waitForLoadState('domcontentloaded');

    // View permission works -> table displays workshifts
    await expect(page.locator('table tbody')).toContainText('General Day Shift', { timeout: 10000 });

    // Create permission denied -> "Create Work Shift" button must NOT be visible
    await expect(page.getByRole('button', { name: /create work shift/i })).toHaveCount(0);

    await readOnlyContext.close();
  });

  // =========================================================================
  // 5. RESPONSIVE LAYOUT — Mobile (375x812) & Tablet (768x1024) (Checklist Cat 8)
  // =========================================================================
  test('TC-WS-V3-005: WorkShifts page renders cleanly on Mobile (375x812) and Tablet (768x1024) with no horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    const { consoleErrors } = await setupAttendanceMockRoutes(page);
    await mockWorkShiftUtils(page);

    await page.route('**/api/service_attendance/workshifts/fetch-all/**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          results: MOCK_WORKSHIFTS,
          count: MOCK_WORKSHIFTS.length,
          current_page: 1,
          total_pages: 1,
        }),
      });
    });

    // 1. Mobile viewport (375x812)
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/attendance/workshifts');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('table')).toBeVisible({ timeout: 10000 });

    const mobileOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    );
    expect(mobileOverflow, `Mobile horizontal overflow detected: ${mobileOverflow}px`).toBeLessThanOrEqual(16);

    // 2. Tablet viewport (768x1024)
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.waitForTimeout(250);
    await expect(page.locator('table tbody')).toContainText('General Day Shift');

    const tabletOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    );
    expect(tabletOverflow, `Tablet horizontal overflow detected: ${tabletOverflow}px`).toBeLessThanOrEqual(16);

    assertNoConsoleErrors(consoleErrors);
  });
});
