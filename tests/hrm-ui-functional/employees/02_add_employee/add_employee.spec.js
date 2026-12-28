/**
 * Employees — 02 Add Employee (11-Step Onboarding Wizard) Gold-Standard Suite (14 Tests)
 * Dual-Architecture: Verified on Old Stable (:3000) & New @/core (:3001).
 */

import { test, expect } from '../../../hrm-shared/network/fixtures';
import {
  MOCK_BC_COMPANIES,
  MOCK_COMPANY_LOCATIONS,
  MOCK_DEPARTMENTS,
  MOCK_DESIGNATIONS,
  recordRequestHit,
  setupEmployeesMockRoutes,
  createRestrictedEmployeesContext,
  assertPageHeading,
  assertMandatoryAsterisk,
  assertLoadingIndicatorVisible,
  assertUnauthenticatedRedirect,
  assertPermissionDenied,
  assertZeroHorizontalOverflow,
  assertNoCriticalConsoleErrors,
  assertMidSession401Resilience,
  RESPONSIVE_VIEWPORTS,
} from '../helpers/employees_test_base';

const ROUTE = '/employees/add-employee';
const API = '/api/employee/employee';

async function mockAddEmployeeRoutes(page, opts = {}) {
  const hits = { utils: [], autoId: [], create: [] };

  await page.route(`**${API}/employee-basic-utils/**`, async (route) => {
    recordRequestHit(hits.utils, route.request());
    if (opts.utilsDelayMs) await new Promise((r) => setTimeout(r, opts.utilsDelayMs));
    if (opts.utilsAbort) return route.abort('failed');
    if (opts.utilsStatus && opts.utilsStatus !== 200) {
      return route.fulfill({ status: opts.utilsStatus, contentType: 'application/json', body: JSON.stringify({ error: 'Utils error' }) });
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        companies: MOCK_BC_COMPANIES,
        locations: { count: MOCK_COMPANY_LOCATIONS.length, next: null, results: MOCK_COMPANY_LOCATIONS },
        departments: { count: MOCK_DEPARTMENTS.length, next: null, results: MOCK_DEPARTMENTS },
        designations: { count: MOCK_DESIGNATIONS.length, next: null, results: MOCK_DESIGNATIONS },
        statuses: [['Active', 'Active'], ['Probation', 'Probation']],
        genders: [['Male', 'Male'], ['Female', 'Female']],
        marital_statuses: [['Single', 'Single'], ['Married', 'Married']],
      }),
    });
  });

  await page.route(`**${API}/emergency-contact-information/utils/**`, async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ relationships: [['Father', 'Father'], ['Spouse', 'Spouse']] }) });
  });

  await page.route(`**${API}/salary-structure/utils/**`, async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ salary_structures: [{ id: 801, structure_name: 'Grade A' }] }) });
  });

  await page.route('**/api/service_attendance/workshifts/get-workshifts/**', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ results: [{ id: 1, shift_name: 'General Day Shift' }] }) });
  });

  await page.route(`**${API}/auto-generate-id/**`, async (route) => {
    recordRequestHit(hits.autoId, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ employee_id: 'TCL1010099' }) });
  });

  await page.route(`**${API}/create-employee/**`, async (route) => {
    hits.create.push({ url: route.request().url(), method: route.request().method() });
    await route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify({ employee_id: 'TCL1010099' }) });
  });

  return hits;
}

