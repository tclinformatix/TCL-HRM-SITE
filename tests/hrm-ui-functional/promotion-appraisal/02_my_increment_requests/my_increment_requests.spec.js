/**
 * Promotion & Appraisal — 02 My Salary Increment Requests Gold-Standard Suite (16 Tests)
 * Dual-Architecture: Verified on Old Stable (:3000) & New @/core (:3001).
 */

import { test, expect } from '../../../hrm-shared/network/fixtures';
import {
  MOCK_BC_COMPANIES,
  MOCK_COMPANY_LOCATIONS,
  MOCK_DEPARTMENTS,
  MOCK_DESIGNATIONS,
  MOCK_INCREMENT_REQUESTS,
  paginated,
  recordRequestHit,
  setupPromotionMockRoutes,
  createRestrictedPromotionContext,
  assertPageHeading,
  clickBcToolbarButton,
  clickDetailsAction,
  confirmActionModal,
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
  assertInvalidDetailIdResilience,
  assertMidSession401Resilience,
  RESPONSIVE_VIEWPORTS,
} from '../helpers/promotion_appraisal_test_base';

const ROUTE = '/salary-appraisal/employee-salary-increment-request';
const API = '/api/salary_appraisal/salary-appraisal';

async function mockMyIncrementRoutes(page, opts = {}) {
  const hits = { utils: [], fetch: [], detail: [], create: [], submit: [] };
  const rows = opts.rows ?? MOCK_INCREMENT_REQUESTS;

  await page.route(`**${API}/utils/**`, async (route) => {
    recordRequestHit(hits.utils, route.request());
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        companies: MOCK_BC_COMPANIES,
        locations: { count: MOCK_COMPANY_LOCATIONS.length, next: null, results: MOCK_COMPANY_LOCATIONS },
        departments: { count: MOCK_DEPARTMENTS.length, next: null, results: MOCK_DEPARTMENTS },
        designations: { count: MOCK_DESIGNATIONS.length, next: null, results: MOCK_DESIGNATIONS },
        salary_structures: { count: 1, next: null, results: [{ id: 801, structure_name: 'Grade A' }] },
        statuses: [['DRAFT', 'Draft'], ['PENDING', 'Pending'], ['APPROVED', 'Approved']],
      }),
    });
  });

  await page.route(`**${API}/current-salary/**`, async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ current_salary: '95000.00', designation: 601, salary_structure: 801, working_location: 301, department: 501 }) });
  });

  await page.route(`**${API}/fetch/**`, async (route) => {
    recordRequestHit(hits.fetch, route.request());
    if (opts.fetchDelayMs) await new Promise((r) => setTimeout(r, opts.fetchDelayMs));
    if (opts.fetchAbort) return route.abort('failed');
    if (opts.fetchStatus && opts.fetchStatus !== 200) return route.fulfill({ status: opts.fetchStatus, contentType: 'application/json', body: JSON.stringify({ error: 'Server error' }) });
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(paginated(rows)) });
  });

  await page.route(new RegExp(`${API}/(\\d+)/details/`), async (route) => {
    recordRequestHit(hits.detail, route.request());
    if (route.request().url().includes('/999999/')) return route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ error: 'Not found' }) });
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_INCREMENT_REQUESTS[0]) });
  });

  await page.route(`**${API}/create/**`, async (route) => {
    hits.create.push({ url: route.request().url() });
    await route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify(MOCK_INCREMENT_REQUESTS[0]) });
  });

  await page.route(new RegExp(`${API}/\\d+/submit/`), async (route) => {
    recordRequestHit(hits.submit, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ...MOCK_INCREMENT_REQUESTS[0], status: 'PENDING' }) });
  });

  return hits;
}

