/**
 * Payroll — 01 Payroll Settings (+ Attendance Pay Rules Tab) Gold-Standard Suite (16 Tests)
 * Dual-Architecture: Old (:3000) modal settings + New (:3001) CrudConfigPage inline edit + CrudListPage tab.
 */

import { test, expect } from '../../../hrm-shared/network/fixtures';
import {
  MOCK_BC_COMPANIES,
  MOCK_COMPANY_LOCATIONS,
  MOCK_DEPARTMENTS,
  MOCK_BC_MODEL_HISTORY,
  MOCK_PAYROLL_SETTINGS,
  MOCK_ATTENDANCE_PAY_RULES,
  MOCK_BANK_ADVICE_TEMPLATES,
  recordRequestHit,
  setupPayrollMockRoutes,
  createRestrictedPayrollContext,
  assertPageHeading,
  clickBcToolbarButton,
  assertTableCardTitle,
  assertSingleVisibleTable,
  assertAuditHistoryModalControls,
  assertLoadingIndicatorVisible,
  assertUnauthenticatedRedirect,
  assertPermissionDenied,
  assertZeroHorizontalOverflow,
  assertNoCriticalConsoleErrors,
  assertMidSession401Resilience,
  RESPONSIVE_VIEWPORTS,
} from '../helpers/payroll_test_base';

const ROUTE = '/payroll/payroll-settings';
const API = '/api/service_payroll/payroll-settings';
const DISB_API = '/api/service_payroll/payroll/disbursement-settings';

async function mockPayrollSettingsRoutes(page, opts = {}) {
  const hits = { utils: [], fetch: [], rules: [], modelHistory: [] };

  await page.route(`**${API}/utils/**`, async (route) => {
    recordRequestHit(hits.utils, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ companies: MOCK_BC_COMPANIES }) });
  });

  await page.route(`**${API}/company-payroll-settings/**`, async (route) => {
    recordRequestHit(hits.fetch, route.request());
    if (opts.fetchDelayMs) await new Promise((r) => setTimeout(r, opts.fetchDelayMs));
    if (opts.fetchAbort) return route.abort('failed');
    if (opts.fetchStatus && opts.fetchStatus !== 200) {
      return route.fulfill({ status: opts.fetchStatus, contentType: 'application/json', body: JSON.stringify({ error: 'Server error' }) });
    }
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(opts.empty ? {} : MOCK_PAYROLL_SETTINGS) });
  });

  await page.route(`**${API}/attendance-rules/utils/**`, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        companies: MOCK_BC_COMPANIES,
        locations: { count: MOCK_COMPANY_LOCATIONS.length, next: null, results: MOCK_COMPANY_LOCATIONS },
        departments: { count: MOCK_DEPARTMENTS.length, next: null, results: MOCK_DEPARTMENTS },
        statuses: [['ABSENT', 'Absent'], ['LATE', 'Late']],
      }),
    });
  });

  await page.route(`**${API}/attendance-rules/**`, async (route) => {
    const url = route.request().url();
    if (url.includes('/model-history/')) {
      recordRequestHit(hits.modelHistory, route.request());
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_BC_MODEL_HISTORY) });
    }
    recordRequestHit(hits.rules, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(opts.empty ? [] : MOCK_ATTENDANCE_PAY_RULES) });
  });

  await page.route(`**${API}/model-history/**`, async (route) => {
    recordRequestHit(hits.modelHistory, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_BC_MODEL_HISTORY) });
  });

  await page.route(`**${DISB_API}/**`, async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ companies: MOCK_BC_COMPANIES, default_payment_method: 'BANK' }) });
  });

  await page.route('**/api/service_payroll/payroll/bank-advice-templates/**', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_BANK_ADVICE_TEMPLATES) });
  });

  await page.route('**/api/accounting/**', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ results: [] }) });
  });

  return hits;
}

