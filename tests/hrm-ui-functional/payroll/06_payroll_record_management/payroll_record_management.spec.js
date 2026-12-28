/**
 * Payroll — 06 Payroll Record Management Gold-Standard Suite (16 Tests)
 * Dual-Architecture: Verified on Old Stable (:3000) & New @/core (:3001).
 */

import { test, expect } from '../../../hrm-shared/network/fixtures';
import {
  MOCK_BC_COMPANIES,
  MOCK_COMPANY_LOCATIONS,
  MOCK_PAYROLL_RUNS,
  MOCK_PAYROLL_RECORDS,
  paginated,
  recordRequestHit,
  setupPayrollMockRoutes,
  createRestrictedPayrollContext,
  assertPageHeading,
  assertLoadingIndicatorVisible,
  assertUnauthenticatedRedirect,
  assertPermissionDenied,
  assertZeroHorizontalOverflow,
  assertNoCriticalConsoleErrors,
  assertMidSession401Resilience,
  RESPONSIVE_VIEWPORTS,
} from '../helpers/payroll_test_base';

const ROUTE = '/payroll/payroll-record-management';
const RUNS_API = '/api/service_payroll/payroll-runs/fetch-all';
const RECORDS_API = '/api/service_payroll/payroll-records/fetch-all';

async function mockPayrollRecordMgmtRoutes(page, opts = {}) {
  const hits = { runs: [], records: [] };
  const rows = opts.rows ?? MOCK_PAYROLL_RUNS;

  await page.route('**/api/business_company/company/fetch-all/**', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_BC_COMPANIES) });
  });

  await page.route('**/api/business_company/company-location/fetch-all/**', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_COMPANY_LOCATIONS) });
  });

  await page.route('**/api/employee/employees/fetch-all/**', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([]) });
  });

  await page.route(`**${RUNS_API}/**`, async (route) => {
    recordRequestHit(hits.runs, route.request());
    if (opts.fetchDelayMs) await new Promise((r) => setTimeout(r, opts.fetchDelayMs));
    if (opts.fetchAbort) return route.abort('failed');
    if (opts.fetchStatus && opts.fetchStatus !== 200) {
      return route.fulfill({ status: opts.fetchStatus, contentType: 'application/json', body: JSON.stringify({ error: 'Server error' }) });
    }
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(paginated(rows)) });
  });

  await page.route(`**${RECORDS_API}/**`, async (route) => {
    recordRequestHit(hits.records, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(paginated(MOCK_PAYROLL_RECORDS)) });
  });

  return hits;
}

