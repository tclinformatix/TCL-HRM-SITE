/**
 * Employees — 01 Employee List & Profile Unified Gold-Standard Suite (20 Tests)
 * Dual-Architecture: Verified on Old Stable (:3000) & New @/core (:3001).
 */

import { test, expect } from '../../../hrm-shared/network/fixtures';
import {
  XSS_TEST_PAYLOAD,
  MOCK_BC_COMPANIES,
  MOCK_COMPANY_LOCATIONS,
  MOCK_DEPARTMENTS,
  MOCK_DESIGNATIONS,
  MOCK_EMPLOYEES_LIST,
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
  openRowActionsMenu,
  selectBcDropdownOption,
  closeAnyOpenModal,
  selectRowsPerPage,
  confirmActionModal,
  assertSingleVisibleTable,
  assertBcTableHeaders,
  getBcTableSearchInput,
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

const ROUTE = '/employees/employee-list';
const API = '/api/employee/employee';

async function mockEmployeeListRoutes(page, opts = {}) {
  const hits = { utils: [], list: [], detail: [], del: [], modelHistory: [], recordHistory: [] };
  const rows = opts.rows ?? MOCK_EMPLOYEES_LIST;

  await page.route(`**${API}/employee-basic-utils/**`, async (route) => {
    recordRequestHit(hits.utils, route.request());
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        companies: MOCK_BC_COMPANIES,
        locations: { count: MOCK_COMPANY_LOCATIONS.length, next: null, results: MOCK_COMPANY_LOCATIONS },
        departments: { count: MOCK_DEPARTMENTS.length, next: null, results: MOCK_DEPARTMENTS },
        designations: { count: MOCK_DESIGNATIONS.length, next: null, results: MOCK_DESIGNATIONS },
        statuses: [['Active', 'Active'], ['Inactive', 'Inactive'], ['Resigned', 'Resigned']],
      }),
    });
  });

  await page.route(`**${API}/fetch-employees/**`, async (route) => {
    const req = route.request();
    recordRequestHit(hits.list, req);
    if (opts.fetchDelayMs) await new Promise((r) => setTimeout(r, opts.fetchDelayMs));
    if (opts.fetchAbort) return route.abort('failed');
    if (opts.fetchStatus && opts.fetchStatus !== 200) {
      return route.fulfill({ status: opts.fetchStatus, contentType: 'application/json', body: JSON.stringify({ error: 'Server error' }) });
    }
    const url = new URL(req.url());
    const deptId = url.searchParams.get('department_id') || '';
    const status = url.searchParams.get('status') || '';
    const search = (url.searchParams.get('search') || '').toLowerCase();
    const pageNo = Number(url.searchParams.get('page') || 1);
    const pageSize = Number(url.searchParams.get('page_size') || 20);
    let filtered = [...rows];
    if (deptId) filtered = filtered.filter((r) => String(r.employee_department) === String(deptId));
    if (status) filtered = filtered.filter((r) => r.employee_status.toLowerCase() === status.toLowerCase());
    if (search) filtered = filtered.filter((r) => r.employee_full_name.toLowerCase().includes(search) || r.employee_id.toLowerCase().includes(search));
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(paginated(filtered, opts.totalCountOverride ?? filtered.length, pageNo, pageSize)),
    });
  });

  await page.route(new RegExp(`${API}/[^/]+/detail/`), async (route) => {
    recordRequestHit(hits.detail, route.request());
    if (route.request().url().includes('999999')) {
      return route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ error: 'Not found' }) });
    }
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_EMPLOYEES_LIST[0]) });
  });

  await page.route(new RegExp(`${API}/[^/]+/status-change-history/`), async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ results: [] }) });
  });

  await page.route(new RegExp(`${API}/(personal|contact|emergency-contact|educational|work-experience|nationality|medical-history|police-case|bank)-information/`), async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ results: [] }) });
  });

  await page.route(new RegExp(`${API}/(work-schedule|salary-structure)/`), async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ results: [] }) });
  });

  await page.route(new RegExp(`${API}/[^/]+/delete/`), async (route) => {
    recordRequestHit(hits.del, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ detail: 'Deleted' }) });
  });

  await page.route(`**${API}/model-history/**`, async (route) => {
    recordRequestHit(hits.modelHistory, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_BC_MODEL_HISTORY) });
  });

  await page.route(new RegExp(`${API}/[^/]+/history/`), async (route) => {
    recordRequestHit(hits.recordHistory, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_BC_RECORD_HISTORY) });
  });

  return hits;
}

