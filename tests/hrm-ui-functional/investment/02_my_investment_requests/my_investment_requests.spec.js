/**
 * Investment Management — 02 My Investment Requests Gold-Standard Suite (16 Tests)
 * Dual-Architecture: Verified on Old Stable (:3000) & New @/core (:3001).
 */

import { test, expect } from '../../../hrm-shared/network/fixtures';
import {
  MOCK_INVESTMENT_TYPES,
  MOCK_DECLARATION_STATUSES,
  MOCK_INVESTMENTS,
  MOCK_BC_RECORD_HISTORY,
  paginated,
  recordRequestHit,
  setupInvestmentMockRoutes,
  createRestrictedInvestmentContext,
  assertPageHeading,
  assertFiltersCollapsedByDefault,
  expandFiltersIfCollapsed,
  clickBcToolbarButton,
  clickDetailsAction,
  selectBcDropdownOption,
  confirmActionModal,
  assertTableCardTitle,
  assertSingleVisibleTable,
  assertBcTableHeaders,
  assertMandatoryAsterisk,
  assertModalDismissesCleanly,
  assertModalKeyboardAccessibility,
  assertLoadingIndicatorVisible,
  assertUnauthenticatedRedirect,
  assertPermissionDenied,
  assertZeroHorizontalOverflow,
  assertNoCriticalConsoleErrors,
  assertInvalidDetailIdResilience,
  assertMidSession401Resilience,
  RESPONSIVE_VIEWPORTS,
} from '../helpers/investment_test_base';

const ROUTE = '/investment/my-investment-requests';
const API = '/api/employee/employee/employee-investment-requests';

async function mockMyInvestmentRoutes(page, opts = {}) {
  const hits = { utils: [], fetch: [], detail: [], create: [], submit: [], recordHistory: [] };
  const rows = opts.rows ?? MOCK_INVESTMENTS;

  await page.route(`**${API}/utils/**`, async (route) => {
    recordRequestHit(hits.utils, route.request());
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        investment_type: MOCK_INVESTMENT_TYPES,
        declaration_status: MOCK_DECLARATION_STATUSES,
      }),
    });
  });

  await page.route(`**${API}/fetch/**`, async (route) => {
    const req = route.request();
    recordRequestHit(hits.fetch, req);
    if (opts.fetchDelayMs) await new Promise((r) => setTimeout(r, opts.fetchDelayMs));
    if (opts.fetchAbort) return route.abort('failed');
    if (opts.fetchStatus && opts.fetchStatus !== 200) {
      return route.fulfill({ status: opts.fetchStatus, contentType: 'application/json', body: JSON.stringify({ error: 'Server error' }) });
    }
    const url = new URL(req.url());
    const status = url.searchParams.get('status') || '';
    let list = [...rows];
    if (status) list = list.filter((r) => r.declaration_status === status);
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(paginated(list)) });
  });

  await page.route(new RegExp(`${API}/(\\d+)/details/`), async (route) => {
    recordRequestHit(hits.detail, route.request());
    if (route.request().url().includes('/999999/')) return route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ error: 'Not found' }) });
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_INVESTMENTS[0]) });
  });

  await page.route(`**${API}/create/**`, async (route) => {
    hits.create.push({ url: route.request().url() });
    await route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify(MOCK_INVESTMENTS[0]) });
  });

  await page.route(new RegExp(`${API}/\\d+/submit/`), async (route) => {
    recordRequestHit(hits.submit, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ...MOCK_INVESTMENTS[0], declaration_status: 'PENDING', status: 'PENDING' }) });
  });

  await page.route(new RegExp(`${API}/\\d+/history/`), async (route) => {
    recordRequestHit(hits.recordHistory, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_BC_RECORD_HISTORY) });
  });

  return hits;
}

