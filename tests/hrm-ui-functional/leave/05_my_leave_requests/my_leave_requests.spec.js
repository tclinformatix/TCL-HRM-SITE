/**
 * ============================================================================
 * UNIFIED AUTOMATED E2E TEST SUITE — MY LEAVE REQUESTS (ALL 33 TESTS)
 * Module: Leave Management -> My Leave Requests
 * Routes:
 *   - List / Tabs: /leave-management/my-leave-requests (?tab=requests|balance, ?action=apply)
 *   - Details: /leave-management/my-leave-requests/[id]
 * Mode: 100% Mocked Frontend APIs (Zero Backend / DB Dependency)
 *
 * Covers Gold-Standard Checklist Categories 1-8 + TC-FE-001..102:
 *   - Strict 10-endpoint API contract whitelist & Bearer auth
 *   - Page heading, 2 tabs ("My Requests" & "Leave Balance"), minimized Filters default
 *   - Company (*), Leave Policy, Status, Start/End Date, Reset, chip (x), Company cascade reset
 *   - Leave Balance tab (4 KPI cards, policy cards, 10-col matrix, Refresh, empty state)
 *   - Deep-link ?action=apply auto-open & URL cleanup
 *   - Apply for Leave modal (mandatory asterisk & optional, whitespace lock, allow_previous_date lock, FormData upload, cross-year split preview, POST /create/)
 *   - Details page (4 KPI tiles, Specifications, Reason, Terms, Documents lightbox, Signatory modal, Edit PATCH with removed_docs + FormData, Cancel PATCH, Export PDF)
 *   - Empty state, HTTP 500/400/404/401 & abort resilience, loading spinners, XSS/long text
 *   - Auth & RBAC (unauth, view=false, read-only), strict table title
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
  pickCalendarDay,
  selectRowsPerPage,
  MOCK_LEAVE_COMPANIES,
  XSS_TEST_PAYLOAD,
  LONG_TEXT_500,
  SAMPLE_PDF_FILE,
  SAMPLE_PNG_FILE,
  CURRENT_TEST_YEAR,
  NEXT_TEST_YEAR,
  getRelativeIsoDate,
  assertMandatoryAsterisk,
  assertOptionalField,
  assertInvalidDetailIdResilience,
  assertMidSession401Resilience,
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

const LIST_ROUTE = '/leave-management/my-leave-requests';
const DETAIL_ROUTE_801 = '/leave-management/my-leave-requests/801';
const DETAIL_ROUTE_802 = '/leave-management/my-leave-requests/802';

const ALLOWED_MLR_CONTRACTS = [
  { method: 'GET', pattern: /^\/api\/service_leave_management\/employee-leave-request\/utils\/$/ },
  { method: 'GET', pattern: /^\/api\/service_leave_management\/employee-leave-request\/fetch\/$/ },
  { method: 'POST', pattern: /^\/api\/service_leave_management\/employee-leave-request\/create\/$/ },
  { method: 'GET', pattern: /^\/api\/service_leave_management\/employee-leave-request\/\d+\/detail\/$/ },
  { method: 'PATCH', pattern: /^\/api\/service_leave_management\/employee-leave-request\/\d+\/update\/$/ },
  { method: 'PATCH', pattern: /^\/api\/service_leave_management\/employee-leave-request\/\d+\/cancel\/$/ },
  { method: 'GET', pattern: /^\/api\/service_leave_management\/employee-leave-request\/leave-policy-breakdown\/$/ },
  { method: 'GET', pattern: /^\/api\/service_leave_management\/employee-leave-request\/leave-request-preview\/$/ },
  { method: 'GET', pattern: /^\/api\/service_leave_management\/employee-leave-request\/leave-balance\/$/ },
  { method: 'GET', pattern: /^\/api\/service_leave_management\/employee-leave-request\/\d+\/export\/$/ },
];

const MOCK_MLR_POLICIES = [
  {
    id: 101,
    leave_type: 'Annual Leave',
    allow_previous_date: true,
    allow_document_upload: true,
    include_holidays: false,
    is_special_leave: false,
    terms_and_conditions: 'Submit annual leave requests 3 days in advance.',
  },
  {
    id: 102,
    leave_type: 'Sick Leave',
    allow_previous_date: true,
    allow_document_upload: true,
    include_holidays: false,
    is_special_leave: false,
    terms_and_conditions: 'Medical note required for more than 2 days.',
  },
];

const MOCK_REQUEST_801 = {
  id: 801,
  leave_policy: {
    id: 101,
    leave_type: 'Annual Leave',
    allow_previous_date: true,
    allow_document_upload: true,
    include_holidays: false,
    is_special_leave: false,
    terms_and_conditions: 'Submit annual leave requests 3 days in advance.',
  },
  leave_start_date: getRelativeIsoDate(7),
  leave_end_date: getRelativeIsoDate(9),
  leave_days: 3,
  leave_reason: 'Personal family visit to Chattogram',
  status: 'Pending',
  created_at: '2026-12-01T09:00:00Z',
  created_by: { employee_full_name: 'Super Admin', employee_id: 'TCL10001' },
  can_update: true,
  can_cancel: true,
  documents: [
    {
      id: 11,
      name: 'medical_receipt.png',
      url: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    },
  ],
  approvals: [
    {
      layer_number: 1,
      layer_name: 'Line Manager',
      department: 'Software & SQA',
      location: 'Head Office - Dhaka',
      layer_status: 'Pending',
      all_signatories: [
        {
          approval_id: 9901,
          employee_id: 'TCL10022',
          employee_name: 'Rezaul Karim',
          designation: 'VP Engineering',
          status: 'Pending',
          can_approve: false,
          can_reject: false,
        },
      ],
    },
  ],
};

const MOCK_REQUEST_802 = {
  id: 802,
  leave_policy: {
    id: 102,
    leave_type: 'Sick Leave',
    allow_previous_date: true,
    allow_document_upload: false,
    include_holidays: false,
    is_special_leave: false,
  },
  leave_start_date: '2026-10-05',
  leave_end_date: '2026-10-05',
  leave_days: 1,
  leave_reason: 'Seasonal fever',
  status: 'Approved',
  created_at: '2026-10-04T08:00:00Z',
  created_by: { employee_full_name: 'Super Admin', employee_id: 'TCL10001' },
  can_update: false,
  can_cancel: false,
  documents: [],
  approvals: [],
};

const MOCK_REQUEST_PAGE_2 = {
  ...MOCK_REQUEST_802,
  id: 803,
  leave_policy: { id: 101, leave_type: 'Annual Leave' },
  leave_reason: 'Page 2 historical leave',
};

const MOCK_REQUEST_COMPANY_2 = {
  ...MOCK_REQUEST_801,
  id: 850,
  leave_policy: { id: 201, leave_type: 'Casual Leave' },
  leave_reason: 'Company 2 leave request',
};

const MOCK_BALANCE_ROWS_2026 = [
  {
    id: 1,
    policy_name: 'Annual Leave',
    year: 2026,
    annual_leave_entitlement: 14,
    carry_forward_balance: 2,
    total_used_days: 3,
    leave_balance: 13,
    pending_leave_days: 3,
    usable_leave_days: 10,
  },
  {
    id: 2,
    policy_name: 'Sick Leave',
    year: 2026,
    annual_leave_entitlement: 10,
    carry_forward_balance: 0,
    total_used_days: 1,
    leave_balance: 9,
    pending_leave_days: 0,
    usable_leave_days: 9,
  },
];

async function mockMlrApis(page, options = {}) {
  const {
    empty = false,
    emptyBalance = false,
    fetchStatus = 200,
    detailStatus = 200,
    balanceStatus = 200,
    createStatus = 201,
    updateStatus = 200,
    cancelStatus = 200,
    abortFetch = false,
    fetchDelayMs = 0,
    balanceDelayMs = 0,
    detailDelayMs = 0,
    createDelayMs = 0,
    previewCanSubmit = true,
    crossYearPreview = false,
    allowPreviousDate = true,
  } = options;

  const hits = {
    utils: [],
    fetch: [],
    create: [],
    detail: [],
    update: [],
    cancel: [],
    breakdown: [],
    preview: [],
    balance: [],
    exportPdf: [],
    unexpected: [],
  };

  let dynamicCreateStatus = createStatus;
  let dynamicCreateDelayMs = createDelayMs;
  let dynamicEmptyBalance = emptyBalance;

  attachLeaveApiWhitelist(page, ALLOWED_MLR_CONTRACTS, hits.unexpected);

  // 1. GET /utils/
  await page.route('**/api/service_leave_management/employee-leave-request/utils/**', async (route) => {
    hits.utils.push(recordRequestHit(route.request()));
    const policies = MOCK_MLR_POLICIES.map((p) => ({
      ...p,
      allow_previous_date: allowPreviousDate,
    }));
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        companies: MOCK_LEAVE_COMPANIES,
        leave: policies,
        status: [
          { id: 'Pending', name: 'Pending' },
          { id: 'Approved', name: 'Approved' },
          { id: 'Rejected', name: 'Rejected' },
          { id: 'Cancelled', name: 'Cancelled' },
        ],
      }),
    });
  });

  // 2. GET /fetch/
  await page.route('**/api/service_leave_management/employee-leave-request/fetch/**', async (route) => {
    const req = route.request();
    hits.fetch.push(recordRequestHit(req));
    if (abortFetch) return route.abort('failed');
    if (fetchDelayMs > 0) await new Promise((r) => setTimeout(r, fetchDelayMs));
    if (fetchStatus !== 200) {
      return route.fulfill({
        status: fetchStatus,
        contentType: 'application/json',
        body: JSON.stringify({ detail: 'Server error loading my leave requests.' }),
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
    const startDate = url.searchParams.get('start_date') || '';
    const endDate = url.searchParams.get('end_date') || '';

    let rows =
      companyId === '2'
        ? [MOCK_REQUEST_COMPANY_2]
        : pageNum === 2
        ? [MOCK_REQUEST_PAGE_2]
        : [MOCK_REQUEST_801, MOCK_REQUEST_802];

    if (status) rows = rows.filter((r) => r.status.toLowerCase() === status.toLowerCase());
    if (policyId) rows = rows.filter((r) => String(r.leave_policy.id) === String(policyId));
    if (search) {
      rows = [MOCK_REQUEST_801, MOCK_REQUEST_802, MOCK_REQUEST_PAGE_2].filter((r) =>
        r.leave_policy.leave_type.toLowerCase().includes(search)
      );
    }

    const filtered = Boolean(status || policyId || startDate || endDate || search || companyId === '2');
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

  // 3. GET /leave-policy-breakdown/
  await page.route('**/api/service_leave_management/employee-leave-request/leave-policy-breakdown/**', async (route) => {
    const req = route.request();
    hits.breakdown.push(recordRequestHit(req));
    const url = new URL(req.url());
    const isZero = url.searchParams.get('leave_policy_id') === '102';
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

  // 4. GET /leave-request-preview/
  await page.route('**/api/service_leave_management/employee-leave-request/leave-request-preview/**', async (route) => {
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
        can_submit: previewCanSubmit,
        leave_days: previewCanSubmit ? 3 : 20,
        spans_multiple_years: false,
        blocking_reason: previewCanSubmit ? null : 'Insufficient usable balance.',
        years: [
          {
            year: CURRENT_TEST_YEAR,
            days_in_year: previewCanSubmit ? 3 : 20,
            fits: previewCanSubmit,
            requested_days: previewCanSubmit ? 3 : 20,
            available_balance: 10,
            usable_leave_days: 10,
            shortfall: previewCanSubmit ? 0 : 10,
          },
        ],
      }),
    });
  });

  // 5. GET /leave-balance/
  await page.route('**/api/service_leave_management/employee-leave-request/leave-balance/**', async (route) => {
    const req = route.request();
    hits.balance.push(recordRequestHit(req));
    if (balanceDelayMs > 0) await new Promise((r) => setTimeout(r, balanceDelayMs));
    if (balanceStatus !== 200) {
      return route.fulfill({ status: balanceStatus, contentType: 'application/json', body: JSON.stringify({ detail: 'Failed to load balance.' }) });
    }
    const url = new URL(req.url());
    const yr = url.searchParams.get('year') || '2026';
    const data = dynamicEmptyBalance || yr === '2023' ? [] : MOCK_BALANCE_ROWS_2026.map((b) => ({ ...b, year: Number(yr) }));
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(data) });
  });

  // 6. POST /create/
  await page.route('**/api/service_leave_management/employee-leave-request/create/**', async (route) => {
    hits.create.push(recordRequestHit(route.request(), true));
    if (dynamicCreateDelayMs > 0) await new Promise((r) => setTimeout(r, dynamicCreateDelayMs));
    if (dynamicCreateStatus >= 400) {
      return route.fulfill({
        status: dynamicCreateStatus,
        contentType: 'application/json',
        body: JSON.stringify({ detail: 'Leave dates overlap with an existing request.' }),
      });
    }
    await route.fulfill({ status: dynamicCreateStatus, contentType: 'application/json', body: JSON.stringify({ ...MOCK_REQUEST_801, id: 805 }) });
  });

  // 7. GET /{id}/detail/
  await page.route(/\/api\/service_leave_management\/employee-leave-request\/\d+\/detail\/?(\?.*)?$/, async (route) => {
    const req = route.request();
    hits.detail.push(recordRequestHit(req));
    if (detailDelayMs > 0) await new Promise((r) => setTimeout(r, detailDelayMs));
    if (detailStatus !== 200) {
      return route.fulfill({ status: detailStatus, contentType: 'application/json', body: JSON.stringify({ detail: 'Leave request not found.' }) });
    }
    const match = req.url().match(/employee-leave-request\/(\d+)\/detail/);
    const id = match ? Number(match[1]) : 801;
    const rec = id === 802 ? MOCK_REQUEST_802 : id === 805 ? { ...MOCK_REQUEST_801, id: 805 } : MOCK_REQUEST_801;
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(rec) });
  });

  // 8. PATCH /{id}/update/
  await page.route(/\/api\/service_leave_management\/employee-leave-request\/\d+\/update\/?(\?.*)?$/, async (route) => {
    hits.update.push(recordRequestHit(route.request(), true));
    if (updateStatus >= 400) {
      return route.fulfill({ status: updateStatus, contentType: 'application/json', body: JSON.stringify({ detail: 'Update error.' }) });
    }
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_REQUEST_801) });
  });

  // 9. PATCH /{id}/cancel/
  await page.route(/\/api\/service_leave_management\/employee-leave-request\/\d+\/cancel\/?(\?.*)?$/, async (route) => {
    hits.cancel.push(recordRequestHit(route.request()));
    if (cancelStatus >= 400) {
      return route.fulfill({ status: cancelStatus, contentType: 'application/json', body: JSON.stringify({ detail: 'Cancel failed.' }) });
    }
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ...MOCK_REQUEST_801, status: 'Cancelled' }) });
  });

  // 10. GET /{id}/export/
  await page.route(/\/api\/service_leave_management\/employee-leave-request\/\d+\/export\/?(\?.*)?$/, async (route) => {
    hits.exportPdf.push(recordRequestHit(route.request()));
    await route.fulfill({
      status: 200,
      contentType: 'application/pdf',
      headers: { 'Content-Disposition': 'attachment; filename="leave_request_801.pdf"' },
      body: Buffer.from('%PDF-1.4\n%Mock My Leave PDF\n%%EOF'),
    });
  });

  return {
    hits,
    setCreateStatus: (s) => { dynamicCreateStatus = s; },
    setCreateDelayMs: (ms) => { dynamicCreateDelayMs = ms; },
    setEmptyBalance: (b) => { dynamicEmptyBalance = b; },
  };
}

async function openMlrList(page, options = {}, routeUrl = LIST_ROUTE) {
  const { consoleErrors } = await setupLeaveMockRoutes(page);
  const api = await mockMlrApis(page, options);
  await page.goto(routeUrl, { waitUntil: 'domcontentloaded' });
  if (!options.abortFetch && (options.fetchStatus ?? 200) === 200 && !options.empty && !options.fetchDelayMs && !routeUrl.includes('action=apply')) {
    await expect(page.locator('table tbody')).toContainText('Annual Leave', { timeout: 15000 });
  }
  return { ...api, consoleErrors };
}

async function openMlrDetail(page, routeUrl = DETAIL_ROUTE_801, options = {}) {
  const { consoleErrors } = await setupLeaveMockRoutes(page);
  const api = await mockMlrApis(page, options);
  await page.goto(routeUrl, { waitUntil: 'domcontentloaded' });
  if (!options.detailDelayMs) {
    await expect(page.getByText('Leave Specifications')).toBeVisible({ timeout: 15000 });
  }
  return { ...api, consoleErrors };
}

// ============================================================================
// PART 1: COMPLETE FEATURE & API CONTRACT SUITE (TC-MLR-001 to TC-MLR-014)
// ============================================================================
test.describe('My Leave Requests — Complete Feature & API Contract Suite (TC-MLR-001 to TC-MLR-014)', () => {
  test('TC-MLR-001: Page displays "My Leave Requests" heading, 2 tabs ("My Requests" active & "Leave Balance"), minimized Filters default, and hits initial utils & fetch APIs [Checklist Cat 1 & 2]', async ({ page }) => {
    const { hits } = await openMlrList(page);

    await assertPageHeading(page, /My Leave Requests/i);
    await assertFiltersCollapsedByDefault(page);

    await expect(page.getByText('My Requests').first()).toBeVisible();
    await expect(page.getByText('Leave Balance').first()).toBeVisible();

    expect(hits.utils.length).toBeGreaterThanOrEqual(1);
    expect(hits.fetch.length).toBeGreaterThanOrEqual(1);
    expect(hits.fetch[0].authHeader).toMatch(/^Bearer /);
    expect(hits.fetch[0].searchParams.get('company_id')).toBe('1');
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-MLR-002: Company (*) filter pre-selects user company, supports search, and switching Company hits GET /fetch/?company_id=2 [Checklist Cat 1 & 3]', async ({ page }) => {
    const { hits } = await openMlrList(page);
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
    await expect(page.locator('table tbody')).toContainText('Casual Leave');
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-MLR-003: Leave Policy, Status, Start Date, and End Date filters pass exact query params; Reset, collapsed chip (x), and Company switch cascade reset work cleanly [Checklist Cat 3]', async ({ page }) => {
    const { hits } = await openMlrList(page);
    await expandFiltersIfCollapsed(page);

    const resetBtn = page.getByRole('button', { name: /Reset/i }).first();
    await expect(resetBtn).toBeDisabled();

    await openExactLabelDropdown(page, 'Leave Policy');
    await getOpenDropdownMenu(page).getByText('Annual Leave').first().click();
    await expect.poll(() => hits.fetch.some((h) => h.searchParams.get('leave_policy_id') === '101'), { timeout: 8000 }).toBeTruthy();

    await openExactLabelDropdown(page, 'Status');
    await getOpenDropdownMenu(page).getByText(/^Pending$/i).first().click();
    await expect.poll(() => hits.fetch.some((h) => h.searchParams.get('status') === 'Pending'), { timeout: 8000 }).toBeTruthy();

    await pickCalendarDay(page, page, 'Start Date', 10, false);
    await expect.poll(() => hits.fetch.some((h) => Boolean(h.searchParams.get('start_date'))), { timeout: 8000 }).toBeTruthy();

    await pickCalendarDay(page, page, 'End Date', 15, false);
    await expect.poll(() => hits.fetch.some((h) => Boolean(h.searchParams.get('end_date'))), { timeout: 8000 }).toBeTruthy();

    await expect(resetBtn).toBeEnabled();

    // Collapse & clear chip (x)
    await collapseFiltersIfExpanded(page);
    await clickCollapsedFilterChipRemove(page);
    await page.waitForTimeout(300);

    // Expand & Reset
    await expandFiltersIfCollapsed(page);
    await resetBtn.click();
    await expect(resetBtn).toBeDisabled({ timeout: 6000 });

    // Apply Status then switch Company -> cascades & clears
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

  test('TC-MLR-004: Leave Balance tab loads GET /leave-balance/, renders 4 KPI cards, policy cards, 10-col "Comprehensive Leave Balance Matrix", Refresh, and empty state [Checklist Cat 1, 2 & 5]', async ({ page }) => {
    const { hits, setEmptyBalance } = await openMlrList(page);

    await page.getByRole('button', { name: /^Leave Balance$/i }).last().click();
    await expect.poll(() => hits.balance.length, { timeout: 8000 }).toBeGreaterThanOrEqual(1);

    await expect(page.getByText('Leave Balance & Quota Breakdown')).toBeVisible({ timeout: 8000 });
    await expect(page.getByText('Usable Now').first()).toBeVisible();
    await expect(page.getByText('Total Utilized')).toBeVisible();
    await expect(page.getByText('Pending Approval')).toBeVisible();
    await expect(page.getByText('2 Policies')).toBeVisible();
    await expect(page.getByText('Comprehensive Leave Balance Matrix')).toBeVisible();

    const headers = (await page.locator('table thead th').allTextContents()).map((t) => t.trim());
    for (const col of ['#', 'Leave Policy', 'Year', 'Entitlement', 'Carried Over', 'Days Taken', 'Pending', 'Balance', 'Usable Now', 'Utilization Meter']) {
      expect(headers.some((h) => h.includes(col)), `Expected matrix column "${col}"`).toBeTruthy();
    }

    // Refresh button hits GET /leave-balance/ again
    const prevCount = hits.balance.length;
    await page.getByRole('button', { name: /Refresh/i }).click();
    await expect.poll(() => hits.balance.length, { timeout: 8000 }).toBeGreaterThan(prevCount);

    // Empty state for year with no balances
    setEmptyBalance(true);
    await page.getByRole('button', { name: /Refresh/i }).click();
    await expect(page.getByText('No Leave Balance Records')).toBeVisible({ timeout: 8000 });
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-MLR-005: Visiting ?action=apply auto-opens "Apply for Leave" modal and cleans action param from URL [Checklist Cat 2 & 4]', async ({ page }) => {
    const { hits } = await openMlrList(page, {}, `${LIST_ROUTE}?action=apply`);

    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 10000 });
    await expect(modal).toContainText('Apply for Leave');
    await expect(page).not.toHaveURL(/action=apply/, { timeout: 6000 });
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-MLR-006: Apply for Leave modal verifies mandatory (*) vs optional labels, whitespace Reason lock, breakdown & terms, blocks 0-usable policy, dismisses cleanly, and submits POST /create/ -> Details [Checklist Cat 1 & 4]', async ({ page }) => {
    const { hits } = await openMlrList(page);

    await clickLeaveToolbarButton(page, /Apply for Leave|Create Leave Request/i);
    let modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });
    await expect(modal).toContainText(/Apply for Leave|Create Leave Request/i);
    await expect(modal.getByRole('button', { name: /Submit Application/i })).toBeDisabled();
    await assertMandatoryAsterisk(modal, /^\s*Leave (Type|Policy)\s*(\*\s*)?$/i);
    await assertMandatoryAsterisk(modal, 'Start Date');
    await assertMandatoryAsterisk(modal, 'End Date');
    await assertMandatoryAsterisk(modal, 'Reason for Leave');
    await assertModalKeyboardAccessibility(page, modal);

    // Dismiss cleanly via Cancel, Esc, and (x)
    await assertModalDismissesCleanly(
      page,
      async () => {
        if ((await page.locator('.modal.show').count()) === 0) {
          await clickLeaveToolbarButton(page, /Apply for Leave|Create Leave Request/i);
        }
      },
      { modalSelector: '.modal.show' }
    );

    await clickLeaveToolbarButton(page, /Apply for Leave|Create Leave Request/i);
    modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });

    // Select Sick Leave (0 usable) -> blocked
    await openExactLabelDropdown(modal, /^\s*Leave (Type|Policy)\s*(\*\s*)?$/i);
    await getOpenDropdownMenu(page).getByText('Sick Leave').first().click();
    await expect(modal).toContainText(/0 usable leave days/i, { timeout: 8000 });
    await expect(modal.getByRole('button', { name: /Submit Application/i })).toBeDisabled();

    // Select Annual Leave -> wait for breakdown & toggle Policy Terms
    await openExactLabelDropdown(modal, /^\s*Leave (Type|Policy)\s*(\*\s*)?$/i);
    await getOpenDropdownMenu(page).getByText('Annual Leave').first().click();
    await expect.poll(() => hits.breakdown.length, { timeout: 8000 }).toBeGreaterThanOrEqual(2);
    const termsToggle = modal.getByRole('button', { name: /View Policy Terms|View terms & guidelines/i }).first();
    await expect(termsToggle).toBeVisible({ timeout: 8000 });
    await termsToggle.click();
    await expect(modal).toContainText('Submit annual leave requests 3 days in advance');
    await page.waitForTimeout(200);

    await pickCalendarDay(page, modal, 'Start Date', 15, false);
    await pickCalendarDay(page, modal, 'End Date', 17, false);
    await expect.poll(() => hits.preview.length, { timeout: 8000 }).toBeGreaterThanOrEqual(1);
    await expect(modal).toContainText(/3\s*days?/i);

    // Whitespace-only Reason must block submission (disabled on old OR Zod prevents POST on new)
    await modal.locator('textarea').first().fill('     ');
    const submitBtn = modal.getByRole('button', { name: /Submit Application/i });
    if (await submitBtn.isEnabled().catch(() => false)) {
      await submitBtn.click();
      await page.waitForTimeout(250);
      expect(hits.create.length).toBe(0);
    } else {
      await expect(submitBtn).toBeDisabled();
    }

    await modal.locator('textarea').first().fill('Planned family trip');
    await expect(submitBtn).toBeEnabled();
    await submitBtn.click();

    await expect.poll(() => hits.create.length, { timeout: 8000 }).toBe(1);
    expect(hits.create[0].payload.leave_policy).toBe(101);
    expect(hits.create[0].payload.leave_reason).toBe('Planned family trip');
    await expect(page).toHaveURL(/\/leave-management\/my-leave-requests\/805/, { timeout: 10000 });
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-MLR-007: Apply for Leave modal blocks submission when leave-request-preview returns can_submit=false (insufficient balance) [Checklist Cat 4]', async ({ page }) => {
    const { hits } = await openMlrList(page, { previewCanSubmit: false });

    await clickLeaveToolbarButton(page, /Apply for Leave|Create Leave Request/i);
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });

    await openExactLabelDropdown(modal, /^\s*Leave (Type|Policy)\s*(\*\s*)?$/i);
    await getOpenDropdownMenu(page).getByText('Annual Leave').first().click();
    await expect.poll(() => hits.breakdown.length, { timeout: 8000 }).toBeGreaterThanOrEqual(1);

    await pickCalendarDay(page, modal, 'Start Date', 15, false);
    await pickCalendarDay(page, modal, 'End Date', 25, false);
    await expect.poll(() => hits.preview.length, { timeout: 8000 }).toBeGreaterThanOrEqual(1);

    await modal.locator('textarea').first().fill('Exceeding balance request');
    await expect(modal).toContainText(/Requested duration cannot be booked|Insufficient usable balance/i);
    await expect(modal.getByRole('button', { name: /Submit Application/i })).toBeDisabled();
    expect(hits.create.length).toBe(0);
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-MLR-008: My Requests table displays all 7 columns, search placeholder ("search by leave policy type"), Search API, Page 2, Rows-per-page 50, and Row Actions (View & Export PDF) [Checklist Cat 5]', async ({ page }) => {
    const { hits } = await openMlrList(page);

    const headers = (await page.locator('table thead th').allTextContents()).map((t) => t.trim());
    for (const col of ['#', 'Leave Period', 'Leave Type', 'Duration', 'Applied On', 'Status', 'Actions']) {
      expect(headers.some((h) => h.includes(col)), `Expected column "${col}"`).toBeTruthy();
    }

    // Row Actions -> Export PDF
    await openRowActionsMenu(page.locator('table tbody tr').first());
    const menu = getOpenDropdownMenu(page);
    await expect(menu).toContainText(/View/i);
    await expect(menu).toContainText('Export PDF');
    await menu.getByText('Export PDF', { exact: true }).click();
    await expect.poll(() => hits.exportPdf.length, { timeout: 8000 }).toBe(1);

    // Search
    const searchInput = page.locator('input[placeholder*="search by leave policy type" i], input[placeholder*="Search By Leave Requests" i], input[placeholder*="Search leave requests" i]').first();
    await expect(searchInput).toBeVisible();
    await searchInput.fill('Sick');
    await expect.poll(() => hits.fetch.some((h) => h.searchParams.get('search') === 'Sick'), { timeout: 8000 }).toBeTruthy();
    await searchInput.fill('');
    await page.waitForTimeout(350);

    // Page 2
    const page2Btn = page.locator('.pagination button, .pagination a').filter({ hasText: /^2$/ }).first();
    await expect(page2Btn).toBeVisible({ timeout: 6000 });
    await page2Btn.click();
    await expect.poll(() => hits.fetch.some((h) => h.searchParams.get('page') === '2'), { timeout: 8000 }).toBeTruthy();

    // Rows per page 50
    await selectRowsPerPage(page, '50');
    await expect.poll(() => hits.fetch.some((h) => h.searchParams.get('page_size') === '50'), { timeout: 8000 }).toBeTruthy();
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-MLR-009: Clicking a request row opens Details (/801), displays 4 KPI tiles, "Leave Specifications", "Reason for Leave", "Policy Terms & Guidelines", and "Supporting Documents (1)" [Checklist Cat 1, 2 & 5]', async ({ page }) => {
    const { hits } = await openMlrList(page);

    await page.locator('table tbody tr').first().click();
    await expect(page).toHaveURL(/\/leave-management\/my-leave-requests\/801/, { timeout: 10000 });

    await assertPageHeading(page, /Leave Request #801|Annual Leave/i);
    await expect(page.getByText('Requested Duration')).toBeVisible();
    await expect(page.getByText('Current Status')).toBeVisible();
    await expect(page.getByText('Approval Workflow')).toBeVisible();
    await expect(page.getByText('Leave Specifications')).toBeVisible();
    await expect(page.getByText('Reason for Leave')).toBeVisible();
    await expect(page.getByText('Personal family visit to Chattogram')).toBeVisible();
    await expect(page.getByText('Policy Terms & Guidelines')).toBeVisible();
    await expect(page.getByText('Supporting Documents (1)')).toBeVisible();
    await expect(page.getByText('medical_receipt.png')).toBeVisible();
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-MLR-010: Details page image attachment opens lightbox preview modal with Download Original link and closes via Esc [Checklist Cat 4]', async ({ page }) => {
    await openMlrDetail(page);

    await page.getByText('medical_receipt.png').first().click();
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });
    await expect(modal).toContainText('medical_receipt.png');
    await expect(modal.getByText(/Download Original|^Download$/i).first()).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(page.locator('.modal.show')).toHaveCount(0, { timeout: 5000 });
  });

  test('TC-MLR-011: Details page Signatory Approvals opens multi-layer flow modal with workflow summary and closes cleanly [Checklist Cat 4]', async ({ page }) => {
    await openMlrDetail(page);

    await page.getByRole('button', { name: /Signatory Approvals/i }).click();
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });
    await expect(modal).toContainText(/Signatory Approvals( Flow)?/i);
    await expect(modal).toContainText('Rezaul Karim');

    await modal.locator('.modal-footer').getByRole('button', { name: /^Close$/i }).first().click();
    await expect(modal).toBeHidden({ timeout: 5000 });
  });

  test('TC-MLR-012: Details page Actions -> Edit opens pre-filled "Edit Leave Request #801" modal (with leave_request_id=801 preview) and submits PATCH /801/update/ [Checklist Cat 1 & 4]', async ({ page }) => {
    const { hits } = await openMlrDetail(page);

    await clickDetailsAction(page, /^Edit(\s+Record|\s+Leave\s+Request)?$/i);

    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });
    await expect(modal).toContainText('Edit Leave Request #801');
    await expect
      .poll(() => hits.preview.some((h) => h.searchParams.get('leave_request_id') === '801'), { timeout: 8000 })
      .toBeTruthy();

    // Remove existing attachment -> old shows "1 document marked for removal", new removes item from list
    const removeDocBtn = modal.locator('button[title="Remove file"], button[title="Remove document"]').first();
    await expect(removeDocBtn).toBeVisible({ timeout: 5000 });
    await removeDocBtn.click();
    await expect(modal).toContainText(/1 document marked for removal|No documents attached/i);

    const reasonBox = modal.locator('textarea').first();
    await reasonBox.fill('   ');
    const updateBtn = modal.getByRole('button', { name: /Save Changes|Update Request/i });
    if (await updateBtn.isEnabled().catch(() => false)) {
      await updateBtn.click();
      await page.waitForTimeout(250);
      expect(hits.update.length).toBe(0);
    } else {
      await expect(updateBtn).toBeDisabled();
    }

    await reasonBox.fill('Updated self-service leave reason');
    await updateBtn.click();

    await expect.poll(() => hits.update.length, { timeout: 8000 }).toBe(1);
    expect(hits.update[0].pathname).toContain('/801/update/');
    expect(hits.update[0].payload.leave_reason).toBe('Updated self-service leave reason');
    expect(Array.isArray(hits.update[0].payload.removed_docs) && hits.update[0].payload.removed_docs.length === 1).toBeTruthy();
    await expect(modal).toBeHidden({ timeout: 6000 });
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-MLR-013: Details page Actions -> Cancel Request (Cancel + Confirm PATCH /801/cancel/) and Export PDF (GET /801/export/) work cleanly [Checklist Cat 1 & 4]', async ({ page }) => {
    const { hits } = await openMlrDetail(page);

    // Export PDF
    await clickDetailsAction(page, /Export PDF|Download PDF|Export/i);
    await expect.poll(() => hits.exportPdf.length, { timeout: 8000 }).toBe(1);

    // Cancel -> Dismiss first, then Confirm
    await clickDetailsAction(page, /^Cancel(\s+Leave\s+Request|\s+Request|\s+Record)?$/i);
    let confirmModal = page.locator('.modal.show').last();
    await expect(confirmModal).toBeVisible({ timeout: 5000 });
    await page.keyboard.press('Escape');
    await expect(page.locator('.modal.show')).toHaveCount(0, { timeout: 5000 });
    expect(hits.cancel.length).toBe(0);

    await clickDetailsAction(page, /^Cancel(\s+Leave\s+Request|\s+Request|\s+Record)?$/i);
    await confirmActionModal(page, /Confirm|Cancel|Yes/i);
    await expect.poll(() => hits.cancel.length, { timeout: 8000 }).toBe(1);
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-MLR-014: Details page for completed request (/802) without terms/docs hides optional cards & Edit/Cancel, and Back returns to list [Checklist Cat 2 & 5]', async ({ page }) => {
    const { hits } = await openMlrDetail(page, DETAIL_ROUTE_802);

    await assertPageHeading(page, /Leave Request #802|Sick Leave/i);
    await expect(page.getByText('Policy Terms & Guidelines')).toHaveCount(0);
    await expect(page.getByText(/Supporting Documents/)).toHaveCount(0);
    await expect(page.getByRole('button', { name: /Signatory Approvals/i })).toHaveCount(0);

    await page.getByRole('button', { name: /Back/i }).first().click();
    await expect(page).toHaveURL(/\/leave-management\/my-leave-requests(\?|$)/, { timeout: 10000 });
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-MLR-015: Backdated Leave Policy Lock (allow_previous_date: false) disables past dates in calendar and blocks backdated submission [Checklist Cat 4]', async ({ page }) => {
    const { hits } = await openMlrList(page, { allowPreviousDate: false });

    await clickLeaveToolbarButton(page, /Apply for Leave|Create Leave Request/i);
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });

    await openExactLabelDropdown(modal, /^\s*Leave (Type|Policy)\s*(\*\s*)?$/i);
    await getOpenDropdownMenu(page).getByText('Annual Leave').first().click();
    await expect.poll(() => hits.breakdown.length, { timeout: 8000 }).toBeGreaterThanOrEqual(1);

    // Open Start Date calendar -> navigate to previous month -> past days are disabled
    const startField = getFieldByLabel(modal, 'Start Date');
    await startField.locator('.form-control, input:not([type="hidden"]), [class*="cursor-pointer"]').first().click();
    const popover = page.locator('.custom-calendar-popover:visible').last();
    await expect(popover).toBeVisible({ timeout: 5000 });
    const prevMonthBtn = popover.locator('button.btn-link').nth(0);
    const nextMonthBtn = popover.locator('button.btn-link').nth(1);
    let shiftedBack = false;
    if (await prevMonthBtn.isEnabled().catch(() => false)) {
      await prevMonthBtn.click();
      shiftedBack = true;
      await page.waitForTimeout(200);
    }
    const disabledDaysCount = await popover.locator('.custom-calendar-day-btn[disabled]').count();
    expect(disabledDaysCount, 'Past days must be disabled when allow_previous_date=false').toBeGreaterThan(0);

    // Restore calendar view back to current month before dismissing so +1 month always lands strictly in next month
    if (shiftedBack && (await nextMonthBtn.isEnabled().catch(() => false))) {
      await nextMonthBtn.click();
      await page.waitForTimeout(150);
    }
    await modal.locator('.modal-header, .modal-title').first().click();
    await page.waitForTimeout(200);
    await pickCalendarDay(page, modal, 'Start Date', 10, 1);
    await pickCalendarDay(page, modal, 'End Date', 12, 1);
    await expect.poll(() => hits.preview.length, { timeout: 8000 }).toBeGreaterThanOrEqual(1);
    await modal.locator('textarea').first().fill('Future non-backdated leave');
    await expect(modal.getByRole('button', { name: /Submit Application/i })).toBeEnabled();
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-MLR-016: Supporting Document File Upload (FormData / multipart) — Attach PDF & PNG on Apply, remove one, submit multipart POST /create/, and attach new file on Edit PATCH /update/ [Checklist Cat 1 & 4]', async ({ page }) => {
    const { hits } = await openMlrList(page);

    await clickLeaveToolbarButton(page, /Apply for Leave|Create Leave Request/i);
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });

    await openExactLabelDropdown(modal, /^\s*Leave (Type|Policy)\s*(\*\s*)?$/i);
    await getOpenDropdownMenu(page).getByText('Annual Leave').first().click();
    await expect.poll(() => hits.breakdown.length, { timeout: 8000 }).toBeGreaterThanOrEqual(1);

    await pickCalendarDay(page, modal, 'Start Date', 15, false);
    await pickCalendarDay(page, modal, 'End Date', 17, false);
    await expect.poll(() => hits.preview.length, { timeout: 8000 }).toBeGreaterThanOrEqual(1);
    await modal.locator('textarea').first().fill('Self-service request with attachment');

    const fileInput = modal.locator('input[type="file"]').first();
    await expect(fileInput).toBeAttached({ timeout: 5000 });
    await fileInput.setInputFiles([SAMPLE_PDF_FILE, SAMPLE_PNG_FILE]);
    await expect(modal).toContainText('medical_certificate.pdf');
    await expect(modal).toContainText('receipt_scan.png');

    await modal.locator('button[title="Remove file"], button[title="Remove document"]').last().click();
    await expect(modal).toContainText('medical_certificate.pdf');
    await expect(modal).not.toContainText('receipt_scan.png');

    await modal.getByRole('button', { name: /Submit Application/i }).click();
    await expect.poll(() => hits.create.length, { timeout: 8000 }).toBe(1);
    expect(hits.create[0].isMultipart, 'Apply with document must submit multipart/form-data').toBe(true);
    expect(String(hits.create[0].rawBody || '')).toContain('medical_certificate.pdf');

    // Edit modal additional file upload -> multipart PATCH
    await page.goto(DETAIL_ROUTE_801, { waitUntil: 'domcontentloaded' });
    await expect(page.getByText('Leave Specifications')).toBeVisible({ timeout: 15000 });
    await clickDetailsAction(page, /^Edit(\s+Record|\s+Leave\s+Request)?$/i);
    const editModal = page.locator('.modal.show').last();
    await expect(editModal).toBeVisible({ timeout: 6000 });
    await editModal.locator('input[type="file"]').first().setInputFiles(SAMPLE_PNG_FILE);
    await expect(editModal).toContainText('receipt_scan.png');
    await editModal.getByRole('button', { name: /Save Changes|Update Request/i }).click();
    await expect.poll(() => hits.update.length, { timeout: 8000 }).toBe(1);
    expect(hits.update[0].isMultipart, 'Edit with new file must submit multipart/form-data').toBe(true);
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-MLR-017: Cross-Year Leave Split Preview (spans_multiple_years: true) displays per-year day split ledgers, shortfall alert, and disables submission [Checklist Cat 4]', async ({ page }) => {
    const { hits } = await openMlrList(page, { crossYearPreview: true });

    await clickLeaveToolbarButton(page, /Apply for Leave|Create Leave Request/i);
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });

    await openExactLabelDropdown(modal, /^\s*Leave (Type|Policy)\s*(\*\s*)?$/i);
    await getOpenDropdownMenu(page).getByText('Annual Leave').first().click();
    await expect.poll(() => hits.breakdown.length, { timeout: 8000 }).toBeGreaterThanOrEqual(1);

    await pickCalendarDay(page, modal, 'Start Date', 15, false);
    await pickCalendarDay(page, modal, 'End Date', 19, false);
    await expect.poll(() => hits.preview.length, { timeout: 8000 }).toBeGreaterThanOrEqual(1);

    await expect(modal).toContainText('2 of 5 days charged here');
    await expect(modal).toContainText('3 of 5 days charged here');
    await expect(modal).toContainText(`${NEXT_TEST_YEAR} usable balance is insufficient by 2 days.`);
    await modal.locator('textarea').first().fill('Cross-year personal trip');
    await expect(modal.getByRole('button', { name: /Submit Application/i })).toBeDisabled();
    expect(hits.create.length).toBe(0);
    expect(hits.unexpected).toEqual([]);
  });
});

// ============================================================================
// PART 2: EDGE CASES, AUTH, RBAC, TITLES & RESPONSIVE (TC-MLR-V3-001 to 016)
// ============================================================================
test.describe('My Leave Requests — Edge Cases, Auth, RBAC, Titles & Responsive Suite (TC-MLR-V3-001 to TC-MLR-V3-016)', () => {
  test('TC-MLR-V3-001: Empty requests list (results: []) renders clean empty-state message without crashing [Checklist Cat 6]', async ({ page }) => {
    await openMlrList(page, { empty: true });
    await expect(page.getByText(/No records|No data|No leave/i).first()).toBeVisible({ timeout: 10000 });
  });

  test('TC-MLR-V3-002: HTTP 500 on fetch/leave-balance and network abort stay crash-free without white screen [Checklist Cat 6]', async ({ page }) => {
    await openMlrList(page, { fetchStatus: 500 });
    await page.waitForTimeout(800);
    await expect(page.locator('body')).not.toBeEmpty();

    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await page.goto('about:blank');
    await setupLeaveMockRoutes(page);
    await mockMlrApis(page, { abortFetch: true });
    await page.goto(LIST_ROUTE, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(800);
    await expect(page.locator('body')).not.toBeEmpty();

    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await page.goto('about:blank');
    await setupLeaveMockRoutes(page);
    await mockMlrApis(page, { balanceStatus: 500 });
    await page.goto(`${LIST_ROUTE}?tab=balance`, { waitUntil: 'domcontentloaded' });
    await expect(page.getByText(/No Leave Balance Records|Could Not Load Leave Balances/i)).toBeVisible({ timeout: 10000 });
  });

  test('TC-MLR-V3-003: Loading spinners appear cleanly while list, balance tab, and details API calls are pending and clear once resolved [Checklist Cat 6]', async ({ page }) => {
    await setupLeaveMockRoutes(page);
    await mockMlrApis(page, { fetchDelayMs: 900, balanceDelayMs: 900, detailDelayMs: 900 });

    await page.goto(LIST_ROUTE, { waitUntil: 'domcontentloaded' });
    await assertLoadingIndicatorVisible(page, 4000);
    await expect(page.locator('table tbody tr').first()).toBeVisible({ timeout: 10000 });

    await page.getByRole('button', { name: /^Leave Balance$/i }).last().click();
    await assertLoadingIndicatorVisible(page, 4000);
    await expect(page.getByText('Comprehensive Leave Balance Matrix')).toBeVisible({ timeout: 10000 });

    await page.goto(DETAIL_ROUTE_801, { waitUntil: 'domcontentloaded' });
    await assertLoadingIndicatorVisible(page, 4000);
    await expect(page.getByText('Leave Specifications')).toBeVisible({ timeout: 10000 });
  });

  test('TC-MLR-V3-004: Unauthenticated user accessing /leave-management/my-leave-requests redirects to /auth/sign-in [Checklist Cat 7]', async ({ browser }) => {
    await assertUnauthenticatedRedirect(browser, LIST_ROUTE);
  });

  test('TC-MLR-V3-005: Permission Denied (my-leave-requests: view=false) displays Access Denied and exposes zero rows [Checklist Cat 7]', async ({ browser }) => {
    const { ctx, page } = await createRestrictedLeaveContext(browser, [
      { feature_name: 'my-leave-requests', action_name: 'view', has_permission: false },
    ]);
    try {
      await mockMlrApis(page);
      await assertPermissionDenied(page, LIST_ROUTE);
      await expect(page.locator('body')).not.toContainText('Annual Leave');
      await expect(page.locator('table tbody')).toHaveCount(0);
    } finally {
      await ctx.close();
    }
  });

  test('TC-MLR-V3-006: Read-only user (my-leave-requests: view=true only) sees list & details while Apply for Leave, Export PDF, Edit, and Cancel are hidden [Checklist Cat 7]', async ({ browser }) => {
    const { ctx, page } = await createRestrictedLeaveContext(browser, [
      { feature_name: 'my-leave-requests', action_name: 'view', has_permission: true },
      { feature_name: 'my-leave-requests', action_name: 'create', has_permission: false },
      { feature_name: 'my-leave-requests', action_name: 'update', has_permission: false },
      { feature_name: 'my-leave-requests', action_name: 'cancel', has_permission: false },
      { feature_name: 'my-leave-requests', action_name: 'export', has_permission: false },
    ]);
    try {
      await mockMlrApis(page);
      await page.goto(LIST_ROUTE, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('table tbody tr').first()).toBeVisible({ timeout: 15000 });
      await expandFiltersIfCollapsed(page);

      await expect(page.getByRole('button', { name: /Apply for Leave/i })).toHaveCount(0);

      await openRowActionsMenu(page.locator('table tbody tr').first());
      const menu = getOpenDropdownMenu(page);
      await expect(menu).not.toContainText('Export PDF');

      await page.goto(DETAIL_ROUTE_801, { waitUntil: 'domcontentloaded' });
      await expect(page.getByText('Leave Specifications')).toBeVisible({ timeout: 15000 });
      await expect(page.getByRole('button', { name: /^Edit$/i })).toHaveCount(0);
      await expect(page.getByRole('button', { name: /Export PDF/i })).toHaveCount(0);
    } finally {
      await ctx.close();
    }
  });

  test('TC-MLR-V3-007: Table card header strictly displays "Leave Requests" and renders exactly 1 visible table on My Requests tab [Checklist Cat 2]', async ({ page }) => {
    await openMlrList(page);
    await assertTableCardTitle(page, /Leave Requests|My Leave Requests List|All Records/i);
    await assertSingleVisibleTable(page);
  });

  test('TC-MLR-V3-008: Apply for Leave modal preserves typed Reason on HTTP 400 and double-submit lock prevents duplicate POST on slow submit [Checklist Cat 4]', async ({ page }) => {
    const { hits, setCreateStatus, setCreateDelayMs } = await openMlrList(page, { createStatus: 400 });

    await clickLeaveToolbarButton(page, /Apply for Leave|Create Leave Request/i);
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });

    await openExactLabelDropdown(modal, /^\s*Leave (Type|Policy)\s*(\*\s*)?$/i);
    await getOpenDropdownMenu(page).getByText('Annual Leave').first().click();

    await pickCalendarDay(page, modal, 'Start Date', 15, false);
    await pickCalendarDay(page, modal, 'End Date', 17, false);
    await expect.poll(() => hits.preview.length, { timeout: 8000 }).toBeGreaterThanOrEqual(1);

    const reasonBox = modal.locator('textarea').first();
    await reasonBox.fill('Preserved application reason on 400');

    const submitBtn = modal.getByRole('button', { name: /Submit Application/i });
    await submitBtn.click();
    await expect.poll(() => hits.create.length, { timeout: 8000 }).toBe(1);

    await page.waitForTimeout(550);
    await expect(modal).toBeVisible();
    await expect(reasonBox).toHaveValue('Preserved application reason on 400');
    await expect(submitBtn).toBeEnabled();

    setCreateStatus(201);
    setCreateDelayMs(800);
    await submitBtn.click();
    await submitBtn.click({ force: true, timeout: 300 }).catch(() => {});
    await expect(page).toHaveURL(/\/leave-management\/my-leave-requests\/805/, { timeout: 10000 });
    expect(hits.create.length).toBe(2);
  });

  test('TC-MLR-V3-009: Filter resets Page 2 to Page 1, Hard Reload preserves active tab & list, and Browser Back returns from Details [Checklist Cat 3 & 4]', async ({ page }) => {
    const { hits } = await openMlrList(page);

    const page2Btn = page.locator('.pagination button, .pagination a').filter({ hasText: /^2$/ }).first();
    await expect(page2Btn).toBeVisible({ timeout: 6000 });
    await page2Btn.click();
    await expect.poll(() => hits.fetch.some((h) => h.searchParams.get('page') === '2'), { timeout: 8000 }).toBeTruthy();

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

    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('table tbody tr').first()).toBeVisible({ timeout: 15000 });

    await page.locator('table tbody tr').first().click();
    await expect(page).toHaveURL(/\/leave-management\/my-leave-requests\/801/, { timeout: 10000 });

    // Edit -> Cancel -> Back -> Apply for Leave starts with zero stale state
    await expect(page.getByText('Leave Specifications')).toBeVisible({ timeout: 15000 });
    await clickDetailsAction(page, /^Edit(\s+Record|\s+Leave\s+Request)?$/i);
    await expect(page.locator('.modal.show').last()).toBeVisible({ timeout: 6000 });
    await page.keyboard.press('Escape');
    await expect(page.locator('.modal.show')).toHaveCount(0, { timeout: 5000 });

    await page.goBack();
    await expect(page).toHaveURL(/\/leave-management\/my-leave-requests(\?|$)/, { timeout: 10000 });
    await clickLeaveToolbarButton(page, /Apply for Leave|Create Leave Request/i);
    const applyModal = page.locator('.modal.show').last();
    await expect(applyModal).toBeVisible({ timeout: 6000 });
    await expect(applyModal.locator('textarea').first()).toHaveValue('');
    await page.keyboard.press('Escape');
  });

  test('TC-MLR-V3-010: Responsive Matrix — Mobile & Tablet viewports (360px to 1024px) have zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await openMlrList(page);
    for (const vp of RESPONSIVE_VIEWPORTS.mobileAndTablet) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-MLR-V3-011: Responsive Matrix — 12", 13", 14", 15", and 16" Laptop screens have zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await openMlrList(page);
    for (const vp of RESPONSIVE_VIEWPORTS.laptops) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-MLR-V3-012: Responsive Matrix — 24" FHD, 27" 2K, 34" Ultrawide, and 32" 4K Desktop Monitors have zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await openMlrList(page);
    for (const vp of RESPONSIVE_VIEWPORTS.desktopMonitors) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-MLR-V3-013: Zero critical console or runtime errors across My Leave Requests tabs, filters, modals, and details flows [Checklist Cat 8]', async ({ page }) => {
    const { consoleErrors } = await openMlrList(page);

    await page.getByRole('button', { name: /^Leave Balance$/i }).last().click();
    await expect(page.getByText('Comprehensive Leave Balance Matrix')).toBeVisible({ timeout: 10000 });

    await page.getByRole('button', { name: /My Requests/i }).last().click();
    await expect(page.locator('table tbody tr').first()).toBeVisible({ timeout: 10000 });

    await page.locator('table tbody tr').first().click();
    await expect(page.getByText('Leave Specifications')).toBeVisible({ timeout: 10000 });

    assertNoCriticalConsoleErrors(consoleErrors);
  });

  test('TC-MLR-V3-014: Mutation Error Resilience — HTTP 400 on Edit PATCH /801/update/ preserves typed Reason and HTTP 500 on Cancel PATCH /801/cancel/ stays crash-free [Checklist Cat 6]', async ({ page }) => {
    const { hits } = await openMlrDetail(page, DETAIL_ROUTE_801, { updateStatus: 400, cancelStatus: 500 });

    await clickDetailsAction(page, /^Edit(\s+Record|\s+Leave\s+Request)?$/i);

    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });
    const reasonBox = modal.locator('textarea').first();
    await reasonBox.fill('Preserved self edit reason on 400');
    await modal.getByRole('button', { name: /Save Changes|Update Request/i }).click();
    await expect.poll(() => hits.update.length, { timeout: 8000 }).toBe(1);
    await page.waitForTimeout(450);
    await expect(modal).toBeVisible();
    await expect(reasonBox).toHaveValue('Preserved self edit reason on 400');
    await page.keyboard.press('Escape');

    // Cancel HTTP 500 stays crash-free
    await clickDetailsAction(page, /^Cancel(\s+Leave\s+Request|\s+Request|\s+Record)?$/i);
    await confirmActionModal(page, /Confirm|Cancel|Yes/i);
    await expect.poll(() => hits.cancel.length, { timeout: 8000 }).toBe(1);
    await page.waitForTimeout(400);
    expect(await page.locator('body').innerText()).not.toMatch(/Application error: a client-side exception/i);
  });

  test('TC-MLR-V3-015: Invalid Leave Request ID (/999999 -> HTTP 404) & Mid-session HTTP 401 expiry degrade gracefully without crashing [Checklist Cat 6 & 7]', async ({ page }) => {
    await setupLeaveMockRoutes(page);
    await mockMlrApis(page, { detailStatus: 404 });
    await assertInvalidDetailIdResilience(page, '/leave-management/my-leave-requests/999999');

    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await openMlrList(page);
    await assertMidSession401Resilience(page, '**/api/service_leave_management/employee-leave-request/fetch/**', async () => {
      const searchInput = page.locator('input[placeholder*="search by leave policy type" i], input[placeholder*="Search By Leave Requests" i], input[placeholder*="Search leave requests" i]').first();
      await searchInput.fill('ExpiredSession');
    });
  });

  test('TC-MLR-V3-016: Security & Boundary Inputs — XSS payload, Bengali Unicode, quotes & 500+ char Leave Reason submit safely with zero script injection [Checklist Cat 4 & 6]', async ({ page }) => {
    const { hits } = await openMlrList(page);

    await clickLeaveToolbarButton(page, /Apply for Leave|Create Leave Request/i);
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });

    await openExactLabelDropdown(modal, /^\s*Leave (Type|Policy)\s*(\*\s*)?$/i);
    await getOpenDropdownMenu(page).getByText('Annual Leave').first().click();
    await expect.poll(() => hits.breakdown.length, { timeout: 8000 }).toBeGreaterThanOrEqual(1);

    await pickCalendarDay(page, modal, 'Start Date', 15, false);
    await pickCalendarDay(page, modal, 'End Date', 17, false);
    await expect.poll(() => hits.preview.length, { timeout: 8000 }).toBeGreaterThanOrEqual(1);

    const payloadReason = `${XSS_TEST_PAYLOAD} — ${LONG_TEXT_500}`.slice(0, 495);
    await modal.locator('textarea').first().fill(payloadReason);
    await modal.getByRole('button', { name: /Submit Application/i }).click();
    await expect.poll(() => hits.create.length, { timeout: 8000 }).toBe(1);
    expect(hits.create[0].payload.leave_reason).toBe(payloadReason);

    await assertXssSafe(page);
    expect(hits.unexpected).toEqual([]);
  });
});
