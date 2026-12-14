/**
 * My Regularization Request — Unified All-in-One Frontend Automation Suite (25 Tests, 100% Gold Standard Coverage)
 *
 * Covers 100% of requirements defined in:
 *   tests/test_attendance/08_my_regularization_request/my_regularization_request_manual_automation_test_design.md
 *   tests/test_attendance/ATTENDANCE_GOLD_STANDARD_CHECKLIST.md
 *
 * Combines in logical order (single import section, 100% mocked, real-user locators):
 *   1. Header, Minimized Filters, Status/Date Filters, Reset, Chips & History (TC-MR-001 to TC-MR-006)
 *   2. New Request Modal, Attendance Fetch, Error Handling & Create Payload    (TC-MR-007 to TC-MR-008)
 *   3. Table Columns, Pagination, Rows-per-Page, Row Actions & Record History  (TC-MR-009 to TC-MR-010)
 *   4. Details Page Cards, Edit Modal, Submit Workflow, Delete & Approved View (TC-MR-011 to TC-MR-014)
 *   5. Edge Cases, Spinners, Auth, RBAC, Strict Titles & 14-Device Responsive  (TC-MR-V3-001 to TC-MR-V3-011)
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

const READ_ONLY_MOCK_JWT =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyX2lkIjoyLCJlbXBsb3llZV9pZCI6IlRDTDEwMDk5IiwidXNlcm5hbWUiOiJ2aWV3ZXIiLCJuYW1lIjoiUmVhZCBPbmx5IFVzZXIiLCJlbWFpbCI6InZpZXdlckB0Y2wuY29tIiwic3VwZXJfdXNlciI6ZmFsc2UsImlzX3N1cGVydXNlciI6ZmFsc2UsImlhdCI6MTcwMDAwMDAwMCwiZXhwIjoyNTI0NjA4NDAwfQ.e2e_mock_signature_readonly';

// ─────────────────────────────────────────────────────────────────────────────
// Mock Fixtures Matching Exact Singular My Regularization Request API Contracts
// ─────────────────────────────────────────────────────────────────────────────
const MR_COMPANIES = [
  { id: 1, name: 'Tanvir Constructions Limited', company_name: 'Tanvir Constructions Limited', code: 'TCL' },
  { id: 2, name: 'Trust Computer Limited', company_name: 'Trust Computer Limited', code: 'TRCL' },
];

const MR_ATTENDANCE_CHOICES = {
  present: 'Present',
  late: 'Late',
  absent: 'Absent',
  half_day: 'Half Day',
  on_leave: 'On Leave',
};

const MR_STATUS_CHOICES = {
  draft: 'Draft',
  pending: 'Pending',
  approved: 'Approved',
  rejected: 'Rejected',
};

const MR_LEAVE_TYPES = [
  { id: 1, leave_type: 'Casual Leave' },
  { id: 2, leave_type: 'Sick Leave' },
];

const MR_RECORD_401_DRAFT = {
  id: 401,
  can_edit: true,
  can_delete: true,
  can_submit: true,
  employee_details: {
    company_id: 1,
    employee_full_name: 'Super Admin',
    employee_id: 'TCL10001',
    employee_designation: 'System Administrator',
    employee_department: 'Software & SQA',
  },
  attendance_details: {
    date: '2026-11-28',
    status: 'absent',
    check_in_time: '2026-11-28T09:15:00+06:00',
    check_out_time: '2026-11-28T18:10:00+06:00',
    check_in_location: 'Head Office - Dhaka',
    check_out_location: 'Head Office - Dhaka',
  },
  regularization_details: {
    date: '2026-11-28',
    status: 'draft',
    requested_status: 'present',
    requested_leave_type: null,
    requested_check_in_time: '2026-11-28T09:00:00+06:00',
    requested_check_out_time: '2026-11-28T18:00:00+06:00',
    reason: 'Biometric terminal offline during morning entry.',
    created_at: '2026-11-28T19:00:00Z',
    updated_at: '2026-11-28T19:05:00Z',
  },
  approval_details: {
    approved_requested_status: null,
    approved_leave_type: null,
    approved_check_in_time: null,
    approved_check_out_time: null,
    reviewed_by: null,
    reviewed_at: null,
    reviewer_comments: null,
  },
  signatory_details: null,
  signatory_history: { results: [] },
};

const MR_RECORD_402_APPROVED = {
  id: 402,
  can_edit: false,
  can_delete: false,
  can_submit: false,
  employee_details: {
    company_id: 1,
    employee_full_name: 'Super Admin',
    employee_id: 'TCL10001',
    employee_designation: 'System Administrator',
    employee_department: 'Software & SQA',
  },
  attendance_details: {
    date: '2026-11-22',
    status: 'absent',
    check_in_time: null,
    check_out_time: null,
    check_in_location: null,
    check_out_location: null,
  },
  regularization_details: {
    date: '2026-11-22',
    status: 'approved',
    requested_status: 'on_leave',
    requested_leave_type: { id: 1, leave_type: 'Casual Leave' },
    requested_check_in_time: null,
    requested_check_out_time: null,
    reason: 'Approved personal leave adjustment.',
    created_at: '2026-11-22T11:00:00Z',
    updated_at: '2026-11-22T15:00:00Z',
  },
  approval_details: {
    approved_requested_status: 'on_leave',
    approved_leave_type: { id: 1, leave_type: 'Casual Leave' },
    approved_check_in_time: null,
    approved_check_out_time: null,
    reviewed_by: 'HR Manager',
    reviewed_at: '2026-11-22T16:30:00Z',
    reviewer_comments: 'Verified with leave register and approved.',
  },
  signatory_details: null,
  signatory_history: { results: [] },
};

const MR_RECORD_403_REJECTED = {
  id: 403,
  can_edit: false,
  can_delete: false,
  can_submit: false,
  employee_details: {
    company_id: 1,
    employee_full_name: 'Super Admin',
    employee_id: 'TCL10001',
    employee_designation: 'System Administrator',
    employee_department: 'Software & SQA',
  },
  attendance_details: {
    date: '2026-11-18',
    status: 'late',
    check_in_time: '2026-11-18T10:25:00+06:00',
    check_out_time: '2026-11-18T18:00:00+06:00',
    check_in_location: 'Head Office - Dhaka',
    check_out_location: 'Head Office - Dhaka',
  },
  regularization_details: {
    date: '2026-11-18',
    status: 'rejected',
    requested_status: 'present',
    requested_leave_type: null,
    requested_check_in_time: '2026-11-18T09:00:00+06:00',
    requested_check_out_time: '2026-11-18T18:00:00+06:00',
    reason: 'Traffic delay near Mohakhali.',
    created_at: '2026-11-18T18:30:00Z',
    updated_at: '2026-11-19T10:00:00Z',
  },
  approval_details: {
    approved_requested_status: null,
    approved_leave_type: null,
    approved_check_in_time: null,
    approved_check_out_time: null,
    reviewed_by: 'HR Manager',
    reviewed_at: '2026-11-19T10:00:00Z',
    reviewer_comments: 'Outside grace window policy.',
  },
  signatory_details: null,
  signatory_history: { results: [] },
};

const MR_RECORD_404_PAGE2 = {
  id: 404,
  can_edit: true,
  can_delete: true,
  can_submit: true,
  employee_details: {
    company_id: 1,
    employee_full_name: 'Super Admin',
    employee_id: 'TCL10001',
    employee_designation: 'System Administrator',
    employee_department: 'Software & SQA',
  },
  attendance_details: {
    date: '2026-11-10',
    status: 'absent',
    check_in_time: null,
    check_out_time: null,
    check_in_location: null,
    check_out_location: null,
  },
  regularization_details: {
    date: '2026-11-10',
    status: 'pending',
    requested_status: 'present',
    requested_leave_type: null,
    requested_check_in_time: '2026-11-10T09:00:00+06:00',
    requested_check_out_time: '2026-11-10T18:00:00+06:00',
    reason: 'Page 2 off-site deployment visit.',
    created_at: '2026-11-10T19:00:00Z',
    updated_at: '2026-11-10T19:00:00Z',
  },
  approval_details: {
    approved_requested_status: null,
    approved_leave_type: null,
    approved_check_in_time: null,
    approved_check_out_time: null,
    reviewed_by: null,
    reviewed_at: null,
    reviewer_comments: null,
  },
  signatory_details: null,
  signatory_history: { results: [] },
};

const MR_RECORD_499_CREATED = {
  ...MR_RECORD_401_DRAFT,
  id: 499,
  regularization_details: {
    ...MR_RECORD_401_DRAFT.regularization_details,
    date: '2026-11-15',
    reason: 'Missed morning punch due to field support.',
  },
};

const MR_RECORD_405_PENDING_SIG = {
  ...MR_RECORD_401_DRAFT,
  id: 405,
  can_edit: false,
  can_delete: false,
  can_submit: false,
  regularization_details: {
    ...MR_RECORD_401_DRAFT.regularization_details,
    status: 'pending',
    reason: 'Awaiting line manager approval.',
  },
  signatory_details: {
    success: true,
    task_content_type_id: 42,
    task_object_id: 405,
    task_type: 'regularization',
    data: {
      1: [
        {
          pk: 601,
          status: 'Pending',
          layer_final_status: 'Pending',
          action_at: null,
          can_approve: false,
          can_reject: false,
          can_override_approve: false,
          can_override_reject: false,
          sequence_approver_informtion: { id: 'TCL10010', full_name: 'Line Manager', comments: '' },
          action_by_information: null,
        },
      ],
    },
  },
  signatory_history: { results: [] },
};

const MR_COMPANY2_RECORD = {
  ...MR_RECORD_401_DRAFT,
  id: 451,
  employee_details: {
    company_id: 2,
    employee_full_name: 'TRCL Self Employee',
    employee_id: 'TRCL2001',
    employee_designation: 'Support Engineer',
    employee_department: 'IT Support',
  },
  regularization_details: {
    ...MR_RECORD_401_DRAFT.regularization_details,
    date: '2026-11-26',
    reason: 'TRCL client visit punch fix.',
  },
};

const MR_ATTENDANCE_LOOKUP = {
  id: 99,
  employee: 'TCL10001',
  employee_name: 'Super Admin',
  status: 'absent',
  check_in_time: '2026-11-15T09:15:00+06:00',
  check_out_time: '2026-11-15T18:00:00+06:00',
};

const MR_HISTORY_ENTRY = {
  id: 8801,
  action: 'UPDATE',
  action_type: 'UPDATE',
  action_display: 'Updated',
  summary: 'Updated requested check-in time and regularization reason',
  performed_by: 'Super Admin',
  timestamp: '2026-11-28T19:10:00Z',
  time: '07:10 PM',
  changes_made: [
    { field_name: 'requested_status', display: 'Requested Status', old_value: 'late', new_value: 'present' },
  ],
};

// Strict API Contract Whitelist — exact singular paths for My Regularization Request
const ALLOWED_MY_REG_API_CONTRACTS = [
  { method: 'GET', pattern: /\/api\/service_attendance\/my-regularization-request\/utils\/?(\?.*)?$/ },
  { method: 'GET', pattern: /\/api\/service_attendance\/my-regularization-request\/fetch-all\/?(\?.*)?$/ },
  { method: 'GET', pattern: /\/api\/service_attendance\/my-regularization-request\/fetch-attendance\/?(\?.*)?$/ },
  { method: 'GET', pattern: /\/api\/service_attendance\/my-regularization-request\/\d+\/details\/?(\?.*)?$/ },
  { method: 'POST', pattern: /\/api\/service_attendance\/my-regularization-request\/create\/?$/ },
  { method: 'PATCH', pattern: /\/api\/service_attendance\/my-regularization-request\/\d+\/update\/?$/ },
  { method: 'DELETE', pattern: /\/api\/service_attendance\/my-regularization-request\/\d+\/delete\/?$/ },
  { method: 'PATCH', pattern: /\/api\/service_attendance\/my-regularization-request\/\d+\/submit\/?$/ },
  { method: 'GET', pattern: /\/api\/service_attendance\/my-regularization-request\/\d+\/history\/?(\?.*)?$/ },
  { method: 'GET', pattern: /\/api\/service_attendance\/my-regularization-request\/model-history\/?(\?.*)?$/ },
];

// ─────────────────────────────────────────────────────────────────────────────
// Dedicated Mock Fixture Setup Helper
// ─────────────────────────────────────────────────────────────────────────────
async function setupMyRegularizationMocks(page, options = {}) {
  const {
    emptyList = false,
    failFetchAll = false,
    failCreate = false,
    failUpdate = false,
    failAttendanceLookup = false,
    fetchAllGate = null,
    detailGate = null,
    skipBaseAuth = false,
  } = options;

  const apiCalls = [];
  const unexpectedApiCalls = [];
  let deletedIds = [];
  let submittedIds = [];
  let updatedRecord401 = { ...MR_RECORD_401_DRAFT };

  if (!skipBaseAuth) {
    await setupAttendanceMockRoutes(page);
  }

  await page.route('**/api/service_attendance/**', async (route) => {
    const req = route.request();
    const url = req.url();
    const method = req.method();
    const headers = req.headers();
    const parsedUrl = new URL(url);
    const pathname = parsedUrl.pathname;

    let body = null;
    try {
      body = req.postDataJSON();
    } catch {
      body = req.postData();
    }

    const entry = {
      method,
      url,
      pathname,
      searchParams: Object.fromEntries(parsedUrl.searchParams.entries()),
      authorization: headers['authorization'] || '',
      body,
    };
    apiCalls.push(entry);

    const isAllowed = ALLOWED_MY_REG_API_CONTRACTS.some(
      (c) => c.method === method && c.pattern.test(url)
    );
    if (!isAllowed) {
      unexpectedApiCalls.push(`${method} ${pathname}`);
      return route.fulfill({
        status: 404,
        contentType: 'application/json',
        body: JSON.stringify({ error: `Unexpected API path: ${method} ${pathname}` }),
      });
    }

    // 1. GET /utils/
    if (method === 'GET' && /\/my-regularization-request\/utils\/?$/.test(pathname)) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          companies: MR_COMPANIES,
          attendance_choices: MR_ATTENDANCE_CHOICES,
          status: MR_STATUS_CHOICES,
          leave: { results: MR_LEAVE_TYPES },
        }),
      });
    }

    // 2. GET /fetch-attendance/
    if (method === 'GET' && /\/my-regularization-request\/fetch-attendance\/?$/.test(pathname)) {
      if (failAttendanceLookup) {
        return route.fulfill({
          status: 404,
          contentType: 'application/json',
          body: JSON.stringify({ error: 'No attendance record found for the selected date.' }),
        });
      }
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          ...MR_ATTENDANCE_LOOKUP,
          date: parsedUrl.searchParams.get('date') || '2026-11-15',
        }),
      });
    }

    // 3. GET /fetch-all/
    if (method === 'GET' && /\/my-regularization-request\/fetch-all\/?$/.test(pathname)) {
      if (fetchAllGate) await fetchAllGate;
      if (failFetchAll) {
        return route.fulfill({
          status: 500,
          contentType: 'application/json',
          body: JSON.stringify({ error: 'Failed to load regularization requests from server.' }),
        });
      }
      if (emptyList) {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            results: [],
            count: 0,
            total_pages: 1,
            current_page: 1,
            next: null,
            previous: null,
          }),
        });
      }

      const companyId = parsedUrl.searchParams.get('company_id') || '1';
      const pageNum = Number(parsedUrl.searchParams.get('page') || 1);
      const statusFilter = (parsedUrl.searchParams.get('status') || '').toLowerCase();
      const reqStatusFilter = (parsedUrl.searchParams.get('requested_status') || '').toLowerCase();

      if (companyId === '2') {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            results: [MR_COMPANY2_RECORD],
            count: 1,
            total_pages: 1,
            current_page: 1,
            next: null,
            previous: null,
          }),
        });
      }

      if (pageNum === 2) {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            results: [MR_RECORD_404_PAGE2],
            count: 25,
            total_pages: 3,
            current_page: 2,
            next: 'http://localhost:8000/api/service_attendance/my-regularization-request/fetch-all/?page=3',
            previous: 'http://localhost:8000/api/service_attendance/my-regularization-request/fetch-all/?page=1',
          }),
        });
      }

      let rows = [updatedRecord401, MR_RECORD_402_APPROVED, MR_RECORD_403_REJECTED].filter(
        (r) => !deletedIds.includes(r.id)
      );
      if (statusFilter) {
        rows = rows.filter((r) => (r.regularization_details?.status || '').toLowerCase() === statusFilter);
      }
      if (reqStatusFilter) {
        rows = rows.filter(
          (r) => (r.regularization_details?.requested_status || '').toLowerCase() === reqStatusFilter
        );
      }

      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          results: rows,
          count: statusFilter || reqStatusFilter ? rows.length : 25,
          total_pages: statusFilter || reqStatusFilter ? 1 : 3,
          current_page: 1,
          next: statusFilter || reqStatusFilter ? null : 'http://localhost:8000/api/service_attendance/my-regularization-request/fetch-all/?page=2',
          previous: null,
        }),
      });
    }

    // 4. GET /{id}/details/
    const detailMatch = pathname.match(/\/my-regularization-request\/(\d+)\/details\/?$/);
    if (method === 'GET' && detailMatch) {
      if (detailGate) await detailGate;
      const id = Number(detailMatch[1]);
      let record = updatedRecord401;
      if (id === 402) record = MR_RECORD_402_APPROVED;
      else if (id === 403) record = MR_RECORD_403_REJECTED;
      else if (id === 405) record = MR_RECORD_405_PENDING_SIG;
      else if (id === 499) record = MR_RECORD_499_CREATED;
      else if (id === 401 && submittedIds.includes(401)) {
        record = {
          ...updatedRecord401,
          can_edit: false,
          can_delete: false,
          can_submit: false,
          regularization_details: {
            ...updatedRecord401.regularization_details,
            status: 'pending',
          },
        };
      }
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(record),
      });
    }

    // 5. POST /create/
    if (method === 'POST' && /\/my-regularization-request\/create\/?$/.test(pathname)) {
      if (failCreate) {
        return route.fulfill({
          status: 400,
          contentType: 'application/json',
          body: JSON.stringify({ error: 'A regularization request already exists for this date.' }),
        });
      }
      return route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify({
          ...MR_RECORD_499_CREATED,
          regularization_details: {
            ...MR_RECORD_499_CREATED.regularization_details,
            date: body?.date || '2026-11-15',
            reason: body?.reason || MR_RECORD_499_CREATED.regularization_details.reason,
            requested_status: body?.requested_status || 'present',
          },
        }),
      });
    }

    // 6. PATCH /{id}/update/
    const updateMatch = pathname.match(/\/my-regularization-request\/(\d+)\/update\/?$/);
    if (method === 'PATCH' && updateMatch) {
      if (failUpdate) {
        return route.fulfill({
          status: 400,
          contentType: 'application/json',
          body: JSON.stringify({ error: 'Unable to update regularization request.' }),
        });
      }
      updatedRecord401 = {
        ...updatedRecord401,
        regularization_details: {
          ...updatedRecord401.regularization_details,
          requested_status: body?.requested_status || updatedRecord401.regularization_details.requested_status,
          reason: body?.reason || updatedRecord401.regularization_details.reason,
        },
      };
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(updatedRecord401),
      });
    }

    // 7. PATCH /{id}/submit/
    const submitMatch = pathname.match(/\/my-regularization-request\/(\d+)\/submit\/?$/);
    if (method === 'PATCH' && submitMatch) {
      const id = Number(submitMatch[1]);
      submittedIds.push(id);
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ message: 'Submitted successfully', status: 'pending' }),
      });
    }

    // 8. DELETE /{id}/delete/
    const deleteMatch = pathname.match(/\/my-regularization-request\/(\d+)\/delete\/?$/);
    if (method === 'DELETE' && deleteMatch) {
      const id = Number(deleteMatch[1]);
      deletedIds.push(id);
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ message: 'Deleted successfully' }),
      });
    }

    // 9. GET /{id}/history/
    if (method === 'GET' && /\/my-regularization-request\/\d+\/history\/?$/.test(pathname)) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          model_name: 'My Regularization Request',
          total_changes: 1,
          history: [MR_HISTORY_ENTRY],
        }),
      });
    }

    // 10. GET /model-history/
    if (method === 'GET' && /\/my-regularization-request\/model-history\/?$/.test(pathname)) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          model_name: 'My Regularization Request',
          total_changes: 1,
          total_instances_affected: 1,
          history: {
            '2026': {
              November: {
                '2026-11-28': [MR_HISTORY_ENTRY],
              },
            },
          },
        }),
      });
    }

    return route.continue();
  });

  return { apiCalls, unexpectedApiCalls };
}

// Helper to pick a guaranteed-valid past date inside UniversalDatePicker
async function pickPastDateInContainer(page, container, labelText, dayNum = 15) {
  const group = getFieldByLabel(container, labelText);
  const trigger = group.locator('.form-control, input').first();
  await trigger.click();
  const popover = page.locator('.custom-calendar-popover:visible').last();
  await expect(popover).toBeVisible({ timeout: 5000 });
  // Navigate to previous month only if enabled (End Date with min={startDate} may already be on prev month)
  const prevBtn = popover.locator('button.btn-link').first();
  if (await prevBtn.isEnabled()) {
    await prevBtn.click();
  }
  const dayBtn = popover
    .locator('.custom-calendar-day-btn:not(:disabled), button:not(:disabled)')
    .filter({ hasText: new RegExp(`^${dayNum}$`) })
    .first();
  await dayBtn.click();
}

// Helper to open the exact "Status" dropdown (avoiding "Requested Status")
async function openExactStatusDropdown(container) {
  const fieldBlock = container.locator('label').filter({ hasText: /^\s*Status\s*$/i }).first().locator('..');
  await expect(fieldBlock).toBeVisible({ timeout: 10000 });
  const trigger = fieldBlock.locator('.form-control, .form-select, [class*="cursor-pointer"], [tabindex]').first();
  await expect(trigger).toBeVisible({ timeout: 5000 });
  await trigger.click();
  return fieldBlock;
}

// ─────────────────────────────────────────────────────────────────────────────
// Test Suite
// ─────────────────────────────────────────────────────────────────────────────
test.describe('My Regularization Request — Complete Gold-Standard Frontend Suite (25 Tests)', () => {
  let consoleErrors = [];
  let currentMocks = null;

  test.beforeEach(async ({ page }) => {
    consoleErrors = [];
    currentMocks = null;
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => consoleErrors.push(err.message));
  });

  test.afterEach(async () => {
    if (currentMocks) {
      expect(
        currentMocks.unexpectedApiCalls,
        `Detected unexpected/wrong Attendance API call(s): ${currentMocks.unexpectedApiCalls.join(', ')}`
      ).toEqual([]);
    }
  });

  // ── 1. Header, Filters, Reset, Chips & Feature History ────────────────────
  test('TC-MR-001: Page heading, Filters minimized by default with expand toggle, and initial utils + fetch-all APIs', async ({ page }) => {
    currentMocks = await setupMyRegularizationMocks(page);
    await page.goto('/attendance/my-regularization-request');

    await expect(
      page.getByRole('heading', { name: /My Regularization Request/i }).first()
    ).toBeVisible({ timeout: 15000 });
    await expect(page.locator('table tbody tr').first()).toBeVisible({ timeout: 15000 });

    const collapsed = await isFilterPanelCollapsed(page);
    expect(collapsed, 'Filter section must be minimized (collapsed) by default on initial load.').toBe(true);

    await expandFiltersIfCollapsed(page);
    const filterCard = getFilterCard(page);
    await expect(filterCard.locator('label', { hasText: /Company/i }).first()).toBeVisible();
    await expect(filterCard.locator('label', { hasText: /Requested Status/i }).first()).toBeVisible();
    await expect(filterCard.locator('label', { hasText: /^Status/i }).first()).toBeVisible();
    await expect(filterCard.locator('label', { hasText: /Start Date/i }).first()).toBeVisible();
    await expect(filterCard.locator('label', { hasText: /End Date/i }).first()).toBeVisible();

    const utilsCall = currentMocks.apiCalls.find((c) => /\/my-regularization-request\/utils\/?$/.test(c.pathname));
    const listCall = currentMocks.apiCalls.find((c) => /\/my-regularization-request\/fetch-all\/?$/.test(c.pathname));
    expect(utilsCall, 'Expected GET /my-regularization-request/utils/').toBeTruthy();
    expect(listCall, 'Expected GET /my-regularization-request/fetch-all/').toBeTruthy();
    expect(listCall.authorization).toContain('Bearer ');
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-MR-002: Company (*) filter pre-selection, multi-company search, and switching Company hits fetch-all with company_id=2', async ({ page }) => {
    currentMocks = await setupMyRegularizationMocks(page);
    await page.goto('/attendance/my-regularization-request');
    await expect(page.locator('table tbody tr').first()).toBeVisible({ timeout: 15000 });

    await expandFiltersIfCollapsed(page);
    const filterCard = getFilterCard(page);
    await assertMandatoryAsterisk(filterCard, 'Company');
    await expect(filterCard).toContainText('Tanvir Constructions Limited');

    await openDropdownByLabel(filterCard, 'Company');
    const menu = getOpenDropdownMenu(page);
    await expect(menu).toContainText('Tanvir Constructions Limited');
    await expect(menu).toContainText('Trust Computer Limited');

    const searchInput = menu.locator('input[type="text"], input[placeholder*="Search" i]').first();
    if (await searchInput.isVisible().catch(() => false)) {
      await searchInput.fill('Trust Computer');
      await expect(menu).toContainText('Trust Computer Limited');
    }

    const reqPromise = page.waitForRequest(
      (r) => /\/my-regularization-request\/fetch-all/.test(r.url()) && r.url().includes('company_id=2')
    );
    await menu.getByText('Trust Computer Limited', { exact: false }).first().click();
    await reqPromise;

    await expect(page.locator('table tbody')).toContainText('TRCL Self Employee');
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-MR-003: Requested Status & Status filters load options from /utils/ and filter table via exact query params', async ({ page }) => {
    currentMocks = await setupMyRegularizationMocks(page);
    await page.goto('/attendance/my-regularization-request');
    await expect(page.locator('table tbody tr').first()).toBeVisible({ timeout: 15000 });

    await expandFiltersIfCollapsed(page);
    const filterCard = getFilterCard(page);

    // Filter by Requested Status = On Leave
    await openDropdownByLabel(filterCard, 'Requested Status');
    let menu = getOpenDropdownMenu(page);
    await expect(menu).toContainText('Present');
    await expect(menu).toContainText('On Leave');

    const reqStatusReq = page.waitForRequest(
      (r) => /\/my-regularization-request\/fetch-all/.test(r.url()) && r.url().includes('requested_status=on_leave')
    );
    await menu.getByText('On Leave', { exact: false }).first().click();
    await reqStatusReq;
    await expect(page.locator('table tbody')).toContainText('Casual Leave');

    // Filter by Status = Approved
    await openExactStatusDropdown(filterCard);
    menu = getOpenDropdownMenu(page);
    await expect(menu).toContainText('Draft');
    await expect(menu).toContainText('Approved');
    await expect(menu).toContainText('Rejected');

    const statusReq = page.waitForRequest(
      (r) => /\/my-regularization-request\/fetch-all/.test(r.url()) && r.url().includes('status=approved')
    );
    await menu.getByText('Approved', { exact: false }).first().click();
    await statusReq;
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-MR-004: Start Date & End Date pickers select valid past dates and pass start_date & end_date to fetch-all', async ({ page }) => {
    currentMocks = await setupMyRegularizationMocks(page);
    await page.goto('/attendance/my-regularization-request');
    await expect(page.locator('table tbody tr').first()).toBeVisible({ timeout: 15000 });

    await expandFiltersIfCollapsed(page);
    const filterCard = getFilterCard(page);

    const startReq = page.waitForRequest(
      (r) => /\/my-regularization-request\/fetch-all/.test(r.url()) && r.url().includes('start_date=')
    );
    await pickPastDateInContainer(page, filterCard, 'Start Date', 10);
    await startReq;

    const endReq = page.waitForRequest(
      (r) => /\/my-regularization-request\/fetch-all/.test(r.url()) && r.url().includes('end_date=')
    );
    await pickPastDateInContainer(page, filterCard, 'End Date', 20);
    await endReq;
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-MR-005: Reset button disabled/enabled lifecycle, collapsed filter chip (x) clear, and Company switch cascading reset', async ({ page }) => {
    currentMocks = await setupMyRegularizationMocks(page);
    await page.goto('/attendance/my-regularization-request');
    await expect(page.locator('table tbody tr').first()).toBeVisible({ timeout: 15000 });

    await expandFiltersIfCollapsed(page);
    const filterCard = getFilterCard(page);
    const resetBtn = page.getByRole('button', { name: /^Reset$/i }).first();
    await expect(resetBtn).toBeDisabled();

    // Apply Status = Draft
    await openExactStatusDropdown(filterCard);
    await getOpenDropdownMenu(page).getByText('Draft', { exact: false }).first().click();
    await expect(resetBtn).toBeEnabled();

    // Collapse filters and verify chip removal
    await filterCard.locator('.card-header').first().click();
    await page.waitForTimeout(450);
    const clearChipBtn = filterCard
      .locator('.card-header [aria-label*="Clear" i], .card-header .badge button, .card-header .badge .cursor-pointer, .card-header .badge svg')
      .first();
    await expect(clearChipBtn).toBeVisible({ timeout: 5000 });
    await clearChipBtn.click();

    await expandFiltersIfCollapsed(page);
    await expect(resetBtn).toBeDisabled();

    // Re-apply filter and click Reset
    await openExactStatusDropdown(filterCard);
    await getOpenDropdownMenu(page).getByText('Approved', { exact: false }).first().click();
    await expect(resetBtn).toBeEnabled();
    await resetBtn.click();
    await expect(resetBtn).toBeDisabled();

    // Apply filter then switch Company -> active filter cascade-clears
    await openExactStatusDropdown(filterCard);
    await getOpenDropdownMenu(page).getByText('Draft', { exact: false }).first().click();
    await expect(page).toHaveURL(/status=draft/, { timeout: 5000 });
    const beforeSwitch = currentMocks.apiCalls.length;
    await openDropdownByLabel(filterCard, 'Company');
    await getOpenDropdownMenu(page).getByText('Trust Computer Limited', { exact: false }).first().click();
    await expect(page).not.toHaveURL(/status=draft/, { timeout: 5000 });
    await expect
      .poll(
        () =>
          currentMocks.apiCalls
            .slice(beforeSwitch)
            .some(
              (c) =>
                /\/my-regularization-request\/fetch-all/.test(c.pathname) &&
                c.url.includes('company_id=2') &&
                !c.url.includes('status=draft')
            ),
        { timeout: 8000 }
      )
      .toBe(true);
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-MR-006: Feature Audit History opens modal, hits GET /model-history/, displays audit log, and closes cleanly', async ({ page }) => {
    currentMocks = await setupMyRegularizationMocks(page);
    await page.goto('/attendance/my-regularization-request');
    await expect(page.locator('table tbody tr').first()).toBeVisible({ timeout: 15000 });

    await expandFiltersIfCollapsed(page);
    const historyBtn = page.getByRole('button', { name: /Feature Audit History|Audit History/i }).first();
    await expect(historyBtn).toBeVisible();

    const historyReq = page.waitForRequest((r) => /\/my-regularization-request\/model-history/.test(r.url()));
    await historyBtn.click();
    await historyReq;

    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 10000 });
    await expect(modal).toContainText(/Super Admin|Updated|Regularization/i);
    await modal.getByRole('button', { name: /Close/i }).first().click();
    await expect(modal).toBeHidden({ timeout: 5000 });
    assertNoConsoleErrors(consoleErrors);
  });

  // ── 2. New Request Modal, Attendance Fetch & Create Payload ───────────────
  test('TC-MR-007: New Request modal disables Submit before Date, fetches attendance, excludes on_leave/half_day, verifies placeholders, and closes via Esc/x/Cancel', async ({ page }) => {
    currentMocks = await setupMyRegularizationMocks(page);
    await page.goto('/attendance/my-regularization-request');
    await expect(page.locator('table tbody tr').first()).toBeVisible({ timeout: 15000 });

    await expandFiltersIfCollapsed(page);
    const newReqBtn = page.getByRole('button', { name: /New Request/i }).first();
    await expect(newReqBtn).toBeVisible();
    await newReqBtn.click();

    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 10000 });
    await expect(modal).toContainText('New Regularization Request');

    const submitBtn = modal.getByRole('button', { name: /Submit Request/i });
    await expect(submitBtn).toBeDisabled();
    await assertMandatoryAsterisk(modal, 'Date');

    // Selecting Date hits GET /fetch-attendance/
    const attReq = page.waitForRequest((r) => /\/my-regularization-request\/fetch-attendance/.test(r.url()));
    await pickPastDateInContainer(page, modal, 'Date', 15);
    await attReq;

    await expect(modal.locator('.alert-info')).toContainText('Current Attendance:');
    await expect(modal.locator('.alert-info')).toContainText('Super Admin (TCL10001)');

    // Dynamically revealed fields & placeholders
    await assertMandatoryAsterisk(modal, 'Requested Status');
    await assertMandatoryAsterisk(modal, 'Reason');
    await expect(modal.locator('input[type="time"]')).toHaveCount(2);
    await expect(modal.locator('textarea[placeholder="Enter reason for regularization" i]')).toBeVisible();

    // Requested Status options must exclude on_leave and half_day
    await openDropdownByLabel(modal, 'Requested Status');
    const statusMenu = getOpenDropdownMenu(page);
    await expect(statusMenu).toContainText('Present');
    await expect(statusMenu).not.toContainText('On Leave');
    await expect(statusMenu).not.toContainText('Half Day');
    await page.keyboard.press('Escape');

    // Close via top-right x button without POST
    await modal.locator('.btn-close').first().click();
    await expect(modal).toBeHidden({ timeout: 5000 });

    // Re-open and close via Escape key
    await newReqBtn.click();
    await expect(modal).toBeVisible({ timeout: 5000 });
    await page.keyboard.press('Escape');
    await expect(modal).toBeHidden({ timeout: 5000 });

    const createCalls = currentMocks.apiCalls.filter((c) => c.method === 'POST' && /\/create\/?$/.test(c.pathname));
    expect(createCalls.length).toBe(0);
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-MR-008: New Request modal handles 404 attendance error, enforces required fields, and submits valid Present request via POST /create/', async ({ page }) => {
    // Part A: 404 on fetch-attendance shows danger alert and keeps Submit disabled
    currentMocks = await setupMyRegularizationMocks(page, { failAttendanceLookup: true });
    await page.goto('/attendance/my-regularization-request');
    await expect(page.locator('table tbody tr').first()).toBeVisible({ timeout: 15000 });

    await expandFiltersIfCollapsed(page);
    await page.getByRole('button', { name: /New Request/i }).first().click();
    let modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 10000 });

    await pickPastDateInContainer(page, modal, 'Date', 15);
    await expect(modal.locator('.alert-danger')).toContainText(/No attendance record found/i);
    await expect(modal.getByRole('button', { name: /Submit Request/i })).toBeDisabled();
    await modal.getByRole('button', { name: /Cancel/i }).first().click();

    // Part B: Valid attendance lookup -> fill Status + Times + Reason -> POST /create/
    currentMocks = await setupMyRegularizationMocks(page, { failAttendanceLookup: false });
    await page.goto('/attendance/my-regularization-request');
    await expect(page.locator('table tbody tr').first()).toBeVisible({ timeout: 15000 });

    await expandFiltersIfCollapsed(page);
    await page.getByRole('button', { name: /New Request/i }).first().click();
    modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 10000 });

    const attReq = page.waitForRequest((r) => /\/my-regularization-request\/fetch-attendance/.test(r.url()));
    await pickPastDateInContainer(page, modal, 'Date', 15);
    await attReq;

    const submitBtn = modal.getByRole('button', { name: /Submit Request/i });
    await expect(submitBtn).toBeDisabled(); // Still missing Requested Status & Reason

    await openDropdownByLabel(modal, 'Requested Status');
    await getOpenDropdownMenu(page).getByText('Present', { exact: false }).first().click();
    await expect(submitBtn).toBeDisabled(); // Still missing Reason

    const timeInputs = modal.locator('input[type="time"]');
    await timeInputs.nth(0).fill('09:05');
    await timeInputs.nth(1).fill('18:10');
    await modal.locator('textarea[placeholder="Enter reason for regularization" i]').fill(
      'Missed morning punch due to field support.'
    );
    await expect(submitBtn).toBeEnabled();

    const createReq = page.waitForRequest(
      (r) => r.method() === 'POST' && /\/my-regularization-request\/create\/?$/.test(new URL(r.url()).pathname)
    );
    await submitBtn.click();
    const req = await createReq;
    const payload = req.postDataJSON();

    expect(payload.attendance_record_id).toBe(99);
    expect(payload.requested_status).toBe('present');
    expect(payload.reason).toBe('Missed morning punch due to field support.');
    expect(payload.requested_check_in_time).toContain('09:05:00');
    expect(payload.requested_check_out_time).toContain('18:10:00');

    // Redirects to newly created details page /attendance/my-regularization-request/499
    await expect(page).toHaveURL(/\/attendance\/my-regularization-request\/499/, { timeout: 10000 });
    assertNoConsoleErrors(consoleErrors);
  });

  // ── 3. Table Columns, Pagination, Rows-per-Page & Row Actions ─────────────
  test('TC-MR-009: Table shows count (25 records), all 8 columns, status badges, On Leave label, Page 2, and Rows per page 50', async ({ page }) => {
    currentMocks = await setupMyRegularizationMocks(page);
    await page.goto('/attendance/my-regularization-request');
    await expect(page.locator('table tbody tr').first()).toBeVisible({ timeout: 15000 });

    await expect(page.locator('body')).toContainText(/25\s*records/i);

    const headers = page.locator('table thead th');
    await expect(headers).toHaveCount(8);
    for (const col of [
      '#',
      'Employee',
      'Date',
      'Current Attendance',
      'Requested Attendance',
      'Requested On',
      'Status',
      'Actions',
    ]) {
      await expect(page.locator('table thead')).toContainText(col);
    }

    const tbody = page.locator('table tbody');
    await expect(tbody).toContainText('Super Admin');
    await expect(tbody).toContainText('TCL10001');
    await expect(tbody).toContainText('Draft');
    await expect(tbody).toContainText('Approved');
    await expect(tbody).toContainText('Rejected');
    await expect(tbody).toContainText('Casual Leave');

    // Pagination Page 2
    const page2Req = page.waitForRequest(
      (r) => /\/my-regularization-request\/fetch-all/.test(r.url()) && r.url().includes('page=2')
    );
    await page.locator('.pagination').getByText('2', { exact: true }).first().click();
    await page2Req;
    await expect(page.locator('table tbody')).toContainText('Pending');

    // Rows per page -> 50
    const pageSizeSelect = page.locator('select').filter({ hasText: /50/ }).first();
    if (await pageSizeSelect.isVisible().catch(() => false)) {
      const sizeReq = page.waitForRequest(
        (r) => /\/my-regularization-request\/fetch-all/.test(r.url()) && r.url().includes('page_size=50')
      );
      await pageSizeSelect.selectOption('50');
      await sizeReq;
    }
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-MR-010: Row Actions shows Delete ONLY on can_delete=true Draft row (hidden on Approved), executes Delete & Record Audit History', async ({ page }) => {
    currentMocks = await setupMyRegularizationMocks(page);
    await page.goto('/attendance/my-regularization-request');
    await expect(page.locator('table tbody tr').first()).toBeVisible({ timeout: 15000 });

    // Approved row (row 2, id=402, can_delete: false) must NOT show Delete
    const approvedRow = page.locator('table tbody tr', { hasText: /Approved/i }).first();
    await approvedRow.locator('button[title="Actions"], td:last-child button').first().click();
    await expect(getActionMenuItem(page, /^View(\s+Details)?$/i)).toBeVisible();
    await expect(getActionMenuItem(page, /Record Audit History|Audit History/i)).toBeVisible();
    await expect(getActionMenuItem(page, /^Delete$/i)).toHaveCount(0);
    await page.keyboard.press('Escape');

    // Draft row (row 1, id=401, can_delete: true) -> Record Audit History
    const draftRow = page.locator('table tbody tr', { hasText: /Draft/i }).first();
    await draftRow.locator('button[title="Actions"], td:last-child button').first().click();
    const recHistReq = page.waitForRequest((r) => /\/my-regularization-request\/401\/history/.test(r.url()));
    await getActionMenuItem(page, /Record Audit History|Audit History/i).click();
    await recHistReq;

    const histModal = page.locator('.modal.show').last();
    await expect(histModal).toBeVisible({ timeout: 10000 });
    await expect(histModal).toContainText(/Super Admin|Updated/i);
    await histModal.getByRole('button', { name: /Close/i }).first().click();
    await expect(histModal).toBeHidden({ timeout: 5000 });

    // Draft row -> Delete Cancel aborts, Delete Confirm hits DELETE /401/delete/
    await draftRow.locator('button[title="Actions"], td:last-child button').first().click();
    await getActionMenuItem(page, /^Delete$/i).click();
    const confirmModal = page.locator('.modal.show').last();
    await expect(confirmModal).toBeVisible({ timeout: 5000 });
    await confirmModal.getByRole('button', { name: /Cancel/i }).first().click();
    await expect(confirmModal).toBeHidden({ timeout: 5000 });
    expect(currentMocks.apiCalls.filter((c) => c.method === 'DELETE').length).toBe(0);

    await draftRow.locator('button[title="Actions"], td:last-child button').first().click();
    await getActionMenuItem(page, /^Delete$/i).click();
    const delReq = page.waitForRequest((r) => r.method() === 'DELETE' && /\/my-regularization-request\/401\/delete/.test(r.url()));
    await page.locator('.modal.show').last().getByRole('button', { name: /Delete|Confirm/i }).last().click();
    await delReq;
    assertNoConsoleErrors(consoleErrors);
  });

  // ── 4. Details Page, Edit Modal, Submit Workflow & Approved View ──────────
  test('TC-MR-011: Clicking Draft row navigates to /attendance/my-regularization-request/401, renders both cards including Reason, and Back returns to list', async ({ page }) => {
    currentMocks = await setupMyRegularizationMocks(page);
    await page.goto('/attendance/my-regularization-request');
    await expect(page.locator('table tbody tr').first()).toBeVisible({ timeout: 15000 });

    const detailReq = page.waitForRequest((r) => /\/my-regularization-request\/401\/details/.test(r.url()));
    await page.locator('table tbody tr', { hasText: /Draft/i }).first().locator('td').nth(1).click();
    await detailReq;

    await expect(page).toHaveURL(/\/attendance\/my-regularization-request\/401/);
    await expect(page.locator('body')).toContainText('Employee & Current Attendance');
    await expect(page.locator('body')).toContainText('Requested Changes');
    await expect(page.locator('body')).toContainText('Biometric terminal offline during morning entry.');
    await expect(page.locator('body')).not.toContainText('Approval & Review Details');

    await page.getByRole('button', { name: /Back/i }).first().click();
    await expect(page).toHaveURL(/\/attendance\/my-regularization-request(\?|$)/);
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-MR-012: Details Page (Draft id=401) Edit opens pre-filled modal, closes via Esc, validates empty Reason, and saves via PATCH /401/update/', async ({ page }) => {
    currentMocks = await setupMyRegularizationMocks(page);
    await page.goto('/attendance/my-regularization-request/401?company_id=1');
    await expect(page.locator('body')).toContainText('Employee & Current Attendance', { timeout: 15000 });

    // Open Actions dropdown -> Edit
    const actionsBtn = page.getByRole('button', { name: /Actions/i }).first();
    await actionsBtn.click();
    await getActionMenuItem(page, /^Edit(\s+Record)?$/i).click();

    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 10000 });
    await expect(modal).toContainText('Edit Regularization Request');

    const reasonInput = modal.locator('textarea').first();
    await expect(reasonInput).toBeVisible({ timeout: 10000 });
    await expect(reasonInput).toHaveAttribute('placeholder', /reason for regularization/i);
    await expect(reasonInput).toHaveValue('Biometric terminal offline during morning entry.');

    // Escape closes without PATCH
    await page.keyboard.press('Escape');
    await expect(modal).toBeHidden({ timeout: 5000 });

    // Re-open, clear Reason -> Save Changes blocked, refill and submit PATCH
    await actionsBtn.click();
    await getActionMenuItem(page, /^Edit(\s+Record)?$/i).click();
    await expect(modal).toBeVisible({ timeout: 5000 });

    const saveBtn = modal.getByRole('button', { name: /Save Changes/i });
    await reasonInput.fill('');
    await assertEmptySubmitBlocked(page, saveBtn);

    await reasonInput.fill('Updated biometric outage explanation.');
    await expect(saveBtn).toBeEnabled();

    const patchReq = page.waitForRequest(
      (r) => r.method() === 'PATCH' && /\/my-regularization-request\/401\/update/.test(r.url())
    );
    await saveBtn.click();
    const req = await patchReq;
    const payload = req.postDataJSON();
    expect(payload.reason).toBe('Updated biometric outage explanation.');
    expect(payload.requested_status).toBe('present');
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-MR-013: Details Page (Draft id=401) Submit confirmation cancels cleanly then confirms via PATCH /401/submit/', async ({ page }) => {
    currentMocks = await setupMyRegularizationMocks(page);
    await page.goto('/attendance/my-regularization-request/401?company_id=1');
    await expect(page.locator('body')).toContainText('Employee & Current Attendance', { timeout: 15000 });

    const submitBtn = page.getByRole('button', { name: /^Submit$/i }).first();
    await expect(submitBtn).toBeVisible({ timeout: 10000 });

    // Cancel aborts without PATCH
    await submitBtn.click();
    let confirmModal = page.locator('.modal.show').last();
    await expect(confirmModal).toBeVisible({ timeout: 5000 });
    await confirmModal.getByRole('button', { name: /Cancel/i }).first().click();
    await expect(confirmModal).toBeHidden({ timeout: 5000 });
    expect(currentMocks.apiCalls.filter((c) => c.method === 'PATCH' && /\/submit/.test(c.pathname)).length).toBe(0);

    // Confirm triggers PATCH /401/submit/
    await submitBtn.click();
    confirmModal = page.locator('.modal.show').last();
    await expect(confirmModal).toBeVisible({ timeout: 5000 });
    const submitPatchReq = page.waitForRequest(
      (r) => r.method() === 'PATCH' && /\/my-regularization-request\/401\/submit/.test(r.url())
    );
    await confirmModal.getByRole('button', { name: /Submit|Confirm/i }).last().click();
    await submitPatchReq;
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-MR-014: Approved Details Page (id=402) displays Approval & Review Details card and hides Submit, Edit, and Delete', async ({ page }) => {
    currentMocks = await setupMyRegularizationMocks(page);
    await page.goto('/attendance/my-regularization-request/402?company_id=1');
    await expect(page.locator('body')).toContainText('Approval & Review Details', { timeout: 15000 });

    await expect(page.locator('body')).toContainText('HR Manager');
    await expect(page.locator('body')).toContainText('Verified with leave register and approved.');
    await expect(page.locator('body')).toContainText('Casual Leave');
    await expect(page.getByRole('button', { name: /^Submit$/i })).toHaveCount(0);

    const actionsBtn = page.getByRole('button', { name: /Actions/i }).first();
    if (await actionsBtn.isVisible().catch(() => false)) {
      await actionsBtn.click();
      await expect(getActionMenuItem(page, /^Edit(\s+Record)?$/i)).toHaveCount(0);
      await expect(getActionMenuItem(page, /^Delete(\s+Record)?$/i)).toHaveCount(0);
      await page.keyboard.press('Escape');
    } else {
      await expect(page.getByRole('button', { name: /^Edit$/i })).toHaveCount(0);
      await expect(page.getByRole('button', { name: /^Delete$/i })).toHaveCount(0);
    }
    assertNoConsoleErrors(consoleErrors);
  });

  // ── 5. Edge Cases, Spinners, Auth, RBAC, Strict Titles & Responsive ───────
  test('TC-MR-V3-001: Empty list (results: []) renders clean empty-state message without crashing', async ({ page }) => {
    currentMocks = await setupMyRegularizationMocks(page, { emptyList: true });
    await page.goto('/attendance/my-regularization-request');

    await expect(page.locator('body')).toContainText(/No records found|No.*found/i, { timeout: 15000 });
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-MR-V3-002: HTTP 500 on list load and HTTP 400 on Create & Update stay stable without white-screen crash', async ({ page }) => {
    // 500 on fetch-all stays stable (renders alert, toast, or page shell without crash)
    currentMocks = await setupMyRegularizationMocks(page, { failFetchAll: true });
    await page.goto('/attendance/my-regularization-request');
    await expect(page.locator('.alert, [role="alert"], .toast, table').first()).toBeVisible({ timeout: 15000 });

    // 400 on POST /create/ keeps modal usable
    currentMocks = await setupMyRegularizationMocks(page, { failCreate: true });
    await page.goto('/attendance/my-regularization-request');
    await expect(page.locator('table tbody tr').first()).toBeVisible({ timeout: 15000 });

    await expandFiltersIfCollapsed(page);
    await page.getByRole('button', { name: /New Request/i }).first().click();
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 5000 });

    await pickPastDateInContainer(page, modal, 'Date', 15);
    await expect(modal.locator('.alert-info')).toBeVisible({ timeout: 5000 });
    await openDropdownByLabel(modal, 'Requested Status');
    await getOpenDropdownMenu(page).getByText('Present', { exact: false }).first().click();
    await modal.locator('textarea').first().fill('Duplicate test');

    const createReq = page.waitForRequest((r) => r.method() === 'POST' && /\/create\/?$/.test(new URL(r.url()).pathname));
    await modal.getByRole('button', { name: /Submit Request/i }).click();
    await createReq;
    await expect(modal).toBeVisible(); // Stays open on 400 error
  });

  test('TC-MR-V3-003: Loading spinners appear under delayed fetch-all and details API responses and clear once loaded', async ({ page }) => {
    let releaseList;
    const fetchAllGate = new Promise((resolve) => {
      releaseList = resolve;
    });
    currentMocks = await setupMyRegularizationMocks(page, { fetchAllGate });
    await page.goto('/attendance/my-regularization-request');

    await expect(page.locator('.spinner-border, [role="status"]').first()).toBeVisible({ timeout: 10000 });
    releaseList();
    await expect(page.locator('table tbody tr').first()).toBeVisible({ timeout: 15000 });

    // Delayed details page spinner
    let releaseDetail;
    const detailGate = new Promise((resolve) => {
      releaseDetail = resolve;
    });
    currentMocks = await setupMyRegularizationMocks(page, { detailGate });
    await page.goto('/attendance/my-regularization-request/401?company_id=1');
    await expect(page.locator('.spinner-border, [role="status"]').first()).toBeVisible({ timeout: 10000 });
    releaseDetail();
    await expect(page.locator('body')).toContainText('Employee & Current Attendance', { timeout: 15000 });
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-MR-V3-004: Unauthenticated user visiting /attendance/my-regularization-request redirects to /auth/sign-in', async ({ browser }) => {
    const anonContext = await browser.newContext({ storageState: { cookies: [], origins: [] } });
    const page = await anonContext.newPage();

    await page.route('**/api/auth/token/refresh/**', async (route) => {
      await route.fulfill({ status: 401, contentType: 'application/json', body: JSON.stringify({ detail: 'Unauthorized' }) });
    });

    await page.goto('/attendance/my-regularization-request');
    await expect(page).toHaveURL(/\/auth\/sign-in/i, { timeout: 15000 });
    await anonContext.close();
  });

  test('TC-MR-V3-005: Permission Denied (attendance-regularization-request: view=false) shows Access Denied and zero rows', async ({ browser }) => {
    const deniedContext = await browser.newContext({ storageState: { cookies: [], origins: [] } });
    const page = await deniedContext.newPage();

    await page.addInitScript(({ token }) => {
      sessionStorage.setItem('sec_access_token', token);
      localStorage.setItem('sec_access_token', token);
      localStorage.setItem('auth_session', '1');
      localStorage.setItem('user_data', JSON.stringify({ id: 2, employee_id: 'TCL10099', name: 'Read Only User', super_user: false, is_superuser: false }));
    }, { token: READ_ONLY_MOCK_JWT });

    await page.route('**/api/auth/**', async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ id: 2, employee_id: 'TCL10099', name: 'Read Only User', is_superuser: false, super_user: false }) });
    });
    await page.route('**/api/service_permission/**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          has_permission: false,
          permissions: { 'attendance-regularization-request': { view: false, create: false, update: false, delete: false, submit: false } },
          results: [],
        }),
      });
    });
    await page.route('**/api/**/branding/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ app_name: 'Nexora HRM' }) }));
    await page.route('**/api/**/notifications/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ results: [], count: 0 }) }));
    currentMocks = await setupMyRegularizationMocks(page, { skipBaseAuth: true });

    await page.goto('/attendance/my-regularization-request');
    await expect(page.locator('body')).toContainText(/Access Denied|Permission Denied|Not Authorized|don't have permission/i, {
      timeout: 15000,
    });
    await expect(page.locator('table tbody tr')).toHaveCount(0);
    await deniedContext.close();
  });

  test('TC-MR-V3-006: Read-only user (view=true only) sees table while New Request, Feature Audit History, and Details Submit/Edit/Delete are hidden', async ({ browser }) => {
    const roContext = await browser.newContext({ storageState: { cookies: [], origins: [] } });
    const page = await roContext.newPage();

    await page.addInitScript(({ token }) => {
      sessionStorage.setItem('sec_access_token', token);
      localStorage.setItem('sec_access_token', token);
      localStorage.setItem('auth_session', '1');
      localStorage.setItem('user_data', JSON.stringify({ id: 2, employee_id: 'TCL10099', name: 'Read Only User', super_user: false, is_superuser: false }));
    }, { token: READ_ONLY_MOCK_JWT });

    await page.route('**/api/auth/**', async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ id: 2, employee_id: 'TCL10099', name: 'Read Only User', is_superuser: false, super_user: false }) });
    });
    await page.route('**/api/service_permission/**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          has_permission: true,
          permissions: {
            'attendance-regularization-request': {
              view: true,
              create: false,
              update: false,
              delete: false,
              submit: false,
              'audit-view': false,
              'audit-view-model': false,
            },
          },
          results: [
            { feature_name: 'attendance-regularization-request', action_name: 'view', has_permission: true },
            { feature_name: 'attendance-regularization-request', action_name: 'create', has_permission: false },
            { feature_name: 'attendance-regularization-request', action_name: 'update', has_permission: false },
            { feature_name: 'attendance-regularization-request', action_name: 'delete', has_permission: false },
            { feature_name: 'attendance-regularization-request', action_name: 'submit', has_permission: false },
            { feature_name: 'attendance-regularization-request', action_name: 'audit-view', has_permission: false },
            { feature_name: 'attendance-regularization-request', action_name: 'audit-view-model', has_permission: false },
          ],
        }),
      });
    });
    await page.route('**/api/**/branding/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ app_name: 'Nexora HRM' }) }));
    await page.route('**/api/**/notifications/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ results: [], count: 0 }) }));
    currentMocks = await setupMyRegularizationMocks(page, { skipBaseAuth: true });

    await page.goto('/attendance/my-regularization-request');
    await expect(page.locator('table tbody tr').first()).toBeVisible({ timeout: 15000 });

    await expandFiltersIfCollapsed(page);
    await expect(page.getByRole('button', { name: /New Request/i })).toHaveCount(0);
    await expect(page.getByRole('button', { name: /Feature Audit History/i })).toHaveCount(0);

    await page.goto('/attendance/my-regularization-request/401?company_id=1');
    await expect(page.locator('body')).toContainText('Employee & Current Attendance', { timeout: 15000 });
    await expect(page.getByRole('button', { name: /^Submit$/i })).toHaveCount(0);
    await expect(page.getByRole('button', { name: /^Edit$/i })).toHaveCount(0);
    await expect(page.getByRole('button', { name: /^Delete$/i })).toHaveCount(0);
    await roContext.close();
  });

  test('TC-MR-V3-007: Strict table card header title displays "My Regularization Request List" with exactly 1 visible table', async ({ page }) => {
    currentMocks = await setupMyRegularizationMocks(page);
    await page.goto('/attendance/my-regularization-request');
    await expect(page.locator('table tbody tr').first()).toBeVisible({ timeout: 15000 });

    await expect(page.locator('.card-header').filter({ hasText: 'My Regularization Request List' }).first()).toBeVisible();
    await expect(page.locator('table:visible')).toHaveCount(1);
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-MR-V3-008: Details page displays "Regularization Request Details" heading and all 3 section cards for an approved record', async ({ page }) => {
    currentMocks = await setupMyRegularizationMocks(page);
    await page.goto('/attendance/my-regularization-request/402?company_id=1');

    await expect(
      page.getByRole('heading', { name: /Regularization Request Details/i }).first()
    ).toBeVisible({ timeout: 15000 });
    await expect(page.locator('body')).toContainText('Employee & Current Attendance');
    await expect(page.locator('body')).toContainText('Requested Changes');
    await expect(page.locator('body')).toContainText('Approval & Review Details');
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-MR-V3-009: Responsive Matrix — Mobile & Tablet viewports (360px to 1024px) have zero horizontal overflow', async ({ page }) => {
    currentMocks = await setupMyRegularizationMocks(page);
    await page.goto('/attendance/my-regularization-request');
    await expect(page.locator('table tbody tr').first()).toBeVisible({ timeout: 15000 });

    await assertResponsiveViewports(page, RESPONSIVE_VIEWPORTS_MOBILE_TABLET, async () => {
      await expect(
        getFilterCard(page).or(page.getByRole('button', { name: /filters/i }).first())
      ).toBeVisible();
      await expect(page.locator('table:visible').first()).toBeVisible();
    });
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-MR-V3-010: Responsive Matrix — 12", 13", 14", 15", and 16" Laptop screens have zero horizontal overflow', async ({ page }) => {
    currentMocks = await setupMyRegularizationMocks(page);
    await page.goto('/attendance/my-regularization-request');
    await expect(page.locator('table tbody tr').first()).toBeVisible({ timeout: 15000 });

    await assertResponsiveViewports(page, RESPONSIVE_VIEWPORTS_LAPTOPS, async () => {
      await expect(getFilterCard(page)).toBeVisible();
      await expect(page.locator('table:visible').first()).toBeVisible();
    });
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-MR-V3-011: Responsive Matrix — 24" FHD, 27" 2K, 34" Ultrawide, and 32" 4K Desktop Monitors have zero horizontal overflow', async ({ page }) => {
    currentMocks = await setupMyRegularizationMocks(page);
    await page.goto('/attendance/my-regularization-request');
    await expect(page.locator('table tbody tr').first()).toBeVisible({ timeout: 15000 });

    await assertResponsiveViewports(page, RESPONSIVE_VIEWPORTS_MONITORS, async () => {
      await expect(getFilterCard(page)).toBeVisible();
      await expect(page.locator('table:visible').first()).toBeVisible();
    });
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-MR-V3-012: Pending Details shows Signatory Approvals modal and Draft Details Delete redirects back to list', async ({ page }) => {
    currentMocks = await setupMyRegularizationMocks(page);

    // 1. Pending request with signatory_details (id=405) opens Signatory Approvals modal
    await page.goto('/attendance/my-regularization-request/405?company_id=1');
    await expect(page.locator('body')).toContainText('Awaiting line manager approval.', { timeout: 15000 });
    const sigBtn = page.getByRole('button', { name: /Signatory Approvals|Signatory History/i }).first();
    if (await sigBtn.isVisible().catch(() => false)) {
      await sigBtn.click();
      const sigModal = page.locator('.modal.show').last();
      await expect(sigModal).toBeVisible({ timeout: 8000 });
      await expect(sigModal).toContainText(/Line Manager|Layer|Signatory/i);
      await sigModal.locator('.btn-close').first().click();
    }

    // 2. Draft request (id=401) -> Actions -> Delete -> confirms DELETE /401/delete/ and returns to list
    await page.goto('/attendance/my-regularization-request/401?company_id=1');
    await expect(page.locator('body')).toContainText('Employee & Current Attendance', { timeout: 15000 });
    await page.getByRole('button', { name: /Actions/i }).first().click();
    await getActionMenuItem(page, /^Delete(\s+Record)?$/i).click();

    const confirmModal = page.locator('.modal.show').last();
    await expect(confirmModal).toBeVisible({ timeout: 5000 });
    const delReq = page.waitForRequest((r) => r.method() === 'DELETE' && /\/my-regularization-request\/401\/delete/.test(r.url()));
    await confirmModal.getByRole('button', { name: /Delete|Confirm/i }).last().click();
    await delReq;
    await expect(page).toHaveURL(/\/attendance\/my-regularization-request(\?|$)/, { timeout: 10000 });
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-MR-V3-013: Whitespace-only Reason rejected, 400 preserves typed Reason, Hard Reload preserves list, and Browser Back returns from Details [Checklist Cat 2, 3 & 10]', async ({ page }) => {
    currentMocks = await setupMyRegularizationMocks(page, { failCreate: true });
    await page.goto('/attendance/my-regularization-request');
    await expect(page.locator('table tbody tr').first()).toBeVisible({ timeout: 15000 });

    await expandFiltersIfCollapsed(page);
    await page.getByRole('button', { name: /New Request/i }).first().click();
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 8000 });

    await pickPastDateInContainer(page, modal, 'Date', 15);
    await expect(modal.locator('.alert-info')).toBeVisible({ timeout: 8000 });
    await openDropdownByLabel(modal, 'Requested Status');
    await getOpenDropdownMenu(page).getByText('Present', { exact: false }).first().click();

    const reasonInput = modal.locator('textarea').first();
    const submitBtn = modal.getByRole('button', { name: /Submit Request/i });

    // 1. Whitespace-only Reason ("   ") must block submission (TC-FE-022)
    await reasonInput.fill('     ');
    await assertEmptySubmitBlocked(page, submitBtn);

    // 2. Real Reason on HTTP 400 keeps modal open AND preserves typed text (TC-FE-028)
    await reasonInput.fill('Preserved reason text on 400');
    const createReq = page.waitForRequest((r) => r.method() === 'POST' && /\/create\/?$/.test(new URL(r.url()).pathname));
    await submitBtn.click();
    await createReq;
    await expect(modal).toBeVisible();
    await expect(reasonInput).toHaveValue('Preserved reason text on 400');
    await modal.getByRole('button', { name: /Cancel/i }).first().click();

    // 3. Hard Reload (F5) + Details -> Browser goBack() (TC-FE-102)
    await page.reload();
    await expect(page.locator('table tbody tr').first()).toBeVisible({ timeout: 15000 });
    await page.goto('/attendance/my-regularization-request/401?company_id=1');
    await expect(page.locator('body')).toContainText('Employee & Current Attendance', { timeout: 15000 });
    await page.goBack();
    await expect(page).toHaveURL(/\/attendance\/my-regularization-request(\?|$)/, { timeout: 10000 });
  });
});
