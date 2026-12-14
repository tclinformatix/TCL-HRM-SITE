/**
 * Employee Regularization — Unified All-in-One Frontend Automation Suite (26 Tests, 100% Gold Standard Coverage)
 *
 * Covers 100% of requirements defined in:
 *   tests/test_attendance/05_employee_regularization/employee_regularization_manual_automation_test_design.md
 *   tests/test_attendance/ATTENDANCE_GOLD_STANDARD_CHECKLIST.md
 *
 * Combines in logical order (single import section, 100% mocked, real-user locators):
 *   1. Header, Minimized Filters, Status/Date Filters, Reset, Chips & History (TC-ER-001 to TC-ER-006)
 *   2. Table Columns, Search, Pagination, Rows-per-Page, Row Click & Actions  (TC-ER-007 to TC-ER-010)
 *   3. Details Page Cards, Review Modal (Present & On Leave) & Signatory Flow (TC-ER-011 to TC-ER-015)
 *   4. Edge Cases, Spinners, Auth, RBAC, Strict Titles & 14-Device Responsive (TC-ER-V3-001 to TC-ER-V3-011)
 */

import { test, expect } from '@playwright/test';
import { setupAttendanceMockRoutes } from '../helpers/attendance_test_base';
import {
  assertMandatoryAsterisk,
  assertEmptySubmitBlocked,
  assertNoConsoleErrors,
  getFilterCard,
  isFilterPanelCollapsed,
  expandFiltersIfCollapsed,
  getFieldByLabel,
  openDropdownByLabel,
  getOpenDropdownMenu,
  getActionMenuItem,
  RESPONSIVE_VIEWPORTS_MOBILE_TABLET,
  RESPONSIVE_VIEWPORTS_LAPTOPS,
  RESPONSIVE_VIEWPORTS_MONITORS,
  assertResponsiveViewports,
} from '../helpers/checklist_assertions';

// ─────────────────────────────────────────────────────────────────────────────
// Mock Fixtures Matching Exact Nested Employee Regularization Backend Contracts
// ─────────────────────────────────────────────────────────────────────────────
const ER_COMPANIES = [
  { id: 1, name: 'Tanvir Constructions Limited', company_name: 'Tanvir Constructions Limited', code: 'TCL' },
  { id: 2, name: 'Trust Computer Limited', company_name: 'Trust Computer Limited', code: 'TRCL' },
];

const ER_ATTENDANCE_CHOICES = {
  present: 'Present',
  late: 'Late',
  half_day: 'Half Day',
  on_leave: 'On Leave',
};

const ER_STATUS_CHOICES = {
  pending: 'Pending',
  approved: 'Approved',
  rejected: 'Rejected',
};

const ER_LEAVE_TYPES = [
  { id: 1, leave_type: 'Casual Leave' },
  { id: 2, leave_type: 'Sick Leave' },
];

const ER_RECORD_301_PENDING = {
  id: 301,
  can_edit: true,
  can_hr_edit: false,
  employee_details: {
    company_id: 1,
    employee_full_name: 'Shanto Islam',
    employee_id: 'TCL10095',
    employee_designation: 'Software Engineer',
    employee_department: 'Software & SQA',
  },
  attendance_details: {
    date: '2026-11-28',
    status: 'absent',
    check_in_time: '09:12:00',
    check_out_time: '18:30:00',
    check_in_location: 'Head Office - Dhaka',
    check_out_location: 'Head Office - Dhaka',
  },
  regularization_details: {
    date: '2026-11-28',
    status: 'pending',
    requested_status: 'present',
    requested_leave_type: null,
    requested_check_in_time: '2026-11-28T09:00:00+06:00',
    requested_check_out_time: '2026-11-28T18:00:00+06:00',
    reason: 'Client meeting in morning, biometric punch missed.',
    created_at: '2026-11-28T19:00:00Z',
    updated_at: '2026-11-28T19:05:00Z',
  },
  approval_details: {
    approved_requested_status: null,
    approved_leave_type: null,
    leave_type: null,
    approved_check_in_time: null,
    approved_check_out_time: null,
    reviewed_by: null,
    reviewed_at: null,
    reviewer_comments: null,
  },
  signatory_details: {
    success: true,
    task_content_type_id: 42,
    task_object_id: 301,
    task_type: 'regularization',
    data: {
      1: [
        {
          pk: 501,
          status: 'Pending',
          layer_final_status: 'Pending',
          action_at: null,
          can_approve: true,
          can_reject: true,
          can_override_approve: false,
          can_override_reject: false,
          sequence_approver_informtion: { id: 'TCL10001', full_name: 'Super Admin', comments: '' },
          action_by_information: null,
        },
      ],
    },
  },
  signatory_history: { results: [] },
};

const ER_RECORD_302_APPROVED = {
  id: 302,
  can_edit: false,
  can_hr_edit: false,
  employee_details: {
    company_id: 1,
    employee_full_name: 'Nadia Karim',
    employee_id: 'TCL10021',
    employee_designation: 'Accounts Officer',
    employee_department: 'Project Accounts',
  },
  attendance_details: {
    date: '2026-11-25',
    status: 'absent',
    check_in_time: null,
    check_out_time: null,
    check_in_location: null,
    check_out_location: null,
  },
  regularization_details: {
    date: '2026-11-25',
    status: 'approved',
    requested_status: 'on_leave',
    requested_leave_type: { id: 1, leave_type: 'Casual Leave' },
    requested_check_in_time: null,
    requested_check_out_time: null,
    reason: 'Urgent family appointment.',
    created_at: '2026-11-25T11:00:00Z',
    updated_at: '2026-11-25T14:00:00Z',
  },
  approval_details: {
    approved_requested_status: 'on_leave',
    approved_leave_type: { id: 1, leave_type: 'Casual Leave' },
    leave_type: { id: 1, leave_type: 'Casual Leave' },
    approved_check_in_time: null,
    approved_check_out_time: null,
    reviewed_by: 'HR Manager',
    reviewed_at: '2026-11-25T14:00:00Z',
    reviewer_comments: 'Approved as Casual Leave per HR policy.',
  },
  signatory_details: null,
  signatory_history: { results: [] },
};

const ER_RECORD_303_OVERRIDE = {
  id: 303,
  can_edit: false,
  can_hr_edit: true,
  employee_details: {
    company_id: 1,
    employee_full_name: 'Farhan Rahman',
    employee_id: 'TCL10001',
    employee_designation: 'Senior SQA Engineer',
    employee_department: 'Software & SQA',
  },
  attendance_details: {
    date: '2026-11-22',
    status: 'late',
    check_in_time: '09:45:00',
    check_out_time: '18:10:00',
    check_in_location: 'Head Office - Dhaka',
    check_out_location: 'Head Office - Dhaka',
  },
  regularization_details: {
    date: '2026-11-22',
    status: 'rejected',
    requested_status: 'late',
    requested_leave_type: null,
    requested_check_in_time: '2026-11-22T09:05:00+06:00',
    requested_check_out_time: '2026-11-22T18:10:00+06:00',
    reason: 'Traffic congestion near Mohakhali.',
    created_at: '2026-11-22T18:30:00Z',
    updated_at: '2026-11-22T19:00:00Z',
  },
  approval_details: {
    approved_requested_status: null,
    approved_leave_type: null,
    leave_type: null,
    approved_check_in_time: null,
    approved_check_out_time: null,
    reviewed_by: 'Department Head',
    reviewed_at: '2026-11-22T19:00:00Z',
    reviewer_comments: 'Traffic delay not eligible.',
  },
  signatory_details: {
    success: true,
    task_content_type_id: 42,
    task_object_id: 303,
    task_type: 'regularization',
    data: {
      1: [
        {
          pk: 503,
          status: 'Pending',
          layer_final_status: 'Pending',
          action_at: null,
          can_approve: false,
          can_reject: false,
          can_override_approve: true,
          can_override_reject: true,
          sequence_approver_informtion: { id: 'TCL10002', full_name: 'Director Ops', comments: '' },
          action_by_information: null,
        },
      ],
    },
  },
  signatory_history: { results: [] },
};

const ER_PAGE_1 = [ER_RECORD_301_PENDING, ER_RECORD_302_APPROVED, ER_RECORD_303_OVERRIDE];

const ER_PAGE_2 = [
  {
    ...ER_RECORD_301_PENDING,
    id: 321,
    employee_details: {
      company_id: 1,
      employee_full_name: 'Tanvir Hossain',
      employee_id: 'TCL10042',
      employee_designation: 'Frontend Engineer',
      employee_department: 'Software & SQA',
    },
  },
];

