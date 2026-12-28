/**
 * Loan — 02 Loan Repayments Gold-Standard Suite (16 Tests)
 * Dual-Architecture: Old (`Loan Repayment Management`, `/employee-loans/fetch-all/?status=APPROVED`)
 * vs New (`Loan Repayments`, `/loan/fetch/?status=DISBURSED|ACTIVE`).
 */

import { test, expect } from '../../../hrm-shared/network/fixtures';
import {
  MOCK_BC_COMPANIES,
  MOCK_LOANS,
  MOCK_LOAN_REPAYMENTS,
  MOCK_LOAN_PAY_PERIODS,
  paginated,
  recordRequestHit,
  setupLoanMockRoutes,
  createRestrictedLoanContext,
  assertPageHeading,
  clickBcToolbarButton,
  assertTableCardTitle,
  assertSingleVisibleTable,
  assertBcTableHeaders,
  assertModalDismissesCleanly,
  assertModalKeyboardAccessibility,
  assertLoadingIndicatorVisible,
  assertUnauthenticatedRedirect,
  assertPermissionDenied,
  assertZeroHorizontalOverflow,
  assertNoCriticalConsoleErrors,
  assertMidSession401Resilience,
  RESPONSIVE_VIEWPORTS,
} from '../helpers/loan_test_base';

const ROUTE = '/loan/loan-repayments';
const API = '/api/service_payroll/loan-repayments';

async function mockLoanRepaymentsRoutes(page, opts = {}) {
  const hits = { fetch: [], create: [] };
  const rows = opts.rows ?? MOCK_LOAN_REPAYMENTS;

  await page.route(`**${API}/fetch-all/**`, async (route) => {
    recordRequestHit(hits.fetch, route.request());
    if (opts.fetchDelayMs) await new Promise((r) => setTimeout(r, opts.fetchDelayMs));
    if (opts.fetchAbort) return route.abort('failed');
    if (opts.fetchStatus && opts.fetchStatus !== 200) {
      return route.fulfill({ status: opts.fetchStatus, contentType: 'application/json', body: JSON.stringify({ error: 'Server error' }) });
    }
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(rows) });
  });

  await page.route('**/api/service_payroll/pay-periods/fetch-all/**', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_LOAN_PAY_PERIODS) });
  });

  await page.route('**/api/service_payroll/employee-loans/fetch-all/**', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_LOANS) });
  });

  await page.route('**/api/service_payroll/loan/utils/**', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ companies: MOCK_BC_COMPANIES }) });
  });

  await page.route('**/api/service_payroll/loan/fetch/**', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(paginated(MOCK_LOANS)) });
  });

  await page.route(`**${API}/create/**`, async (route) => {
    hits.create.push({ url: route.request().url() });
    await route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify(MOCK_LOAN_REPAYMENTS[0]) });
  });

  return hits;
}

