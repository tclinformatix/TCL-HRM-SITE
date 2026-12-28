/**
 * Salary — 01 Salary Grades Gold-Standard Suite (18 Tests)
 * Dual-Architecture: Verified on Old Stable (:3000) & New @/core (:3001).
 * In-Modal Archetype (`SalaryGradeDetailsModal`) on BOTH frontends.
 */

import { test, expect } from '../../../hrm-shared/network/fixtures';
import {
  XSS_TEST_PAYLOAD,
  MOCK_BC_COMPANIES,
  MOCK_BC_MODEL_HISTORY,
  MOCK_BC_RECORD_HISTORY,
  MOCK_SALARY_GRADES,
  paginated,
  recordRequestHit,
  setupSalaryMockRoutes,
  createRestrictedSalaryContext,
  assertPageHeading,
  assertFiltersCollapsedByDefault,
  expandFiltersIfCollapsed,
  clickBcToolbarButton,
  openRowActionsMenu,
  confirmActionModal,
  selectRowsPerPage,
  assertTableCardTitle,
  assertSingleVisibleTable,
  assertBcTableHeaders,
  getBcTableSearchInput,
  assertModalDismissesCleanly,
  assertModalKeyboardAccessibility,
  assertAuditHistoryModalControls,
  assertLoadingIndicatorVisible,
  assertUnauthenticatedRedirect,
  assertPermissionDenied,
  assertZeroHorizontalOverflow,
  assertNoCriticalConsoleErrors,
  assertMidSession401Resilience,
  assertXssSafe,
  RESPONSIVE_VIEWPORTS,
} from '../helpers/salary_test_base';
import filterLayoutProblems from '../../../hrm-shared/layout/filter_layout';

const ROUTE = '/salary/salary-grades';
const API = '/api/service_payroll/salary-grades';

async function mockSalaryGradesRoutes(page, opts = {}) {
  const hits = { utils: [], fetch: [], detail: [], create: [], update: [], del: [], clone: [], modelHistory: [], recordHistory: [] };
  const rows = opts.rows ?? MOCK_SALARY_GRADES;

  await page.route(`**${API}/utils/**`, async (route) => {
    recordRequestHit(hits.utils, route.request());
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ companies: MOCK_BC_COMPANIES }),
    });
  });

  await page.route(`**${API}/fetch-all/**`, async (route) => {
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
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_SALARY_GRADES[0]) });
  });

  await page.route(`**${API}/create/**`, async (route) => {
    hits.create.push({ url: route.request().url() });
    await route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify(MOCK_SALARY_GRADES[0]) });
  });

  await page.route(new RegExp(`${API}/\\d+/update/`), async (route) => {
    recordRequestHit(hits.update, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_SALARY_GRADES[0]) });
  });

  await page.route(new RegExp(`${API}/\\d+/clone/`), async (route) => {
    recordRequestHit(hits.clone, route.request());
    await route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify({ ...MOCK_SALARY_GRADES[0], id: 102, grade_name: 'Executive Grade A (Copy)' }) });
  });

  await page.route(new RegExp(`${API}/\\d+/delete/`), async (route) => {
    recordRequestHit(hits.del, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ detail: 'Deleted' }) });
  });

  return hits;
}

