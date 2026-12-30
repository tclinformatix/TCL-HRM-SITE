/**
 * Employees — 09 Employee Deductions Unified Gold-Standard Suite (18 Tests)
 * Dual-Architecture: Verified on Old Stable (:3000) & New @/core (:3001).
 */

import { test, expect } from '../../../hrm-shared/network/fixtures';
import {
  XSS_TEST_PAYLOAD,
  MOCK_BC_COMPANIES,
  MOCK_EMPLOYEES_LIST,
  MOCK_DEDUCTION_TYPES,
  MOCK_EMP_DEDUCTIONS,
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

const ROUTE = '/employees/employee-deductions';
const API = '/api/service_payroll/employee-deductions';

async function mockEmpDeductionsRoutes(page, opts = {}) {
  const hits = { utils: [], fetchAll: [], detail: [], create: [], del: [], modelHistory: [], recordHistory: [] };
  const rows = opts.rows ?? MOCK_EMP_DEDUCTIONS;

  await page.route(`**${API}/utils/**`, async (route) => {
    recordRequestHit(hits.utils, route.request());
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        companies: MOCK_BC_COMPANIES,
        employees: { count: MOCK_EMPLOYEES_LIST.length, next: null, results: MOCK_EMPLOYEES_LIST },
        deduction_types: { count: MOCK_DEDUCTION_TYPES.length, next: null, results: MOCK_DEDUCTION_TYPES },
      }),
    });
  });

  await page.route(`**${API}/fetch-all/**`, async (route) => {
    const req = route.request();
    recordRequestHit(hits.fetchAll, req);
    if (opts.fetchDelayMs) await new Promise((r) => setTimeout(r, opts.fetchDelayMs));
    if (opts.fetchAbort) return route.abort('failed');
    if (opts.fetchStatus && opts.fetchStatus !== 200) {
      return route.fulfill({ status: opts.fetchStatus, contentType: 'application/json', body: JSON.stringify({ error: 'Server error' }) });
    }
    const url = new URL(req.url());
    const isActive = url.searchParams.get('is_active');
    const search = (url.searchParams.get('search') || '').toLowerCase();
    const pageNo = Number(url.searchParams.get('page') || 1);
    const pageSize = Number(url.searchParams.get('page_size') || 20);
    let list = [...rows];
    if (isActive === 'true') list = list.filter((r) => r.is_active);
    if (search) list = list.filter((r) => r.employee_name.toLowerCase().includes(search) || r.deduction_name.toLowerCase().includes(search));
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(paginated(list, opts.totalCountOverride ?? list.length, pageNo, pageSize)) });
  });

  await page.route(new RegExp(`${API}/(\\d+)/details/`), async (route) => {
    recordRequestHit(hits.detail, route.request());
    if (route.request().url().includes('/999999/')) return route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ error: 'Not found' }) });
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_EMP_DEDUCTIONS[0]) });
  });

  await page.route(`**${API}/create/**`, async (route) => {
    hits.create.push({ url: route.request().url(), body: route.request().postDataJSON?.() || {} });
    await route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify(MOCK_EMP_DEDUCTIONS[0]) });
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

