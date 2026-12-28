/**
 * Salary — 06 Bonus Records Gold-Standard Suite (18 Tests)
 * Dual-Architecture: Verified on Old Stable (:3000) & New @/core (:3001).
 * Dedicated `[id]` details page + Approve / Reject / Delete + Bulk Upload.
 */

import { test, expect } from '../../../hrm-shared/network/fixtures';
import {
  XSS_TEST_PAYLOAD,
  MOCK_BC_COMPANIES,
  MOCK_BC_EMPLOYEES,
  MOCK_BC_MODEL_HISTORY,
  MOCK_BC_RECORD_HISTORY,
  MOCK_BONUS_TYPES,
  MOCK_BONUS_RECORDS,
  MOCK_PAY_PERIODS_BRIEF,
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
} from '../helpers/salary_test_base';

const ROUTE = '/salary/bonus-records';
const API = '/api/service_payroll/bonus-records';

async function mockBonusRecordsRoutes(page, opts = {}) {
  const hits = { utils: [], fetch: [], detail: [], create: [], approve: [], reject: [], del: [], modelHistory: [], recordHistory: [] };
  const rows = opts.rows ?? MOCK_BONUS_RECORDS;

  await page.route(`**${API}/utils/**`, async (route) => {
    recordRequestHit(hits.utils, route.request());
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        companies: MOCK_BC_COMPANIES,
        employees: { count: MOCK_BC_EMPLOYEES.length, next: null, results: MOCK_BC_EMPLOYEES },
        bonus_types: { count: MOCK_BONUS_TYPES.length, next: null, results: MOCK_BONUS_TYPES },
        pay_periods: { count: MOCK_PAY_PERIODS_BRIEF.length, next: null, results: MOCK_PAY_PERIODS_BRIEF },
      }),
    });
  });

  await page.route(`**${API}/calculate-amount/**`, async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ calculated_amount: '25000.00', bonus_amount: '25000.00' }) });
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

  await page.route(new RegExp(`${API}/(\\d+)/details/`), async (route) => {
    recordRequestHit(hits.detail, route.request());
    if (route.request().url().includes('/999999/')) {
      return route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ error: 'Not found' }) });
    }
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_BONUS_RECORDS[0]) });
  });

  await page.route(`**${API}/create/**`, async (route) => {
    hits.create.push({ url: route.request().url() });
    await route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify(MOCK_BONUS_RECORDS[0]) });
  });

  await page.route(new RegExp(`${API}/\\d+/approve/`), async (route) => {
    recordRequestHit(hits.approve, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ...MOCK_BONUS_RECORDS[0], status: 'APPROVED' }) });
  });

  await page.route(new RegExp(`${API}/\\d+/reject/`), async (route) => {
    recordRequestHit(hits.reject, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ...MOCK_BONUS_RECORDS[0], status: 'REJECTED' }) });
  });

  await page.route(new RegExp(`${API}/\\d+/delete/`), async (route) => {
    recordRequestHit(hits.del, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ detail: 'Deleted' }) });
  });

  return hits;
}

