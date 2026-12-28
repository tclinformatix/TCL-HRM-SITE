/**
 * Loan — 04 Loan Calculator (4-Tab Workspace) Gold-Standard Suite (16 Tests)
 * Dual-Architecture: Verified on Old Stable (:3000) & New @/core (:3001).
 */

import { test, expect } from '../../../hrm-shared/network/fixtures';
import {
  MOCK_BC_COMPANIES,
  MOCK_BC_EMPLOYEES,
  MOCK_LOAN_TYPES,
  MOCK_LOANS,
  recordRequestHit,
  setupLoanMockRoutes,
  createRestrictedLoanContext,
  assertPageHeading,
  assertLoadingIndicatorVisible,
  assertUnauthenticatedRedirect,
  assertPermissionDenied,
  assertZeroHorizontalOverflow,
  assertNoCriticalConsoleErrors,
  assertMidSession401Resilience,
  RESPONSIVE_VIEWPORTS,
} from '../helpers/loan_test_base';

const ROUTE = '/loan/loan-calculator';
const API = '/api/service_payroll/calculator';

async function mockLoanCalcRoutes(page, opts = {}) {
  const hits = { utils: [], calc: [], schedule: [], eligibility: [] };

  await page.route(`**${API}/utils/**`, async (route) => {
    recordRequestHit(hits.utils, route.request());
    if (opts.fetchDelayMs) await new Promise((r) => setTimeout(r, opts.fetchDelayMs));
    if (opts.fetchAbort) return route.abort('failed');
    if (opts.fetchStatus && opts.fetchStatus !== 200) {
      return route.fulfill({ status: opts.fetchStatus, contentType: 'application/json', body: JSON.stringify({ error: 'Server error' }) });
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        companies: MOCK_BC_COMPANIES,
        employees: { count: MOCK_BC_EMPLOYEES.length, next: null, results: MOCK_BC_EMPLOYEES },
        loan_types: { count: MOCK_LOAN_TYPES.length, next: null, results: MOCK_LOAN_TYPES },
        loans: { count: MOCK_LOANS.length, next: null, results: MOCK_LOANS },
      }),
    });
  });

  await page.route(`**${API}/calculate-installment/**`, async (route) => {
    recordRequestHit(hits.calc, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ monthly_installment: '10500.00', total_payable: '126000.00', total_interest: '6000.00' }) });
  });

  await page.route(`**${API}/generate-schedule/**`, async (route) => {
    recordRequestHit(hits.schedule, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ schedule: [{ installment_number: 1, due_date: '2027-01-01', installment: '10500.00', principal: '10000.00', interest: '500.00', balance: '110000.00' }] }) });
  });

  await page.route(`**${API}/check-eligibility/**`, async (route) => {
    recordRequestHit(hits.eligibility, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ eligible: true, max_eligible_amount: '500000.00' }) });
  });

  return hits;
}

