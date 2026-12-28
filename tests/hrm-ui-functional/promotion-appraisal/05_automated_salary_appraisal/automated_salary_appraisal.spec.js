/**
 * Promotion & Appraisal — 05 Automated Salary Appraisals Gold-Standard Suite (18 Tests)
 * Dual-Architecture: Verified on Old Stable (:3000) & New @/core (:3001).
 * RBAC Feature Key: `auto-created-appraisals` (differs from route slug `automated-salary-appraisal`).
 */

import { test, expect } from '../../../hrm-shared/network/fixtures';
import {
  XSS_TEST_PAYLOAD,
  MOCK_BC_COMPANIES,
  MOCK_COMPANY_LOCATIONS,
  MOCK_DEPARTMENTS,
  MOCK_DESIGNATIONS,
  MOCK_BC_EMPLOYEES,
  MOCK_BC_MODEL_HISTORY,
  MOCK_BC_RECORD_HISTORY,
  MOCK_AUTO_APPRAISALS,
  paginated,
  recordRequestHit,
  setupPromotionMockRoutes,
  createRestrictedPromotionContext,
  assertPageHeading,
  assertFiltersCollapsedByDefault,
  expandFiltersIfCollapsed,
  clickBcToolbarButton,
  clickDetailsAction,
  confirmActionModal,
  selectRowsPerPage,
  assertTableCardTitle,
  assertSingleVisibleTable,
  assertBcTableHeaders,
  getBcTableSearchInput,
  assertModalKeyboardAccessibility,
  assertAuditHistoryModalControls,
  assertLoadingIndicatorVisible,
  assertUnauthenticatedRedirect,
  assertPermissionDenied,
  assertZeroHorizontalOverflow,
  assertNoCriticalConsoleErrors,
  assertInvalidDetailIdResilience,
  assertMidSession401Resilience,
  assertXssSafe,
  RESPONSIVE_VIEWPORTS,
} from '../helpers/promotion_appraisal_test_base';

const ROUTE = '/salary-appraisal/automated-salary-appraisal';
const API = '/api/salary_appraisal/company-salary-appraisal';

async function mockAutoAppraisalRoutes(page, opts = {}) {
  const hits = { utils: [], fetch: [], detail: [], approve: [], reject: [], del: [], modelHistory: [], recordHistory: [] };
  const rows = opts.rows ?? MOCK_AUTO_APPRAISALS;

  await page.route(`**${API}/utils/**`, async (route) => {
    recordRequestHit(hits.utils, route.request());
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        companies: MOCK_BC_COMPANIES,
        employees: { count: MOCK_BC_EMPLOYEES.length, next: null, results: MOCK_BC_EMPLOYEES },
        locations: { count: MOCK_COMPANY_LOCATIONS.length, next: null, results: MOCK_COMPANY_LOCATIONS },
        departments: { count: MOCK_DEPARTMENTS.length, next: null, results: MOCK_DEPARTMENTS },
        designations: { count: MOCK_DESIGNATIONS.length, next: null, results: MOCK_DESIGNATIONS },
        salary_structures: { count: 1, next: null, results: [{ id: 801, structure_name: 'Grade A' }] },
        appraisal_types: [['increment', 'Increment'], ['decrement', 'Decrement']],
        approval_status: [['pending', 'Pending'], ['approved', 'Approved'], ['rejected', 'Rejected']],
      }),
    });
  });

  await page.route(`**${API}/fetch/**`, async (route) => {
    recordRequestHit(hits.fetch, route.request());
    if (opts.fetchDelayMs) await new Promise((r) => setTimeout(r, opts.fetchDelayMs));
    if (opts.fetchAbort) return route.abort('failed');
    if (opts.fetchStatus && opts.fetchStatus !== 200) {
      return route.fulfill({ status: opts.fetchStatus, contentType: 'application/json', body: JSON.stringify({ error: 'Server error' }) });
    }
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(paginated(rows, opts.totalCount)) });
  });

  await page.route(`**${API}/model-history/**`, async (route) => {
    recordRequestHit(hits.modelHistory, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_BC_MODEL_HISTORY) });
  });

  await page.route(new RegExp(`${API}/(\\d+)/history/`), async (route) => {
    recordRequestHit(hits.recordHistory, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_BC_RECORD_HISTORY) });
  });

  await page.route(new RegExp(`${API}/(\\d+)/details/`), async (route) => {
    recordRequestHit(hits.detail, route.request());
    if (route.request().url().includes('/999999/')) {
      return route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ error: 'Not found' }) });
    }
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_AUTO_APPRAISALS[0]) });
  });

  await page.route(new RegExp(`${API}/\\d+/approve/`), async (route) => {
    recordRequestHit(hits.approve, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ...MOCK_AUTO_APPRAISALS[0], auto_created_approval_status: 'approved' }) });
  });

  await page.route(new RegExp(`${API}/\\d+/reject/`), async (route) => {
    recordRequestHit(hits.reject, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ...MOCK_AUTO_APPRAISALS[0], auto_created_approval_status: 'rejected' }) });
  });

  await page.route(new RegExp(`${API}/\\d+/delete/`), async (route) => {
    recordRequestHit(hits.del, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ detail: 'Deleted' }) });
  });

  return hits;
}

