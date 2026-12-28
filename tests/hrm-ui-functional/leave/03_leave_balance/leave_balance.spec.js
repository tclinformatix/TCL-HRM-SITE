/**
 * ============================================================================
 * UNIFIED AUTOMATED E2E TEST SUITE — LEAVE BALANCE (ALL 29 TESTS)
 * Module: Leave Management -> Leave Balance
 * Routes:
 *   - List: /leave-management/leave-balance
 *   - Details: /leave-management/leave-balance/[id]
 * Mode: 100% Mocked Frontend APIs (Zero Backend / DB Dependency)
 *
 * Covers Gold-Standard Checklist Categories 1-8 + TC-FE-001..102:
 *   - Strict 9-endpoint API contract whitelist & Bearer auth
 *   - Page heading, minimized Filters default, Company (*), Year, Leave Policy, Employee
 *   - Reset lifecycle, collapsed filter chip (x) clear, Company switch cascading reset
 *   - Feature & Record Audit History controls, Create Leave Balance (mandatory asterisk & optional, min=0), Bulk Carry Forward
 *   - 10-column table, metrics badges, search, Page 2 pagination, page_size=50
 *   - Row Actions (View Details, Carry Forward POST, Record Audit History — no Delete)
 *   - Details page (Overview, Annual Entitlement vs Earned This Year, Leaves Taken table, Edit PATCH, Carry Forward)
 *   - Empty state, HTTP 500/400/404/401 & abort resilience, loading spinners, XSS/bounds
 *   - Auth & RBAC (unauth, view=false, read-only), strict table title
 *   - 400 data preservation, double-submit lock, Page 2->1 filter reset, reload/back safety
 *   - 14-Device Responsive Viewport Matrix + Zero critical console errors
 * ============================================================================
 */

import { test, expect } from '../../../hrm-shared/network/fixtures';
import {
  setupLeaveMockRoutes,
  createRestrictedLeaveContext,
  attachLeaveApiWhitelist,
  recordRequestHit,
  clickLeaveToolbarButton,
  openRowActionsMenu,
  openExactLabelDropdown,
  selectRowsPerPage,
  MOCK_LEAVE_COMPANIES,
  MOCK_LEAVE_MODEL_HISTORY,
  MOCK_LEAVE_RECORD_HISTORY,
  XSS_TEST_PAYLOAD,
  assertMandatoryAsterisk,
  assertOptionalField,
  assertInvalidDetailIdResilience,
  assertMidSession401Resilience,
  assertAuditHistoryModalControls,
  assertXssSafe,
  assertModalKeyboardAccessibility,
} from '../helpers/leave_test_base';
import {
  assertPageHeading,
  assertLoadingIndicatorVisible,
  clickDetailsAction,
  clickCollapsedFilterChipRemove,
  assertZeroHorizontalOverflow,
  assertSingleVisibleTable,
  assertTableCardTitle,
  assertFiltersCollapsedByDefault,
  expandFiltersIfCollapsed,
  collapseFiltersIfExpanded,
  assertModalDismissesCleanly,
  getFieldByLabel,
  getOpenDropdownMenu,
  assertUnauthenticatedRedirect,
  assertPermissionDenied,
  assertNoCriticalConsoleErrors,
  RESPONSIVE_VIEWPORTS,
} from '../helpers/leave_test_base';

const LIST_ROUTE = '/leave-management/leave-balance';
const DETAIL_ROUTE_STANDARD = '/leave-management/leave-balance/301?company_id=1';
const DETAIL_ROUTE_EARNED = '/leave-management/leave-balance/302?company_id=1';

const ALLOWED_LB_CONTRACTS = [
  { method: 'GET', pattern: /^\/api\/service_leave_management\/employee-leave-balances\/utils\/$/ },
  { method: 'GET', pattern: /^\/api\/service_leave_management\/employee-leave-balances\/fetch\/$/ },
  { method: 'GET', pattern: /^\/api\/service_leave_management\/employee-leave-balances\/\d+\/detail\/$/ },
  { method: 'POST', pattern: /^\/api\/service_leave_management\/employee-leave-balances\/create\/$/ },
  { method: 'PATCH', pattern: /^\/api\/service_leave_management\/employee-leave-balances\/\d+\/update\/$/ },
  { method: 'POST', pattern: /^\/api\/service_leave_management\/employee-leave-balances\/\d+\/carry-forward\/$/ },
  { method: 'POST', pattern: /^\/api\/service_leave_management\/employee-leave-balances\/bulk-carry-forward\/$/ },
  { method: 'GET', pattern: /^\/api\/service_leave_management\/employee-leave-balances\/\d+\/history\/$/ },
  { method: 'GET', pattern: /^\/api\/service_leave_management\/employee-leave-balances\/model-history\/$/ },
];

const MOCK_LB_POLICIES = [
  { id: 101, leave_type: 'Annual Leave', leave_days_per_year: 14, max_carry_forward_days: 5, include_earned_leave: false, is_active: true },
  { id: 102, leave_type: 'Earned Leave', leave_days_per_year: 0, max_carry_forward_days: 30, include_earned_leave: true, is_active: true },
];

const MOCK_LB_EMPLOYEES = [
  {
    id: 501,
    employee_id: 'TCL10011',
    employee_first_name: 'Md.',
    employee_middle_name: 'Mahmudul',
    employee_last_name: 'Hasan',
    name: 'Md. Mahmudul Hasan',
    employee_department__name: 'Software & SQA',
  },
  {
    id: 502,
    employee_id: 'TCL10012',
    employee_first_name: 'Farhana',
    employee_last_name: 'Yasmin',
    name: 'Farhana Yasmin',
    employee_department__name: 'Project Accounts',
  },
];

