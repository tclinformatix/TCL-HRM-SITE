/**
 * Loan — 05 My Loans (Self-Service) Gold-Standard Suite (16 Tests)
 * Dual-Architecture: Verified on Old Stable (:3000) & New @/core (:3001).
 */

import { test, expect } from '../../../hrm-shared/network/fixtures';
import {
  MOCK_BC_COMPANIES,
  MOCK_LOAN_TYPES,
  MOCK_LOANS,
  paginated,
  recordRequestHit,
  setupLoanMockRoutes,
  createRestrictedLoanContext,
  assertPageHeading,
  clickBcToolbarButton,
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
} from '../helpers/loan_test_base';

const ROUTE = '/loan/my-loans';
const API = '/api/service_payroll/loan/employee';

async function mockMyLoansRoutes(page, opts = {}) {
  const hits = { portfolio: [], list: [], detail: [], create: [] };
  const rows = opts.rows ?? MOCK_LOANS;

  await page.route(`**${API}/utils/**`, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ companies: MOCK_BC_COMPANIES, loan_types: { count: MOCK_LOAN_TYPES.length, next: null, results: MOCK_LOAN_TYPES } }),
    });
  });

  await page.route(`**${API}/my-portfolio/**`, async (route) => {
    recordRequestHit(hits.portfolio, route.request());
    if (opts.fetchDelayMs) await new Promise((r) => setTimeout(r, opts.fetchDelayMs));
    if (opts.fetchAbort) return route.abort('failed');
    if (opts.fetchStatus && opts.fetchStatus !== 200) {
      return route.fulfill({ status: opts.fetchStatus, contentType: 'application/json', body: JSON.stringify({ error: 'Server error' }) });
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        employee: { id: 'TCL1001', company_id: 1, full_name: 'Arif Rahman' },
        summary: { total_outstanding: '100000.00', next_deduction: '10000.00', total_borrowed: '120000.00', total_repaid: '20000.00' },
        active_loans: rows,
        pending_requests: rows,
        history: rows,
      }),
    });
  });

  await page.route(`**${API}/fetch-employee-loan/**`, async (route) => {
    recordRequestHit(hits.list, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(paginated(rows)) });
  });

  await page.route(new RegExp(`${API}/(\\d+)/details/`), async (route) => {
    recordRequestHit(hits.detail, route.request());
    if (route.request().url().includes('/999999/')) {
      return route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ error: 'Not found' }) });
    }
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_LOANS[0]) });
  });

  await page.route(new RegExp(`${API}/(\\d+)/installment-schedule/`), async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ results: [] }) });
  });

  await page.route(`**${API}/create/**`, async (route) => {
    hits.create.push({ url: route.request().url() });
    await route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify(MOCK_LOANS[0]) });
  });

  return hits;
}

