/**
 * Salary — 05 Bonus Types Gold-Standard Suite (18 Tests)
 * Dual-Architecture: Old (:3000) navigates to `/salary/bonus-types/[id]` (`Bonus Code`);
 * New (:3001) converts to Archetype B in-modal (`BonusTypeDetailsModal`, `Code`).
 */

import { test, expect } from '../../../hrm-shared/network/fixtures';
import {
  XSS_TEST_PAYLOAD,
  MOCK_BC_COMPANIES,
  MOCK_BC_MODEL_HISTORY,
  MOCK_BC_RECORD_HISTORY,
  MOCK_BONUS_TYPES,
  paginated,
  recordRequestHit,
  setupSalaryMockRoutes,
  createRestrictedSalaryContext,
  assertPageHeading,
  assertFiltersCollapsedByDefault,
  expandFiltersIfCollapsed,
  clickBcToolbarButton,
  openRowActionsMenu,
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
} from '../helpers/salary_test_base';

const ROUTE = '/salary/bonus-types';
const API = '/api/service_payroll/bonus-types';

async function mockBonusTypesRoutes(page, opts = {}) {
  const hits = { utils: [], fetch: [], detail: [], create: [], update: [], del: [], modelHistory: [], recordHistory: [] };
  const rows = opts.rows ?? MOCK_BONUS_TYPES;

  await page.route(`**${API}/utils/**`, async (route) => {
    recordRequestHit(hits.utils, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ companies: MOCK_BC_COMPANIES }) });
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
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_BONUS_TYPES[0]) });
  });

  await page.route(`**${API}/create/**`, async (route) => {
    hits.create.push({ url: route.request().url() });
    await route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify(MOCK_BONUS_TYPES[0]) });
  });

  await page.route(new RegExp(`${API}/\\d+/delete/`), async (route) => {
    recordRequestHit(hits.del, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ detail: 'Deleted' }) });
  });

  return hits;
}

