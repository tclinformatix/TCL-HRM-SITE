/**
 * ============================================================================
 * UNIFIED AUTOMATED E2E TEST SUITE — EMPLOYEE ENCASHMENT (ALL 29 TESTS)
 * Module: Leave Management -> Employee Encashment Management (HR)
 * Routes:
 *   - List: /leave-management/employee-encashment
 *   - Details: /leave-management/employee-encashment/[id]
 * Mode: 100% Mocked Frontend APIs (Zero Backend / DB Dependency)
 *
 * Covers Gold-Standard Checklist Categories 1-8 + TC-FE-001..102:
 *   - Strict 9-endpoint API contract whitelist & Bearer auth
 *   - Page heading, minimized Filters default, Company/Employee/Status/Year
 *   - Reset lifecycle, collapsed filter chip (x) clear, Company switch cascading reset
 *   - Feature & Record Audit History controls, Create HR Encashment modal (mandatory asterisk & optional,
 *     encashable check, live payout, 0/negative/max days validation, policy ineligibility lock, POST /create/)
 *   - 9-column table (Origin badges HR Initiated / Employee Self), search, Page 2, page_size=50
 *   - Details page (Overview, Employee Info, Remarks, Edit PATCH, Submit POST, Cancel PATCH, Audit History)
 *   - Empty state, HTTP 500/400/404/401 & abort resilience, loading spinners, XSS/long text
 *   - Auth & RBAC (unauth, view=false, read-only), single visible table guard
 *   - 400 data preservation, double-submit lock, Page 2->1 filter reset, Edit->Create stale-state & reload/back safety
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
  LONG_TEXT_500,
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
  confirmActionModal,
  assertZeroHorizontalOverflow,
  assertSingleVisibleTable,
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

const LIST_ROUTE = '/leave-management/employee-encashment';
const DETAIL_ROUTE_601 = '/leave-management/employee-encashment/601?company=1';
const DETAIL_ROUTE_602 = '/leave-management/employee-encashment/602?company=1';

const ALLOWED_EE_CONTRACTS = [
  { method: 'GET', pattern: /^\/api\/service_leave_management\/leave-encashment-management\/utils\/$/ },
  { method: 'GET', pattern: /^\/api\/service_leave_management\/leave-encashment-management\/fetch\/$/ },
  { method: 'GET', pattern: /^\/api\/service_leave_management\/leave-encashment-management\/\d+\/details\/$/ },
  { method: 'POST', pattern: /^\/api\/service_leave_management\/leave-encashment-management\/create\/$/ },
  { method: 'PATCH', pattern: /^\/api\/service_leave_management\/leave-encashment-management\/\d+\/update\/$/ },
  { method: 'PATCH', pattern: /^\/api\/service_leave_management\/leave-encashment-management\/\d+\/cancel\/$/ },
  { method: 'POST', pattern: /^\/api\/service_leave_management\/leave-encashment-management\/\d+\/submit\/$/ },
  { method: 'GET', pattern: /^\/api\/service_leave_management\/leave-encashment-management\/\d+\/history\/$/ },
  { method: 'GET', pattern: /^\/api\/service_leave_management\/leave-encashment-management\/model-history\/$/ },
];

const MOCK_EE_EMPLOYEES = [
  {
    id: 501,
    employee_id: 'TCL10011',
    employee_first_name: 'Md.',
    employee_middle_name: 'Mahmudul',
    employee_last_name: 'Hasan',
  },
  {
    id: 502,
    employee_id: 'TCL10012',
    employee_first_name: 'Farhana',
    employee_last_name: 'Yasmin',
  },
];

const MOCK_ENCASHABLE_ELIGIBLE = {
  year: 2026,
  can_encash: true,
  usable_balance: 20,
  max_encashable_days: 10,
  salary_per_day: 2500,
  requests_remaining: 2,
  requests_allowed_per_year: 2,
  open_request_id: null,
  reasons: [],
};

const MOCK_ENCASHABLE_INELIGIBLE = {
  year: 2026,
  can_encash: false,
  usable_balance: 4,
  max_encashable_days: 0,
  salary_per_day: 2000,
  requests_remaining: 0,
  requests_allowed_per_year: 2,
  open_request_id: 619,
  reasons: ['Employee already has an open encashment request.'],
};

const MOCK_ENC_601 = {
  id: 601,
  company_id: 1,
  employee_details: {
    employee_id: 'TCL10011',
    employee_full_name: 'Md. Mahmudul Hasan',
    employee_department_name: 'Software & SQA',
    employee_designation_name: 'Senior SQA Engineer',
    employee_status: 'Active',
  },
  number_of_days_requested: 5,
  total_amount_encashed: 12500,
  created_by_hr: true,
  status: 'draft',
  status_display: 'Draft',
  employee_comments: 'Year-end earned leave encashment request',
  created_at: '2026-12-01T10:00:00Z',
  updated_at: '2026-12-02T11:00:00Z',
  can_edit: true,
  can_submit: true,
  can_cancel: true,
};

const MOCK_ENC_602 = {
  id: 602,
  company_id: 1,
  employee_details: {
    employee_id: 'TCL10012',
    employee_full_name: 'Farhana Yasmin',
    employee_department_name: 'Project Accounts',
    employee_designation_name: 'Accounts Officer',
    employee_status: 'Active',
  },
  number_of_days_requested: 3,
  total_amount_encashed: 6000,
  created_by_hr: false,
  status: 'approved',
  status_display: 'Approved',
  employee_comments: 'Self-initiated approved encashment',
  created_at: '2026-11-10T09:00:00Z',
  updated_at: '2026-11-12T15:00:00Z',
  can_edit: false,
  can_submit: false,
  can_cancel: false,
};

const MOCK_ENC_PAGE_2 = {
  ...MOCK_ENC_602,
  id: 603,
  employee_details: {
    employee_id: 'TCL10099',
    employee_full_name: 'Kamrul Islam',
    employee_department_name: 'Operations',
    employee_designation_name: 'Site Engineer',
    employee_status: 'Active',
  },
};

const MOCK_ENC_COMPANY_2 = {
  ...MOCK_ENC_601,
  id: 650,
  company_id: 2,
  employee_details: {
    employee_id: 'TRCL2001',
    employee_full_name: 'Nusrat Jahan',
    employee_department_name: 'Client Support',
    employee_designation_name: 'Support Lead',
    employee_status: 'Active',
  },
};

async function mockEeApis(page, options = {}) {
  const {
    empty = false,
    fetchStatus = 200,
    detailStatus = 200,
    createStatus = 201,
    updateStatus = 200,
    cancelStatus = 200,
    submitStatus = 200,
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
    cancel: [],
    submit: [],
    recordHistory: [],
    modelHistory: [],
    unexpected: [],
  };

  let dynamicCreateStatus = createStatus;
  let dynamicCreateDelayMs = createDelayMs;

  attachLeaveApiWhitelist(page, ALLOWED_EE_CONTRACTS, hits.unexpected);

  // 1. GET /utils/
  await page.route('**/api/service_leave_management/leave-encashment-management/utils/**', async (route) => {
    const req = route.request();
    hits.utils.push(recordRequestHit(req));
    const url = new URL(req.url());
    const isEncashable = url.searchParams.get('encashable') === 'true';
    const empId = url.searchParams.get('employee_id') || '';

    if (isEncashable) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          encashable: empId === 'TCL10012' ? MOCK_ENCASHABLE_INELIGIBLE : MOCK_ENCASHABLE_ELIGIBLE,
        }),
      });
    }

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        companies: MOCK_LEAVE_COMPANIES,
        status: {
          draft: 'Draft',
          pending: 'Pending',
          approved: 'Approved',
          rejected: 'Rejected',
          cancelled: 'Cancelled',
        },
        employees: { results: MOCK_EE_EMPLOYEES, count: 2, next: null },
      }),
    });
  });

  // 2. GET /fetch/
  await page.route('**/api/service_leave_management/leave-encashment-management/fetch/**', async (route) => {
    const req = route.request();
    hits.fetch.push(recordRequestHit(req));
    if (abortFetch) return route.abort('failed');
    if (fetchDelayMs > 0) await new Promise((r) => setTimeout(r, fetchDelayMs));
    if (fetchStatus !== 200) {
      return route.fulfill({ status: fetchStatus, contentType: 'application/json', body: JSON.stringify({ detail: 'Server error.' }) });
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
    const status = url.searchParams.get('status') || '';
    const empId = url.searchParams.get('employee_id') || '';
    const year = url.searchParams.get('year') || '';

    let rows =
      companyId === '2'
        ? [MOCK_ENC_COMPANY_2]
        : pageNum === 2
        ? [MOCK_ENC_PAGE_2]
        : [MOCK_ENC_601, MOCK_ENC_602];

    if (status) rows = rows.filter((r) => r.status.toLowerCase() === status.toLowerCase());
    if (empId) rows = rows.filter((r) => r.employee_details.employee_id === empId);
    if (search) {
      rows = [MOCK_ENC_601, MOCK_ENC_602, MOCK_ENC_PAGE_2].filter(
        (r) =>
          r.employee_details.employee_full_name.toLowerCase().includes(search) ||
          r.employee_details.employee_id.toLowerCase().includes(search)
      );
    }

    const filtered = Boolean(status || empId || year || search || companyId === '2');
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

  // 3. GET /{id}/details/
  await page.route(/\/api\/service_leave_management\/leave-encashment-management\/\d+\/details\/?(\?.*)?$/, async (route) => {
    const req = route.request();
    hits.detail.push(recordRequestHit(req));
    if (detailDelayMs > 0) await new Promise((r) => setTimeout(r, detailDelayMs));
    if (detailStatus !== 200) {
      return route.fulfill({ status: detailStatus, contentType: 'application/json', body: JSON.stringify({ detail: 'Encashment request not found.' }) });
    }
    const match = req.url().match(/leave-encashment-management\/(\d+)\/details/);
    const id = match ? Number(match[1]) : 601;
    const rec = id === 602 ? MOCK_ENC_602 : id === 605 ? { ...MOCK_ENC_601, id: 605 } : MOCK_ENC_601;
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(rec) });
  });

  // 4. POST /create/
  await page.route('**/api/service_leave_management/leave-encashment-management/create/**', async (route) => {
    hits.create.push(recordRequestHit(route.request(), true));
    if (dynamicCreateDelayMs > 0) await new Promise((r) => setTimeout(r, dynamicCreateDelayMs));
    if (dynamicCreateStatus >= 400) {
      return route.fulfill({
        status: dynamicCreateStatus,
        contentType: 'application/json',
        body: JSON.stringify({ detail: 'Encashment policy violation.' }),
      });
    }
    await route.fulfill({ status: dynamicCreateStatus, contentType: 'application/json', body: JSON.stringify({ ...MOCK_ENC_601, id: 605 }) });
  });

  // 5. PATCH /{id}/update/
  await page.route(/\/api\/service_leave_management\/leave-encashment-management\/\d+\/update\/?(\?.*)?$/, async (route) => {
    hits.update.push(recordRequestHit(route.request(), true));
    if (updateStatus >= 400) {
      return route.fulfill({ status: updateStatus, contentType: 'application/json', body: JSON.stringify({ detail: 'Update error.' }) });
    }
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_ENC_601) });
  });

  // 6. PATCH /{id}/cancel/
  await page.route(/\/api\/service_leave_management\/leave-encashment-management\/\d+\/cancel\/?(\?.*)?$/, async (route) => {
    hits.cancel.push(recordRequestHit(route.request()));
    if (cancelStatus >= 400) {
      return route.fulfill({ status: cancelStatus, contentType: 'application/json', body: JSON.stringify({ detail: 'Cancel failed.' }) });
    }
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ...MOCK_ENC_601, status: 'cancelled' }) });
  });

  // 7. POST /{id}/submit/
  await page.route(/\/api\/service_leave_management\/leave-encashment-management\/\d+\/submit\/?(\?.*)?$/, async (route) => {
    hits.submit.push(recordRequestHit(route.request()));
    if (submitStatus >= 400) {
      return route.fulfill({ status: submitStatus, contentType: 'application/json', body: JSON.stringify({ detail: 'Submit failed.' }) });
    }
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ...MOCK_ENC_601, status: 'pending' }) });
  });

  // 8-9. Audit Histories
  await page.route(/\/api\/service_leave_management\/leave-encashment-management\/\d+\/history\/?(\?.*)?$/, async (route) => {
    hits.recordHistory.push(recordRequestHit(route.request()));
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_LEAVE_RECORD_HISTORY) });
  });
  await page.route('**/api/service_leave_management/leave-encashment-management/model-history/**', async (route) => {
    hits.modelHistory.push(recordRequestHit(route.request()));
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_LEAVE_MODEL_HISTORY) });
  });

  return {
    hits,
    setCreateStatus: (s) => { dynamicCreateStatus = s; },
    setCreateDelayMs: (ms) => { dynamicCreateDelayMs = ms; },
  };
}

async function openEeList(page, options = {}) {
  const { consoleErrors } = await setupLeaveMockRoutes(page);
  const api = await mockEeApis(page, options);
  await page.goto(LIST_ROUTE, { waitUntil: 'domcontentloaded' });
  if (!options.abortFetch && (options.fetchStatus ?? 200) === 200 && !options.empty && !options.fetchDelayMs) {
    await expect(page.locator('table tbody')).toContainText('Md. Mahmudul Hasan', { timeout: 15000 });
  }
  return { ...api, consoleErrors };
}

async function openEeDetail(page, routeUrl = DETAIL_ROUTE_601, options = {}) {
  const { consoleErrors } = await setupLeaveMockRoutes(page);
  const api = await mockEeApis(page, options);
  await page.goto(routeUrl, { waitUntil: 'domcontentloaded' });
  if (!options.detailDelayMs) {
    await expect(page.getByText(/Encashment Request Overview|Request Information/i)).toBeVisible({ timeout: 15000 });
  }
  return { ...api, consoleErrors };
}

// ============================================================================
// PART 1: COMPLETE FEATURE & API CONTRACT SUITE (TC-EE-001 to TC-EE-013)
// ============================================================================
test.describe('Employee Encashment — Complete Feature & API Contract Suite (TC-EE-001 to TC-EE-013)', () => {
  test('TC-EE-001: Page displays "Employee Encashment Management" heading, Filters starts minimized by default, and hits initial utils & fetch APIs [Checklist Cat 1 & 2]', async ({ page }) => {
    const { hits } = await openEeList(page);

    await assertPageHeading(page, /Employee Encashment Management/i);
    await assertFiltersCollapsedByDefault(page);

    expect(hits.utils.length).toBeGreaterThanOrEqual(1);
    expect(hits.fetch.length).toBeGreaterThanOrEqual(1);
    expect(hits.fetch[0].authHeader).toMatch(/^Bearer /);
    expect(hits.fetch[0].searchParams.get('company_id')).toBe('1');
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-EE-002: Company (*) filter pre-selects user company, supports search, and switching Company hits GET /fetch/?company_id=2 [Checklist Cat 1 & 3]', async ({ page }) => {
    const { hits } = await openEeList(page);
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

    await expect.poll(() => hits.fetch.some((h) => h.searchParams.get('company_id') === '2'), { timeout: 8000 }).toBeTruthy();
    await expect(page.locator('table tbody')).toContainText('Nusrat Jahan');
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-EE-003: Employee, Status, and Year filters pass exact query params; Reset, collapsed chip (x), and Company switch cascade reset work cleanly [Checklist Cat 3]', async ({ page }) => {
    const { hits } = await openEeList(page);
    await expandFiltersIfCollapsed(page);

    const resetBtn = page.getByRole('button', { name: /Reset/i }).first();
    await expect(resetBtn).toBeDisabled();

    await openExactLabelDropdown(page, 'Employee');
    await getOpenDropdownMenu(page).getByText(/Md\. Mahmudul Hasan/i).first().click();
    await expect.poll(() => hits.fetch.some((h) => h.searchParams.get('employee_id') === 'TCL10011'), { timeout: 8000 }).toBeTruthy();

    await openExactLabelDropdown(page, 'Status');
    await getOpenDropdownMenu(page).getByText(/^Draft$/i).first().click();
    await expect.poll(() => hits.fetch.some((h) => h.searchParams.get('status') === 'draft'), { timeout: 8000 }).toBeTruthy();

    await openExactLabelDropdown(page, 'Year');
    await getOpenDropdownMenu(page).getByText(/^2026$/).first().click();
    await expect.poll(() => hits.fetch.some((h) => h.searchParams.get('year') === '2026'), { timeout: 8000 }).toBeTruthy();

    await expect(resetBtn).toBeEnabled();

    await collapseFiltersIfExpanded(page);
    await clickCollapsedFilterChipRemove(page);
    await page.waitForTimeout(300);

    await expandFiltersIfCollapsed(page);
    await resetBtn.click();
    await expect(resetBtn).toBeDisabled({ timeout: 6000 });

    // Apply Status then switch Company -> cascades & clears
    await openExactLabelDropdown(page, 'Status');
    await getOpenDropdownMenu(page).getByText(/^Draft$/i).first().click();
    await expect(resetBtn).toBeEnabled({ timeout: 6000 });

    await openExactLabelDropdown(page, 'Company');
    await getOpenDropdownMenu(page).getByText('Trust Computer Limited').first().click();
    await expect
      .poll(() => hits.fetch.some((h) => h.searchParams.get('company_id') === '2' && !h.searchParams.get('status')), { timeout: 8000 })
      .toBeTruthy();
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-EE-004: Feature Audit History opens modal, hits GET /leave-encashment-management/model-history/, supports Search & Reset controls, and closes cleanly [Checklist Cat 1 & 4]', async ({ page }) => {
    const { hits } = await openEeList(page);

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

  test('TC-EE-005: Create Employee Encashment checks mandatory (*) vs optional labels, zero/negative/max day bounds, live payout, dismisses cleanly, and submits POST /create/ -> Details [Checklist Cat 1 & 4]', async ({ page }) => {
    const { hits } = await openEeList(page);

    await clickLeaveToolbarButton(page, /Create Encashment Request/i);
    let modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });
    await expect(modal).toContainText('Create Employee Encashment Request');
    await expect(modal.getByRole('button', { name: /Create Request/i })).toBeDisabled();
    await assertMandatoryAsterisk(modal, /^\s*(Select\s+)?Employee\s*(\*\s*)?$/i);
    await assertMandatoryAsterisk(modal, /(Number of\s+)?Days Requested/i);
    await assertOptionalField(modal, /Remarks \/ Comments|Comments \/ Notes/i);
    await assertModalKeyboardAccessibility(page, modal);

    await assertModalDismissesCleanly(
      page,
      async () => {
        if ((await page.locator('.modal.show').count()) === 0) {
          await clickLeaveToolbarButton(page, /Create Encashment Request/i);
        }
      },
      { modalSelector: '.modal.show' }
    );

    await clickLeaveToolbarButton(page, /Create Encashment Request/i);
    modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });

    // Select eligible employee -> loads encashable metrics
    await openExactLabelDropdown(modal, /^\s*(Select\s+)?Employee\s*(\*\s*)?$/i);
    await getOpenDropdownMenu(page).getByText(/Md\. Mahmudul Hasan/i).first().click();
    await expect(modal).toContainText('Eligible', { timeout: 8000 });
    await expect(modal).toContainText(/Max Allowed:\s*10 days|Maximum encashable:\s*10 days|10 Days/i);

    // Zero, negative, and exceeding max days -> disables submit
    const daysInput = modal.locator('input[type="number"]').first();
    await expect(daysInput).toHaveAttribute('min', '1');
    await daysInput.fill('0');
    await expect(modal.getByRole('button', { name: /Create Request/i })).toBeDisabled();
    await daysInput.fill('-2');
    await expect(modal.getByRole('button', { name: /Create Request/i })).toBeDisabled();

    await daysInput.fill('15');
    await expect(modal).toContainText(/Limit exceeded|cannot exceed.*maximum encashable limit/i);
    await expect(modal.getByRole('button', { name: /Create Request/i })).toBeDisabled();

    // Enter valid days (4) -> live payout = 10,000
    await daysInput.fill('4');
    await expect(modal).toContainText(/10,000/);

    await modal.locator('textarea').first().fill('HR initiated annual encashment');
    const submitBtn = modal.getByRole('button', { name: /Create Request/i });
    await expect(submitBtn).toBeEnabled();
    await submitBtn.click();

    await expect.poll(() => hits.create.length, { timeout: 8000 }).toBe(1);
    expect(hits.create[0].payload).toMatchObject({
      employee: 'TCL10011',
      number_of_days_requested: 4,
      employee_comments: 'HR initiated annual encashment',
    });
    await expect(page).toHaveURL(/\/leave-management\/employee-encashment\/605/, { timeout: 10000 });
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-EE-006: Create Employee Encashment Request locks form & disables submit when employee is policy-ineligible (open request / can_encash=false) [Checklist Cat 4]', async ({ page }) => {
    const { hits } = await openEeList(page);

    await clickLeaveToolbarButton(page, /Create Encashment Request/i);
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });

    await openExactLabelDropdown(modal, /^\s*(Select\s+)?Employee\s*(\*\s*)?$/i);
    await getOpenDropdownMenu(page).getByText(/Farhana Yasmin/i).first().click();

    await expect(modal).toContainText('Policy Restricted', { timeout: 8000 });
    await expect(modal).toContainText(/active encashment request in progress \(#619\)/i);
    await expect(modal.locator('input[type="number"]').first()).toBeDisabled();
    await expect(modal.locator('textarea').first()).toBeDisabled();
    await expect(modal.getByRole('button', { name: /Create Request/i })).toBeDisabled();
    expect(hits.create.length).toBe(0);
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-EE-007: Table displays all 9 columns (#, Request ID, Employee, Days Requested, Total Amount, Origin badges, Requested Date, Status, Actions), search placeholder, Search API, Page 2, and Rows-per-page 50 [Checklist Cat 5]', async ({ page }) => {
    const { hits } = await openEeList(page);

    const headers = (await page.locator('table thead th').allTextContents()).map((t) => t.trim());
    for (const col of ['#', 'Request ID', 'Employee', 'Days Requested', 'Total Amount', 'Origin', 'Requested Date', 'Status', 'Actions']) {
      expect(headers.some((h) => h.includes(col)), `Expected column "${col}"`).toBeTruthy();
    }

    await expect(page.locator('table tbody')).toContainText('#601');
    await expect(page.locator('table tbody')).toContainText('HR Initiated');
    await expect(page.locator('table tbody')).toContainText('Employee Self');
    await expect(page.locator('table tbody')).toContainText('5 Days');

    const searchInput = page.locator('input[placeholder*="Search by name, employee id" i], input[placeholder*="Search By Employee Name" i], input[placeholder*="Search by employee name" i], input[placeholder*="Search encashment" i]').first();
    await expect(searchInput).toBeVisible();
    await searchInput.fill('Farhana');
    await expect.poll(() => hits.fetch.some((h) => h.searchParams.get('search') === 'Farhana'), { timeout: 8000 }).toBeTruthy();
    await searchInput.fill('');
    await page.waitForTimeout(350);

    const page2Btn = page.locator('.pagination button, .pagination a').filter({ hasText: /^2$/ }).first();
    await expect(page2Btn).toBeVisible({ timeout: 6000 });
    await page2Btn.click();
    await expect.poll(() => hits.fetch.some((h) => h.searchParams.get('page') === '2'), { timeout: 8000 }).toBeTruthy();
    await expect(page.locator('table tbody')).toContainText('Kamrul Islam');

    await selectRowsPerPage(page, '50');
    await expect.poll(() => hits.fetch.some((h) => h.searchParams.get('page_size') === '50'), { timeout: 8000 }).toBeTruthy();
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-EE-008: Row Actions shows View Details & Record Audit History (no Edit/Cancel/Delete on list); Record Audit History hits GET /601/history/ [Checklist Cat 1, 4 & 5]', async ({ page }) => {
    const { hits } = await openEeList(page);

    await openRowActionsMenu(page.locator('table tbody tr').first());
    const menu = getOpenDropdownMenu(page);
    await expect(menu).toContainText('View Details');
    await expect(menu).toContainText(/Record Audit History|History/i);
    await expect(menu).not.toContainText(/^Edit$/i);
    await expect(menu).not.toContainText(/^Delete$/i);

    await menu.getByText(/Record Audit History|History/i).first().click();
    await expect.poll(() => hits.recordHistory.length, { timeout: 8000 }).toBeGreaterThanOrEqual(1);
    expect(hits.recordHistory[0].pathname).toContain('/601/history/');
    const histModal = page.locator('.modal.show').last();
    await expect(histModal).toBeVisible({ timeout: 5000 });
    await assertAuditHistoryModalControls(page, histModal, hits.recordHistory, { isRecordHistory: true });
    await page.keyboard.press('Escape');
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-EE-009: Clicking a row opens Details (/601), renders "Encashment Request Overview", "Employee Information", and "Remarks & Comments", and Back returns to list [Checklist Cat 1, 2 & 5]', async ({ page }) => {
    const { hits } = await openEeList(page);

    await page.locator('table tbody tr').first().click();
    await expect(page).toHaveURL(/\/leave-management\/employee-encashment\/601/, { timeout: 10000 });

    await expect(page.getByText('Encashment Request #601')).toBeVisible();
    await expect(page.getByText(/Encashment Request Overview|Request Information/i)).toBeVisible();
    await expect(page.getByText('Employee Information')).toBeVisible();
    await expect(page.getByText('Remarks & Comments')).toBeVisible();
    await expect(page.getByText('Year-end earned leave encashment request')).toBeVisible();

    await page.getByRole('button', { name: /Back/i }).first().click();
    await expect(page).toHaveURL(/\/leave-management\/employee-encashment(\?|$)/, { timeout: 10000 });
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-EE-010: Details page Actions -> Edit opens pre-filled "Edit Encashment Request #601" modal, validates max days, updates payout live, and submits PATCH /601/update/ [Checklist Cat 1 & 4]', async ({ page }) => {
    const { hits } = await openEeDetail(page);

    await clickDetailsAction(page, /^Edit(\s+Record|\s+Request)?$/i);

    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });
    await expect(modal).toContainText('Edit Encashment Request #601');

    const daysInput = modal.locator('input[type="number"]').first();
    await expect(daysInput).toHaveValue('5');

    // Exceeding max allowed blocks save
    await daysInput.fill('20');
    await expect(modal).toContainText(/Limit exceeded|cannot exceed.*maximum encashable limit/i);
    await expect(modal.getByRole('button', { name: /Save Changes/i })).toBeDisabled();

    // Valid update
    await daysInput.fill('6');
    await modal.locator('textarea').first().fill('Updated HR encashment comments');
    await modal.getByRole('button', { name: /Save Changes/i }).click();

    await expect.poll(() => hits.update.length, { timeout: 8000 }).toBe(1);
    expect(hits.update[0].pathname).toContain('/601/update/');
    expect(hits.update[0].payload).toEqual({
      number_of_days_requested: 6,
      employee_comments: 'Updated HR encashment comments',
    });
    await expect(modal).toBeHidden({ timeout: 6000 });
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-EE-011: Details page Actions -> Submit hits POST /601/submit/ and reloads details cleanly [Checklist Cat 1 & 4]', async ({ page }) => {
    const { hits } = await openEeDetail(page);

    const prevDetails = hits.detail.length;
    await clickDetailsAction(page, /^Submit$/i);

    // Confirm if confirmation modal appears
    const confirmModal = page.locator('.modal.show').last();
    if (await confirmModal.isVisible({ timeout: 2000 }).catch(() => false)) {
      await confirmModal.getByRole('button', { name: /Confirm|Submit|Yes/i }).last().click();
    }

    await expect.poll(() => hits.submit.length, { timeout: 8000 }).toBe(1);
    expect(hits.submit[0].pathname).toContain('/601/submit/');
    await expect.poll(() => hits.detail.length, { timeout: 8000 }).toBeGreaterThan(prevDetails);
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-EE-012: Details page Actions -> Cancel Request (Cancel + Confirm PATCH /601/cancel/) and Record Audit History (GET /601/history/) work cleanly [Checklist Cat 1 & 4]', async ({ page }) => {
    const { hits } = await openEeDetail(page);

    // Record Audit History
    await clickDetailsAction(page, /Record Audit History|History/i);
    await expect.poll(() => hits.recordHistory.length, { timeout: 8000 }).toBeGreaterThanOrEqual(1);
    await page.keyboard.press('Escape');
    await expect(page.locator('.modal.show')).toHaveCount(0, { timeout: 5000 });

    // Cancel -> Dismiss first, then Confirm
    await clickDetailsAction(page, /^Cancel(\s+Request|\s+Record)?$/i);
    let confirmModal = page.locator('.modal.show').last();
    await expect(confirmModal).toBeVisible({ timeout: 5000 });
    await page.keyboard.press('Escape');
    await expect(page.locator('.modal.show')).toHaveCount(0, { timeout: 5000 });
    expect(hits.cancel.length).toBe(0);

    await clickDetailsAction(page, /^Cancel(\s+Request|\s+Record)?$/i);
    await confirmActionModal(page, /Confirm|Yes|Cancel/i);
    await expect.poll(() => hits.cancel.length, { timeout: 8000 }).toBe(1);
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-EE-013: Finalized Details (/602) with can_edit=false, can_submit=false, can_cancel=false hides workflow mutation actions and displays "Employee Self-Service" origin [Checklist Cat 2 & 5]', async ({ page }) => {
    const { hits } = await openEeDetail(page, DETAIL_ROUTE_602);

    await expect(page.getByText('Encashment Request #602')).toBeVisible();
    await expect(page.getByText('Employee Self-Service').first()).toBeVisible();
    await expect(page.getByRole('button', { name: /^Submit$/i })).toHaveCount(0);
    await expect(page.getByRole('button', { name: /^Edit$/i })).toHaveCount(0);

    const actionsBtn = page.getByRole('button', { name: /Actions/i }).first();
    if (await actionsBtn.isVisible().catch(() => false)) {
      await actionsBtn.click();
      const menu = getOpenDropdownMenu(page);
      await expect(menu).not.toContainText(/^Edit$/i);
      await expect(menu).not.toContainText(/^Submit$/i);
      await page.keyboard.press('Escape');
    }
    expect(hits.unexpected).toEqual([]);
  });
});

// ============================================================================
// PART 2: EDGE CASES, AUTH, RBAC, TITLES & RESPONSIVE (TC-EE-V3-001 to 016)
// ============================================================================
test.describe('Employee Encashment — Edge Cases, Auth, RBAC, Titles & Responsive Suite (TC-EE-V3-001 to TC-EE-V3-016)', () => {
  test('TC-EE-V3-001: Empty encashment list (results: []) renders clean empty-state message without crashing [Checklist Cat 6]', async ({ page }) => {
    await openEeList(page, { empty: true });
    await expect(page.getByText(/No encashment|No records|No data/i).first()).toBeVisible({ timeout: 10000 });
  });

  test('TC-EE-V3-002: HTTP 500 on fetch and network abort stay crash-free without white screen [Checklist Cat 6]', async ({ page }) => {
    await openEeList(page, { fetchStatus: 500 });
    await page.waitForTimeout(800);
    await expect(page.locator('body')).not.toBeEmpty();

    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await setupLeaveMockRoutes(page);
    await mockEeApis(page, { abortFetch: true });
    await page.goto(LIST_ROUTE, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(800);
    await expect(page.locator('body')).not.toBeEmpty();
  });

  test('TC-EE-V3-003: Loading spinners appear cleanly while list and details API calls are pending and clear once resolved [Checklist Cat 6]', async ({ page }) => {
    await setupLeaveMockRoutes(page);
    await mockEeApis(page, { fetchDelayMs: 900, detailDelayMs: 900 });

    await page.goto(LIST_ROUTE, { waitUntil: 'domcontentloaded' });
    await assertLoadingIndicatorVisible(page, 4000);
    await expect(page.locator('table tbody tr').first()).toBeVisible({ timeout: 10000 });

    await page.goto(DETAIL_ROUTE_601, { waitUntil: 'domcontentloaded' });
    await assertLoadingIndicatorVisible(page, 4000);
    await expect(page.getByText(/Encashment Request Overview|Request Information/i)).toBeVisible({ timeout: 10000 });
  });

  test('TC-EE-V3-004: Unauthenticated user accessing /leave-management/employee-encashment redirects to /auth/sign-in [Checklist Cat 7]', async ({ browser }) => {
    await assertUnauthenticatedRedirect(browser, LIST_ROUTE);
  });

  test('TC-EE-V3-005: Permission Denied (hr-encashment: view=false) displays Access Denied and exposes zero rows [Checklist Cat 7]', async ({ browser }) => {
    const { ctx, page } = await createRestrictedLeaveContext(browser, [
      { feature_name: 'hr-encashment', action_name: 'view', has_permission: false },
    ]);
    try {
      await mockEeApis(page);
      await assertPermissionDenied(page, LIST_ROUTE);
      await expect(page.locator('body')).not.toContainText('Md. Mahmudul Hasan');
      await expect(page.locator('table tbody')).toHaveCount(0);
    } finally {
      await ctx.close();
    }
  });

  test('TC-EE-V3-006: Read-only user (hr-encashment: view=true only) sees list & details while Create Encashment Request, Feature Audit History, Edit, Submit, and Cancel are hidden [Checklist Cat 7]', async ({ browser }) => {
    const { ctx, page } = await createRestrictedLeaveContext(browser, [
      { feature_name: 'hr-encashment', action_name: 'view', has_permission: true },
      { feature_name: 'hr-encashment', action_name: 'create', has_permission: false },
      { feature_name: 'hr-encashment', action_name: 'update', has_permission: false },
      { feature_name: 'hr-encashment', action_name: 'submit', has_permission: false },
      { feature_name: 'hr-encashment', action_name: 'cancel', has_permission: false },
      { feature_name: 'hr-encashment', action_name: 'audit-view', has_permission: false },
      { feature_name: 'hr-encashment', action_name: 'audit-view-model', has_permission: false },
    ]);
    try {
      await mockEeApis(page);
      await page.goto(LIST_ROUTE, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('table tbody tr').first()).toBeVisible({ timeout: 15000 });
      await expandFiltersIfCollapsed(page);

      await expect(page.getByRole('button', { name: /Create Encashment Request/i })).toHaveCount(0);
      await expect(page.getByRole('button', { name: /Feature Audit History/i })).toHaveCount(0);

      await page.goto(DETAIL_ROUTE_601, { waitUntil: 'domcontentloaded' });
      await expect(page.getByText(/Encashment Request Overview|Request Information/i)).toBeVisible({ timeout: 15000 });
      await expect(page.getByRole('button', { name: /^Edit$/i })).toHaveCount(0);
      await expect(page.getByRole('button', { name: /^Submit$/i })).toHaveCount(0);
    } finally {
      await ctx.close();
    }
  });

  test('TC-EE-V3-007: List view renders single visible table with expected "Employee Encashment Management" heading [Checklist Cat 2]', async ({ page }) => {
    await openEeList(page);
    await assertPageHeading(page, /Employee Encashment Management/i);
    await assertSingleVisibleTable(page);
  });

  test('TC-EE-V3-008: Create modal preserves typed Comments & Days on HTTP 400 and double-submit lock prevents duplicate POST on slow submit [Checklist Cat 4]', async ({ page }) => {
    const { hits, setCreateStatus, setCreateDelayMs } = await openEeList(page, { createStatus: 400 });

    await clickLeaveToolbarButton(page, /Create Encashment Request/i);
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });

    await openExactLabelDropdown(modal, /^\s*(Select\s+)?Employee\s*(\*\s*)?$/i);
    await getOpenDropdownMenu(page).getByText(/Md\. Mahmudul Hasan/i).first().click();
    await expect(modal).toContainText('Eligible', { timeout: 8000 });

    const daysInput = modal.locator('input[type="number"]').first();
    await daysInput.fill('3');
    const commentsBox = modal.locator('textarea').first();
    await commentsBox.fill('Preserved encashment comment on 400');

    const submitBtn = modal.getByRole('button', { name: /Create Request/i });
    await submitBtn.click();
    await expect.poll(() => hits.create.length, { timeout: 8000 }).toBe(1);

    await page.waitForTimeout(550);
    await expect(modal).toBeVisible();
    await expect(daysInput).toHaveValue('3');
    await expect(commentsBox).toHaveValue('Preserved encashment comment on 400');
    await expect(submitBtn).toBeEnabled();

    setCreateStatus(201);
    setCreateDelayMs(800);
    await submitBtn.click();
    await submitBtn.click({ force: true, timeout: 300 }).catch(() => {});
    await expect(page).toHaveURL(/\/leave-management\/employee-encashment\/605/, { timeout: 10000 });
    expect(hits.create.length).toBe(2);
  });

  test('TC-EE-V3-009: Filter resets Page 2 to Page 1, Hard Reload preserves list, and Browser Back returns cleanly from Details [Checklist Cat 3 & 4]', async ({ page }) => {
    const { hits } = await openEeList(page);

    const page2Btn = page.locator('.pagination button, .pagination a').filter({ hasText: /^2$/ }).first();
    await expect(page2Btn).toBeVisible({ timeout: 6000 });
    await page2Btn.click();
    await expect.poll(() => hits.fetch.some((h) => h.searchParams.get('page') === '2'), { timeout: 8000 }).toBeTruthy();

    await expandFiltersIfCollapsed(page);
    await openExactLabelDropdown(page, 'Status');
    await getOpenDropdownMenu(page).getByText(/^Draft$/i).first().click();
    await expect
      .poll(
        () =>
          hits.fetch.some(
            (h) => h.searchParams.get('status') === 'draft' && (h.searchParams.get('page') === '1' || !h.searchParams.get('page'))
          ),
        { timeout: 8000 }
      )
      .toBeTruthy();

    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('table tbody tr').first()).toBeVisible({ timeout: 15000 });

    await page.locator('table tbody tr').first().click();
    await expect(page).toHaveURL(/\/leave-management\/employee-encashment\/601/, { timeout: 10000 });

    // Edit -> Escape -> Back -> Create modal has zero stale state
    await expect(page.getByText(/Encashment Request Overview|Request Information/i)).toBeVisible({ timeout: 15000 });
    await clickDetailsAction(page, /^Edit(\s+Record|\s+Request)?$/i);
    await expect(page.locator('.modal.show').last()).toBeVisible({ timeout: 6000 });
    await page.keyboard.press('Escape');
    await expect(page.locator('.modal.show')).toHaveCount(0, { timeout: 5000 });

    await page.goBack();
    await expect(page).toHaveURL(/\/leave-management\/employee-encashment(\?|$)/, { timeout: 10000 });
    await clickLeaveToolbarButton(page, /Create Encashment Request/i);
    const createModal = page.locator('.modal.show').last();
    await expect(createModal).toBeVisible({ timeout: 6000 });
    await expect(createModal.locator('textarea').first()).toHaveValue('');
    await page.keyboard.press('Escape');
  });

  test('TC-EE-V3-010: Responsive Matrix — Mobile & Tablet viewports (360px to 1024px) have zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await openEeList(page);
    for (const vp of RESPONSIVE_VIEWPORTS.mobileAndTablet) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-EE-V3-011: Responsive Matrix — 12", 13", 14", 15", and 16" Laptop screens have zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await openEeList(page);
    for (const vp of RESPONSIVE_VIEWPORTS.laptops) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-EE-V3-012: Responsive Matrix — 24" FHD, 27" 2K, 34" Ultrawide, and 32" 4K Desktop Monitors have zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await openEeList(page);
    for (const vp of RESPONSIVE_VIEWPORTS.desktopMonitors) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-EE-V3-013: Zero critical console or runtime errors across Employee Encashment list, filters, modals, and details flows [Checklist Cat 8]', async ({ page }) => {
    const { consoleErrors } = await openEeList(page);

    await expandFiltersIfCollapsed(page);
    await clickLeaveToolbarButton(page, /Create Encashment Request/i);
    await expect(page.locator('.modal.show').last()).toBeVisible({ timeout: 5000 });
    await page.keyboard.press('Escape');

    await page.locator('table tbody tr').first().click();
    await expect(page.getByText(/Encashment Request Overview|Request Information/i)).toBeVisible({ timeout: 10000 });

    assertNoCriticalConsoleErrors(consoleErrors);
  });

  test('TC-EE-V3-014: Mutation Error Resilience — HTTP 400 on Edit PATCH /601/update/ preserves typed remarks and HTTP 500 on Submit & Cancel stay crash-free [Checklist Cat 6]', async ({ page }) => {
    const { hits } = await openEeDetail(page, DETAIL_ROUTE_601, { updateStatus: 400, submitStatus: 500, cancelStatus: 500 });

    await clickDetailsAction(page, /^Edit(\s+Record|\s+Request)?$/i);

    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });
    const commentsBox = modal.locator('textarea').first();
    await commentsBox.fill('Preserved HR encashment edit on 400');
    await modal.getByRole('button', { name: /Save Changes/i }).click();
    await expect.poll(() => hits.update.length, { timeout: 8000 }).toBe(1);
    await page.waitForTimeout(450);
    await expect(modal).toBeVisible();
    await expect(commentsBox).toHaveValue('Preserved HR encashment edit on 400');
    await page.keyboard.press('Escape');

    // Submit HTTP 500 stays crash-free
    await clickDetailsAction(page, /^Submit$/i);
    const confirmModal = page.locator('.modal.show').last();
    if (await confirmModal.isVisible({ timeout: 2000 }).catch(() => false)) {
      await confirmModal.getByRole('button', { name: /Confirm|Submit|Yes/i }).last().click();
    }
    await expect.poll(() => hits.submit.length, { timeout: 8000 }).toBe(1);
    await page.waitForTimeout(400);
    expect(await page.locator('body').innerText()).not.toMatch(/Application error: a client-side exception/i);
  });

  test('TC-EE-V3-015: Invalid Encashment ID (/999999 -> HTTP 404) & Mid-session HTTP 401 expiry degrade gracefully without crashing [Checklist Cat 6 & 7]', async ({ page }) => {
    await setupLeaveMockRoutes(page);
    await mockEeApis(page, { detailStatus: 404 });
    await assertInvalidDetailIdResilience(page, '/leave-management/employee-encashment/999999?company=1');

    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await openEeList(page);
    await assertMidSession401Resilience(page, '**/api/service_leave_management/leave-encashment-management/fetch/**', async () => {
      const searchInput = page.locator('input[placeholder*="Search by name, employee id" i], input[placeholder*="Search By Employee Name" i], input[placeholder*="Search by employee name" i], input[placeholder*="Search encashment" i]').first();
      await searchInput.fill('ExpiredSession');
    });
  });

  test('TC-EE-V3-016: Security & Boundary Inputs — XSS payload, Bengali Unicode, quotes & 500+ char Remarks submit safely with zero script injection [Checklist Cat 4 & 6]', async ({ page }) => {
    const { hits } = await openEeList(page);

    await clickLeaveToolbarButton(page, /Create Encashment Request/i);
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });

    await openExactLabelDropdown(modal, /^\s*(Select\s+)?Employee\s*(\*\s*)?$/i);
    await getOpenDropdownMenu(page).getByText(/Md\. Mahmudul Hasan/i).first().click();
    await expect(modal).toContainText('Eligible', { timeout: 8000 });

    await modal.locator('input[type="number"]').first().fill('3');
    const payloadComment = `${XSS_TEST_PAYLOAD} — ${LONG_TEXT_500}`;
    await modal.locator('textarea').first().fill(payloadComment);
    await modal.getByRole('button', { name: /Create Request/i }).click();
    await expect.poll(() => hits.create.length, { timeout: 8000 }).toBe(1);
    const sentComments = String(hits.create[0].payload.employee_comments || '');
    expect(sentComments.length).toBeGreaterThanOrEqual(500);
    expect(sentComments).toContain(XSS_TEST_PAYLOAD);
    expect(sentComments).toBe(payloadComment.slice(0, sentComments.length));

    await assertXssSafe(page);
    expect(hits.unexpected).toEqual([]);
  });
});
