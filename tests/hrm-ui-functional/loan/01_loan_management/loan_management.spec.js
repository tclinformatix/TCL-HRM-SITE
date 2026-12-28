/**
 * Loan — 01 Loan Management Gold-Standard Suite (18 Tests)
 * Dual-Architecture: Verified on Old Stable (:3000) & New @/core (:3001).
 */

import { test, expect } from '../../../hrm-shared/network/fixtures';
import {
  XSS_TEST_PAYLOAD,
  MOCK_BC_COMPANIES,
  MOCK_BC_EMPLOYEES,
  MOCK_BC_MODEL_HISTORY,
  MOCK_BC_RECORD_HISTORY,
  MOCK_LOAN_TYPES,
  MOCK_LOANS,
  MOCK_LOAN_PAY_PERIODS,
  paginated,
  recordRequestHit,
  setupLoanMockRoutes,
  createRestrictedLoanContext,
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
} from '../helpers/loan_test_base';

const ROUTE = '/loan/loan-management';
const API = '/api/service_payroll/loan';

async function mockLoanMgmtRoutes(page, opts = {}) {
  const hits = { utils: [], fetch: [], detail: [], create: [], del: [], modelHistory: [], recordHistory: [] };
  const rows = opts.rows ?? MOCK_LOANS;

  await page.route(`**${API}/utils/**`, async (route) => {
    recordRequestHit(hits.utils, route.request());
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        companies: MOCK_BC_COMPANIES,
        employees: { count: MOCK_BC_EMPLOYEES.length, next: null, results: MOCK_BC_EMPLOYEES },
        loan_types: { count: MOCK_LOAN_TYPES.length, next: null, results: MOCK_LOAN_TYPES },
        pay_periods: { count: MOCK_LOAN_PAY_PERIODS.length, next: null, results: MOCK_LOAN_PAY_PERIODS },
      }),
    });
  });

  await page.route(`**${API}/company-statistics/**`, async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ total_loans: 1, active_loans: 1, total_disbursed: '120000.00' }) });
  });

  await page.route(`**${API}/employee-statistics/**`, async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ loans: MOCK_LOANS }) });
  });

  await page.route(`**${API}/fetch/**`, async (route) => {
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

  await page.route(new RegExp(`${API}/(\\d+)/detail/`), async (route) => {
    recordRequestHit(hits.detail, route.request());
    if (route.request().url().includes('/999999/')) {
      return route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ error: 'Not found' }) });
    }
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_LOANS[0]) });
  });

  await page.route(new RegExp(`${API}/(\\d+)/(installment-schedule|disbursements)/`), async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ results: [] }) });
  });

  await page.route(`**${API}/create/**`, async (route) => {
    hits.create.push({ url: route.request().url() });
    await route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify(MOCK_LOANS[0]) });
  });

  await page.route(new RegExp(`${API}/\\d+/delete/`), async (route) => {
    recordRequestHit(hits.del, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ detail: 'Deleted' }) });
  });

  return hits;
}

