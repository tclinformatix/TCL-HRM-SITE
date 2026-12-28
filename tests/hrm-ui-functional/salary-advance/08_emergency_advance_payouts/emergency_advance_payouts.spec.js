/**
 * Salary Advance — 08 Emergency Advance & Early Payouts (+ Nested Reports) Gold-Standard Suite (18 Tests)
 * Dual-Architecture: Verified on Old Stable (:3000) & New @/core (:3001).
 * RBAC Feature Key: `emergency-advance-payout`.
 */

import { test, expect } from '../../../hrm-shared/network/fixtures';
import {
  XSS_TEST_PAYLOAD,
  MOCK_BC_COMPANIES,
  MOCK_BC_EMPLOYEES,
  MOCK_BC_MODEL_HISTORY,
  MOCK_BC_RECORD_HISTORY,
  MOCK_ADVANCE_PAY_PERIODS,
  MOCK_EMERGENCY_PAYOUTS,
  MOCK_ADVANCE_REPORT_CATALOGUE,
  paginated,
  recordRequestHit,
  setupSalaryAdvanceMockRoutes,
  createRestrictedSalaryAdvanceContext,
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
  assertInvalidDetailIdResilience,
  assertMidSession401Resilience,
  assertXssSafe,
  RESPONSIVE_VIEWPORTS,
} from '../helpers/salary_advance_test_base';
import { collapseFiltersIfExpanded } from '../../leave/helpers/leave_test_base';

const ROUTE = '/salary/emergency-advance-payouts';
const REPORTS_ROUTE = '/salary/emergency-advance-payouts/reports';
const API = '/api/service_payroll/emergency-advance-payouts';

async function mockEmergencyRoutes(page, opts = {}) {
  const hits = { utils: [], fetch: [], detail: [], create: [], modelHistory: [], reportsCatalogue: [] };
  const rows = opts.rows ?? MOCK_EMERGENCY_PAYOUTS;

  await page.route(`**${API}/utils/**`, async (route) => {
    recordRequestHit(hits.utils, route.request());
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        companies: MOCK_BC_COMPANIES,
        employees: { count: MOCK_BC_EMPLOYEES.length, next: null, results: MOCK_BC_EMPLOYEES },
        pay_periods: { count: MOCK_ADVANCE_PAY_PERIODS.length, next: null, results: MOCK_ADVANCE_PAY_PERIODS },
      }),
    });
  });

  await page.route(`**${API}/summary/**`, async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ open: 1, resolved: 0, total_amount: '15000.00' }) });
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
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_BC_RECORD_HISTORY) });
  });

  await page.route(new RegExp(`${API}/(\\d+)/resolution/`), async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ step: 'START_ADVANCE', actions: [] }) });
  });

  await page.route(new RegExp(`${API}/(\\d+)/fetch/`), async (route) => {
    recordRequestHit(hits.detail, route.request());
    if (route.request().url().includes('/999999/')) {
      return route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ error: 'Not found' }) });
    }
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_EMERGENCY_PAYOUTS[0]) });
  });

  await page.route(`**${API}/create/**`, async (route) => {
    hits.create.push({ url: route.request().url() });
    await route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify(MOCK_EMERGENCY_PAYOUTS[0]) });
  });

  await page.route('**/api/service_payroll/salary-advances/reports/catalogue/list/**', async (route) => {
    recordRequestHit(hits.reportsCatalogue, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_ADVANCE_REPORT_CATALOGUE) });
  });

  await page.route('**/api/service_payroll/salary-advances/reports/catalogue/utils/**', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ companies: MOCK_BC_COMPANIES }) });
  });

  return hits;
}

