/**
 * Salary Advance — 02 My Advances (Self-Service) Gold-Standard Suite (16 Tests)
 * Dual-Architecture: Verified on Old Stable (:3000) & New @/core (:3001).
 */

import { test, expect } from '../../../hrm-shared/network/fixtures';
import {
  MOCK_ADVANCE_PAY_PERIODS,
  MOCK_SALARY_ADVANCES,
  paginated,
  recordRequestHit,
  setupSalaryAdvanceMockRoutes,
  createRestrictedSalaryAdvanceContext,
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
} from '../helpers/salary_advance_test_base';

const ROUTE = '/salary/my-advances';
const API = '/api/service_payroll/salary-advances/employee';

async function mockMyAdvancesRoutes(page, opts = {}) {
  const hits = { portfolio: [], list: [], detail: [], create: [] };
  const rows = opts.rows ?? MOCK_SALARY_ADVANCES;

  await page.route(`**${API}/fetch-employee-utils/**`, async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ pay_periods: MOCK_ADVANCE_PAY_PERIODS }) });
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
        summary: { total_outstanding: '20000.00', next_recovery: '5000.00', total_advanced: '25000.00', total_recovered: '5000.00' },
        active_advances: rows,
        pending_requests: rows,
        history: rows,
      }),
    });
  });

  await page.route(`**${API}/fetch-employee-salary-advance/**`, async (route) => {
    recordRequestHit(hits.list, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(paginated(rows)) });
  });

  await page.route(new RegExp(`${API}/(\\d+)/fetch_advance/`), async (route) => {
    recordRequestHit(hits.detail, route.request());
    if (route.request().url().includes('/999999/')) {
      return route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ error: 'Not found' }) });
    }
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_SALARY_ADVANCES[0]) });
  });

  await page.route(`**${API}/create/**`, async (route) => {
    hits.create.push({ url: route.request().url() });
    await route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify(MOCK_SALARY_ADVANCES[0]) });
  });

  return hits;
}