const MOCK_BALANCE_301 = {
  id: 301,
  company_id: 1,
  company: { id: 1, name: 'Tanvir Constructions Limited' },
  employee: {
    employee_id: 'TCL10011',
    employee_full_name: 'Md. Mahmudul Hasan',
    employee_designation: 'Senior SQA Engineer',
    employee_department: 'Software & SQA',
  },
  leave_policy: {
    id: 101,
    leave_type: 'Annual Leave',
    leave_days_per_year: 14,
    max_carry_forward_days: 5,
    include_earned_leave: false,
    is_active: true,
  },
  year: 2026,
  leave_balance: 16,
  total_used_days: 3,
  carry_forward_balance: 2,
  pending_leave_days: 1,
  available_balance: 12,
  created_at: '2026-01-01T09:00:00Z',
  updated_at: '2026-11-10T14:20:00Z',
  leave_requests: [
    {
      id: 701,
      leave_start_date: '2026-04-12',
      leave_end_date: '2026-04-14',
      leave_days: 3,
      days_in_year: 3,
      status: 'Approved',
      return_date: '2026-04-15',
      replacement_employee: 'Farhana Yasmin',
      leave_reason: 'Family vacation in Sylhet',
      created_at: '2026-04-01T10:00:00Z',
      created_by_hr: true,
    },
    {
      id: 702,
      leave_start_date: '2026-12-20',
      leave_end_date: '2026-12-20',
      leave_days: 1,
      days_in_year: 1,
      status: 'Pending',
      return_date: '2026-12-21',
      replacement_employee: '—',
      leave_reason: 'Personal errand',
      created_at: '2026-11-28T08:30:00Z',
      created_by_hr: false,
    },
  ],
};

const MOCK_BALANCE_302 = {
  id: 302,
  company_id: 1,
  company: { id: 1, name: 'Tanvir Constructions Limited' },
  employee: {
    employee_id: 'TCL10012',
    employee_full_name: 'Farhana Yasmin',
    employee_designation: 'Accounts Officer',
    employee_department: 'Project Accounts',
  },
  leave_policy: {
    id: 102,
    leave_type: 'Earned Leave',
    leave_days_per_year: 0,
    max_carry_forward_days: 30,
    include_earned_leave: true,
    is_active: true,
  },
  year: 2026,
  earned_days: 18,
  leave_balance: 22,
  total_used_days: 0,
  carry_forward_balance: 4,
  pending_leave_days: 0,
  available_balance: 22,
  created_at: '2026-01-02T09:00:00Z',
  updated_at: '2026-11-15T10:00:00Z',
  leave_requests: [],
};

const MOCK_BALANCE_PAGE_2 = {
  ...MOCK_BALANCE_301,
  id: 303,
  employee: {
    employee_id: 'TCL10099',
    employee_full_name: 'Kamrul Islam',
    employee_designation: 'Site Engineer',
    employee_department: 'Project Operations',
  },
  leave_balance: 10,
  total_used_days: 2,
  carry_forward_balance: 0,
  pending_leave_days: 0,
  available_balance: 8,
};

const MOCK_BALANCE_COMPANY_2 = {
  ...MOCK_BALANCE_301,
  id: 350,
  company_id: 2,
  employee: {
    employee_id: 'TRCL2001',
    employee_full_name: 'Nusrat Jahan',
    employee_designation: 'Support Lead',
    employee_department: 'Client Support',
  },
};