test.describe('Loan — 01 Loan Management (Gold-Standard Dual-Architecture)', () => {
  test('TC-LM-001: Page displays "Loan Management" heading and hits utils & fetch APIs [Checklist Cat 1 & 2]', async ({ page }) => {
    await setupLoanMockRoutes(page);
    const hits = await mockLoanMgmtRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Loan Management/i);
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
    expect(hits.fetch.length).toBeGreaterThan(0);
  });

  test('TC-LM-002: Filter section starts minimized on New and expands cleanly [Checklist Cat 3]', async ({ page }) => {
    await setupLoanMockRoutes(page);
    await mockLoanMgmtRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
    await assertFiltersCollapsedByDefault(page);
    await expandFiltersIfCollapsed(page);
    await expect(page.locator('body')).toContainText(/Company/i);
  });

  test('TC-LM-003: Feature Audit History opens modal and hits GET /model-history/ [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupLoanMockRoutes(page);
    const hits = await mockLoanMgmtRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
    await clickBcToolbarButton(page, /Feature Audit History|Audit History/i);
    await expect.poll(() => hits.modelHistory.length).toBeGreaterThan(0);
    await assertAuditHistoryModalControls(page);
  });

  test('TC-LM-004: Create Loan modal opens cleanly, supports keyboard focus, and dismisses without POST [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupLoanMockRoutes(page);
    const hits = await mockLoanMgmtRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
    await clickBcToolbarButton(page, /Create|New Loan|Apply/i);
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible();
    await assertModalKeyboardAccessibility(page, modal);
    await assertModalDismissesCleanly(page, () => clickBcToolbarButton(page, /Create|New Loan|Apply/i));
    expect(hits.create.length).toBe(0);
  });

  test('TC-LM-005: Table renders single visible table, 7 ordered columns, search API, and rows-per-page [Checklist Cat 2 & 5]', async ({ page }) => {
    await setupLoanMockRoutes(page);
    const hits = await mockLoanMgmtRoutes(page, { totalCount: 30 });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
    await assertSingleVisibleTable(page);
    await assertTableCardTitle(page, /Loan Requests|All Records/i);
    await assertBcTableHeaders(page, ['Employee', 'Loan Type', 'Loan Amount', 'Loan Date', 'Repayment Info', 'Repayment Progress', 'Status']);
    const search = getBcTableSearchInput(page);
    await search.fill('Arif');
    await expect.poll(() => hits.fetch.some((h) => h.searchParams.get('search') === 'Arif')).toBe(true);
    await selectRowsPerPage(page, 50);
    await expect.poll(() => hits.fetch.some((h) => h.searchParams.get('page_size') === '50')).toBe(true);
  });

  test('TC-LM-006: Clicking row opens Loan Details (/201), hits GET /201/detail/, and supports Record Audit History & Delete [Checklist Cat 1 & 5]', async ({ page }) => {
    await setupLoanMockRoutes(page);
    const hits = await mockLoanMgmtRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await page.locator('table:visible tbody tr').first().locator('td').nth(1).click();
    await expect(page).toHaveURL(/\/loan-management\/201/, { timeout: 10000 });
    await expect.poll(() => hits.detail.length).toBeGreaterThan(0);
    await clickDetailsAction(page, /Record Audit History|Audit History/i);
    await expect.poll(() => hits.recordHistory.length).toBeGreaterThan(0);
    await assertAuditHistoryModalControls(page);
    await clickDetailsAction(page, /Delete/i);
    await confirmActionModal(page, { confirm: true });
    await expect.poll(() => hits.del.length).toBe(1);
  });

  test('TC-LM-007: Hard Reload preserves list cleanly [Checklist Cat 3 & 4]', async ({ page }) => {
    await setupLoanMockRoutes(page);
    await mockLoanMgmtRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
  });

  test('TC-LM-008: Zero critical console or runtime errors [Checklist Cat 8]', async ({ page }) => {
    const { consoleErrors } = await setupLoanMockRoutes(page);
    await mockLoanMgmtRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
    await assertNoCriticalConsoleErrors(consoleErrors);
  });

  test('TC-LM-V3-001: Empty list renders clean empty state [Checklist Cat 2 & 6]', async ({ page }) => {
    await setupLoanMockRoutes(page);
    await mockLoanMgmtRoutes(page, { rows: [] });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Loan Management/i);
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);
  });

  test('TC-LM-V3-002: HTTP 500 fetch and network abort stay crash-free [Checklist Cat 6]', async ({ page }) => {
    await setupLoanMockRoutes(page);
    await mockLoanMgmtRoutes(page, { fetchStatus: 500 });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);

    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await setupLoanMockRoutes(page);
    await mockLoanMgmtRoutes(page, { fetchAbort: true });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' }).catch(() => {});
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);
  });

  test('TC-LM-V3-003: Loading spinner appears while fetch is pending [Checklist Cat 6]', async ({ page }) => {
    await setupLoanMockRoutes(page);
    await mockLoanMgmtRoutes(page, { fetchDelayMs: 900 });
    const nav = page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertLoadingIndicatorVisible(page);
    await nav;
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
  });

  test('TC-LM-V3-004: Unauthenticated user redirects to /auth/sign-in [Checklist Cat 7]', async ({ browser }) => {
    await assertUnauthenticatedRedirect(browser, ROUTE);
  });

  test('TC-LM-V3-005: Authenticated user with loan-management view=false sees Access Denied [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedLoanContext(
      browser,
      { 'loan-management': { view: false, create: false } },
      (p) => mockLoanMgmtRoutes(p)
    );
    try {
      await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
      await assertPermissionDenied(page, 'Arif Rahman');
    } finally {
      await context.close();
    }
  });

  test('TC-LM-V3-006: Read-only user (view=true only) sees list while Create is hidden [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedLoanContext(
      browser,
      { 'loan-management': { view: true, create: false, update: false, delete: false, 'audit-view-model': false } },
      (p) => mockLoanMgmtRoutes(p)
    );
    try {
      await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
      await expect(page.getByRole('button', { name: /Create|New Loan/i })).toHaveCount(0);
    } finally {
      await context.close();
    }
  });

  test('TC-LM-V3-007: Responsive Matrix — Mobile & Tablet (360px to 1024px) zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupLoanMockRoutes(page);
    await mockLoanMgmtRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
    for (const vp of [...RESPONSIVE_VIEWPORTS.mobile, ...RESPONSIVE_VIEWPORTS.tablet]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-LM-V3-008: Responsive Matrix — Laptop (12"-16") & Desktop (FHD-4K) zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupLoanMockRoutes(page);
    await mockLoanMgmtRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
    for (const vp of [...RESPONSIVE_VIEWPORTS.laptop, ...RESPONSIVE_VIEWPORTS.desktop]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-LM-V3-009: Invalid ID (/999999 -> 404) & Mid-session HTTP 401 expiry degrade gracefully [Checklist Cat 6 & 7]', async ({ page }) => {
    await setupLoanMockRoutes(page);
    await mockLoanMgmtRoutes(page);
    await assertInvalidDetailIdResilience(page, `${ROUTE}/999999`);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertMidSession401Resilience(page, ROUTE, `**${API}/fetch/**`);
  });

  test('TC-LM-V3-010: XSS & special character search safety [Checklist Cat 4 & 6]', async ({ page }) => {
    await setupLoanMockRoutes(page);
    await mockLoanMgmtRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
    await assertXssSafe(page, getBcTableSearchInput(page), XSS_TEST_PAYLOAD);
  });
});