test.describe('Salary Advance — 02 My Advances (Gold-Standard Dual-Architecture)', () => {
  test('TC-MADV-001: Page displays "My Advances" heading and loads portfolio KPIs [Checklist Cat 1 & 2]', async ({ page }) => {
    await setupSalaryAdvanceMockRoutes(page);
    const hits = await mockMyAdvancesRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /My Advances/i);
    await expect(page.locator('body')).toContainText(/Total Outstanding|Total Advanced/i);
    expect(hits.portfolio.length + hits.list.length).toBeGreaterThan(0);
  });

  test('TC-MADV-002: Request Advance modal opens cleanly, supports keyboard focus, and dismisses without POST [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupSalaryAdvanceMockRoutes(page);
    const hits = await mockMyAdvancesRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /My Advances/i);
    await clickBcToolbarButton(page, /Request.*Advance|Apply|Create|New Advance/i);
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible();
    await assertModalKeyboardAccessibility(page, modal);
    await assertModalDismissesCleanly(page, () => clickBcToolbarButton(page, /Request.*Advance|Apply|Create|New Advance/i));
    expect(hits.create.length).toBe(0);
  });

  test('TC-MADV-003: Switching across Active Advances, Awaiting Approval, and History tabs works cleanly [Checklist Cat 1 & 3]', async ({ page }) => {
    await setupSalaryAdvanceMockRoutes(page);
    await mockMyAdvancesRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    for (const tabName of [/Awaiting Approval/i, /History/i, /My Active Advances/i]) {
      const tab = page.getByRole('tab', { name: tabName }).or(page.getByText(tabName)).first();
      if ((await tab.count()) > 0) {
        await tab.click();
        await page.waitForTimeout(150);
      }
    }
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);
  });

  test('TC-MADV-004: Direct navigation to My Advance Details (/101) loads cleanly [Checklist Cat 1 & 5]', async ({ page }) => {
    await setupSalaryAdvanceMockRoutes(page);
    const hits = await mockMyAdvancesRoutes(page);
    await page.goto(`${ROUTE}/101`, { waitUntil: 'domcontentloaded' });
    await expect.poll(() => hits.detail.length).toBeGreaterThan(0);
    await expect(page.locator('body')).toContainText(/25,000|Medical family emergency/i);
  });

  test('TC-MADV-005: Hard Reload preserves My Advances cleanly [Checklist Cat 3 & 4]', async ({ page }) => {
    await setupSalaryAdvanceMockRoutes(page);
    await mockMyAdvancesRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /My Advances/i);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /My Advances/i);
  });

  test('TC-MADV-006: Zero critical console or runtime errors [Checklist Cat 8]', async ({ page }) => {
    const { consoleErrors } = await setupSalaryAdvanceMockRoutes(page);
    await mockMyAdvancesRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /My Advances/i);
    await assertNoCriticalConsoleErrors(consoleErrors);
  });

  test('TC-MADV-V3-001: Empty portfolio renders clean empty state [Checklist Cat 2 & 6]', async ({ page }) => {
    await setupSalaryAdvanceMockRoutes(page);
    await mockMyAdvancesRoutes(page, { rows: [] });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /My Advances/i);
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);
  });

  test('TC-MADV-V3-002: HTTP 500 fetch and network abort stay crash-free [Checklist Cat 6]', async ({ page }) => {
    await setupSalaryAdvanceMockRoutes(page);
    await mockMyAdvancesRoutes(page, { fetchStatus: 500 });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);

    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await setupSalaryAdvanceMockRoutes(page);
    await mockMyAdvancesRoutes(page, { fetchAbort: true });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' }).catch(() => {});
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);
  });

  test('TC-MADV-V3-003: Loading spinner appears while portfolio is pending [Checklist Cat 6]', async ({ page }) => {
    await setupSalaryAdvanceMockRoutes(page);
    await mockMyAdvancesRoutes(page, { fetchDelayMs: 900 });
    const nav = page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertLoadingIndicatorVisible(page);
    await nav;
    await assertPageHeading(page, /My Advances/i);
  });

  test('TC-MADV-V3-004: Unauthenticated user redirects to /auth/sign-in [Checklist Cat 7]', async ({ browser }) => {
    await assertUnauthenticatedRedirect(browser, ROUTE);
  });

  test('TC-MADV-V3-005: Authenticated user with my-advances view=false sees Access Denied [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedSalaryAdvanceContext(
      browser,
      { 'my-advances': { view: false, create: false } },
      (p) => mockMyAdvancesRoutes(p)
    );
    try {
      await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
      await assertPermissionDenied(page, 'Medical family emergency');
    } finally {
      await context.close();
    }
  });

  test('TC-MADV-V3-006: Read-only user (view=true only) sees portfolio while Request button is hidden [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedSalaryAdvanceContext(
      browser,
      { 'my-advances': { view: true, create: false, update: false, delete: false, submit: false } },
      (p) => mockMyAdvancesRoutes(p)
    );
    try {
      await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
      await assertPageHeading(page, /My Advances/i);
      await expect(page.getByRole('button', { name: /Request.*Advance|Apply/i })).toHaveCount(0);
    } finally {
      await context.close();
    }
  });

  test('TC-MADV-V3-007: Responsive Matrix — Mobile & Tablet (360px to 1024px) zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupSalaryAdvanceMockRoutes(page);
    await mockMyAdvancesRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /My Advances/i);
    for (const vp of [...RESPONSIVE_VIEWPORTS.mobile, ...RESPONSIVE_VIEWPORTS.tablet]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-MADV-V3-008: Responsive Matrix — Laptop (12"-16") & Desktop (FHD-4K) zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupSalaryAdvanceMockRoutes(page);
    await mockMyAdvancesRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /My Advances/i);
    for (const vp of [...RESPONSIVE_VIEWPORTS.laptop, ...RESPONSIVE_VIEWPORTS.desktop]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-MADV-V3-009: Invalid ID (/999999 -> 404) degrades gracefully [Checklist Cat 6]', async ({ page }) => {
    await setupSalaryAdvanceMockRoutes(page);
    await mockMyAdvancesRoutes(page);
    await assertInvalidDetailIdResilience(page, `${ROUTE}/999999`);
  });

  test('TC-MADV-V3-010: Mid-session HTTP 401 expiry degrades gracefully [Checklist Cat 6 & 7]', async ({ page }) => {
    await setupSalaryAdvanceMockRoutes(page);
    await mockMyAdvancesRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertMidSession401Resilience(page, ROUTE, `**${API}/my-portfolio/**`);
  });
});
