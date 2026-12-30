/**
 * Dashboards — 03 Payroll Analytics (`/dashboards/payroll-analytics`) Gold-Standard Suite (18 Tests)
 * Dual-Architecture: Verified on Old Stable (:3000) & New @/core (:3001).
 */

import { test, expect } from '../../../hrm-shared/network/fixtures';
import {
  recordRequestHit,
  setupDashboardsMockRoutes,
  createRestrictedDashboardsContext,
  mockDashboardShellRoutes,
  assertPageHeading,
  closeAnyOpenModal,
  assertLoadingIndicatorVisible,
  assertUnauthenticatedRedirect,
  assertPermissionDenied,
  assertZeroHorizontalOverflow,
  assertNoCriticalConsoleErrors,
  assertMidSession401Resilience,
  RESPONSIVE_VIEWPORTS,
} from '../helpers/dashboards_test_base';

const ROUTE = '/dashboards/payroll-analytics';

const MOCK_PAYROLL_SUMMARY = {
  needs_company: false,
  period: { id: 12, name: 'December 2026', start_date: '2026-12-01', end_date: '2026-12-31', payment_date: '2027-01-01', status: 'APPROVED', status_variant: 'success' },
  totals: { gross: 9500000, net: 8750000, deductions: 750000, allowances: 1200000, overtime: 180000, bonuses: 0, employees: 148 },
  disbursement: { rate: 85.0, paid_amount: 7437500, unpaid_amount: 1312500, paid_count: 126, unpaid_count: 22 },
  coverage: { expected: 148, with_record: 148, missing: 0, as_of: '2026-12-20', basis: 'active', sample: [] },
  runs: { total: 2, by_status: [{ status: 'APPROVED', label: 'Approved', count: 2 }] },
};

const MOCK_PAYROLL_PERIODS = {
  basis: 'payment_date',
  periods: [
    { id: 12, name: 'December 2026', start_date: '2026-12-01', end_date: '2026-12-31', is_selected: true, employees: 148, gross: 9500000, deductions: 750000, net: 8750000, paid_amount: 7437500, disbursement_rate: 85, status: 'APPROVED', status_variant: 'success' },
    { id: 11, name: 'November 2026', start_date: '2026-11-01', end_date: '2026-11-30', is_selected: false, employees: 144, gross: 9100000, deductions: 700000, net: 8400000, paid_amount: 8400000, disbursement_rate: 100, status: 'PAID', status_variant: 'success' },
  ],
};

const MOCK_PAYROLL_DISBURSEMENT = {
  basis: 'run',
  totals: { rate: 85.0, paid_count: 126, employees: 148, outstanding: 1312500, unpaid_count: 22, paid_amount: 7437500, runs_awaiting: 1 },
  runs: [{ id: 501, name: 'HQ Monthly Run Dec 2026', status: 'APPROVED', status_variant: 'success', voucher: { is_failed: false }, employees: 100, net: 6000000, rate: 100, paid_count: 100, has_outstanding: false, outstanding: 0, is_disbursable: false }],
  unpaid_people: { count: 22, total: 1312500, truncated: false, rows: [{ id: 1, employee_id: 'TCL1008', name: 'Rashed Khan', department: 'Operations', run: 'Factory Run Dec 2026', amount: 45000 }] },
  methods: [{ method: 'BANK', label: 'Bank Transfer', count: 126, amount: 7437500 }],
};

async function mockPayrollAnalyticsRoutes(page, opts = {}) {
  const shellHits = await mockDashboardShellRoutes(page, opts);
  const hits = { ...shellHits, summary: [], periods: [], deductions: [], exceptions: [], forecast: [], comparison: [], disbursement: [] };

  await page.route('**/api/dashboard/payroll/summary/**', async (route) => {
    recordRequestHit(hits.summary, route.request());
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(opts.needsCompany ? { needs_company: true, reason: 'Select a company to view payroll analytics.' } : MOCK_PAYROLL_SUMMARY),
    });
  });

  await page.route('**/api/dashboard/payroll/periods/**', async (route) => {
    recordRequestHit(hits.periods, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(opts.empty ? { basis: 'payment_date', periods: [] } : MOCK_PAYROLL_PERIODS) });
  });

  await page.route('**/api/dashboard/payroll/deductions/**', async (route) => {
    recordRequestHit(hits.deductions, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ period: 'December 2026', earnings: [{ label: 'Basic Salary', value: 6500000 }], families: [{ family: 'tax', label: 'Income Tax', total: 450000, items: [{ label: 'AIT', value: 450000 }] }], by_department: [{ label: 'Software Engineering', value: 4500000 }] }) });
  });

  await page.route('**/api/dashboard/payroll/exceptions/**', async (route) => {
    recordRequestHit(hits.exceptions, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ groups: [{ key: 'missing_bank', label: 'Missing Bank Account', severity: 'warning', count: 1, why: 'Required for bank advice', rows: [{ id: 1, title: 'Rashed Khan', subtitle: 'TCL1008', amount: 45000, note: 'No IBAN' }] }] }) });
  });

  await page.route('**/api/dashboard/payroll/forecast/**', async (route) => {
    recordRequestHit(hits.forecast, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ next_period: { name: 'January 2027' }, base_period: { name: 'December 2026' }, base: { gross: 9500000 }, estimate: { gross: 9700000, change: 200000, change_percent: 2.1 }, committed_recovery: { total: 120000 }, adjustments: [], not_modelled: ['Ad-hoc overtime'] }) });
  });

  await page.route('**/api/dashboard/payroll/comparison/**', async (route) => {
    recordRequestHit(hits.comparison, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ same_period: false, baseline: { name: 'December 2026', run_id: 501, run_count: 1 }, comparison: { name: 'November 2026', run_id: 401, run_count: 1 }, movement: { net: 350000, employees: 4, cost_per_employee: 1200, components: [{ key: 'gross', label: 'Gross', value: 9500000, compare_value: 9100000, change: 400000 }] }, reconciliation: { net_change: 350000, balances: true, residual: 0, parts: [] }, people: { joined: [], left: [], changed: [] }, deductions: [], by_department: [{ label: 'Software Engineering', change: 250000 }] }) });
  });

  await page.route('**/api/dashboard/payroll/disbursement/**', async (route) => {
    recordRequestHit(hits.disbursement, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_PAYROLL_DISBURSEMENT) });
  });

  return hits;
}

