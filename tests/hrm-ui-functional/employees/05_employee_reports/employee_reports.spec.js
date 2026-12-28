/**
 * Employees — 05 Employee Reports Hub Unified Gold-Standard Suite (14 Tests)
 * Dual-Architecture: Verified on Old Stable (:3000) & New @/core (:3001).
 */

import { test, expect } from '../../../hrm-shared/network/fixtures';
import {
  MOCK_BC_COMPANIES,
  recordRequestHit,
  setupEmployeesMockRoutes,
  createRestrictedEmployeesContext,
  assertPageHeading,
  assertLoadingIndicatorVisible,
  assertUnauthenticatedRedirect,
  assertPermissionDenied,
  assertZeroHorizontalOverflow,
  assertNoCriticalConsoleErrors,
  assertMidSession401Resilience,
  RESPONSIVE_VIEWPORTS,
} from '../helpers/employees_test_base';

const ROUTE = '/employees/employee-reports';
const API = '/api/employee/reports';

const MOCK_EMP_CATALOGUE = {
  groups: [
    {
      key: 'workforce',
      label: 'Workforce Directory Reports',
      icon: 'solar:users-group-two-rounded-bold-duotone',
      description: 'Master directory, headcount movement, and completeness audits.',
      reports: [
        {
          slug: 'employee-master',
          group: 'workforce',
          title: 'Employee Master Directory',
          subtitle: 'Roster',
          description: 'Complete employee master list by department and location.',
          icon: 'solar:document-text-bold-duotone',
          orientation: 'landscape',
          filters: [],
        },
      ],
    },
  ],
};

const MOCK_EMP_PREVIEW = {
  file_name: 'employee_master.pdf',
  sub_title: 'Tanvir Constructions Limited',
  page: 1,
  total_pages: 1,
  total_count: 2,
  page_size: 25,
  sections: [
    { kind: 'cards', items: [{ label: 'Total Employees', value: 2 }, { label: 'Active', value: 2 }] },
    {
      kind: 'table',
      header: 'Employee Master List',
      columns: [
        { key: 'employee_id', label: 'Employee ID' },
        { key: 'name', label: 'Name' },
        { key: 'department', label: 'Department' },
        { key: 'status', label: 'Status' },
      ],
      rows: [{ employee_id: 'TCL1001', name: 'Arif Rahman', department: 'Software Engineering', status: 'Active' }],
    },
  ],
};

async function mockEmployeeReportsRoutes(page, opts = {}) {
  const hits = { catalogue: [], utils: [], preview: [], excel: [] };

  await page.route(`**${API}/catalogue/list/**`, async (route) => {
    recordRequestHit(hits.catalogue, route.request());
    if (opts.catalogueDelayMs) await new Promise((r) => setTimeout(r, opts.catalogueDelayMs));
    if (opts.catalogueAbort) return route.abort('failed');
    if (opts.catalogueStatus && opts.catalogueStatus !== 200) {
      return route.fulfill({ status: opts.catalogueStatus, contentType: 'application/json', body: JSON.stringify({ error: 'Catalogue error' }) });
    }
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(opts.empty ? { groups: [] } : MOCK_EMP_CATALOGUE) });
  });

  await page.route(`**${API}/catalogue/utils/**`, async (route) => {
    recordRequestHit(hits.utils, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ companies: MOCK_BC_COMPANIES }) });
  });

  await page.route(`**${API}/employee-master/preview/**`, async (route) => {
    recordRequestHit(hits.preview, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_EMP_PREVIEW) });
  });

  await page.route(`**${API}/employee-master/excel/**`, async (route) => {
    recordRequestHit(hits.excel, route.request());
    await route.fulfill({
      status: 200,
      headers: { 'content-type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'content-disposition': 'attachment; filename="employee_master.xlsx"', 'access-control-expose-headers': 'Content-Disposition' },
      body: Buffer.from('PK\x03\x04MOCK'),
    });
  });

  return hits;
}