test.describe('Salary Advance — 08 Emergency Advance & Early Payouts (Gold-Standard Dual-Architecture)', () => {
  test('TC-EAP-001: Page displays "Emergency Advance & Early Payouts" heading and hits utils & fetch-all APIs [Checklist Cat 1 & 2]', async ({ page }) => {
    await setupSalaryAdvanceMockRoutes(page);
    const hits = await mockEmergencyRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Emergency Advance/i);
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
    expect(hits.fetch.length).toBeGreaterThan(0);
  });

  test('TC-EAP-002: Filter section starts minimized on New and expands cleanly [Checklist Cat 3]', async ({ page }) => {
    await setupSalaryAdvanceMockRoutes(page);
    await mockEmergencyRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
    // Old opens this panel on load by design (defaultCollapsed={false}); New starts minimized.
    if ((process.env.E2E_TARGET || 'old').toLowerCase() === 'new') await assertFiltersCollapsedByDefault(page);
    await collapseFiltersIfExpanded(page);
    await expandFiltersIfCollapsed(page);
    await expect(page.locator('body')).toContainText(/Company/i);
  });

  test('TC-EAP-003: Feature Audit History opens modal and hits GET /model-history/ [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupSalaryAdvanceMockRoutes(page);
    const hits = await mockEmergencyRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
    await clickBcToolbarButton(page, /Feature Audit History|Audit History/i);
    await expect.poll(() => hits.modelHistory.length).toBeGreaterThan(0);
    await assertAuditHistoryModalControls(page);
  });

  test('TC-EAP-004: Create Emergency modal opens cleanly, supports keyboard focus, and dismisses without POST [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupSalaryAdvanceMockRoutes(page);
    const hits = await mockEmergencyRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
    await clickBcToolbarButton(page, /Create|Record.*Emergency|New/i);
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible();
    await assertModalKeyboardAccessibility(page, modal);
    await assertModalDismissesCleanly(page, () => clickBcToolbarButton(page, /Create|Record.*Emergency|New/i));
    expect(hits.create.length).toBe(0);
  });

  test('TC-EAP-005: Table renders single visible table, 8 ordered columns, search API, and rows-per-page [Checklist Cat 2 & 5]', async ({ page }) => {
    await setupSalaryAdvanceMockRoutes(page);
    const hits = await mockEmergencyRoutes(page, { totalCount: 30 });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
    await assertSingleVisibleTable(page);
    await assertTableCardTitle(page, /Emergency Requests|All Records/i);
    await assertBcTableHeaders(page, ['Employee', 'Pay Period', 'Amount', 'Status', 'Resolved Through', 'Next Step', 'Disbursement Date', 'Recorded']);
    const search = getBcTableSearchInput(page);
    await search.fill('Arif');
    await expect.poll(() => hits.fetch.some((h) => h.searchParams.get('search') === 'Arif')).toBe(true);
    await selectRowsPerPage(page, 50);
    await expect.poll(() => hits.fetch.some((h) => h.searchParams.get('page_size') === '50')).toBe(true);
  });

  test('TC-EAP-006: Clicking row opens Emergency Request Details (/301) and Nested Reports sub-route loads cleanly [Checklist Cat 1 & 5]', async ({ page }) => {
    await setupSalaryAdvanceMockRoutes(page);
    const hits = await mockEmergencyRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await page.locator('table:visible tbody tr').first().locator('td').first().click();
    await expect(page).toHaveURL(/\/emergency-advance-payouts\/301/, { timeout: 10000 });
    await expect.poll(() => hits.detail.length).toBeGreaterThan(0);

    await page.goto(REPORTS_ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Emergency Payout Reports/i);
    await expect.poll(() => hits.reportsCatalogue.length).toBeGreaterThan(0);
  });

  test('TC-EAP-007: Hard Reload preserves list cleanly [Checklist Cat 3 & 4]', async ({ page }) => {
    await setupSalaryAdvanceMockRoutes(page);
    await mockEmergencyRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
  });

  test('TC-EAP-008: Zero critical console or runtime errors [Checklist Cat 8]', async ({ page }) => {
    const { consoleErrors } = await setupSalaryAdvanceMockRoutes(page);
    await mockEmergencyRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
    await assertNoCriticalConsoleErrors(consoleErrors);
  });

  test('TC-EAP-V3-001: Empty list renders clean empty state [Checklist Cat 2 & 6]', async ({ page }) => {
    await setupSalaryAdvanceMockRoutes(page);
    await mockEmergencyRoutes(page, { rows: [] });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Emergency Advance/i);
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);
  });

  test('TC-EAP-V3-002: HTTP 500 fetch and network abort stay crash-free [Checklist Cat 6]', async ({ page }) => {
    await setupSalaryAdvanceMockRoutes(page);
    await mockEmergencyRoutes(page, { fetchStatus: 500 });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);

    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await setupSalaryAdvanceMockRoutes(page);
    await mockEmergencyRoutes(page, { fetchAbort: true });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' }).catch(() => {});
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);
  });

  test('TC-EAP-V3-003: Loading spinner appears while fetch is pending [Checklist Cat 6]', async ({ page }) => {
    await setupSalaryAdvanceMockRoutes(page);
    await mockEmergencyRoutes(page, { fetchDelayMs: 900 });
    const nav = page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertLoadingIndicatorVisible(page);
    await nav;
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
  });

  test('TC-EAP-V3-004: Unauthenticated user redirects to /auth/sign-in [Checklist Cat 7]', async ({ browser }) => {
    await assertUnauthenticatedRedirect(browser, ROUTE);
  });

  test('TC-EAP-V3-005: Authenticated user with emergency-advance-payout view=false sees Access Denied [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedSalaryAdvanceContext(
      browser,
      { 'emergency-advance-payout': { view: false, create: false } },
      (p) => mockEmergencyRoutes(p)
    );
    try {
      await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
      await assertPermissionDenied(page, 'Arif Rahman');
    } finally {
      await context.close();
    }
  });

  test('TC-EAP-V3-006: Read-only user (view=true only) sees list while Create is hidden [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedSalaryAdvanceContext(
      browser,
      { 'emergency-advance-payout': { view: true, create: false, update: false, delete: false, resolve: false, 'audit-view-model': false } },
      (p) => mockEmergencyRoutes(p)
    );
    try {
      await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
      await expect(page.getByRole('button', { name: /Create|Record.*Emergency/i })).toHaveCount(0);
    } finally {
      await context.close();
    }
  });

  test('TC-EAP-V3-007: Responsive Matrix — Mobile & Tablet (360px to 1024px) zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupSalaryAdvanceMockRoutes(page);
    await mockEmergencyRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
    for (const vp of [...RESPONSIVE_VIEWPORTS.mobile, ...RESPONSIVE_VIEWPORTS.tablet]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-EAP-V3-008: Responsive Matrix — Laptop (12"-16") & Desktop (FHD-4K) zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupSalaryAdvanceMockRoutes(page);
    await mockEmergencyRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
    for (const vp of [...RESPONSIVE_VIEWPORTS.laptop, ...RESPONSIVE_VIEWPORTS.desktop]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-EAP-V3-009: Invalid ID (/999999 -> 404) & Mid-session HTTP 401 expiry degrade gracefully [Checklist Cat 6 & 7]', async ({ page }) => {
    await setupSalaryAdvanceMockRoutes(page);
    await mockEmergencyRoutes(page);
    await assertInvalidDetailIdResilience(page, `${ROUTE}/999999`);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertMidSession401Resilience(page, ROUTE, `**${API}/fetch-all/**`);
  });

  test('TC-EAP-V3-010: XSS & special character search safety [Checklist Cat 4 & 6]', async ({ page }) => {
    await setupSalaryAdvanceMockRoutes(page);
    await mockEmergencyRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
    await assertXssSafe(page, getBcTableSearchInput(page), XSS_TEST_PAYLOAD);
  });
});