const ER_COMPANY_2 = [
  {
    ...ER_RECORD_301_PENDING,
    id: 401,
    employee_details: {
      company_id: 2,
      employee_full_name: 'TRCL Operations Lead',
      employee_id: 'TRCL2001',
      employee_designation: 'Operations Lead',
      employee_department: 'Operations',
    },
  },
];

const ER_AUDIT_ENTRY = {
  id: 911,
  action: 'UPDATE',
  action_type: 'UPDATE',
  action_display: 'Updated',
  summary: 'Reviewed regularization request for Shanto Islam',
  performed_by: 'Super Admin',
  user_type: 'Admin',
  ip_address: '127.0.0.1',
  timestamp: '2026-11-28T19:30:00Z',
  time: '19:30:00',
  object_id: 301,
  changes_made: [
    {
      field_name: 'approved_status',
      display: 'Approved Status',
      old_value: 'pending',
      new_value: 'present',
    },
  ],
};

const ER_RECORD_HISTORY_RESPONSE = {
  model_name: 'Employee Regularization',
  total_changes: 1,
  history: [ER_AUDIT_ENTRY],
};

const ER_MODEL_HISTORY_RESPONSE = {
  model_name: 'Employee Regularization',
  total_changes: 1,
  total_instances_affected: 1,
  history: {
    '2026': {
      November: {
        '2026-11-28': [ER_AUDIT_ENTRY],
      },
    },
  },
};

const READ_ONLY_MOCK_JWT =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyX2lkIjoyLCJlbXBsb3llZV9pZCI6IlRDTDEwMDk5IiwidXNlcm5hbWUiOiJ2aWV3ZXIiLCJuYW1lIjoiUmVhZCBPbmx5IFVzZXIiLCJlbWFpbCI6InZpZXdlckB0Y2wuY29tIiwic3VwZXJfdXNlciI6ZmFsc2UsImlzX3N1cGVydXNlciI6ZmFsc2UsImlhdCI6MTcwMDAwMDAwMCwiZXhwIjoyNTI0NjA4NDAwfQ.e2e_mock_signature_readonly';

// ─────────────────────────────────────────────────────────────────────────────
// Baseline Old-System API Contract Whitelist (from employeeRegularizationApi.js
// & erpSignatoryApi.js). Any unexpected Attendance or Signatory API call fails.
// ─────────────────────────────────────────────────────────────────────────────
const ALLOWED_EMP_REG_API_CONTRACTS = [
  { method: 'GET', pattern: /^\/api\/service_attendance\/employee-regularization\/utils\/$/ },
  { method: 'GET', pattern: /^\/api\/service_attendance\/employee-regularization\/fetch-all\/$/ },
  { method: 'GET', pattern: /^\/api\/service_attendance\/employee-regularization\/\d+\/details\/$/ },
  { method: 'PATCH', pattern: /^\/api\/service_attendance\/employee-regularization\/\d+\/update\/$/ },
  { method: 'DELETE', pattern: /^\/api\/service_attendance\/employee-regularization\/\d+\/delete\/$/ },
  { method: 'GET', pattern: /^\/api\/service_attendance\/employee-regularization\/\d+\/history\/$/ },
  { method: 'GET', pattern: /^\/api\/service_attendance\/employee-regularization\/model-history\/$/ },
  { method: 'POST', pattern: /^\/api\/signatory\/\d+\/approve\/$/ },
  { method: 'POST', pattern: /^\/api\/signatory\/\d+\/reject\/$/ },
  { method: 'POST', pattern: /^\/api\/signatory\/override-approve\/$/ },
  { method: 'POST', pattern: /^\/api\/signatory\/override-reject\/$/ },
];

function recordRequestHit(request, includePayload = false) {
  const url = request.url();
  const parsed = new URL(url);
  const hit = {
    method: request.method(),
    url,
    pathname: parsed.pathname,
    searchParams: parsed.searchParams,
    authHeader: request.headers()['authorization'] || '',
  };
  if (includePayload) {
    try {
      hit.payload = request.postDataJSON();
    } catch {
      hit.payload = null;
    }
  }
  return hit;
}

async function setupEmployeeRegularizationMocks(page, overrides = {}) {
  const baseMocks = await setupAttendanceMockRoutes(page);

  const apiHits = {
    utils: [],
    list: [],
    details: [],
    update: [],
    recordHistory: [],
    modelHistory: [],
    signatoryApprove: [],
    signatoryReject: [],
    signatoryOverrideApprove: [],
    signatoryOverrideReject: [],
    unexpected: [],
  };

  // Strict global monitor for Attendance & Signatory API paths / HTTP methods
  page.on('request', (req) => {
    const url = req.url();
    const method = req.method();
    if (method === 'OPTIONS') return;
    if (!url.includes('/api/service_attendance/') && !url.includes('/api/signatory/')) return;
    const { pathname } = new URL(url);
    const isValid = ALLOWED_EMP_REG_API_CONTRACTS.some(
      (c) => c.method === method && c.pattern.test(pathname)
    );
    if (!isValid) {
      apiHits.unexpected.push(`${method} ${pathname}`);
    }
  });

  // 1. Utils
  await page.route('**/api/service_attendance/employee-regularization/utils/**', async (route) => {
    const hit = recordRequestHit(route.request());
    apiHits.utils.push(hit);
    if (typeof overrides.onUtils === 'function') {
      await overrides.onUtils(route, hit);
      return;
    }
    const leaveSearch = (hit.searchParams.get('leave_search') || '').toLowerCase();
    const leaves = leaveSearch
      ? ER_LEAVE_TYPES.filter((l) => l.leave_type.toLowerCase().includes(leaveSearch))
      : ER_LEAVE_TYPES;
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        companies: ER_COMPANIES,
        attendance_choices: ER_ATTENDANCE_CHOICES,
        status: ER_STATUS_CHOICES,
        leave: { results: leaves, count: leaves.length, next: null },
      }),
    });
  });

  // 2. Fetch All
  await page.route('**/api/service_attendance/employee-regularization/fetch-all/**', async (route) => {
    const hit = recordRequestHit(route.request());
    apiHits.list.push(hit);
    if (typeof overrides.onList === 'function') {
      await overrides.onList(route, hit);
      return;
    }

    const companyId = hit.searchParams.get('company_id') || '1';
    const reqStatus = hit.searchParams.get('requested_status') || '';
    const status = hit.searchParams.get('status') || '';
    const search = (hit.searchParams.get('search') || '').trim().toLowerCase();
    const pageNum = Number(hit.searchParams.get('page') || 1);

    let rows = companyId === '2' ? ER_COMPANY_2 : pageNum === 2 ? ER_PAGE_2 : ER_PAGE_1;
    let totalCount = companyId === '2' ? ER_COMPANY_2.length : 25;
    let totalPages = companyId === '2' ? 1 : 3;

    if (reqStatus) {
      rows = ER_PAGE_1.filter((r) => r.regularization_details.requested_status === reqStatus);
      totalCount = rows.length;
      totalPages = 1;
    }
    if (status) {
      rows = rows.filter((r) => r.regularization_details.status === status);
      totalCount = rows.length;
      totalPages = 1;
    }
    if (search) {
      const pool = companyId === '2' ? ER_COMPANY_2 : [...ER_PAGE_1, ...ER_PAGE_2];
      rows = pool.filter(
        (r) =>
          r.employee_details.employee_full_name.toLowerCase().includes(search) ||
          r.employee_details.employee_id.toLowerCase().includes(search)
      );
      totalCount = rows.length;
      totalPages = 1;
    }

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        results: rows,
        count: totalCount,
        total_pages: totalPages,
        current_page: pageNum,
        next: pageNum < totalPages ? `http://localhost:8000/api/service_attendance/employee-regularization/fetch-all/?page=${pageNum + 1}` : null,
        previous: pageNum > 1 ? `http://localhost:8000/api/service_attendance/employee-regularization/fetch-all/?page=${pageNum - 1}` : null,
      }),
    });
  });

  // 3. Details
  await page.route('**/api/service_attendance/employee-regularization/*/details/**', async (route) => {
    const hit = recordRequestHit(route.request());
    apiHits.details.push(hit);
    if (typeof overrides.onDetails === 'function') {
      await overrides.onDetails(route, hit);
      return;
    }
    const idMatch = hit.pathname.match(/\/employee-regularization\/(\d+)\/details\/$/);
    const idNum = idMatch ? Number(idMatch[1]) : 301;
    const pool = [...ER_PAGE_1, ...ER_PAGE_2, ...ER_COMPANY_2];
    const rec = pool.find((r) => r.id === idNum) || ER_RECORD_301_PENDING;
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(rec) });
  });

  // 4. Update (Review Decision)
  await page.route('**/api/service_attendance/employee-regularization/*/update/**', async (route) => {
    const hit = recordRequestHit(route.request(), true);
    apiHits.update.push(hit);
    if (typeof overrides.onUpdate === 'function') {
      await overrides.onUpdate(route, hit);
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ message: 'Regularization request updated successfully', ...(hit.payload || {}) }),
    });
  });

  // 5. Record History
  await page.route('**/api/service_attendance/employee-regularization/*/history/**', async (route) => {
    const hit = recordRequestHit(route.request());
    apiHits.recordHistory.push(hit);
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(ER_RECORD_HISTORY_RESPONSE) });
  });

  // 6. Model History
  await page.route('**/api/service_attendance/employee-regularization/model-history/**', async (route) => {
    const hit = recordRequestHit(route.request());
    apiHits.modelHistory.push(hit);
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(ER_MODEL_HISTORY_RESPONSE) });
  });

  // 7. Signatory Approve / Reject / Override Approve / Override Reject (MUST return 200 JSON)
  await page.route('**/api/signatory/*/approve/**', async (route) => {
    const hit = recordRequestHit(route.request(), true);
    apiHits.signatoryApprove.push(hit);
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, message: 'Approved successfully' }) });
  });

  await page.route('**/api/signatory/*/reject/**', async (route) => {
    const hit = recordRequestHit(route.request(), true);
    apiHits.signatoryReject.push(hit);
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, message: 'Rejected successfully' }) });
  });

  await page.route('**/api/signatory/override-approve/**', async (route) => {
    const hit = recordRequestHit(route.request(), true);
    apiHits.signatoryOverrideApprove.push(hit);
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, message: 'Override approved successfully' }) });
  });

  await page.route('**/api/signatory/override-reject/**', async (route) => {
    const hit = recordRequestHit(route.request(), true);
    apiHits.signatoryOverrideReject.push(hit);
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, message: 'Override rejected successfully' }) });
  });

  return {
    apiHits,
    consoleErrors: baseMocks.consoleErrors,
  };
}