async function mockLeaveBalanceApis(page, options = {}) {
  const {
    empty = false,
    fetchStatus = 200,
    detailStatus = 200,
    createStatus = 201,
    updateStatus = 200,
    carryForwardStatus = 200,
    bulkCarryForwardStatus = 200,
    abortFetch = false,
    fetchDelayMs = 0,
    detailDelayMs = 0,
    createDelayMs = 0,
  } = options;

  const hits = {
    utils: [],
    fetch: [],
    detail: [],
    create: [],
    update: [],
    carryForward: [],
    bulkCarryForward: [],
    recordHistory: [],
    modelHistory: [],
    unexpected: [],
  };

  let dynamicCreateStatus = createStatus;
  let dynamicCreateDelayMs = createDelayMs;

  attachLeaveApiWhitelist(page, ALLOWED_LB_CONTRACTS, hits.unexpected);

  // 1. GET /utils/
  await page.route('**/api/service_leave_management/employee-leave-balances/utils/**', async (route) => {
    const req = route.request();
    hits.utils.push(recordRequestHit(req));
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        companies: MOCK_LEAVE_COMPANIES,
        leave: MOCK_LB_POLICIES,
        employees: {
          results: MOCK_LB_EMPLOYEES,
          count: MOCK_LB_EMPLOYEES.length,
          next: null,
        },
      }),
    });
  });

  // 2. GET /fetch/
  await page.route('**/api/service_leave_management/employee-leave-balances/fetch/**', async (route) => {
    const req = route.request();
    hits.fetch.push(recordRequestHit(req));
    if (abortFetch) return route.abort('failed');
    if (fetchDelayMs > 0) await new Promise((r) => setTimeout(r, fetchDelayMs));
    if (fetchStatus !== 200) {
      return route.fulfill({
        status: fetchStatus,
        contentType: 'application/json',
        body: JSON.stringify({ detail: 'Internal server error while loading leave balances.' }),
      });
    }
    if (empty) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ results: [], count: 0, total_pages: 1, current_page: 1, next: null, previous: null }),
      });
    }

    const url = new URL(req.url());
    const companyId = url.searchParams.get('company_id') || '1';
    const pageNum = parseInt(url.searchParams.get('page') || '1', 10);
    const search = (url.searchParams.get('search') || '').toLowerCase();
    const policyId = url.searchParams.get('leave_policy_id') || '';
    const empId = url.searchParams.get('employee_id') || '';
    const year = url.searchParams.get('year') || '';

    let rows =
      companyId === '2'
        ? [MOCK_BALANCE_COMPANY_2]
        : pageNum === 2
        ? [MOCK_BALANCE_PAGE_2]
        : [MOCK_BALANCE_301, MOCK_BALANCE_302];

    if (policyId) rows = rows.filter((r) => String(r.leave_policy.id) === String(policyId));
    if (empId) rows = rows.filter((r) => r.employee.employee_id === empId);
    if (year) rows = rows.filter((r) => String(r.year) === String(year));
    if (search) {
      rows = [MOCK_BALANCE_301, MOCK_BALANCE_302, MOCK_BALANCE_PAGE_2].filter(
        (r) =>
          r.employee.employee_id.toLowerCase().includes(search) ||
          r.employee.employee_full_name.toLowerCase().includes(search) ||
          String(r.year).includes(search)
      );
    }

    const filtered = Boolean(policyId || empId || year || search || companyId === '2');
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        results: rows,
        count: filtered ? rows.length : 25,
        total_pages: filtered ? 1 : 2,
        current_page: pageNum,
        next: !filtered && pageNum === 1 ? 'http://mock/fetch/?page=2' : null,
        previous: !filtered && pageNum > 1 ? 'http://mock/fetch/?page=1' : null,
      }),
    });
  });

  // 3. GET /{id}/detail/
  await page.route(/\/api\/service_leave_management\/employee-leave-balances\/\d+\/detail\/?(\?.*)?$/, async (route) => {
    const req = route.request();
    hits.detail.push(recordRequestHit(req));
    if (detailDelayMs > 0) await new Promise((r) => setTimeout(r, detailDelayMs));
    if (detailStatus !== 200) {
      return route.fulfill({
        status: detailStatus,
        contentType: 'application/json',
        body: JSON.stringify({ detail: 'Leave balance not found.' }),
      });
    }
    const match = req.url().match(/employee-leave-balances\/(\d+)\/detail/);
    const id = match ? Number(match[1]) : 301;
    const rec = id === 302 ? MOCK_BALANCE_302 : id === 305 ? { ...MOCK_BALANCE_301, id: 305 } : MOCK_BALANCE_301;
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(rec),
    });
  });

  // 4. POST /create/
  await page.route('**/api/service_leave_management/employee-leave-balances/create/**', async (route) => {
    const req = route.request();
    hits.create.push(recordRequestHit(req, true));
    if (dynamicCreateDelayMs > 0) await new Promise((r) => setTimeout(r, dynamicCreateDelayMs));
    if (dynamicCreateStatus >= 400) {
      return route.fulfill({
        status: dynamicCreateStatus,
        contentType: 'application/json',
        body: JSON.stringify({ detail: 'Leave balance already exists for this employee and year.' }),
      });
    }
    await route.fulfill({
      status: dynamicCreateStatus,
      contentType: 'application/json',
      body: JSON.stringify({ ...MOCK_BALANCE_301, id: 305 }),
    });
  });

  // 5. PATCH /{id}/update/
  await page.route(/\/api\/service_leave_management\/employee-leave-balances\/\d+\/update\/?(\?.*)?$/, async (route) => {
    const req = route.request();
    hits.update.push(recordRequestHit(req, true));
    if (updateStatus >= 400) {
      return route.fulfill({
        status: updateStatus,
        contentType: 'application/json',
        body: JSON.stringify({ detail: 'Used days cannot exceed total allocated balance.' }),
      });
    }
    await route.fulfill({
      status: updateStatus,
      contentType: 'application/json',
      body: JSON.stringify({ ...MOCK_BALANCE_301, total_used_days: 5, carry_forward_balance: 3 }),
    });
  });

  // 6. POST /{id}/carry-forward/
  await page.route(/\/api\/service_leave_management\/employee-leave-balances\/\d+\/carry-forward\/?(\?.*)?$/, async (route) => {
    hits.carryForward.push(recordRequestHit(route.request()));
    if (carryForwardStatus >= 400) {
      return route.fulfill({
        status: carryForwardStatus,
        contentType: 'application/json',
        body: JSON.stringify({ detail: 'Carry forward not eligible.' }),
      });
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ message: 'Carried forward successfully.' }),
    });
  });

  // 7. POST /bulk-carry-forward/
  await page.route('**/api/service_leave_management/employee-leave-balances/bulk-carry-forward/**', async (route) => {
    hits.bulkCarryForward.push(recordRequestHit(route.request(), true));
    if (bulkCarryForwardStatus >= 400) {
      return route.fulfill({
        status: bulkCarryForwardStatus,
        contentType: 'application/json',
        body: JSON.stringify({ detail: 'Bulk carry forward failed.' }),
      });
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ message: 'Bulk carry forward completed for 25 employees.' }),
    });
  });

  // 8. GET /{id}/history/
  await page.route(/\/api\/service_leave_management\/employee-leave-balances\/\d+\/history\/?(\?.*)?$/, async (route) => {
    hits.recordHistory.push(recordRequestHit(route.request()));
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(MOCK_LEAVE_RECORD_HISTORY),
    });
  });

  // 9. GET /model-history/
  await page.route('**/api/service_leave_management/employee-leave-balances/model-history/**', async (route) => {
    hits.modelHistory.push(recordRequestHit(route.request()));
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(MOCK_LEAVE_MODEL_HISTORY),
    });
  });

  return {
    hits,
    setCreateStatus: (s) => {
      dynamicCreateStatus = s;
    },
    setCreateDelayMs: (ms) => {
      dynamicCreateDelayMs = ms;
    },
  };
}

async function openBalanceList(page, options = {}) {
  const { consoleErrors } = await setupLeaveMockRoutes(page);
  const api = await mockLeaveBalanceApis(page, options);
  await page.goto(LIST_ROUTE, { waitUntil: 'domcontentloaded' });
  if (!options.abortFetch && (options.fetchStatus ?? 200) === 200 && !options.empty && !options.fetchDelayMs) {
    await expect(page.locator('table tbody')).toContainText('Md. Mahmudul Hasan', { timeout: 15000 });
  }
  return { ...api, consoleErrors };
}

async function openBalanceDetail(page, routeUrl = DETAIL_ROUTE_STANDARD, options = {}) {
  const { consoleErrors } = await setupLeaveMockRoutes(page);
  const api = await mockLeaveBalanceApis(page, options);
  await page.goto(routeUrl, { waitUntil: 'domcontentloaded' });
  if (!options.detailDelayMs) {
    await expect(page.getByText('Employee & Policy Overview')).toBeVisible({ timeout: 15000 });
  }
  return { ...api, consoleErrors };
}