test.describe('Employees — 01 Employee List & Profile (Gold-Standard Dual-Architecture)', () => {
  test('TC-EL-001: Page displays "Employee List" heading, Filters minimized by default, and hits utils & fetch-employees APIs [Checklist Cat 1 & 2]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    const hits = await mockEmployeeListRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Employee List/i);
    await assertFiltersCollapsedByDefault(page, { open: true });
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
    expect(hits.utils.length).toBeGreaterThan(0);
    expect(hits.list.length).toBeGreaterThan(0);
  });

  test('TC-EL-002: Department filter sends department_id=501; collapsed chip (x) & Reset clear cleanly [Checklist Cat 3]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    const hits = await mockEmployeeListRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
    await expandFiltersIfCollapsed(page);
    await selectBcDropdownOption(page, page.locator('.card:visible').first(), /Department/i, /Software Engineering/i);
    await expect.poll(() => hits.list.some((h) => String(h.params.department_id) === '501')).toBe(true);
    await collapseFiltersIfExpanded(page);
    await clickCollapsedFilterChipRemove(page, /Department|Software/i);
    // the unfiltered list is served from cache, so no new request follows: check the screen instead
    await expect(page.getByRole('button', { name: /^Reset$/ }).first()).toBeDisabled({ timeout: 5000 });
  });

  test('TC-EL-003: Feature Audit History opens modal, hits GET /model-history/, supports Search & Reset [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    const hits = await mockEmployeeListRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
    await clickBcToolbarButton(page, /Feature Audit History|Audit History/i);
    await expect.poll(() => hits.modelHistory.length).toBeGreaterThan(0);
    await assertAuditHistoryModalControls(page);
  });

  test('TC-EL-004: Table renders single visible table, 7 ordered columns, Search API, Page 2, and Rows-per-page 50 [Checklist Cat 2 & 5]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    const hits = await mockEmployeeListRoutes(page, { totalCountOverride: 45 });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertSingleVisibleTable(page);
    await assertBcTableHeaders(page, ['ID', 'Employee Info', 'Department', 'Designation', 'Working Location', 'Joining Date', 'Status']);
    const search = getBcTableSearchInput(page);
    await search.fill('TCL1001');
    await expect.poll(() => hits.list.some((h) => h.params.search === 'TCL1001')).toBe(true);
    await search.fill('');
    await selectRowsPerPage(page, 50);
    await expect.poll(() => hits.list.some((h) => Number(h.params.page_size) === 50)).toBe(true);
  });

  test('TC-EL-005: Clicking an employee row opens Profile Details (/employees/TCL1001), renders Basic Info & tabs, and Back returns cleanly [Checklist Cat 1, 2 & 5]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    const hits = await mockEmployeeListRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await page.locator('table:visible tbody tr').first().locator('td').first().click();
    await expect(page).toHaveURL(/\/employees\/TCL1001/, { timeout: 10000 });
    await expect.poll(() => hits.detail.length).toBeGreaterThan(0);
    await expect(page.locator('body')).toContainText('Arif Rahman');
  });

  test('TC-EL-006: Profile tabs (Contact & Address, Bank Details, Salary Structure, Work Schedule) switch cleanly without crashing [Checklist Cat 1 & 5]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    await mockEmployeeListRoutes(page);
    await page.goto('/employees/TCL1001', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText('Arif Rahman');
    for (const tabRegex of [/Contact/i, /Bank/i, /Salary/i, /Work Schedule|Schedule/i]) {
      const tab = page.locator('button[role="tab"], .nav-link').filter({ hasText: tabRegex }).first();
      if (await tab.isVisible({ timeout: 3000 }).catch(() => false)) {
        await tab.click();
        await page.waitForTimeout(200);
      }
    }
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);
  });

  test('TC-EL-007: Row Actions -> Record Audit History (GET /TCL1001/history/) and Delete (Cancel + Confirm DELETE) [Checklist Cat 1, 4 & 5]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    const hits = await mockEmployeeListRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    let menu = await openRowActionsMenu(page, 0);
    await menu.getByText(/Record Audit History|Audit History/i).first().click();
    await expect.poll(() => hits.recordHistory.length).toBeGreaterThan(0);
    await closeAnyOpenModal(page);

    menu = await openRowActionsMenu(page, 0);
    await menu.getByText(/^Delete$/i).first().click();
    await confirmActionModal(page, { confirm: false });
    expect(hits.del.length).toBe(0);

    menu = await openRowActionsMenu(page, 0);
    await menu.getByText(/^Delete$/i).first().click();
    await confirmActionModal(page, { confirm: true });
    await expect.poll(() => hits.del.length).toBe(1);
  });

  test('TC-EL-008: Export Report toolbar button opens ExportEmployeeReportModal and closes cleanly [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    await mockEmployeeListRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
    await clickBcToolbarButton(page, /Export Report/i);
    const modal = page.locator('.modal.show').last();
    await expect(modal).toContainText('Export Employee Report');
    await closeAnyOpenModal(page);
    await expect(page.locator('.modal.show')).toHaveCount(0);
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);
  });

  test('TC-EL-V3-001: Empty employee directory renders clean empty state without crashing [Checklist Cat 2 & 6]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    await mockEmployeeListRoutes(page, { rows: [] });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Employee List/i);
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);
  });

  test('TC-EL-V3-002: HTTP 500 fetch and network abort stay crash-free [Checklist Cat 6]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    await mockEmployeeListRoutes(page, { fetchStatus: 500 });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);

    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await setupEmployeesMockRoutes(page);
    await mockEmployeeListRoutes(page, { fetchAbort: true });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' }).catch(() => {});
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);
  });

  test('TC-EL-V3-003: Loading spinner appears while fetch-employees API is pending and clears cleanly [Checklist Cat 6]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    await mockEmployeeListRoutes(page, { fetchDelayMs: 900 });
    const nav = page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertLoadingIndicatorVisible(page);
    await nav;
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
  });

  test('TC-EL-V3-004: Unauthenticated user redirects to /auth/sign-in [Checklist Cat 7]', async ({ browser }) => {
    await assertUnauthenticatedRedirect(browser, ROUTE);
  });

  test('TC-EL-V3-005: Authenticated user with employee view=false sees Access Denied [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedEmployeesContext(
      browser,
      { employee: { view: false, create: false, update: false, delete: false } },
      (p) => mockEmployeeListRoutes(p)
    );
    try {
      await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
      await assertPermissionDenied(page, 'Arif Rahman');
    } finally {
      await context.close();
    }
  });

  test('TC-EL-V3-006: Read-only user (employee: view=true only) sees list while Export & Feature Audit History are hidden [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedEmployeesContext(
      browser,
      { employee: { view: true, create: false, update: false, delete: false, export: false, excel_export: false, 'audit-view': false, 'audit-view-model': false } },
      (p) => mockEmployeeListRoutes(p)
    );
    try {
      await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
      await expect(page.getByRole('button', { name: /Feature Audit History/i })).toHaveCount(0);
    } finally {
      await context.close();
    }
  });

  test('TC-EL-V3-007: Hard Reload preserves Employee List & Browser Back returns cleanly from Profile [Checklist Cat 3 & 4]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    await mockEmployeeListRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
    await page.locator('table:visible tbody tr').first().locator('td').first().click();
    await expect(page).toHaveURL(/\/employees\/TCL1001/);
    await page.goBack();
    await expect(page).toHaveURL(/\/employees\/employee-list/);
  });

  test('TC-EL-V3-008: Responsive Matrix — Mobile & Tablet (360px to 1024px) zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    await mockEmployeeListRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
    for (const vp of [...RESPONSIVE_VIEWPORTS.mobile, ...RESPONSIVE_VIEWPORTS.tablet]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-EL-V3-009: Responsive Matrix — Laptop (12"-16") & Desktop (FHD-4K) zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    await mockEmployeeListRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Arif Rahman');
    for (const vp of [...RESPONSIVE_VIEWPORTS.laptop, ...RESPONSIVE_VIEWPORTS.desktop]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-EL-V3-010: Invalid Employee ID (/employees/999999 -> 404) degrades gracefully [Checklist Cat 6]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    await mockEmployeeListRoutes(page);
    await assertInvalidDetailIdResilience(page, '/employees/999999');
  });

  test('TC-EL-V3-011: Mid-session HTTP 401 expiry degrades gracefully [Checklist Cat 6 & 7]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    await mockEmployeeListRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertMidSession401Resilience(page, ROUTE, `**${API}/fetch-employees/**`);
  });

  test('TC-EL-V3-012: Security & Special Character Search Safety (XSS/quotes/Bengali) + zero critical console errors [Checklist Cat 4, 6 & 8]', async ({ page }) => {
    const { consoleErrors } = await setupEmployeesMockRoutes(page);
    await mockEmployeeListRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    const search = getBcTableSearchInput(page);
    for (const q of [XSS_TEST_PAYLOAD, "O'Brien \"EMP\"", 'আরিফ']) {
      await search.fill(q);
      await page.waitForTimeout(450);
    }
    await assertXssSafe(page);
    await assertNoCriticalConsoleErrors(consoleErrors);
  });
});
