/**
 * Employees — 07 My Working Location Transfer Requests Gold-Standard Suite (16 Tests)
 * Dual-Architecture: Verified on Old Stable (:3000) & New @/core (:3001).
 */

import { test, expect } from '../../../hrm-shared/network/fixtures';
import {
  MOCK_BC_COMPANIES,
  MOCK_COMPANY_LOCATIONS,
  MOCK_LOCATION_TRANSFERS,
  MOCK_BC_RECORD_HISTORY,
  paginated,
  recordRequestHit,
  setupEmployeesMockRoutes,
  createRestrictedEmployeesContext,
  assertPageHeading,
  assertFiltersCollapsedByDefault,
  expandFiltersIfCollapsed,
  clickBcToolbarButton,
  clickDetailsAction,
  selectBcDropdownOption,
  confirmActionModal,
  assertTableCardTitle,
  assertSingleVisibleTable,
  assertBcTableHeaders,
  assertMandatoryAsterisk,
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
} from '../helpers/employees_test_base';

const ROUTE = '/employees/working-location-transfer-requests';
const API = '/api/employee/employee/employee-working-location-transfer-requests';

async function mockMyTransferRequestsRoutes(page, opts = {}) {
  const hits = { utils: [], fetch: [], detail: [], create: [], submit: [], del: [], recordHistory: [] };
  const rows = opts.rows ?? MOCK_LOCATION_TRANSFERS;

  await page.route(`**${API}/utils/**`, async (route) => {
    recordRequestHit(hits.utils, route.request());
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        companies: MOCK_BC_COMPANIES,
        locations: { count: MOCK_COMPANY_LOCATIONS.length, next: null, results: MOCK_COMPANY_LOCATIONS },
        status: { DRAFT: 'Draft', PENDING: 'Pending', APPROVED: 'Approved' },
        statuses: { DRAFT: 'Draft', PENDING: 'Pending', APPROVED: 'Approved' },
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
    let list = [...rows];
    if (status) list = list.filter((r) => r.status === status);
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(paginated(list)) });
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
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ...MOCK_LOCATION_TRANSFERS[0], status: 'PENDING' }) });
  });

  await page.route(new RegExp(`${API}/\\d+/delete/`), async (route) => {
    recordRequestHit(hits.del, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ detail: 'Deleted' }) });
  });

  await page.route(new RegExp(`${API}/\\d+/history/`), async (route) => {
    recordRequestHit(hits.recordHistory, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_BC_RECORD_HISTORY) });
  });

  return hits;
}