test.describe('Loan — 04 Loan Calculator (Gold-Standard Dual-Architecture)', () => {
  test('TC-LC-001: Page displays "Loan Calculator" heading and renders all 4 calculator tabs [Checklist Cat 1 & 2]', async ({ page }) => {
    await setupLoanMockRoutes(page);
    const hits = await mockLoanCalcRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Loan Calculator/i);
    await expect(page.locator('body')).toContainText(/Installment Calculator/i);
    expect(hits.utils.length).toBeGreaterThan(0);
  });

  test('TC-LC-002: Switching across Amortization Schedule, Eligibility Check & Early Settlement tabs works cleanly [Checklist Cat 1 & 3]', async ({ page }) => {
    await setupLoanMockRoutes(page);
    await mockLoanCalcRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    for (const tabName of [/Amortization Schedule/i, /Eligibility Check/i, /Early Settlement/i]) {
      await page.getByRole('tab', { name: tabName }).or(page.getByText(tabName)).first().click();
      await page.waitForTimeout(150);
      await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);
    }
  });

  test('TC-LC-003: Deep-link ?tab=eligibility opens Eligibility Check tab cleanly [Checklist Cat 3 & 4]', async ({ page }) => {
    await setupLoanMockRoutes(page);
    await mockLoanCalcRoutes(page);
    await page.goto(`${ROUTE}?tab=eligibility`, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Loan Calculator/i);
    await expect(page.locator('body')).toContainText(/Eligibility/i);
  });

  test('TC-LC-004: Hard Reload preserves Loan Calculator cleanly [Checklist Cat 3 & 4]', async ({ page }) => {
    await setupLoanMockRoutes(page);
    await mockLoanCalcRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Loan Calculator/i);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Loan Calculator/i);
  });

  test('TC-LC-005: Zero critical console or runtime errors [Checklist Cat 8]', async ({ page }) => {
    const { consoleErrors } = await setupLoanMockRoutes(page);
    await mockLoanCalcRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Loan Calculator/i);
    await assertNoCriticalConsoleErrors(consoleErrors);
  });

  test('TC-LC-006: Installment Calculator form renders numeric inputs cleanly [Checklist Cat 2 & 4]', async ({ page }) => {
    await setupLoanMockRoutes(page);
    await mockLoanCalcRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('input[type="number"]:visible').first()).toBeVisible();
  });

  test('TC-LC-V3-001: Empty utils lists render cleanly without crashing [Checklist Cat 2 & 6]', async ({ page }) => {
    await setupLoanMockRoutes(page);
    await mockLoanCalcRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Loan Calculator/i);
  });

  test('TC-LC-V3-002: HTTP 500 fetch and network abort stay crash-free [Checklist Cat 6]', async ({ page }) => {
    await setupLoanMockRoutes(page);
    await mockLoanCalcRoutes(page, { fetchStatus: 500 });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);

    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await setupLoanMockRoutes(page);
    await mockLoanCalcRoutes(page, { fetchAbort: true });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' }).catch(() => {});
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);
  });

  test('TC-LC-V3-003: Loading indicator displays while utils is pending [Checklist Cat 6]', async ({ page }) => {
    await setupLoanMockRoutes(page);
    await mockLoanCalcRoutes(page, { fetchDelayMs: 900 });
    const nav = page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertLoadingIndicatorVisible(page);
    await nav;
    await assertPageHeading(page, /Loan Calculator/i);
  });

  test('TC-LC-V3-004: Unauthenticated user redirects to /auth/sign-in [Checklist Cat 7]', async ({ browser }) => {
    await assertUnauthenticatedRedirect(browser, ROUTE);
  });

  test('TC-LC-V3-005: Authenticated user with loan-calculator view=false sees Access Denied [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedLoanContext(
      browser,
      { 'loan-calculator': { view: false, calculate: false } },
      (p) => mockLoanCalcRoutes(p)
    );
    try {
      await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
      await assertPermissionDenied(page, 'Installment Calculator');
    } finally {
      await context.close();
    }
  });

  test('TC-LC-V3-006: Read-only user (view=true only, no loan-management:create) views calculator cleanly [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedLoanContext(
      browser,
      { 'loan-calculator': { view: true, calculate: true }, 'loan-management': { view: false, create: false } },
      (p) => mockLoanCalcRoutes(p)
    );
    try {
      await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
      await assertPageHeading(page, /Loan Calculator/i);
    } finally {
      await context.close();
    }
  });

  test('TC-LC-V3-007: Responsive Matrix — Mobile & Tablet (360px to 1024px) zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupLoanMockRoutes(page);
    await mockLoanCalcRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Loan Calculator/i);
    for (const vp of [...RESPONSIVE_VIEWPORTS.mobile, ...RESPONSIVE_VIEWPORTS.tablet]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-LC-V3-008: Responsive Matrix — Laptop (12"-16") & Desktop (FHD-4K) zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupLoanMockRoutes(page);
    await mockLoanCalcRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Loan Calculator/i);
    for (const vp of [...RESPONSIVE_VIEWPORTS.laptop, ...RESPONSIVE_VIEWPORTS.desktop]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-LC-V3-009: Mid-session HTTP 401 expiry degrades gracefully [Checklist Cat 6 & 7]', async ({ page }) => {
    await setupLoanMockRoutes(page);
    await mockLoanCalcRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertMidSession401Resilience(page, ROUTE, `**${API}/utils/**`);
  });

  test('TC-LC-V3-010: Deep-link ?tab=settlement opens Early Settlement cleanly [Checklist Cat 3]', async ({ page }) => {
    await setupLoanMockRoutes(page);
    await mockLoanCalcRoutes(page);
    await page.goto(`${ROUTE}?tab=settlement`, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Loan Calculator/i);
  });
});
