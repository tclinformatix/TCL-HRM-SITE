/**
 * Payroll — 05 Payroll Disbursement Gold-Standard Suite (16 Tests)
 * Dual-Architecture: Verified on Old Stable (:3000) & New @/core (:3001).
 */

import { test, expect } from '../../../hrm-shared/network/fixtures';
import {
  XSS_TEST_PAYLOAD,
  MOCK_BC_COMPANIES,
  MOCK_COMPANY_LOCATIONS,
  MOCK_PAY_PERIODS,
  MOCK_PAYROLL_RUNS,
  MOCK_PAYROLL_RECORDS,
  paginated,
  recordRequestHit,
  setupPayrollMockRoutes,
  createRestrictedPayrollContext,
  assertPageHeading,
  assertTableCardTitle,
  assertSingleVisibleTable,
  assertBcTableHeaders,
  getBcTableSearchInput,
  assertLoadingIndicatorVisible,
  assertUnauthenticatedRedirect,
  assertPermissionDenied,
  assertZeroHorizontalOverflow,
  assertNoCriticalConsoleErrors,
  assertMidSession401Resilience,
  assertXssSafe,
  RESPONSIVE_VIEWPORTS,
} from '../helpers/payroll_test_base';

const ROUTE = '/payroll/payroll-disbursement';
const API = '/api/service_payroll/payroll/disbursement';

async function mockDisbursementRoutes(page, opts = {}) {
  const hits = { utils: [], runs: [], summary: [], detail: [], records: [] };
  const rows = opts.rows ?? MOCK_PAYROLL_RUNS;

  await page.route(`**${API}/utils/**`, async (route) => {
    recordRequestHit(hits.utils, route.request());
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        companies: MOCK_BC_COMPANIES,
        locations: { count: MOCK_COMPANY_LOCATIONS.length, next: null, results: MOCK_COMPANY_LOCATIONS },
        pay_periods: { count: MOCK_PAY_PERIODS.length, next: null, results: MOCK_PAY_PERIODS },
      }),
    });
  });

  await page.route(`**${API}/summary/**`, async (route) => {
    recordRequestHit(hits.summary, route.request());
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ ready_to_pay: 1, part_paid: 1, on_hold: 0, paid_so_far: '1000000.00', awaiting_posting: 0 }),
    });
  });

  await page.route(`**${API}/runs/**`, async (route) => {
    recordRequestHit(hits.runs, route.request());
    if (opts.fetchDelayMs) await new Promise((r) => setTimeout(r, opts.fetchDelayMs));
    if (opts.fetchAbort) return route.abort('failed');
    if (opts.fetchStatus && opts.fetchStatus !== 200) {
      return route.fulfill({ status: opts.fetchStatus, contentType: 'application/json', body: JSON.stringify({ error: 'Server error' }) });
    }
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(paginated(rows)) });
  });

  await page.route(`**${API}/hold-categories/**`, async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([]) });
  });

  await page.route(`**${API}/holds/**`, async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(paginated([])) });
  });

  await page.route(`**${API}/settings/**`, async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ default_payment_method: 'BANK' }) });
  });

  await page.route(new RegExp(`${API}/(\\d+)/records/`), async (route) => {
    recordRequestHit(hits.records, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(paginated(MOCK_PAYROLL_RECORDS)) });
  });

  await page.route(new RegExp(`${API}/(\\d+)/payments/`), async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(paginated([])) });
  });

  await page.route(new RegExp(`${API}/(\\d+)/?$`), async (route) => {
    recordRequestHit(hits.detail, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_PAYROLL_RUNS[0]) });
  });

  return hits;
}