test.describe('Loan — 02 Loan Repayments (Gold-Standard Dual-Architecture)', () => {
  test('TC-LREP-001: Page displays heading ("Loan Repayment Management" / "Loan Repayments") and hits fetch-all [Checklist Cat 1 & 2]', async ({ page }) => {
    await setupLoanMockRoutes(page);
    const hits = await mockLoanRepaymentsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Loan Repayment/i);
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
    expect(hits.fetch.length).toBeGreaterThan(0);
  });

  test('TC-LREP-002: Record Full Loan Repayment modal opens cleanly, supports keyboard focus, and dismisses without POST [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupLoanMockRoutes(page);
    const hits = await mockLoanRepaymentsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
    await clickBcToolbarButton(page, /Record.*Repayment|Create|New Repayment/i);
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible();
    await assertModalKeyboardAccessibility(page, modal);
    await assertModalDismissesCleanly(page, () => clickBcToolbarButton(page, /Record.*Repayment|Create|New Repayment/i));
    expect(hits.create.length).toBe(0);
  });

  test('TC-LREP-003: Table renders single visible table and ordered columns cleanly [Checklist Cat 2 & 5]', async ({ page }) => {
    await setupLoanMockRoutes(page);
    await mockLoanRepaymentsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
    await assertSingleVisibleTable(page);
    await assertTableCardTitle(page, /Loan Repayments|All Records/i);
    await assertBcTableHeaders(page, ['Employee & Loan', 'Pay Period', 'Repayment Date', 'Amount Paid', 'Total Loan', 'Status']);
  });

  test('TC-LREP-004: Clicking row opens Quick View details modal and closes cleanly [Checklist Cat 1 & 5]', async ({ page }) => {
    await setupLoanMockRoutes(page);
    await mockLoanRepaymentsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    const row = page.locator('table:visible tbody tr').first();
    await expect(row).toContainText('Arif Rahman');
    await row.locator('td').nth(1).click();
    const modal = page.locator('.modal.show').last();
    if (!(await modal.isVisible({ timeout: 2500 }).catch(() => false))) {
      // Old FE opens Quick View via row View button / action menu
      const viewBtn = row.locator('button[title*="View" i], button:has-text("View"), button').last();
      if (await viewBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
        await viewBtn.click();
      }
    }
    await expect(modal).toBeVisible({ timeout: 8000 });
    await page.keyboard.press('Escape');
  });

  test('TC-LREP-005: Hard Reload preserves list cleanly [Checklist Cat 3 & 4]', async ({ page }) => {
    await setupLoanMockRoutes(page);
    await mockLoanRepaymentsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
  });

  test('TC-LREP-006: Zero critical console or runtime errors [Checklist Cat 8]', async ({ page }) => {
    const { consoleErrors } = await setupLoanMockRoutes(page);
    await mockLoanRepaymentsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
    await assertNoCriticalConsoleErrors(consoleErrors);
  });

  test('TC-LREP-V3-001: Empty list renders clean empty state [Checklist Cat 2 & 6]', async ({ page }) => {
    await setupLoanMockRoutes(page);
    await mockLoanRepaymentsRoutes(page, { rows: [] });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Loan Repayment/i);
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);
  });

  test('TC-LREP-V3-002: HTTP 500 fetch and network abort stay crash-free [Checklist Cat 6]', async ({ page }) => {
    await setupLoanMockRoutes(page);
    await mockLoanRepaymentsRoutes(page, { fetchStatus: 500 });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);

    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await setupLoanMockRoutes(page);
    await mockLoanRepaymentsRoutes(page, { fetchAbort: true });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' }).catch(() => {});
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);
  });

  test('TC-LREP-V3-003: Loading spinner appears while fetch is pending [Checklist Cat 6]', async ({ page }) => {
    await setupLoanMockRoutes(page);
    await mockLoanRepaymentsRoutes(page, { fetchDelayMs: 900 });
    const nav = page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertLoadingIndicatorVisible(page);
    await nav;
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
  });

  test('TC-LREP-V3-004: Unauthenticated user redirects to /auth/sign-in [Checklist Cat 7]', async ({ browser }) => {
    await assertUnauthenticatedRedirect(browser, ROUTE);
  });

  test('TC-LREP-V3-005: Authenticated user with loan-repayments view=false sees Access Denied [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedLoanContext(
      browser,
      { 'loan-repayments': { view: false, create: false } },
      (p) => mockLoanRepaymentsRoutes(p)
    );
    try {
      await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
      await assertPermissionDenied(page, 'Arif Rahman');
    } finally {
      await context.close();
    }
  });

  test('TC-LREP-V3-006: Read-only user (view=true only) sees list while Record Repayment is hidden [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedLoanContext(
      browser,
      { 'loan-repayments': { view: true, create: false } },
      (p) => mockLoanRepaymentsRoutes(p)
    );
    try {
      await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
      await expect(page.getByRole('button', { name: /Record.*Repayment|Create/i })).toHaveCount(0);
    } finally {
      await context.close();
    }
  });

  test('TC-LREP-V3-007: Responsive Matrix — Mobile & Tablet (360px to 1024px) zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupLoanMockRoutes(page);
    await mockLoanRepaymentsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
    for (const vp of [...RESPONSIVE_VIEWPORTS.mobile, ...RESPONSIVE_VIEWPORTS.tablet]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-LREP-V3-008: Responsive Matrix — Laptop (12"-16") & Desktop (FHD-4K) zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupLoanMockRoutes(page);
    await mockLoanRepaymentsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
    for (const vp of [...RESPONSIVE_VIEWPORTS.laptop, ...RESPONSIVE_VIEWPORTS.desktop]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-LREP-V3-009: Mid-session HTTP 401 expiry degrades gracefully [Checklist Cat 6 & 7]', async ({ page }) => {
    await setupLoanMockRoutes(page);
    await mockLoanRepaymentsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertMidSession401Resilience(page, ROUTE, `**${API}/fetch-all/**`);
  });

  test('TC-LREP-V3-010: KPI summary tiles render cleanly [Checklist Cat 2]', async ({ page }) => {
    await setupLoanMockRoutes(page);
    await mockLoanRepaymentsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText(/Total Repayments|Amount Paid/i);
  });
});
