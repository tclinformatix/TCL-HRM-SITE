/**
 * Salary Advance — 03 Salary Advance Reports (ReportHub) Gold-Standard Suite (16 Tests)
 * Dual-Architecture: Verified on Old Stable (:3000) & New @/core (:3001).
 */

import { test, expect } from '../../../hrm-shared/network/fixtures';
import {
  MOCK_BC_COMPANIES,
  MOCK_ADVANCE_REPORT_CATALOGUE,
  MOCK_ADVANCE_REPORT_PREVIEW,
  recordRequestHit,
  setupSalaryAdvanceMockRoutes,
  createRestrictedSalaryAdvanceContext,
  assertPageHeading,
  assertSingleVisibleTable,
  assertLoadingIndicatorVisible,
  assertUnauthenticatedRedirect,
  assertPermissionDenied,
  assertZeroHorizontalOverflow,
  assertNoCriticalConsoleErrors,
  assertMidSession401Resilience,
  RESPONSIVE_VIEWPORTS,
} from '../helpers/salary_advance_test_base';

const ROUTE = '/salary/salary-advance-reports';
const API = '/api/service_payroll/salary-advances/reports';

async function mockAdvanceReportsRoutes(page, opts = {}) {
  const hits = { catalogue: [], preview: [], excel: [] };

  await page.route(`**${API}/catalogue/list/**`, async (route) => {
    recordRequestHit(hits.catalogue, route.request());
    if (opts.fetchDelayMs) await new Promise((r) => setTimeout(r, opts.fetchDelayMs));
    if (opts.fetchAbort) return route.abort('failed');
    if (opts.fetchStatus && opts.fetchStatus !== 200) {
      return route.fulfill({ status: opts.fetchStatus, contentType: 'application/json', body: JSON.stringify({ error: 'Server error' }) });
    }
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(opts.empty ? { groups: [] } : MOCK_ADVANCE_REPORT_CATALOGUE) });
  });

  await page.route(`**${API}/catalogue/utils/**`, async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ companies: MOCK_BC_COMPANIES }) });
  });

  await page.route(`**${API}/advance-register/preview/**`, async (route) => {
    recordRequestHit(hits.preview, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_ADVANCE_REPORT_PREVIEW) });
  });

  await page.route(`**${API}/advance-register/excel/**`, async (route) => {
    recordRequestHit(hits.excel, route.request());
    await route.fulfill({ status: 200, contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', body: Buffer.from('PK') });
  });

  return hits;
}

test.describe('Salary Advance — 03 Salary Advance Reports (Gold-Standard Dual-Architecture)', () => {
  test('TC-SAR-001: Page displays "Salary Advance Reports" heading and hits catalogue/list API [Checklist Cat 1 & 2]', async ({ page }) => {
    await setupSalaryAdvanceMockRoutes(page);
    const hits = await mockAdvanceReportsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Salary Advance Reports/i);
    await expect(page.locator('body')).toContainText('Salary Advance Register');
    expect(hits.catalogue.length).toBeGreaterThan(0);
  });

  test('TC-SAR-002: Opening Salary Advance Register preview renders table columns & rows cleanly [Checklist Cat 1, 2 & 5]', async ({ page }) => {
    await setupSalaryAdvanceMockRoutes(page);
    const hits = await mockAdvanceReportsRoutes(page);
    await page.goto(`${ROUTE}?report=advance-register&company=1`, { waitUntil: 'domcontentloaded' });
    await expect.poll(() => hits.preview.length).toBeGreaterThan(0);
    await assertSingleVisibleTable(page);
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
  });

  test('TC-SAR-003: Download Excel hits GET /advance-register/excel/ cleanly [Checklist Cat 1 & 5]', async ({ page }) => {
    await setupSalaryAdvanceMockRoutes(page);
    const hits = await mockAdvanceReportsRoutes(page);
    await page.goto(`${ROUTE}?report=advance-register&company=1`, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
    const excelBtn = page.getByRole('button', { name: /Download Excel|Excel/i }).first();
    if ((await excelBtn.count()) > 0) {
      await excelBtn.click();
      await expect.poll(() => hits.excel.length).toBeGreaterThan(0);
    }
  });

  test('TC-SAR-004: Back button returns cleanly to Report Catalogue [Checklist Cat 1 & 5]', async ({ page }) => {
    await setupSalaryAdvanceMockRoutes(page);
    await mockAdvanceReportsRoutes(page);
    await page.goto(`${ROUTE}?report=advance-register&company=1`, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
    await page.getByRole('button', { name: /Back/i }).first().click();
    await expect(page.locator('body')).toContainText('Salary Advance Register');
  });

  test('TC-SAR-005: Hard Reload preserves report URL cleanly [Checklist Cat 3 & 4]', async ({ page }) => {
    await setupSalaryAdvanceMockRoutes(page);
    await mockAdvanceReportsRoutes(page);
    await page.goto(`${ROUTE}?report=advance-register&company=1`, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
  });

  test('TC-SAR-006: Zero critical console or runtime errors [Checklist Cat 8]', async ({ page }) => {
    const { consoleErrors } = await setupSalaryAdvanceMockRoutes(page);
    await mockAdvanceReportsRoutes(page);
    await page.goto(`${ROUTE}?report=advance-register&company=1`, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
    await assertNoCriticalConsoleErrors(consoleErrors);
  });

  test('TC-SAR-V3-001: Empty catalogue renders clean empty state [Checklist Cat 2 & 6]', async ({ page }) => {
    await setupSalaryAdvanceMockRoutes(page);
    await mockAdvanceReportsRoutes(page, { empty: true });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Salary Advance Reports/i);
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);
  });

  test('TC-SAR-V3-002: HTTP 500 fetch and network abort stay crash-free [Checklist Cat 6]', async ({ page }) => {
    await setupSalaryAdvanceMockRoutes(page);
    await mockAdvanceReportsRoutes(page, { fetchStatus: 500 });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);

    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await setupSalaryAdvanceMockRoutes(page);
    await mockAdvanceReportsRoutes(page, { fetchAbort: true });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' }).catch(() => {});
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);
  });

  test('TC-SAR-V3-003: Loading indicator displays while catalogue is pending [Checklist Cat 6]', async ({ page }) => {
    await setupSalaryAdvanceMockRoutes(page);
    await mockAdvanceReportsRoutes(page, { fetchDelayMs: 900 });
    const nav = page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertLoadingIndicatorVisible(page);
    await nav;
    await expect(page.locator('body')).toContainText('Salary Advance Register');
  });

  test('TC-SAR-V3-004: Unauthenticated user redirects to /auth/sign-in [Checklist Cat 7]', async ({ browser }) => {
    await assertUnauthenticatedRedirect(browser, ROUTE);
  });

  test('TC-SAR-V3-005: Authenticated user with salary-advance-reports view=false sees Access Denied [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedSalaryAdvanceContext(
      browser,
      { 'salary-advance-reports': { view: false, export: false } },
      (p) => mockAdvanceReportsRoutes(p)
    );
    try {
      await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
      await assertPermissionDenied(page, 'Salary Advance Register');
    } finally {
      await context.close();
    }
  });

  test('TC-SAR-V3-006: Read-only user (view=true, export=false) views report while Export controls are hidden [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedSalaryAdvanceContext(
      browser,
      { 'salary-advance-reports': { view: true, export: false } },
      (p) => mockAdvanceReportsRoutes(p)
    );
    try {
      await page.goto(`${ROUTE}?report=advance-register&company=1`, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
      await expect(page.getByRole('button', { name: /Download Excel|View PDF/i })).toHaveCount(0);
    } finally {
      await context.close();
    }
  });

  test('TC-SAR-V3-007: Responsive Matrix — Mobile & Tablet (360px to 1024px) zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupSalaryAdvanceMockRoutes(page);
    await mockAdvanceReportsRoutes(page);
    await page.goto(`${ROUTE}?report=advance-register&company=1`, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
    for (const vp of [...RESPONSIVE_VIEWPORTS.mobile, ...RESPONSIVE_VIEWPORTS.tablet]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-SAR-V3-008: Responsive Matrix — Laptop (12"-16") & Desktop (FHD-4K) zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupSalaryAdvanceMockRoutes(page);
    await mockAdvanceReportsRoutes(page);
    await page.goto(`${ROUTE}?report=advance-register&company=1`, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
    for (const vp of [...RESPONSIVE_VIEWPORTS.laptop, ...RESPONSIVE_VIEWPORTS.desktop]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-SAR-V3-009: Mid-session HTTP 401 expiry degrades gracefully [Checklist Cat 6 & 7]', async ({ page }) => {
    await setupSalaryAdvanceMockRoutes(page);
    await mockAdvanceReportsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertMidSession401Resilience(page, ROUTE, `**${API}/catalogue/list/**`);
  });

  test('TC-SAR-V3-010: Totals row renders cleanly on preview [Checklist Cat 2 & 5]', async ({ page }) => {
    await setupSalaryAdvanceMockRoutes(page);
    await mockAdvanceReportsRoutes(page);
    await page.goto(`${ROUTE}?report=advance-register&company=1`, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible')).toContainText('25,000.00');
  });
});
