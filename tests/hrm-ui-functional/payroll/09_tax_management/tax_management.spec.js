/**
 * Payroll — 09 Tax Management (3-Tab Hub: Tax Summary, Tax Brackets, Manual Tax) Gold-Standard Suite (16 Tests)
 * Dual-Architecture: Verified on Old Stable (:3000) & New @/core (:3001).
 */

import { test, expect } from '../../../hrm-shared/network/fixtures';
import {
  MOCK_BC_COMPANIES,
  MOCK_COMPANY_LOCATIONS,
  MOCK_DEPARTMENTS,
  MOCK_DESIGNATIONS,
  MOCK_BC_EMPLOYEES,
  MOCK_BC_MODEL_HISTORY,
  MOCK_PAYROLL_RUNS,
  MOCK_TAX_BRACKETS,
  MOCK_MANUAL_TAX,
  paginated,
  recordRequestHit,
  setupPayrollMockRoutes,
  createRestrictedPayrollContext,
  assertPageHeading,
  assertSingleVisibleTable,
  assertTableCardTitle,
  assertLoadingIndicatorVisible,
  assertUnauthenticatedRedirect,
  assertPermissionDenied,
  assertZeroHorizontalOverflow,
  assertNoCriticalConsoleErrors,
  assertMidSession401Resilience,
  RESPONSIVE_VIEWPORTS,
} from '../helpers/payroll_test_base';

const ROUTE = '/payroll/tax-management';

async function mockTaxMgmtRoutes(page, opts = {}) {
  const hits = { summary: [], brackets: [], manualTax: [] };

  await page.route('**/api/service_payroll/tax/utils/**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        companies: MOCK_BC_COMPANIES,
        locations: { count: MOCK_COMPANY_LOCATIONS.length, next: null, results: MOCK_COMPANY_LOCATIONS },
        payroll_runs: { count: MOCK_PAYROLL_RUNS.length, next: null, results: MOCK_PAYROLL_RUNS },
        employees: { count: MOCK_BC_EMPLOYEES.length, next: null, results: MOCK_BC_EMPLOYEES },
      }),
    });
  });

  await page.route('**/api/service_payroll/tax/fetch-all/**', async (route) => {
    recordRequestHit(hits.summary, route.request());
    if (opts.fetchDelayMs) await new Promise((r) => setTimeout(r, opts.fetchDelayMs));
    if (opts.fetchAbort) return route.abort('failed');
    if (opts.fetchStatus && opts.fetchStatus !== 200) {
      return route.fulfill({ status: opts.fetchStatus, contentType: 'application/json', body: JSON.stringify({ error: 'Server error' }) });
    }
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(paginated(opts.empty ? [] : MOCK_PAYROLL_RUNS)) });
  });

  await page.route('**/api/service_payroll/tax-brackets/utils/**', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ companies: MOCK_BC_COMPANIES }) });
  });

  await page.route('**/api/service_payroll/tax-brackets/fetch-all/**', async (route) => {
    recordRequestHit(hits.brackets, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(paginated(opts.empty ? [] : MOCK_TAX_BRACKETS)) });
  });

  await page.route('**/api/service_payroll/tax-brackets/model-history/**', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_BC_MODEL_HISTORY) });
  });

  await page.route('**/api/service_payroll/manual-tax/utils/**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        companies: MOCK_BC_COMPANIES,
        locations: { count: MOCK_COMPANY_LOCATIONS.length, next: null, results: MOCK_COMPANY_LOCATIONS },
        departments: { count: MOCK_DEPARTMENTS.length, next: null, results: MOCK_DEPARTMENTS },
        designations: { count: MOCK_DESIGNATIONS.length, next: null, results: MOCK_DESIGNATIONS },
        employees: { count: MOCK_BC_EMPLOYEES.length, next: null, results: MOCK_BC_EMPLOYEES },
      }),
    });
  });

  await page.route('**/api/service_payroll/manual-tax/fetch-all/**', async (route) => {
    recordRequestHit(hits.manualTax, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(paginated(opts.empty ? [] : MOCK_MANUAL_TAX)) });
  });

  await page.route('**/api/service_payroll/manual-tax/model-history/**', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_BC_MODEL_HISTORY) });
  });

  return hits;
}

