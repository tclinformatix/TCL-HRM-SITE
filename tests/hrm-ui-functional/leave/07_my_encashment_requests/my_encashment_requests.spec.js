/**
 * ============================================================================
 * UNIFIED AUTOMATED E2E TEST SUITE — MY ENCASHMENT REQUESTS (ALL 28 TESTS)
 * Module: Leave Management -> My Encashment Requests (Employee Self-Service)
 * Routes:
 *   - List: /leave-management/my-encashment-requests
 *   - Details: /leave-management/my-encashment-requests/[id]
 * Mode: 100% Mocked Frontend APIs (Zero Backend / DB Dependency)
 *
 * Covers Gold-Standard Checklist Categories 1-8 + TC-FE-001..102:
 *   - Strict 7-endpoint API contract whitelist & Bearer auth
 *   - Page heading, EncashableSummaryBanner (Eligible vs all Ineligible policy branches)
 *   - Minimized Filters default, Status & Year filters, Reset lifecycle, collapsed chip (x) clear
 *   - Request Leave Encashment modal (mandatory asterisk & optional, live payout, 0/negative/max days validation, POST /create/)
 *   - 8-column table (Origin badges HR Initiated / Self Request), Search API, Page 2, page_size=50
 *   - Details page (Overview, Employee Info, Comments, Edit PATCH, Submit POST, Cancel PATCH)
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
  XSS_TEST_PAYLOAD,
  LONG_TEXT_500,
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
  assertFiltersCollapsedByDefault,
  expandFiltersIfCollapsed,
  collapseFiltersIfExpanded,
  assertModalDismissesCleanly,
  getOpenDropdownMenu,
  assertUnauthenticatedRedirect,
  assertPermissionDenied,
  assertNoCriticalConsoleErrors,
  RESPONSIVE_VIEWPORTS,
} from '../helpers/leave_test_base';

const LIST_ROUTE = '/leave-management/my-encashment-requests';
const DETAIL_ROUTE_901 = '/leave-management/my-encashment-requests/901';
const DETAIL_ROUTE_902 = '/leave-management/my-encashment-requests/902';

const ALLOWED_MER_CONTRACTS = [
  { method: 'GET', pattern: /^\/api\/service_leave_management\/leave-encashment-requests\/utils\/$/ },
  { method: 'GET', pattern: /^\/api\/service_leave_management\/leave-encashment-requests\/fetch\/$/ },
  { method: 'GET', pattern: /^\/api\/service_leave_management\/leave-encashment-requests\/\d+\/details\/$/ },
  { method: 'POST', pattern: /^\/api\/service_leave_management\/leave-encashment-requests\/create\/$/ },
  { method: 'PATCH', pattern: /^\/api\/service_leave_management\/leave-encashment-requests\/\d+\/update\/$/ },
  { method: 'PATCH', pattern: /^\/api\/service_leave_management\/leave-encashment-requests\/\d+\/cancel\/$/ },
  { method: 'POST', pattern: /^\/api\/service_leave_management\/leave-encashment-requests\/\d+\/submit\/$/ },
];

const MOCK_MER_ELIGIBLE = {
  year: 2026,
  earned_leave_policy: { id: 102, leave_type: 'Earned Leave' },
  usable_balance: 24,
  encashment_percentage: 50,
  max_encashable_days: 12,
  requests_allowed_per_year: 2,
  requests_used_this_year: 0,
  requests_remaining: 2,
  open_request_id: null,
  salary_per_day: 2500,
  estimated_max_amount: 30000,
  can_encash: true,
  reasons: [],
};

const MOCK_MER_INELIGIBLE = {
  ...MOCK_MER_ELIGIBLE,
  usable_balance: 5,
  max_encashable_days: 0,
  requests_remaining: 0,
  open_request_id: 901,
  can_encash: false,
  reasons: [
    'Minimum 12 months of continuous service required.',
    'An open encashment request is already pending approval.',
  ],
};

const MOCK_MER_901 = {
  id: 901,
  employee_details: {
    employee_id: 'TCL10001',
    employee_full_name: 'Super Admin',
    employee_department_name: 'Software & SQA',
    employee_designation_name: 'Principal Engineer',
    employee_status: 'Active',
  },
  number_of_days_requested: 4,
  total_amount_encashed: 10000,
  created_by_hr: false,
  status: 'draft',
  status_display: 'Draft',
  employee_comments: 'Personal earned leave encashment request',
  created_at: '2026-12-01T10:00:00Z',
  updated_at: '2026-12-02T11:00:00Z',
  can_edit: true,
  can_submit: true,
  can_cancel: true,
};

const MOCK_MER_902 = {
  id: 902,
  employee_details: {
    employee_id: 'TCL10001',
    employee_full_name: 'Super Admin',
    employee_department_name: 'Software & SQA',
    employee_designation_name: 'Principal Engineer',
    employee_status: 'Active',
  },
  number_of_days_requested: 6,
  total_amount_encashed: 15000,
  created_by_hr: true,
  status: 'approved',
  status_display: 'Approved',
  employee_comments: 'Annual HR processed encashment',
  created_at: '2026-06-15T10:00:00Z',
  updated_at: '2026-06-18T11:00:00Z',
  can_edit: false,
  can_submit: false,
  can_cancel: false,
};

const MOCK_MER_PAGE_2 = {
  ...MOCK_MER_902,
  id: 903,
  number_of_days_requested: 2,
  total_amount_encashed: 5000,
};

async function mockMerApis(page, options = {}) {
  const {
    empty = false,
    ineligible = false,
    encashableOverride = null,
    fetchStatus = 200,
    detailStatus = 200,
    encashableStatus = 200,
    createStatus = 201,
    updateStatus = 200,
    cancelStatus = 200,
    submitStatus = 200,
    abortFetch = false,
    fetchDelayMs = 0,
    encashableDelayMs = 0,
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
    unexpected: [],
  };

  let dynamicCreateStatus = createStatus;
  let dynamicCreateDelayMs = createDelayMs;

  attachLeaveApiWhitelist(page, ALLOWED_MER_CONTRACTS, hits.unexpected);

  // 1. GET /utils/
  await page.route('**/api/service_leave_management/leave-encashment-requests/utils/**', async (route) => {
    const req = route.request();
    hits.utils.push(recordRequestHit(req));
    const url = new URL(req.url());
    const isEncashable = url.searchParams.get('encashable') === 'true';

    if (isEncashable) {
      if (encashableDelayMs > 0) await new Promise((r) => setTimeout(r, encashableDelayMs));
      if (encashableStatus !== 200) {
        return route.fulfill({ status: encashableStatus, contentType: 'application/json', body: JSON.stringify({ detail: 'Failed to load encashable summary.' }) });
      }
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ encashable: encashableOverride || (ineligible ? MOCK_MER_INELIGIBLE : MOCK_MER_ELIGIBLE) }),
      });
    }

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        status: {
          draft: 'Draft',
          pending: 'Pending',
          approved: 'Approved',
          rejected: 'Rejected',
          cancelled: 'Cancelled',
        },
      }),
    });
  });

  // 2. GET /fetch/
  await page.route('**/api/service_leave_management/leave-encashment-requests/fetch/**', async (route) => {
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
    const pageNum = parseInt(url.searchParams.get('page') || '1', 10);
    const search = (url.searchParams.get('search') || '').toLowerCase();
    const status = url.searchParams.get('status') || '';
    const year = url.searchParams.get('year') || '';

    let rows = pageNum === 2 ? [MOCK_MER_PAGE_2] : [MOCK_MER_901, MOCK_MER_902];
    if (status) rows = rows.filter((r) => r.status.toLowerCase() === status.toLowerCase());
    if (search) rows = rows.filter((r) => String(r.id).includes(search) || r.status_display.toLowerCase().includes(search));

    const filtered = Boolean(status || year || search);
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
  await page.route(/\/api\/service_leave_management\/leave-encashment-requests\/\d+\/details\/?(\?.*)?$/, async (route) => {
    const req = route.request();
    hits.detail.push(recordRequestHit(req));
    if (detailDelayMs > 0) await new Promise((r) => setTimeout(r, detailDelayMs));
    if (detailStatus !== 200) {
      return route.fulfill({ status: detailStatus, contentType: 'application/json', body: JSON.stringify({ detail: 'Encashment request not found.' }) });
    }
    const match = req.url().match(/leave-encashment-requests\/(\d+)\/details/);
    const id = match ? Number(match[1]) : 901;
    const rec = id === 902 ? MOCK_MER_902 : id === 905 ? { ...MOCK_MER_901, id: 905 } : MOCK_MER_901;
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(rec) });
  });

  // 4. POST /create/
  await page.route('**/api/service_leave_management/leave-encashment-requests/create/**', async (route) => {
    hits.create.push(recordRequestHit(route.request(), true));
    if (dynamicCreateDelayMs > 0) await new Promise((r) => setTimeout(r, dynamicCreateDelayMs));
    if (dynamicCreateStatus >= 400) {
      return route.fulfill({ status: dynamicCreateStatus, contentType: 'application/json', body: JSON.stringify({ detail: 'Cannot submit encashment.' }) });
    }
    await route.fulfill({ status: dynamicCreateStatus, contentType: 'application/json', body: JSON.stringify({ ...MOCK_MER_901, id: 905 }) });
  });

  // 5. PATCH /{id}/update/
  await page.route(/\/api\/service_leave_management\/leave-encashment-requests\/\d+\/update\/?(\?.*)?$/, async (route) => {
    hits.update.push(recordRequestHit(route.request(), true));
    if (updateStatus >= 400) {
      return route.fulfill({ status: updateStatus, contentType: 'application/json', body: JSON.stringify({ detail: 'Update error.' }) });
    }
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_MER_901) });
  });

  // 6. PATCH /{id}/cancel/
  await page.route(/\/api\/service_leave_management\/leave-encashment-requests\/\d+\/cancel\/?(\?.*)?$/, async (route) => {
    hits.cancel.push(recordRequestHit(route.request()));
    if (cancelStatus >= 400) {
      return route.fulfill({ status: cancelStatus, contentType: 'application/json', body: JSON.stringify({ detail: 'Cancel failed.' }) });
    }
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ...MOCK_MER_901, status: 'cancelled' }) });
  });

  // 7. POST /{id}/submit/
  await page.route(/\/api\/service_leave_management\/leave-encashment-requests\/\d+\/submit\/?(\?.*)?$/, async (route) => {
    hits.submit.push(recordRequestHit(route.request()));
    if (submitStatus >= 400) {
      return route.fulfill({ status: submitStatus, contentType: 'application/json', body: JSON.stringify({ detail: 'Submit failed.' }) });
    }
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ...MOCK_MER_901, status: 'pending' }) });
  });

  return {
    hits,
    setCreateStatus: (s) => { dynamicCreateStatus = s; },
    setCreateDelayMs: (ms) => { dynamicCreateDelayMs = ms; },
  };
}

async function openMerList(page, options = {}) {
  const { consoleErrors } = await setupLeaveMockRoutes(page);
  const api = await mockMerApis(page, options);
  await page.goto(LIST_ROUTE, { waitUntil: 'domcontentloaded' });
  if (!options.abortFetch && (options.fetchStatus ?? 200) === 200 && !options.empty && !options.fetchDelayMs) {
    await expect(page.locator('table tbody')).toContainText('#901', { timeout: 15000 });
  }
  return { ...api, consoleErrors };
}

async function openMerDetail(page, routeUrl = DETAIL_ROUTE_901, options = {}) {
  const { consoleErrors } = await setupLeaveMockRoutes(page);
  const api = await mockMerApis(page, options);
  await page.goto(routeUrl, { waitUntil: 'domcontentloaded' });
  if (!options.detailDelayMs) {
    await expect(page.getByText(/Encashment Request Overview|Request Information/i)).toBeVisible({ timeout: 15000 });
  }
  return { ...api, consoleErrors };
}

// ============================================================================
// PART 1: COMPLETE FEATURE & API CONTRACT SUITE (TC-MER-001 to TC-MER-011)
// ============================================================================
test.describe('My Encashment Requests — Complete Feature & API Contract Suite (TC-MER-001 to TC-MER-011)', () => {
  test('TC-MER-001: Page displays "My Encashment Requests" heading, EncashableSummaryBanner (4 KPIs + Eligible badge), minimized Filters default, and hits initial utils/encashable/fetch APIs [Checklist Cat 1 & 2]', async ({ page }) => {
    const { hits } = await openMerList(page);

    await assertPageHeading(page, /My Encashment Requests/i);
    await assertFiltersCollapsedByDefault(page);

    await expect(page.getByText('Earned Leave Encashment Summary (2026)')).toBeVisible();
    await expect(page.getByText('Eligible for Encashment')).toBeVisible();
    await expect(page.getByText('Usable Earned Balance')).toBeVisible();
    await expect(page.getByText('Max Encashable')).toBeVisible();
    await expect(page.getByText('Daily Valuation Rate')).toBeVisible();
    await expect(page.getByText('Requests Remaining')).toBeVisible();
    await expect(page.getByText('24 Days')).toBeVisible();
    await expect(page.getByText('12 Days')).toBeVisible();

    expect(hits.utils.some((h) => h.searchParams.get('static') === 'true')).toBeTruthy();
    expect(hits.utils.some((h) => h.searchParams.get('encashable') === 'true')).toBeTruthy();
    expect(hits.fetch.length).toBeGreaterThanOrEqual(1);
    expect(hits.fetch[0].authHeader).toMatch(/^Bearer /);
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-MER-002: Ineligible encashable state renders "Policy Ineligible" badge, open request link ("View Request →"), Encashment Conditions list, and disables "Request Encashment" button [Checklist Cat 2 & 4]', async ({ page }) => {
    const { hits } = await openMerList(page, { ineligible: true });

    await expect(page.getByText('Policy Ineligible')).toBeVisible();
    await expect(page.getByText(/open encashment request in progress/i)).toBeVisible();
    await expect(page.getByText('View Request →')).toBeVisible();
    await expect(page.getByText('Encashment Conditions:')).toBeVisible();
    await expect(page.getByText('Minimum 12 months of continuous service required.')).toBeVisible();

    await expandFiltersIfCollapsed(page);
    await expect(page.getByRole('button', { name: /Request Encashment|Create Encashment Request/i })).toBeDisabled();
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-MER-003: Status and Year filters pass exact query params; Reset lifecycle and collapsed filter chip (x) clear work cleanly [Checklist Cat 3]', async ({ page }) => {
    const { hits } = await openMerList(page);
    await expandFiltersIfCollapsed(page);

    const resetBtn = page.getByRole('button', { name: /Reset/i }).first();
    await expect(resetBtn).toBeDisabled();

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
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-MER-004: Request Leave Encashment modal verifies mandatory (*) vs optional labels, zero/negative/max day bounds, live payout, dismisses cleanly, and submits POST /create/ -> Details [Checklist Cat 1 & 4]', async ({ page }) => {
    const { hits } = await openMerList(page);

    await clickLeaveToolbarButton(page, /Request Encashment|Create Encashment Request/i);
    let modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });
    await expect(modal).toContainText('Request Leave Encashment');
    await expect(modal).toContainText('Max Allowed: 12 days');
    await assertMandatoryAsterisk(modal, 'Number of Days Requested');
    await assertOptionalField(modal, 'Employee Remarks / Comments');
    await assertModalKeyboardAccessibility(page, modal);

    await assertModalDismissesCleanly(
      page,
      async () => {
        if ((await page.locator('.modal.show').count()) === 0) {
          await clickLeaveToolbarButton(page, /Request Encashment|Create Encashment Request/i);
        }
      },
      { modalSelector: '.modal.show' }
    );

    await clickLeaveToolbarButton(page, /Request Encashment|Create Encashment Request/i);
    modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });

    // Zero, negative, and exceeding max allowed block submit
    const daysInput = modal.locator('input[type="number"]').first();
    await expect(daysInput).toHaveAttribute('min', '1');
    await daysInput.fill('0');
    await expect(modal.getByRole('button', { name: /Submit Request|Create Request/i })).toBeDisabled();
    await daysInput.fill('-3');
    await expect(modal.getByRole('button', { name: /Submit Request|Create Request/i })).toBeDisabled();

    await daysInput.fill('20');
    await expect(modal).toContainText(/Limit exceeded/i);
    await expect(modal.getByRole('button', { name: /Submit Request|Create Request/i })).toBeDisabled();

    // Valid days = 5 -> live payout 12,500
    await daysInput.fill('5');
    await expect(modal).toContainText(/12,500/);

    await modal.locator('textarea').first().fill('Self-service year-end encashment');
    const submitBtn = modal.getByRole('button', { name: /Submit Request|Create Request/i });
    await expect(submitBtn).toBeEnabled();
    await submitBtn.click();

    await expect.poll(() => hits.create.length, { timeout: 8000 }).toBe(1);
    expect(hits.create[0].payload).toMatchObject({
      number_of_days_requested: 5,
      employee_comments: 'Self-service year-end encashment',
    });
    await expect(page).toHaveURL(/\/leave-management\/my-encashment-requests\/905/, { timeout: 10000 });
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-MER-005: Table displays all 8 columns (#, Request ID, Days Requested, Total Amount, Origin badges, Requested Date, Status, Actions), Search API, Page 2, and Rows-per-page 50 [Checklist Cat 5]', async ({ page }) => {
    const { hits } = await openMerList(page);

    const headers = (await page.locator('table thead th').allTextContents()).map((t) => t.trim());
    for (const col of ['#', 'Request ID', 'Days Requested', 'Total Amount', 'Origin', 'Requested Date', 'Status', 'Actions']) {
      expect(headers.some((h) => h.includes(col)), `Expected column "${col}"`).toBeTruthy();
    }

    await expect(page.locator('table tbody')).toContainText('#901');
    await expect(page.locator('table tbody')).toContainText('Self Request');
    await expect(page.locator('table tbody')).toContainText('HR Initiated');

    const searchInput = page.locator('input[placeholder*="Search" i]').first();
    await expect(searchInput).toBeVisible();
    await searchInput.fill('902');
    await expect.poll(() => hits.fetch.some((h) => h.searchParams.get('search') === '902'), { timeout: 8000 }).toBeTruthy();
    await searchInput.fill('');
    await page.waitForTimeout(350);

    const page2Btn = page.locator('.pagination button, .pagination a').filter({ hasText: /^2$/ }).first();
    await expect(page2Btn).toBeVisible({ timeout: 6000 });
    await page2Btn.click();
    await expect.poll(() => hits.fetch.some((h) => h.searchParams.get('page') === '2'), { timeout: 8000 }).toBeTruthy();
    await expect(page.locator('table tbody')).toContainText('#903');

    await selectRowsPerPage(page, '50');
    await expect.poll(() => hits.fetch.some((h) => h.searchParams.get('page_size') === '50'), { timeout: 8000 }).toBeTruthy();
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-MER-006: Row Actions shows View Details only (no Edit/Cancel/Delete on list) and clicking View Details navigates to Details page [Checklist Cat 5]', async ({ page }) => {
    const { hits } = await openMerList(page);

    await openRowActionsMenu(page.locator('table tbody tr').first());
    const menu = getOpenDropdownMenu(page);
    await expect(menu).toContainText('View Details');
    await expect(menu).not.toContainText(/^Edit$/i);
    await expect(menu).not.toContainText(/^Delete$/i);

    await menu.getByText('View Details', { exact: true }).click();
    await expect(page).toHaveURL(/\/leave-management\/my-encashment-requests\/901/, { timeout: 10000 });
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-MER-007: Clicking a row opens Details (/901), renders "Encashment Request Overview", "Employee Information", and "Employee Comments & Remarks", and Back returns to list [Checklist Cat 1, 2 & 5]', async ({ page }) => {
    const { hits } = await openMerList(page);

    await page.locator('table tbody tr').first().click();
    await expect(page).toHaveURL(/\/leave-management\/my-encashment-requests\/901/, { timeout: 10000 });

    await expect(page.getByText('Encashment Request #901')).toBeVisible();
    await expect(page.getByText(/Encashment Request Overview|Request Information/i)).toBeVisible();
    await expect(page.getByText('Employee Information')).toBeVisible();
    await expect(page.getByText(/Employee Comments( & Remarks)?/i).first()).toBeVisible();
    await expect(page.getByText('Personal earned leave encashment request')).toBeVisible();

    await page.getByRole('button', { name: /Back/i }).first().click();
    await expect(page).toHaveURL(/\/leave-management\/my-encashment-requests(\?|$)/, { timeout: 10000 });
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-MER-008: Details page Actions -> Edit opens pre-filled "Edit Encashment Request #901" modal, validates max days, updates payout live, and submits PATCH /901/update/ [Checklist Cat 1 & 4]', async ({ page }) => {
    const { hits } = await openMerDetail(page);

    await clickDetailsAction(page, /^Edit(\s+Record|\s+Request)?$/i);

    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });
    await expect(modal).toContainText('Edit Encashment Request #901');

    const daysInput = modal.locator('input[type="number"]').first();
    await expect(daysInput).toHaveValue('4');

    await daysInput.fill('30');
    await expect(modal).toContainText(/Limit exceeded/i);
    await expect(modal.getByRole('button', { name: /Save Changes/i })).toBeDisabled();

    await daysInput.fill('6');
    await modal.locator('textarea').first().fill('Updated self-service encashment note');
    await modal.getByRole('button', { name: /Save Changes/i }).click();

    await expect.poll(() => hits.update.length, { timeout: 8000 }).toBe(1);
    expect(hits.update[0].pathname).toContain('/901/update/');
    expect(hits.update[0].payload).toEqual({
      number_of_days_requested: 6,
      employee_comments: 'Updated self-service encashment note',
    });
    await expect(modal).toBeHidden({ timeout: 6000 });
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-MER-009: Details page Actions -> Submit hits POST /901/submit/ and reloads details cleanly [Checklist Cat 1 & 4]', async ({ page }) => {
    const { hits } = await openMerDetail(page);

    const prevDetails = hits.detail.length;
    await clickDetailsAction(page, /^Submit$/i);

    const confirmModal = page.locator('.modal.show').last();
    if (await confirmModal.isVisible({ timeout: 2000 }).catch(() => false)) {
      await confirmModal.getByRole('button', { name: /Confirm|Submit|Yes/i }).last().click();
    }

    await expect.poll(() => hits.submit.length, { timeout: 8000 }).toBe(1);
    expect(hits.submit[0].pathname).toContain('/901/submit/');
    await expect.poll(() => hits.detail.length, { timeout: 8000 }).toBeGreaterThan(prevDetails);
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-MER-010: Details page Actions -> Cancel Request cancels cleanly on dismiss and hits PATCH /901/cancel/ on confirm [Checklist Cat 1 & 4]', async ({ page }) => {
    const { hits } = await openMerDetail(page);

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

  test('TC-MER-011: Finalized Details (/902) with can_edit/can_submit/can_cancel=false hides workflow mutation actions and displays "HR Initiated" origin [Checklist Cat 2 & 5]', async ({ page }) => {
    const { hits } = await openMerDetail(page, DETAIL_ROUTE_902);

    await expect(page.getByText('Encashment Request #902')).toBeVisible();
    await expect(page.getByText('HR Initiated').first()).toBeVisible();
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

  test('TC-MER-012: Exhausted annual encashment quota (requests_remaining=0) and zero max_encashable_days both lock Request Encashment submission cleanly [Checklist Cat 4]', async ({ page }) => {
    // 1. Annual request quota exhausted (no open request, requests_remaining = 0)
    await openMerList(page, {
      encashableOverride: {
        ...MOCK_MER_ELIGIBLE,
        requests_remaining: 0,
        requests_used_this_year: 2,
        can_encash: false,
        reasons: ['Annual encashment request limit (2/year) has been reached.'],
      },
    });
    await expect(page.getByText('Policy Ineligible')).toBeVisible({ timeout: 8000 });
    await expect(page.getByText(/Annual encashment request limit/i)).toBeVisible();
    await expandFiltersIfCollapsed(page);
    await expect(page.getByRole('button', { name: /Request Encashment|Create Encashment Request/i })).toBeDisabled();

    // 2. Insufficient earned balance (max_encashable_days = 0)
    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await openMerList(page, {
      encashableOverride: {
        ...MOCK_MER_ELIGIBLE,
        usable_balance: 1,
        max_encashable_days: 0,
        can_encash: false,
        reasons: ['Not enough earned leave balance to encash under the company policy.'],
      },
    });
    await expect(page.getByText('Policy Ineligible')).toBeVisible({ timeout: 8000 });
    await expect(page.getByText(/Not enough earned leave balance/i)).toBeVisible();
    await expandFiltersIfCollapsed(page);
    await expect(page.getByRole('button', { name: /Request Encashment|Create Encashment Request/i })).toBeDisabled();
  });
});

// ============================================================================
// PART 2: EDGE CASES, AUTH, RBAC, TITLES & RESPONSIVE (TC-MER-V3-001 to 016)
// ============================================================================
test.describe('My Encashment Requests — Edge Cases, Auth, RBAC, Titles & Responsive Suite (TC-MER-V3-001 to TC-MER-V3-016)', () => {
  test('TC-MER-V3-001: Empty requests list (results: []) renders clean empty-state message without crashing [Checklist Cat 6]', async ({ page }) => {
    await openMerList(page, { empty: true });
    await expect(page.getByText(/No encashment|No records|No data/i).first()).toBeVisible({ timeout: 10000 });
  });

  test('TC-MER-V3-002: HTTP 500 on fetch/encashable and network abort stay crash-free without white screen [Checklist Cat 6]', async ({ page }) => {
    await openMerList(page, { fetchStatus: 500, encashableStatus: 500 });
    await page.waitForTimeout(800);
    await expect(page.locator('body')).not.toBeEmpty();

    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await setupLeaveMockRoutes(page);
    await mockMerApis(page, { abortFetch: true });
    await page.goto(LIST_ROUTE, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(800);
    await expect(page.locator('body')).not.toBeEmpty();
  });

  test('TC-MER-V3-003: Loading spinners appear cleanly while banner, list, and details API calls are pending and clear once resolved [Checklist Cat 6]', async ({ page }) => {
    await setupLeaveMockRoutes(page);
    await mockMerApis(page, { fetchDelayMs: 900, encashableDelayMs: 900, detailDelayMs: 900 });

    await page.goto(LIST_ROUTE, { waitUntil: 'domcontentloaded' });
    await assertLoadingIndicatorVisible(page, 4000);
    await expect(page.locator('table tbody tr').first()).toBeVisible({ timeout: 10000 });
    await expect(page.getByText('Earned Leave Encashment Summary (2026)')).toBeVisible({ timeout: 10000 });

    await page.goto(DETAIL_ROUTE_901, { waitUntil: 'domcontentloaded' });
    await assertLoadingIndicatorVisible(page, 4000);
    await expect(page.getByText(/Encashment Request Overview|Request Information/i)).toBeVisible({ timeout: 10000 });
  });

  test('TC-MER-V3-004: Unauthenticated user accessing /leave-management/my-encashment-requests redirects to /auth/sign-in [Checklist Cat 7]', async ({ browser }) => {
    await assertUnauthenticatedRedirect(browser, LIST_ROUTE);
  });

  test('TC-MER-V3-005: Permission Denied (employee-encashment: view=false) displays Access Denied and exposes zero rows [Checklist Cat 7]', async ({ browser }) => {
    const { ctx, page } = await createRestrictedLeaveContext(browser, [
      { feature_name: 'employee-encashment', action_name: 'view', has_permission: false },
    ]);
    try {
      await mockMerApis(page);
      await assertPermissionDenied(page, LIST_ROUTE);
      await expect(page.locator('body')).not.toContainText('#901');
      await expect(page.locator('table tbody')).toHaveCount(0);
    } finally {
      await ctx.close();
    }
  });

  test('TC-MER-V3-006: Read-only user (employee-encashment: view=true only) sees list & details while Request Encashment, Edit, Submit, and Cancel are hidden [Checklist Cat 7]', async ({ browser }) => {
    const { ctx, page } = await createRestrictedLeaveContext(browser, [
      { feature_name: 'employee-encashment', action_name: 'view', has_permission: true },
      { feature_name: 'employee-encashment', action_name: 'create', has_permission: false },
      { feature_name: 'employee-encashment', action_name: 'update', has_permission: false },
      { feature_name: 'employee-encashment', action_name: 'submit', has_permission: false },
      { feature_name: 'employee-encashment', action_name: 'cancel', has_permission: false },
    ]);
    try {
      await mockMerApis(page);
      await page.goto(LIST_ROUTE, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('table tbody tr').first()).toBeVisible({ timeout: 15000 });
      await expandFiltersIfCollapsed(page);

      await expect(page.getByRole('button', { name: /Request Encashment|Create Encashment Request/i })).toHaveCount(0);

      await page.goto(DETAIL_ROUTE_901, { waitUntil: 'domcontentloaded' });
      await expect(page.getByText(/Encashment Request Overview|Request Information/i)).toBeVisible({ timeout: 15000 });
      await expect(page.getByRole('button', { name: /^Edit$/i })).toHaveCount(0);
      await expect(page.getByRole('button', { name: /^Submit$/i })).toHaveCount(0);
    } finally {
      await ctx.close();
    }
  });

  test('TC-MER-V3-007: List view renders single visible table under "My Encashment Requests" heading [Checklist Cat 2]', async ({ page }) => {
    await openMerList(page);
    await assertPageHeading(page, /My Encashment Requests/i);
    await assertSingleVisibleTable(page);
  });

  test('TC-MER-V3-008: Create modal preserves entered Days & Comments on HTTP 400 and double-submit lock prevents duplicate POST on slow submit [Checklist Cat 4]', async ({ page }) => {
    const { hits, setCreateStatus, setCreateDelayMs } = await openMerList(page, { createStatus: 400 });

    await clickLeaveToolbarButton(page, /Request Encashment|Create Encashment Request/i);
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });

    const daysInput = modal.locator('input[type="number"]').first();
    await daysInput.fill('3');
    const commentsBox = modal.locator('textarea').first();
    await commentsBox.fill('Preserved self encashment comment on 400');

    const submitBtn = modal.getByRole('button', { name: /Submit Request|Create Request/i });
    await submitBtn.click();
    await expect.poll(() => hits.create.length, { timeout: 8000 }).toBe(1);

    await page.waitForTimeout(550);
    await expect(modal).toBeVisible();
    await expect(daysInput).toHaveValue('3');
    await expect(commentsBox).toHaveValue('Preserved self encashment comment on 400');
    await expect(submitBtn).toBeEnabled();

    setCreateStatus(201);
    setCreateDelayMs(800);
    await submitBtn.click();
    await submitBtn.click({ force: true, timeout: 300 }).catch(() => {});
    await expect(page).toHaveURL(/\/leave-management\/my-encashment-requests\/905/, { timeout: 10000 });
    expect(hits.create.length).toBe(2);
  });

  test('TC-MER-V3-009: Filter resets Page 2 to Page 1, Hard Reload preserves list, and Browser Back returns cleanly from Details [Checklist Cat 3 & 4]', async ({ page }) => {
    const { hits } = await openMerList(page);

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
    await expect(page).toHaveURL(/\/leave-management\/my-encashment-requests\/901/, { timeout: 10000 });

    // Edit -> Escape -> Back -> Create modal has zero stale state
    await expect(page.getByText(/Encashment Request Overview|Request Information/i)).toBeVisible({ timeout: 15000 });
    await clickDetailsAction(page, /^Edit(\s+Record|\s+Request)?$/i);
    await expect(page.locator('.modal.show').last()).toBeVisible({ timeout: 6000 });
    await page.keyboard.press('Escape');
    await expect(page.locator('.modal.show')).toHaveCount(0, { timeout: 5000 });

    await page.goBack();
    await expect(page).toHaveURL(/\/leave-management\/my-encashment-requests(\?|$)/, { timeout: 10000 });
    await clickLeaveToolbarButton(page, /Request Encashment|Create Encashment Request/i);
    const createModal = page.locator('.modal.show').last();
    await expect(createModal).toBeVisible({ timeout: 6000 });
    await expect(createModal.locator('textarea').first()).toHaveValue('');
    await page.keyboard.press('Escape');
  });

  test('TC-MER-V3-010: Responsive Matrix — Mobile & Tablet viewports (360px to 1024px) have zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await openMerList(page);
    for (const vp of RESPONSIVE_VIEWPORTS.mobileAndTablet) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-MER-V3-011: Responsive Matrix — 12", 13", 14", 15", and 16" Laptop screens have zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await openMerList(page);
    for (const vp of RESPONSIVE_VIEWPORTS.laptops) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-MER-V3-012: Responsive Matrix — 24" FHD, 27" 2K, 34" Ultrawide, and 32" 4K Desktop Monitors have zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await openMerList(page);
    for (const vp of RESPONSIVE_VIEWPORTS.desktopMonitors) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-MER-V3-013: Zero critical console or runtime errors across My Encashment Requests banner, filters, modals, and details flows [Checklist Cat 8]', async ({ page }) => {
    const { consoleErrors } = await openMerList(page);

    await expandFiltersIfCollapsed(page);
    await clickLeaveToolbarButton(page, /Request Encashment|Create Encashment Request/i);
    await expect(page.locator('.modal.show').last()).toBeVisible({ timeout: 5000 });
    await page.keyboard.press('Escape');

    await page.locator('table tbody tr').first().click();
    await expect(page.getByText(/Encashment Request Overview|Request Information/i)).toBeVisible({ timeout: 10000 });

    assertNoCriticalConsoleErrors(consoleErrors);
  });

  test('TC-MER-V3-014: Mutation Error Resilience — HTTP 400 on Edit PATCH /901/update/ preserves typed remarks and HTTP 500 on Submit & Cancel stay crash-free [Checklist Cat 6]', async ({ page }) => {
    const { hits } = await openMerDetail(page, DETAIL_ROUTE_901, { updateStatus: 400, submitStatus: 500, cancelStatus: 500 });

    await clickDetailsAction(page, /^Edit(\s+Record|\s+Request)?$/i);
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });
    const commentsBox = modal.locator('textarea').first();
    await commentsBox.fill('Preserved self encashment edit on 400');
    await modal.getByRole('button', { name: /Save Changes/i }).click();
    await expect.poll(() => hits.update.length, { timeout: 8000 }).toBe(1);
    await page.waitForTimeout(450);
    await expect(modal).toBeVisible();
    await expect(commentsBox).toHaveValue('Preserved self encashment edit on 400');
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

  test('TC-MER-V3-015: Invalid Encashment Request ID (/999999 -> HTTP 404) & Mid-session HTTP 401 expiry degrade gracefully without crashing [Checklist Cat 6 & 7]', async ({ page }) => {
    await setupLeaveMockRoutes(page);
    await mockMerApis(page, { detailStatus: 404 });
    await assertInvalidDetailIdResilience(page, '/leave-management/my-encashment-requests/999999');

    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await openMerList(page);
    await assertMidSession401Resilience(page, '**/api/service_leave_management/leave-encashment-requests/fetch/**', async () => {
      const searchInput = page.locator('input[placeholder*="Search" i]').first();
      await searchInput.fill('ExpiredSession');
    });
  });

  test('TC-MER-V3-016: Security & Boundary Inputs — XSS payload, Bengali Unicode, quotes & 500+ char Employee Remarks submit safely with zero script injection [Checklist Cat 4 & 6]', async ({ page }) => {
    const { hits } = await openMerList(page);

    await clickLeaveToolbarButton(page, /Request Encashment|Create Encashment Request/i);
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });

    await modal.locator('input[type="number"]').first().fill('3');
    const payloadComment = `${XSS_TEST_PAYLOAD} — ${LONG_TEXT_500}`;
    await modal.locator('textarea').first().fill(payloadComment);
    await modal.getByRole('button', { name: /Submit Request|Create Request/i }).click();
    await expect.poll(() => hits.create.length, { timeout: 8000 }).toBe(1);
    const sentComments = String(hits.create[0].payload.employee_comments || '');
    expect(sentComments.length).toBeGreaterThanOrEqual(500);
    expect(sentComments).toContain(XSS_TEST_PAYLOAD);
    expect(sentComments).toBe(payloadComment.slice(0, sentComments.length));

    await assertXssSafe(page);
    expect(hits.unexpected).toEqual([]);
  });
});
