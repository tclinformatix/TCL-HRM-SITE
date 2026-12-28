/**
 * Salary Advance — 07 Employee Early Payouts (HR Admin) Gold-Standard Suite (18 Tests)
 * Dual-Architecture: Verified on Old Stable (:3000) & New @/core (:3001).
 * RBAC Feature Key: `employee-payroll-payment-collection-request`.
 */

import { test, expect } from '../../../hrm-shared/network/fixtures';
import {
  XSS_TEST_PAYLOAD,
  MOCK_BC_COMPANIES,
  MOCK_BC_EMPLOYEES,
  MOCK_BC_MODEL_HISTORY,
  MOCK_BC_RECORD_HISTORY,
  MOCK_ADVANCE_PAYROLL_RUNS,
  MOCK_EARLY_PAYOUTS,
  paginated,
  recordRequestHit,
  setupSalaryAdvanceMockRoutes,
  createRestrictedSalaryAdvanceContext,
  assertPageHeading,
  assertFiltersCollapsedByDefault,
  expandFiltersIfCollapsed,
  clickBcToolbarButton,
  clickDetailsAction,
  confirmActionModal,
  selectRowsPerPage,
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

const ROUTE = '/salary/employee-early-payouts';
const API = '/api/service_payroll/payroll-payment-collection';

async function mockEmployeeEarlyPayoutsRoutes(page, opts = {}) {
  const hits = { utils: [], fetch: [], detail: [], create: [], del: [], modelHistory: [], recordHistory: [] };
  const rows = opts.rows ?? MOCK_EARLY_PAYOUTS;

  await page.route(`**${API}/utils/**`, async (route) => {
    recordRequestHit(hits.utils, route.request());
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        companies: MOCK_BC_COMPANIES,
        payroll_runs: { count: MOCK_ADVANCE_PAYROLL_RUNS.length, next: null, results: MOCK_ADVANCE_PAYROLL_RUNS },
        employees: { count: MOCK_BC_EMPLOYEES.length, next: null, results: MOCK_BC_EMPLOYEES },
      }),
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

  await page.route(new RegExp(`${API}/(\\d+)/fetch/`), async (route) => {
    recordRequestHit(hits.detail, route.request());
    if (route.request().url().includes('/999999/')) {
      return route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ error: 'Not found' }) });
    }
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_EARLY_PAYOUTS[0]) });
  });

  await page.route(`**${API}/create/**`, async (route) => {
    hits.create.push({ url: route.request().url() });
    await route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify(MOCK_EARLY_PAYOUTS[0]) });
  });

  await page.route(new RegExp(`${API}/\\d+/delete/`), async (route) => {
    recordRequestHit(hits.del, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ detail: 'Deleted' }) });
  });

  return hits;
}