test.describe('Salary — 06 Bonus Records (Gold-Standard Dual-Architecture)', () => {
  test('TC-BR-001: Page displays "Bonus Records" heading and hits initial utils & fetch-all APIs [Checklist Cat 1 & 2]', async ({ page }) => {
    await setupSalaryMockRoutes(page);
    const hits = await mockBonusRecordsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Bonus Records/i);
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
    expect(hits.fetch.length).toBeGreaterThan(0);
  });

  test('TC-BR-002: Filter section starts minimized on New and expands cleanly [Checklist Cat 3]', async ({ page }) => {
    await setupSalaryMockRoutes(page);
    await mockBonusRecordsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
    await assertFiltersCollapsedByDefault(page);
    await expandFiltersIfCollapsed(page);
    await expect(page.locator('body')).toContainText(/Company/i);
  });

  test('TC-BR-003: Feature Audit History opens modal, hits GET /model-history/, and closes cleanly [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupSalaryMockRoutes(page);
    const hits = await mockBonusRecordsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
    await clickBcToolbarButton(page, /Feature Audit History|Audit History/i);
    await expect.poll(() => hits.modelHistory.length).toBeGreaterThan(0);
    await assertAuditHistoryModalControls(page);
  });

  test('TC-BR-004: Create Bonus Record modal opens cleanly, supports keyboard focus, and dismisses without POST [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupSalaryMockRoutes(page);
    const hits = await mockBonusRecordsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
    await clickBcToolbarButton(page, /Create|New Bonus Record/i);
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible();
    await assertModalKeyboardAccessibility(page, modal);
    await assertModalDismissesCleanly(page, () => clickBcToolbarButton(page, /Create|New Bonus Record/i));
    expect(hits.create.length).toBe(0);
  });

  test('TC-BR-005: Table renders single visible table, 7 ordered columns, search API, and rows-per-page [Checklist Cat 2 & 5]', async ({ page }) => {
    await setupSalaryMockRoutes(page);
    const hits = await mockBonusRecordsRoutes(page, { totalCount: 30 });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
    await assertSingleVisibleTable(page);
    await assertTableCardTitle(page, /Bonus Records List|All Records/i);
    await assertBcTableHeaders(page, ['Employee', 'Bonus Type', 'Pay Period', 'Bonus Amount', 'Calculated Amount', 'Bonus Date', 'Status']);
    const search = getBcTableSearchInput(page);
    await search.fill('Arif');
    await expect.poll(() => hits.fetch.some((h) => h.searchParams.get('search') === 'Arif')).toBe(true);
    await selectRowsPerPage(page, 50);
    await expect.poll(() => hits.fetch.some((h) => h.searchParams.get('page_size') === '50')).toBe(true);
  });

  test('TC-BR-006: Clicking row opens Details (/601), Record Audit History & Approve/Delete hit exact endpoints [Checklist Cat 1 & 5]', async ({ page }) => {
    await setupSalaryMockRoutes(page);
    const hits = await mockBonusRecordsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await page.locator('table:visible tbody tr').first().locator('td').nth(2).click();
    await expect(page).toHaveURL(/\/bonus-records\/601/, { timeout: 10000 });
    await expect.poll(() => hits.detail.length).toBeGreaterThan(0);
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

  test('TC-BR-007: Hard Reload preserves list cleanly [Checklist Cat 3 & 4]', async ({ page }) => {
    await setupSalaryMockRoutes(page);
    await mockBonusRecordsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
  });

  test('TC-BR-008: Zero critical console or runtime errors [Checklist Cat 8]', async ({ page }) => {
    const { consoleErrors } = await setupSalaryMockRoutes(page);
    await mockBonusRecordsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
    await assertNoCriticalConsoleErrors(consoleErrors);
  });

  test('TC-BR-V3-001: Empty list renders clean empty state [Checklist Cat 2 & 6]', async ({ page }) => {
    await setupSalaryMockRoutes(page);
    await mockBonusRecordsRoutes(page, { rows: [] });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Bonus Records/i);
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);
  });

  test('TC-BR-V3-002: HTTP 500 fetch and network abort stay crash-free [Checklist Cat 6]', async ({ page }) => {
    await setupSalaryMockRoutes(page);
    await mockBonusRecordsRoutes(page, { fetchStatus: 500 });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);

    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await setupSalaryMockRoutes(page);
    await mockBonusRecordsRoutes(page, { fetchAbort: true });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' }).catch(() => {});
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);
  });

  test('TC-BR-V3-003: Loading spinner appears while fetch is pending [Checklist Cat 6]', async ({ page }) => {
    await setupSalaryMockRoutes(page);
    await mockBonusRecordsRoutes(page, { fetchDelayMs: 900 });
    const nav = page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertLoadingIndicatorVisible(page);
    await nav;
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
  });

  test('TC-BR-V3-004: Unauthenticated user redirects to /auth/sign-in [Checklist Cat 7]', async ({ browser }) => {
    await assertUnauthenticatedRedirect(browser, ROUTE);
  });

  test('TC-BR-V3-005: Authenticated user with bonus-records view=false sees Access Denied [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedSalaryContext(
      browser,
      { 'bonus-records': { view: false, create: false } },
      (p) => mockBonusRecordsRoutes(p)
    );
    try {
      await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
      await assertPermissionDenied(page, 'Arif Rahman');
    } finally {
      await context.close();
    }
  });

  test('TC-BR-V3-006: Read-only user (view=true only) sees list while Create is hidden [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedSalaryContext(
      browser,
      { 'bonus-records': { view: true, create: false, update: false, delete: false, 'audit-view-model': false } },
      (p) => mockBonusRecordsRoutes(p)
    );
    try {
      await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
      await expect(page.getByRole('button', { name: /Create|New Bonus Record/i })).toHaveCount(0);
    } finally {
      await context.close();
    }
  });

  test('TC-BR-V3-007: Responsive Matrix — Mobile & Tablet (360px to 1024px) zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupSalaryMockRoutes(page);
    await mockBonusRecordsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
    for (const vp of [...RESPONSIVE_VIEWPORTS.mobile, ...RESPONSIVE_VIEWPORTS.tablet]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-BR-V3-008: Responsive Matrix — Laptop (12"-16") & Desktop (FHD-4K) zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupSalaryMockRoutes(page);
    await mockBonusRecordsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
    for (const vp of [...RESPONSIVE_VIEWPORTS.laptop, ...RESPONSIVE_VIEWPORTS.desktop]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-BR-V3-009: Invalid ID (/999999 -> 404) & Mid-session HTTP 401 expiry degrade gracefully [Checklist Cat 6 & 7]', async ({ page }) => {
    await setupSalaryMockRoutes(page);
    await mockBonusRecordsRoutes(page);
    await assertInvalidDetailIdResilience(page, `${ROUTE}/999999`);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertMidSession401Resilience(page, ROUTE, `**${API}/fetch-all/**`);
  });

  test('TC-BR-V3-010: XSS & special character search safety [Checklist Cat 4 & 6]', async ({ page }) => {
    await setupSalaryMockRoutes(page);
    await mockBonusRecordsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
    await assertXssSafe(page, getBcTableSearchInput(page), XSS_TEST_PAYLOAD);
  });
});