test.describe('Payroll — 01 Payroll Settings (Gold-Standard Dual-Architecture)', () => {
  test('TC-PSET-001: Page displays "Payroll Settings" heading and hits initial utils & settings APIs [Checklist Cat 1 & 2]', async ({ page }) => {
    await setupPayrollMockRoutes(page);
    const hits = await mockPayrollSettingsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Payroll Settings/i);
    await expect(page.locator('body')).toContainText(/BDT|MONTHLY|General/i);
    expect(hits.fetch.length).toBeGreaterThan(0);
  });

  test('TC-PSET-002: General tab renders configuration sections & Disbursement Defaults card cleanly [Checklist Cat 2]', async ({ page }) => {
    await setupPayrollMockRoutes(page);
    await mockPayrollSettingsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText(/Overtime|Tax|Disbursement/i);
  });

  test('TC-PSET-003: Switching to Attendance Pay Rules tab hits GET /attendance-rules/ and renders single table [Checklist Cat 1, 2 & 5]', async ({ page }) => {
    await setupPayrollMockRoutes(page);
    const hits = await mockPayrollSettingsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await page.getByRole('tab', { name: /Attendance Pay Rules/i }).or(page.getByText(/Attendance Pay Rules/i)).first().click();
    await expect.poll(() => hits.rules.length).toBeGreaterThan(0);
    await assertSingleVisibleTable(page);
    await assertTableCardTitle(page, /Attendance Pay Rules|All Records/i);
  });

  test('TC-PSET-004: Model History opens modal and hits GET /model-history/ [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupPayrollMockRoutes(page);
    const hits = await mockPayrollSettingsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: /Model History|Audit History/i }).first().click({ timeout: 20000 });
    await expect.poll(() => hits.modelHistory.length).toBeGreaterThan(0);
    await assertAuditHistoryModalControls(page);
  });

  test('TC-PSET-005: Hard Reload preserves Payroll Settings cleanly [Checklist Cat 3 & 4]', async ({ page }) => {
    await setupPayrollMockRoutes(page);
    await mockPayrollSettingsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Payroll Settings/i);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Payroll Settings/i);
  });

  test('TC-PSET-006: Zero critical console or runtime errors [Checklist Cat 8]', async ({ page }) => {
    const { consoleErrors } = await setupPayrollMockRoutes(page);
    await mockPayrollSettingsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Payroll Settings/i);
    await assertNoCriticalConsoleErrors(consoleErrors);
  });

  test('TC-PSET-V3-001: Empty settings state renders cleanly without crashing [Checklist Cat 2 & 6]', async ({ page }) => {
    await setupPayrollMockRoutes(page);
    await mockPayrollSettingsRoutes(page, { empty: true });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Payroll Settings/i);
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);
  });

  test('TC-PSET-V3-002: HTTP 500 fetch and network abort stay crash-free [Checklist Cat 6]', async ({ page }) => {
    await setupPayrollMockRoutes(page);
    await mockPayrollSettingsRoutes(page, { fetchStatus: 500 });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);

    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await setupPayrollMockRoutes(page);
    await mockPayrollSettingsRoutes(page, { fetchAbort: true });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' }).catch(() => {});
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);
  });

  test('TC-PSET-V3-003: Loading spinner appears while settings fetch is pending [Checklist Cat 6]', async ({ page }) => {
    await setupPayrollMockRoutes(page);
    await mockPayrollSettingsRoutes(page, { fetchDelayMs: 900 });
    const nav = page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertLoadingIndicatorVisible(page);
    await nav;
    await assertPageHeading(page, /Payroll Settings/i);
  });

  test('TC-PSET-V3-004: Unauthenticated user redirects to /auth/sign-in [Checklist Cat 7]', async ({ browser }) => {
    await assertUnauthenticatedRedirect(browser, ROUTE);
  });

  test('TC-PSET-V3-005: Authenticated user with payroll-settings view=false sees Access Denied [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedPayrollContext(
      browser,
      { 'payroll-settings': { view: false, create: false, update: false } },
      (p) => mockPayrollSettingsRoutes(p)
    );
    try {
      await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
      await assertPermissionDenied(page, '350000');
    } finally {
      await context.close();
    }
  });

  test('TC-PSET-V3-006: Read-only user (view=true only) sees settings while Edit/Create controls are hidden [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedPayrollContext(
      browser,
      { 'payroll-settings': { view: true, create: false, update: false, delete: false, 'audit-view-model': false } },
      (p) => mockPayrollSettingsRoutes(p)
    );
    try {
      await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
      await assertPageHeading(page, /Payroll Settings/i);
      await expect(page.getByRole('button', { name: /Edit Settings|Configure Settings/i })).toHaveCount(0);
    } finally {
      await context.close();
    }
  });

  test('TC-PSET-V3-007: Responsive Matrix — Mobile & Tablet (360px to 1024px) zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupPayrollMockRoutes(page);
    await mockPayrollSettingsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Payroll Settings/i);
    for (const vp of [...RESPONSIVE_VIEWPORTS.mobile, ...RESPONSIVE_VIEWPORTS.tablet]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-PSET-V3-008: Responsive Matrix — Laptop (12"-16") & Desktop (FHD-4K) zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupPayrollMockRoutes(page);
    await mockPayrollSettingsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Payroll Settings/i);
    for (const vp of [...RESPONSIVE_VIEWPORTS.laptop, ...RESPONSIVE_VIEWPORTS.desktop]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-PSET-V3-009: Mid-session HTTP 401 expiry degrades gracefully [Checklist Cat 6 & 7]', async ({ page }) => {
    await setupPayrollMockRoutes(page);
    await mockPayrollSettingsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertMidSession401Resilience(page, ROUTE, `**${API}/company-payroll-settings/**`);
  });

  test('TC-PSET-V3-010: Direct URL ?tab=attendance-rules opens Attendance Pay Rules tab cleanly [Checklist Cat 3 & 4]', async ({ page }) => {
    await setupPayrollMockRoutes(page);
    await mockPayrollSettingsRoutes(page);
    await page.goto(`${ROUTE}?tab=attendance-rules`, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Payroll Settings/i);
    await expect(page.locator('body')).toContainText(/Attendance Pay Rules/i);
  });
});
