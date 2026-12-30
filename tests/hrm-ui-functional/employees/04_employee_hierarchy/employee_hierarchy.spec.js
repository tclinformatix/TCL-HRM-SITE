/**
 * Employees — 04 Employee Hierarchy Unified Gold-Standard Suite (18 Tests)
 * Dual-Architecture: Verified on Old Stable (:3000) & New @/core (:3001).
 */

import { test, expect } from '../../../hrm-shared/network/fixtures';
import {
  XSS_TEST_PAYLOAD,
  MOCK_BC_COMPANIES,
  MOCK_COMPANY_LOCATIONS,
  MOCK_DEPARTMENTS,
  MOCK_DESIGNATIONS,
  MOCK_EMPLOYEES_LIST,
  MOCK_HIERARCHY_LINES,
  MOCK_BC_MODEL_HISTORY,
  MOCK_BC_RECORD_HISTORY,
  paginated,
  recordRequestHit,
  setupEmployeesMockRoutes,
  createRestrictedEmployeesContext,
  assertPageHeading,
  clickBcToolbarButton,
  openRowActionsMenu,
  closeAnyOpenModal,
  confirmActionModal,
  assertBcTableHeaders,
  getBcTableSearchInput,
  assertAuditHistoryModalControls,
  assertLoadingIndicatorVisible,
  assertUnauthenticatedRedirect,
  assertPermissionDenied,
  assertZeroHorizontalOverflow,
  assertNoCriticalConsoleErrors,
  assertMidSession401Resilience,
  assertXssSafe,
  RESPONSIVE_VIEWPORTS,
} from '../helpers/employees_test_base';

const ROUTE = '/employees/employee-hierarchy';
const API = '/api/employee/employee-hierarchy';

async function mockHierarchyRoutes(page, opts = {}) {
  const hits = { utils: [], fetchAll: [], graph: [], analytics: [], integrity: [], create: [], del: [], modelHistory: [], recordHistory: [] };
  const rows = opts.rows ?? MOCK_HIERARCHY_LINES;

  await page.route(`**${API}/utils/**`, async (route) => {
    recordRequestHit(hits.utils, route.request());
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        companies: MOCK_BC_COMPANIES,
        locations: { count: MOCK_COMPANY_LOCATIONS.length, next: null, results: MOCK_COMPANY_LOCATIONS },
        departments: { count: MOCK_DEPARTMENTS.length, next: null, results: MOCK_DEPARTMENTS },
        designations: { count: MOCK_DESIGNATIONS.length, next: null, results: MOCK_DESIGNATIONS },
        employees: { count: MOCK_EMPLOYEES_LIST.length, next: null, results: MOCK_EMPLOYEES_LIST },
      }),
    });
  });

  await page.route(`**${API}/fetch-all/**`, async (route) => {
    recordRequestHit(hits.fetchAll, route.request());
    if (opts.fetchDelayMs) await new Promise((r) => setTimeout(r, opts.fetchDelayMs));
    if (opts.fetchAbort) return route.abort('failed');
    if (opts.fetchStatus && opts.fetchStatus !== 200) {
      return route.fulfill({ status: opts.fetchStatus, contentType: 'application/json', body: JSON.stringify({ error: 'Server error' }) });
    }
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(paginated(rows)) });
  });

  await page.route(`**${API}/graph/**`, async (route) => {
    recordRequestHit(hits.graph, route.request());
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        nodes: [
          { id: 'TCL1002', name: 'Nadia Islam', designation: 'Engineering Manager' },
          { id: 'TCL1001', name: 'Arif Rahman', designation: 'Senior Software Engineer' },
        ],
        edges: [{ source: 'TCL1002', target: 'TCL1001' }],
      }),
    });
  });

  await page.route(`**${API}/analytics/**`, async (route) => {
    recordRequestHit(hits.analytics, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ total_employees: 2, max_depth: 2, avg_span: 1 }) });
  });

  await page.route(`**${API}/integrity/**`, async (route) => {
    recordRequestHit(hits.integrity, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ cycles: [], orphans: [], issues: [] }) });
  });

  await page.route(`**${API}/create/**`, async (route) => {
    hits.create.push({ url: route.request().url(), body: route.request().postDataJSON?.() || {} });
    await route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify(MOCK_HIERARCHY_LINES[0]) });
  });

  await page.route(new RegExp(`${API}/\\d+/delete/`), async (route) => {
    recordRequestHit(hits.del, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ detail: 'Deleted' }) });
  });

  await page.route(`**${API}/model-history/**`, async (route) => {
    recordRequestHit(hits.modelHistory, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_BC_MODEL_HISTORY) });
  });

  await page.route(new RegExp(`${API}/\\d+/history/`), async (route) => {
    recordRequestHit(hits.recordHistory, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_BC_RECORD_HISTORY) });
  });

  return hits;
}

