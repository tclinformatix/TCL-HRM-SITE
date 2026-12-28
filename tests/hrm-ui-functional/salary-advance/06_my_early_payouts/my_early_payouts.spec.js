/**
 * Salary Advance — 06 My Early Payouts (Self-Service) Gold-Standard Suite (16 Tests)
 * Dual-Architecture: Verified on Old Stable (:3000) & New @/core (:3001).
 * RBAC Feature Key: `my-payroll-payment-collection`.
 */

import { test, expect } from '../../../hrm-shared/network/fixtures';
import {
  XSS_TEST_PAYLOAD,
  MOCK_BC_COMPANIES,
  MOCK_ADVANCE_PAYROLL_RUNS,
  MOCK_EARLY_PAYOUTS,
  paginated,
  recordRequestHit,
  setupSalaryAdvanceMockRoutes,
  createRestrictedSalaryAdvanceContext,
  assertPageHeading,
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

const ROUTE = '/salary/my-early-payouts';
const API = '/api/service_payroll/my-payroll-payment-collection';

async function mockMyEarlyPayoutsRoutes(page, opts = {}) {
  const hits = { utils: [], fetch: [], detail: [], create: [], submit: [], del: [] };
  const rows = opts.rows ?? MOCK_EARLY_PAYOUTS;

  await page.route(`**${API}/utils/**`, async (route) => {
    recordRequestHit(hits.utils, route.request());
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        companies: MOCK_BC_COMPANIES,
        payroll_runs: { count: MOCK_ADVANCE_PAYROLL_RUNS.length, next: null, results: MOCK_ADVANCE_PAYROLL_RUNS },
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

  await page.route(new RegExp(`${API}/\\d+/submit/`), async (route) => {
    recordRequestHit(hits.submit, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ...MOCK_EARLY_PAYOUTS[0], status: 'PENDING' }) });
  });

  await page.route(new RegExp(`${API}/\\d+/delete/`), async (route) => {
    recordRequestHit(hits.del, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ detail: 'Deleted' }) });
  });

  return hits;
}