test.describe('Promotion & Appraisal — 02 My Salary Increment Requests (Gold-Standard Dual-Architecture)', () => {
  test('TC-MIR2-001: Page displays "My Salary Increment Requests" heading and hits utils & fetch APIs [Checklist Cat 1 & 2]', async ({ page }) => {
    await setupPromotionMockRoutes(page);
    const hits = await mockMyIncrementRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /My Salary Increment Requests/i);
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
    expect(hits.fetch.length).toBeGreaterThan(0);
  });

  test('TC-MIR2-002: Create Request modal opens cleanly, supports keyboard focus, and dismisses without submitting [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupPromotionMockRoutes(page);
    const hits = await mockMyIncrementRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await clickBcToolbarButton(page, /Create|New.*Request|Request Increment/i);
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible();
    await assertModalKeyboardAccessibility(page, modal);
    await assertModalDismissesCleanly(page, () => clickBcToolbarButton(page, /Create|New.*Request|Request Increment/i));
    expect(hits.create.length).toBe(0);
  });

  test('TC-MIR2-003: Table renders single visible table and ordered columns (6 Old / 7 New with Origin) [Checklist Cat 2 & 5]', async ({ page }) => {
    await setupPromotionMockRoutes(page);
    await mockMyIncrementRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertSingleVisibleTable(page);
    await assertTableCardTitle(page, /My Salary Increment Requests|All Records/i);
    await assertBcTableHeaders(
      page,
      ['Employee', 'Current Salary', 'Increment (%)', 'Final Salary', 'Effective Date', 'Status'],
      ['Employee', 'Current Salary', 'Increment (%)', 'Final Salary', 'Effective Date', 'Origin', 'Status']
    );
  });

  test('TC-MIR2-004: Clicking row opens Details (/201), Submit hits POST /201/submit/, and Back returns cleanly [Checklist Cat 1 & 5]', async ({ page }) => {
    await setupPromotionMockRoutes(page);
    const hits = await mockMyIncrementRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await page.locator('table:visible tbody tr').first().locator('td').first().click();
    await expect(page).toHaveURL(/\/employee-salary-increment-request\/201/, { timeout: 10000 });
    await expect.poll(() => hits.detail.length).toBeGreaterThan(0);
    await clickDetailsAction(page, /^Submit$/i);
    await confirmActionModal(page, { confirm: true });
    await expect.poll(() => hits.submit.length).toBe(1);
    await page.getByRole('button', { name: /Back/i }).first().click();
    await expect(page).toHaveURL(/\/employee-salary-increment-request(\?.*)?$/);
  });

  test('TC-MIR2-005: Hard Reload preserves list cleanly [Checklist Cat 3 & 4]', async ({ page }) => {
    await setupPromotionMockRoutes(page);
    await mockMyIncrementRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
  });

  test('TC-MIR2-006: Zero critical console or runtime errors [Checklist Cat 8]', async ({ page }) => {
    const { consoleErrors } = await setupPromotionMockRoutes(page);
    await mockMyIncrementRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
    await assertNoCriticalConsoleErrors(consoleErrors);
  });

  test('TC-MIR2-V3-001: Empty list renders clean empty state [Checklist Cat 2 & 6]', async ({ page }) => {
    await setupPromotionMockRoutes(page);
    await mockMyIncrementRoutes(page, { rows: [] });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /My Salary Increment Requests/i);
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);
  });

  test('TC-MIR2-V3-002: HTTP 500 fetch and network abort stay crash-free [Checklist Cat 6]', async ({ page }) => {
    await setupPromotionMockRoutes(page);
    await mockMyIncrementRoutes(page, { fetchStatus: 500 });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);

    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await setupPromotionMockRoutes(page);
    await mockMyIncrementRoutes(page, { fetchAbort: true });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' }).catch(() => {});
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);
  });

  test('TC-MIR2-V3-003: Loading spinner appears while fetch is pending [Checklist Cat 6]', async ({ page }) => {
    await setupPromotionMockRoutes(page);
    await mockMyIncrementRoutes(page, { fetchDelayMs: 900 });
    const nav = page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertLoadingIndicatorVisible(page);
    await nav;
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
  });

  test('TC-MIR2-V3-004: Unauthenticated user redirects to /auth/sign-in [Checklist Cat 7]', async ({ browser }) => {
    await assertUnauthenticatedRedirect(browser, ROUTE);
  });

  test('TC-MIR2-V3-005: Authenticated user with view=false sees Access Denied [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedPromotionContext(
      browser,
      { 'employee-salary-increment-request': { view: false, create: false } },
      (p) => mockMyIncrementRoutes(p)
    );
    try {
      await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
      await assertPermissionDenied(page, '104500');
    } finally {
      await context.close();
    }
  });

  test('TC-MIR2-V3-006: Read-only user (view=true only) sees list while Create is hidden [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedPromotionContext(
      browser,
      { 'employee-salary-increment-request': { view: true, create: false, update: false, submit: false, cancel: false } },
      (p) => mockMyIncrementRoutes(p)
    );
    try {
      await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
      await expect(page.getByRole('button', { name: /Create|Request Increment/i })).toHaveCount(0);
    } finally {
      await context.close();
    }
  });

  test('TC-MIR2-V3-007: Responsive Matrix — Mobile & Tablet (360px to 1024px) zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupPromotionMockRoutes(page);
    await mockMyIncrementRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
    for (const vp of [...RESPONSIVE_VIEWPORTS.mobile, ...RESPONSIVE_VIEWPORTS.tablet]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-MIR2-V3-008: Responsive Matrix — Laptop (12"-16") & Desktop (FHD-4K) zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupPromotionMockRoutes(page);
    await mockMyIncrementRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
    for (const vp of [...RESPONSIVE_VIEWPORTS.laptop, ...RESPONSIVE_VIEWPORTS.desktop]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-MIR2-V3-009: Invalid ID (/999999 -> 404) degrades gracefully [Checklist Cat 6]', async ({ page }) => {
    await setupPromotionMockRoutes(page);
    await mockMyIncrementRoutes(page);
    await assertInvalidDetailIdResilience(page, `${ROUTE}/999999`);
  });

  test('TC-MIR2-V3-010: Mid-session HTTP 401 expiry degrades gracefully [Checklist Cat 6 & 7]', async ({ page }) => {
    await setupPromotionMockRoutes(page);
    await mockMyIncrementRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertMidSession401Resilience(page, ROUTE, `**${API}/fetch/**`);
  });
});