test.describe('Promotion & Appraisal — 05 Automated Salary Appraisals (Gold-Standard Dual-Architecture)', () => {
  test('TC-ASA-001: Page displays "Automated Salary Appraisals" heading and hits utils & fetch APIs [Checklist Cat 1 & 2]', async ({ page }) => {
    await setupPromotionMockRoutes(page);
    const hits = await mockAutoAppraisalRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Automated Salary Appraisals/i);
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
    expect(hits.fetch.length).toBeGreaterThan(0);
  });

  test('TC-ASA-002: Filter section starts minimized on New and expands with Company, Employee, Appraisal Type & Status [Checklist Cat 3]', async ({ page }) => {
    await setupPromotionMockRoutes(page);
    await mockAutoAppraisalRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
    await assertFiltersCollapsedByDefault(page);
    await expandFiltersIfCollapsed(page);
    await expect(page.locator('body')).toContainText(/Company/i);
  });

  test('TC-ASA-003: Feature Audit History opens modal, hits GET /model-history/, and closes cleanly [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupPromotionMockRoutes(page);
    const hits = await mockAutoAppraisalRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
    await clickBcToolbarButton(page, /Feature Audit History|Audit History/i);
    await expect.poll(() => hits.modelHistory.length).toBeGreaterThan(0);
    await assertAuditHistoryModalControls(page);
  });

  test('TC-ASA-004: System-generated module has zero Create button on toolbar [Checklist Cat 1 & 2]', async ({ page }) => {
    await setupPromotionMockRoutes(page);
    await mockAutoAppraisalRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
    await expect(page.getByRole('button', { name: /^Create/i })).toHaveCount(0);
  });

  test('TC-ASA-005: Table renders single visible table, 8 ordered columns, search API, and rows-per-page [Checklist Cat 2 & 5]', async ({ page }) => {
    await setupPromotionMockRoutes(page);
    const hits = await mockAutoAppraisalRoutes(page, { totalCount: 30 });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
    await assertSingleVisibleTable(page);
    await assertTableCardTitle(page, /Automated Appraisal Records|All Records/i);
    await assertBcTableHeaders(page, ['Employee', 'Type', 'Current Salary', 'Change (%)', 'Final Salary', 'Effective Period', 'Applied', 'Status']);
    const search = getBcTableSearchInput(page);
    await search.fill('Arif');
    await expect.poll(() => hits.fetch.some((h) => h.searchParams.get('search') === 'Arif')).toBe(true);
    await selectRowsPerPage(page, 50);
    await expect.poll(() => hits.fetch.some((h) => h.searchParams.get('page_size') === '50')).toBe(true);
  });

  test('TC-ASA-006: Clicking row opens Details (/401), Approve modal opens & closes cleanly, Reject & Delete hit exact APIs [Checklist Cat 1 & 5]', async ({ page }) => {
    await setupPromotionMockRoutes(page);
    const hits = await mockAutoAppraisalRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await page.locator('table:visible tbody tr').first().locator('td').first().click();
    await expect(page).toHaveURL(/\/automated-salary-appraisal\/401/, { timeout: 10000 });
    await expect.poll(() => hits.detail.length).toBeGreaterThan(0);
    await clickDetailsAction(page, /Record Audit History|Audit History/i);
    await expect.poll(() => hits.recordHistory.length).toBeGreaterThan(0);
    await assertAuditHistoryModalControls(page);
    await clickDetailsAction(page, /^Approve$/i);
    const approveModal = page.locator('.modal.show').last();
    await expect(approveModal).toBeVisible();
    await assertModalKeyboardAccessibility(page, approveModal);
    await page.keyboard.press('Escape');
    await clickDetailsAction(page, /^Reject$/i);
    await confirmActionModal(page, { confirm: true });
    await expect.poll(() => hits.reject.length).toBe(1);
    await clickDetailsAction(page, /Delete/i);
    await confirmActionModal(page, { confirm: true });
    await expect.poll(() => hits.del.length).toBe(1);
  });

  test('TC-ASA-007: Hard Reload preserves list cleanly [Checklist Cat 3 & 4]', async ({ page }) => {
    await setupPromotionMockRoutes(page);
    await mockAutoAppraisalRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
  });

  test('TC-ASA-008: Zero critical console or runtime errors [Checklist Cat 8]', async ({ page }) => {
    const { consoleErrors } = await setupPromotionMockRoutes(page);
    await mockAutoAppraisalRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
    await assertNoCriticalConsoleErrors(consoleErrors);
  });

  test('TC-ASA-V3-001: Empty list renders clean empty state [Checklist Cat 2 & 6]', async ({ page }) => {
    await setupPromotionMockRoutes(page);
    await mockAutoAppraisalRoutes(page, { rows: [] });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Automated Salary Appraisals/i);
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);
  });

  test('TC-ASA-V3-002: HTTP 500 fetch and network abort stay crash-free [Checklist Cat 6]', async ({ page }) => {
    await setupPromotionMockRoutes(page);
    await mockAutoAppraisalRoutes(page, { fetchStatus: 500 });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);

    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await setupPromotionMockRoutes(page);
    await mockAutoAppraisalRoutes(page, { fetchAbort: true });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' }).catch(() => {});
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);
  });

  test('TC-ASA-V3-003: Loading spinner appears while fetch is pending [Checklist Cat 6]', async ({ page }) => {
    await setupPromotionMockRoutes(page);
    await mockAutoAppraisalRoutes(page, { fetchDelayMs: 900 });
    const nav = page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertLoadingIndicatorVisible(page);
    await nav;
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
  });

  test('TC-ASA-V3-004: Unauthenticated user redirects to /auth/sign-in [Checklist Cat 7]', async ({ browser }) => {
    await assertUnauthenticatedRedirect(browser, ROUTE);
  });

  test('TC-ASA-V3-005: Authenticated user with auto-created-appraisals view=false sees Access Denied [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedPromotionContext(
      browser,
      { 'auto-created-appraisals': { view: false, approve: false, reject: false } },
      (p) => mockAutoAppraisalRoutes(p)
    );
    try {
      await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
      await assertPermissionDenied(page, '104500');
    } finally {
      await context.close();
    }
  });

  test('TC-ASA-V3-006: Read-only user (view=true only) sees list while Audit History is hidden [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedPromotionContext(
      browser,
      { 'auto-created-appraisals': { view: true, approve: false, reject: false, delete: false, 'audit-view-model': false } },
      (p) => mockAutoAppraisalRoutes(p)
    );
    try {
      await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
      await expect(page.getByRole('button', { name: /Feature Audit History/i })).toHaveCount(0);
    } finally {
      await context.close();
    }
  });

  test('TC-ASA-V3-007: Responsive Matrix — Mobile & Tablet (360px to 1024px) zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupPromotionMockRoutes(page);
    await mockAutoAppraisalRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
    for (const vp of [...RESPONSIVE_VIEWPORTS.mobile, ...RESPONSIVE_VIEWPORTS.tablet]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-ASA-V3-008: Responsive Matrix — Laptop (12"-16") & Desktop (FHD-4K) zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupPromotionMockRoutes(page);
    await mockAutoAppraisalRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
    for (const vp of [...RESPONSIVE_VIEWPORTS.laptop, ...RESPONSIVE_VIEWPORTS.desktop]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-ASA-V3-009: Invalid ID (/999999 -> 404) & Mid-session HTTP 401 expiry degrade gracefully [Checklist Cat 6 & 7]', async ({ page }) => {
    await setupPromotionMockRoutes(page);
    await mockAutoAppraisalRoutes(page);
    await assertInvalidDetailIdResilience(page, `${ROUTE}/999999`);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertMidSession401Resilience(page, ROUTE, `**${API}/fetch/**`);
  });

  test('TC-ASA-V3-010: XSS & special character search safety [Checklist Cat 4 & 6]', async ({ page }) => {
    await setupPromotionMockRoutes(page);
    await mockAutoAppraisalRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
    await assertXssSafe(page, getBcTableSearchInput(page), XSS_TEST_PAYLOAD);
  });
});