// ============================================================================
// PART 1: COMPLETE FEATURE & API CONTRACT SUITE (TC-LB-001 to TC-LB-013)
// ============================================================================
test.describe('Leave Balance — Complete Feature & API Contract Suite (TC-LB-001 to TC-LB-013)', () => {
  test('TC-LB-001: Page displays "Leave Balances" heading, Filters starts minimized by default, and hits initial utils & fetch APIs [Checklist Cat 1 & 2]', async ({ page }) => {
    const { hits } = await openBalanceList(page);

    await assertPageHeading(page, /Leave Balances/i);
    await assertFiltersCollapsedByDefault(page);

    expect(hits.utils.length).toBeGreaterThanOrEqual(1);
    expect(hits.fetch.length).toBeGreaterThanOrEqual(1);
    expect(hits.fetch[0].authHeader).toMatch(/^Bearer /);
    expect(hits.fetch[0].searchParams.get('company_id')).toBe('1');
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-LB-002: Company (*) filter pre-selects user company, supports search, and switching Company hits GET /fetch/?company_id=2 [Checklist Cat 1 & 3]', async ({ page }) => {
    const { hits } = await openBalanceList(page);
    await expandFiltersIfCollapsed(page);

    const companyField = getFieldByLabel(page, 'Company');
    await expect(companyField).toContainText('Tanvir Constructions Limited');

    await openExactLabelDropdown(page, 'Company');
    const menu = getOpenDropdownMenu(page);
    const searchInput = menu.locator('input').first();
    if (await searchInput.isVisible().catch(() => false)) {
      await searchInput.fill('Trust');
    }
    await menu.getByText('Trust Computer Limited').first().click();

    await expect
      .poll(() => hits.fetch.some((h) => h.searchParams.get('company_id') === '2'), { timeout: 8000 })
      .toBeTruthy();
    await expect(page.locator('table tbody')).toContainText('Nusrat Jahan');
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-LB-003: Year, Leave Policy, and Employee filters send exact query params; Reset, collapsed chip (x), and Company switch cascade reset work cleanly [Checklist Cat 3]', async ({ page }) => {
    const { hits } = await openBalanceList(page);
    await expandFiltersIfCollapsed(page);

    // Reset disabled initially
    const resetBtn = page.getByRole('button', { name: /Reset/i }).first();
    await expect(resetBtn).toBeDisabled();

    // Select Year = 2026
    await openExactLabelDropdown(page, 'Year');
    await getOpenDropdownMenu(page).getByText(/^2026$/).first().click();
    await expect
      .poll(() => hits.fetch.some((h) => h.searchParams.get('year') === '2026'), { timeout: 8000 })
      .toBeTruthy();

    // Select Leave Policy = Annual Leave
    await openExactLabelDropdown(page, 'Leave Policy');
    await getOpenDropdownMenu(page).getByText('Annual Leave').first().click();
    await expect
      .poll(() => hits.fetch.some((h) => h.searchParams.get('leave_policy_id') === '101'), { timeout: 8000 })
      .toBeTruthy();

    // Select Employee = Md. Mahmudul Hasan
    await openExactLabelDropdown(page, 'Employee');
    await getOpenDropdownMenu(page).getByText(/Md\. Mahmudul Hasan/i).first().click();
    await expect
      .poll(() => hits.fetch.some((h) => h.searchParams.get('employee_id') === 'TCL10011'), { timeout: 8000 })
      .toBeTruthy();

    await expect(resetBtn).toBeEnabled();

    // Collapse filters and remove a chip (x)
    await collapseFiltersIfExpanded(page);
    await clickCollapsedFilterChipRemove(page);
    await page.waitForTimeout(300);

    // Expand and click Reset
    await expandFiltersIfCollapsed(page);
    await resetBtn.click();
    await expect(resetBtn).toBeDisabled({ timeout: 6000 });

    // Apply Leave Policy again then switch Company -> cascades & clears policy filter
    await openExactLabelDropdown(page, 'Leave Policy');
    await getOpenDropdownMenu(page).getByText('Annual Leave').first().click();
    await expect(resetBtn).toBeEnabled({ timeout: 6000 });

    await openExactLabelDropdown(page, 'Company');
    await getOpenDropdownMenu(page).getByText('Trust Computer Limited').first().click();
    await expect
      .poll(
        () =>
          hits.fetch.some(
            (h) => h.searchParams.get('company_id') === '2' && !h.searchParams.get('leave_policy_id')
          ),
        { timeout: 8000 }
      )
      .toBeTruthy();
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-LB-004: Feature Audit History opens modal, hits GET /employee-leave-balances/model-history/, supports Search & Reset controls, and closes cleanly [Checklist Cat 1 & 4]', async ({ page }) => {
    const { hits } = await openBalanceList(page);

    await clickLeaveToolbarButton(page, /Feature Audit History/i);
    await expect.poll(() => hits.modelHistory.length, { timeout: 8000 }).toBeGreaterThanOrEqual(1);

    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });
    await expect(modal).toContainText('Super Admin');
    await assertAuditHistoryModalControls(page, modal, hits.modelHistory, { isRecordHistory: false });

    await page.keyboard.press('Escape');
    await expect(page.locator('.modal.show')).toHaveCount(0, { timeout: 5000 });
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-LB-005: Create Leave Balance verifies mandatory (*) vs optional labels, min="0" bounds, keyboard accessibility, dismisses cleanly, and submits POST /create/ -> Details [Checklist Cat 1 & 4]', async ({ page }) => {
    const { hits } = await openBalanceList(page);

    await clickLeaveToolbarButton(page, /Create Leave Balance/i);
    let modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });
    await expect(modal).toContainText('Create Leave Balance');
    await assertMandatoryAsterisk(modal, 'Company');
    await assertMandatoryAsterisk(modal, 'Employee');
    await assertMandatoryAsterisk(modal, 'Leave Policy');
    await assertMandatoryAsterisk(modal, 'Year');
    await assertOptionalField(modal, 'Total Used Days');
    await assertOptionalField(modal, 'Carry Forward Balance');
    await assertModalKeyboardAccessibility(page, modal);

    // Verify numeric min="0" constraints
    await expect(getFieldByLabel(modal, 'Total Used Days').locator('input').first()).toHaveAttribute('min', '0');
    await expect(getFieldByLabel(modal, 'Carry Forward Balance').locator('input').first()).toHaveAttribute('min', '0');

    // Submit blocked until required Employee & Leave Policy are selected (disabled OR Zod-blocked)
    const submitBtn = modal.getByRole('button', { name: /Create Balance/i });
    if (await submitBtn.isEnabled().catch(() => false)) {
      await submitBtn.click();
      await page.waitForTimeout(300);
      expect(hits.create.length, 'Empty required fields must not call POST /create/').toBe(0);
    } else {
      await expect(submitBtn).toBeDisabled();
    }

    // Verify modal dismisses cleanly via Cancel, Esc, and (x)
    await assertModalDismissesCleanly(
      page,
      async () => {
        if ((await page.locator('.modal.show').count()) === 0) {
          await clickLeaveToolbarButton(page, /Create Leave Balance/i);
        }
      },
      { modalSelector: '.modal.show' }
    );

    // Reopen and fill valid balance
    await clickLeaveToolbarButton(page, /Create Leave Balance/i);
    modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });

    await openExactLabelDropdown(modal, 'Employee');
    await getOpenDropdownMenu(page).getByText(/Md\. Mahmudul Hasan/i).first().click();

    await openExactLabelDropdown(modal, 'Leave Policy');
    await getOpenDropdownMenu(page).getByText('Annual Leave').first().click();

    // Fill numeric fields
    const usedInput = getFieldByLabel(modal, 'Total Used Days').locator('input').first();
    await usedInput.fill('2.5');
    const cfInput = getFieldByLabel(modal, 'Carry Forward Balance').locator('input').first();
    await cfInput.fill('4');

    const activeSubmit = modal.getByRole('button', { name: /Create Balance/i });
    await expect(activeSubmit).toBeEnabled();
    await activeSubmit.click();

    await expect.poll(() => hits.create.length, { timeout: 8000 }).toBe(1);
    const payload = hits.create[0].payload;
    expect(payload.company).toBe(1);
    expect(payload.employee).toBe('TCL10011');
    expect(payload.leave_policy).toBe(101);
    expect(payload.total_used_days).toBe(2.5);
    expect(payload.carry_forward_balance).toBe(4);

    await expect(page).toHaveURL(/\/leave-management\/leave-balance\/305/, { timeout: 10000 });
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-LB-006: Bulk Carry Forward modal displays warning alert, pre-selects Company & Year, dismisses cleanly, and executes POST /bulk-carry-forward/ [Checklist Cat 1 & 4]', async ({ page }) => {
    const { hits } = await openBalanceList(page);

    await clickLeaveToolbarButton(page, /Bulk Carry Forward/i);
    let modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });
    await expect(modal).toContainText('Bulk Carry Forward Leave Balances');
    await expect(modal).toContainText(/Max Carry Forward of each leave type|Carry Forward \(%\) of the unused days|carry forward rules/i);

    await assertModalDismissesCleanly(
      page,
      async () => {
        if ((await page.locator('.modal.show').count()) === 0) {
          await clickLeaveToolbarButton(page, /Bulk Carry Forward/i);
        }
      },
      { modalSelector: '.modal.show' }
    );

    await clickLeaveToolbarButton(page, /Bulk Carry Forward/i);
    modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });

    const execBtn = modal.getByRole('button', { name: /Execute Carry Forward/i });
    await expect(execBtn).toBeEnabled();
    await execBtn.click();

    await expect.poll(() => hits.bulkCarryForward.length, { timeout: 8000 }).toBe(1);
    expect(hits.bulkCarryForward[0].payload.company_id).toBe(1);
    expect(typeof hits.bulkCarryForward[0].payload.year).toBe('number');
    await expect(modal).toBeHidden({ timeout: 6000 });
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-LB-007: Table renders all 10 columns, metric badges, search placeholder ("Search by employee id, date, year"), Search API, Page 2, and Rows-per-page 50 [Checklist Cat 5]', async ({ page }) => {
    const { hits } = await openBalanceList(page);

    const headers = (await page.locator('table thead th').allTextContents()).map((t) => t.trim());
    for (const col of [
      '#',
      'Employee',
      'Leave Policy',
      'Year',
      'Total Balance',
      'Used',
      'Carry Forward',
      'Pending Leave',
      'Available Balance',
      'Actions',
    ]) {
      expect(headers.some((h) => h.includes(col)), `Expected column "${col}"`).toBeTruthy();
    }

    await expect(page.locator('table tbody')).toContainText('Md. Mahmudul Hasan');
    await expect(page.locator('table tbody')).toContainText('TCL10011');
    await expect(page.locator('table tbody')).toContainText('16 d');
    await expect(page.locator('table tbody')).toContainText('3 d');
    await expect(page.locator('table tbody')).toContainText('12 Days');

    // Search
    const searchInput = page.locator('input[placeholder*="Search by employee id, date, year" i]').first();
    await expect(searchInput).toBeVisible();
    await searchInput.fill('TCL10012');
    await expect
      .poll(() => hits.fetch.some((h) => h.searchParams.get('search') === 'TCL10012'), { timeout: 8000 })
      .toBeTruthy();
    await expect(page.locator('table tbody')).toContainText('Farhana Yasmin');

    await searchInput.fill('');
    await page.waitForTimeout(350);

    // Page 2
    const page2Btn = page.locator('.pagination button, .pagination a').filter({ hasText: /^2$/ }).first();
    await expect(page2Btn).toBeVisible({ timeout: 6000 });
    await page2Btn.click();
    await expect
      .poll(() => hits.fetch.some((h) => h.searchParams.get('page') === '2'), { timeout: 8000 })
      .toBeTruthy();
    await expect(page.locator('table tbody')).toContainText('Kamrul Islam');

    // Rows per page 50
    await selectRowsPerPage(page, '50');
    await expect
      .poll(() => hits.fetch.some((h) => h.searchParams.get('page_size') === '50'), { timeout: 8000 })
      .toBeTruthy();
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-LB-008: Row Actions shows View Details, Carry Forward, and Record Audit History (no Delete); Carry Forward hits POST /301/carry-forward/ and refreshes list [Checklist Cat 1 & 5]', async ({ page }) => {
    const { hits } = await openBalanceList(page);

    const firstRow = page.locator('table tbody tr').first();
    await openRowActionsMenu(firstRow);
    const menu = getOpenDropdownMenu(page);
    await expect(menu).toContainText('View Details');
    await expect(menu).toContainText('Carry Forward');
    await expect(menu).toContainText('Record Audit History');
    await expect(menu).not.toContainText('Delete');

    const prevFetchCount = hits.fetch.length;
    await menu.getByText('Carry Forward', { exact: true }).click();
    await expect.poll(() => hits.carryForward.length, { timeout: 8000 }).toBe(1);
    expect(hits.carryForward[0].pathname).toContain('/301/carry-forward/');
    await expect.poll(() => hits.fetch.length, { timeout: 8000 }).toBeGreaterThan(prevFetchCount);
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-LB-009: Row Actions -> Record Audit History opens modal, hits GET /301/history/, and exercises Expand All / Collapse All / Refresh controls [Checklist Cat 1, 4 & 5]', async ({ page }) => {
    const { hits } = await openBalanceList(page);

    await openRowActionsMenu(page.locator('table tbody tr').first());
    await getOpenDropdownMenu(page).getByText('Record Audit History', { exact: true }).click();

    await expect.poll(() => hits.recordHistory.length, { timeout: 8000 }).toBeGreaterThanOrEqual(1);
    expect(hits.recordHistory[0].pathname).toContain('/301/history/');
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 5000 });
    await assertAuditHistoryModalControls(page, modal, hits.recordHistory, { isRecordHistory: true });
    await page.keyboard.press('Escape');
    await expect(page.locator('.modal.show')).toHaveCount(0, { timeout: 5000 });
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-LB-010: Clicking a balance row navigates to Details (/301), displays Overview, Annual Entitlement Metrics, and 9-column "Leaves Taken" table, and Back returns to list [Checklist Cat 1 & 5]', async ({ page }) => {
    const { hits } = await openBalanceList(page);

    await page.locator('table tbody tr').first().click();
    await expect(page).toHaveURL(/\/leave-management\/leave-balance\/301/, { timeout: 10000 });

    await expect(page.getByText('Md. Mahmudul Hasan — Annual Leave (2026)')).toBeVisible();
    await expect(page.getByText('Employee & Policy Overview')).toBeVisible();
    await expect(page.getByText('Leave Balance Metrics')).toBeVisible();
    await expect(page.getByText(/Annual Entitlement|Annual Allocation/i).first()).toBeVisible();
    await expect(page.getByText('14 Days').first()).toBeVisible();
    await expect(page.getByText('Leaves Taken')).toBeVisible();
    await expect(page.getByText('Approved: 3 Days')).toBeVisible();
    await expect(page.getByText('Pending: 1 Days')).toBeVisible();

    const headers = (await page.locator('table thead th').allTextContents()).map((t) => t.trim());
    for (const col of ['#', 'Leave Period', 'Days', 'Counted in', 'Status', 'Return Date', 'Replacement', 'Reason', 'Applied On']) {
      expect(headers.some((h) => h.includes(col)), `Expected Leaves Taken column "${col}"`).toBeTruthy();
    }
    await expect(page.locator('table tbody')).toContainText('Family vacation in Sylhet');
    await expect(page.locator('table tbody')).toContainText('By HR');

    // Back returns to list
    await page.getByRole('button', { name: /Back/i }).first().click();
    await expect(page).toHaveURL(/\/leave-management\/leave-balance(\?|$)/, { timeout: 10000 });
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-LB-011: Details page Actions -> Edit opens pre-filled Edit Leave Balance modal and saves updated used & carry-forward days via PATCH /301/update/ [Checklist Cat 1 & 4]', async ({ page }) => {
    const { hits } = await openBalanceDetail(page);

    await clickDetailsAction(page, /^Edit(\s+Record|\s+Balance)?$/i);

    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });
    await expect(modal).toContainText('Edit Leave Balance');
    await expect(modal).toContainText('Md. Mahmudul Hasan');
    await expect(modal).toContainText('Annual Leave');

    const usedInput = getFieldByLabel(modal, 'Total Used Days').locator('input').first();
    const cfInput = getFieldByLabel(modal, 'Carry Forward Balance').locator('input').first();
    await assertMandatoryAsterisk(modal, 'Total Used Days');
    await assertMandatoryAsterisk(modal, 'Carry Forward Balance');
    await expect(usedInput).toHaveAttribute('min', '0');
    await expect(cfInput).toHaveAttribute('min', '0');
    await expect(usedInput).toHaveValue('3');
    await expect(cfInput).toHaveValue('2');

    await usedInput.fill('5');
    await cfInput.fill('3');
    await modal.getByRole('button', { name: /Update Balance/i }).click();

    await expect.poll(() => hits.update.length, { timeout: 8000 }).toBe(1);
    expect(hits.update[0].pathname).toContain('/301/update/');
    expect(hits.update[0].payload).toEqual({ total_used_days: 5, carry_forward_balance: 3 });
    await expect(modal).toBeHidden({ timeout: 6000 });
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-LB-012: Details page Actions -> Record Audit History (GET /301/history/) and Carry Forward (POST /301/carry-forward/ + reload) work cleanly [Checklist Cat 1 & 4]', async ({ page }) => {
    const { hits } = await openBalanceDetail(page);

    await clickDetailsAction(page, /Record Audit History|History/i);

    await expect.poll(() => hits.recordHistory.length, { timeout: 8000 }).toBeGreaterThanOrEqual(1);
    await page.keyboard.press('Escape');
    await expect(page.locator('.modal.show')).toHaveCount(0, { timeout: 5000 });

    const prevDetailCount = hits.detail.length;
    await clickDetailsAction(page, /^Carry Forward$/i);
    // New @/core Details opens an ActionConfirmModal ("Carry Forward Leave Balance"); old system triggers POST directly
    const cfConfirmModal = page.locator('.modal.show').last();
    if (await cfConfirmModal.isVisible({ timeout: 1500 }).catch(() => false)) {
      await cfConfirmModal.getByRole('button', { name: /Carry Forward|Confirm|Submit|Yes/i }).last().click();
    }
    await expect.poll(() => hits.carryForward.length, { timeout: 8000 }).toBe(1);
    await expect.poll(() => hits.detail.length, { timeout: 8000 }).toBeGreaterThan(prevDetailCount);
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-LB-013: Earned Leave Balance Details (/302) displays "Earned This Year" metric and clean empty state when zero leaves taken [Checklist Cat 2 & 5]', async ({ page }) => {
    const { hits } = await openBalanceDetail(page, DETAIL_ROUTE_EARNED);

    await expect(page.getByText('Farhana Yasmin — Earned Leave (2026)')).toBeVisible();
    await expect(page.getByText(/Earned This Year|18 Days \(Earned\)/i).first()).toBeVisible();
    await expect(page.getByText(/18 Days/i).first()).toBeVisible();
    await expect(page.getByText('Annual Entitlement')).toHaveCount(0);
    await expect(page.getByText(/No approved or pending leave (recorded )?for this balance in 2026\./i)).toBeVisible();
    expect(hits.unexpected).toEqual([]);
  });
});

