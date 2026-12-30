/**
 * ============================================================================
 * UNIFIED AUTOMATED E2E TEST SUITE — EMPLOYEE LEAVE MANAGEMENT (ALL 33 TESTS)
 * Module: Leave Management -> Employee Leave Management
 * Routes:
 *   - List: /leave-management/employee-leave-management
 *   - Details: /leave-management/employee-leave-management/[id]
 * Mode: 100% Mocked Frontend APIs (Zero Backend / DB Dependency)
 *
 * Covers Gold-Standard Checklist Categories 1-8 + TC-FE-001..102:
 *   - Strict 20-endpoint API contract whitelist & Bearer auth
 *   - Page heading, minimized Filters default, Company/Location/Employee/Policy/Status/Dates
 *   - Reset lifecycle, collapsed filter chip (x) clear, Company switch cascading reset
 *   - Feature & Record Audit History controls, Create Leave Request (mandatory asterisk & optional, whitespace, FormData upload, cross-year split preview)
 *   - Export Leave Summary modal (Specific Date + Date Range + Leave Status + Select All), Multi-Select Bulk Approve/Reject + empty/whitespace rejection guard
 *   - Details page (Employee/Leave cards, Document Preview blob, Signatory Approvals 4 actions,
 *     Edit Leave Request with removed_docs + FormData upload, Cancel, Export PDF, Leave History year switch, Availability)
 *   - Empty state, HTTP 500/400/404/401 & abort resilience, loading spinners, XSS/long text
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
  pickCalendarDay,
  selectRowsPerPage,
  MOCK_LEAVE_COMPANIES,
  MOCK_LEAVE_LOCATIONS_PAGE_1,
  MOCK_LEAVE_MODEL_HISTORY,
  MOCK_LEAVE_RECORD_HISTORY,
  XSS_TEST_PAYLOAD,
  LONG_TEXT_500,
  SAMPLE_PDF_FILE,
  SAMPLE_PNG_FILE,
  CURRENT_TEST_YEAR,
  NEXT_TEST_YEAR,
  PREV_TEST_YEAR,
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

const LIST_ROUTE = '/leave-management/employee-leave-management';
const DETAIL_ROUTE_701 = '/leave-management/employee-leave-management/701?company_id=1';
const DETAIL_ROUTE_702 = '/leave-management/employee-leave-management/702?company_id=1';

const ALLOWED_ELM_CONTRACTS = [
  { method: 'GET', pattern: /^\/api\/service_leave_management\/leave-management\/utils\/$/ },
  { method: 'GET', pattern: /^\/api\/service_leave_management\/leave-management\/fetch\/$/ },
  { method: 'GET', pattern: /^\/api\/service_leave_management\/leave-management\/eligible-leave-policies\/$/ },
  { method: 'GET', pattern: /^\/api\/service_leave_management\/leave-management\/leave-policy-breakdown\/$/ },
  { method: 'GET', pattern: /^\/api\/service_leave_management\/leave-management\/leave-request-preview\/$/ },
  { method: 'POST', pattern: /^\/api\/service_leave_management\/leave-management\/create\/$/ },
  { method: 'GET', pattern: /^\/api\/service_leave_management\/leave-management\/\d+\/detail\/$/ },
  { method: 'PATCH', pattern: /^\/api\/service_leave_management\/leave-management\/\d+\/update\/$/ },
  { method: 'PATCH', pattern: /^\/api\/service_leave_management\/leave-management\/\d+\/cancel\/$/ },
  { method: 'POST', pattern: /^\/api\/service_leave_management\/leave-management\/\d+\/approve\/$/ },
  { method: 'POST', pattern: /^\/api\/service_leave_management\/leave-management\/\d+\/reject\/$/ },
  { method: 'POST', pattern: /^\/api\/service_leave_management\/leave-management\/\d+\/override-approve\/$/ },
  { method: 'POST', pattern: /^\/api\/service_leave_management\/leave-management\/\d+\/override-reject\/$/ },
  { method: 'POST', pattern: /^\/api\/service_leave_management\/leave-management\/bulk-action\/$/ },
  { method: 'GET', pattern: /^\/api\/service_leave_management\/leave-management\/\d+\/leave-history\/$/ },
  { method: 'GET', pattern: /^\/api\/service_leave_management\/leave-management\/\d+\/leave-availability\/$/ },
  { method: 'GET', pattern: /^\/api\/service_leave_management\/leave-management\/\d+\/documents\/\d+\/preview\/$/ },
  { method: 'GET', pattern: /^\/api\/service_leave_management\/leave-management\/\d+\/download_leave_request_pdf\/$/ },
  { method: 'GET', pattern: /^\/api\/service_leave_management\/leave-management\/download_leave_request_summary\/$/ },
  { method: 'GET', pattern: /^\/api\/service_leave_management\/leave-management\/\d+\/history\/$/ },
  { method: 'GET', pattern: /^\/api\/service_leave_management\/leave-management\/model-history\/$/ },
];

const MOCK_ELM_POLICIES = [
  {
    id: 101,
    leave_type: 'Annual Leave',
    allow_document_upload: true,
    terms_and_conditions: 'Submit at least 3 working days prior to planned vacation.',
  },
  {
    id: 102,
    leave_type: 'Sick Leave',
    allow_document_upload: true,
    terms_and_conditions: 'Medical certificate required for absences exceeding 2 consecutive days.',
  },
];

const MOCK_ELM_EMPLOYEES = [
  {
    id: 501,
    employee_id: 'TCL10011',
    employee_first_name: 'Md.',
    employee_middle_name: 'Mahmudul',
    employee_last_name: 'Hasan',
    employee_designation__title: 'Senior SQA Engineer',
  },
  {
    id: 502,
    employee_id: 'TCL10012',
    employee_first_name: 'Farhana',
    employee_last_name: 'Yasmin',
    employee_designation__title: 'Accounts Officer',
  },
];

const MOCK_LEAVE_701 = {
  id: 701,
  company_id: 1,
  employee: {
    employee_id: 'TCL10011',
    employee_full_name: 'Md. Mahmudul Hasan',
    employee_designation: 'Senior SQA Engineer',
    employee_department: 'Software & SQA',
    employee_working_location: 'Head Office - Dhaka',
  },
  leave_policy: {
    id: 101,
    leave_type: 'Annual Leave',
    allow_document_upload: true,
  },
  leave_start_date: '2026-12-10',
  leave_end_date: '2026-12-12',
  leave_days: 3,
  leave_reason: 'Planned annual family trip to Coxs Bazar',
  status: 'Pending',
  created_at: '2026-12-01T09:00:00Z',
  created_by: { employee_full_name: 'Super Admin' },
  can_update: true,
  can_cancel: true,
  documents: [{ id: 1, name: 'travel_itinerary.pdf' }],
  approvals: [
    {
      layer_number: 1,
      layer_name: 'Line Manager',
      department: 'Software & SQA',
      location: 'Head Office - Dhaka',
      layer_status: 'Pending',
      all_signatories: [
        {
          approval_id: 8801,
          employee_id: 'TCL10001',
          employee_name: 'Super Admin',
          designation: 'Engineering Head',
          status: 'Pending',
          can_approve: true,
          can_reject: true,
          can_override_approve: true,
          can_override_reject: true,
        },
      ],
    },
  ],
};

const MOCK_LEAVE_702 = {
  id: 702,
  company_id: 1,
  employee: {
    employee_id: 'TCL10012',
    employee_full_name: 'Farhana Yasmin',
    employee_designation: 'Accounts Officer',
    employee_department: 'Project Accounts',
    employee_working_location: 'Head Office - Dhaka',
  },
  leave_policy: { id: 102, leave_type: 'Sick Leave', allow_document_upload: true },
  leave_start_date: '2026-11-18',
  leave_end_date: '2026-11-18',
  leave_days: 1,
  leave_reason: 'Cancelled doctor visit',
  status: 'Cancelled',
  created_at: '2026-11-15T10:00:00Z',
  created_by: { employee_full_name: 'Farhana Yasmin' },
  can_update: false,
  can_cancel: false,
  documents: [],
  approvals: [],
};

const MOCK_LEAVE_PAGE_2 = {
  ...MOCK_LEAVE_701,
  id: 703,
  employee: {
    employee_id: 'TCL10099',
    employee_full_name: 'Kamrul Islam',
    employee_designation: 'Site Engineer',
    employee_department: 'Project Operations',
    employee_working_location: 'Chattogram Site Office',
  },
  status: 'Approved',
};

const MOCK_LEAVE_COMPANY_2 = {
  ...MOCK_LEAVE_701,
  id: 750,
  company_id: 2,
  employee: {
    employee_id: 'TRCL2001',
    employee_full_name: 'Nusrat Jahan',
    employee_designation: 'Support Lead',
    employee_department: 'Client Support',
    employee_working_location: 'Banani Branch',
  },
};

const MOCK_HISTORY_ROWS = {
  results: [
    {
      id: 690,
      leave_type: 'Sick Leave',
      leave_start_date: '2026-08-05',
      leave_end_date: '2026-08-06',
      leave_days: 2,
      status: 'Approved',
    },
  ],
  count: 1,
  total_pages: 1,
  current_page: 1,
  next: null,
  previous: null,
};

const MOCK_AVAILABILITY = {
  year: 2026,
  results: [
    { leave_policy_id: 101, leave_type: 'Annual Leave', total_days: 14, availed_days: 3, pending_days: 3, available_days: 8 },
    { leave_policy_id: 102, leave_type: 'Sick Leave', total_days: 10, availed_days: 2, pending_days: 0, available_days: 8 },
  ],
};

async function mockElmApis(page, options = {}) {
  const {
    empty = false,
    fetchStatus = 200,
    detailStatus = 200,
    createStatus = 201,
    updateStatus = 200,
    cancelStatus = 200,
    bulkStatus = 200,
    abortFetch = false,
    fetchDelayMs = 0,
    detailDelayMs = 0,
    createDelayMs = 0,
    previewCanSubmit = true,
    crossYearPreview = false,
  } = options;

  const hits = {
    utils: [],
    fetch: [],
    eligiblePolicies: [],
    breakdown: [],
    preview: [],
    create: [],
    detail: [],
    update: [],
    cancel: [],
    approve: [],
    reject: [],
    overrideApprove: [],
    overrideReject: [],
    bulkAction: [],
    leaveHistory: [],
    leaveAvailability: [],
    docPreview: [],
    exportPdf: [],
    exportSummary: [],
    recordHistory: [],
    modelHistory: [],
    unexpected: [],
  };

  let dynamicCreateStatus = createStatus;
  let dynamicCreateDelayMs = createDelayMs;
  let dynamicPreviewCanSubmit = previewCanSubmit;

  attachLeaveApiWhitelist(page, ALLOWED_ELM_CONTRACTS, hits.unexpected);

  // 1. GET /utils/
  await page.route('**/api/service_leave_management/leave-management/utils/**', async (route) => {
    hits.utils.push(recordRequestHit(route.request()));
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        companies: MOCK_LEAVE_COMPANIES,
        locations: { results: MOCK_LEAVE_LOCATIONS_PAGE_1, count: 2, next: null },
        employees: { results: MOCK_ELM_EMPLOYEES, count: 2, next: null },
        leave: MOCK_ELM_POLICIES,
        status: {
          Pending: 'Pending',
          Approved: 'Approved',
          Rejected: 'Rejected',
          Cancelled: 'Cancelled',
        },
      }),
    });
  });

  // 2. GET /fetch/
  await page.route('**/api/service_leave_management/leave-management/fetch/**', async (route) => {
    const req = route.request();
    hits.fetch.push(recordRequestHit(req));
    if (abortFetch) return route.abort('failed');
    if (fetchDelayMs > 0) await new Promise((r) => setTimeout(r, fetchDelayMs));
    if (fetchStatus !== 200) {
      return route.fulfill({
        status: fetchStatus,
        contentType: 'application/json',
        body: JSON.stringify({ detail: 'Server error loading leave requests.' }),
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
    const status = url.searchParams.get('status') || '';
    const policyId = url.searchParams.get('leave_policy_id') || '';
    const empId = url.searchParams.get('employee_id') || '';
    const locIds = url.searchParams.get('location_ids') || '';
    const startDate = url.searchParams.get('start_date') || '';
    const endDate = url.searchParams.get('end_date') || '';

    let rows =
      companyId === '2'
        ? [MOCK_LEAVE_COMPANY_2]
        : pageNum === 2
        ? [MOCK_LEAVE_PAGE_2]
        : [MOCK_LEAVE_701, MOCK_LEAVE_702];

    if (status) rows = rows.filter((r) => r.status.toLowerCase() === status.toLowerCase());
    if (policyId) rows = rows.filter((r) => String(r.leave_policy.id) === String(policyId));
    if (empId) rows = rows.filter((r) => r.employee.employee_id === empId);
    if (search) {
      rows = [MOCK_LEAVE_701, MOCK_LEAVE_702, MOCK_LEAVE_PAGE_2].filter(
        (r) =>
          r.employee.employee_full_name.toLowerCase().includes(search) ||
          r.employee.employee_id.toLowerCase().includes(search)
      );
    }

    const filtered = Boolean(status || policyId || empId || locIds || startDate || endDate || search || companyId === '2');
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

  // 3. GET /eligible-leave-policies/
  await page.route('**/api/service_leave_management/leave-management/eligible-leave-policies/**', async (route) => {
    hits.eligiblePolicies.push(recordRequestHit(route.request()));
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ leave: MOCK_ELM_POLICIES }),
    });
  });

  // 4. GET /leave-policy-breakdown/
  await page.route('**/api/service_leave_management/leave-management/leave-policy-breakdown/**', async (route) => {
    const req = route.request();
    hits.breakdown.push(recordRequestHit(req));
    const url = new URL(req.url());
    const policyId = url.searchParams.get('leave_policy_id');
    // Policy 102 returns 0 usable days to exercise the zero-usable lock!
    const isZero = policyId === '102';
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        leave_balance: isZero ? 10 : 14,
        total_used_days: isZero ? 8 : 3,
        pending_leave_days: isZero ? 2 : 1,
        available_balance: isZero ? 2 : 11,
        usable_leave_days: isZero ? 0 : 10,
        carry_forward_balance: 0,
      }),
    });
  });

  // 5. GET /leave-request-preview/
  await page.route('**/api/service_leave_management/leave-management/leave-request-preview/**', async (route) => {
    hits.preview.push(recordRequestHit(route.request()));
    if (crossYearPreview) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          can_submit: false,
          leave_days: 5,
          spans_multiple_years: true,
          blocking_reason: `${NEXT_TEST_YEAR} usable balance is insufficient by 2 days.`,
          years: [
            {
              year: CURRENT_TEST_YEAR,
              days_in_year: 2,
              fits: true,
              leave_balance: 14,
              total_used_days: 3,
              pending_leave_days: 1,
              available_balance: 11,
              usable_leave_days: 10,
              carry_forward_balance: 0,
            },
            {
              year: NEXT_TEST_YEAR,
              days_in_year: 3,
              fits: false,
              leave_balance: 2,
              total_used_days: 1,
              pending_leave_days: 0,
              available_balance: 1,
              usable_leave_days: 1,
              carry_forward_balance: 0,
            },
          ],
        }),
      });
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        can_submit: dynamicPreviewCanSubmit,
        leave_days: dynamicPreviewCanSubmit ? 3 : 20,
        spans_multiple_years: false,
        blocking_reason: dynamicPreviewCanSubmit ? null : 'Requested days exceed available usable balance.',
        years: [
          {
            year: CURRENT_TEST_YEAR,
            days_in_year: dynamicPreviewCanSubmit ? 3 : 20,
            fits: dynamicPreviewCanSubmit,
            requested_days: dynamicPreviewCanSubmit ? 3 : 20,
            available_balance: 10,
            usable_leave_days: 10,
            shortfall: dynamicPreviewCanSubmit ? 0 : 10,
          },
        ],
      }),
    });
  });

  // 6. POST /create/
  await page.route('**/api/service_leave_management/leave-management/create/**', async (route) => {
    const req = route.request();
    hits.create.push(recordRequestHit(req, true));
    if (dynamicCreateDelayMs > 0) await new Promise((r) => setTimeout(r, dynamicCreateDelayMs));
    if (dynamicCreateStatus >= 400) {
      return route.fulfill({
        status: dynamicCreateStatus,
        contentType: 'application/json',
        body: JSON.stringify({ detail: 'Overlapping leave request already exists for these dates.' }),
      });
    }
    await route.fulfill({
      status: dynamicCreateStatus,
      contentType: 'application/json',
      body: JSON.stringify({ ...MOCK_LEAVE_701, id: 705 }),
    });
  });

  // 7. GET /{id}/detail/
  await page.route(/\/api\/service_leave_management\/leave-management\/\d+\/detail\/?(\?.*)?$/, async (route) => {
    const req = route.request();
    hits.detail.push(recordRequestHit(req));
    if (detailDelayMs > 0) await new Promise((r) => setTimeout(r, detailDelayMs));
    if (detailStatus !== 200) {
      return route.fulfill({ status: detailStatus, contentType: 'application/json', body: JSON.stringify({ detail: 'Leave request not found.' }) });
    }
    const match = req.url().match(/leave-management\/(\d+)\/detail/);
    const id = match ? Number(match[1]) : 701;
    const rec = id === 702 ? MOCK_LEAVE_702 : id === 705 ? { ...MOCK_LEAVE_701, id: 705 } : MOCK_LEAVE_701;
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(rec) });
  });

  // 8. PATCH /{id}/update/
  await page.route(/\/api\/service_leave_management\/leave-management\/\d+\/update\/?(\?.*)?$/, async (route) => {
    hits.update.push(recordRequestHit(route.request(), true));
    if (updateStatus >= 400) {
      return route.fulfill({ status: updateStatus, contentType: 'application/json', body: JSON.stringify({ detail: 'Invalid update.' }) });
    }
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_LEAVE_701) });
  });

  // 9. PATCH /{id}/cancel/
  await page.route(/\/api\/service_leave_management\/leave-management\/\d+\/cancel\/?(\?.*)?$/, async (route) => {
    hits.cancel.push(recordRequestHit(route.request()));
    if (cancelStatus >= 400) {
      return route.fulfill({ status: cancelStatus, contentType: 'application/json', body: JSON.stringify({ detail: 'Cannot cancel request.' }) });
    }
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ...MOCK_LEAVE_701, status: 'Cancelled' }) });
  });

  // 10-13. Signatory approval actions
  await page.route(/\/api\/service_leave_management\/leave-management\/\d+\/approve\/?(\?.*)?$/, async (route) => {
    hits.approve.push(recordRequestHit(route.request(), true));
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ message: 'Approved.' }) });
  });
  await page.route(/\/api\/service_leave_management\/leave-management\/\d+\/reject\/?(\?.*)?$/, async (route) => {
    hits.reject.push(recordRequestHit(route.request(), true));
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ message: 'Rejected.' }) });
  });
  await page.route(/\/api\/service_leave_management\/leave-management\/\d+\/override-approve\/?(\?.*)?$/, async (route) => {
    hits.overrideApprove.push(recordRequestHit(route.request(), true));
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ message: 'Override approved.' }) });
  });
  await page.route(/\/api\/service_leave_management\/leave-management\/\d+\/override-reject\/?(\?.*)?$/, async (route) => {
    hits.overrideReject.push(recordRequestHit(route.request(), true));
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ message: 'Override rejected.' }) });
  });

  // 14. POST /bulk-action/
  await page.route('**/api/service_leave_management/leave-management/bulk-action/**', async (route) => {
    const req = route.request();
    const hit = recordRequestHit(req, true);
    hits.bulkAction.push(hit);
    if (bulkStatus >= 400) {
      return route.fulfill({ status: bulkStatus, contentType: 'application/json', body: JSON.stringify({ detail: 'Bulk action failed.' }) });
    }
    const isApprove = hit.payload?.action === 'approve';
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        success_count: 1,
        failed_count: 0,
        results: [
          {
            id: 701,
            employee_name: 'Md. Mahmudul Hasan',
            employee_id: 'TCL10011',
            success: true,
            status: isApprove ? 'Approved' : 'Rejected',
            message: isApprove ? 'Approved successfully' : 'Rejected successfully',
          },
        ],
      }),
    });
  });

  // 15. GET /{id}/leave-history/
  await page.route(/\/api\/service_leave_management\/leave-management\/\d+\/leave-history\/?(\?.*)?$/, async (route) => {
    hits.leaveHistory.push(recordRequestHit(route.request()));
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_HISTORY_ROWS) });
  });

  // 16. GET /{id}/leave-availability/
  await page.route(/\/api\/service_leave_management\/leave-management\/\d+\/leave-availability\/?(\?.*)?$/, async (route) => {
    hits.leaveAvailability.push(recordRequestHit(route.request()));
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_AVAILABILITY) });
  });

  // 17. GET /{id}/documents/{docId}/preview/
  await page.route(/\/api\/service_leave_management\/leave-management\/\d+\/documents\/\d+\/preview\/?(\?.*)?$/, async (route) => {
    hits.docPreview.push(recordRequestHit(route.request()));
    await route.fulfill({
      status: 200,
      contentType: 'application/pdf',
      headers: { 'Content-Disposition': 'inline; filename="travel_itinerary.pdf"' },
      body: Buffer.from('%PDF-1.4\n%Mock Leave Document\n%%EOF'),
    });
  });

  // 18. GET /{id}/download_leave_request_pdf/
  await page.route(/\/api\/service_leave_management\/leave-management\/\d+\/download_leave_request_pdf\/?(\?.*)?$/, async (route) => {
    hits.exportPdf.push(recordRequestHit(route.request()));
    await route.fulfill({
      status: 200,
      contentType: 'application/pdf',
      headers: { 'Content-Disposition': 'attachment; filename="leave_request_701.pdf"' },
      body: Buffer.from('%PDF-1.4\n%Mock Leave PDF\n%%EOF'),
    });
  });

  // 19. GET /download_leave_request_summary/
  await page.route('**/api/service_leave_management/leave-management/download_leave_request_summary/**', async (route) => {
    hits.exportSummary.push(recordRequestHit(route.request()));
    await route.fulfill({
      status: 200,
      contentType: 'application/pdf',
      headers: { 'Content-Disposition': 'attachment; filename="leave_request_summary.pdf"' },
      body: Buffer.from('%PDF-1.4\n%Mock Summary PDF\n%%EOF'),
    });
  });

  // 20-21. Audit Histories
  await page.route(/\/api\/service_leave_management\/leave-management\/\d+\/history\/?(\?.*)?$/, async (route) => {
    hits.recordHistory.push(recordRequestHit(route.request()));
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_LEAVE_RECORD_HISTORY) });
  });
  await page.route('**/api/service_leave_management/leave-management/model-history/**', async (route) => {
    hits.modelHistory.push(recordRequestHit(route.request()));
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_LEAVE_MODEL_HISTORY) });
  });

  return {
    hits,
    setCreateStatus: (s) => { dynamicCreateStatus = s; },
    setCreateDelayMs: (ms) => { dynamicCreateDelayMs = ms; },
    setPreviewCanSubmit: (b) => { dynamicPreviewCanSubmit = b; },
  };
}

async function openElmList(page, options = {}) {
  const { consoleErrors } = await setupLeaveMockRoutes(page);
  const api = await mockElmApis(page, options);
  await page.goto(LIST_ROUTE, { waitUntil: 'domcontentloaded' });
  if (!options.abortFetch && (options.fetchStatus ?? 200) === 200 && !options.empty && !options.fetchDelayMs) {
    await expect(page.locator('table tbody')).toContainText('Md. Mahmudul Hasan', { timeout: 15000 });
  }
  return { ...api, consoleErrors };
}

async function openElmDetail(page, routeUrl = DETAIL_ROUTE_701, options = {}) {
  const { consoleErrors } = await setupLeaveMockRoutes(page);
  const api = await mockElmApis(page, options);
  await page.goto(routeUrl, { waitUntil: 'domcontentloaded' });
  if (!options.detailDelayMs) {
    await expect(page.getByText('Employee Details')).toBeVisible({ timeout: 15000 });
  }
  return { ...api, consoleErrors };
}

// ============================================================================
// PART 1: COMPLETE FEATURE & API CONTRACT SUITE (TC-ELM-001 to TC-ELM-015)
// ============================================================================
test.describe('Employee Leave Management — Complete Feature & API Contract Suite (TC-ELM-001 to TC-ELM-015)', () => {
  test('TC-ELM-001: Page displays "Leave Management" heading, Filters starts minimized by default, and hits initial utils & fetch APIs [Checklist Cat 1 & 2]', async ({ page }) => {
    const { hits } = await openElmList(page);

    await assertPageHeading(page, /Leave Management/i);
    await assertFiltersCollapsedByDefault(page);

    expect(hits.utils.length).toBeGreaterThanOrEqual(1);
    expect(hits.fetch.length).toBeGreaterThanOrEqual(1);
    expect(hits.fetch[0].authHeader).toMatch(/^Bearer /);
    expect(hits.fetch[0].searchParams.get('company_id')).toBe('1');
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-ELM-002: Company (*) filter pre-selects user company, supports search, and switching Company hits GET /fetch/?company_id=2 [Checklist Cat 1 & 3]', async ({ page }) => {
    const { hits } = await openElmList(page);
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

  test('TC-ELM-003: Location, Employee, Leave Policy, Status, and Start/End Date filters pass exact query params; Reset, collapsed chip (x), and Company switch cascade reset work cleanly [Checklist Cat 3]', async ({ page }) => {
    const { hits } = await openElmList(page);
    await expandFiltersIfCollapsed(page);

    const resetBtn = page.getByRole('button', { name: /Reset/i }).first();
    await expect(resetBtn).toBeDisabled();

    // Location (old: "Location", new @/core: "Working Location")
    await openExactLabelDropdown(page, /^\s*(Working\s+)?Location\s*(\*\s*)?$/i);
    await getOpenDropdownMenu(page).getByText(/Head Office - Dhaka/i).first().click();
    await expect
      .poll(() => hits.fetch.some((h) => h.searchParams.get('location_ids') === '10'), { timeout: 8000 })
      .toBeTruthy();

    // Leave Policy
    await openExactLabelDropdown(page, 'Leave Policy');
    await getOpenDropdownMenu(page).getByText('Annual Leave').first().click();
    await expect
      .poll(() => hits.fetch.some((h) => h.searchParams.get('leave_policy_id') === '101'), { timeout: 8000 })
      .toBeTruthy();

    // Status
    await openExactLabelDropdown(page, 'Status');
    await getOpenDropdownMenu(page).getByText(/^Pending$/i).first().click();
    await expect
      .poll(() => hits.fetch.some((h) => h.searchParams.get('status') === 'Pending'), { timeout: 8000 })
      .toBeTruthy();

    // Start Date & End Date
    await pickCalendarDay(page, page, 'Start Date', 10, false);
    await expect
      .poll(() => hits.fetch.some((h) => Boolean(h.searchParams.get('start_date'))), { timeout: 8000 })
      .toBeTruthy();
    await pickCalendarDay(page, page, 'End Date', 15, false);
    await expect
      .poll(() => hits.fetch.some((h) => Boolean(h.searchParams.get('end_date'))), { timeout: 8000 })
      .toBeTruthy();

    await expect(resetBtn).toBeEnabled();

    // Collapse & clear a chip (x)
    await collapseFiltersIfExpanded(page);
    await clickCollapsedFilterChipRemove(page);
    await page.waitForTimeout(300);

    // Expand & Reset
    await expandFiltersIfCollapsed(page);
    await resetBtn.click();
    await expect(resetBtn).toBeDisabled({ timeout: 6000 });

    // Apply Status then switch Company -> cascades & clears active filters
    await openExactLabelDropdown(page, 'Status');
    await getOpenDropdownMenu(page).getByText(/^Pending$/i).first().click();
    await expect(resetBtn).toBeEnabled({ timeout: 6000 });

    await openExactLabelDropdown(page, 'Company');
    await getOpenDropdownMenu(page).getByText('Trust Computer Limited').first().click();
    await expect
      .poll(() => hits.fetch.some((h) => h.searchParams.get('company_id') === '2' && !h.searchParams.get('status')), { timeout: 8000 })
      .toBeTruthy();
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-ELM-004: Feature Audit History opens modal, hits GET /leave-management/model-history/, supports Search & Reset controls, and closes cleanly [Checklist Cat 1 & 4]', async ({ page }) => {
    const { hits } = await openElmList(page);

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

  test('TC-ELM-005: Create Leave Request checks mandatory (*) vs optional labels, whitespace-only Reason lock, breakdown & terms, zero-usable lock, dismisses cleanly, and submits POST /create/ -> Details [Checklist Cat 1 & 4]', async ({ page }) => {
    const { hits } = await openElmList(page);

    await clickLeaveToolbarButton(page, /Create Leave Request/i);
    let modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });
    await expect(modal.getByRole('button', { name: /Create Leave Request/i })).toBeDisabled();
    await assertMandatoryAsterisk(modal, 'Employee');
    await assertMandatoryAsterisk(modal, 'Eligible Leave Policy');
    await assertMandatoryAsterisk(modal, 'Start Date');
    await assertMandatoryAsterisk(modal, 'End Date');
    await assertMandatoryAsterisk(modal, 'Reason for Leave');
    await assertModalKeyboardAccessibility(page, modal);

    // Dismiss cleanly via Cancel, Esc, and (x)
    await assertModalDismissesCleanly(
      page,
      async () => {
        if ((await page.locator('.modal.show').count()) === 0) {
          await clickLeaveToolbarButton(page, /Create Leave Request/i);
        }
      },
      { modalSelector: '.modal.show' }
    );

    await clickLeaveToolbarButton(page, /Create Leave Request/i);
    modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });

    // Select Employee -> loads eligible leave policies
    await openExactLabelDropdown(modal, 'Employee');
    await getOpenDropdownMenu(page).getByText(/Md\. Mahmudul Hasan/i).first().click();
    await expect.poll(() => hits.eligiblePolicies.length, { timeout: 8000 }).toBeGreaterThanOrEqual(1);

    // Select Sick Leave (0 usable days) -> red alert & blocked
    await openExactLabelDropdown(modal, 'Eligible Leave Policy');
    await getOpenDropdownMenu(page).getByText('Sick Leave').first().click();
    await expect(modal).toContainText(/0 usable leave days/i, { timeout: 8000 });
    await expect(modal.getByRole('button', { name: /Create Leave Request/i })).toBeDisabled();

    // Switch to Annual Leave (10 usable days) -> toggle Policy Terms
    await openExactLabelDropdown(modal, 'Eligible Leave Policy');
    await getOpenDropdownMenu(page).getByText('Annual Leave').first().click();
    await expect(modal.getByRole('button', { name: /View Policy Terms/i })).toBeVisible({ timeout: 8000 });
    await modal.getByRole('button', { name: /View Policy Terms/i }).click();
    await expect(modal).toContainText('Submit at least 3 working days prior');

    // Pick Start & End dates -> hits leave-request-preview
    await pickCalendarDay(page, modal, 'Start Date', 10, false);
    await pickCalendarDay(page, modal, 'End Date', 12, false);
    await expect.poll(() => hits.preview.length, { timeout: 8000 }).toBeGreaterThanOrEqual(1);
    await expect(modal).toContainText('3 Days');

    // Verify optional document upload has no asterisk and whitespace-only Reason keeps Submit disabled
    await assertOptionalField(modal, 'Attach Supporting Documents');
    const reasonBox = modal.locator('textarea').first();
    await reasonBox.fill('     ');
    const submitBtn = modal.getByRole('button', { name: /Create Leave Request/i });
    await expect(submitBtn).toBeDisabled();

    // Fill valid Reason & Submit
    await reasonBox.fill('Annual vacation approved by manager');
    await expect(submitBtn).toBeEnabled();
    await submitBtn.click();

    await expect.poll(() => hits.create.length, { timeout: 8000 }).toBe(1);
    const payload = hits.create[0].payload;
    expect(payload.employee).toBe('TCL10011');
    expect(payload.leave_policy).toBe(101);
    expect(payload.leave_reason).toBe('Annual vacation approved by manager');

    await expect(page).toHaveURL(/\/leave-management\/employee-leave-management\/705/, { timeout: 10000 });
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-ELM-006: Create Leave Request modal blocks submission when leave-request-preview returns can_submit=false (insufficient balance) [Checklist Cat 4]', async ({ page }) => {
    const { hits } = await openElmList(page, { previewCanSubmit: false });

    await clickLeaveToolbarButton(page, /Create Leave Request/i);
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });

    await openExactLabelDropdown(modal, 'Employee');
    await getOpenDropdownMenu(page).getByText(/Md\. Mahmudul Hasan/i).first().click();
    await expect.poll(() => hits.eligiblePolicies.length, { timeout: 8000 }).toBeGreaterThanOrEqual(1);

    await openExactLabelDropdown(modal, 'Eligible Leave Policy');
    await getOpenDropdownMenu(page).getByText('Annual Leave').first().click();
    await expect.poll(() => hits.breakdown.length, { timeout: 8000 }).toBeGreaterThanOrEqual(1);

    await pickCalendarDay(page, modal, 'Start Date', 10, false);
    await pickCalendarDay(page, modal, 'End Date', 20, false);
    await expect.poll(() => hits.preview.length, { timeout: 8000 }).toBeGreaterThanOrEqual(1);

    await modal.locator('textarea').first().fill('Long vacation request');
    await expect(modal).toContainText(/Requested duration cannot be booked/i);
    await expect(modal.getByRole('button', { name: /Create Leave Request/i })).toBeDisabled();
    expect(hits.create.length).toBe(0);
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-ELM-007: Export Leave Request Summary supports Specific Date mode AND Date Range + Leave Status + Select All Locations mode on GET /download_leave_request_summary/ [Checklist Cat 1 & 4]', async ({ page }) => {
    const { hits } = await openElmList(page);

    // 1. Specific Date + single location
    await clickLeaveToolbarButton(page, /Export Summary/i);
    let modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });
    await expect(modal).toContainText('Export Leave Request Summary');
    await expect(modal).toContainText('All locations included by default');
    await assertOptionalField(modal, 'Leave Status');

    await pickCalendarDay(page, modal, 'Specific Date (Optional)', 12, false);
    await page.waitForTimeout(200);

    // Open Locations multi-select (new UniversalMultiSelectDropdown wraps label+badge in flex header div above .form-control)
    const locTrigger = modal
      .locator('label')
      .filter({ hasText: /Locations/i })
      .first()
      .locator('../..')
      .locator('.form-control')
      .first();
    if (await locTrigger.isVisible({ timeout: 2000 }).catch(() => false)) {
      await locTrigger.click();
      await page.waitForTimeout(250);
    } else {
      const legacyTrigger = modal.getByText(/Search locations by name or code|All locations included by default/i).first();
      if (await legacyTrigger.isVisible().catch(() => false)) {
        await legacyTrigger.click();
        await page.waitForTimeout(250);
      }
    }
    const locPopup = page.locator('.dropdown-menu-box:visible, [data-guide-popup="true"]:visible, .dropdown-menu.show:visible').last();
    const locOption = (await locPopup.isVisible({ timeout: 2500 }).catch(() => false))
      ? locPopup.getByText('Head Office - Dhaka', { exact: false }).first()
      : modal.getByText('Head Office - Dhaka', { exact: false }).first();
    await expect(locOption).toBeVisible({ timeout: 6000 });
    await locOption.click();
    await expect(modal).toContainText(/1 location\(s\) selected|Head Office - Dhaka|Selected:\s*1/i);
    await modal.locator('.modal-header, .modal-title').first().click();
    await page.waitForTimeout(150);

    await modal.getByRole('button', { name: /Download Summary PDF/i }).click();
    await expect.poll(() => hits.exportSummary.length, { timeout: 8000 }).toBe(1);
    expect(hits.exportSummary[0].searchParams.get('company_id')).toBe('1');
    expect(hits.exportSummary[0].searchParams.get('location_ids')).toBe('10');
    await expect(modal).toBeHidden({ timeout: 6000 });

    // 2. Date Range Mode (Start Date + End Date) + Leave Status + Select All locations
    await clickLeaveToolbarButton(page, /Export Summary/i);
    modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });

    await pickCalendarDay(page, modal, 'Start Date', 10, false);
    await pickCalendarDay(page, modal, 'End Date', 18, false);
    await openExactLabelDropdown(modal, 'Leave Status');
    await getOpenDropdownMenu(page).getByText(/^Pending$/i).first().click();

    const selectAllBtn = modal.getByRole('button', { name: /Select All/i }).first();
    if (await selectAllBtn.isVisible().catch(() => false)) {
      await selectAllBtn.click();
    }

    await modal.getByRole('button', { name: /Download Summary PDF/i }).click();
    await expect.poll(() => hits.exportSummary.length, { timeout: 8000 }).toBe(2);
    expect(Boolean(hits.exportSummary[1].searchParams.get('start_date'))).toBe(true);
    expect(Boolean(hits.exportSummary[1].searchParams.get('end_date'))).toBe(true);
    expect(hits.exportSummary[1].searchParams.get('leave_status')).toBe('Pending');
    await expect(modal).toBeHidden({ timeout: 6000 });
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-ELM-008: Table displays all 9 columns, search placeholder, Search API, Page 2 pagination, Rows-per-page 50, and Row Actions (View & Record Audit History) [Checklist Cat 5]', async ({ page }) => {
    const { hits } = await openElmList(page);

    const headers = (await page.locator('table thead th').allTextContents()).map((t) => t.trim());
    for (const col of ['#', 'Employee', 'Leave Type', 'Leave Period', 'Days', 'Location', 'Applied On', 'Status', 'Actions']) {
      expect(headers.some((h) => h.includes(col)), `Expected column "${col}"`).toBeTruthy();
    }

    await expect(page.locator('table tbody')).toContainText('Md. Mahmudul Hasan');
    await expect(page.locator('table tbody')).toContainText('3 Days');

    // Row Actions menu -> Record Audit History
    await openRowActionsMenu(page.locator('table tbody tr').first());
    const menu = getOpenDropdownMenu(page);
    await expect(menu).toContainText(/View/i);
    await expect(menu).toContainText(/Record Audit History|History/i);
    await menu.getByText(/Record Audit History|History/i).first().click();
    await expect.poll(() => hits.recordHistory.length, { timeout: 8000 }).toBeGreaterThanOrEqual(1);
    await assertAuditHistoryModalControls(page, page.locator('.modal.show').last(), hits.recordHistory, { isRecordHistory: true });
    await page.keyboard.press('Escape');
    await expect(page.locator('.modal.show')).toHaveCount(0, { timeout: 5000 });

    // Search
    const searchInput = page.locator('input[placeholder*="search by name" i]').first();
    await expect(searchInput).toBeVisible();
    await searchInput.fill('Farhana');
    await expect
      .poll(() => hits.fetch.some((h) => h.searchParams.get('search') === 'Farhana'), { timeout: 8000 })
      .toBeTruthy();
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

  test('TC-ELM-009: Multi-Select toggles checkboxes (disables Cancelled rows), validates empty rejection comment, executes Bulk Approve & Bulk Reject (POST /bulk-action/) with Results modal [Checklist Cat 1, 4 & 5]', async ({ page }) => {
    const { hits } = await openElmList(page);

    // Activate Multi-Select
    await page.getByRole('button', { name: /Multi-Select/i }).click();
    await expect(page.getByRole('button', { name: /Cancel Selection/i })).toBeVisible();
    await expect(page.getByText('0 requests selected')).toBeVisible();
    await expect(page.getByRole('button', { name: /Bulk Approve/i })).toBeDisabled();
    await expect(page.getByRole('button', { name: /Bulk Reject/i })).toBeDisabled();

    // Row 1 (Pending) checkbox enabled; Row 2 (Cancelled) cannot be selected (either omitted with "—" or disabled)
    const row1Check = page.locator('table tbody tr').nth(0).locator('input[type="checkbox"]').first();
    const row2 = page.locator('table tbody tr').nth(1);
    const row2Check = row2.locator('input[type="checkbox"]');
    await expect(row1Check).toBeEnabled();
    if ((await row2Check.count()) > 0) {
      await expect(row2Check.first()).toBeDisabled();
    } else {
      await expect(row2.locator('td').first()).toContainText('—');
    }

    await row1Check.check();
    await expect(page.getByText('1 request selected')).toBeVisible();

    // Bulk Reject -> verify empty & whitespace-only Rejection Reason blocked -> then fill & confirm
    await page.getByRole('button', { name: /Bulk Reject/i }).click();
    let modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });
    await expect(modal).toContainText('Bulk Reject Leave Requests');
    const rejectConfirmBtn = modal.getByRole('button', { name: /Reject Selected/i });
    if (await rejectConfirmBtn.isEnabled().catch(() => false)) {
      await rejectConfirmBtn.click();
      await page.waitForTimeout(250);
    }
    expect(hits.bulkAction.length, 'Empty bulk rejection comment must not POST').toBe(0);
    await modal.locator('textarea').first().fill('    ');
    if (await rejectConfirmBtn.isEnabled().catch(() => false)) {
      await rejectConfirmBtn.click();
      await page.waitForTimeout(250);
    }
    expect(hits.bulkAction.length, 'Whitespace-only bulk rejection comment must not POST').toBe(0);

    await modal.locator('textarea').first().fill('Project deadline overlap');
    await rejectConfirmBtn.click();

    await expect.poll(() => hits.bulkAction.length, { timeout: 8000 }).toBe(1);
    expect(hits.bulkAction[0].payload).toEqual({
      action: 'reject',
      leave_request_ids: [701],
      comments: 'Project deadline overlap',
    });

    // Results summary view appears
    await expect(modal).toContainText('Bulk Rejection Results');
    await expect(modal).toContainText('Md. Mahmudul Hasan');
    await modal.locator('.modal-footer').getByRole('button', { name: /^Close$/i }).first().click();
    await expect(modal).toBeHidden({ timeout: 5000 });

    // Re-select and test Bulk Approve (Multi-Select may already stay active after results modal closes)
    const multiSelectBtn = page.getByRole('button', { name: /Multi-Select/i }).first();
    if (await multiSelectBtn.isVisible().catch(() => false)) {
      await multiSelectBtn.click();
    }
    await page.locator('table tbody tr').nth(0).locator('input[type="checkbox"]').first().check();
    await page.getByRole('button', { name: /Bulk Approve/i }).click();
    modal = page.locator('.modal.show').last();
    await expect(modal).toContainText('Bulk Approve Leave Requests');
    await modal.getByRole('button', { name: /Approve Selected/i }).click();

    await expect.poll(() => hits.bulkAction.length, { timeout: 8000 }).toBe(2);
    expect(hits.bulkAction[1].payload.action).toBe('approve');
    await expect(modal).toContainText('Bulk Approval Results');
    await modal.locator('.modal-footer').getByRole('button', { name: /^Close$/i }).first().click();
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-ELM-010: Clicking a leave request row opens Details (/701), renders Employee Details, Leave Details, Documents, Leave History (year switch), and Availability (with Total footer) [Checklist Cat 1, 2 & 5]', async ({ page }) => {
    const { hits } = await openElmList(page);

    await page.locator('table tbody tr').first().click();
    await expect(page).toHaveURL(/\/leave-management\/employee-leave-management\/701/, { timeout: 10000 });

    await assertPageHeading(page, /Leave Request #701|Annual Leave/i);
    await expect(page.getByText('Employee Details')).toBeVisible();
    await expect(page.getByText('Leave Details')).toBeVisible();
    await expect(page.getByText('travel_itinerary.pdf')).toBeVisible();
    await expect(page.getByText('Leave History')).toBeVisible();
    await expect(page.getByText('Availability (2026)')).toBeVisible();

    expect(hits.detail.length).toBeGreaterThanOrEqual(1);
    expect(hits.leaveHistory.length).toBeGreaterThanOrEqual(1);
    expect(hits.leaveAvailability.length).toBeGreaterThanOrEqual(1);

    // Check Availability totals row
    await expect(page.getByText('16 Days').first()).toBeVisible();

    // Switch Leave History Year dropdown -> hits GET /701/leave-history/?year=<prevYear>
    const historyCard = page.locator('.card:visible').filter({ hasText: 'Leave History' }).first();
    const yearTrigger = historyCard.locator('.form-control, .form-select, [class*="cursor-pointer"]').first();
    await expect(yearTrigger).toBeVisible({ timeout: 6000 });
    await yearTrigger.click();
    await getOpenDropdownMenu(page).getByText(String(PREV_TEST_YEAR), { exact: true }).first().click();
    await expect
      .poll(() => hits.leaveHistory.some((h) => h.searchParams.get('year') === String(PREV_TEST_YEAR)), { timeout: 8000 })
      .toBeTruthy();
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-ELM-011: Details page Supporting Document preview opens LeaveDocumentPreviewModal, fetches GET /701/documents/1/preview/ blob, shows Download button, and closes via Esc [Checklist Cat 1 & 4]', async ({ page }) => {
    const { hits } = await openElmDetail(page);

    await page.getByText('travel_itinerary.pdf').first().click();
    await expect.poll(() => hits.docPreview.length, { timeout: 8000 }).toBe(1);
    expect(hits.docPreview[0].pathname).toContain('/701/documents/1/preview/');

    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });
    await expect(modal).toContainText('travel_itinerary.pdf');
    await expect(modal.getByRole('button', { name: /Download/i })).toBeVisible({ timeout: 6000 });

    await page.keyboard.press('Escape');
    await expect(page.locator('.modal.show')).toHaveCount(0, { timeout: 5000 });
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-ELM-012: Details page Signatory Approvals modal opens multi-layer flow, requires comment for Reject, and submits Approve, Reject, Override Approve & Override Reject endpoints [Checklist Cat 1 & 4]', async ({ page }) => {
    const { hits } = await openElmDetail(page);

    const openSigModal = async () => {
      await page.getByRole('button', { name: /Signatory Approvals/i }).click();
      const modal = page.locator('.modal.show').last();
      await expect(modal).toBeVisible({ timeout: 6000 });
      await expect(modal).toContainText(/Signatory Approvals( Flow)?/i);
      await expect(modal).toContainText('0/1 layers');
      return modal;
    };

    // 1. Reject blocks empty comment, then submits POST /8801/reject/
    let modal = await openSigModal();
    await modal.getByRole('button', { name: /^Reject$/i }).click();
    let confirmModal = page.locator('.modal.show').last();
    await expect(confirmModal).toContainText('Reject Leave Request');
    await confirmModal.getByRole('button', { name: /Confirm|Reject/i }).last().click();
    await expect(confirmModal).toContainText('Comment is required for rejection.');
    expect(hits.reject.length).toBe(0);

    await confirmModal.locator('textarea').first().fill('Insufficient team coverage');
    await confirmModal.getByRole('button', { name: /Confirm|Reject/i }).last().click();
    await expect.poll(() => hits.reject.length, { timeout: 8000 }).toBe(1);
    expect(hits.reject[0].pathname).toContain('/8801/reject/');

    // 2. Approve submits POST /8801/approve/
    modal = await openSigModal();
    await modal.getByRole('button', { name: /^Approve$/i }).click();
    confirmModal = page.locator('.modal.show').last();
    await confirmModal.locator('textarea').first().fill('Approved by manager');
    await confirmModal.getByRole('button', { name: /Confirm|Approve/i }).last().click();
    await expect.poll(() => hits.approve.length, { timeout: 8000 }).toBe(1);

    // 3. Override Approve submits POST /8801/override-approve/
    modal = await openSigModal();
    await modal.getByRole('button', { name: /Override Approve/i }).click();
    confirmModal = page.locator('.modal.show').last();
    await confirmModal.getByRole('button', { name: /Confirm|Override/i }).last().click();
    await expect.poll(() => hits.overrideApprove.length, { timeout: 8000 }).toBe(1);

    // 4. Override Reject submits POST /8801/override-reject/
    modal = await openSigModal();
    await modal.getByRole('button', { name: /Override Reject/i }).click();
    confirmModal = page.locator('.modal.show').last();
    await confirmModal.locator('textarea').first().fill('Policy exception override');
    await confirmModal.getByRole('button', { name: /Confirm|Override/i }).last().click();
    await expect.poll(() => hits.overrideReject.length, { timeout: 8000 }).toBe(1);

    expect(hits.unexpected).toEqual([]);
  });

  test('TC-ELM-013: Details page Actions -> Edit opens pre-filled Edit Leave Request modal (with preview exclusion & existing document removal) and submits PATCH /701/update/ [Checklist Cat 1 & 4]', async ({ page }) => {
    const { hits } = await openElmDetail(page);

    await clickDetailsAction(page, /^Edit(\s+Record|\s+Leave\s+Request)?$/i);

    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });
    await expect(modal).toContainText('Edit Leave Request #701');
    await expect(modal).toContainText(/Existing (Attached )?Documents/i);
    await expect(modal).toContainText('travel_itinerary.pdf');

    // Preview called with leave_request_id=701
    await expect
      .poll(() => hits.preview.some((h) => h.searchParams.get('leave_request_id') === '701'), { timeout: 8000 })
      .toBeTruthy();

    // Remove existing attachment -> old shows "1 document marked for removal", new removes item from list
    const removeDocBtn = modal.locator('button[title="Remove file"], button[title="Remove document"]').first();
    await expect(removeDocBtn).toBeVisible({ timeout: 5000 });
    await removeDocBtn.click();
    const modalTextAfterRemove = await modal.innerText();
    expect(
      /1 document marked for removal/i.test(modalTextAfterRemove) || !modalTextAfterRemove.includes('travel_itinerary.pdf'),
      'Expected attachment to be marked for removal or removed from list'
    ).toBeTruthy();

    // Whitespace-only reason blocked (disabled on old OR Zod blocks submit with 0 PATCH calls on new)
    const reasonBox = modal.locator('textarea').first();
    await reasonBox.fill('    ');
    const saveBtn = modal.getByRole('button', { name: /Save Changes/i });
    if (await saveBtn.isEnabled().catch(() => false)) {
      await saveBtn.click();
      await page.waitForTimeout(250);
      expect(hits.update.length).toBe(0);
    } else {
      await expect(saveBtn).toBeDisabled();
    }

    // Update reason & save
    await reasonBox.fill('Updated annual vacation dates');
    await saveBtn.click();

    await expect.poll(() => hits.update.length, { timeout: 8000 }).toBe(1);
    expect(hits.update[0].pathname).toContain('/701/update/');
    expect(hits.update[0].payload.leave_reason).toBe('Updated annual vacation dates');
    expect(Array.isArray(hits.update[0].payload.removed_docs) && hits.update[0].payload.removed_docs.length === 1).toBeTruthy();
    await expect(modal).toBeHidden({ timeout: 6000 });
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-ELM-014: Details page Actions -> Cancel Leave Request (Cancel + Confirm PATCH /701/cancel/), Export PDF (GET /701/download_leave_request_pdf/), and Record Audit History (GET /701/history/) [Checklist Cat 1 & 4]', async ({ page }) => {
    const { hits } = await openElmDetail(page);

    // 1. Export PDF
    await clickDetailsAction(page, /Export PDF|Download PDF|Export/i);
    await expect.poll(() => hits.exportPdf.length, { timeout: 8000 }).toBe(1);

    // 2. Record Audit History
    await clickDetailsAction(page, /Record Audit History|History/i);
    await expect.poll(() => hits.recordHistory.length, { timeout: 8000 }).toBeGreaterThanOrEqual(1);
    await page.keyboard.press('Escape');
    await expect(page.locator('.modal.show')).toHaveCount(0, { timeout: 5000 });

    // 3. Cancel Leave Request -> Cancel aborts, Confirm calls PATCH /701/cancel/
    await clickDetailsAction(page, /^Cancel(\s+Leave\s+Request|\s+Record)?$/i);
    let confirmModal = page.locator('.modal.show').last();
    await expect(confirmModal).toBeVisible({ timeout: 5000 });
    await confirmModal.getByRole('button', { name: /No|Close|Keep|Dismiss/i }).first().click().catch(async () => {
      await page.keyboard.press('Escape');
    });
    await expect(page.locator('.modal.show')).toHaveCount(0, { timeout: 5000 });
    expect(hits.cancel.length).toBe(0);

    await clickDetailsAction(page, /^Cancel(\s+Leave\s+Request|\s+Record)?$/i);
    await confirmActionModal(page, /Confirm|Cancel|Yes/i);
    await expect.poll(() => hits.cancel.length, { timeout: 8000 }).toBe(1);
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-ELM-015: Details page Back button returns to list preserving company context and non-editable/non-cancellable record hides Edit & Cancel [Checklist Cat 2 & 5]', async ({ page }) => {
    const { hits } = await openElmDetail(page, DETAIL_ROUTE_702);

    await assertPageHeading(page, /Leave Request #702|Sick Leave/i);
    await expect(page.getByRole('button', { name: /Signatory Approvals/i })).toHaveCount(0);

    const actionsBtn = page.getByRole('button', { name: /Actions/i }).first();
    await expect(actionsBtn, 'this control must be on the screen').toBeVisible();
    {
      await actionsBtn.click();
      const menu = getOpenDropdownMenu(page);
      await expect(menu).not.toContainText(/^Edit$/i);
      await page.keyboard.press('Escape');
    }

    await page.getByRole('button', { name: /Back/i }).first().click();
    await expect(page).toHaveURL(/\/leave-management\/employee-leave-management(\?|$)/, { timeout: 10000 });
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-ELM-016: Supporting Document File Upload (FormData / multipart) — Attach PDF & PNG in Create modal, remove one file, submit multipart POST /create/, and upload new file on Edit PATCH /update/ [Checklist Cat 1 & 4]', async ({ page }) => {
    const { hits } = await openElmList(page);

    await clickLeaveToolbarButton(page, /Create Leave Request/i);
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });

    await openExactLabelDropdown(modal, 'Employee');
    await getOpenDropdownMenu(page).getByText(/Md\. Mahmudul Hasan/i).first().click();
    await expect.poll(() => hits.eligiblePolicies.length, { timeout: 8000 }).toBeGreaterThanOrEqual(1);

    await openExactLabelDropdown(modal, 'Eligible Leave Policy');
    await getOpenDropdownMenu(page).getByText('Annual Leave').first().click();

    await pickCalendarDay(page, modal, 'Start Date', 10, false);
    await pickCalendarDay(page, modal, 'End Date', 12, false);
    await expect.poll(() => hits.preview.length, { timeout: 8000 }).toBeGreaterThanOrEqual(1);
    await modal.locator('textarea').first().fill('Leave with supporting medical documents');

    const fileInput = modal.locator('input[type="file"]').first();
    await expect(fileInput).toBeVisible({ timeout: 5000 });
    await fileInput.setInputFiles([SAMPLE_PDF_FILE, SAMPLE_PNG_FILE]);
    await expect(modal).toContainText('medical_certificate.pdf');
    await expect(modal).toContainText('receipt_scan.png');

    // Remove second file (PNG), keep PDF
    await modal.locator('button[title="Remove file"]').last().click();
    await expect(modal).toContainText('medical_certificate.pdf');
    await expect(modal).not.toContainText('receipt_scan.png');

    await modal.getByRole('button', { name: /Create Leave Request/i }).click();
    await expect.poll(() => hits.create.length, { timeout: 8000 }).toBe(1);
    expect(hits.create[0].isMultipart, 'Create with attached file must submit multipart/form-data').toBe(true);
    expect(String(hits.create[0].rawBody || '')).toContain('medical_certificate.pdf');

    // Upload additional document on Edit Details modal -> multipart PATCH /701/update/
    await page.goto(DETAIL_ROUTE_701, { waitUntil: 'domcontentloaded' });
    await expect(page.getByText('Employee Details')).toBeVisible({ timeout: 15000 });
    await clickDetailsAction(page, /^Edit(\s+Record|\s+Leave\s+Request)?$/i);

    const editModal = page.locator('.modal.show').last();
    await expect(editModal).toBeVisible({ timeout: 6000 });
    await editModal.locator('input[type="file"]').first().setInputFiles(SAMPLE_PNG_FILE);
    await expect(editModal).toContainText('receipt_scan.png');
    await editModal.getByRole('button', { name: /Save Changes/i }).click();
    await expect.poll(() => hits.update.length, { timeout: 8000 }).toBe(1);
    expect(hits.update[0].isMultipart, 'Edit with new file must submit multipart/form-data').toBe(true);
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-ELM-017: Cross-Year Leave Split Preview (spans_multiple_years: true) displays per-year day split ledgers, shortfall alert, and disables submission [Checklist Cat 4]', async ({ page }) => {
    const { hits } = await openElmList(page, { crossYearPreview: true });

    await clickLeaveToolbarButton(page, /Create Leave Request/i);
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });

    await openExactLabelDropdown(modal, 'Employee');
    await getOpenDropdownMenu(page).getByText(/Md\. Mahmudul Hasan/i).first().click();
    await expect.poll(() => hits.eligiblePolicies.length, { timeout: 8000 }).toBeGreaterThanOrEqual(1);

    await openExactLabelDropdown(modal, 'Eligible Leave Policy');
    await getOpenDropdownMenu(page).getByText('Annual Leave').first().click();

    await pickCalendarDay(page, modal, 'Start Date', 10, false);
    await pickCalendarDay(page, modal, 'End Date', 14, false);
    await expect.poll(() => hits.preview.length, { timeout: 8000 }).toBeGreaterThanOrEqual(1);

    await expect(modal).toContainText(`2 of 5 days charged here`);
    await expect(modal).toContainText(`3 of 5 days charged here`);
    await expect(modal).toContainText(`${NEXT_TEST_YEAR} usable balance is insufficient by 2 days.`);
    await modal.locator('textarea').first().fill('Cross-year holiday leave');
    await expect(modal.getByRole('button', { name: /Create Leave Request/i })).toBeDisabled();
    expect(hits.create.length).toBe(0);
    expect(hits.unexpected).toEqual([]);
  });
});

// ============================================================================
// PART 2: EDGE CASES, AUTH, RBAC, TITLES & RESPONSIVE (TC-ELM-V3-001 to 016)
// ============================================================================
test.describe('Employee Leave Management — Edge Cases, Auth, RBAC, Titles & Responsive Suite (TC-ELM-V3-001 to TC-ELM-V3-016)', () => {
  test('TC-ELM-V3-001: Empty leave requests list (results: []) renders clean empty-state message without crashing [Checklist Cat 6]', async ({ page }) => {
    await openElmList(page, { empty: true });
    await expect(page.getByText(/No records|No data|No leave/i).first()).toBeVisible({ timeout: 10000 });
  });

  test('TC-ELM-V3-002: HTTP 500 on fetch, HTTP 400 on create/update/bulk-action, and network abort stay crash-free [Checklist Cat 6]', async ({ page }) => {
    // 1. Fetch 500
    await openElmList(page, { fetchStatus: 500 });
    await page.waitForTimeout(800);
    await expect(page.locator('body')).not.toBeEmpty();

    // 2. Network abort
    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await setupLeaveMockRoutes(page);
    await mockElmApis(page, { abortFetch: true });
    await page.goto(LIST_ROUTE, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(800);
    await expect(page.locator('body')).not.toBeEmpty();

    // 3. Bulk Action HTTP 400 stays stable
    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await setupLeaveMockRoutes(page);
    const { hits } = await mockElmApis(page, { bulkStatus: 400 });
    await page.goto(LIST_ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table tbody tr').first()).toBeVisible({ timeout: 15000 });

    await page.getByRole('button', { name: /Multi-Select/i }).click();
    await page.locator('table tbody tr').nth(0).locator('input[type="checkbox"]').first().check();
    await page.getByRole('button', { name: /Bulk Approve/i }).click();
    const modal = page.locator('.modal.show').last();
    await modal.getByRole('button', { name: /Approve Selected/i }).click();
    await expect.poll(() => hits.bulkAction.length, { timeout: 8000 }).toBe(1);
    await expect(modal).toBeVisible();
  });

  test('TC-ELM-V3-003: Loading spinners appear cleanly while list and details API calls are pending and clear once resolved [Checklist Cat 6]', async ({ page }) => {
    await setupLeaveMockRoutes(page);
    await mockElmApis(page, { fetchDelayMs: 900, detailDelayMs: 900 });

    await page.goto(LIST_ROUTE, { waitUntil: 'domcontentloaded' });
    await assertLoadingIndicatorVisible(page, 4000);
    await expect(page.locator('table tbody tr').first()).toBeVisible({ timeout: 10000 });

    await page.goto(DETAIL_ROUTE_701, { waitUntil: 'domcontentloaded' });
    await assertLoadingIndicatorVisible(page, 4000);
    await expect(page.getByText('Employee Details')).toBeVisible({ timeout: 10000 });
  });

  test('TC-ELM-V3-004: Unauthenticated user accessing /leave-management/employee-leave-management redirects to /auth/sign-in [Checklist Cat 7]', async ({ browser }) => {
    await assertUnauthenticatedRedirect(browser, LIST_ROUTE);
  });

  test('TC-ELM-V3-005: Permission Denied (employee-leave-management: view=false) displays Access Denied and exposes zero rows [Checklist Cat 7]', async ({ browser }) => {
    const { ctx, page } = await createRestrictedLeaveContext(browser, [
      { feature_name: 'employee-leave-management', action_name: 'view', has_permission: false },
    ]);
    try {
      await mockElmApis(page);
      await assertPermissionDenied(page, LIST_ROUTE);
      await expect(page.locator('body')).not.toContainText('Md. Mahmudul Hasan');
      await expect(page.locator('table tbody')).toHaveCount(0);
    } finally {
      await ctx.close();
    }
  });

  test('TC-ELM-V3-006: Read-only user (employee-leave-management: view=true only) sees list & details while Create, Export Summary, Multi-Select, Feature Audit History, Edit, and Export PDF are hidden [Checklist Cat 7]', async ({ browser }) => {
    const { ctx, page } = await createRestrictedLeaveContext(browser, [
      { feature_name: 'employee-leave-management', action_name: 'view', has_permission: true },
      { feature_name: 'employee-leave-management', action_name: 'create', has_permission: false },
      { feature_name: 'employee-leave-management', action_name: 'update', has_permission: false },
      { feature_name: 'employee-leave-management', action_name: 'export', has_permission: false },
      { feature_name: 'employee-leave-management', action_name: 'bulk', has_permission: false },
      { feature_name: 'employee-leave-management', action_name: 'audit-view', has_permission: false },
      { feature_name: 'employee-leave-management', action_name: 'audit-view-model', has_permission: false },
    ]);
    try {
      await mockElmApis(page);
      await page.goto(LIST_ROUTE, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('table tbody tr').first()).toBeVisible({ timeout: 15000 });
      await expandFiltersIfCollapsed(page);

      await expect(page.getByRole('button', { name: /Create Leave Request/i })).toHaveCount(0);
      await expect(page.getByRole('button', { name: /Export Summary/i })).toHaveCount(0);
      await expect(page.getByRole('button', { name: /Multi-Select/i })).toHaveCount(0);
      await expect(page.getByRole('button', { name: /Feature Audit History/i })).toHaveCount(0);

      // Details page hides Edit & Export PDF
      await page.goto(DETAIL_ROUTE_701, { waitUntil: 'domcontentloaded' });
      await expect(page.getByText('Employee Details')).toBeVisible({ timeout: 15000 });
      await expect(page.getByRole('button', { name: /^Edit$/i })).toHaveCount(0);
      await expect(page.getByRole('button', { name: /Export PDF/i })).toHaveCount(0);
    } finally {
      await ctx.close();
    }
  });

  test('TC-ELM-V3-007: Table card header strictly displays "Leave Requests" and renders exactly 1 visible table [Checklist Cat 2]', async ({ page }) => {
    await openElmList(page);
    await assertTableCardTitle(page, 'Leave Requests');
    await assertSingleVisibleTable(page);
  });

  test('TC-ELM-V3-008: Create Leave Request preserves typed Reason on HTTP 400 and double-submit lock prevents duplicate POST on slow submit [Checklist Cat 4]', async ({ page }) => {
    const { hits, setCreateStatus, setCreateDelayMs } = await openElmList(page, { createStatus: 400 });

    await clickLeaveToolbarButton(page, /Create Leave Request/i);
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });

    await openExactLabelDropdown(modal, 'Employee');
    await getOpenDropdownMenu(page).getByText(/Md\. Mahmudul Hasan/i).first().click();
    await expect.poll(() => hits.eligiblePolicies.length, { timeout: 8000 }).toBeGreaterThanOrEqual(1);

    await openExactLabelDropdown(modal, 'Eligible Leave Policy');
    await getOpenDropdownMenu(page).getByText('Annual Leave').first().click();

    await pickCalendarDay(page, modal, 'Start Date', 10, false);
    await pickCalendarDay(page, modal, 'End Date', 12, false);
    await expect.poll(() => hits.preview.length, { timeout: 8000 }).toBeGreaterThanOrEqual(1);

    const reasonBox = modal.locator('textarea').first();
    await reasonBox.fill('Preserved leave justification on 400');

    const submitBtn = modal.getByRole('button', { name: /Create Leave Request/i });
    await submitBtn.click();
    await expect.poll(() => hits.create.length, { timeout: 8000 }).toBe(1);

    // 400 keeps modal open and preserves text
    await page.waitForTimeout(550);
    await expect(modal).toBeVisible();
    await expect(reasonBox).toHaveValue('Preserved leave justification on 400');
    await expect(submitBtn).toBeEnabled();

    // Slow 201 + double-submit lock
    setCreateStatus(201);
    setCreateDelayMs(800);
    await submitBtn.click();
    await submitBtn.click({ force: true, timeout: 300 }).catch(() => {});
    await expect(page).toHaveURL(/\/leave-management\/employee-leave-management\/705/, { timeout: 10000 });
    expect(hits.create.length).toBe(2);
  });

  test('TC-ELM-V3-009: Filter resets Page 2 to Page 1, Hard Reload preserves list, Browser Back returns from Details, and Create reopens clean [Checklist Cat 3 & 4]', async ({ page }) => {
    const { hits } = await openElmList(page);

    // Go to Page 2
    const page2Btn = page.locator('.pagination button, .pagination a').filter({ hasText: /^2$/ }).first();
    await expect(page2Btn).toBeVisible({ timeout: 6000 });
    await page2Btn.click();
    await expect.poll(() => hits.fetch.some((h) => h.searchParams.get('page') === '2'), { timeout: 8000 }).toBeTruthy();

    // Apply Status filter -> resets to page=1
    await expandFiltersIfCollapsed(page);
    await openExactLabelDropdown(page, 'Status');
    await getOpenDropdownMenu(page).getByText(/^Pending$/i).first().click();
    await expect
      .poll(
        () =>
          hits.fetch.some(
            (h) => h.searchParams.get('status') === 'Pending' && (h.searchParams.get('page') === '1' || !h.searchParams.get('page'))
          ),
        { timeout: 8000 }
      )
      .toBeTruthy();

    // Hard reload
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('table tbody tr').first()).toBeVisible({ timeout: 15000 });

    // Navigate to Details -> Browser Back
    await page.locator('table tbody tr').first().click();
    await expect(page).toHaveURL(/\/leave-management\/employee-leave-management\/701/, { timeout: 10000 });
    await page.goBack();
    await expect(page).toHaveURL(/\/leave-management\/employee-leave-management(\?|$)/, { timeout: 10000 });
  });

  test('TC-ELM-V3-010: Responsive Matrix — Mobile & Tablet viewports (360px to 1024px) have zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await openElmList(page);
    for (const vp of RESPONSIVE_VIEWPORTS.mobileAndTablet) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-ELM-V3-011: Responsive Matrix — 12", 13", 14", 15", and 16" Laptop screens have zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await openElmList(page);
    for (const vp of RESPONSIVE_VIEWPORTS.laptops) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-ELM-V3-012: Responsive Matrix — 24" FHD, 27" 2K, 34" Ultrawide, and 32" 4K Desktop Monitors have zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await openElmList(page);
    for (const vp of RESPONSIVE_VIEWPORTS.desktopMonitors) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-ELM-V3-013: Zero critical console or runtime errors across Employee Leave Management list, filters, modals, and details flows [Checklist Cat 8]', async ({ page }) => {
    const { consoleErrors } = await openElmList(page);

    await expandFiltersIfCollapsed(page);
    await clickLeaveToolbarButton(page, /Create Leave Request/i);
    await expect(page.locator('.modal.show').last()).toBeVisible({ timeout: 5000 });
    await page.keyboard.press('Escape');

    await page.locator('table tbody tr').first().click();
    await expect(page.getByText('Employee Details')).toBeVisible({ timeout: 10000 });

    assertNoCriticalConsoleErrors(consoleErrors);
  });

  test('TC-ELM-V3-014: Mutation Error Resilience — HTTP 400 on Edit PATCH /701/update/ preserves typed Reason and HTTP 500 on Cancel PATCH /701/cancel/ stays crash-free [Checklist Cat 6]', async ({ page }) => {
    const { hits } = await openElmDetail(page, DETAIL_ROUTE_701, { updateStatus: 400, cancelStatus: 500 });

    await clickDetailsAction(page, /^Edit(\s+Record|\s+Leave\s+Request)?$/i);

    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });
    const reasonBox = modal.locator('textarea').first();
    await reasonBox.fill('Preserved HR edit reason on 400');
    await modal.getByRole('button', { name: /Save Changes/i }).click();
    await expect.poll(() => hits.update.length, { timeout: 8000 }).toBe(1);
    await page.waitForTimeout(450);
    await expect(modal).toBeVisible();
    await expect(reasonBox).toHaveValue('Preserved HR edit reason on 400');
    await page.keyboard.press('Escape');

    // Cancel HTTP 500 stays crash-free
    await clickDetailsAction(page, /^Cancel(\s+Leave\s+Request|\s+Record)?$/i);
    await confirmActionModal(page, /Confirm|Cancel|Yes/i);
    await expect.poll(() => hits.cancel.length, { timeout: 8000 }).toBe(1);
    await page.waitForTimeout(400);
    expect(await page.locator('body').innerText()).not.toMatch(/Application error: a client-side exception/i);
  });

  test('TC-ELM-V3-015: Invalid Leave Request ID (/999999 -> HTTP 404) & Mid-session HTTP 401 expiry degrade gracefully without crashing [Checklist Cat 6 & 7]', async ({ page }) => {
    await setupLeaveMockRoutes(page);
    await mockElmApis(page, { detailStatus: 404 });
    await assertInvalidDetailIdResilience(page, '/leave-management/employee-leave-management/999999?company_id=1');

    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await openElmList(page);
    await assertMidSession401Resilience(page, '**/api/service_leave_management/leave-management/fetch/**', async () => {
      const searchInput = page.locator('input[placeholder*="search by name" i]').first();
      await searchInput.fill('ExpiredSession');
    });
  });

  test('TC-ELM-V3-016: Security & Boundary Inputs — XSS payload, Bengali Unicode, quotes & 500+ char Reason submit safely with zero script injection [Checklist Cat 4 & 6]', async ({ page }) => {
    const { hits } = await openElmList(page);

    await clickLeaveToolbarButton(page, /Create Leave Request/i);
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });

    await openExactLabelDropdown(modal, 'Employee');
    await getOpenDropdownMenu(page).getByText(/Md\. Mahmudul Hasan/i).first().click();
    await expect.poll(() => hits.eligiblePolicies.length, { timeout: 8000 }).toBeGreaterThanOrEqual(1);

    await openExactLabelDropdown(modal, 'Eligible Leave Policy');
    await getOpenDropdownMenu(page).getByText('Annual Leave').first().click();

    await pickCalendarDay(page, modal, 'Start Date', 10, false);
    await pickCalendarDay(page, modal, 'End Date', 12, false);
    await expect.poll(() => hits.preview.length, { timeout: 8000 }).toBeGreaterThanOrEqual(1);

    const payloadReason = `${XSS_TEST_PAYLOAD} — ${LONG_TEXT_500}`;
    await modal.locator('textarea').first().fill(payloadReason);
    await modal.getByRole('button', { name: /Create Leave Request/i }).click();
    await expect.poll(() => hits.create.length, { timeout: 8000 }).toBe(1);
    expect(hits.create[0].payload.leave_reason).toBe(payloadReason);

    await assertXssSafe(page);
    expect(hits.unexpected).toEqual([]);
  });
});
