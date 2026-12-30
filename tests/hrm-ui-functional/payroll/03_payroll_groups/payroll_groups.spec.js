/**
 * Payroll — 03 Payroll Groups Gold-Standard Suite (16 Tests)
 * Dual-Architecture: Verified on Old Stable (:3000) & New @/core (:3001).
 * RBAC Key: `payroll-group` (singular, differs from route `/payroll/payroll-groups`).
 */

import { test, expect } from '../../../hrm-shared/network/fixtures';
import {
  XSS_TEST_PAYLOAD,
  MOCK_BC_COMPANIES,
  MOCK_BC_EMPLOYEES,
  MOCK_BC_MODEL_HISTORY,
  MOCK_BC_RECORD_HISTORY,
  MOCK_PAYROLL_GROUPS,
  paginated,
  recordRequestHit,
  setupPayrollMockRoutes,
  createRestrictedPayrollContext,
  assertPageHeading,
  assertFiltersCollapsedByDefault,
  expandFiltersIfCollapsed,
  clickBcToolbarButton,
  selectRowsPerPage,
  assertTableCardTitle,
  assertSingleVisibleTable,
  assertBcTableHeaders,
  getBcTableSearchInput,
  assertModalDismissesCleanly,
  assertModalKeyboardAccessibility,
  assertAuditHistoryModalControls,
  assertLoadingIndicatorVisible,
  assertUnauthenticatedRedirect,
  assertPermissionDenied,
  assertZeroHorizontalOverflow,
  assertNoCriticalConsoleErrors,
  assertMidSession401Resilience,
  assertXssSafe,
  RESPONSIVE_VIEWPORTS,
} from '../helpers/payroll_test_base';

const ROUTE = '/payroll/payroll-groups';
const API = '/api/service_payroll/payroll-groups';

async function mockPayrollGroupsRoutes(page, opts = {}) {
  const hits = { utils: [], fetch: [], create: [], modelHistory: [], recordHistory: [] };
  const rows = opts.rows ?? MOCK_PAYROLL_GROUPS;

  await page.route(`**${API}/utils/**`, async (route) => {
    recordRequestHit(hits.utils, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ companies: MOCK_BC_COMPANIES }) });
  });

  await page.route(`**${API}/employees/**`, async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(paginated(MOCK_BC_EMPLOYEES)) });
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

  await page.route(`**${API}/create/**`, async (route) => {
    hits.create.push({ url: route.request().url() });
    await route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify(MOCK_PAYROLL_GROUPS[0]) });
  });

  return hits;
}