test.describe('Salary Advance — 06 My Early Payouts (Gold-Standard Dual-Architecture)', () => {
  test('TC-MEP-001: Page displays "My Early Payouts" heading and hits utils & fetch-all APIs [Checklist Cat 1 & 2]', async ({ page }) => {
    await setupSalaryAdvanceMockRoutes(page);
    const hits = await mockMyEarlyPayoutsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /My Early Payouts/i);
    await expect(page.locator('table:visible tbody')).toContainText('December 2026 Payroll');
    expect(hits.fetch.length).toBeGreaterThan(0);
  });

  test('TC-MEP-002: Create Early Payout modal opens cleanly, supports keyboard focus, and dismisses without POST [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupSalaryAdvanceMockRoutes(page);
    const hits = await mockMyEarlyPayoutsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('December 2026 Payroll');
    await clickBcToolbarButton(page, /Request|Create|New.*Early Payout/i);
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible();
    await assertModalKeyboardAccessibility(page, modal);
    await assertModalDismissesCleanly(page, () => clickBcToolbarButton(page, /Request|Create|New.*Early Payout/i));
    expect(hits.create.length).toBe(0);
  });

  test('TC-MEP-003: Table renders single visible table, 6 ordered columns, search API, and rows-per-page [Checklist Cat 2 & 5]', async ({ page }) => {
    await setupSalaryAdvanceMockRoutes(page);
    const hits = await mockMyEarlyPayoutsRoutes(page, { totalCount: 30 });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('December 2026 Payroll');
    await assertSingleVisibleTable(page);
    await assertTableCardTitle(page, /My Early Payout Requests|All Records/i);
    await assertBcTableHeaders(page, ['Pay Period', 'Payroll Run', 'Payout Amount', 'Reason', 'Requested Date', 'Status']);
    const search = getBcTableSearchInput(page);
    await search.fill('December');
    await expect.poll(() => hits.fetch.some((h) => h.searchParams.get('search') === 'December')).toBe(true);
    await selectRowsPerPage(page, 50);
    await expect.poll(() => hits.fetch.some((h) => h.searchParams.get('page_size') === '50')).toBe(true);
  });

  test('TC-MEP-004: Clicking row opens Details (/201), Submit & Delete hit exact endpoints [Checklist Cat 1 & 5]', async ({ page }) => {
    await setupSalaryAdvanceMockRoutes(page);
    const hits = await mockMyEarlyPayoutsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await page.locator('table:visible tbody tr').first().locator('td').first().click();
    await expect(page).toHaveURL(/\/my-early-payouts\/201/, { timeout: 10000 });
    await expect.poll(() => hits.detail.length).toBeGreaterThan(0);
    await clickDetailsAction(page, /^Submit$/i);
    await confirmActionModal(page, { confirm: true });
    await expect.poll(() => hits.submit.length).toBe(1);
    await clickDetailsAction(page, /Delete/i);
    await confirmActionModal(page, { confirm: true });
    await expect.poll(() => hits.del.length).toBe(1);
  });

  test('TC-MEP-005: Hard Reload preserves list cleanly [Checklist Cat 3 & 4]', async ({ page }) => {
    await setupSalaryAdvanceMockRoutes(page);
    await mockMyEarlyPayoutsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('December 2026 Payroll');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('December 2026 Payroll');
  });

  test('TC-MEP-006: Zero critical console or runtime errors [Checklist Cat 8]', async ({ page }) => {
    const { consoleErrors } = await setupSalaryAdvanceMockRoutes(page);
    await mockMyEarlyPayoutsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('December 2026 Payroll');
    await assertNoCriticalConsoleErrors(consoleErrors);
  });

  test('TC-MEP-V3-001: Empty list renders clean empty state [Checklist Cat 2 & 6]', async ({ page }) => {
    await setupSalaryAdvanceMockRoutes(page);
    await mockMyEarlyPayoutsRoutes(page, { rows: [] });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /My Early Payouts/i);
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);
  });

  test('TC-MEP-V3-002: HTTP 500 fetch and network abort stay crash-free [Checklist Cat 6]', async ({ page }) => {
    await setupSalaryAdvanceMockRoutes(page);
    await mockMyEarlyPayoutsRoutes(page, { fetchStatus: 500 });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);

    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await setupSalaryAdvanceMockRoutes(page);
    await mockMyEarlyPayoutsRoutes(page, { fetchAbort: true });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' }).catch(() => {});
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);
  });

  test('TC-MEP-V3-003: Loading spinner appears while fetch is pending [Checklist Cat 6]', async ({ page }) => {
    await setupSalaryAdvanceMockRoutes(page);
    await mockMyEarlyPayoutsRoutes(page, { fetchDelayMs: 900 });
    const nav = page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertLoadingIndicatorVisible(page);
    await nav;
    await expect(page.locator('table:visible tbody')).toContainText('December 2026 Payroll');
  });

  test('TC-MEP-V3-004: Unauthenticated user redirects to /auth/sign-in [Checklist Cat 7]', async ({ browser }) => {
    await assertUnauthenticatedRedirect(browser, ROUTE);
  });

  test('TC-MEP-V3-005: Authenticated user with my-payroll-payment-collection view=false sees Access Denied [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedSalaryAdvanceContext(
      browser,
      { 'my-payroll-payment-collection': { view: false, create: false } },
      (p) => mockMyEarlyPayoutsRoutes(p)
    );
    try {
      await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
      await assertPermissionDenied(page, 'December 2026 Payroll');
    } finally {
      await context.close();
    }
  });

  test('TC-MEP-V3-006: Read-only user (view=true only) sees list while Create is hidden [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedSalaryAdvanceContext(
      browser,
      { 'my-payroll-payment-collection': { view: true, create: false, update: false, delete: false, submit: false } },
      (p) => mockMyEarlyPayoutsRoutes(p)
    );
    try {
      await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('table:visible tbody')).toContainText('December 2026 Payroll');
      await expect(page.getByRole('button', { name: /Request|Create|New.*Early Payout/i })).toHaveCount(0);
    } finally {
      await context.close();
    }
  });

  test('TC-MEP-V3-007: Responsive Matrix — Mobile & Tablet (360px to 1024px) zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupSalaryAdvanceMockRoutes(page);
    await mockMyEarlyPayoutsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('December 2026 Payroll');
    for (const vp of [...RESPONSIVE_VIEWPORTS.mobile, ...RESPONSIVE_VIEWPORTS.tablet]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-MEP-V3-008: Responsive Matrix — Laptop (12"-16") & Desktop (FHD-4K) zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupSalaryAdvanceMockRoutes(page);
    await mockMyEarlyPayoutsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('December 2026 Payroll');
    for (const vp of [...RESPONSIVE_VIEWPORTS.laptop, ...RESPONSIVE_VIEWPORTS.desktop]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-MEP-V3-009: Invalid ID (/999999 -> 404) & Mid-session HTTP 401 expiry degrade gracefully [Checklist Cat 6 & 7]', async ({ page }) => {
    await setupSalaryAdvanceMockRoutes(page);
    await mockMyEarlyPayoutsRoutes(page);
    await assertInvalidDetailIdResilience(page, `${ROUTE}/999999`);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertMidSession401Resilience(page, ROUTE, `**${API}/fetch-all/**`);
  });

  test('TC-MEP-V3-010: XSS & special character search safety [Checklist Cat 4 & 6]', async ({ page }) => {
    await setupSalaryAdvanceMockRoutes(page);
    await mockMyEarlyPayoutsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('December 2026 Payroll');
    await assertXssSafe(page, getBcTableSearchInput(page), XSS_TEST_PAYLOAD);
  });
});