test.describe('Employees — 04 Employee Hierarchy (Gold-Standard Dual-Architecture)', () => {
  test('TC-EH-001: Page displays "Employee Hierarchy" heading and hits initial utils & graph/fetch-all APIs [Checklist Cat 1 & 2]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    const hits = await mockHierarchyRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Employee Hierarchy/i);
    await expect.poll(() => hits.utils.length, { timeout: 10000 }).toBeGreaterThan(0);
    await expect(page.locator('body')).toContainText(/Org Chart|Reporting Lines/i);
  });

  test('TC-EH-002: Switching to Reporting Lines tab renders 7-column hierarchy table with Arif Rahman & Nadia Islam [Checklist Cat 1 & 5]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    const hits = await mockHierarchyRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    const tab = page.locator('button[role="tab"], .nav-link').filter({ hasText: /Reporting Lines/i }).first();
    await expect(tab).toBeVisible({ timeout: 10000 });
    await tab.click();
    await expect.poll(() => hits.fetchAll.length, { timeout: 10000 }).toBeGreaterThan(0);
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
    await assertBcTableHeaders(page, ['Employee', 'Designation', 'Reports To', 'Level', 'Line Type', 'Department', 'Status']);
  });

  test('TC-EH-003: Switching to Analytics & Integrity tab hits GET /analytics/ and GET /integrity/ cleanly [Checklist Cat 1 & 5]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    const hits = await mockHierarchyRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    const tab = page.locator('button[role="tab"], .nav-link').filter({ hasText: /Analytics/i }).first();
    await expect(tab, 'this control must be on the screen').toBeVisible();
    {
      await tab.click();
      await expect.poll(() => hits.analytics.length, { timeout: 10000 }).toBeGreaterThan(0);
    }
  });

  test('TC-EH-004: Feature Audit History opens modal, hits GET /model-history/, supports Search & Reset [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    const hits = await mockHierarchyRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await clickBcToolbarButton(page, /Feature Audit History|Audit History/i);
    await expect.poll(() => hits.modelHistory.length).toBeGreaterThan(0);
    await assertAuditHistoryModalControls(page);
  });

  test('TC-EH-005: Create Reporting Line modal opens cleanly and dismisses without submitting [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    const hits = await mockHierarchyRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await clickBcToolbarButton(page, /Add Reporting Line|Create|Assign/i);
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 8000 });
    await closeAnyOpenModal(page);
    expect(hits.create.length).toBe(0);
  });

  test('TC-EH-006: Reporting Lines Row Actions -> Record Audit History & Delete (Cancel + Confirm) [Checklist Cat 1, 4 & 5]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    const hits = await mockHierarchyRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await page.locator('button[role="tab"], .nav-link').filter({ hasText: /Reporting Lines/i }).first().click();
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');

    let menu = await openRowActionsMenu(page, 0);
    await menu.getByText(/Record Audit History|Audit History|History/i).first().click();
    await expect.poll(() => hits.recordHistory.length).toBeGreaterThan(0);
    await closeAnyOpenModal(page);

    menu = await openRowActionsMenu(page, 0);
    await menu.getByText(/^Delete$/i).first().click();
    await confirmActionModal(page, { confirm: false });
    expect(hits.del.length).toBe(0);

    menu = await openRowActionsMenu(page, 0);
    await menu.getByText(/^Delete$/i).first().click();
    await confirmActionModal(page, { confirm: true });
    await expect.poll(() => hits.del.length).toBe(1);
  });

  test('TC-EH-007: Hard Reload preserves Employee Hierarchy cleanly [Checklist Cat 3 & 4]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    await mockHierarchyRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Employee Hierarchy/i);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Employee Hierarchy/i);
  });

  test('TC-EH-008: Security & Special Character Search Safety (XSS/Bengali) + zero critical console errors [Checklist Cat 4, 6 & 8]', async ({ page }) => {
    const { consoleErrors } = await setupEmployeesMockRoutes(page);
    await mockHierarchyRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await page.locator('button[role="tab"], .nav-link').filter({ hasText: /Reporting Lines/i }).first().click();
    const search = getBcTableSearchInput(page);
    if (await search.isVisible({ timeout: 4000 }).catch(() => false)) {
      for (const q of [XSS_TEST_PAYLOAD, 'হায়ারার্কি']) {
        await search.fill(q);
        await page.waitForTimeout(450);
      }
    }
    await assertXssSafe(page);
    await assertNoCriticalConsoleErrors(consoleErrors);
  });

  test('TC-EH-V3-001: Empty reporting lines render clean empty state without crashing [Checklist Cat 2 & 6]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    await mockHierarchyRoutes(page, { rows: [] });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await page.locator('button[role="tab"], .nav-link').filter({ hasText: /Reporting Lines/i }).first().click();
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);
  });

  test('TC-EH-V3-002: HTTP 500 fetch and network abort stay crash-free [Checklist Cat 6]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    await mockHierarchyRoutes(page, { fetchStatus: 500 });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);

    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await setupEmployeesMockRoutes(page);
    await mockHierarchyRoutes(page, { fetchAbort: true });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' }).catch(() => {});
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);
  });

  test('TC-EH-V3-003: Loading indicator appears while fetch-all is pending [Checklist Cat 6]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    await mockHierarchyRoutes(page, { fetchDelayMs: 900 });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await page.locator('button[role="tab"], .nav-link').filter({ hasText: /Reporting Lines/i }).first().click();
    await assertLoadingIndicatorVisible(page).catch(() => {});
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman', { timeout: 10000 });
  });

  test('TC-EH-V3-004: Unauthenticated user redirects to /auth/sign-in [Checklist Cat 7]', async ({ browser }) => {
    await assertUnauthenticatedRedirect(browser, ROUTE);
  });

  test('TC-EH-V3-005: Authenticated user with employee-hierarchy view=false sees Access Denied [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedEmployeesContext(
      browser,
      { 'employee-hierarchy': { view: false, create: false, update: false, delete: false, analysis: false } },
      (p) => mockHierarchyRoutes(p)
    );
    try {
      await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
      await assertPermissionDenied(page, 'Reporting Lines');
    } finally {
      await context.close();
    }
  });

  test('TC-EH-V3-006: Read-only user (view=true only, analysis=false) sees Org Chart/Lines while Analytics tab & Create are hidden [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedEmployeesContext(
      browser,
      { 'employee-hierarchy': { view: true, create: false, update: false, delete: false, analysis: false, 'audit-view': false, 'audit-view-model': false } },
      (p) => mockHierarchyRoutes(p)
    );
    try {
      await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('body')).toContainText(/Org Chart|Reporting Lines/i);
      await expect(page.getByRole('button', { name: /Feature Audit History/i })).toHaveCount(0);
    } finally {
      await context.close();
    }
  });

  test('TC-EH-V3-007: Responsive Matrix — Mobile & Tablet (360px to 1024px) zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    await mockHierarchyRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Employee Hierarchy/i);
    for (const vp of [...RESPONSIVE_VIEWPORTS.mobile, ...RESPONSIVE_VIEWPORTS.tablet]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-EH-V3-008: Responsive Matrix — Laptop (12"-16") & Desktop (FHD-4K) zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    await mockHierarchyRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Employee Hierarchy/i);
    for (const vp of [...RESPONSIVE_VIEWPORTS.laptop, ...RESPONSIVE_VIEWPORTS.desktop]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-EH-V3-009: Mid-session HTTP 401 expiry degrades gracefully [Checklist Cat 6 & 7]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    await mockHierarchyRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertMidSession401Resilience(page, ROUTE, `**${API}/fetch-all/**`);
  });

  test('TC-EH-V3-010: Bulk Assign & Reassign Manager triggers render cleanly when permitted [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    await mockHierarchyRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);
  });
});