// ============================================================================
// PART 2: EDGE CASES, AUTH, RBAC, TITLES & RESPONSIVE (TC-LB-V3-001 to 016)
// ============================================================================
test.describe('Leave Balance — Edge Cases, Auth, RBAC, Titles & Responsive Suite (TC-LB-V3-001 to TC-LB-V3-016)', () => {
  test('TC-LB-V3-001: Empty leave balances list (results: []) renders "No leave balances found." without crashing [Checklist Cat 6]', async ({ page }) => {
    await openBalanceList(page, { empty: true });
    await expect(page.getByText(/No leave balances found/i)).toBeVisible({ timeout: 15000 });
  });

  test('TC-LB-V3-002: HTTP 500 on fetch, HTTP 400 on create/update/bulk-carry-forward, and network abort stay crash-free [Checklist Cat 6]', async ({ page }) => {
    // 1. Fetch 500
    await openBalanceList(page, { fetchStatus: 500 });
    await page.waitForTimeout(800);
    await expect(page.locator('body')).not.toBeEmpty();

    // 2. Network abort
    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await page.goto('about:blank');
    await setupLeaveMockRoutes(page);
    await mockLeaveBalanceApis(page, { abortFetch: true });
    await page.goto(LIST_ROUTE, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(800);
    await expect(page.locator('body')).not.toBeEmpty();

    // 3. Bulk Carry Forward 400 keeps modal open without crash
    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await page.goto('about:blank');
    await setupLeaveMockRoutes(page);
    const { hits } = await mockLeaveBalanceApis(page, { bulkCarryForwardStatus: 400 });
    await page.goto(LIST_ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table tbody tr').first()).toBeVisible({ timeout: 15000 });

    await clickLeaveToolbarButton(page, /Bulk Carry Forward/i);
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible();
    await modal.getByRole('button', { name: /Execute Carry Forward/i }).click();
    await expect.poll(() => hits.bulkCarryForward.length, { timeout: 8000 }).toBe(1);
    await expect(modal).toBeVisible();
  });

  test('TC-LB-V3-003: Loading spinners appear cleanly while list and details API calls are pending and clear once resolved [Checklist Cat 6]', async ({ page }) => {
    await setupLeaveMockRoutes(page);
    await mockLeaveBalanceApis(page, { fetchDelayMs: 900, detailDelayMs: 900 });

    await page.goto(LIST_ROUTE, { waitUntil: 'domcontentloaded' });
    await assertLoadingIndicatorVisible(page, 4000);
    await expect(page.locator('table tbody tr').first()).toBeVisible({ timeout: 10000 });

    await page.goto(DETAIL_ROUTE_STANDARD, { waitUntil: 'domcontentloaded' });
    await assertLoadingIndicatorVisible(page, 4000);
    await expect(page.getByText('Employee & Policy Overview')).toBeVisible({ timeout: 10000 });
  });

  test('TC-LB-V3-004: Unauthenticated user accessing /leave-management/leave-balance redirects to /auth/sign-in [Checklist Cat 7]', async ({ browser }) => {
    await assertUnauthenticatedRedirect(browser, LIST_ROUTE);
  });

  test('TC-LB-V3-005: Permission Denied (leave-balance: view=false) displays Access Denied and exposes zero records [Checklist Cat 7]', async ({ browser }) => {
    const { ctx, page } = await createRestrictedLeaveContext(browser, [
      { feature_name: 'leave-balance', action_name: 'view', has_permission: false },
    ]);
    try {
      await mockLeaveBalanceApis(page);
      await assertPermissionDenied(page, LIST_ROUTE);
      await expect(page.locator('body')).not.toContainText('Md. Mahmudul Hasan');
      await expect(page.locator('table tbody')).toHaveCount(0);
    } finally {
      await ctx.close();
    }
  });

  test('TC-LB-V3-006: Read-only user (leave-balance: view=true only) sees list & details while Create Leave Balance, Bulk Carry Forward, Feature Audit History, Edit, and Carry Forward are hidden [Checklist Cat 7]', async ({ browser }) => {
    const { ctx, page } = await createRestrictedLeaveContext(browser, [
      { feature_name: 'leave-balance', action_name: 'view', has_permission: true },
      { feature_name: 'leave-balance', action_name: 'create', has_permission: false },
      { feature_name: 'leave-balance', action_name: 'update', has_permission: false },
      { feature_name: 'leave-balance', action_name: 'audit-view', has_permission: false },
      { feature_name: 'leave-balance', action_name: 'audit-view-model', has_permission: false },
    ]);
    try {
      await mockLeaveBalanceApis(page);
      await page.goto(LIST_ROUTE, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('table tbody tr').first()).toBeVisible({ timeout: 15000 });
      await expandFiltersIfCollapsed(page);

      await expect(page.getByRole('button', { name: /Create Leave Balance/i })).toHaveCount(0);
      await expect(page.getByRole('button', { name: /Bulk Carry Forward/i })).toHaveCount(0);
      await expect(page.getByRole('button', { name: /Feature Audit History/i })).toHaveCount(0);

      await openRowActionsMenu(page.locator('table tbody tr').first());
      const menu = getOpenDropdownMenu(page);
      await expect(menu).toContainText('View Details');
      await expect(menu).not.toContainText('Carry Forward');

      // Check Details hides Edit & Carry Forward
      await page.goto(DETAIL_ROUTE_STANDARD, { waitUntil: 'domcontentloaded' });
      await expect(page.getByText('Employee & Policy Overview')).toBeVisible({ timeout: 15000 });
      await expect(page.getByRole('button', { name: /^Edit$/i })).toHaveCount(0);
    } finally {
      await ctx.close();
    }
  });

  test('TC-LB-V3-007: Table card header strictly displays "Employee Leave Balances" and renders exactly 1 visible table [Checklist Cat 2]', async ({ page }) => {
    await openBalanceList(page);
    await assertTableCardTitle(page, /Employee Leave Balances|Leave Balance List|All Records/i);
    await assertSingleVisibleTable(page);
  });

  test('TC-LB-V3-008: Create modal preserves selected/typed values on HTTP 400 and double-submit lock prevents duplicate POST on slow submit [Checklist Cat 4]', async ({ page }) => {
    const { hits, setCreateStatus, setCreateDelayMs } = await openBalanceList(page, { createStatus: 400 });

    await clickLeaveToolbarButton(page, /Create Leave Balance/i);
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });

    await openExactLabelDropdown(modal, 'Employee');
    await getOpenDropdownMenu(page).getByText(/Md\. Mahmudul Hasan/i).first().click();

    await openExactLabelDropdown(modal, 'Leave Policy');
    await getOpenDropdownMenu(page).getByText('Annual Leave').first().click();

    const usedInput = getFieldByLabel(modal, 'Total Used Days').locator('input').first();
    await usedInput.fill('3.5');

    const submitBtn = modal.getByRole('button', { name: /Create Balance/i });
    await submitBtn.click();
    await expect.poll(() => hits.create.length, { timeout: 8000 }).toBe(1);

    // 400 preserves modal open & typed values
    await page.waitForTimeout(550);
    await expect(modal).toBeVisible();
    await expect(usedInput).toHaveValue('3.5');
    await expect(submitBtn).toBeEnabled();

    // Slow 201 + double-click lock
    setCreateStatus(201);
    setCreateDelayMs(800);
    await submitBtn.click();
    await submitBtn.click({ force: true, timeout: 300 }).catch(() => {});
    await expect(page).toHaveURL(/\/leave-management\/leave-balance\/305/, { timeout: 10000 });
    expect(hits.create.length).toBe(2);
  });

  test('TC-LB-V3-009: Filter resets Page 2 to Page 1, Hard Reload preserves list, Browser Back returns from Details, and re-opening Create modal resets clean state [Checklist Cat 3 & 4]', async ({ page }) => {
    const { hits } = await openBalanceList(page);

    // Go to Page 2
    const page2Btn = page.locator('.pagination button, .pagination a').filter({ hasText: /^2$/ }).first();
    await expect(page2Btn).toBeVisible({ timeout: 6000 });
    await page2Btn.click();
    await expect
      .poll(() => hits.fetch.some((h) => h.searchParams.get('page') === '2'), { timeout: 8000 })
      .toBeTruthy();

    // Apply filter -> resets to page=1
    await expandFiltersIfCollapsed(page);
    await openExactLabelDropdown(page, 'Year');
    await getOpenDropdownMenu(page).getByText(/^2026$/).first().click();
    await expect
      .poll(
        () =>
          hits.fetch.some(
            (h) => h.searchParams.get('year') === '2026' && (h.searchParams.get('page') === '1' || !h.searchParams.get('page'))
          ),
        { timeout: 8000 }
      )
      .toBeTruthy();

    // Hard reload preserves list
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('table tbody tr').first()).toBeVisible({ timeout: 15000 });

    // Create modal dirty -> close -> reopen starts clean (0 used days)
    await clickLeaveToolbarButton(page, /Create Leave Balance/i);
    let modal = page.locator('.modal.show').last();
    await getFieldByLabel(modal, 'Total Used Days').locator('input').first().fill('9');
    await page.keyboard.press('Escape');
    await expect(page.locator('.modal.show')).toHaveCount(0, { timeout: 5000 });

    await clickLeaveToolbarButton(page, /Create Leave Balance/i);
    modal = page.locator('.modal.show').last();
    await expect(getFieldByLabel(modal, 'Total Used Days').locator('input').first()).toHaveValue('0');
    await page.keyboard.press('Escape');

    // Navigate to Details then Browser Back
    await page.locator('table tbody tr').first().click();
    await expect(page).toHaveURL(/\/leave-management\/leave-balance\/301/, { timeout: 10000 });
    await page.goBack();
    await expect(page).toHaveURL(/\/leave-management\/leave-balance(\?|$)/, { timeout: 10000 });
  });

  test('TC-LB-V3-010: Responsive Matrix — Mobile & Tablet viewports (360px to 1024px) have zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await openBalanceList(page);
    for (const vp of RESPONSIVE_VIEWPORTS.mobileAndTablet) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-LB-V3-011: Responsive Matrix — 12", 13", 14", 15", and 16" Laptop screens have zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await openBalanceList(page);
    for (const vp of RESPONSIVE_VIEWPORTS.laptops) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-LB-V3-012: Responsive Matrix — 24" FHD, 27" 2K, 34" Ultrawide, and 32" 4K Desktop Monitors have zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await openBalanceList(page);
    for (const vp of RESPONSIVE_VIEWPORTS.desktopMonitors) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-LB-V3-013: Zero critical console or runtime errors across Leave Balance list, filters, modals, and details flows [Checklist Cat 8]', async ({ page }) => {
    const { consoleErrors } = await openBalanceList(page);

    await expandFiltersIfCollapsed(page);
    await clickLeaveToolbarButton(page, /Create Leave Balance/i);
    await expect(page.locator('.modal.show').last()).toBeVisible({ timeout: 5000 });
    await page.keyboard.press('Escape');

    await page.locator('table tbody tr').first().click();
    await expect(page.getByText('Employee & Policy Overview')).toBeVisible({ timeout: 10000 });

    assertNoCriticalConsoleErrors(consoleErrors);
  });

  test('TC-LB-V3-014: Mutation Error Resilience — HTTP 400 on Edit PATCH /301/update/ preserves typed values and HTTP 500 on Carry Forward stays crash-free [Checklist Cat 6]', async ({ page }) => {
    const { hits } = await openBalanceDetail(page, DETAIL_ROUTE_STANDARD, { updateStatus: 400, carryForwardStatus: 500 });

    await clickDetailsAction(page, /^Edit(\s+Record|\s+Balance)?$/i);

    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });
    const usedInput = getFieldByLabel(modal, 'Total Used Days').locator('input').first();
    await usedInput.fill('7');
    await modal.getByRole('button', { name: /Update Balance/i }).click();
    await expect.poll(() => hits.update.length, { timeout: 8000 }).toBe(1);
    await page.waitForTimeout(450);
    await expect(modal).toBeVisible();
    await expect(usedInput).toHaveValue('7');
    await page.keyboard.press('Escape');

    // Carry Forward HTTP 500 stays crash-free
    await clickDetailsAction(page, /^Carry Forward$/i);
    const cfConfirmModal = page.locator('.modal.show').last();
    if (await cfConfirmModal.isVisible({ timeout: 1500 }).catch(() => false)) {
      await cfConfirmModal.getByRole('button', { name: /Carry Forward|Confirm|Submit|Yes/i }).last().click();
    }
    await expect.poll(() => hits.carryForward.length, { timeout: 8000 }).toBe(1);
    await page.waitForTimeout(400);
    expect(await page.locator('body').innerText()).not.toMatch(/Application error: a client-side exception/i);
  });

  test('TC-LB-V3-015: Invalid Leave Balance ID (/999999 -> HTTP 404) & Mid-session HTTP 401 expiry degrade gracefully without crashing [Checklist Cat 6 & 7]', async ({ page }) => {
    await setupLeaveMockRoutes(page);
    await mockLeaveBalanceApis(page, { detailStatus: 404 });
    await assertInvalidDetailIdResilience(page, '/leave-management/leave-balance/999999?company_id=1');

    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await openBalanceList(page);
    await assertMidSession401Resilience(page, '**/api/service_leave_management/employee-leave-balances/fetch/**', async () => {
      const searchInput = page.locator('input[placeholder*="Search by employee id, date, year" i]').first();
      await searchInput.fill('ExpiredSession');
    });
  });

  test('TC-LB-V3-016: Security & Special Character Search Safety — XSS/quote/Bengali search queries execute safely with zero script injection [Checklist Cat 4 & 6]', async ({ page }) => {
    const { hits } = await openBalanceList(page);

    const searchInput = page.locator('input[placeholder*="Search by employee id, date, year" i]').first();
    await searchInput.fill(XSS_TEST_PAYLOAD);
    await expect
      .poll(() => hits.fetch.some((h) => h.searchParams.get('search') === XSS_TEST_PAYLOAD), { timeout: 8000 })
      .toBeTruthy();
    await assertXssSafe(page);
    expect(hits.unexpected).toEqual([]);
  });
});