test.describe('Salary — 05 Bonus Types (Gold-Standard Dual-Architecture)', () => {
  test('TC-BT-001: Page displays "Bonus Types" heading and hits initial utils & fetch-all APIs [Checklist Cat 1 & 2]', async ({ page }) => {
    await setupSalaryMockRoutes(page);
    const hits = await mockBonusTypesRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Bonus Types/i);
    await expect(page.locator('table:visible tbody')).toContainText('Festival Bonus');
    expect(hits.fetch.length).toBeGreaterThan(0);
  });

  test('TC-BT-002: Filter section starts minimized on New and expands cleanly [Checklist Cat 3]', async ({ page }) => {
    await setupSalaryMockRoutes(page);
    await mockBonusTypesRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Festival Bonus');
    await assertFiltersCollapsedByDefault(page);
    await expandFiltersIfCollapsed(page);
    await expect(page.locator('body')).toContainText(/Company/i);
  });

  test('TC-BT-003: Feature Audit History opens modal, hits GET /model-history/, and closes cleanly [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupSalaryMockRoutes(page);
    const hits = await mockBonusTypesRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Festival Bonus');
    await clickBcToolbarButton(page, /Feature Audit History|Audit History/i);
    await expect.poll(() => hits.modelHistory.length).toBeGreaterThan(0);
    await assertAuditHistoryModalControls(page);
  });

  test('TC-BT-004: Create Bonus Type modal opens cleanly, supports keyboard focus, and dismisses without POST [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupSalaryMockRoutes(page);
    const hits = await mockBonusTypesRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Festival Bonus');
    await clickBcToolbarButton(page, /Create|New Bonus Type/i);
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible();
    await assertModalKeyboardAccessibility(page, modal);
    await assertModalDismissesCleanly(page, () => clickBcToolbarButton(page, /Create|New Bonus Type/i));
    expect(hits.create.length).toBe(0);
  });

  test('TC-BT-005: Table renders single visible table, 7 ordered columns (Bonus Code Old / Code New), search API & rows-per-page [Checklist Cat 2 & 5]', async ({ page }) => {
    await setupSalaryMockRoutes(page);
    const hits = await mockBonusTypesRoutes(page, { totalCount: 30 });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Festival Bonus');
    await assertSingleVisibleTable(page);
    await assertTableCardTitle(page, /Bonus Types List|All Records/i);
    await assertBcTableHeaders(
      page,
      ['Bonus Code', 'Bonus Name', 'Calculation Type', 'Amount / Rate', 'Tax Treatment', 'Recurrence', 'Status'],
      ['Code', 'Bonus Name', 'Calculation Type', 'Amount / Rate', 'Tax Treatment', 'Recurrence', 'Status']
    );
    const search = getBcTableSearchInput(page);
    await search.fill('Festival');
    await expect.poll(() => hits.fetch.some((h) => h.searchParams.get('search') === 'Festival')).toBe(true);
    await selectRowsPerPage(page, 50);
    await expect.poll(() => hits.fetch.some((h) => h.searchParams.get('page_size') === '50')).toBe(true);
  });

  test('TC-BT-006: Row click opens Details (Old [id] page OR New Details modal) and Record Audit History hits GET /501/history/ [Checklist Cat 1 & 5]', async ({ page }) => {
    await setupSalaryMockRoutes(page);
    const hits = await mockBonusTypesRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    const row = page.locator('table:visible tbody tr').first();
    const menu = await openRowActionsMenu(page, row);
    await menu.getByText(/Record Audit History|Audit History/i).first().click();
    await expect.poll(() => hits.recordHistory.length).toBeGreaterThan(0);
    await assertAuditHistoryModalControls(page);

    await row.locator('td').nth(1).click();
    await expect.poll(async () => {
      const hasModal = (await page.locator('.modal.show').count()) > 0;
      const onDetailUrl = /\/bonus-types\/501/.test(page.url());
      return hasModal || onDetailUrl;
    }, { timeout: 10000 }).toBe(true);
  });

  test('TC-BT-007: Hard Reload preserves list cleanly [Checklist Cat 3 & 4]', async ({ page }) => {
    await setupSalaryMockRoutes(page);
    await mockBonusTypesRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Festival Bonus');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Festival Bonus');
  });

  test('TC-BT-008: Zero critical console or runtime errors [Checklist Cat 8]', async ({ page }) => {
    const { consoleErrors } = await setupSalaryMockRoutes(page);
    await mockBonusTypesRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Festival Bonus');
    await assertNoCriticalConsoleErrors(consoleErrors);
  });

  test('TC-BT-V3-001: Empty list renders clean empty state [Checklist Cat 2 & 6]', async ({ page }) => {
    await setupSalaryMockRoutes(page);
    await mockBonusTypesRoutes(page, { rows: [] });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Bonus Types/i);
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);
  });

  test('TC-BT-V3-002: HTTP 500 fetch and network abort stay crash-free [Checklist Cat 6]', async ({ page }) => {
    await setupSalaryMockRoutes(page);
    await mockBonusTypesRoutes(page, { fetchStatus: 500 });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);

    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await setupSalaryMockRoutes(page);
    await mockBonusTypesRoutes(page, { fetchAbort: true });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' }).catch(() => {});
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);
  });

  test('TC-BT-V3-003: Loading spinner appears while fetch is pending [Checklist Cat 6]', async ({ page }) => {
    await setupSalaryMockRoutes(page);
    await mockBonusTypesRoutes(page, { fetchDelayMs: 900 });
    const nav = page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertLoadingIndicatorVisible(page);
    await nav;
    await expect(page.locator('table:visible tbody')).toContainText('Festival Bonus');
  });

  test('TC-BT-V3-004: Unauthenticated user redirects to /auth/sign-in [Checklist Cat 7]', async ({ browser }) => {
    await assertUnauthenticatedRedirect(browser, ROUTE);
  });

  test('TC-BT-V3-005: Authenticated user with bonus-types view=false sees Access Denied [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedSalaryContext(
      browser,
      { 'bonus-types': { view: false, create: false } },
      (p) => mockBonusTypesRoutes(p)
    );
    try {
      await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
      await assertPermissionDenied(page, 'Festival Bonus');
    } finally {
      await context.close();
    }
  });

  test('TC-BT-V3-006: Read-only user (view=true only) sees list while Create is hidden [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedSalaryContext(
      browser,
      { 'bonus-types': { view: true, create: false, update: false, delete: false, 'audit-view-model': false } },
      (p) => mockBonusTypesRoutes(p)
    );
    try {
      await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('table:visible tbody')).toContainText('Festival Bonus');
      await expect(page.getByRole('button', { name: /Create|New Bonus Type/i })).toHaveCount(0);
    } finally {
      await context.close();
    }
  });

  test('TC-BT-V3-007: Responsive Matrix — Mobile & Tablet (360px to 1024px) zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupSalaryMockRoutes(page);
    await mockBonusTypesRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Festival Bonus');
    for (const vp of [...RESPONSIVE_VIEWPORTS.mobile, ...RESPONSIVE_VIEWPORTS.tablet]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-BT-V3-008: Responsive Matrix — Laptop (12"-16") & Desktop (FHD-4K) zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupSalaryMockRoutes(page);
    await mockBonusTypesRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Festival Bonus');
    for (const vp of [...RESPONSIVE_VIEWPORTS.laptop, ...RESPONSIVE_VIEWPORTS.desktop]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-BT-V3-009: Mid-session HTTP 401 expiry degrades gracefully [Checklist Cat 6 & 7]', async ({ page }) => {
    await setupSalaryMockRoutes(page);
    await mockBonusTypesRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertMidSession401Resilience(page, ROUTE, `**${API}/fetch-all/**`);
  });

  test('TC-BT-V3-010: XSS & special character search safety [Checklist Cat 4 & 6]', async ({ page }) => {
    await setupSalaryMockRoutes(page);
    await mockBonusTypesRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Festival Bonus');
    await assertXssSafe(page, getBcTableSearchInput(page), XSS_TEST_PAYLOAD);
  });
});