test.describe('Employees — 09 Employee Deductions (Gold-Standard Dual-Architecture)', () => {
  test('TC-ED-001: Page displays "Employee Deductions" heading, Filters minimized, and hits utils & fetch-all APIs [Checklist Cat 1 & 2]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    const hits = await mockEmpDeductionsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Employee Deductions/i);
    await assertFiltersCollapsedByDefault(page);
    await expect(page.locator('table:visible tbody')).toContainText('Provident Fund');
    expect(hits.utils.length).toBeGreaterThan(0);
    expect(hits.fetchAll.length).toBeGreaterThan(0);
  });

  test('TC-ED-002: Status filter sends is_active=true; collapsed chip (x) clears cleanly [Checklist Cat 3]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    const hits = await mockEmpDeductionsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expandFiltersIfCollapsed(page);
    await selectBcDropdownOption(page, page.locator('.card:visible').first(), /Status/i, /^Active$/i);
    await expect.poll(() => hits.fetchAll.some((h) => h.params.is_active === 'true')).toBe(true);
    await collapseFiltersIfExpanded(page);
    await clickCollapsedFilterChipRemove(page, /Status|Active/i);
    // the unfiltered list is served from cache, so no new request follows: check the screen instead
    await expect(page.getByRole('button', { name: /^Reset$/ }).first()).toBeDisabled({ timeout: 5000 });
  });

  test('TC-ED-003: Feature Audit History opens modal, hits GET /model-history/, supports Search & Reset [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    const hits = await mockEmpDeductionsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await clickBcToolbarButton(page, /Feature Audit History|Audit History/i);
    await expect.poll(() => hits.modelHistory.length).toBeGreaterThan(0);
    await assertAuditHistoryModalControls(page);
  });

  test('TC-ED-004: Create Deduction modal checks mandatory (*) fields, empty block & dismiss [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    const hits = await mockEmpDeductionsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await clickBcToolbarButton(page, /Create|Assign Deduction|Add Deduction/i);
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible();
    await assertMandatoryAsterisk(modal, /Employee/i);
    await assertMandatoryAsterisk(modal, /Amount/i);
    await assertModalKeyboardAccessibility(page, modal);
    const submitBtn = modal.locator('.modal-footer button[type="submit"], .modal-footer button.btn-primary').last();
    if (!(await submitBtn.isDisabled())) {
      await submitBtn.click();
      await page.waitForTimeout(400);
    }
    expect(hits.create.length).toBe(0);
    await assertModalDismissesCleanly(page, () => clickBcToolbarButton(page, /Create|Assign Deduction|Add Deduction/i));
  });

  test('TC-ED-005: Table renders 8 columns, Search API & Rows-per-page 50 [Checklist Cat 2 & 5]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    const hits = await mockEmpDeductionsRoutes(page, { totalCountOverride: 45 });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertSingleVisibleTable(page);
    await assertTableCardTitle(page, /Employee Deductions|All Records/i);
    await assertBcTableHeaders(page, ['Employee', 'Deduction Item', 'Category', 'Calculation Type', 'Amount', 'Max Limit', 'Effective Period', 'Status']);
    const search = getBcTableSearchInput(page);
    await search.fill('Provident');
    await expect.poll(() => hits.fetchAll.some((h) => h.params.search === 'Provident')).toBe(true);
    await search.fill('');
    await selectRowsPerPage(page, 50);
    await expect.poll(() => hits.fetchAll.some((h) => Number(h.params.page_size) === 50)).toBe(true);
  });

  test('TC-ED-006: Clicking row navigates to Details (/501), displays specs & Back returns cleanly [Checklist Cat 1, 2 & 5]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    const hits = await mockEmpDeductionsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await page.locator('table:visible tbody tr').first().locator('td').first().click();
    await expect(page).toHaveURL(/\/employees\/employee-deductions\/501/, { timeout: 10000 });
    await expect.poll(() => hits.detail.length).toBeGreaterThan(0);
    await expect(page.locator('body')).toContainText('Provident Fund');
    await page.getByRole('button', { name: /Back/i }).first().click();
    await expect(page).toHaveURL(/\/employees\/employee-deductions(\?.*)?$/);
  });

  test('TC-ED-007: Details Actions -> Record Audit History & Delete (Cancel + Confirm) [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    const hits = await mockEmpDeductionsRoutes(page);
    await page.goto(`${ROUTE}/501`, { waitUntil: 'domcontentloaded' });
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

  test('TC-ED-008: Hard Reload preserves list cleanly [Checklist Cat 3 & 4]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    await mockEmpDeductionsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Provident Fund');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Provident Fund');
  });

  test('TC-ED-V3-001: Empty list renders clean empty state [Checklist Cat 2 & 6]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    await mockEmpDeductionsRoutes(page, { rows: [] });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Employee Deductions/i);
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);
  });

  test('TC-ED-V3-002: HTTP 500 fetch and network abort stay crash-free [Checklist Cat 6]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    await mockEmpDeductionsRoutes(page, { fetchStatus: 500 });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);

    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await setupEmployeesMockRoutes(page);
    await mockEmpDeductionsRoutes(page, { fetchAbort: true });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' }).catch(() => {});
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);
  });

  test('TC-ED-V3-003: Loading spinner appears while fetch-all is pending [Checklist Cat 6]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    await mockEmpDeductionsRoutes(page, { fetchDelayMs: 900 });
    const nav = page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertLoadingIndicatorVisible(page);
    await nav;
    await expect(page.locator('table:visible tbody')).toContainText('Provident Fund');
  });

  test('TC-ED-V3-004: Unauthenticated user redirects to /auth/sign-in [Checklist Cat 7]', async ({ browser }) => {
    await assertUnauthenticatedRedirect(browser, ROUTE);
  });

  test('TC-ED-V3-005: Authenticated user with employee-deductions view=false sees Access Denied [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedEmployeesContext(
      browser,
      { 'employee-deductions': { view: false, create: false, update: false, delete: false } },
      (p) => mockEmpDeductionsRoutes(p)
    );
    try {
      await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
      await assertPermissionDenied(page, 'Provident Fund');
    } finally {
      await context.close();
    }
  });

  test('TC-ED-V3-006: Read-only user (view=true only) sees list while Feature Audit History is hidden [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedEmployeesContext(
      browser,
      { 'employee-deductions': { view: true, create: false, update: false, delete: false, 'audit-view': false, 'audit-view-model': false } },
      (p) => mockEmpDeductionsRoutes(p)
    );
    try {
      await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('table:visible tbody')).toContainText('Provident Fund');
      await expect(page.getByRole('button', { name: /Feature Audit History/i })).toHaveCount(0);
    } finally {
      await context.close();
    }
  });

  test('TC-ED-V3-007: Responsive Matrix — Mobile & Tablet (360px to 1024px) zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    await mockEmpDeductionsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Provident Fund');
    for (const vp of [...RESPONSIVE_VIEWPORTS.mobile, ...RESPONSIVE_VIEWPORTS.tablet]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-ED-V3-008: Responsive Matrix — Laptop (12"-16") & Desktop (FHD-4K) zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    await mockEmpDeductionsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Provident Fund');
    for (const vp of [...RESPONSIVE_VIEWPORTS.laptop, ...RESPONSIVE_VIEWPORTS.desktop]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-ED-V3-009: Invalid ID (/999999 -> 404) & Mid-session HTTP 401 expiry degrade gracefully [Checklist Cat 6 & 7]', async ({ page }) => {
    await setupEmployeesMockRoutes(page);
    await mockEmpDeductionsRoutes(page);
    await assertInvalidDetailIdResilience(page, `${ROUTE}/999999`);
    await assertMidSession401Resilience(page, ROUTE, `**${API}/fetch-all/**`);
  });

  test('TC-ED-V3-010: Security & Special Character Search Safety (XSS/Bengali) + zero critical console errors [Checklist Cat 4, 6 & 8]', async ({ page }) => {
    const { consoleErrors } = await setupEmployeesMockRoutes(page);
    await mockEmpDeductionsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    const search = getBcTableSearchInput(page);
    for (const q of [XSS_TEST_PAYLOAD, 'কর্তন']) {
      await search.fill(q);
      await page.waitForTimeout(450);
    }
    await assertXssSafe(page);
    await assertNoCriticalConsoleErrors(consoleErrors);
  });
});