test.describe('Employees — 05 Employee Reports (Gold-Standard Dual-Architecture)', () => {
  test('TC-ER-001: Catalogue displays "Employee Reports" heading and Employee Master Directory card [Checklist Cat 1 & 2]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    const hits = await mockEmployeeReportsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Employee Reports/i);
    await expect(page.locator('body')).toContainText(/Employee Master Directory/i, { timeout: 10000 });
    expect(hits.catalogue.length).toBeGreaterThan(0);
  });

  test('TC-ER-002: Opening report hits GET /employee-master/preview/ and renders KPI cards & table [Checklist Cat 1 & 5]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    const hits = await mockEmployeeReportsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await page.getByText(/Employee Master Directory/i).first().click();
    await expect(page).toHaveURL(/report=employee-master/, { timeout: 10000 });
    await expect.poll(() => hits.preview.length, { timeout: 10000 }).toBeGreaterThan(0);
    await expect(page.locator('body')).toContainText('Arif Rahman');
  });

  test('TC-ER-003: Download Excel hits GET /employee-master/excel/ cleanly [Checklist Cat 1 & 5]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    const hits = await mockEmployeeReportsRoutes(page);
    await page.goto(`${ROUTE}?report=employee-master&company=1`, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText('Arif Rahman', { timeout: 12000 });
    await page.getByRole('button', { name: /Download Excel|Excel/i }).first().click();
    await expect.poll(() => hits.excel.length, { timeout: 8000 }).toBeGreaterThan(0);
  });

  test('TC-ER-004: Back button returns to Report Catalogue & Hard Reload preserves open report [Checklist Cat 3 & 4]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    await mockEmployeeReportsRoutes(page);
    await page.goto(`${ROUTE}?report=employee-master&company=1`, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText('Arif Rahman', { timeout: 12000 });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText('Arif Rahman', { timeout: 12000 });
    await page.getByRole('button', { name: /Back/i }).first().click();
    await expect(page.locator('body')).toContainText(/Employee Master Directory/i);
  });

  test('TC-ER-005: Empty catalogue renders cleanly without crashing [Checklist Cat 2 & 6]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    await mockEmployeeReportsRoutes(page, { empty: true });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Employee Reports/i);
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);
  });

  test('TC-ER-006: Zero critical console errors across catalogue and preview [Checklist Cat 8]', async ({ page }) => {
    const { consoleErrors } = await setupEmployeesMockRoutes(page);
    await mockEmployeeReportsRoutes(page);
    await page.goto(`${ROUTE}?report=employee-master&company=1`, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText('Arif Rahman', { timeout: 12000 });
    await assertNoCriticalConsoleErrors(consoleErrors);
  });

  test('TC-ER-V3-001: HTTP 500 on catalogue and network abort stay crash-free [Checklist Cat 6]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    await mockEmployeeReportsRoutes(page, { catalogueStatus: 500 });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);

    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await setupEmployeesMockRoutes(page);
    await mockEmployeeReportsRoutes(page, { catalogueAbort: true });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' }).catch(() => {});
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);
  });

  test('TC-ER-V3-002: Loading indicator appears while catalogue fetch is pending [Checklist Cat 6]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    await mockEmployeeReportsRoutes(page, { catalogueDelayMs: 900 });
    const nav = page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertLoadingIndicatorVisible(page);
    await nav;
    await expect(page.locator('body')).toContainText(/Employee Master Directory/i);
  });

  test('TC-ER-V3-003: Unauthenticated user redirects to /auth/sign-in [Checklist Cat 7]', async ({ browser }) => {
    await assertUnauthenticatedRedirect(browser, ROUTE);
  });

  test('TC-ER-V3-004: Authenticated user with employee-reports view=false sees Access Denied [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedEmployeesContext(
      browser,
      { 'employee-reports': { view: false, export: false } },
      (p) => mockEmployeeReportsRoutes(p)
    );
    try {
      await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
      await assertPermissionDenied(page, 'Employee Master Directory');
    } finally {
      await context.close();
    }
  });

  test('TC-ER-V3-005: Read-only user (view=true, export=false) views report while View PDF & Download Excel are hidden [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedEmployeesContext(
      browser,
      { 'employee-reports': { view: true, export: false } },
      (p) => mockEmployeeReportsRoutes(p)
    );
    try {
      await page.goto(`${ROUTE}?report=employee-master&company=1`, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('body')).toContainText('Arif Rahman', { timeout: 12000 });
      await expect(page.getByRole('button', { name: /View PDF/i })).toHaveCount(0);
      await expect(page.getByRole('button', { name: /Download Excel/i })).toHaveCount(0);
    } finally {
      await context.close();
    }
  });

  test('TC-ER-V3-006: Responsive Matrix — Mobile & Tablet (360px to 1024px) zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    await mockEmployeeReportsRoutes(page);
    await page.goto(`${ROUTE}?report=employee-master&company=1`, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText('Arif Rahman', { timeout: 12000 });
    for (const vp of [...RESPONSIVE_VIEWPORTS.mobile, ...RESPONSIVE_VIEWPORTS.tablet]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-ER-V3-007: Responsive Matrix — Laptop (12"-16") & Desktop (FHD-4K) zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    await mockEmployeeReportsRoutes(page);
    await page.goto(`${ROUTE}?report=employee-master&company=1`, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText('Arif Rahman', { timeout: 12000 });
    for (const vp of [...RESPONSIVE_VIEWPORTS.laptop, ...RESPONSIVE_VIEWPORTS.desktop]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-ER-V3-008: Mid-session HTTP 401 expiry degrades gracefully [Checklist Cat 6 & 7]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    await mockEmployeeReportsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertMidSession401Resilience(page, ROUTE, `**${API}/catalogue/list/**`);
  });
});