test.describe('Investment Management — 02 My Investment Requests (Gold-Standard Dual-Architecture)', () => {
  test('TC-MIR-001: Page displays "My Investment Requests" heading, Filters minimized, and hits utils & fetch APIs [Checklist Cat 1 & 2]', async ({ page }) => {
    await setupInvestmentMockRoutes(page);
    const hits = await mockMyInvestmentRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /My Investment Requests/i);
    await assertFiltersCollapsedByDefault(page);
    await expect(page.locator('table:visible tbody')).toContainText('Deposit Pension Scheme');
    expect(hits.fetch.length).toBeGreaterThan(0);
  });

  test('TC-MIR-002: Status filter sends status=DRAFT cleanly [Checklist Cat 3]', async ({ page }) => {
    await setupInvestmentMockRoutes(page);
    const hits = await mockMyInvestmentRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expandFiltersIfCollapsed(page);
    await selectBcDropdownOption(page, page.locator('.card:visible').first(), /Status/i, /Draft/i);
    await expect.poll(() => hits.fetch.some((h) => h.params.status === 'DRAFT')).toBe(true);
  });

  test('TC-MIR-003: Create Request modal verifies mandatory (*) fields, empty block & dismiss [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupInvestmentMockRoutes(page);
    const hits = await mockMyInvestmentRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await clickBcToolbarButton(page, /Request Investment|Create/i);
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible();
    await assertMandatoryAsterisk(modal, /Investment Amount|Amount/i);
    await assertModalKeyboardAccessibility(page, modal);
    const submitBtn = modal.locator('.modal-footer button[type="submit"], .modal-footer button.btn-primary').last();
    if (!(await submitBtn.isDisabled())) {
      await submitBtn.click();
      await page.waitForTimeout(400);
    }
    expect(hits.create.length).toBe(0);
    await assertModalDismissesCleanly(page, () => clickBcToolbarButton(page, /Request Investment|Create/i));
  });

  test('TC-MIR-004: Table renders single visible table and 6 ordered columns [Checklist Cat 2 & 5]', async ({ page }) => {
    await setupInvestmentMockRoutes(page);
    await mockMyInvestmentRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertSingleVisibleTable(page);
    await assertTableCardTitle(page, /My Investment Requests|All Records/i);
    await assertBcTableHeaders(page, ['Investment Type', 'Investment Amount', 'Investment Date', 'Maturity Date', 'Declaration Date', 'Status']);
  });

  test('TC-MIR-005: Clicking row navigates to Details (/101), Submit hits POST /101/submit/, and Back returns cleanly [Checklist Cat 1, 2 & 5]', async ({ page }) => {
    await setupInvestmentMockRoutes(page);
    const hits = await mockMyInvestmentRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await page.locator('table:visible tbody tr').first().locator('td').first().click();
    await expect(page).toHaveURL(/\/investment\/my-investment-requests\/101/, { timeout: 10000 });
    await expect.poll(() => hits.detail.length).toBeGreaterThan(0);
    await clickDetailsAction(page, /^Submit$/i);
    await confirmActionModal(page, { confirm: true });
    await expect.poll(() => hits.submit.length).toBe(1);
    await page.getByRole('button', { name: /Back/i }).first().click();
    await expect(page).toHaveURL(/\/investment\/my-investment-requests(\?.*)?$/);
  });

  test('TC-MIR-006: Hard Reload preserves list & zero critical console errors [Checklist Cat 3 & 8]', async ({ page }) => {
    const { consoleErrors } = await setupInvestmentMockRoutes(page);
    await mockMyInvestmentRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Deposit Pension Scheme');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Deposit Pension Scheme');
    await assertNoCriticalConsoleErrors(consoleErrors);
  });

  test('TC-MIR-V3-001: Empty list renders clean empty state [Checklist Cat 2 & 6]', async ({ page }) => {
    await setupInvestmentMockRoutes(page);
    await mockMyInvestmentRoutes(page, { rows: [] });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /My Investment Requests/i);
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);
  });

  test('TC-MIR-V3-002: HTTP 500 fetch and network abort stay crash-free [Checklist Cat 6]', async ({ page }) => {
    await setupInvestmentMockRoutes(page);
    await mockMyInvestmentRoutes(page, { fetchStatus: 500 });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);

    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await setupInvestmentMockRoutes(page);
    await mockMyInvestmentRoutes(page, { fetchAbort: true });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' }).catch(() => {});
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);
  });

  test('TC-MIR-V3-003: Loading spinner appears while fetch is pending [Checklist Cat 6]', async ({ page }) => {
    await setupInvestmentMockRoutes(page);
    await mockMyInvestmentRoutes(page, { fetchDelayMs: 900 });
    const nav = page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertLoadingIndicatorVisible(page);
    await nav;
    await expect(page.locator('table:visible tbody')).toContainText('Deposit Pension Scheme');
  });

  test('TC-MIR-V3-004: Unauthenticated user redirects to /auth/sign-in [Checklist Cat 7]', async ({ browser }) => {
    await assertUnauthenticatedRedirect(browser, ROUTE);
  });

  test('TC-MIR-V3-005: Authenticated user with view=false sees Access Denied [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedInvestmentContext(
      browser,
      { 'employee-investment-request': { view: false, create: false } },
      (p) => mockMyInvestmentRoutes(p)
    );
    try {
      await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
      await assertPermissionDenied(page, 'Deposit Pension Scheme');
    } finally {
      await context.close();
    }
  });

  test('TC-MIR-V3-006: Read-only user (view=true only) sees list while Create is hidden [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedInvestmentContext(
      browser,
      { 'employee-investment-request': { view: true, create: false, update: false, submit: false, cancel: false } },
      (p) => mockMyInvestmentRoutes(p)
    );
    try {
      await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('table:visible tbody')).toContainText('Deposit Pension Scheme');
      await expect(page.getByRole('button', { name: /Request Investment|Create/i })).toHaveCount(0);
    } finally {
      await context.close();
    }
  });

  test('TC-MIR-V3-007: Responsive Matrix — Mobile & Tablet (360px to 1024px) zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupInvestmentMockRoutes(page);
    await mockMyInvestmentRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Deposit Pension Scheme');
    for (const vp of [...RESPONSIVE_VIEWPORTS.mobile, ...RESPONSIVE_VIEWPORTS.tablet]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-MIR-V3-008: Responsive Matrix — Laptop (12"-16") & Desktop (FHD-4K) zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupInvestmentMockRoutes(page);
    await mockMyInvestmentRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Deposit Pension Scheme');
    for (const vp of [...RESPONSIVE_VIEWPORTS.laptop, ...RESPONSIVE_VIEWPORTS.desktop]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-MIR-V3-009: Invalid ID (/999999 -> 404) degrades gracefully [Checklist Cat 6]', async ({ page }) => {
    await setupInvestmentMockRoutes(page);
    await mockMyInvestmentRoutes(page);
    await assertInvalidDetailIdResilience(page, `${ROUTE}/999999`);
  });

  test('TC-MIR-V3-010: Mid-session HTTP 401 expiry degrades gracefully [Checklist Cat 6 & 7]', async ({ page }) => {
    await setupInvestmentMockRoutes(page);
    await mockMyInvestmentRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertMidSession401Resilience(page, ROUTE, `**${API}/fetch/**`);
  });
});