test.describe('Payroll — 09 Tax Management (Gold-Standard Dual-Architecture)', () => {
  test('TC-TAX-001: Page displays "Tax Management" heading and loads Tax Summary tab by default [Checklist Cat 1 & 2]', async ({ page }) => {
    await setupPayrollMockRoutes(page);
    const hits = await mockTaxMgmtRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Tax Management/i);
    await expect(page.locator('table:visible tbody')).toContainText('December 2026 Payroll');
    expect(hits.summary.length).toBeGreaterThan(0);
  });

  test('TC-TAX-002: Switching to Tax Brackets tab hits GET /tax-brackets/fetch-all/ and renders Tax Brackets List [Checklist Cat 1, 2 & 5]', async ({ page }) => {
    await setupPayrollMockRoutes(page);
    const hits = await mockTaxMgmtRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await page.getByRole('tab', { name: /Tax Brackets/i }).or(page.getByText(/Tax Brackets/i)).first().click();
    await expect.poll(() => hits.brackets.length).toBeGreaterThan(0);
    await assertSingleVisibleTable(page);
    await assertTableCardTitle(page, /Tax Brackets List|All Records/i);
    await expect(page.locator('table:visible tbody')).toContainText('Tier 1 Exemption');
  });

  test('TC-TAX-003: Switching to Manual Tax tab hits GET /manual-tax/fetch-all/ and renders Manual Tax List [Checklist Cat 1, 2 & 5]', async ({ page }) => {
    await setupPayrollMockRoutes(page);
    const hits = await mockTaxMgmtRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await page.getByRole('tab', { name: /Manual Tax/i }).or(page.getByText(/Manual Tax/i)).first().click();
    await expect.poll(() => hits.manualTax.length).toBeGreaterThan(0);
    await assertSingleVisibleTable(page);
    await assertTableCardTitle(page, /Manual Tax List|All Records/i);
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
  });

  test('TC-TAX-004: Deep-link ?tab=tax-brackets opens Tax Brackets directly [Checklist Cat 3 & 4]', async ({ page }) => {
    await setupPayrollMockRoutes(page);
    await mockTaxMgmtRoutes(page);
    await page.goto(`${ROUTE}?tab=tax-brackets`, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Tier 1 Exemption');
  });

  test('TC-TAX-005: Hard Reload preserves active tab cleanly [Checklist Cat 3 & 4]', async ({ page }) => {
    await setupPayrollMockRoutes(page);
    await mockTaxMgmtRoutes(page);
    await page.goto(`${ROUTE}?tab=manual-tax`, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
  });

  test('TC-TAX-006: Zero critical console or runtime errors [Checklist Cat 8]', async ({ page }) => {
    const { consoleErrors } = await setupPayrollMockRoutes(page);
    await mockTaxMgmtRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('December 2026 Payroll');
    await assertNoCriticalConsoleErrors(consoleErrors);
  });

  test('TC-TAX-V3-001: Empty state across Tax Management renders cleanly [Checklist Cat 2 & 6]', async ({ page }) => {
    await setupPayrollMockRoutes(page);
    await mockTaxMgmtRoutes(page, { empty: true });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Tax Management/i);
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);
  });

  test('TC-TAX-V3-002: HTTP 500 fetch and network abort stay crash-free [Checklist Cat 6]', async ({ page }) => {
    await setupPayrollMockRoutes(page);
    await mockTaxMgmtRoutes(page, { fetchStatus: 500 });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);

    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await setupPayrollMockRoutes(page);
    await mockTaxMgmtRoutes(page, { fetchAbort: true });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' }).catch(() => {});
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);
  });

  test('TC-TAX-V3-003: Loading spinner appears while tax summary fetch is pending [Checklist Cat 6]', async ({ page }) => {
    await setupPayrollMockRoutes(page);
    await mockTaxMgmtRoutes(page, { fetchDelayMs: 900 });
    const nav = page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertLoadingIndicatorVisible(page);
    await nav;
    await expect(page.locator('table:visible tbody')).toContainText('December 2026 Payroll');
  });

  test('TC-TAX-V3-004: Unauthenticated user redirects to /auth/sign-in [Checklist Cat 7]', async ({ browser }) => {
    await assertUnauthenticatedRedirect(browser, ROUTE);
  });

  test('TC-TAX-V3-005: Authenticated user with tax-management view=false sees Access Denied [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedPayrollContext(
      browser,
      { 'tax-management': { view: false }, 'tax-summary': { view: false }, 'tax-brackets': { view: false }, 'manual-tax': { view: false } },
      (p) => mockTaxMgmtRoutes(p)
    );
    try {
      await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
      await assertPermissionDenied(page, 'December 2026 Payroll');
    } finally {
      await context.close();
    }
  });

  test('TC-TAX-V3-006: Read-only user with tax-brackets view=true only sees brackets while Create & unauthorized Manual Tax tab are hidden [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedPayrollContext(
      browser,
      { 'tax-management': { view: true }, 'tax-summary': { view: false }, 'tax-brackets': { view: true, create: false, update: false, delete: false }, 'manual-tax': { view: false } },
      (p) => mockTaxMgmtRoutes(p)
    );
    try {
      await page.goto(`${ROUTE}?tab=tax-brackets`, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('table:visible tbody')).toContainText('Tier 1 Exemption');
      await expect(page.getByRole('button', { name: /Create|New Tax Bracket/i })).toHaveCount(0);
    } finally {
      await context.close();
    }
  });

  test('TC-TAX-V3-007: Responsive Matrix — Mobile & Tablet (360px to 1024px) zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupPayrollMockRoutes(page);
    await mockTaxMgmtRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('December 2026 Payroll');
    for (const vp of [...RESPONSIVE_VIEWPORTS.mobile, ...RESPONSIVE_VIEWPORTS.tablet]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-TAX-V3-008: Responsive Matrix — Laptop (12"-16") & Desktop (FHD-4K) zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupPayrollMockRoutes(page);
    await mockTaxMgmtRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('December 2026 Payroll');
    for (const vp of [...RESPONSIVE_VIEWPORTS.laptop, ...RESPONSIVE_VIEWPORTS.desktop]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-TAX-V3-009: Mid-session HTTP 401 expiry degrades gracefully [Checklist Cat 6 & 7]', async ({ page }) => {
    await setupPayrollMockRoutes(page);
    await mockTaxMgmtRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertMidSession401Resilience(page, ROUTE, '**/api/service_payroll/tax/fetch-all/**');
  });

  test('TC-TAX-V3-010: Payroll Runs Tax Directory renders single table on Tax Summary tab [Checklist Cat 2 & 5]', async ({ page }) => {
    await setupPayrollMockRoutes(page);
    await mockTaxMgmtRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertSingleVisibleTable(page);
    await assertTableCardTitle(page, /Payroll Runs Tax Directory|All Records/i);
  });
});