test.describe('Payroll — 03 Payroll Groups (Gold-Standard Dual-Architecture)', () => {
  test('TC-PG-001: Page displays "Payroll Groups" heading and hits utils & fetch-all APIs [Checklist Cat 1 & 2]', async ({ page }) => {
    await setupPayrollMockRoutes(page);
    const hits = await mockPayrollGroupsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Payroll Groups/i);
    await expect(page.locator('table:visible tbody')).toContainText('HQ Monthly Staff');
    expect(hits.fetch.length).toBeGreaterThan(0);
  });

  test('TC-PG-002: Filter section starts minimized on New and expands cleanly [Checklist Cat 3]', async ({ page }) => {
    await setupPayrollMockRoutes(page);
    await mockPayrollGroupsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('HQ Monthly Staff');
    await assertFiltersCollapsedByDefault(page, { open: true });
    await expandFiltersIfCollapsed(page);
    await expect(page.locator('body')).toContainText(/Company/i);
  });

  test('TC-PG-003: Feature Audit History opens modal and hits GET /model-history/ [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupPayrollMockRoutes(page);
    const hits = await mockPayrollGroupsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('HQ Monthly Staff');
    await clickBcToolbarButton(page, /Feature Audit History|Audit History/i);
    await expect.poll(() => hits.modelHistory.length).toBeGreaterThan(0);
    await assertAuditHistoryModalControls(page);
  });

  test('TC-PG-004: Create Payroll Group modal opens cleanly, supports keyboard focus, and dismisses without POST [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupPayrollMockRoutes(page);
    const hits = await mockPayrollGroupsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('HQ Monthly Staff');
    await clickBcToolbarButton(page, /Create|New Group|New Payroll Group/i);
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible();
    await assertModalKeyboardAccessibility(page, modal);
    await assertModalDismissesCleanly(page, () => clickBcToolbarButton(page, /Create|New Group|New Payroll Group/i));
    expect(hits.create.length).toBe(0);
  });

  test('TC-PG-005: Table renders single visible table, 3 ordered columns (Group, Employees, Status), search & rows-per-page [Checklist Cat 2 & 5]', async ({ page }) => {
    await setupPayrollMockRoutes(page);
    const hits = await mockPayrollGroupsRoutes(page, { totalCount: 30 });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('HQ Monthly Staff');
    await assertSingleVisibleTable(page);
    await assertTableCardTitle(page, /Payroll Groups|All Records/i);
    await assertBcTableHeaders(page, ['Group', 'Employees', 'Status']);
    const search = getBcTableSearchInput(page);
    await search.fill('HQ');
    await expect.poll(() => hits.fetch.some((h) => h.searchParams.get('search') === 'HQ')).toBe(true);
    await selectRowsPerPage(page, 50);
    await expect.poll(() => hits.fetch.some((h) => h.searchParams.get('page_size') === '50')).toBe(true);
  });

  test('TC-PG-006: Hard Reload & zero critical console errors [Checklist Cat 3, 4 & 8]', async ({ page }) => {
    const { consoleErrors } = await setupPayrollMockRoutes(page);
    await mockPayrollGroupsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('HQ Monthly Staff');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('HQ Monthly Staff');
    await assertNoCriticalConsoleErrors(consoleErrors);
  });

  test('TC-PG-V3-001: Empty list renders clean empty state [Checklist Cat 2 & 6]', async ({ page }) => {
    await setupPayrollMockRoutes(page);
    await mockPayrollGroupsRoutes(page, { rows: [] });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Payroll Groups/i);
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);
  });

  test('TC-PG-V3-002: HTTP 500 fetch and network abort stay crash-free [Checklist Cat 6]', async ({ page }) => {
    await setupPayrollMockRoutes(page);
    await mockPayrollGroupsRoutes(page, { fetchStatus: 500 });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);

    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await setupPayrollMockRoutes(page);
    await mockPayrollGroupsRoutes(page, { fetchAbort: true });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' }).catch(() => {});
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);
  });

  test('TC-PG-V3-003: Loading spinner appears while fetch is pending [Checklist Cat 6]', async ({ page }) => {
    await setupPayrollMockRoutes(page);
    await mockPayrollGroupsRoutes(page, { fetchDelayMs: 900 });
    const nav = page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertLoadingIndicatorVisible(page);
    await nav;
    await expect(page.locator('table:visible tbody')).toContainText('HQ Monthly Staff');
  });

  test('TC-PG-V3-004: Unauthenticated user redirects to /auth/sign-in [Checklist Cat 7]', async ({ browser }) => {
    await assertUnauthenticatedRedirect(browser, ROUTE);
  });

  test('TC-PG-V3-005: Authenticated user with payroll-group view=false sees Access Denied [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedPayrollContext(
      browser,
      { 'payroll-group': { view: false, create: false } },
      (p) => mockPayrollGroupsRoutes(p)
    );
    try {
      await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
      await assertPermissionDenied(page, 'HQ Monthly Staff');
    } finally {
      await context.close();
    }
  });

  test('TC-PG-V3-006: Read-only user (view=true only) sees list while Create is hidden [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedPayrollContext(
      browser,
      { 'payroll-group': { view: true, create: false, update: false, delete: false, 'audit-view-model': false } },
      (p) => mockPayrollGroupsRoutes(p)
    );
    try {
      await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('table:visible tbody')).toContainText('HQ Monthly Staff');
      await expect(page.getByRole('button', { name: /Create|New Group/i })).toHaveCount(0);
    } finally {
      await context.close();
    }
  });

  test('TC-PG-V3-007: Responsive Matrix — Mobile & Tablet (360px to 1024px) zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupPayrollMockRoutes(page);
    await mockPayrollGroupsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('HQ Monthly Staff');
    for (const vp of [...RESPONSIVE_VIEWPORTS.mobile, ...RESPONSIVE_VIEWPORTS.tablet]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-PG-V3-008: Responsive Matrix — Laptop (12"-16") & Desktop (FHD-4K) zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupPayrollMockRoutes(page);
    await mockPayrollGroupsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('HQ Monthly Staff');
    for (const vp of [...RESPONSIVE_VIEWPORTS.laptop, ...RESPONSIVE_VIEWPORTS.desktop]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-PG-V3-009: Mid-session HTTP 401 expiry degrades gracefully [Checklist Cat 6 & 7]', async ({ page }) => {
    await setupPayrollMockRoutes(page);
    await mockPayrollGroupsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertMidSession401Resilience(page, ROUTE, `**${API}/fetch-all/**`);
  });

  test('TC-PG-V3-010: XSS & special character search safety [Checklist Cat 4 & 6]', async ({ page }) => {
    await setupPayrollMockRoutes(page);
    await mockPayrollGroupsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('HQ Monthly Staff');
    await assertXssSafe(page, getBcTableSearchInput(page), XSS_TEST_PAYLOAD);
  });
});