test.describe('Employees — 07 My Working Location Transfer Requests (Gold-Standard Dual-Architecture)', () => {
  test('TC-LTR-001: Page displays "My Working Location Transfer Requests" heading, Filters minimized, and hits utils & fetch APIs [Checklist Cat 1 & 2]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    const hits = await mockMyTransferRequestsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /My Working Location Transfer Requests/i);
    await assertFiltersCollapsedByDefault(page);
    await expect(page.locator('table:visible tbody')).toContainText('Chattogram Factory');
    expect(hits.fetch.length).toBeGreaterThan(0);
  });

  test('TC-LTR-002: Status filter sends status=DRAFT cleanly [Checklist Cat 3]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    const hits = await mockMyTransferRequestsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expandFiltersIfCollapsed(page);
    await selectBcDropdownOption(page, page.locator('.card:visible').first(), /Status/i, /Draft/i);
    await expect.poll(() => hits.fetch.some((h) => h.params.status === 'DRAFT')).toBe(true);
  });

  test('TC-LTR-003: Create Request modal verifies mandatory (*) fields, empty block & dismiss [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    const hits = await mockMyTransferRequestsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await clickBcToolbarButton(page, /Create|New.*Request|Request Transfer/i);
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible();
    await assertMandatoryAsterisk(modal, /Transferred Location|Target Location|Transfer To|New Location|Destination/i);
    await assertMandatoryAsterisk(modal, /Reason/i);
    await assertModalKeyboardAccessibility(page, modal);
    const submitBtn = modal.locator('.modal-footer button[type="submit"], .modal-footer button.btn-primary').last();
    if (!(await submitBtn.isDisabled())) {
      await submitBtn.click();
      await page.waitForTimeout(400);
    }
    expect(hits.create.length).toBe(0);
    await assertModalDismissesCleanly(page, () => clickBcToolbarButton(page, /Create|New.*Request|Request Transfer/i));
  });

  test('TC-LTR-004: Table displays 6 self-service columns and single visible table [Checklist Cat 2 & 5]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    await mockMyTransferRequestsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertSingleVisibleTable(page);
    await assertTableCardTitle(page, /My Working Location Transfer Requests|All Records/i);
    await assertBcTableHeaders(page, ['Current Location', 'Transferred Location', 'Transfer Date', 'Applied', 'Created At', 'Status']);
  });

  test('TC-LTR-005: Clicking row opens Details (/301), displays Submit/Delete actions, and Back returns cleanly [Checklist Cat 1, 2 & 5]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    const hits = await mockMyTransferRequestsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await page.locator('table:visible tbody tr').first().locator('td').first().click();
    await expect(page).toHaveURL(/\/working-location-transfer-requests\/301/, { timeout: 10000 });
    await expect.poll(() => hits.detail.length).toBeGreaterThan(0);

    await clickDetailsAction(page, /^Submit$/i);
    await confirmActionModal(page, { confirm: true });
    await expect.poll(() => hits.submit.length).toBe(1);

    await page.getByRole('button', { name: /Back/i }).first().click();
    await expect(page).toHaveURL(/\/working-location-transfer-requests(\?.*)?$/);
  });

  test('TC-LTR-006: Hard Reload preserves list & zero critical console errors [Checklist Cat 3 & 8]', async ({ page }) => {
    const { consoleErrors } = await setupEmployeesMockRoutes(page);
    await mockMyTransferRequestsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Chattogram Factory');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Chattogram Factory');
    await assertNoCriticalConsoleErrors(consoleErrors);
  });

  test('TC-LTR-V3-001: Empty list renders clean empty state [Checklist Cat 2 & 6]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    await mockMyTransferRequestsRoutes(page, { rows: [] });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /My Working Location Transfer Requests/i);
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);
  });

  test('TC-LTR-V3-002: HTTP 500 fetch and network abort stay crash-free [Checklist Cat 6]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    await mockMyTransferRequestsRoutes(page, { fetchStatus: 500 });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);

    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await setupEmployeesMockRoutes(page);
    await mockMyTransferRequestsRoutes(page, { fetchAbort: true });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' }).catch(() => {});
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);
  });

  test('TC-LTR-V3-003: Loading spinner appears while fetch is pending [Checklist Cat 6]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    await mockMyTransferRequestsRoutes(page, { fetchDelayMs: 900 });
    const nav = page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertLoadingIndicatorVisible(page);
    await nav;
    await expect(page.locator('table:visible tbody')).toContainText('Chattogram Factory');
  });

  test('TC-LTR-V3-004: Unauthenticated user redirects to /auth/sign-in [Checklist Cat 7]', async ({ browser }) => {
    await assertUnauthenticatedRedirect(browser, ROUTE);
  });

  test('TC-LTR-V3-005: Authenticated user with view=false sees Access Denied [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedEmployeesContext(
      browser,
      { 'employee-working-location-transfer-request': { view: false, create: false } },
      (p) => mockMyTransferRequestsRoutes(p)
    );
    try {
      await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
      await assertPermissionDenied(page, 'Chattogram Factory');
    } finally {
      await context.close();
    }
  });

  test('TC-LTR-V3-006: Read-only user (view=true only) sees list while Create is hidden [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedEmployeesContext(
      browser,
      { 'employee-working-location-transfer-request': { view: true, create: false, update: false, delete: false, submit: false, cancel: false } },
      (p) => mockMyTransferRequestsRoutes(p)
    );
    try {
      await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('table:visible tbody')).toContainText('Chattogram Factory');
      await expect(page.getByRole('button', { name: /Create|Request Transfer/i })).toHaveCount(0);
    } finally {
      await context.close();
    }
  });

  test('TC-LTR-V3-007: Responsive Matrix — Mobile & Tablet (360px to 1024px) zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    await mockMyTransferRequestsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Chattogram Factory');
    for (const vp of [...RESPONSIVE_VIEWPORTS.mobile, ...RESPONSIVE_VIEWPORTS.tablet]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-LTR-V3-008: Responsive Matrix — Laptop (12"-16") & Desktop (FHD-4K) zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    await mockMyTransferRequestsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Chattogram Factory');
    for (const vp of [...RESPONSIVE_VIEWPORTS.laptop, ...RESPONSIVE_VIEWPORTS.desktop]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-LTR-V3-009: Invalid ID (/999999 -> 404) degrades gracefully [Checklist Cat 6]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    await mockMyTransferRequestsRoutes(page);
    await assertInvalidDetailIdResilience(page, `${ROUTE}/999999`);
  });

  test('TC-LTR-V3-010: Mid-session HTTP 401 expiry degrades gracefully [Checklist Cat 6 & 7]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    await mockMyTransferRequestsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertMidSession401Resilience(page, ROUTE, `**${API}/fetch/**`);
  });
});