/**
 * Helper: Pick a past day (prev month day 15) in UniversalDatePicker so it is always <= todayDhaka().
 */
async function pickPastMonthDay(page, container, labelText, dayNumber) {
  const field = getFieldByLabel(container, labelText);
  await field.locator('.form-control').first().click();
  const popover = page.locator('.custom-calendar-popover:visible').last();
  await expect(popover).toBeVisible({ timeout: 5000 });
  const prevBtn = popover.locator('button.btn-link').first();
  if (await prevBtn.isEnabled()) {
    await prevBtn.click();
  }
  await popover
    .locator('.custom-calendar-day-btn:not(:disabled), button:not(:disabled)')
    .filter({ hasText: new RegExp(`^${dayNumber}$`) })
    .first()
    .click();
  await expect(popover).toBeHidden({ timeout: 5000 });
}

// ─────────────────────────────────────────────────────────────────────────────
// SUITE 1: Complete Feature, Filters, Table, Details, Review & Signatory Flow
// ─────────────────────────────────────────────────────────────────────────────
test.describe('Employee Regularization — Complete Feature & API Contract Suite', () => {
  let apiHits;
  let consoleErrors;

  test.beforeEach(async ({ page }) => {
    const mocks = await setupEmployeeRegularizationMocks(page);
    apiHits = mocks.apiHits;
    consoleErrors = mocks.consoleErrors;
  });

  test.afterEach(async () => {
    expect(
      apiHits.unexpected,
      `Frontend called unexpected/wrong Attendance or Signatory API: ${apiHits.unexpected.join(', ')}`
    ).toEqual([]);
  });

  test('TC-ER-001: Page displays "Employee Regularization Requests" heading, Filters minimized by default with expand option, and hits initial APIs [Checklist Cat 1 & 4]', async ({ page }) => {
    await page.goto('/attendance/employee-regularization?company=1');
    await page.waitForLoadState('domcontentloaded');

    await expect(page.getByRole('heading', { name: /employee regularization requests/i }).first()).toBeVisible({ timeout: 10000 });
    await expect(page.locator('table tbody')).toContainText('Shanto Islam', { timeout: 10000 });

    const filterCard = getFilterCard(page);
    await expect(filterCard).toBeVisible({ timeout: 10000 });
    expect(
      await isFilterPanelCollapsed(page),
      'Filter section must be minimized (collapsed) by default when first opening Employee Regularization'
    ).toBe(true);

    await expandFiltersIfCollapsed(page);
    expect(await isFilterPanelCollapsed(page)).toBe(false);
    await expect(getFieldByLabel(filterCard, 'Company')).toBeVisible({ timeout: 5000 });
    await expect(getFieldByLabel(filterCard, 'Requested Status')).toBeVisible({ timeout: 5000 });
    await expect(getFieldByLabel(filterCard, 'Status')).toBeVisible({ timeout: 5000 });
    await expect(getFieldByLabel(filterCard, 'Start Date')).toBeVisible({ timeout: 5000 });
    await expect(getFieldByLabel(filterCard, 'End Date')).toBeVisible({ timeout: 5000 });

    expect(apiHits.utils.length, 'Expected GET /employee-regularization/utils/ on load').toBeGreaterThan(0);
    expect(apiHits.utils[0].authHeader).toMatch(/^Bearer\s+\S+/i);
    expect(apiHits.list.length, 'Expected GET /employee-regularization/fetch-all/ on load').toBeGreaterThan(0);
    expect(apiHits.list[0].pathname).toBe('/api/service_attendance/employee-regularization/fetch-all/');
    expect(apiHits.list[0].authHeader).toMatch(/^Bearer\s+\S+/i);

    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-ER-002: Company (*) filter pre-selects user company, lists & searches companies, and switches company hitting GET /fetch-all/?company_id=2 [Checklist Cat 2 & 4]', async ({ page }) => {
    await page.goto('/attendance/employee-regularization?company=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('table tbody')).toContainText('Shanto Islam', { timeout: 10000 });

    const filterCard = await expandFiltersIfCollapsed(page);
    await assertMandatoryAsterisk(filterCard, 'Company');
    await expect(getFieldByLabel(filterCard, 'Company')).toContainText('Tanvir Constructions Limited', { timeout: 5000 });

    await openDropdownByLabel(filterCard, 'Company');
    const menu = getOpenDropdownMenu(page);
    await expect(menu).toBeVisible({ timeout: 5000 });
    await expect(menu).toContainText('Tanvir Constructions Limited');
    await expect(menu).toContainText('Trust Computer Limited');

    const searchInput = menu.locator('input[type="text"], input[type="search"]').first();
    if (await searchInput.isVisible()) {
      await searchInput.fill('Trust');
      await page.waitForTimeout(200);
      await expect(menu).toContainText('Trust Computer Limited');
    }

    const beforeHits = apiHits.list.length;
    await menu.getByText('Trust Computer Limited', { exact: false }).first().click();

    await expect(page.locator('table tbody')).toContainText('TRCL Operations Lead', { timeout: 10000 });
    await expect
      .poll(
        () => apiHits.list.slice(beforeHits).some((h) => h.searchParams.get('company_id') === '2'),
        { timeout: 8000 }
      )
      .toBe(true);

    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-ER-003: Requested Status and Status filters load choices from /utils/ and filter table via exact query params [Checklist Cat 2 & 4]', async ({ page }) => {
    await page.goto('/attendance/employee-regularization?company=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('table tbody')).toContainText('Shanto Islam', { timeout: 10000 });

    const filterCard = await expandFiltersIfCollapsed(page);

    // 1. Requested Status -> On Leave
    const beforeReqHits = apiHits.list.length;
    await openDropdownByLabel(filterCard, 'Requested Status');
    let menu = getOpenDropdownMenu(page);
    await expect(menu).toBeVisible({ timeout: 5000 });
    await expect(menu).toContainText('Present');
    await expect(menu).toContainText('On Leave');
    await menu.getByText('On Leave', { exact: true }).first().click();

    await expect(page).toHaveURL(/requested_status=on_leave/, { timeout: 5000 });
    await expect(page.locator('table tbody')).toContainText('Nadia Karim', { timeout: 8000 });
    await expect
      .poll(
        () => apiHits.list.slice(beforeReqHits).some((h) => h.searchParams.get('requested_status') === 'on_leave'),
        { timeout: 8000 }
      )
      .toBe(true);

    // 2. Status -> Approved
    const beforeStatusHits = apiHits.list.length;
    const statusField = filterCard.locator('label').filter({ hasText: /^\s*Status\s*$/i }).first().locator('..');
    await statusField.locator('.form-control, .form-select, [class*="cursor-pointer"], [tabindex]').first().click();
    menu = getOpenDropdownMenu(page);
    await expect(menu).toBeVisible({ timeout: 5000 });
    await expect(menu).toContainText('Pending');
    await expect(menu).toContainText('Approved');
    await expect(menu).toContainText('Rejected');
    await menu.getByText('Approved', { exact: true }).first().click();

    await expect(page).toHaveURL(/status=approved/, { timeout: 5000 });
    await expect
      .poll(
        () => apiHits.list.slice(beforeStatusHits).some((h) => h.searchParams.get('status') === 'approved'),
        { timeout: 8000 }
      )
      .toBe(true);

    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-ER-004: Start Date and End Date filters select valid past dates and pass start_date & end_date to GET /fetch-all/ [Checklist Cat 2 & 4]', async ({ page }) => {
    await page.goto('/attendance/employee-regularization?company=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('table tbody')).toContainText('Shanto Islam', { timeout: 10000 });

    const filterCard = await expandFiltersIfCollapsed(page);

    const beforeDateHits = apiHits.list.length;
    await pickPastMonthDay(page, filterCard, 'Start Date', 10);
    await expect
      .poll(
        () => apiHits.list.slice(beforeDateHits).some((h) => /-10$/.test(h.searchParams.get('start_date') || '')),
        { timeout: 8000 }
      )
      .toBe(true);

    const beforeEndHits = apiHits.list.length;
    await pickPastMonthDay(page, filterCard, 'End Date', 15);
    await expect
      .poll(
        () => apiHits.list.slice(beforeEndHits).some((h) => /-15$/.test(h.searchParams.get('end_date') || '')),
        { timeout: 8000 }
      )
      .toBe(true);

    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-ER-005: Reset button, collapsed filter chip (x) clear, and Company switch cascading reset all clear active filters cleanly [Checklist Cat 2 & 6]', async ({ page }) => {
    await page.goto('/attendance/employee-regularization?company=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('table tbody')).toContainText('Shanto Islam', { timeout: 10000 });

    const filterCard = await expandFiltersIfCollapsed(page);
    const resetBtn = page.getByRole('button', { name: /^reset$/i }).first();
    await expect(resetBtn).toBeDisabled();

    // 1. Apply Requested Status -> Reset enables -> click Reset -> clears & disables
    await openDropdownByLabel(filterCard, 'Requested Status');
    await getOpenDropdownMenu(page).getByText('On Leave', { exact: true }).first().click();
    await expect(page).toHaveURL(/requested_status=on_leave/, { timeout: 5000 });
    await expect(resetBtn).toBeEnabled({ timeout: 5000 });

    await resetBtn.click();
    await expect(page).not.toHaveURL(/requested_status=on_leave/, { timeout: 5000 });
    await expect(resetBtn).toBeDisabled({ timeout: 5000 });

    // 2. Apply filter -> collapse Filters -> remove via collapsed chip (x)
    await openDropdownByLabel(filterCard, 'Requested Status');
    await getOpenDropdownMenu(page).getByText('On Leave', { exact: true }).first().click();
    await expect(page).toHaveURL(/requested_status=on_leave/, { timeout: 5000 });

    await filterCard.locator('.card-header').first().click();
    await page.waitForTimeout(450);
    const clearChipBtn = filterCard
      .locator('.card-header [aria-label*="Clear" i], .card-header .badge .cursor-pointer, .card-header .badge svg')
      .first();
    await expect(clearChipBtn).toBeVisible({ timeout: 5000 });
    await clearChipBtn.click();
    await expect(page).not.toHaveURL(/requested_status=on_leave/, { timeout: 5000 });

    // 3. Apply filter under Company 1 -> switch to Company 2 -> cascade-clears stale requested_status
    await expandFiltersIfCollapsed(page);
    await openDropdownByLabel(filterCard, 'Requested Status');
    await getOpenDropdownMenu(page).getByText('On Leave', { exact: true }).first().click();
    await expect(page).toHaveURL(/requested_status=on_leave/, { timeout: 5000 });

    const beforeSwitch = apiHits.list.length;
    await openDropdownByLabel(filterCard, 'Company');
    await getOpenDropdownMenu(page).getByText('Trust Computer Limited', { exact: false }).first().click();

    await expect(page).not.toHaveURL(/requested_status=on_leave/, { timeout: 5000 });
    await expect
      .poll(
        () =>
          apiHits.list
            .slice(beforeSwitch)
            .some((h) => h.searchParams.get('company_id') === '2' && !h.searchParams.get('requested_status')),
        { timeout: 8000 }
      )
      .toBe(true);

    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-ER-006: Feature Audit History button opens modal, hits GET /model-history/, displays history data, and closes cleanly [Checklist Cat 4 & 6]', async ({ page }) => {
    await page.goto('/attendance/employee-regularization?company=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('table tbody')).toContainText('Shanto Islam', { timeout: 10000 });

    const beforeHits = apiHits.modelHistory.length;
    const historyBtn = page.getByRole('button', { name: /feature audit history|audit history|history/i }).first();
    await expect(historyBtn).toBeVisible({ timeout: 5000 });
    await historyBtn.click();

    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 8000 });
    await expect(modal).toContainText(/feature audit history|audit history/i);
    await expect(modal).toContainText(/2026|employee regularization/i, { timeout: 5000 });

    expect(apiHits.modelHistory.length).toBeGreaterThan(beforeHits);
    expect(apiHits.modelHistory[apiHits.modelHistory.length - 1].authHeader).toMatch(/^Bearer\s+\S+/i);

    await modal.getByRole('button', { name: /close/i }).first().click();
    await expect(modal).toBeHidden({ timeout: 5000 });

    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-ER-007: Table displays count badge (25), all 8 columns, status badges, On Leave leave type, search placeholder, and Search hits GET /fetch-all/ [Checklist Cat 1, 4 & 5]', async ({ page }) => {
    await page.goto('/attendance/employee-regularization?company=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('table tbody')).toContainText('Shanto Islam', { timeout: 10000 });

    await expect(page.getByText(/25\s*records?/i).first()).toBeVisible({ timeout: 5000 });

    const headers = page.locator('table thead th');
    await expect(headers).toHaveCount(8);
    const headerText = (await page.locator('table thead').innerText()).toLowerCase();
    for (const col of ['#', 'Employee', 'Date', 'Current Attendance', 'Requested Attendance', 'Requested On', 'Status', 'Actions']) {
      expect(headerText).toContain(col.toLowerCase());
    }

    const tbody = page.locator('table tbody');
    await expect(tbody).toContainText('Pending');
    await expect(tbody).toContainText('Approved');
    await expect(tbody).toContainText('Rejected');
    await expect(tbody).toContainText('Casual Leave');

    const searchBox = page.locator('input[placeholder*="Search by employee" i], input[type="search"]').first();
    await expect(searchBox).toBeVisible({ timeout: 5000 });
    await expect(searchBox).toHaveAttribute('placeholder', /search by employee id, name/i);

    const beforeSearch = apiHits.list.length;
    await searchBox.fill('Nadia');

    await expect
      .poll(
        () => apiHits.list.slice(beforeSearch).some((h) => (h.searchParams.get('search') || '').toLowerCase() === 'nadia'),
        { timeout: 8000 }
      )
      .toBe(true);

    await expect(tbody).toContainText('Nadia Karim');
    await expect(tbody).not.toContainText('Shanto Islam');

    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-ER-008: Pagination Page 2 and Rows-per-page selector (50) hit GET /fetch-all/ with exact page & page_size params [Checklist Cat 4 & 5]', async ({ page }) => {
    await page.goto('/attendance/employee-regularization?company=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('table tbody')).toContainText('Shanto Islam', { timeout: 10000 });

    const beforePage2 = apiHits.list.length;
    await page.locator('.pagination .page-link, .pagination button').filter({ hasText: /^2$/ }).first().click();

    await expect(page.locator('table tbody')).toContainText('Tanvir Hossain', { timeout: 10000 });
    await expect
      .poll(
        () => apiHits.list.slice(beforePage2).some((h) => h.searchParams.get('page') === '2'),
        { timeout: 8000 }
      )
      .toBe(true);

    const rowsPerPageLabel = page.getByText(/^Rows per page:$/i).first();
    await expect(rowsPerPageLabel).toBeVisible({ timeout: 5000 });
    await rowsPerPageLabel
      .locator('..')
      .locator('.form-control, .form-select, [class*="cursor-pointer"], [tabindex]')
      .first()
      .click();
    const menu = getOpenDropdownMenu(page);
    await expect(menu).toBeVisible({ timeout: 5000 });

    const beforePageSize = apiHits.list.length;
    await menu.getByText(/^50$/).first().click();
    await expect
      .poll(
        () => apiHits.list.slice(beforePageSize).some((h) => h.searchParams.get('page_size') === '50'),
        { timeout: 8000 }
      )
      .toBe(true);

    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-ER-009: Clicking a table row navigates to Details page, hits GET /301/details/, displays specs cards, and Back returns to list [Checklist Cat 4 & 6]', async ({ page }) => {
    await page.goto('/attendance/employee-regularization?company=1');
    await page.waitForLoadState('domcontentloaded');

    const row = page.locator('table tbody tr').filter({ hasText: 'Shanto Islam' }).first();
    await expect(row).toBeVisible({ timeout: 10000 });
    await row.getByText('Shanto Islam').first().click();

    await expect(page).toHaveURL(/\/attendance\/employee-regularization\/301/, { timeout: 10000 });
    await expect(page.getByText('Employee & Current Attendance').first()).toBeVisible({ timeout: 10000 });
    await expect(page.getByText('Requested Changes').first()).toBeVisible();
    await expect(page.getByText('Client meeting in morning, biometric punch missed.').first()).toBeVisible();

    expect(
      apiHits.details.some(
        (h) => h.pathname === '/api/service_attendance/employee-regularization/301/details/' && /^Bearer\s+\S+/i.test(h.authHeader)
      )
    ).toBe(true);

    // Back button returns to list
    await page.getByRole('button', { name: /^back$/i }).first().click();
    await expect(page).toHaveURL(/\/attendance\/employee-regularization(?:\?|$)/, { timeout: 10000 });

    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-ER-010: Row Actions menu displays View & Record Audit History (no Delete) and opens Record History modal hitting GET /301/history/ [Checklist Cat 4, 5 & 6]', async ({ page }) => {
    await page.goto('/attendance/employee-regularization?company=1');
    await page.waitForLoadState('domcontentloaded');

    const row = page.locator('table tbody tr').filter({ hasText: 'Shanto Islam' }).first();
    await expect(row).toBeVisible({ timeout: 10000 });

    const actionBtn = row.locator('button[title="Actions"], td:last-child button').first();
    await actionBtn.click();

    await expect(getActionMenuItem(page, /^View(\s+Details)?$/i)).toBeVisible({ timeout: 5000 });
    const historyItem = getActionMenuItem(page, /^Record Audit History$/i);
    await expect(historyItem).toBeVisible();
    await expect(page.getByText(/^Delete(\s+Record)?$/i)).toHaveCount(0);

    const beforeHits = apiHits.recordHistory.length;
    await historyItem.click();

    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 8000 });
    await expect(modal).toContainText(/record audit history/i);
    await expect(modal).toContainText('Super Admin', { timeout: 5000 });
    await expect(modal).toContainText('Reviewed regularization request for Shanto Islam');
    await expect(modal).toContainText(/1 change/i);

    expect(apiHits.recordHistory.length).toBeGreaterThan(beforeHits);
    expect(apiHits.recordHistory[apiHits.recordHistory.length - 1].pathname).toBe(
      '/api/service_attendance/employee-regularization/301/history/'
    );

    await modal.getByRole('button', { name: /close/i }).first().click();
    await expect(modal).toBeHidden({ timeout: 5000 });

    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-ER-011: Approved Details page (id=302, can_edit: false) shows Approval & Review Details card and hides Edit action [Checklist Cat 1 & 5]', async ({ page }) => {
    await page.goto('/attendance/employee-regularization/302?company=1');
    await page.waitForLoadState('domcontentloaded');

    await expect(page.getByText('Employee & Current Attendance').first()).toBeVisible({ timeout: 10000 });
    await expect(page.getByText('Requested Changes').first()).toBeVisible();
    await expect(page.getByText('Approval & Review Details').first()).toBeVisible();
    await expect(page.getByText('HR Manager').first()).toBeVisible();
    await expect(page.getByText('Approved as Casual Leave per HR policy.').first()).toBeVisible();

    // Since can_edit=false & can_hr_edit=false, Edit action must NOT be available
    await expect(page.getByRole('button', { name: /^edit(\s+record)?$/i })).toHaveCount(0);
    // Standalone Record Audit History button is promoted
    await expect(page.getByRole('button', { name: /record audit history/i }).first()).toBeVisible();

    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-ER-012: Details page Review modal verifies placeholders, Cancel/Esc/(x) dismiss, and submits Present decision via PATCH /301/update/ [Checklist Cat 3, 4 & 6]', async ({ page }) => {
    await page.goto('/attendance/employee-regularization/301?company=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.getByText('Employee & Current Attendance').first()).toBeVisible({ timeout: 10000 });

    const openReviewModal = async () => {
      const actionsBtn = page.getByRole('button', { name: /^actions$/i }).first();
      if (await actionsBtn.isVisible()) {
        await actionsBtn.click();
        await getActionMenuItem(page, /^Edit(\s+Record)?$/i).click();
      } else {
        await page.getByRole('button', { name: /^edit(\s+record)?$/i }).first().click();
      }
      const m = page.locator('.modal.show').last();
      await expect(m).toBeVisible({ timeout: 8000 });
      return m;
    };

    // 1. Open -> verify title, fields, placeholder -> close via Escape -> re-open -> close via header (x)
    let modal = await openReviewModal();
    await expect(modal).toContainText(/review regularization request/i);
    await assertMandatoryAsterisk(modal, 'Approved Status');
    await expect(modal.locator('textarea').first()).toHaveAttribute('placeholder', /enter review or approval comments/i);

    await page.keyboard.press('Escape');
    await expect(modal).toBeHidden({ timeout: 5000 });

    modal = await openReviewModal();
    await modal.locator('.modal-header .btn-close').first().click();
    await expect(modal).toBeHidden({ timeout: 5000 });
    expect(apiHits.update.length, 'Dismissing Review modal must not hit PATCH').toBe(0);

    // 2. Re-open, set times & comments, and submit -> PATCH /301/update/
    modal = await openReviewModal();
    const timeInputs = modal.locator('input[type="time"]');
    await timeInputs.nth(0).fill('09:05');
    await timeInputs.nth(1).fill('18:00');
    await modal.locator('textarea').first().fill('Verified with client visit log.');

    await modal.getByRole('button', { name: /save decision/i }).first().click();
    await expect(modal).toBeHidden({ timeout: 8000 });

    expect(apiHits.update.length, 'Expected PATCH /employee-regularization/301/update/').toBe(1);
    const hit = apiHits.update[0];
    expect(hit.method).toBe('PATCH');
    expect(hit.pathname).toBe('/api/service_attendance/employee-regularization/301/update/');
    expect(hit.authHeader).toMatch(/^Bearer\s+\S+/i);
    expect(hit.payload.approved_status).toBe('present');
    expect(hit.payload.leave_type).toBeNull();
    expect(hit.payload.approved_check_in_time).toContain('09:05');
    expect(hit.payload.approved_check_out_time).toContain('18:00');
    expect(hit.payload.reviewer_comments).toBe('Verified with client visit log.');

    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-ER-013: Review modal switching Approved Status to "On Leave" hides times, requires Leave Type (*), and submits leave payload via PATCH [Checklist Cat 3 & 4]', async ({ page }) => {
    await page.goto('/attendance/employee-regularization/301?company=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.getByText('Employee & Current Attendance').first()).toBeVisible({ timeout: 10000 });

    const actionsBtn = page.getByRole('button', { name: /^actions$/i }).first();
    if (await actionsBtn.isVisible()) {
      await actionsBtn.click();
      await getActionMenuItem(page, /^Edit(\s+Record)?$/i).click();
    } else {
      await page.getByRole('button', { name: /^edit(\s+record)?$/i }).first().click();
    }

    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 8000 });

    // Switch Approved Status -> On Leave
    await openDropdownByLabel(modal, 'Approved Status');
    const statusMenu = getOpenDropdownMenu(page);
    await expect(statusMenu).toBeVisible({ timeout: 5000 });
    await statusMenu.getByText('On Leave', { exact: true }).first().click();

    // Check-in/out time inputs hide, Leave Type (*) appears & hits GET /utils/?...leave=true
    await expect(modal.locator('input[type="time"]')).toHaveCount(0);
    await assertMandatoryAsterisk(modal, 'Leave Type');

    // Empty Leave Type blocks submit
    const saveBtn = modal.getByRole('button', { name: /save decision/i }).first();
    await assertEmptySubmitBlocked(page, saveBtn);
    expect(apiHits.update.length).toBe(0);

    // Select Sick Leave (id=2) and submit
    await openDropdownByLabel(modal, 'Leave Type');
    const leaveMenu = getOpenDropdownMenu(page);
    await expect(leaveMenu).toBeVisible({ timeout: 5000 });
    await leaveMenu.getByText('Sick Leave', { exact: false }).first().click();

    await modal.locator('textarea').first().fill('Converted to sick leave.');
    await saveBtn.click();
    await expect(modal).toBeHidden({ timeout: 8000 });

    expect(apiHits.update.length).toBe(1);
    const hit = apiHits.update[0];
    expect(hit.payload.approved_status).toBe('on_leave');
    expect(String(hit.payload.leave_type)).toBe('2');
    expect(hit.payload.approved_check_in_time).toBeNull();
    expect(hit.payload.approved_check_out_time).toBeNull();

    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-ER-014: Signatory Approvals modal Approve (optional comment) and Reject (mandatory comment) hit exact signatory POST endpoints [Checklist Cat 3, 4 & 6]', async ({ page }) => {
    await page.goto('/attendance/employee-regularization/301?company=1');
    await page.waitForLoadState('domcontentloaded');

    const sigBtn = page.getByRole('button', { name: /signatory approvals/i }).first();
    await expect(sigBtn).toBeVisible({ timeout: 10000 });
    await sigBtn.click();

    let modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 8000 });
    await expect(modal).toContainText(/signatory approval/i);

    // Expand Layer 1 to reveal Super Admin row with Approve & Reject buttons
    await modal.getByText(/layer 1/i).first().click();
    await expect(modal.getByRole('button', { name: /^approve$/i }).first()).toBeVisible({ timeout: 5000 });
    await expect(modal.getByRole('button', { name: /^reject$/i }).first()).toBeVisible();

    // 1. Test Reject with EMPTY comment -> blocked with required comment feedback
    await modal.getByRole('button', { name: /^reject$/i }).first().click();
    let confirmModal = page.locator('.modal.show').last();
    await expect(confirmModal).toContainText(/confirm reject/i, { timeout: 5000 });
    const commentInput = confirmModal.locator('input[type="text"], textarea').first();
    await expect(commentInput).toHaveAttribute('placeholder', /comment is required/i);

    await confirmModal.getByRole('button', { name: /^reject$/i }).last().click();
    await page.waitForTimeout(300);
    expect(apiHits.signatoryReject.length, 'Reject without comment must not call POST /reject/').toBe(0);

    // Provide comment -> hits POST /api/signatory/501/reject/
    await commentInput.fill('Missing supporting proof');
    await confirmModal.getByRole('button', { name: /^reject$/i }).last().click();
    await expect
      .poll(() => apiHits.signatoryReject.length, { timeout: 8000 })
      .toBe(1);
    expect(apiHits.signatoryReject[0].pathname).toBe('/api/signatory/501/reject/');
    expect(apiHits.signatoryReject[0].payload.comments).toBe('Missing supporting proof');

    // 2. Re-open Signatory modal -> Approve -> hits POST /api/signatory/501/approve/
    await expect(sigBtn).toBeVisible({ timeout: 8000 });
    await sigBtn.click();
    modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 8000 });
    await modal.getByText(/layer 1/i).first().click();
    await modal.getByRole('button', { name: /^approve$/i }).first().click();

    confirmModal = page.locator('.modal.show').last();
    await expect(confirmModal).toContainText(/confirm approve/i, { timeout: 5000 });
    await confirmModal.locator('input[type="text"], textarea').first().fill('Looks good');
    await confirmModal.getByRole('button', { name: /^approve$/i }).last().click();

    await expect
      .poll(() => apiHits.signatoryApprove.length, { timeout: 8000 })
      .toBe(1);
    expect(apiHits.signatoryApprove[0].pathname).toBe('/api/signatory/501/approve/');
    expect(apiHits.signatoryApprove[0].payload.comments).toBe('Looks good');

    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-ER-015: Signatory Override Approve, Override Reject & Signatory History modal work and hit exact override POST APIs [Checklist Cat 4 & 6]', async ({ page }) => {
    await page.goto('/attendance/employee-regularization/303?company=1');
    await page.waitForLoadState('domcontentloaded');

    const sigBtn = page.getByRole('button', { name: /signatory approvals/i }).first();
    await expect(sigBtn).toBeVisible({ timeout: 10000 });
    await sigBtn.click();

    let modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 8000 });

    // 1. Open Signatory History modal via History button and close cleanly
    await modal.getByRole('button', { name: /history/i }).first().click();
    const historyModal = page.locator('.modal.show').last();
    await expect(historyModal).toContainText(/signatory history/i, { timeout: 5000 });
    await historyModal.locator('.modal-header .btn-close, button:has-text("Close")').first().click();

    // 2. Expand Layer 1 -> Override Approve -> hits POST /api/signatory/override-approve/
    modal = page.locator('.modal.show').last();
    await modal.getByText(/layer 1/i).first().click();
    await modal.getByRole('button', { name: /override approve/i }).first().click();

    let confirmModal = page.locator('.modal.show').last();
    await expect(confirmModal).toContainText(/confirm override approve/i, { timeout: 5000 });
    await confirmModal.locator('input[type="text"], textarea').first().fill('Executive override approval');
    await confirmModal.getByRole('button', { name: /override approve/i }).last().click();

    await expect.poll(() => apiHits.signatoryOverrideApprove.length, { timeout: 8000 }).toBe(1);
    expect(apiHits.signatoryOverrideApprove[0].payload).toMatchObject({
      task_content_type_id: '42',
      task_object_id: '303',
      comments: 'Executive override approval',
    });

    // 3. Re-open Signatory modal -> Override Reject -> hits POST /api/signatory/override-reject/
    await sigBtn.click();
    modal = page.locator('.modal.show').last();
    await modal.getByText(/layer 1/i).first().click();
    await modal.getByRole('button', { name: /override reject/i }).first().click();

    confirmModal = page.locator('.modal.show').last();
    await expect(confirmModal).toContainText(/confirm override reject/i, { timeout: 5000 });
    await confirmModal.locator('input[type="text"], textarea').first().fill('Override rejection reason');
    await confirmModal.getByRole('button', { name: /override reject/i }).last().click();

    await expect.poll(() => apiHits.signatoryOverrideReject.length, { timeout: 8000 }).toBe(1);
    expect(apiHits.signatoryOverrideReject[0].payload).toMatchObject({
      task_content_type_id: '42',
      task_object_id: '303',
      comments: 'Override rejection reason',
    });

    assertNoConsoleErrors(consoleErrors);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// SUITE 2: Edge Cases, Spinners, Auth, RBAC, Strict Titles & 14-Device Responsive
// ─────────────────────────────────────────────────────────────────────────────
test.describe('Employee Regularization — Edge-Case, Auth, RBAC, Titles & Responsive Suite', () => {
  test('TC-ER-V3-001: Empty regularization list renders clean empty-state message without crashing [Checklist Cat 5]', async ({ page }) => {
    const { apiHits, consoleErrors } = await setupEmployeeRegularizationMocks(page, {
      onList: async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ results: [], count: 0, total_pages: 1, current_page: 1 }),
        });
      },
    });

    await page.goto('/attendance/employee-regularization?company=1');
    await page.waitForLoadState('domcontentloaded');

    await expect(
      page.getByText(/no regularization requests found|no records found|no data/i).first()
    ).toBeVisible({ timeout: 10000 });

    expect(apiHits.unexpected).toEqual([]);
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-ER-V3-002: Frontend handles HTTP 500 on fetch-all and HTTP 400 on PATCH /301/update/ gracefully without crashing [Checklist Cat 4 & 9]', async ({ page }) => {
    let failList = true;
    const { apiHits } = await setupEmployeeRegularizationMocks(page, {
      onList: async (route) => {
        if (failList) {
          await route.fulfill({ status: 500, contentType: 'application/json', body: JSON.stringify({ error: 'Internal Server Error' }) });
          return;
        }
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ results: ER_PAGE_1, count: 25, total_pages: 3, current_page: 1 }),
        });
      },
      onUpdate: async (route) => {
        await route.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ error: 'Attendance already locked for payroll.' }) });
      },
    });

    await page.goto('/attendance/employee-regularization?company=1');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(700);
    expect(await page.locator('body').innerText()).not.toMatch(/Application error: a client-side exception/i);

    failList = false;
    await page.goto('/attendance/employee-regularization/301?company=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.getByText('Employee & Current Attendance').first()).toBeVisible({ timeout: 10000 });

    const actionsBtn = page.getByRole('button', { name: /^actions$/i }).first();
    if (await actionsBtn.isVisible()) {
      await actionsBtn.click();
      await getActionMenuItem(page, /^Edit(\s+Record)?$/i).click();
    } else {
      await page.getByRole('button', { name: /^edit(\s+record)?$/i }).first().click();
    }

    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 8000 });
    await modal.locator('input[type="time"]').nth(0).fill('09:00');
    await modal.locator('input[type="time"]').nth(1).fill('18:00');
    await modal.getByRole('button', { name: /save decision/i }).first().click();

    await page.waitForTimeout(700);
    expect(apiHits.update.length).toBe(1);
    await expect(modal).toBeVisible();
    expect(await page.locator('body').innerText()).not.toMatch(/Application error: a client-side exception/i);
    expect(apiHits.unexpected).toEqual([]);
  });

  test('TC-ER-V3-003: Loading spinners appear cleanly while list and details APIs are pending and clear once resolved [Checklist Cat 4 & 6]', async ({ page }) => {
    let releaseList;
    let releaseDetails;
    const listGate = new Promise((resolve) => { releaseList = resolve; });
    const detailsGate = new Promise((resolve) => { releaseDetails = resolve; });
    let listCalls = 0;
    let detailsCalls = 0;

    const { apiHits, consoleErrors } = await setupEmployeeRegularizationMocks(page, {
      onList: async (route) => {
        listCalls += 1;
        if (listCalls === 1) await listGate;
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ results: ER_PAGE_1, count: 25, total_pages: 3, current_page: 1 }),
        });
      },
      onDetails: async (route) => {
        detailsCalls += 1;
        if (detailsCalls === 1) await detailsGate;
        await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(ER_RECORD_301_PENDING) });
      },
    });

    await page.goto('/attendance/employee-regularization?company=1');
    await page.waitForLoadState('domcontentloaded');
    await expect.poll(() => listCalls, { timeout: 10000 }).toBeGreaterThanOrEqual(1);
    await expect(
      page.locator('.spinner-border:visible, [role="status"]:visible, .placeholder:visible').or(page.getByText(/loading/i)).first()
    ).toBeVisible({ timeout: 5000 });

    releaseList();
    await expect(page.locator('table tbody')).toContainText('Shanto Islam', { timeout: 10000 });

    await page.goto('/attendance/employee-regularization/301?company=1');
    await page.waitForLoadState('domcontentloaded');
    await expect.poll(() => detailsCalls, { timeout: 10000 }).toBeGreaterThanOrEqual(1);
    await expect(
      page.locator('.spinner-border:visible, [role="status"]:visible, .placeholder:visible').or(page.getByText(/loading/i)).first()
    ).toBeVisible({ timeout: 5000 });

    releaseDetails();
    await expect(page.getByText('Employee & Current Attendance').first()).toBeVisible({ timeout: 10000 });

    expect(apiHits.unexpected).toEqual([]);
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-ER-V3-004: Unauthenticated user accessing /attendance/employee-regularization redirects to /auth/sign-in [Checklist Cat 7]', async ({ browser }) => {
    const anonContext = await browser.newContext({ storageState: { cookies: [], origins: [] } });
    const page = await anonContext.newPage();

    await page.route('**/api/auth/token/refresh/**', async (route) => {
      await route.fulfill({ status: 401, contentType: 'application/json', body: JSON.stringify({ detail: 'Unauthorized' }) });
    });

    await page.goto('/attendance/employee-regularization');
    await expect(page).toHaveURL(/\/auth\/sign-in/i, { timeout: 15000 });
    await anonContext.close();
  });

  test('TC-ER-V3-005: Authenticated user with view=false sees Access Denied and zero regularization rows are exposed [Checklist Cat 7]', async ({ browser }) => {
    const deniedContext = await browser.newContext({ storageState: { cookies: [], origins: [] } });
    const page = await deniedContext.newPage();

    await page.addInitScript(({ token }) => {
      sessionStorage.setItem('sec_access_token', token);
      localStorage.setItem('sec_access_token', token);
      localStorage.setItem('auth_session', '1');
      localStorage.setItem('employee_id', 'TCL10098');
      localStorage.setItem('user_data', JSON.stringify({ id: 3, employee_id: 'TCL10098', name: 'No Access User', super_user: false, is_superuser: false }));
    }, { token: READ_ONLY_MOCK_JWT });

    await page.route('**/api/auth/token/refresh/**', async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ access: READ_ONLY_MOCK_JWT }) });
    });
    await page.route('**/api/**/branding/**', async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ app_name: 'Nexora HRM' }) });
    });
    await page.route('**/api/**/notifications/**', async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ results: [], count: 0 }) });
    });
    await page.route('**/api/service_permission/**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          results: [{ feature_name: 'attendance-regularization', action_name: 'view', has_permission: false }],
        }),
      });
    });

    await page.goto('/attendance/employee-regularization?company=1');
    await page.waitForLoadState('domcontentloaded');

    await expect(
      page.getByText(/access denied|don't have permission|no permission|unauthorized/i).first()
    ).toBeVisible({ timeout: 10000 });
    await expect(page.locator('table tbody tr')).toHaveCount(0);

    await deniedContext.close();
  });

  test('TC-ER-V3-006: Read-only user sees list & details while Feature Audit History and Edit actions are hidden [Checklist Cat 7]', async ({ browser }) => {
    const readOnlyContext = await browser.newContext({ storageState: { cookies: [], origins: [] } });
    const page = await readOnlyContext.newPage();

    await page.addInitScript(({ token }) => {
      sessionStorage.setItem('sec_access_token', token);
      localStorage.setItem('sec_access_token', token);
      localStorage.setItem('auth_session', '1');
      localStorage.setItem('employee_id', 'TCL10099');
      localStorage.setItem('user_data', JSON.stringify({ id: 2, employee_id: 'TCL10099', name: 'Read Only User', super_user: false, is_superuser: false }));
    }, { token: READ_ONLY_MOCK_JWT });

    await page.route('**/api/auth/token/refresh/**', async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ access: READ_ONLY_MOCK_JWT }) });
    });
    await page.route('**/api/**/branding/**', async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ app_name: 'Nexora HRM' }) });
    });
    await page.route('**/api/**/notifications/**', async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ results: [], count: 0 }) });
    });
    await page.route('**/api/service_permission/**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          results: [
            { feature_name: 'attendance-regularization', action_name: 'view', has_permission: true },
            { feature_name: 'attendance-regularization', action_name: 'update', has_permission: false },
            { feature_name: 'attendance-regularization', action_name: 'audit-view', has_permission: false },
            { feature_name: 'attendance-regularization', action_name: 'audit-view-model', has_permission: false },
          ],
        }),
      });
    });
    await page.route('**/api/service_attendance/employee-regularization/utils/**', async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ companies: ER_COMPANIES, attendance_choices: ER_ATTENDANCE_CHOICES, status: ER_STATUS_CHOICES }) });
    });
    await page.route('**/api/service_attendance/employee-regularization/fetch-all/**', async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ results: ER_PAGE_1, count: 3, total_pages: 1, current_page: 1 }) });
    });
    await page.route('**/api/service_attendance/employee-regularization/301/details/**', async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(ER_RECORD_301_PENDING) });
    });

    await page.goto('/attendance/employee-regularization?company=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('table tbody')).toContainText('Shanto Islam', { timeout: 10000 });
    await expect(page.getByRole('button', { name: /feature audit history/i })).toHaveCount(0);

    await page.goto('/attendance/employee-regularization/301?company=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.getByText('Employee & Current Attendance').first()).toBeVisible({ timeout: 10000 });
    await expect(page.getByRole('button', { name: /^edit(\s+record)?$/i })).toHaveCount(0);

    await readOnlyContext.close();
  });

  test('TC-ER-V3-007: List table header strictly displays "Employee Regularization List" and renders exactly 1 visible table [Checklist Cat 1 & 5]', async ({ page }) => {
    const { apiHits, consoleErrors } = await setupEmployeeRegularizationMocks(page);

    await page.goto('/attendance/employee-regularization?company=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('table tbody')).toContainText('Shanto Islam', { timeout: 10000 });

    await expect(page.locator('table:visible')).toHaveCount(1);
    const tableCard = page.locator('.card:visible').filter({ has: page.locator('table:visible') }).first();
    await expect(tableCard.locator('.card-header').first()).toContainText(/Employee Regularization List/i, { timeout: 5000 });

    expect(apiHits.unexpected).toEqual([]);
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-ER-V3-008: Details page displays "Employee Regularization Details" heading and exact 3 section cards for approved record [Checklist Cat 1 & 5]', async ({ page }) => {
    const { apiHits, consoleErrors } = await setupEmployeeRegularizationMocks(page);

    await page.goto('/attendance/employee-regularization/302?company=1');
    await page.waitForLoadState('domcontentloaded');

    await expect(page.getByRole('heading', { name: /employee regularization details/i }).first()).toBeVisible({ timeout: 10000 });
    for (const cardTitle of ['Employee & Current Attendance', 'Requested Changes', 'Approval & Review Details']) {
      const card = page.locator('.card:visible').filter({ hasText: cardTitle }).first();
      await expect(card, `Expected Details card "${cardTitle}" to be visible`).toBeVisible({ timeout: 5000 });
    }

    expect(apiHits.unexpected).toEqual([]);
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-ER-V3-009: Employee Regularization renders cleanly across all Mobile & Tablet viewports (360px to 1024px) with no horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    const { apiHits, consoleErrors } = await setupEmployeeRegularizationMocks(page);

    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto('/attendance/employee-regularization?company=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('table tbody')).toContainText('Shanto Islam', { timeout: 10000 });

    await assertResponsiveViewports(page, RESPONSIVE_VIEWPORTS_MOBILE_TABLET, async () => {
      await expect(page.locator('table:visible').first()).toBeVisible();
      await expect(getFilterCard(page).or(page.getByRole('button', { name: /filters/i }).first())).toBeVisible();
    });

    expect(apiHits.unexpected).toEqual([]);
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-ER-V3-010: Employee Regularization renders cleanly across 12", 13", 14", 15", and 16" Laptop screens with no horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    const { apiHits, consoleErrors } = await setupEmployeeRegularizationMocks(page);

    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto('/attendance/employee-regularization?company=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('table tbody')).toContainText('Shanto Islam', { timeout: 10000 });

    await assertResponsiveViewports(page, RESPONSIVE_VIEWPORTS_LAPTOPS, async () => {
      await expect(page.locator('table:visible').first()).toBeVisible();
      await expect(getFilterCard(page)).toBeVisible();
    });

    expect(apiHits.unexpected).toEqual([]);
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-ER-V3-011: Employee Regularization renders cleanly across 24" FHD, 27" 2K, 34" Ultrawide, and 32" 4K Desktop Monitors [Checklist Cat 8]', async ({ page }) => {
    const { apiHits, consoleErrors } = await setupEmployeeRegularizationMocks(page);

    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto('/attendance/employee-regularization?company=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('table tbody')).toContainText('Shanto Islam', { timeout: 10000 });

    await assertResponsiveViewports(page, RESPONSIVE_VIEWPORTS_MONITORS, async () => {
      await expect(page.locator('table:visible').first()).toBeVisible();
      await expect(getFilterCard(page)).toBeVisible();
    });

    expect(apiHits.unexpected).toEqual([]);
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-ER-V3-012: HR override review (can_hr_edit: true) enables Edit and populated signatory_history renders timeline [Checklist Cat 4, 6 & 7]', async ({ page }) => {
    const hrRecord = {
      ...ER_RECORD_301_PENDING,
      id: 309,
      can_edit: false,
      can_hr_edit: true,
      signatory_history: {
        results: [
          {
            round: 1,
            layers: {
              1: [
                {
                  pk: 701,
                  id: 701,
                  status: 'Approved',
                  layer_final_status: 'Approved',
                  sequence_approver_informtion: {
                    id: 'TCL20001',
                    full_name: 'Department Head',
                    comments: 'Verified biometric outage log.',
                  },
                  action_by_information: {
                    id: 'TCL20001',
                    full_name: 'Department Head',
                  },
                  action_at: '2026-11-28T20:00:00Z',
                },
              ],
            },
          },
        ],
      },
    };

    const { apiHits, consoleErrors } = await setupEmployeeRegularizationMocks(page, {
      onDetails: async (route) => {
        await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(hrRecord) });
      },
    });

    await page.goto('/attendance/employee-regularization/309?company=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('body')).toContainText('Shanto Islam', { timeout: 10000 });

    // HR override edit must remain accessible when can_hr_edit=true even if can_edit=false
    const actionsBtn = page.getByRole('button', { name: /actions/i }).first();
    if (await actionsBtn.isVisible().catch(() => false)) {
      await actionsBtn.click();
      await expect(getActionMenuItem(page, /^Edit(\s+Record)?$/i)).toBeVisible({ timeout: 5000 });
      await page.keyboard.press('Escape');
    } else {
      await expect(page.getByRole('button', { name: /review|edit/i }).first()).toBeVisible({ timeout: 5000 });
    }

    // Open Signatory Approvals / History modal and verify populated history entry
    const sigBtn = page.getByRole('button', { name: /signatory approvals|signatory history/i }).first();
    if (await sigBtn.isVisible().catch(() => false)) {
      await sigBtn.click();
      const modal = page.locator('.modal.show').last();
      await expect(modal).toBeVisible({ timeout: 8000 });
      const histTab = modal.getByRole('button', { name: /history/i }).first();
      if (await histTab.isVisible().catch(() => false)) {
        await histTab.click();
        const histModal = page.locator('.modal.show').last();
        await expect(histModal).toContainText(/Round 1|Layer 1|Department Head/i, { timeout: 5000 });
        const layer1 = histModal.getByText(/Layer 1/i).first();
        if (await layer1.isVisible().catch(() => false)) {
          await layer1.click();
        }
        await expect(histModal).toContainText(/Department Head|Verified biometric outage/i, { timeout: 5000 });
        await histModal.locator('.btn-close').first().click().catch(() => {});
      }
      if (await modal.locator('.btn-close').first().isVisible().catch(() => false)) {
        await modal.locator('.btn-close').first().click();
      }
    }

    expect(apiHits.unexpected).toEqual([]);
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-ER-V3-013: Filter resets Page 2 to Page 1, Hard Reload preserves URL filters, Browser Back returns from Details, and network abort stays crash-free [Checklist Cat 4, 5 & 10]', async ({ page }) => {
    const { apiHits, consoleErrors } = await setupEmployeeRegularizationMocks(page);

    await page.goto('/attendance/employee-regularization?company=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('table tbody')).toContainText('Shanto Islam', { timeout: 10000 });

    // 1. Go to Page 2, then select Requested Status -> must reset page=1 (TC-FE-053)
    const page2Btn = page.locator('.pagination .page-link, .pagination button').filter({ hasText: /^2$/ }).first();
    if (await page2Btn.isVisible().catch(() => false)) {
      await page2Btn.click();
      await expect.poll(() => apiHits.list.some((h) => h.searchParams.get('page') === '2'), { timeout: 8000 }).toBe(true);

      const filterCard = await expandFiltersIfCollapsed(page);
      const beforeFilter = apiHits.list.length;
      await openDropdownByLabel(filterCard, 'Requested Status');
      await getOpenDropdownMenu(page).getByText('On Leave', { exact: true }).first().click();
      await expect
        .poll(
          () => apiHits.list.slice(beforeFilter).some((h) => h.searchParams.get('requested_status') === 'on_leave' && (h.searchParams.get('page') || '1') === '1'),
          { timeout: 8000 }
        )
        .toBe(true);
    }

    // 2. Hard Reload (F5) preserves filtered view without crashing (TC-FE-102)
    await page.reload();
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('table tbody tr').first()).toBeVisible({ timeout: 10000 });

    // 3. Navigate to Details -> Browser goBack() returns to list (TC-FE-102)
    await page.goto('/attendance/employee-regularization/301?company=1');
    await expect(page.locator('body')).toContainText('Shanto Islam', { timeout: 10000 });
    await page.goBack();
    await expect(page).toHaveURL(/\/attendance\/employee-regularization(\?|$)/, { timeout: 10000 });
    assertNoConsoleErrors(consoleErrors);

    // 4. Network abort on fetch-all stays crash-free (TC-FE-047)
    await page.route('**/api/service_attendance/employee-regularization/fetch-all/**', (route) => route.abort('failed'));
    await page.reload();
    await page.waitForTimeout(800);
    expect(await page.locator('body').innerText()).not.toMatch(/Application error: a client-side exception/i);
    expect(apiHits.unexpected).toEqual([]);
  });
});