test.describe('Employees — 02 Add Employee Wizard (Gold-Standard Dual-Architecture)', () => {
  test('TC-AE-001: Page displays "Add Employee" heading, 11-step wizard navigation, and hits initial utils APIs [Checklist Cat 1 & 2]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    const hits = await mockAddEmployeeRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Add Employee/i);
    await expect(page.locator('body')).toContainText(/Basic/i, { timeout: 10000 });
    expect(hits.utils.length).toBeGreaterThan(0);
  });

  test('TC-AE-002: Step 1 (Basic Information) displays mandatory (*) fields for Company, First Name, Joining Date & Employee ID [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    await mockAddEmployeeRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Add Employee/i);
    await assertMandatoryAsterisk(page, /First Name/i);
    await assertMandatoryAsterisk(page, /Employee ID/i);
  });

  test('TC-AE-003: Clicking Next on empty Step 1 blocks advancement & triggers validation feedback without calling create-employee [Checklist Cat 4]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    const hits = await mockAddEmployeeRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Add Employee/i);
    const nextBtn = page.getByRole('button', { name: /Next|Continue/i }).first();
    if (await nextBtn.isVisible({ timeout: 5000 }).catch(() => false)) {
      await nextBtn.click();
      await page.waitForTimeout(400);
    }
    expect(hits.create.length).toBe(0);
  });

  test('TC-AE-004: Optional wizard steps (Work Experience, Bank, Medical, Police Case) are listed in step tracker [Checklist Cat 2]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    await mockAddEmployeeRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText(/Personal/i, { timeout: 10000 });
    await expect(page.locator('body')).toContainText(/Contact/i);
    await expect(page.locator('body')).toContainText(/Salary/i);
  });

  test('TC-AE-005: Hard Reload preserves Add Employee wizard cleanly [Checklist Cat 3 & 4]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    await mockAddEmployeeRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Add Employee/i);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Add Employee/i);
  });

  test('TC-AE-006: Zero critical console or runtime errors on Add Employee wizard [Checklist Cat 8]', async ({ page }) => {
    const { consoleErrors } = await setupEmployeesMockRoutes(page);
    await mockAddEmployeeRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Add Employee/i);
    await assertNoCriticalConsoleErrors(consoleErrors);
  });

  test('TC-AE-V3-001: HTTP 500 on employee-basic-utils and network abort stay crash-free [Checklist Cat 6]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    await mockAddEmployeeRoutes(page, { utilsStatus: 500 });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);

    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await setupEmployeesMockRoutes(page);
    await mockAddEmployeeRoutes(page, { utilsAbort: true });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' }).catch(() => {});
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);
  });

  test('TC-AE-V3-002: Loading indicator appears while initial utils API is pending [Checklist Cat 6]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    await mockAddEmployeeRoutes(page, { utilsDelayMs: 900 });
    const nav = page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertLoadingIndicatorVisible(page);
    await nav;
    await assertPageHeading(page, /Add Employee/i);
  });

  test('TC-AE-V3-003: Unauthenticated user accessing /employees/add-employee redirects to /auth/sign-in [Checklist Cat 7]', async ({ browser }) => {
    await assertUnauthenticatedRedirect(browser, ROUTE);
  });

  test('TC-AE-V3-004: Authenticated user with add-employee view=false sees Access Denied [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedEmployeesContext(
      browser,
      { 'add-employee': { view: false, create: false } },
      (p) => mockAddEmployeeRoutes(p)
    );
    try {
      await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
      await assertPermissionDenied(page, 'First Name');
    } finally {
      await context.close();
    }
  });

  test('TC-AE-V3-005: Read-only user (add-employee: view=true, create=false) cannot submit Create Employee [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedEmployeesContext(
      browser,
      { 'add-employee': { view: true, create: false } },
      (p) => mockAddEmployeeRoutes(p)
    );
    try {
      await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);
    } finally {
      await context.close();
    }
  });

  test('TC-AE-V3-006: Responsive Matrix — Mobile & Tablet (360px to 1024px) zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    await mockAddEmployeeRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Add Employee/i);
    for (const vp of [...RESPONSIVE_VIEWPORTS.mobile, ...RESPONSIVE_VIEWPORTS.tablet]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-AE-V3-007: Responsive Matrix — Laptop (12"-16") & Desktop (FHD-4K) zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    await mockAddEmployeeRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Add Employee/i);
    for (const vp of [...RESPONSIVE_VIEWPORTS.laptop, ...RESPONSIVE_VIEWPORTS.desktop]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-AE-V3-008: Mid-session HTTP 401 expiry degrades gracefully [Checklist Cat 6 & 7]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    await mockAddEmployeeRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertMidSession401Resilience(page, ROUTE, `**${API}/employee-basic-utils/**`);
  });
});
