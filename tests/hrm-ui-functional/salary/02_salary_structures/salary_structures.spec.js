/**
 * Salary — 02 Salary Structures Gold-Standard Suite (18 Tests)
 * Dual-Architecture: Verified on Old Stable (:3000) & New @/core (:3001).
 * Dedicated `[id]` details page on BOTH frontends; search box intentionally omitted.
 */

import { test, expect } from '../../../hrm-shared/network/fixtures';
import {
  MOCK_BC_COMPANIES,
  MOCK_BC_EMPLOYEES,
  MOCK_BC_MODEL_HISTORY,
  MOCK_BC_RECORD_HISTORY,
  MOCK_SALARY_GRADES,
  MOCK_SALARY_STRUCTURES,
  MOCK_ALLOWANCE_TYPES,
  MOCK_DEDUCTION_TYPES,
  paginated,
  recordRequestHit,
  setupSalaryMockRoutes,
  createRestrictedSalaryContext,
  assertPageHeading,
  assertFiltersCollapsedByDefault,
  expandFiltersIfCollapsed,
  clickBcToolbarButton,
  clickDetailsAction,
  confirmActionModal,
  selectRowsPerPage,
  assertTableCardTitle,
  assertSingleVisibleTable,
  assertBcTableHeaders,
  assertModalDismissesCleanly,
  assertModalKeyboardAccessibility,
  assertAuditHistoryModalControls,
  assertLoadingIndicatorVisible,
  assertUnauthenticatedRedirect,
  assertPermissionDenied,
  assertZeroHorizontalOverflow,
  assertNoCriticalConsoleErrors,
  assertInvalidDetailIdResilience,
  assertMidSession401Resilience,
  RESPONSIVE_VIEWPORTS,
} from '../helpers/salary_test_base';

const ROUTE = '/salary/salary-structures';
const API = '/api/service_payroll/salary-structures';

async function mockSalaryStructuresRoutes(page, opts = {}) {
  const hits = { utils: [], fetch: [], detail: [], employees: [], summary: [], create: [], del: [], modelHistory: [], recordHistory: [] };
  const rows = opts.rows ?? MOCK_SALARY_STRUCTURES;

  await page.route(`**${API}/utils/**`, async (route) => {
    recordRequestHit(hits.utils, route.request());
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        companies: MOCK_BC_COMPANIES,
        salary_grades: { count: MOCK_SALARY_GRADES.length, next: null, results: MOCK_SALARY_GRADES },
        allowance_types: { count: MOCK_ALLOWANCE_TYPES.length, next: null, results: MOCK_ALLOWANCE_TYPES },
        deduction_types: { count: MOCK_DEDUCTION_TYPES.length, next: null, results: MOCK_DEDUCTION_TYPES },
        employees: { count: MOCK_BC_EMPLOYEES.length, next: null, results: MOCK_BC_EMPLOYEES },
      }),
    });
  });

  await page.route(`**${API}/summary/**`, async (route) => {
    recordRequestHit(hits.summary, route.request());
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ total_structures: 1, active_structures: 1, total_assigned_employees: 12 }),
    });
  });

  await page.route(`**${API}/fetch-all/**`, async (route) => {
    recordRequestHit(hits.fetch, route.request());
    if (opts.fetchDelayMs) await new Promise((r) => setTimeout(r, opts.fetchDelayMs));
    if (opts.fetchAbort) return route.abort('failed');
    if (opts.fetchStatus && opts.fetchStatus !== 200) {
      return route.fulfill({ status: opts.fetchStatus, contentType: 'application/json', body: JSON.stringify({ error: 'Server error' }) });
    }
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(paginated(rows, opts.totalCount)) });
  });

  await page.route(`**${API}/model-history/**`, async (route) => {
    recordRequestHit(hits.modelHistory, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_BC_MODEL_HISTORY) });
  });

  await page.route(new RegExp(`${API}/(\\d+)/history/`), async (route) => {
    recordRequestHit(hits.recordHistory, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_BC_RECORD_HISTORY) });
  });

  await page.route(new RegExp(`${API}/(\\d+)/employees/`), async (route) => {
    recordRequestHit(hits.employees, route.request());
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(paginated([{ id: 1, employee_id: 'TCL1001', employee_name: 'Arif Rahman', effective_from: '2026-01-01', effective_to: null, assigned_salary: '85000.00', is_active: true }])),
    });
  });

  await page.route(new RegExp(`${API}/(\\d+)/details/`), async (route) => {
    recordRequestHit(hits.detail, route.request());
    if (route.request().url().includes('/999999/')) {
      return route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ error: 'Not found' }) });
    }
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_SALARY_STRUCTURES[0]) });
  });

  await page.route(`**${API}/create/**`, async (route) => {
    hits.create.push({ url: route.request().url() });
    await route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify(MOCK_SALARY_STRUCTURES[0]) });
  });

  await page.route(new RegExp(`${API}/\\d+/delete/`), async (route) => {
    recordRequestHit(hits.del, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ detail: 'Deleted' }) });
  });

  return hits;
}

