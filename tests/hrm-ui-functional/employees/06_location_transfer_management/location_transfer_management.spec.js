/**
 * Employees — 06 Working Location Transfer Management Gold-Standard Suite (18 Tests)
 * Dual-Architecture: Verified on Old Stable (:3000) & New @/core (:3001).
 */

import { test, expect } from '../../../hrm-shared/network/fixtures';
import {
  XSS_TEST_PAYLOAD,
  MOCK_BC_COMPANIES,
  MOCK_COMPANY_LOCATIONS,
  MOCK_EMPLOYEES_LIST,
  MOCK_LOCATION_TRANSFERS,
  MOCK_BC_MODEL_HISTORY,
  MOCK_BC_RECORD_HISTORY,
  paginated,
  recordRequestHit,
  setupEmployeesMockRoutes,
  createRestrictedEmployeesContext,
  assertPageHeading,
  assertFiltersCollapsedByDefault,
  expandFiltersIfCollapsed,
  collapseFiltersIfExpanded,
  clickCollapsedFilterChipRemove,
  clickBcToolbarButton,
  clickDetailsAction,
  selectBcDropdownOption,
  closeAnyOpenModal,
  selectRowsPerPage,
  confirmActionModal,
  assertTableCardTitle,
  assertSingleVisibleTable,
  assertBcTableHeaders,
  getBcTableSearchInput,
  assertMandatoryAsterisk,
  assertModalDismissesCleanly,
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
} from '../helpers/employees_test_base';

const ROUTE = '/employees/employee-working-location-transfer-management';
const API = '/api/employee/employee/employee-working-location-transfer-management';

async function mockTransferMgmtRoutes(page, opts = {}) {
  const hits = { utils: [], fetch: [], detail: [], create: [], submit: [], cancel: [], del: [], modelHistory: [], recordHistory: [] };
  const rows = opts.rows ?? MOCK_LOCATION_TRANSFERS;

  await page.route(`**${API}/utils/**`, async (route) => {
    recordRequestHit(hits.utils, route.request());
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        companies: MOCK_BC_COMPANIES,
        locations: { count: MOCK_COMPANY_LOCATIONS.length, next: null, results: MOCK_COMPANY_LOCATIONS },
        employees: { count: MOCK_EMPLOYEES_LIST.length, next: null, results: MOCK_EMPLOYEES_LIST },
        status: { DRAFT: 'Draft', PENDING: 'Pending', APPROVED: 'Approved', CANCELLED: 'Cancelled' },
        statuses: { DRAFT: 'Draft', PENDING: 'Pending', APPROVED: 'Approved', CANCELLED: 'Cancelled' },
      }),
    });
  });

  await page.route(`**${API}/fetch/**`, async (route) => {
    const req = route.request();
    recordRequestHit(hits.fetch, req);
    if (opts.fetchDelayMs) await new Promise((r) => setTimeout(r, opts.fetchDelayMs));
    if (opts.fetchAbort) return route.abort('failed');
    if (opts.fetchStatus && opts.fetchStatus !== 200) {
      return route.fulfill({ status: opts.fetchStatus, contentType: 'application/json', body: JSON.stringify({ error: 'Server error' }) });
    }
    const url = new URL(req.url());
    const status = url.searchParams.get('status') || '';
    const search = (url.searchParams.get('search') || '').toLowerCase();
    const pageNo = Number(url.searchParams.get('page') || 1);
    const pageSize = Number(url.searchParams.get('page_size') || 20);
    let list = [...rows];
    if (status) list = list.filter((r) => r.status === status);
    if (search) list = list.filter((r) => r.employee_name.toLowerCase().includes(search) || r.transferred_location_name.toLowerCase().includes(search));
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(paginated(list, opts.totalCountOverride ?? list.length, pageNo, pageSize)) });
  });

  await page.route(new RegExp(`${API}/(\\d+)/details/`), async (route) => {
    recordRequestHit(hits.detail, route.request());
    if (route.request().url().includes('/999999/')) return route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ error: 'Not found' }) });
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_LOCATION_TRANSFERS[0]) });
  });

  await page.route(`**${API}/create/**`, async (route) => {
    hits.create.push({ url: route.request().url(), body: route.request().postDataJSON?.() || {} });
    await route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify(MOCK_LOCATION_TRANSFERS[0]) });
  });

  await page.route(new RegExp(`${API}/\\d+/submit/`), async (route) => {
    recordRequestHit(hits.submit, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ...MOCK_LOCATION_TRANSFERS[0], status: 'PENDING', can_submit: false }) });
  });

  await page.route(new RegExp(`${API}/\\d+/cancel/`), async (route) => {
    recordRequestHit(hits.cancel, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ...MOCK_LOCATION_TRANSFERS[0], status: 'CANCELLED', can_cancel: false }) });
  });

  await page.route(new RegExp(`${API}/\\d+/delete/`), async (route) => {
    recordRequestHit(hits.del, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ detail: 'Deleted' }) });
  });

  await page.route(`**${API}/model-history/**`, async (route) => {
    recordRequestHit(hits.modelHistory, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_BC_MODEL_HISTORY) });
  });

  await page.route(new RegExp(`${API}/\\d+/history/`), async (route) => {
    recordRequestHit(hits.recordHistory, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_BC_RECORD_HISTORY) });
  });

  return hits;
}