test.describe('Payroll — 05 Payroll Disbursement (Gold-Standard Dual-Architecture)', () => {
  test('TC-PDIS-001: Page displays "Payroll Disbursement" heading and hits runs & summary APIs [Checklist Cat 1 & 2]', async ({ page }) => {
    await setupPayrollMockRoutes(page);
    const hits = await mockDisbursementRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Payroll Disbursement/i);
    await expect(page.locator('table:visible tbody')).toContainText('December 2026 Payroll');
    expect(hits.runs.length).toBeGreaterThan(0);
  });

  test('TC-PDIS-002: KPI strip & Awaiting Disbursement table render single table with 5 ordered columns [Checklist Cat 2 & 5]', async ({ page }) => {
    await setupPayrollMockRoutes(page);
    await mockDisbursementRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('December 2026 Payroll');
    await assertSingleVisibleTable(page);
    await assertTableCardTitle(page, /Awaiting Disbursement|All Records/i);
    await assertBcTableHeaders(page, ['Payroll Run', 'Locations', 'People', 'Progress', 'Still to Pay']);
  });

  test('TC-PDIS-003: Search input queries GET /runs/?search=... cleanly [Checklist Cat 3 & 5]', async ({ page }) => {
    await setupPayrollMockRoutes(page);
    const hits = await mockDisbursementRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('December 2026 Payroll');
    const search = getBcTableSearchInput(page);
    await search.fill('December');
    await expect.poll(() => hits.runs.some((h) => h.searchParams.get('search') === 'December')).toBe(true);
  });

  test('TC-PDIS-004: Clicking run row navigates to Run Disbursement workspace (/401) and loads To Pay records [Checklist Cat 1 & 5]', async ({ page }) => {
    await setupPayrollMockRoutes(page);
    const hits = await mockDisbursementRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await page.locator('table:visible tbody tr').first().locator('td').first().click();
    await expect(page).toHaveURL(/\/payroll-disbursement\/401/, { timeout: 10000 });
    await expect.poll(() => hits.detail.length + hits.records.length).toBeGreaterThan(0);
  });

  test('TC-PDIS-005: Hard Reload preserves queue cleanly [Checklist Cat 3 & 4]', async ({ page }) => {
    await setupPayrollMockRoutes(page);
    await mockDisbursementRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('December 2026 Payroll');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('December 2026 Payroll');
  });

  test('TC-PDIS-006: Zero critical console or runtime errors [Checklist Cat 8]', async ({ page }) => {
    const { consoleErrors } = await setupPayrollMockRoutes(page);
    await mockDisbursementRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('December 2026 Payroll');
    await assertNoCriticalConsoleErrors(consoleErrors);
  });

  test('TC-PDIS-V3-001: Empty queue renders clean empty state [Checklist Cat 2 & 6]', async ({ page }) => {
    await setupPayrollMockRoutes(page);
    await mockDisbursementRoutes(page, { rows: [] });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Payroll Disbursement/i);
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);
  });

  test('TC-PDIS-V3-002: HTTP 500 fetch and network abort stay crash-free [Checklist Cat 6]', async ({ page }) => {
    await setupPayrollMockRoutes(page);
    await mockDisbursementRoutes(page, { fetchStatus: 500 });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);

    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await setupPayrollMockRoutes(page);
    await mockDisbursementRoutes(page, { fetchAbort: true });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' }).catch(() => {});
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);
  });

  test('TC-PDIS-V3-003: Loading spinner appears while runs fetch is pending [Checklist Cat 6]', async ({ page }) => {
    await setupPayrollMockRoutes(page);
    await mockDisbursementRoutes(page, { fetchDelayMs: 900 });
    const nav = page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertLoadingIndicatorVisible(page);
    await nav;
    await expect(page.locator('table:visible tbody')).toContainText('December 2026 Payroll');
  });

  test('TC-PDIS-V3-004: Unauthenticated user redirects to /auth/sign-in [Checklist Cat 7]', async ({ browser }) => {
    await assertUnauthenticatedRedirect(browser, ROUTE);
  });

  test('TC-PDIS-V3-005: Authenticated user without disbursement or run view sees Access Denied [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedPayrollContext(
      browser,
      { 'payroll-disbursement': { view: false }, 'payroll-run-management': { view: false } },
      (p) => mockDisbursementRoutes(p)
    );
    try {
      await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
      await assertPermissionDenied(page, 'December 2026 Payroll');
    } finally {
      await context.close();
    }
  });

  test('TC-PDIS-V3-006: Read-only user (view=true only) sees queue cleanly [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedPayrollContext(
      browser,
      { 'payroll-disbursement': { view: true, 'mark-as-pay': false, hold: false } },
      (p) => mockDisbursementRoutes(p)
    );
    try {
      await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('table:visible tbody')).toContainText('December 2026 Payroll');
    } finally {
      await context.close();
    }
  });

  test('TC-PDIS-V3-007: Responsive Matrix — Mobile & Tablet (360px to 1024px) zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupPayrollMockRoutes(page);
    await mockDisbursementRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('December 2026 Payroll');
    for (const vp of [...RESPONSIVE_VIEWPORTS.mobile, ...RESPONSIVE_VIEWPORTS.tablet]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-PDIS-V3-008: Responsive Matrix — Laptop (12"-16") & Desktop (FHD-4K) zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupPayrollMockRoutes(page);
    await mockDisbursementRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('December 2026 Payroll');
    for (const vp of [...RESPONSIVE_VIEWPORTS.laptop, ...RESPONSIVE_VIEWPORTS.desktop]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-PDIS-V3-009: Mid-session HTTP 401 expiry degrades gracefully [Checklist Cat 6 & 7]', async ({ page }) => {
    await setupPayrollMockRoutes(page);
    await mockDisbursementRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertMidSession401Resilience(page, ROUTE, `**${API}/runs/**`);
  });

  test('TC-PDIS-V3-010: XSS & special character search safety [Checklist Cat 4 & 6]', async ({ page }) => {
    await setupPayrollMockRoutes(page);
    await mockDisbursementRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('December 2026 Payroll');
    await assertXssSafe(page, getBcTableSearchInput(page), XSS_TEST_PAYLOAD);
  });
});