test.describe('Loan — 05 My Loans (Gold-Standard Dual-Architecture)', () => {
  test('TC-MLN-001: Page displays "My Loans" heading and loads portfolio KPIs cleanly [Checklist Cat 1 & 2]', async ({ page }) => {
    await setupLoanMockRoutes(page);
    const hits = await mockMyLoansRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /My Loans/i);
    await expect(page.locator('body')).toContainText(/Total Outstanding|Personal Employee Loan/i);
    expect(hits.portfolio.length + hits.list.length).toBeGreaterThan(0);
  });

  test('TC-MLN-002: Apply / Create Loan modal opens cleanly, supports keyboard focus, and dismisses without POST [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupLoanMockRoutes(page);
    const hits = await mockMyLoansRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /My Loans/i);
    await clickBcToolbarButton(page, /Apply|Request Loan|Create|New Loan/i);
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible();
    await assertModalKeyboardAccessibility(page, modal);
    await assertModalDismissesCleanly(page, () => clickBcToolbarButton(page, /Apply|Request Loan|Create|New Loan/i));
    expect(hits.create.length).toBe(0);
  });

  test('TC-MLN-003: Switching across Active Loans, Awaiting Approval, and History tabs works cleanly [Checklist Cat 1 & 3]', async ({ page }) => {
    await setupLoanMockRoutes(page);
    await mockMyLoansRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    for (const tabName of [/Awaiting Approval/i, /History/i, /My Active Loans/i]) {
      const tab = page.getByRole('tab', { name: tabName }).or(page.getByText(tabName)).first();
      if ((await tab.count()) > 0) {
        await tab.click();
        await page.waitForTimeout(150);
      }
    }
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);
  });

  test('TC-MLN-004: Direct navigation to My Loan Details (/201) loads cleanly [Checklist Cat 1 & 5]', async ({ page }) => {
    await setupLoanMockRoutes(page);
    const hits = await mockMyLoansRoutes(page);
    await page.goto(`${ROUTE}/201`, { waitUntil: 'domcontentloaded' });
    await expect.poll(() => hits.detail.length).toBeGreaterThan(0);
    await expect(page.locator('body')).toContainText(/Personal Employee Loan|120,000/i);
  });

  test('TC-MLN-005: Hard Reload preserves My Loans cleanly [Checklist Cat 3 & 4]', async ({ page }) => {
    await setupLoanMockRoutes(page);
    await mockMyLoansRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /My Loans/i);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /My Loans/i);
  });

  test('TC-MLN-006: Zero critical console or runtime errors [Checklist Cat 8]', async ({ page }) => {
    const { consoleErrors } = await setupLoanMockRoutes(page);
    await mockMyLoansRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /My Loans/i);
    await assertNoCriticalConsoleErrors(consoleErrors);
  });

  test('TC-MLN-V3-001: Empty portfolio renders clean empty state [Checklist Cat 2 & 6]', async ({ page }) => {
    await setupLoanMockRoutes(page);
    await mockMyLoansRoutes(page, { rows: [] });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /My Loans/i);
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);
  });

  test('TC-MLN-V3-002: HTTP 500 fetch and network abort stay crash-free [Checklist Cat 6]', async ({ page }) => {
    await setupLoanMockRoutes(page);
    await mockMyLoansRoutes(page, { fetchStatus: 500 });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);

    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await setupLoanMockRoutes(page);
    await mockMyLoansRoutes(page, { fetchAbort: true });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' }).catch(() => {});
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);
  });

  test('TC-MLN-V3-003: Loading spinner appears while portfolio fetch is pending [Checklist Cat 6]', async ({ page }) => {
    await setupLoanMockRoutes(page);
    await mockMyLoansRoutes(page, { fetchDelayMs: 900 });
    const nav = page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertLoadingIndicatorVisible(page);
    await nav;
    await assertPageHeading(page, /My Loans/i);
  });

  test('TC-MLN-V3-004: Unauthenticated user redirects to /auth/sign-in [Checklist Cat 7]', async ({ browser }) => {
    await assertUnauthenticatedRedirect(browser, ROUTE);
  });

  test('TC-MLN-V3-005: Authenticated user with my-loans view=false sees Access Denied [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedLoanContext(
      browser,
      { 'my-loans': { view: false, create: false } },
      (p) => mockMyLoansRoutes(p)
    );
    try {
      await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
      await assertPermissionDenied(page, 'Personal Employee Loan');
    } finally {
      await context.close();
    }
  });

  test('TC-MLN-V3-006: Read-only user (view=true only) sees portfolio while Apply button is hidden [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedLoanContext(
      browser,
      { 'my-loans': { view: true, create: false, update: false, delete: false, submit: false } },
      (p) => mockMyLoansRoutes(p)
    );
    try {
      await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
      await assertPageHeading(page, /My Loans/i);
      await expect(page.getByRole('button', { name: /Apply for Loan|Request Loan/i })).toHaveCount(0);
    } finally {
      await context.close();
    }
  });

  test('TC-MLN-V3-007: Responsive Matrix — Mobile & Tablet (360px to 1024px) zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupLoanMockRoutes(page);
    await mockMyLoansRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /My Loans/i);
    for (const vp of [...RESPONSIVE_VIEWPORTS.mobile, ...RESPONSIVE_VIEWPORTS.tablet]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-MLN-V3-008: Responsive Matrix — Laptop (12"-16") & Desktop (FHD-4K) zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupLoanMockRoutes(page);
    await mockMyLoansRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /My Loans/i);
    for (const vp of [...RESPONSIVE_VIEWPORTS.laptop, ...RESPONSIVE_VIEWPORTS.desktop]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-MLN-V3-009: Invalid ID (/999999 -> 404) degrades gracefully [Checklist Cat 6]', async ({ page }) => {
    await setupLoanMockRoutes(page);
    await mockMyLoansRoutes(page);
    await assertInvalidDetailIdResilience(page, `${ROUTE}/999999`);
  });

  test('TC-MLN-V3-010: Mid-session HTTP 401 expiry degrades gracefully [Checklist Cat 6 & 7]', async ({ page }) => {
    await setupLoanMockRoutes(page);
    await mockMyLoansRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertMidSession401Resilience(page, ROUTE, `**${API}/my-portfolio/**`);
  });
});