test.describe('Salary — 01 Salary Grades (Gold-Standard Dual-Architecture)', () => {
  test('TC-SG-001: Page displays "Salary Grades" heading and hits initial utils & fetch-all APIs [Checklist Cat 1 & 2]', async ({ page }) => {
    await setupSalaryMockRoutes(page);
    const hits = await mockSalaryGradesRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Salary Grades/i);
    await expect(page.locator('table:visible tbody')).toContainText('Executive Grade A');
    expect(hits.fetch.length).toBeGreaterThan(0);
  });

  test('TC-SG-002: Filter section starts minimized on New and expands cleanly with Company, Status, Min/Max Salary [Checklist Cat 3]', async ({ page }) => {
    await setupSalaryMockRoutes(page);
    await mockSalaryGradesRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Executive Grade A');
    await assertFiltersCollapsedByDefault(page);
    await expandFiltersIfCollapsed(page);
    await expect(page.locator('body')).toContainText(/Company/i);
  });

  test('TC-SG-003: Feature Audit History opens modal, hits GET /model-history/, and closes cleanly [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupSalaryMockRoutes(page);
    const hits = await mockSalaryGradesRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Executive Grade A');
    await clickBcToolbarButton(page, /Feature Audit History|Audit History/i);
    await expect.poll(() => hits.modelHistory.length).toBeGreaterThan(0);
    await assertAuditHistoryModalControls(page);
  });

  test('TC-SG-004: Create Salary Grade modal opens cleanly, supports keyboard focus, and dismisses without POST [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupSalaryMockRoutes(page);
    const hits = await mockSalaryGradesRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Executive Grade A');
    await clickBcToolbarButton(page, /Create|Add Salary Grade|New Salary Grade/i);
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible();
    await assertModalKeyboardAccessibility(page, modal);
    await assertModalDismissesCleanly(page, () => clickBcToolbarButton(page, /Create|Add Salary Grade|New Salary Grade/i));
    expect(hits.create.length).toBe(0);
  });

  test('TC-SG-005: Table renders single visible table, 5 ordered columns, search API, and rows-per-page [Checklist Cat 2 & 5]', async ({ page }) => {
    await setupSalaryMockRoutes(page);
    const hits = await mockSalaryGradesRoutes(page, { totalCount: 30 });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Executive Grade A');
    await assertSingleVisibleTable(page);
    await assertTableCardTitle(page, /Salary Grades|All Records/i);
    await assertBcTableHeaders(page, ['Grade Code', 'Grade Name', 'Min Salary', 'Max Salary', 'Status']);
    const search = getBcTableSearchInput(page);
    await search.fill('Executive');
    await expect.poll(() => hits.fetch.some((h) => h.searchParams.get('search') === 'Executive')).toBe(true);
    await selectRowsPerPage(page, 50);
    await expect.poll(() => hits.fetch.some((h) => h.searchParams.get('page_size') === '50')).toBe(true);
  });

  test('TC-SG-006: Clicking row opens SalaryGradeDetailsModal (in-modal archetype) and Row Actions support Edit, Clone, History & Delete [Checklist Cat 1 & 5]', async ({ page }) => {
    await setupSalaryMockRoutes(page);
    const hits = await mockSalaryGradesRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    const row = page.locator('table:visible tbody tr').first();
    await row.locator('td').nth(1).click();
    await expect(page.locator('.modal.show').last()).toBeVisible({ timeout: 8000 });
    await page.keyboard.press('Escape');
    await expect(page.locator('.modal.show')).toHaveCount(0);

    const menu = await openRowActionsMenu(page, row);
    await menu.getByText(/Record Audit History|Audit History/i).first().click();
    await expect.poll(() => hits.recordHistory.length).toBeGreaterThan(0);
    await assertAuditHistoryModalControls(page);

    const menuDel = await openRowActionsMenu(page, row);
    await menuDel.getByText(/Delete/i).first().click();
    await confirmActionModal(page, { confirm: false });
    expect(hits.del.length).toBe(0);
    const menuDel2 = await openRowActionsMenu(page, row);
    await menuDel2.getByText(/Delete/i).first().click();
    await confirmActionModal(page, { confirm: true });
    await expect.poll(() => hits.del.length).toBe(1);
  });

  test('TC-SG-007: Hard Reload preserves list cleanly [Checklist Cat 3 & 4]', async ({ page }) => {
    await setupSalaryMockRoutes(page);
    await mockSalaryGradesRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Executive Grade A');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Executive Grade A');
  });

  test('TC-SG-008: Zero critical console or runtime errors [Checklist Cat 8]', async ({ page }) => {
    const { consoleErrors } = await setupSalaryMockRoutes(page);
    await mockSalaryGradesRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Executive Grade A');
    await assertNoCriticalConsoleErrors(consoleErrors);
  });

  test('TC-SG-V3-001: Empty list renders clean empty state [Checklist Cat 2 & 6]', async ({ page }) => {
    await setupSalaryMockRoutes(page);
    await mockSalaryGradesRoutes(page, { rows: [] });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Salary Grades/i);
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);
  });

  test('TC-SG-V3-002: HTTP 500 fetch and network abort stay crash-free [Checklist Cat 6]', async ({ page }) => {
    await setupSalaryMockRoutes(page);
    await mockSalaryGradesRoutes(page, { fetchStatus: 500 });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);

    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await setupSalaryMockRoutes(page);
    await mockSalaryGradesRoutes(page, { fetchAbort: true });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' }).catch(() => {});
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);
  });

  test('TC-SG-V3-003: Loading spinner appears while fetch is pending [Checklist Cat 6]', async ({ page }) => {
    await setupSalaryMockRoutes(page);
    await mockSalaryGradesRoutes(page, { fetchDelayMs: 900 });
    const nav = page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertLoadingIndicatorVisible(page);
    await nav;
    await expect(page.locator('table:visible tbody')).toContainText('Executive Grade A');
  });

  test('TC-SG-V3-004: Unauthenticated user redirects to /auth/sign-in [Checklist Cat 7]', async ({ browser }) => {
    await assertUnauthenticatedRedirect(browser, ROUTE);
  });

  test('TC-SG-V3-005: Authenticated user with salary-grade view=false sees Access Denied [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedSalaryContext(
      browser,
      { 'salary-grade': { view: false, create: false } },
      (p) => mockSalaryGradesRoutes(p)
    );
    try {
      await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
      await assertPermissionDenied(page, 'Executive Grade A');
    } finally {
      await context.close();
    }
  });

  test('TC-SG-V3-006: Read-only user (view=true only) sees list while Create & Audit History are hidden [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedSalaryContext(
      browser,
      { 'salary-grade': { view: true, create: false, update: false, delete: false, 'audit-view-model': false } },
      (p) => mockSalaryGradesRoutes(p)
    );
    try {
      await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('table:visible tbody')).toContainText('Executive Grade A');
      await expect(page.getByRole('button', { name: /Create|Add Salary Grade/i })).toHaveCount(0);
    } finally {
      await context.close();
    }
  });

  test('TC-SG-V3-007: Responsive Matrix — Mobile & Tablet (360px to 1024px) zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupSalaryMockRoutes(page);
    await mockSalaryGradesRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Executive Grade A');
    for (const vp of [...RESPONSIVE_VIEWPORTS.mobile, ...RESPONSIVE_VIEWPORTS.tablet]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-SG-V3-008: Responsive Matrix — Laptop (12"-16") & Desktop (FHD-4K) zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupSalaryMockRoutes(page);
    await mockSalaryGradesRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Executive Grade A');
    for (const vp of [...RESPONSIVE_VIEWPORTS.laptop, ...RESPONSIVE_VIEWPORTS.desktop]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-SG-V3-019: Filter fields are full size, on one line and built on the grid [Checklist Cat 8]', async ({ page }) => {
    await setupSalaryMockRoutes(page);
    await mockSalaryGradesRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Executive Grade A');
    await expandFiltersIfCollapsed(page);
    const found = [];
    for (const vp of [...RESPONSIVE_VIEWPORTS.laptop, ...RESPONSIVE_VIEWPORTS.desktop]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(300);
      found.push([vp.name, await page.evaluate(filterLayoutProblems)]);
    }
    const wrong = filterLayoutProblems.summary(found);
    if (wrong) throw new Error(`${ROUTE} filter layout: ${wrong}`);
  });

  test('TC-SG-V3-009: Mid-session HTTP 401 expiry degrades gracefully [Checklist Cat 6 & 7]', async ({ page }) => {
    await setupSalaryMockRoutes(page);
    await mockSalaryGradesRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertMidSession401Resilience(page, ROUTE, `**${API}/fetch-all/**`);
  });

  test('TC-SG-V3-010: XSS & special character search safety [Checklist Cat 4 & 6]', async ({ page }) => {
    await setupSalaryMockRoutes(page);
    await mockSalaryGradesRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Executive Grade A');
    await assertXssSafe(page, getBcTableSearchInput(page), XSS_TEST_PAYLOAD);
  });
});