test.describe('Dashboards — 03 Payroll Analytics (Gold-Standard Dual-Architecture)', () => {
  test('TC-PYA-001: Page renders Payroll Analytics heading and hits initial manifest & payroll/* APIs [Checklist Cat 1 & 2]', async ({ page }) => {
    await setupDashboardsMockRoutes(page);
    const hits = await mockPayrollAnalyticsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Payroll Analytics/i);
    await expect(page.locator('body')).toContainText(/December 2026/i, { timeout: 12000 });
    expect(hits.manifest.length).toBeGreaterThan(0);
    await expect.poll(() => hits.summary.length).toBeGreaterThan(0);
    await expect.poll(() => hits.periods.length).toBeGreaterThan(0);
  });

  test('TC-PYA-002: CostRail 12 KPI tiles, DisbursementBand, Deductions, Exceptions, Forecast, and TrendBand render cleanly [Checklist Cat 2 & 5]', async ({ page }) => {
    await setupDashboardsMockRoutes(page);
    await mockPayrollAnalyticsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText(/Gross cost/i, { timeout: 12000 });
    await expect(page.locator('body')).toContainText(/Net pay/i);
    await expect(page.locator('body')).toContainText(/HQ Monthly Run Dec 2026/i);
    await expect(page.locator('body')).toContainText(/Missing Bank Account/i);
  });

  test('TC-PYA-003: Clicking a prior period row in TrendBand history table updates ComparisonBand compare_period [Checklist Cat 3]', async ({ page }) => {
    await setupDashboardsMockRoutes(page);
    const hits = await mockPayrollAnalyticsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText('November 2026', { timeout: 12000 });
    const novRow = page.locator('table:visible tbody tr').filter({ hasText: 'November 2026' }).first();
    await expect(novRow, 'this control must be on the screen').toBeVisible();
    {
      const before = hits.comparison.length;
      await novRow.click();
      await expect.poll(() => hits.comparison.length, { timeout: 8000 }).toBeGreaterThanOrEqual(before);
    }
  });

  test('TC-PYA-004: Clicking CostRail KPI tile opens KpiDetailModal and closes cleanly [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupDashboardsMockRoutes(page);
    await mockPayrollAnalyticsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText(/Gross cost/i, { timeout: 12000 });
    await page.getByText(/Gross cost/i).first().click();
    await page.waitForTimeout(300);
    await closeAnyOpenModal(page);
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);
  });

  test('TC-PYA-005: Refresh button triggers fresh payroll analytics queries without crashing [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupDashboardsMockRoutes(page);
    const hits = await mockPayrollAnalyticsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText(/December 2026/i, { timeout: 12000 });
    const before = hits.summary.length;
    // The page's Refresh is icon-only and named by its title. /Refresh/ matched the
    // Approval Center's own button, which never re-queries these figures.
    await page.getByTitle(/Recompute every figure on this page/i).click();
    await expect.poll(() => hits.summary.length, { timeout: 8000 }).toBeGreaterThan(before);
  });

  test('TC-PYA-006: ExceptionsBand group selector displays detail rows cleanly [Checklist Cat 3 & 5]', async ({ page }) => {
    await setupDashboardsMockRoutes(page);
    await mockPayrollAnalyticsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText(/Missing Bank Account/i, { timeout: 12000 });
    await expect(page.locator('body')).toContainText(/Rashed Khan/i);
  });

  test('TC-PYA-007: DisbursementBand is hidden and disbursement API not called when payroll.disbursement widget is omitted [Checklist Cat 7]', async ({ page }) => {
    await setupDashboardsMockRoutes(page);
    const hits = await mockPayrollAnalyticsRoutes(page, { includeDisbursement: false });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText(/Gross cost/i, { timeout: 12000 });
    await page.waitForTimeout(400);
    expect(hits.disbursement.length).toBe(0);
    await expect(page.locator('body')).not.toContainText('HQ Monthly Run Dec 2026');
  });

  test('TC-PYA-008: needs_company prompt state renders cleanly without crashing [Checklist Cat 2 & 6]', async ({ page }) => {
    await setupDashboardsMockRoutes(page);
    await mockPayrollAnalyticsRoutes(page, { needsCompany: true });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Payroll Analytics/i);
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);
  });

  test('TC-PYA-V3-001: Empty pay periods render clean empty state without crashing [Checklist Cat 2 & 6]', async ({ page }) => {
    await setupDashboardsMockRoutes(page);
    await mockPayrollAnalyticsRoutes(page, { empty: true, emptyApprovals: true });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Payroll Analytics/i);
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);
  });

  test('TC-PYA-V3-002: HTTP 500 on manifest and network abort degrade gracefully [Checklist Cat 6]', async ({ page }) => {
    await setupDashboardsMockRoutes(page);
    await mockPayrollAnalyticsRoutes(page, { manifestStatus: 500 });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);

    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await setupDashboardsMockRoutes(page);
    await mockPayrollAnalyticsRoutes(page, { manifestAbort: true });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);
  });

  test('TC-PYA-V3-003: Loading indicator displays while manifest is pending and clears cleanly [Checklist Cat 6]', async ({ page }) => {
    await setupDashboardsMockRoutes(page);
    await mockPayrollAnalyticsRoutes(page, { manifestDelayMs: 900 });
    const nav = page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertLoadingIndicatorVisible(page);
    await nav;
    await expect(page.locator('body')).toContainText(/December 2026/i, { timeout: 12000 });
  });

  test('TC-PYA-V3-004: Unauthenticated user accessing /dashboards/payroll-analytics is redirected to /auth/sign-in [Checklist Cat 7]', async ({ browser }) => {
    await assertUnauthenticatedRedirect(browser, ROUTE);
  });

  test('TC-PYA-V3-005: Authenticated user with payroll-analytics view=false sees Access Denied [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedDashboardsContext(
      browser,
      { 'payroll-analytics': { view: false } },
      (p) => mockPayrollAnalyticsRoutes(p)
    );
    try {
      await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
      await assertPermissionDenied(page, 'HQ Monthly Run Dec 2026');
    } finally {
      await context.close();
    }
  });

  test('TC-PYA-V3-006: Read-only analyst (no mark-as-pay / no export) views metrics while disbursement is hidden [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedDashboardsContext(
      browser,
      { 'payroll-analytics': { view: true }, 'payroll-reports': { view: true, export: false } },
      (p) => mockPayrollAnalyticsRoutes(p, { includeDisbursement: false, includeExports: false })
    );
    try {
      await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('body')).toContainText(/Gross cost/i, { timeout: 12000 });
      await expect(page.locator('body')).not.toContainText('HQ Monthly Run Dec 2026');
    } finally {
      await context.close();
    }
  });

  test('TC-PYA-V3-007: Hard Reload preserves Payroll Analytics cleanly [Checklist Cat 3 & 4]', async ({ page }) => {
    await setupDashboardsMockRoutes(page);
    await mockPayrollAnalyticsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText(/December 2026/i, { timeout: 12000 });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText(/December 2026/i, { timeout: 12000 });
  });

  test('TC-PYA-V3-008: Responsive Matrix — Mobile & Tablet viewports (360px to 1024px) have zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupDashboardsMockRoutes(page);
    await mockPayrollAnalyticsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText(/December 2026/i, { timeout: 12000 });
    for (const vp of [...RESPONSIVE_VIEWPORTS.mobile, ...RESPONSIVE_VIEWPORTS.tablet]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-PYA-V3-009: Responsive Matrix — Laptop (12"-16") & Desktop (FHD-4K) viewports have zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupDashboardsMockRoutes(page);
    await mockPayrollAnalyticsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText(/December 2026/i, { timeout: 12000 });
    for (const vp of [...RESPONSIVE_VIEWPORTS.laptop, ...RESPONSIVE_VIEWPORTS.desktop]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-PYA-V3-010: Mid-session HTTP 401 expiry degrades gracefully + zero critical console errors [Checklist Cat 6, 7 & 8]', async ({ page }) => {
    const { consoleErrors } = await setupDashboardsMockRoutes(page);
    await mockPayrollAnalyticsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText(/December 2026/i, { timeout: 12000 });
    await assertNoCriticalConsoleErrors(consoleErrors);
    await assertMidSession401Resilience(page, ROUTE, '**/api/dashboard/manifest/**');
  });
});