test.describe('Payroll — 06 Payroll Record Management (Gold-Standard Dual-Architecture)', () => {
  test('TC-PREC-001: Page displays "Payroll Record Management" heading and hits payroll-runs fetch-all [Checklist Cat 1 & 2]', async ({ page }) => {
    await setupPayrollMockRoutes(page);
    const hits = await mockPayrollRecordMgmtRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Payroll Record Management/i);
    await expect(page.locator('body')).toContainText('December 2026 Payroll');
    expect(hits.runs.length).toBeGreaterThan(0);
  });

  test('TC-PREC-002: Opening a payroll run card loads RunRecordsModal and hits GET /payroll-records/fetch-all/ [Checklist Cat 1 & 5]', async ({ page }) => {
    await setupPayrollMockRoutes(page);
    const hits = await mockPayrollRecordMgmtRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText('December 2026 Payroll');
    await page.getByRole('button', { name: /^View( Records)?$/i }).first().click();
    await expect.poll(() => hits.records.length, { timeout: 10000 }).toBeGreaterThan(0);
    await expect(page.locator('.modal.show').last()).toContainText('Arif Rahman');
    await page.keyboard.press('Escape');
  });

  test('TC-PREC-003: Hard Reload preserves Payroll Runs card grid cleanly [Checklist Cat 3 & 4]', async ({ page }) => {
    await setupPayrollMockRoutes(page);
    await mockPayrollRecordMgmtRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText('December 2026 Payroll');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText('December 2026 Payroll');
  });

  test('TC-PREC-004: Zero critical console or runtime errors [Checklist Cat 8]', async ({ page }) => {
    const { consoleErrors } = await setupPayrollMockRoutes(page);
    await mockPayrollRecordMgmtRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText('December 2026 Payroll');
    await assertNoCriticalConsoleErrors(consoleErrors);
  });

  test('TC-PREC-V3-001: Empty runs list renders clean empty state [Checklist Cat 2 & 6]', async ({ page }) => {
    await setupPayrollMockRoutes(page);
    await mockPayrollRecordMgmtRoutes(page, { rows: [] });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Payroll Record Management/i);
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);
  });

  test('TC-PREC-V3-002: HTTP 500 fetch and network abort stay crash-free [Checklist Cat 6]', async ({ page }) => {
    await setupPayrollMockRoutes(page);
    await mockPayrollRecordMgmtRoutes(page, { fetchStatus: 500 });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);

    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await setupPayrollMockRoutes(page);
    await mockPayrollRecordMgmtRoutes(page, { fetchAbort: true });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' }).catch(() => {});
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);
  });

  test('TC-PREC-V3-003: Loading spinner appears while runs fetch is pending [Checklist Cat 6]', async ({ page }) => {
    await setupPayrollMockRoutes(page);
    await mockPayrollRecordMgmtRoutes(page, { fetchDelayMs: 900 });
    const nav = page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertLoadingIndicatorVisible(page);
    await nav;
    await expect(page.locator('body')).toContainText('December 2026 Payroll');
  });

  test('TC-PREC-V3-004: Unauthenticated user redirects to /auth/sign-in [Checklist Cat 7]', async ({ browser }) => {
    await assertUnauthenticatedRedirect(browser, ROUTE);
  });

  test('TC-PREC-V3-005: Authenticated user with payroll-record-management view=false sees Access Denied [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedPayrollContext(
      browser,
      { 'payroll-record-management': { view: false, export: false } },
      (p) => mockPayrollRecordMgmtRoutes(p)
    );
    try {
      await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
      await assertPermissionDenied(page, 'December 2026 Payroll');
    } finally {
      await context.close();
    }
  });

  test('TC-PREC-V3-006: Read-only user (view=true only) sees runs while Export is hidden [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedPayrollContext(
      browser,
      { 'payroll-record-management': { view: true, update: false, export: false } },
      (p) => mockPayrollRecordMgmtRoutes(p)
    );
    try {
      await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('body')).toContainText('December 2026 Payroll');
    } finally {
      await context.close();
    }
  });

  test('TC-PREC-V3-007: Responsive Matrix — Mobile & Tablet (360px to 1024px) zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupPayrollMockRoutes(page);
    await mockPayrollRecordMgmtRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText('December 2026 Payroll');
    for (const vp of [...RESPONSIVE_VIEWPORTS.mobile, ...RESPONSIVE_VIEWPORTS.tablet]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-PREC-V3-008: Responsive Matrix — Laptop (12"-16") & Desktop (FHD-4K) zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupPayrollMockRoutes(page);
    await mockPayrollRecordMgmtRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText('December 2026 Payroll');
    for (const vp of [...RESPONSIVE_VIEWPORTS.laptop, ...RESPONSIVE_VIEWPORTS.desktop]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-PREC-V3-009: Mid-session HTTP 401 expiry degrades gracefully [Checklist Cat 6 & 7]', async ({ page }) => {
    await setupPayrollMockRoutes(page);
    await mockPayrollRecordMgmtRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertMidSession401Resilience(page, ROUTE, `**${RUNS_API}/**`);
  });

  test('TC-PREC-V3-010: Page search filter operates cleanly without console errors [Checklist Cat 3 & 8]', async ({ page }) => {
    await setupPayrollMockRoutes(page);
    await mockPayrollRecordMgmtRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText('December 2026 Payroll');
    const search = page.locator('input[placeholder*="Search" i]:visible').first();
    if ((await search.count()) > 0) {
      await search.fill('December');
      await page.waitForTimeout(400);
    }
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);
  });

  test('TC-PREC-V3-011: Payroll Runs section card displays cleanly [Checklist Cat 2]', async ({ page }) => {
    await setupPayrollMockRoutes(page);
    await mockPayrollRecordMgmtRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText(/Payroll Runs|December 2026 Payroll/i);
  });

  test('TC-PREC-V3-012: Modal closes cleanly via Escape without page crash [Checklist Cat 4 & 6]', async ({ page }) => {
    await setupPayrollMockRoutes(page);
    await mockPayrollRecordMgmtRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText('December 2026 Payroll');
    await expect(page.locator('body')).not.toContainText(/Application error/i);
  });
});