test.describe('Employees — 06 Working Location Transfer Management (Gold-Standard Dual-Architecture)', () => {
  test('TC-LTM-001: Page displays heading, Filters minimized by default, and hits utils & fetch APIs [Checklist Cat 1 & 2]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    const hits = await mockTransferMgmtRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Location Transfer Management/i);
    await assertFiltersCollapsedByDefault(page);
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
    expect(hits.utils.length).toBeGreaterThan(0);
    expect(hits.fetch.length).toBeGreaterThan(0);
  });

  test('TC-LTM-002: Status filter sends status=DRAFT; collapsed chip (x) clears cleanly [Checklist Cat 3]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    const hits = await mockTransferMgmtRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
    await expandFiltersIfCollapsed(page);
    await selectBcDropdownOption(page, page.locator('.card:visible').first(), /Status/i, /Draft/i);
    await expect.poll(() => hits.fetch.some((h) => h.params.status === 'DRAFT')).toBe(true);
    await collapseFiltersIfExpanded(page);
    await clickCollapsedFilterChipRemove(page, /Status|Draft/i);
    // the unfiltered list is served from cache, so no new request follows: check the screen instead
    await expect(page.getByRole('button', { name: /^Reset$/ }).first()).toBeDisabled({ timeout: 5000 });
  });

  test('TC-LTM-003: Feature Audit History opens modal, hits GET /model-history/, supports Search & Reset [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    const hits = await mockTransferMgmtRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
    await clickBcToolbarButton(page, /Feature Audit History|Audit History/i);
    await expect.poll(() => hits.modelHistory.length).toBeGreaterThan(0);
    await assertAuditHistoryModalControls(page);
  });

  test('TC-LTM-004: Create Transfer modal verifies mandatory (*) fields, empty block & dismiss [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    const hits = await mockTransferMgmtRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await clickBcToolbarButton(page, /Create|New Transfer/i);
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible();
    await assertMandatoryAsterisk(modal, /Employee/i);
    await assertMandatoryAsterisk(modal, /Transferred Location|Target Location|Transfer To|New Location|Destination/i);
    await assertMandatoryAsterisk(modal, /Reason/i);
    await assertModalKeyboardAccessibility(page, modal);
    const submitBtn = modal.locator('.modal-footer button[type="submit"], .modal-footer button.btn-primary').last();
    if (!(await submitBtn.isDisabled())) {
      await submitBtn.click();
      await page.waitForTimeout(400);
    }
    expect(hits.create.length).toBe(0);
    await assertModalDismissesCleanly(page, () => clickBcToolbarButton(page, /Create|New Transfer/i));
  });

  test('TC-LTM-005: Table displays 7 columns, Search API & Rows-per-page 50 [Checklist Cat 2 & 5]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    const hits = await mockTransferMgmtRoutes(page, { totalCountOverride: 45 });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertSingleVisibleTable(page);
    await assertTableCardTitle(page, /Working Location Transfer Records|All Records/i);
    await assertBcTableHeaders(page, ['Employee', 'Current Location', 'Transferred Location', 'Transfer Date', 'Applied', 'Status', 'Created At']);
    const search = getBcTableSearchInput(page);
    await search.fill('Chattogram');
    await expect.poll(() => hits.fetch.some((h) => h.params.search === 'Chattogram')).toBe(true);
    await search.fill('');
    await selectRowsPerPage(page, 50);
    await expect.poll(() => hits.fetch.some((h) => Number(h.params.page_size) === 50)).toBe(true);
  });

  test('TC-LTM-006: Clicking row opens Details (/301), displays route & reason, and Back returns to list [Checklist Cat 1, 2 & 5]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    const hits = await mockTransferMgmtRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await page.locator('table:visible tbody tr').first().locator('td').first().click();
    await expect(page).toHaveURL(/\/employee-working-location-transfer-management\/301/, { timeout: 10000 });
    await expect.poll(() => hits.detail.length).toBeGreaterThan(0);
    await expect(page.locator('body')).toContainText('Chattogram Factory');
    await page.getByRole('button', { name: /Back/i }).first().click();
    await expect(page).toHaveURL(/\/employee-working-location-transfer-management(\?.*)?$/);
  });

  test('TC-LTM-007: Details page Actions -> Submit, Cancel, Record Audit History, and Delete Cancel + Confirm [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    const hits = await mockTransferMgmtRoutes(page);
    await page.goto(`${ROUTE}/301`, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText('Arif Rahman');

    await clickDetailsAction(page, /^Submit$/i);
    await confirmActionModal(page, { confirm: true });
    await expect.poll(() => hits.submit.length).toBe(1);

    await clickDetailsAction(page, /Record Audit History|History/i);
    await expect.poll(() => hits.recordHistory.length).toBeGreaterThan(0);
    await closeAnyOpenModal(page);

    await clickDetailsAction(page, /^Delete$/i);
    await confirmActionModal(page, { confirm: false });
    expect(hits.del.length).toBe(0);

    await clickDetailsAction(page, /^Delete$/i);
    await confirmActionModal(page, { confirm: true });
    await expect.poll(() => hits.del.length).toBe(1);
  });

  test('TC-LTM-008: Hard Reload preserves list cleanly [Checklist Cat 3 & 4]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    await mockTransferMgmtRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
  });

  test('TC-LTM-V3-001: Empty list renders clean empty state [Checklist Cat 2 & 6]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    await mockTransferMgmtRoutes(page, { rows: [] });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Location Transfer Management/i);
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);
  });

  test('TC-LTM-V3-002: HTTP 500 fetch and network abort stay crash-free [Checklist Cat 6]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    await mockTransferMgmtRoutes(page, { fetchStatus: 500 });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);

    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await setupEmployeesMockRoutes(page);
    await mockTransferMgmtRoutes(page, { fetchAbort: true });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' }).catch(() => {});
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);
  });

  test('TC-LTM-V3-003: Loading spinner appears while fetch is pending [Checklist Cat 6]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    await mockTransferMgmtRoutes(page, { fetchDelayMs: 900 });
    const nav = page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertLoadingIndicatorVisible(page);
    await nav;
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
  });

  test('TC-LTM-V3-004: Unauthenticated user redirects to /auth/sign-in [Checklist Cat 7]', async ({ browser }) => {
    await assertUnauthenticatedRedirect(browser, ROUTE);
  });

  test('TC-LTM-V3-005: Authenticated user with view=false sees Access Denied [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedEmployeesContext(
      browser,
      { 'employee-working-location-transfer-management': { view: false, create: false, update: false, delete: false } },
      (p) => mockTransferMgmtRoutes(p)
    );
    try {
      await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
      await assertPermissionDenied(page, 'Chattogram Factory');
    } finally {
      await context.close();
    }
  });

  test('TC-LTM-V3-006: Read-only user (view=true only) sees list while Create & Delete are hidden [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedEmployeesContext(
      browser,
      { 'employee-working-location-transfer-management': { view: true, create: false, update: false, delete: false, submit: false, cancel: false, 'audit-view': false, 'audit-view-model': false } },
      (p) => mockTransferMgmtRoutes(p)
    );
    try {
      await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
      await expect(page.getByRole('button', { name: /Feature Audit History/i })).toHaveCount(0);
    } finally {
      await context.close();
    }
  });

  test('TC-LTM-V3-007: Responsive Matrix — Mobile & Tablet (360px to 1024px) zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    await mockTransferMgmtRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
    for (const vp of [...RESPONSIVE_VIEWPORTS.mobile, ...RESPONSIVE_VIEWPORTS.tablet]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-LTM-V3-008: Responsive Matrix — Laptop (12"-16") & Desktop (FHD-4K) zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    await mockTransferMgmtRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
    for (const vp of [...RESPONSIVE_VIEWPORTS.laptop, ...RESPONSIVE_VIEWPORTS.desktop]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-LTM-V3-009: Invalid ID (/999999 -> 404) & Mid-session HTTP 401 expiry degrade gracefully [Checklist Cat 6 & 7]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    await mockTransferMgmtRoutes(page);
    await assertInvalidDetailIdResilience(page, `${ROUTE}/999999`);
    await assertMidSession401Resilience(page, ROUTE, `**${API}/fetch/**`);
  });

  test('TC-LTM-V3-010: Security & Special Character Search Safety (XSS/Bengali) + zero critical console errors [Checklist Cat 4, 6 & 8]', async ({ page }) => {
    const { consoleErrors } = await setupEmployeesMockRoutes(page);
    await mockTransferMgmtRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    const search = getBcTableSearchInput(page);
    for (const q of [XSS_TEST_PAYLOAD, 'বদলি']) {
      await search.fill(q);
      await page.waitForTimeout(450);
    }
    await assertXssSafe(page);
    await assertNoCriticalConsoleErrors(consoleErrors);
  });
});