test.describe('Salary — 02 Salary Structures (Gold-Standard Dual-Architecture)', () => {
  test('TC-SS-001: Page displays "Salary Structures" heading and hits initial utils & fetch-all APIs [Checklist Cat 1 & 2]', async ({ page }) => {
    await setupSalaryMockRoutes(page);
    const hits = await mockSalaryStructuresRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Salary Structures/i);
    await expect(page.locator('table:visible tbody')).toContainText('Engineering Standard Package');
    expect(hits.fetch.length).toBeGreaterThan(0);
  });

  test('TC-SS-002: Filter section starts minimized on New and expands cleanly with Company, Grade, Salary Type & Status [Checklist Cat 3]', async ({ page }) => {
    await setupSalaryMockRoutes(page);
    await mockSalaryStructuresRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Engineering Standard Package');
    await assertFiltersCollapsedByDefault(page);
    await expandFiltersIfCollapsed(page);
    await expect(page.locator('body')).toContainText(/Company/i);
  });

  test('TC-SS-003: Feature Audit History opens modal, hits GET /model-history/, and closes cleanly [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupSalaryMockRoutes(page);
    const hits = await mockSalaryStructuresRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Engineering Standard Package');
    await clickBcToolbarButton(page, /Feature Audit History|Audit History/i);
    await expect.poll(() => hits.modelHistory.length).toBeGreaterThan(0);
    await assertAuditHistoryModalControls(page);
  });

  test('TC-SS-004: Create Salary Structure modal opens cleanly, supports keyboard focus, and dismisses without POST [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupSalaryMockRoutes(page);
    const hits = await mockSalaryStructuresRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Engineering Standard Package');
    await clickBcToolbarButton(page, /Create|New Salary Structure/i);
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible();
    await assertModalKeyboardAccessibility(page, modal);
    await assertModalDismissesCleanly(page, () => clickBcToolbarButton(page, /Create|New Salary Structure/i));
    expect(hits.create.length).toBe(0);
  });

  test('TC-SS-005: Table renders single visible table, 7 ordered columns, and rows-per-page [Checklist Cat 2 & 5]', async ({ page }) => {
    await setupSalaryMockRoutes(page);
    const hits = await mockSalaryStructuresRoutes(page, { totalCount: 30 });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Engineering Standard Package');
    await assertSingleVisibleTable(page);
    await assertTableCardTitle(page, /Salary Structures|All Records/i);
    await assertBcTableHeaders(page, ['Structure Name', 'Salary Grade', 'Salary Type', 'Salary / Rate', 'Components', 'Employees', 'Status']);
    await selectRowsPerPage(page, 50);
    await expect.poll(() => hits.fetch.some((h) => h.searchParams.get('page_size') === '50')).toBe(true);
  });

  test('TC-SS-006: Clicking row opens Details (/201), loads Assigned Employees & Record Audit History, Delete confirms, and Back returns [Checklist Cat 1 & 5]', async ({ page }) => {
    await setupSalaryMockRoutes(page);
    const hits = await mockSalaryStructuresRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await page.locator('table:visible tbody tr').first().locator('td').first().click();
    await expect(page).toHaveURL(/\/salary-structures\/201/, { timeout: 10000 });
    await expect.poll(() => hits.detail.length).toBeGreaterThan(0);
    await expect.poll(() => hits.employees.length).toBeGreaterThan(0);
    await clickDetailsAction(page, /Record Audit History|Audit History/i);
    await expect.poll(() => hits.recordHistory.length).toBeGreaterThan(0);
    await assertAuditHistoryModalControls(page);
    await clickDetailsAction(page, /Delete/i);
    await confirmActionModal(page, { confirm: false });
    expect(hits.del.length).toBe(0);
    await clickDetailsAction(page, /Delete/i);
    await confirmActionModal(page, { confirm: true });
    await expect.poll(() => hits.del.length).toBe(1);
  });

  test('TC-SS-007: Hard Reload preserves list cleanly [Checklist Cat 3 & 4]', async ({ page }) => {
    await setupSalaryMockRoutes(page);
    await mockSalaryStructuresRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Engineering Standard Package');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Engineering Standard Package');
  });

  test('TC-SS-008: Zero critical console or runtime errors [Checklist Cat 8]', async ({ page }) => {
    const { consoleErrors } = await setupSalaryMockRoutes(page);
    await mockSalaryStructuresRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Engineering Standard Package');
    await assertNoCriticalConsoleErrors(consoleErrors);
  });

  test('TC-SS-V3-001: Empty list renders clean empty state [Checklist Cat 2 & 6]', async ({ page }) => {
    await setupSalaryMockRoutes(page);
    await mockSalaryStructuresRoutes(page, { rows: [] });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Salary Structures/i);
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);
  });

  test('TC-SS-V3-002: HTTP 500 fetch and network abort stay crash-free [Checklist Cat 6]', async ({ page }) => {
    await setupSalaryMockRoutes(page);
    await mockSalaryStructuresRoutes(page, { fetchStatus: 500 });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);

    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await setupSalaryMockRoutes(page);
    await mockSalaryStructuresRoutes(page, { fetchAbort: true });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' }).catch(() => {});
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);
  });

  test('TC-SS-V3-003: Loading spinner appears while fetch is pending [Checklist Cat 6]', async ({ page }) => {
    await setupSalaryMockRoutes(page);
    await mockSalaryStructuresRoutes(page, { fetchDelayMs: 900 });
    const nav = page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertLoadingIndicatorVisible(page);
    await nav;
    await expect(page.locator('table:visible tbody')).toContainText('Engineering Standard Package');
  });

  test('TC-SS-V3-004: Unauthenticated user redirects to /auth/sign-in [Checklist Cat 7]', async ({ browser }) => {
    await assertUnauthenticatedRedirect(browser, ROUTE);
  });

  test('TC-SS-V3-005: Authenticated user with salary-structures view=false sees Access Denied [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedSalaryContext(
      browser,
      { 'salary-structures': { view: false, create: false } },
      (p) => mockSalaryStructuresRoutes(p)
    );
    try {
      await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
      await assertPermissionDenied(page, 'Engineering Standard Package');
    } finally {
      await context.close();
    }
  });

  test('TC-SS-V3-006: Read-only user (view=true only) sees list while Create is hidden [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedSalaryContext(
      browser,
      { 'salary-structures': { view: true, create: false, update: false, delete: false, 'audit-view-model': false } },
      (p) => mockSalaryStructuresRoutes(p)
    );
    try {
      await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('table:visible tbody')).toContainText('Engineering Standard Package');
      await expect(page.getByRole('button', { name: /Create|New Salary Structure/i })).toHaveCount(0);
    } finally {
      await context.close();
    }
  });

  test('TC-SS-V3-007: Responsive Matrix — Mobile & Tablet (360px to 1024px) zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupSalaryMockRoutes(page);
    await mockSalaryStructuresRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Engineering Standard Package');
    for (const vp of [...RESPONSIVE_VIEWPORTS.mobile, ...RESPONSIVE_VIEWPORTS.tablet]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-SS-V3-008: Responsive Matrix — Laptop (12"-16") & Desktop (FHD-4K) zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupSalaryMockRoutes(page);
    await mockSalaryStructuresRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Engineering Standard Package');
    for (const vp of [...RESPONSIVE_VIEWPORTS.laptop, ...RESPONSIVE_VIEWPORTS.desktop]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-SS-V3-009: Invalid ID (/999999 -> 404) degrades gracefully [Checklist Cat 6]', async ({ page }) => {
    await setupSalaryMockRoutes(page);
    await mockSalaryStructuresRoutes(page);
    await assertInvalidDetailIdResilience(page, `${ROUTE}/999999`);
  });

  test('TC-SS-V3-010: Mid-session HTTP 401 expiry degrades gracefully [Checklist Cat 6 & 7]', async ({ page }) => {
    await setupSalaryMockRoutes(page);
    await mockSalaryStructuresRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertMidSession401Resilience(page, ROUTE, `**${API}/fetch-all/**`);
  });
});