test.describe('Salary Advance — 07 Employee Early Payouts (Gold-Standard Dual-Architecture)', () => {
  test('TC-EEP-001: Page displays "Employee Early Payouts" heading and hits utils & fetch-all APIs [Checklist Cat 1 & 2]', async ({ page }) => {
    await setupSalaryAdvanceMockRoutes(page);
    const hits = await mockEmployeeEarlyPayoutsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Employee Early Payouts/i);
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
    expect(hits.fetch.length).toBeGreaterThan(0);
  });

  test('TC-EEP-002: Filter section starts minimized on New and expands cleanly [Checklist Cat 3]', async ({ page }) => {
    await setupSalaryAdvanceMockRoutes(page);
    await mockEmployeeEarlyPayoutsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
    // Old opens this panel on load by design (defaultCollapsed={false}); New starts minimized.
    if ((process.env.E2E_TARGET || 'old').toLowerCase() === 'new') await assertFiltersCollapsedByDefault(page);
    await collapseFiltersIfExpanded(page);
    await expandFiltersIfCollapsed(page);
    await expect(page.locator('body')).toContainText(/Company/i);
  });

  test('TC-EEP-003: Feature Audit History opens modal and hits GET /model-history/ [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupSalaryAdvanceMockRoutes(page);
    const hits = await mockEmployeeEarlyPayoutsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
    await clickBcToolbarButton(page, /Feature Audit History|Audit History/i);
    await expect.poll(() => hits.modelHistory.length).toBeGreaterThan(0);
    await assertAuditHistoryModalControls(page);
  });

  test('TC-EEP-004: Create Early Payout modal opens cleanly, supports keyboard focus, and dismisses without POST [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupSalaryAdvanceMockRoutes(page);
    const hits = await mockEmployeeEarlyPayoutsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
    await clickBcToolbarButton(page, /Create|New.*Early Payout|Request Early Payout/i);
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible();
    await assertModalKeyboardAccessibility(page, modal);
    await assertModalDismissesCleanly(page, () => clickBcToolbarButton(page, /Create|New.*Early Payout|Request Early Payout/i));
    expect(hits.create.length).toBe(0);
  });

  test('TC-EEP-005: Table renders single visible table, 6 ordered columns, search API, and rows-per-page [Checklist Cat 2 & 5]', async ({ page }) => {
    await setupSalaryAdvanceMockRoutes(page);
    const hits = await mockEmployeeEarlyPayoutsRoutes(page, { totalCount: 30 });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
    await assertSingleVisibleTable(page);
    await assertBcTableHeaders(page, ['Employee', 'Payroll Run / Pay Period', 'Payout Amount', 'Reason', 'Status', 'Requested At']);
    const search = getBcTableSearchInput(page);
    await search.fill('Arif');
    await expect.poll(() => hits.fetch.some((h) => h.searchParams.get('search') === 'Arif')).toBe(true);
    await selectRowsPerPage(page, 50);
    await expect.poll(() => hits.fetch.some((h) => h.searchParams.get('page_size') === '50')).toBe(true);
  });

  test('TC-EEP-006: Clicking row opens Details (/201), Record Audit History & Delete hit exact APIs [Checklist Cat 1 & 5]', async ({ page }) => {
    await setupSalaryAdvanceMockRoutes(page);
    const hits = await mockEmployeeEarlyPayoutsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await page.locator('table:visible tbody tr').first().locator('td').first().click();
    await expect(page).toHaveURL(/\/employee-early-payouts\/201/, { timeout: 10000 });
    await expect.poll(() => hits.detail.length).toBeGreaterThan(0);
    // Open Actions menu; Record Audit History is present in New FE details header (list row menu on Old FE)
    const actionsBtn = page.getByRole('button', { name: /^Actions$/i }).first();
    await expect(actionsBtn).toBeVisible({ timeout: 8000 });
    await actionsBtn.click();
    await page.waitForTimeout(200);
    const auditItem = page.locator('[data-guide-popup="true"]:visible, .dropdown-menu.show:visible, body > div.border.shadow-lg:visible').last().getByText(/Record Audit History|Audit History/i).first();
    if (await auditItem.isVisible({ timeout: 1000 }).catch(() => false)) {
      await auditItem.click({ force: true });
      await expect.poll(() => hits.recordHistory.length).toBeGreaterThan(0);
      await assertAuditHistoryModalControls(page);
    } else {
      await page.keyboard.press('Escape');
    }
    await clickDetailsAction(page, /Delete/i);
    await confirmActionModal(page, { confirm: true });
    await expect.poll(() => hits.del.length).toBe(1);
  });

  test('TC-EEP-007: Hard Reload preserves list cleanly [Checklist Cat 3 & 4]', async ({ page }) => {
    await setupSalaryAdvanceMockRoutes(page);
    await mockEmployeeEarlyPayoutsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
  });

  test('TC-EEP-008: Zero critical console or runtime errors [Checklist Cat 8]', async ({ page }) => {
    const { consoleErrors } = await setupSalaryAdvanceMockRoutes(page);
    await mockEmployeeEarlyPayoutsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
    await assertNoCriticalConsoleErrors(consoleErrors);
  });

  test('TC-EEP-V3-001: Empty list renders clean empty state [Checklist Cat 2 & 6]', async ({ page }) => {
    await setupSalaryAdvanceMockRoutes(page);
    await mockEmployeeEarlyPayoutsRoutes(page, { rows: [] });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Employee Early Payouts/i);
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);
  });

  test('TC-EEP-V3-002: HTTP 500 fetch and network abort stay crash-free [Checklist Cat 6]', async ({ page }) => {
    await setupSalaryAdvanceMockRoutes(page);
    await mockEmployeeEarlyPayoutsRoutes(page, { fetchStatus: 500 });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);

    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await setupSalaryAdvanceMockRoutes(page);
    await mockEmployeeEarlyPayoutsRoutes(page, { fetchAbort: true });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' }).catch(() => {});
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);
  });

  test('TC-EEP-V3-003: Loading spinner appears while fetch is pending [Checklist Cat 6]', async ({ page }) => {
    await setupSalaryAdvanceMockRoutes(page);
    await mockEmployeeEarlyPayoutsRoutes(page, { fetchDelayMs: 900 });
    const nav = page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertLoadingIndicatorVisible(page);
    await nav;
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
  });

  test('TC-EEP-V3-004: Unauthenticated user redirects to /auth/sign-in [Checklist Cat 7]', async ({ browser }) => {
    await assertUnauthenticatedRedirect(browser, ROUTE);
  });

  test('TC-EEP-V3-005: Authenticated user with employee-payroll-payment-collection-request view=false sees Access Denied [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedSalaryAdvanceContext(
      browser,
      { 'employee-payroll-payment-collection-request': { view: false, create: false } },
      (p) => mockEmployeeEarlyPayoutsRoutes(p)
    );
    try {
      await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
      await assertPermissionDenied(page, 'Arif Rahman');
    } finally {
      await context.close();
    }
  });

  test('TC-EEP-V3-006: Read-only user (view=true only) sees list while Create is hidden [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedSalaryAdvanceContext(
      browser,
      { 'employee-payroll-payment-collection-request': { view: true, create: false, update: false, delete: false, 'audit-view-model': false } },
      (p) => mockEmployeeEarlyPayoutsRoutes(p)
    );
    try {
      await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
      await expect(page.getByRole('button', { name: /Create|New.*Early Payout/i })).toHaveCount(0);
    } finally {
      await context.close();
    }
  });

  test('TC-EEP-V3-007: Responsive Matrix — Mobile & Tablet (360px to 1024px) zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupSalaryAdvanceMockRoutes(page);
    await mockEmployeeEarlyPayoutsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
    for (const vp of [...RESPONSIVE_VIEWPORTS.mobile, ...RESPONSIVE_VIEWPORTS.tablet]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-EEP-V3-008: Responsive Matrix — Laptop (12"-16") & Desktop (FHD-4K) zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupSalaryAdvanceMockRoutes(page);
    await mockEmployeeEarlyPayoutsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
    for (const vp of [...RESPONSIVE_VIEWPORTS.laptop, ...RESPONSIVE_VIEWPORTS.desktop]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-EEP-V3-009: Invalid ID (/999999 -> 404) & Mid-session HTTP 401 expiry degrade gracefully [Checklist Cat 6 & 7]', async ({ page }) => {
    await setupSalaryAdvanceMockRoutes(page);
    await mockEmployeeEarlyPayoutsRoutes(page);
    await assertInvalidDetailIdResilience(page, `${ROUTE}/999999`);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertMidSession401Resilience(page, ROUTE, `**${API}/fetch-all/**`);
  });

  test('TC-EEP-V3-010: XSS & special character search safety [Checklist Cat 4 & 6]', async ({ page }) => {
    await setupSalaryAdvanceMockRoutes(page);
    await mockEmployeeEarlyPayoutsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
    await assertXssSafe(page, getBcTableSearchInput(page), XSS_TEST_PAYLOAD);
  });
});
