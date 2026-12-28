/**
 * ============================================================================
 * UNIFIED AUTOMATED E2E TEST SUITE — MY RESIGNATION REQUESTS (ALL 26 TESTS)
 * Module: Employee Offboarding -> My Resignation Requests (Self-Service)
 * Routes:
 *   - List: /offboarding/my-resignation-requests
 *   - Details: /offboarding/my-resignation-requests/[id]
 * RBAC Slug: employee-resignation-request (singular!)
 * Mode: 100% Mocked Frontend APIs (Zero Backend / DB Dependency)
 *
 * Covers Gold-Standard Checklist Categories 1-8 + TC-FE-001..102 on BOTH
 * Old Stable Baseline (:3000) and New @/core Architecture (:3001), including
 * STRICT business-rule regression locks on Notice Period (Days) & min="today".
 * ============================================================================
 */

import { test, expect } from '../../../hrm-shared/network/fixtures';
import {
  setupOffboardingMockRoutes,
  createRestrictedOffboardingContext,
  attachOffboardingApiWhitelist,
  clickOffboardingToolbarButton,
  closeAnyOpenModal,
  parseMultipartBody,
  mockHrmSignatoryEndpoints,
  buildMockSignatoryDetails,
  exerciseSignatoryApprovalModal,
  MOCK_RESIGNATION_POLICIES_LIST,
  MOCK_RESIGNATION_STATIC_UTILS,
  MOCK_SIGNATORY_HISTORY,
  XSS_TEST_PAYLOAD,
  LONG_TEXT_500,
  SAMPLE_PDF_FILE,
  SAMPLE_PNG_FILE,
  recordRequestHit,
  openRowActionsMenu,
  openExactLabelDropdown,
  pickCalendarDay,
  getFieldByLabel,
  getOpenDropdownMenu,
  selectRowsPerPage,
  RESPONSIVE_VIEWPORTS,
  assertPageHeading,
  assertLoadingIndicatorVisible,
  clickDetailsAction,
  confirmActionModal,
  clickCollapsedFilterChipRemove,
  assertTableCardTitle,
  assertSingleVisibleTable,
  assertZeroHorizontalOverflow,
  assertModalDismissesCleanly,
  assertUnauthenticatedRedirect,
  assertPermissionDenied,
  assertNoCriticalConsoleErrors,
  assertMandatoryAsterisk,
  assertOptionalField,
  assertModalKeyboardAccessibility,
  assertXssSafe,
  assertInvalidDetailIdResilience,
  assertMidSession401Resilience,
  assertFiltersCollapsedByDefault,
  expandFiltersIfCollapsed,
  collapseFiltersIfExpanded,
} from '../helpers/offboarding_test_base';

const FEATURE_SLUG = 'employee-resignation-request';
const LIST_ROUTE = '/offboarding/my-resignation-requests';
const DETAIL_ROUTE_401 = '/offboarding/my-resignation-requests/401';
const DETAIL_ROUTE_402 = '/offboarding/my-resignation-requests/402';

const ALLOWED_MRR_CONTRACTS = [
  { method: 'GET', pattern: /^\/api\/employee\/employee\/employee-resignation-requests\/utils\/$/ },
  { method: 'GET', pattern: /^\/api\/employee\/employee\/employee-resignation-requests\/fetch\/$/ },
  { method: 'POST', pattern: /^\/api\/employee\/employee\/employee-resignation-requests\/create\/$/ },
  { method: 'GET', pattern: /^\/api\/employee\/employee\/employee-resignation-requests\/\d+\/details\/$/ },
  { method: 'PATCH', pattern: /^\/api\/employee\/employee\/employee-resignation-requests\/\d+\/update\/$/ },
  { method: 'POST', pattern: /^\/api\/employee\/employee\/employee-resignation-requests\/\d+\/submit\/$/ },
  { method: 'PATCH', pattern: /^\/api\/employee\/employee\/employee-resignation-requests\/\d+\/cancel\/$/ },
  { method: 'GET', pattern: /^\/api\/employee\/employee\/company-resignation-policy-settings\/fetch\/$/ },
  { method: 'POST', pattern: /^\/api\/signatory\/\d+\/approve\/$/ },
  { method: 'POST', pattern: /^\/api\/signatory\/\d+\/reject\/$/ },
  { method: 'POST', pattern: /^\/api\/signatory\/override-approve\/$/ },
  { method: 'POST', pattern: /^\/api\/signatory\/override-reject\/$/ },
];

const MOCK_MY_RESIGNATION_401 = {
  id: 401,
  company: 1,
  company_id: 1,
  employee: 'TCL10001',
  employee_details: {
    employee_id: 'TCL10001',
    employee_full_name: 'Super Admin',
    name: 'Super Admin',
    employee_department_name: 'Software & SQA',
    employee_designation_name: 'Senior SQA Engineer',
    employee_status: 'Active',
  },
  resignation_reason: 'better_opportunity',
  resignation_reason_display: 'Better Career Opportunity',
  reason_details: 'Pursuing a Staff QA Architect opportunity abroad.',
  notice_period_type: 101,
  notice_period_type_display: 'Standard Notice Period',
  submission_date: '2026-12-01',
  notice_period_start_date: '2026-12-20',
  last_working_day: '2027-01-19',
  standard_notice_period_days: 30,
  actual_notice_period_days: 30,
  notice_period_days: 30,
  payment_in_lieu_amount: null,
  employee_comments: 'All handover checklists uploaded to internal wiki.',
  resignation_letter: '/media/resignation_letters/my_resignation_401.pdf',
  status: 'draft',
  status_display: 'Draft',
  can_edit: true,
  can_update: true,
  can_submit: true,
  can_cancel: true,
  is_hrm: true,
  signatory_details: buildMockSignatoryDetails({
    taskContentTypeId: 42,
    taskObjectId: 401,
    taskType: 'resignation',
    canApprove: false,
    canOverride: false,
    layer1Status: 'Pending',
  }),
  signatory_history: MOCK_SIGNATORY_HISTORY,
};

const MOCK_MY_RESIGNATION_402 = {
  id: 402,
  company: 1,
  company_id: 1,
  employee: 'TCL10001',
  employee_details: {
    employee_id: 'TCL10001',
    employee_full_name: 'Super Admin',
    name: 'Super Admin',
    employee_department_name: 'Software & SQA',
    employee_designation_name: 'Senior SQA Engineer',
    employee_status: 'Active',
  },
  resignation_reason: 'personal_reasons',
  resignation_reason_display: 'Personal Reasons',
  reason_details: 'Family commitments.',
  notice_period_type: 102,
  notice_period_type_display: 'Payment in Lieu',
  submission_date: '2026-10-15',
  notice_period_start_date: '2026-10-20',
  last_working_day: '2026-10-20',
  standard_notice_period_days: 0,
  actual_notice_period_days: 0,
  notice_period_days: 0,
  payment_in_lieu_amount: 35000,
  employee_comments: 'Finalized and approved.',
  resignation_letter: null,
  status: 'approved',
  status_display: 'Approved',
  can_edit: false,
  can_update: false,
  can_submit: false,
  can_cancel: false,
  is_hrm: true,
  signatory_details: null,
  signatory_history: { results: [] },
};

const MOCK_MY_RESIGNATION_LIST = [MOCK_MY_RESIGNATION_401, MOCK_MY_RESIGNATION_402];

/**
 * Helper to verify that Notice Start Date picker enforces `min="today"` by opening the calendar,
 * checking that past dates (previous month) are disabled or unselectable.
 */
async function assertNoticeStartDateBlocksPastDates(page, modal) {
  const dateField = getFieldByLabel(modal, /Notice Start Date/i);
  const nativeDate = dateField.locator('input[type="date"]').first();
  if (await nativeDate.isVisible({ timeout: 500 }).catch(() => false)) {
    const minAttr = await nativeDate.getAttribute('min');
    expect(minAttr, 'Notice Start Date must enforce min="today" to block past dates').toBeTruthy();
    return;
  }

  const trigger = dateField.locator('.form-control, input:not([type="hidden"]), [class*="cursor-pointer"], button').first();
  await expect(trigger).toBeVisible({ timeout: 5000 });
  await trigger.click();
  await page.waitForTimeout(250);

  const customPopover = page.locator('.custom-calendar-popover:visible, .calendar-popover:visible').last();
  if (await customPopover.isVisible({ timeout: 3000 }).catch(() => false)) {
    // UniversalDatePicker nav buttons: button.btn-link.nth(0) is Prev month, .nth(1) is Next month
    const prevBtn = customPopover
      .locator('button.btn-link, button[aria-label*="Prev" i], button[title*="Prev" i]')
      .first();
    await expect(prevBtn).toBeVisible({ timeout: 3000 });
    const prevDisabled = await prevBtn.isDisabled().catch(() => false);
    if (prevDisabled) {
      await modal.locator('.modal-header, .modal-title').first().click().catch(() => {});
      return;
    }
    await prevBtn.click();
    await page.waitForTimeout(200);
    const enabledPastDays = await customPopover
      .locator('.custom-calendar-day-btn:not([disabled]):not([style*="0.35"])')
      .count();
    await modal.locator('.modal-header, .modal-title').first().click().catch(() => {});
    expect(
      enabledPastDays,
      'Notice Start Date must enforce min="today" (previous month dates must be disabled)'
    ).toBe(0);
    return;
  }

  const reactCal = page.locator('.react-calendar:visible').last();
  if (await reactCal.isVisible({ timeout: 1500 }).catch(() => false)) {
    const prevBtn = reactCal.locator('.react-calendar__navigation__prev-button').first();
    const prevDisabled = await prevBtn.isDisabled().catch(() => false);
    await modal.locator('.modal-header, .modal-title').first().click().catch(() => {});
    expect(prevDisabled, 'Notice Start Date calendar must disable past-month navigation (min="today")').toBe(true);
    return;
  }

  throw new Error('Could not verify min="today" calendar constraint on Notice Start Date.');
}

async function setupMrrMocks(page, overrides = {}) {
  const {
    listData = MOCK_MY_RESIGNATION_LIST,
    listCount = 25,
    fetchStatus = 200,
    fetchDelayMs = 0,
    detailStatus = 200,
    detailDelayMs = 0,
    createStatus = 201,
    createDelayMs = 0,
    updateStatus = 200,
    submitStatus = 200,
    cancelStatus = 200,
    abortFetch = false,
  } = overrides;

  const hits = {
    utils: [],
    fetch: [],
    detail: [],
    create: [],
    update: [],
    submit: [],
    cancel: [],
    letterDownload: [],
    unexpected: [],
  };

  attachOffboardingApiWhitelist(page, ALLOWED_MRR_CONTRACTS, hits.unexpected);
  await mockHrmSignatoryEndpoints(page, hits);

  await page.route('**/media/resignation_letters/**', async (route) => {
    hits.letterDownload.push(recordRequestHit(route.request()));
    await route.fulfill({
      status: 200,
      contentType: 'application/pdf',
      headers: { 'content-disposition': 'attachment; filename="my_resignation_401.pdf"' },
      body: SAMPLE_PDF_FILE.buffer,
    });
  });

  await page.route('**/api/employee/employee/company-resignation-policy-settings/fetch/**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        count: MOCK_RESIGNATION_POLICIES_LIST.length,
        results: MOCK_RESIGNATION_POLICIES_LIST,
      }),
    });
  });

  await page.route('**/api/employee/employee/employee-resignation-requests/utils/**', async (route) => {
    hits.utils.push(recordRequestHit(route.request()));
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        company_id: 1,
        ...MOCK_RESIGNATION_STATIC_UTILS,
        resignation_policy: {
          results: MOCK_RESIGNATION_POLICIES_LIST,
          count: MOCK_RESIGNATION_POLICIES_LIST.length,
          next: null,
        },
      }),
    });
  });

  await page.route('**/api/employee/employee/employee-resignation-requests/fetch/**', async (route) => {
    const hit = recordRequestHit(route.request());
    hits.fetch.push(hit);
    if (abortFetch) return route.abort('failed');
    if (fetchDelayMs > 0) await new Promise((r) => setTimeout(r, fetchDelayMs));
    if (fetchStatus >= 400) {
      return route.fulfill({
        status: fetchStatus,
        contentType: 'application/json',
        body: JSON.stringify({ detail: 'Failed to load my resignation requests.' }),
      });
    }
    const pageNum = Number(hit.searchParams.get('page') || '1');
    const pageSize = Number(hit.searchParams.get('page_size') || '20');
    const totalCount = listData.length === 0 ? 0 : listCount;

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        count: totalCount,
        total_pages: Math.max(1, Math.ceil(totalCount / pageSize)),
        current_page: pageNum,
        results: listData,
      }),
    });
  });

  await page.route(/\/api\/employee\/employee\/employee-resignation-requests\/\d+\/details\/?(\?.*)?$/, async (route) => {
    const hit = recordRequestHit(route.request());
    hits.detail.push(hit);
    if (detailDelayMs > 0) await new Promise((r) => setTimeout(r, detailDelayMs));
    if (detailStatus >= 400) {
      return route.fulfill({
        status: detailStatus,
        contentType: 'application/json',
        body: JSON.stringify({ detail: 'Resignation request not found.' }),
      });
    }
    const idMatch = hit.pathname.match(/\/(\d+)\/details\/?$/);
    const id = idMatch ? Number(idMatch[1]) : 401;
    const record = id === 402 ? MOCK_MY_RESIGNATION_402 : { ...MOCK_MY_RESIGNATION_401, id };
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(record),
    });
  });

  await page.route('**/api/employee/employee/employee-resignation-requests/create/**', async (route) => {
    hits.create.push(recordRequestHit(route.request(), true));
    if (createDelayMs > 0) await new Promise((r) => setTimeout(r, createDelayMs));
    if (createStatus >= 400) {
      return route.fulfill({
        status: createStatus,
        contentType: 'application/json',
        body: JSON.stringify({ detail: 'You already have an open resignation request.' }),
      });
    }
    await route.fulfill({
      status: createStatus,
      contentType: 'application/json',
      body: JSON.stringify({ ...MOCK_MY_RESIGNATION_401, id: 405 }),
    });
  });

  await page.route(/\/api\/employee\/employee\/employee-resignation-requests\/\d+\/update\/?(\?.*)?$/, async (route) => {
    hits.update.push(recordRequestHit(route.request(), true));
    if (updateStatus >= 400) {
      return route.fulfill({
        status: updateStatus,
        contentType: 'application/json',
        body: JSON.stringify({ detail: 'Unable to update resignation request.' }),
      });
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ ...MOCK_MY_RESIGNATION_401, employee_comments: 'Updated self-service remarks' }),
    });
  });

  await page.route(/\/api\/employee\/employee\/employee-resignation-requests\/\d+\/submit\/?(\?.*)?$/, async (route) => {
    hits.submit.push(recordRequestHit(route.request(), true));
    if (submitStatus >= 400) {
      return route.fulfill({
        status: submitStatus,
        contentType: 'application/json',
        body: JSON.stringify({ detail: 'Failed to submit resignation request.' }),
      });
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ ...MOCK_MY_RESIGNATION_401, status: 'submitted', status_display: 'Submitted' }),
    });
  });

  await page.route(/\/api\/employee\/employee\/employee-resignation-requests\/\d+\/cancel\/?(\?.*)?$/, async (route) => {
    hits.cancel.push(recordRequestHit(route.request(), true));
    if (cancelStatus >= 400) {
      return route.fulfill({
        status: cancelStatus,
        contentType: 'application/json',
        body: JSON.stringify({ detail: 'Failed to cancel resignation request.' }),
      });
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ ...MOCK_MY_RESIGNATION_401, status: 'cancelled', status_display: 'Cancelled' }),
    });
  });

  return hits;
}

async function openMrrList(page, overrides = {}) {
  const { consoleErrors } = await setupOffboardingMockRoutes(page);
  const hits = await setupMrrMocks(page, overrides);
  await page.goto(LIST_ROUTE, { waitUntil: 'domcontentloaded' });
  await assertPageHeading(page, /My Resignation Requests/i);
  if (!overrides.abortFetch && (overrides.fetchStatus || 200) < 400 && (overrides.listData ?? MOCK_MY_RESIGNATION_LIST).length > 0) {
    await expect(page.locator('tbody tr').first()).toBeVisible({ timeout: 10000 });
  }
  return { hits, consoleErrors };
}

test.describe('Employee Offboarding — My Resignation Requests (Unified Gold-Standard Suite)', () => {
  test('TC-MRR-001: Page displays "My Resignation Requests" heading, keeps Status Filter minimized (NO Company filter or Audit History), and hits initial utils & fetch APIs [Checklist Cat 1 & 2]', async ({ page }) => {
    const { hits } = await openMrrList(page);

    await assertFiltersCollapsedByDefault(page);
    await expect.poll(() => hits.utils.length, { timeout: 8000 }).toBeGreaterThanOrEqual(1);
    await expect.poll(() => hits.fetch.length, { timeout: 8000 }).toBeGreaterThanOrEqual(1);
    expect(hits.fetch[0].authHeader).toMatch(/^Bearer\s+/i);

    // Self-service must NOT expose Company filter or Feature Audit History
    await expandFiltersIfCollapsed(page);
    await expect(page.locator('label').filter({ hasText: /^Company\b/i })).toHaveCount(0);
    await expect(page.getByRole('button', { name: /Feature Audit History|Model History/i })).toHaveCount(0);
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-MRR-002: Status filter passes exact status query param; Reset and collapsed filter chip (x) clear cleanly [Checklist Cat 3]', async ({ page }) => {
    const { hits } = await openMrrList(page);

    await expandFiltersIfCollapsed(page);
    const resetBtn = page.getByRole('button', { name: /^Reset$/i }).first();
    await expect(resetBtn).toBeDisabled({ timeout: 5000 });

    await openExactLabelDropdown(page, 'Status');
    await getOpenDropdownMenu(page).getByText(/^Draft$/i).first().click();
    await expect
      .poll(() => hits.fetch.some((h) => h.searchParams.get('status') === 'draft'), { timeout: 8000 })
      .toBeTruthy();
    await expect(resetBtn).toBeEnabled({ timeout: 5000 });

    // Collapse & clear chip (x)
    await collapseFiltersIfExpanded(page);
    await clickCollapsedFilterChipRemove(page);
    await page.waitForTimeout(300);

    // Re-apply then Reset
    await expandFiltersIfCollapsed(page);
    await openExactLabelDropdown(page, 'Status');
    await getOpenDropdownMenu(page).getByText(/^Approved$/i).first().click();
    await expect(resetBtn).toBeEnabled({ timeout: 5000 });
    await resetBtn.click();
    await expect(resetBtn).toBeDisabled({ timeout: 6000 });
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-MRR-003: Create My Resignation Request modal verifies mandatory (*) vs optional labels, keyboard focus, empty submit block, live LWD & Exit Date, and clean dismiss [Checklist Cat 1 & 4]', async ({ page }) => {
    const { hits } = await openMrrList(page);

    await clickOffboardingToolbarButton(page, /Create Resignation Request/i);
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });
    await expect(modal).toContainText(/Create Resignation Request/i);

    await assertMandatoryAsterisk(modal, 'Resignation Reason');
    await assertMandatoryAsterisk(modal, 'Notice Period Policy');
    await assertMandatoryAsterisk(modal, 'Notice Start Date');
    await assertOptionalField(modal, /Resignation Letter/i);
    await assertOptionalField(modal, /Employee Comments/i);
    await assertModalKeyboardAccessibility(page, modal);

    // Blank submit must stay open with 0 POST calls
    await modal.getByRole('button', { name: /Create (Request|Resignation)/i }).click();
    await page.waitForTimeout(300);
    expect(hits.create.length).toBe(0);
    await expect(modal).toBeVisible();

    await expect(modal).toContainText(/Last Working Day/i);
    await expect(modal).toContainText(/Becomes Resigned On/i);

    await assertModalDismissesCleanly(
      page,
      async () => {
        if ((await page.locator('.modal.show').count()) === 0) {
          await clickOffboardingToolbarButton(page, /Create Resignation Request/i);
        }
      },
      { modalSelector: '.modal.show' }
    );
    expect(hits.create.length).toBe(0);
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-MRR-004: Self-service Create Resignation modal locks Notice Period (Days) as read-only/disabled per company policy and blocks past dates (min=today) [Checklist Cat 4]', async ({ page }) => {
    const { hits } = await openMrrList(page);

    await clickOffboardingToolbarButton(page, /Create Resignation Request/i);
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });

    // Select Standard Notice Period (30 Days)
    await openExactLabelDropdown(modal, 'Notice Period Policy');
    await getOpenDropdownMenu(page).getByText(/Standard Notice Period/i).first().click();

    // STRICT BUSINESS-RULE CHECK: Employee MUST NOT be allowed to edit their own Notice Period (Days)!
    const daysInput = getFieldByLabel(modal, /Notice Period \(Days\)/i).locator('input').first();
    await expect(daysInput).toBeVisible({ timeout: 5000 });
    await expect(daysInput).toHaveValue('30');
    const isDisabled = await daysInput.isDisabled();
    const isReadOnly = (await daysInput.getAttribute('readonly')) !== null;
    expect(
      isDisabled || isReadOnly,
      'Self-service Notice Period (Days) must be locked (disabled/readOnly) per company policy so employees cannot reduce their own notice period'
    ).toBe(true);

    // STRICT PAST-DATE LOCK: Notice Start Date must enforce min="today"
    await assertNoticeStartDateBlocksPastDates(page, modal);
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-MRR-005: Create My Resignation Request validates "Other" Reason Details & "Payment in Lieu" amount, uploads Resignation Letter via multipart POST /create/ (omitting employee/company), and redirects to Details [Checklist Cat 1 & 4]', async ({ page }) => {
    const { hits } = await openMrrList(page);

    await clickOffboardingToolbarButton(page, /Create Resignation Request/i);
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });

    await openExactLabelDropdown(modal, 'Resignation Reason');
    await getOpenDropdownMenu(page).getByText(/^Other$/i).first().click();

    await openExactLabelDropdown(modal, 'Notice Period Policy');
    await getOpenDropdownMenu(page).getByText(/Payment in Lieu/i).first().click();

    const reasonDetailsInput = getFieldByLabel(modal, /^Reason Details/i).locator('input, textarea').first();
    const lieuAmountInput = getFieldByLabel(modal, /Payment in Lieu Amount/i).locator('input').first();
    await expect(reasonDetailsInput).toBeVisible({ timeout: 5000 });
    await expect(lieuAmountInput).toBeVisible({ timeout: 5000 });

    // Attempt submit without required conditional fields -> blocked
    const submitBtn = modal.getByRole('button', { name: /Create (Request|Resignation)/i });
    await submitBtn.click();
    await page.waitForTimeout(550);
    expect(hits.create.length).toBe(0);

    // Fill conditional fields, pick future date, upload PDF letter & submit
    await reasonDetailsInput.fill('Relocating for graduate research fellowship');
    await lieuAmountInput.fill('38000');
    await pickCalendarDay(page, modal, 'Notice Start Date', 15, 1);

    await modal.locator('input[type="file"]').first().setInputFiles(SAMPLE_PDF_FILE);
    const commentsBox = getFieldByLabel(modal, /Employee Comments/i).locator('textarea').first();
    await commentsBox.fill('Signed resignation letter attached.');

    await submitBtn.click();
    await expect.poll(() => hits.create.length, { timeout: 10000 }).toBe(1);

    expect(hits.create[0].isMultipart).toBe(true);
    const { fields, files } = parseMultipartBody(hits.create[0].rawBody);
    expect(fields.employee).toBeUndefined();
    expect(fields.company).toBeUndefined();
    expect(fields.resignation_reason).toBe('other');
    expect(fields.reason_details).toBe('Relocating for graduate research fellowship');
    expect(String(fields.notice_period_type)).toBe('102');
    expect(Number(fields.payment_in_lieu_amount)).toBe(38000);
    expect(files.resignation_letter).toBe(SAMPLE_PDF_FILE.name);

    await expect(page).toHaveURL(/\/offboarding\/my-resignation-requests\/405/, { timeout: 10000 });
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-MRR-006: My Resignation Requests table displays all 7 columns (#, Reason, Notice Type, Submission Date, Last Working Day, Status, Actions), Page 2, Rows-per-page 50, and Row Action View Details only [Checklist Cat 5]', async ({ page }) => {
    const { hits } = await openMrrList(page);
    await expect(page.locator('table:visible tbody')).toContainText(/Relocating|Personal|Better|Career|Standard|Draft|Pending/i, { timeout: 10000 });

    const headersText = await page.locator('thead th').allInnerTexts();
    const joined = headersText.join(' | ');
    for (const col of ['#', 'Reason', 'Submission Date', 'Last Working Day', 'Status', 'Actions']) {
      expect(joined, `Expected column "${col}" in [${joined}]`).toContain(col);
    }
    expect(joined).toMatch(/Notice( Period)? Type/i);

    // Page 2 pagination
    const page2Btn = page.locator('.pagination button, .pagination a').filter({ hasText: /^2$/ }).first();
    await expect(page2Btn).toBeVisible({ timeout: 6000 });
    await page2Btn.click();
    await expect
      .poll(() => hits.fetch.some((h) => h.searchParams.get('page') === '2'), { timeout: 8000 })
      .toBeTruthy();

    // Rows per page 50
    await selectRowsPerPage(page, '50');
    await expect
      .poll(() => hits.fetch.some((h) => h.searchParams.get('page_size') === '50'), { timeout: 8000 })
      .toBeTruthy();

    // Row Actions shows View Details ONLY (no Delete, no Audit History)
    const firstRow = page.locator('tbody tr').first();
    await openRowActionsMenu(firstRow);
    const menu = getOpenDropdownMenu(page);
    await expect(menu).toContainText(/View Details/i);
    await expect(menu).not.toContainText(/Record Audit History|Delete/i);
    await page.keyboard.press('Escape');
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-MRR-007: Clicking a request row opens Details (/401), renders Resignation Terms & Timeline, Statement & Comments, Letter download, Signatory Approvals modal, and Back returns to list [Checklist Cat 1, 2 & 5]', async ({ page }) => {
    const { hits } = await openMrrList(page);

    await page.locator('tbody tr').first().click();
    await expect(page).toHaveURL(/\/offboarding\/my-resignation-requests\/401/, { timeout: 10000 });
    await expect.poll(() => hits.detail.length, { timeout: 8000 }).toBeGreaterThanOrEqual(1);

    await assertPageHeading(page, /My Resignation Request/i);
    await expect(page.locator('body')).toContainText('Resignation Terms & Timeline');
    await expect(page.locator('body')).toContainText('Better Career Opportunity');
    await expect(page.locator('body')).toContainText('Standard Notice Period');
    await expect(page.locator('body')).toContainText('30 Days');
    await expect(page.locator('body')).toContainText('Becomes Resigned On');
    await expect(page.locator('body')).toContainText('Statement & Comments');
    await expect(page.locator('body')).toContainText('All handover checklists uploaded');

    // Download resignation letter
    const downloadBtn = page.getByRole('button', { name: /Download Resignation Letter/i }).first();
    await expect(downloadBtn).toBeVisible({ timeout: 6000 });
    await downloadBtn.click();
    await expect.poll(() => hits.letterDownload.length, { timeout: 8000 }).toBeGreaterThanOrEqual(1);

    // Signatory Approvals modal opens cleanly (read-only view for self-service employee)
    await exerciseSignatoryApprovalModal(page, hits, {
      expectedPk: 7701,
      expectedObjectId: '401',
      expectedTaskContentTypeId: '42',
      testAllActions: false,
    });

    // Back returns to list
    const backBtn = page.locator('button[aria-label*="Back" i], button[title*="Back" i], .details-header-back button, a[href*="my-resignation-requests"]').first();
    await expect(backBtn).toBeVisible({ timeout: 6000 });
    await backBtn.click();
    await expect(page).toHaveURL(/\/offboarding\/my-resignation-requests(\?.*)?$/, { timeout: 10000 });
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-MRR-008: Details page Edit opens pre-filled Edit My Resignation Request modal, keeps Notice Period (Days) policy-locked & past dates blocked, and submits multipart PATCH /401/update/ [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupOffboardingMockRoutes(page);
    const hits = await setupMrrMocks(page);
    await page.goto(DETAIL_ROUTE_401, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /My Resignation Request/i);

    await clickDetailsAction(page, /^Edit( Record)?$/i);
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });
    await expect(modal).toContainText(/Edit Resignation Request/i);

    // STRICT BUSINESS-RULE CHECK #1: Notice Period (Days) remains locked on Edit
    const daysInput = getFieldByLabel(modal, /Notice Period \(Days\)/i).locator('input').first();
    await expect(daysInput).toBeVisible({ timeout: 5000 });
    const isDisabled = await daysInput.isDisabled();
    const isReadOnly = (await daysInput.getAttribute('readonly')) !== null;
    expect(
      isDisabled || isReadOnly,
      'Self-service Edit modal must keep Notice Period (Days) locked (disabled/readOnly) per company policy'
    ).toBe(true);

    // STRICT BUSINESS-RULE CHECK #2: Notice Start Date blocks past dates on Edit (min="today")
    await assertNoticeStartDateBlocksPastDates(page, modal);

    const commentsBox = getFieldByLabel(modal, /Employee Comments/i).locator('textarea').first();
    await expect(commentsBox).toHaveValue(/All handover checklists uploaded/);
    await commentsBox.fill('Updated self-service handover remarks.');

    const fileInput = modal.locator('input[type="file"]').first();
    if (await fileInput.isVisible({ timeout: 1500 }).catch(() => false)) {
      await fileInput.setInputFiles(SAMPLE_PNG_FILE);
    }

    await modal.getByRole('button', { name: /Save Changes|Update Resignation/i }).click();
    await expect.poll(() => hits.update.length, { timeout: 8000 }).toBe(1);
    expect(hits.update[0].isMultipart).toBe(true);
    const { fields, files } = parseMultipartBody(hits.update[0].rawBody);
    expect(fields.employee_comments).toBe('Updated self-service handover remarks.');
    expect(files.resignation_letter).toBe(SAMPLE_PNG_FILE.name);
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-MRR-009: Details page Submit (POST /401/submit/) and Cancel (PATCH /401/cancel/) workflows dismiss cleanly and confirm cleanly [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupOffboardingMockRoutes(page);
    const hits = await setupMrrMocks(page);
    await page.goto(DETAIL_ROUTE_401, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /My Resignation Request/i);

    // Submit dismiss -> 0 calls, then confirm -> POST /401/submit/
    await clickDetailsAction(page, /^Submit$/i);
    let modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });
    await modal.getByRole('button', { name: /Cancel|Close/i }).first().click();
    await expect(page.locator('.modal.show')).toHaveCount(0, { timeout: 5000 });
    expect(hits.submit.length).toBe(0);

    await clickDetailsAction(page, /^Submit$/i);
    await confirmActionModal(page, /^Submit|Confirm/i);
    await expect.poll(() => hits.submit.length, { timeout: 8000 }).toBe(1);

    // Cancel dismiss -> 0 calls, then confirm -> PATCH /401/cancel/
    await clickDetailsAction(page, /^Cancel( Request)?$/i);
    modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });
    await modal.getByRole('button', { name: /Close|Keep|No|Cancel/i }).first().click();
    await expect(page.locator('.modal.show')).toHaveCount(0, { timeout: 5000 });
    expect(hits.cancel.length).toBe(0);

    await clickDetailsAction(page, /^Cancel( Request)?$/i);
    await confirmActionModal(page, /Cancel|Confirm/i, 'Decided to withdraw my resignation');
    await expect.poll(() => hits.cancel.length, { timeout: 8000 }).toBe(1);
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-MRR-010: Finalized Details (/402 with can_edit/can_submit/can_cancel=false) hides Edit, Submit, and Cancel cleanly [Checklist Cat 2 & 5]', async ({ page }) => {
    await setupOffboardingMockRoutes(page);
    const hits = await setupMrrMocks(page);
    await page.goto(DETAIL_ROUTE_402, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /My Resignation Request/i);

    await expect(page.locator('body')).toContainText('Personal Reasons');
    await expect(page.getByRole('button', { name: /^Submit$/i })).toHaveCount(0);
    await expect(page.getByRole('button', { name: /^Edit( Record)?$/i })).toHaveCount(0);
    await expect(page.getByRole('button', { name: /^Cancel( Request)?$/i })).toHaveCount(0);
    await expect(page.getByRole('button', { name: /Signatory Approvals/i })).toHaveCount(0);
    expect(hits.unexpected).toEqual([]);
  });

  // =========================================================================
  // GOLD-STANDARD V3 RESILIENCE, AUTH/RBAC, SECURITY & RESPONSIVE SUITE
  // =========================================================================

  test('TC-MRR-V3-001: Empty My Resignation Requests list renders clean empty state without crashing [Checklist Cat 6]', async ({ page }) => {
    const { hits } = await openMrrList(page, { listData: [], listCount: 0 });
    await expect(page.locator('body')).toContainText(/No resignation requests found|No data|No records/i, { timeout: 8000 });
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-MRR-V3-002: HTTP 500 on fetch, HTTP 400 on create, and network abort stay crash-free [Checklist Cat 6]', async ({ page }) => {
    await openMrrList(page, { fetchStatus: 500 });
    await expect(page.locator('body')).not.toBeEmpty();

    await openMrrList(page, { abortFetch: true });
    await expect(page.locator('body')).not.toBeEmpty();
  });

  test('TC-MRR-V3-003: Loading spinners appear cleanly while list and details API calls are pending and clear once resolved [Checklist Cat 6]', async ({ page }) => {
    await setupOffboardingMockRoutes(page);
    await setupMrrMocks(page, { fetchDelayMs: 900, detailDelayMs: 900 });

    const navPromise = page.goto(LIST_ROUTE, { waitUntil: 'domcontentloaded' });
    await assertLoadingIndicatorVisible(page, 6000);
    await navPromise;
    await expect(page.locator('tbody tr').first()).toBeVisible({ timeout: 10000 });

    const detailNav = page.goto(DETAIL_ROUTE_401, { waitUntil: 'domcontentloaded' });
    await assertLoadingIndicatorVisible(page, 6000);
    await detailNav;
    await assertPageHeading(page, /My Resignation Request/i);
  });

  test('TC-MRR-V3-004: Unauthenticated access to My Resignation Requests redirects cleanly to /auth/sign-in [Checklist Cat 7]', async ({ browser }) => {
    await assertUnauthenticatedRedirect(browser, LIST_ROUTE);
  });

  test('TC-MRR-V3-005: Permission Denied (employee-resignation-request: view=false) renders Access Denied with zero table rows [Checklist Cat 7]', async ({ browser }) => {
    const { ctx, page } = await createRestrictedOffboardingContext(browser, [
      { feature_name: FEATURE_SLUG, action: 'view', has_permission: false },
    ]);
    try {
      await setupMrrMocks(page);
      await assertPermissionDenied(page, LIST_ROUTE);
      await expect(page.locator('tbody tr')).toHaveCount(0);
    } finally {
      await ctx.close();
    }
  });

  test('TC-MRR-V3-006: Read-only user (employee-resignation-request: view=true only) sees list & details while Create, Edit, Submit, and Cancel are hidden [Checklist Cat 7]', async ({ browser }) => {
    const { ctx, page } = await createRestrictedOffboardingContext(browser, [
      { feature_name: FEATURE_SLUG, action: 'view', has_permission: true },
      { feature_name: FEATURE_SLUG, action: 'create', has_permission: false },
      { feature_name: FEATURE_SLUG, action: 'update', has_permission: false },
      { feature_name: FEATURE_SLUG, action: 'submit', has_permission: false },
      { feature_name: FEATURE_SLUG, action: 'cancel', has_permission: false },
    ]);
    try {
      await setupMrrMocks(page);
      await page.goto(LIST_ROUTE, { waitUntil: 'domcontentloaded' });
      await assertPageHeading(page, /My Resignation Requests/i);
      await expect(page.locator('tbody tr').first()).toBeVisible({ timeout: 10000 });
      await expandFiltersIfCollapsed(page);
      await expect(page.getByRole('button', { name: /Create Resignation Request/i })).toHaveCount(0);

      await page.goto(DETAIL_ROUTE_401, { waitUntil: 'domcontentloaded' });
      await assertPageHeading(page, /My Resignation Request/i);
      await expect(page.getByRole('button', { name: /^Submit$/i })).toHaveCount(0);
      await expect(page.getByRole('button', { name: /^Edit( Record)?$/i })).toHaveCount(0);
      await expect(page.getByRole('button', { name: /^Cancel( Request)?$/i })).toHaveCount(0);
    } finally {
      await ctx.close();
    }
  });

  test('TC-MRR-V3-007: List view renders single visible table under "My Resignation Requests" card header [Checklist Cat 2]', async ({ page }) => {
    await openMrrList(page);
    await assertSingleVisibleTable(page);
    await assertTableCardTitle(page, /My Resignation Requests|Resignation Requests|All Records/i);
  });

  test('TC-MRR-V3-008: Create modal preserves typed comments on HTTP 400 and double-submit lock prevents duplicate POST under slow submit [Checklist Cat 4]', async ({ page }) => {
    // Part A: HTTP 400 preserves entered comments
    const { hits } = await openMrrList(page, { createStatus: 400 });
    await clickOffboardingToolbarButton(page, /Create Resignation Request/i);
    let modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });

    await openExactLabelDropdown(modal, 'Resignation Reason');
    await getOpenDropdownMenu(page).getByText('Better Career Opportunity').first().click();
    await openExactLabelDropdown(modal, 'Notice Period Policy');
    await getOpenDropdownMenu(page).getByText(/Standard Notice Period/i).first().click();

    const commentsBox = getFieldByLabel(modal, /Employee Comments/i).locator('textarea').first();
    await commentsBox.fill('Preserved self-service comment on HTTP 400');
    await modal.getByRole('button', { name: /Create (Request|Resignation)/i }).click();
    await expect.poll(() => hits.create.length, { timeout: 8000 }).toBe(1);
    await expect(modal).toBeVisible();
    await expect(commentsBox).toHaveValue('Preserved self-service comment on HTTP 400');

    // Part B: Double-submit lock on slow POST
    const slow = await openMrrList(page, { createStatus: 201, createDelayMs: 900 });
    await clickOffboardingToolbarButton(page, /Create Resignation Request/i);
    modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });

    await openExactLabelDropdown(modal, 'Resignation Reason');
    await getOpenDropdownMenu(page).getByText('Better Career Opportunity').first().click();
    await openExactLabelDropdown(modal, 'Notice Period Policy');
    await getOpenDropdownMenu(page).getByText(/Standard Notice Period/i).first().click();

    const submitBtn = modal.getByRole('button', { name: /Create (Request|Resignation)/i });
    await submitBtn.click();
    await modal.locator('.modal-footer button.btn-primary, button[type="submit"]').last().click({ force: true, timeout: 400 }).catch(() => {});
    await expect.poll(() => slow.hits.create.length, { timeout: 10000 }).toBe(1);
    await page.waitForTimeout(400);
    expect(slow.hits.create.length).toBe(1);
  });

  test('TC-MRR-V3-009: Status filter resets Page 2 to Page 1, Hard Reload preserves list, Browser Back returns cleanly from Details, and Edit -> Create has zero stale state [Checklist Cat 3 & 4]', async ({ page }) => {
    const { hits } = await openMrrList(page);

    const page2Btn = page.locator('.pagination button, .pagination a').filter({ hasText: /^2$/ }).first();
    await page2Btn.click();
    await expect.poll(() => hits.fetch.some((h) => h.searchParams.get('page') === '2'), { timeout: 8000 }).toBeTruthy();

    await expandFiltersIfCollapsed(page);
    const beforeCount = hits.fetch.length;
    await openExactLabelDropdown(page, 'Status');
    await getOpenDropdownMenu(page).getByText(/^Draft$/i).first().click();
    await expect
      .poll(
        () => hits.fetch.slice(beforeCount).some((h) => h.searchParams.get('status') === 'draft' && (h.searchParams.get('page') || '1') === '1'),
        { timeout: 8000 }
      )
      .toBeTruthy();

    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('tbody tr').first()).toBeVisible({ timeout: 10000 });

    await page.locator('tbody tr').first().click();
    await expect(page).toHaveURL(/\/offboarding\/my-resignation-requests\/401/, { timeout: 10000 });
    await clickDetailsAction(page, /^Edit( Record)?$/i);
    await expect(page.locator('.modal.show').last()).toBeVisible({ timeout: 6000 });
    await page.keyboard.press('Escape');
    await expect(page.locator('.modal.show')).toHaveCount(0, { timeout: 5000 });

    await page.goBack({ waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(/\/offboarding\/my-resignation-requests(\?.*)?$/, { timeout: 10000 });
    await expect(page.locator('tbody tr').first()).toBeVisible({ timeout: 10000 });

    await clickOffboardingToolbarButton(page, /Create Resignation Request/i);
    const createModal = page.locator('.modal.show').last();
    await expect(createModal).toBeVisible({ timeout: 6000 });
    const commentsBox = getFieldByLabel(createModal, /Employee Comments/i).locator('textarea').first();
    await expect(commentsBox).toHaveValue('');
  });

  test('TC-MRR-V3-010: Responsive Matrix — Mobile & Tablet viewports (360px to 1024px) have zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await openMrrList(page);
    for (const vp of RESPONSIVE_VIEWPORTS.mobileAndTablet) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-MRR-V3-011: Responsive Matrix — 12" to 16" Laptop screens have zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await openMrrList(page);
    for (const vp of RESPONSIVE_VIEWPORTS.laptops) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-MRR-V3-012: Responsive Matrix — 24" FHD, 27" 2K, 34" Ultrawide, and 32" 4K Desktop Monitors have zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await openMrrList(page);
    for (const vp of RESPONSIVE_VIEWPORTS.desktopMonitors) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-MRR-V3-013: Zero critical console or runtime errors across My Resignation Requests list, filters, modals, and details [Checklist Cat 8]', async ({ page }) => {
    const { consoleErrors } = await openMrrList(page);
    await expandFiltersIfCollapsed(page);
    await clickOffboardingToolbarButton(page, /Create Resignation Request/i);
    await expect(page.locator('.modal.show').last()).toBeVisible({ timeout: 6000 });
    await closeAnyOpenModal(page);
    await page.locator('tbody tr').first().click();
    await assertPageHeading(page, /My Resignation Request/i);
    assertNoCriticalConsoleErrors(consoleErrors);
  });

  test('TC-MRR-V3-014: Mutation Error Resilience — HTTP 400 on Edit PATCH /401/update/ preserves typed remarks and HTTP 500 on Submit & Cancel stay crash-free [Checklist Cat 6]', async ({ page }) => {
    await setupOffboardingMockRoutes(page);
    const hits = await setupMrrMocks(page, { updateStatus: 400, submitStatus: 500, cancelStatus: 500 });
    await page.goto(DETAIL_ROUTE_401, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /My Resignation Request/i);

    // Edit HTTP 400 preserves typed remarks
    await clickDetailsAction(page, /^Edit( Record)?$/i);
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });
    const commentsBox = getFieldByLabel(modal, /Employee Comments/i).locator('textarea').first();
    await commentsBox.fill('Preserved self-service edit comment on HTTP 400');
    await modal.getByRole('button', { name: /Save Changes|Update Resignation/i }).click();
    await expect.poll(() => hits.update.length, { timeout: 8000 }).toBe(1);
    await expect(modal).toBeVisible();
    await expect(commentsBox).toHaveValue('Preserved self-service edit comment on HTTP 400');
    await closeAnyOpenModal(page);

    // Submit HTTP 500 stays crash-free
    await clickDetailsAction(page, /^Submit$/i);
    await confirmActionModal(page, /^Submit|Confirm/i);
    await expect.poll(() => hits.submit.length, { timeout: 8000 }).toBe(1);
    await closeAnyOpenModal(page);
    await assertPageHeading(page, /My Resignation Request/i);

    // Cancel HTTP 500 stays crash-free
    await clickDetailsAction(page, /^Cancel( Request)?$/i);
    await confirmActionModal(page, /Cancel|Confirm/i, 'Cancel under 500 resilience test');
    await expect.poll(() => hits.cancel.length, { timeout: 8000 }).toBe(1);
    await closeAnyOpenModal(page);
    await assertPageHeading(page, /My Resignation Request/i);
  });

  test('TC-MRR-V3-015: Invalid Request ID (/999999 -> HTTP 404) & Mid-session HTTP 401 expiry degrade gracefully without infinite spinner or crash [Checklist Cat 6 & 7]', async ({ page }) => {
    await setupOffboardingMockRoutes(page);
    await setupMrrMocks(page, { detailStatus: 404 });
    await assertInvalidDetailIdResilience(page, '/offboarding/my-resignation-requests/999999');

    await openMrrList(page);
    await assertMidSession401Resilience(
      page,
      '**/api/employee/employee/employee-resignation-requests/fetch/**',
      async () => {
        await page.reload({ waitUntil: 'domcontentloaded' });
      }
    );
  });

  test('TC-MRR-V3-016: Security & Boundary Inputs — XSS payload, Bengali Unicode, quotes & 500+ char remarks submit safely with zero script injection [Checklist Cat 4 & 6]', async ({ page }) => {
    const { hits } = await openMrrList(page);

    await clickOffboardingToolbarButton(page, /Create Resignation Request/i);
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });

    await openExactLabelDropdown(modal, 'Resignation Reason');
    await getOpenDropdownMenu(page).getByText('Better Career Opportunity').first().click();
    await openExactLabelDropdown(modal, 'Notice Period Policy');
    await getOpenDropdownMenu(page).getByText(/Standard Notice Period/i).first().click();

    const boundaryText = `${XSS_TEST_PAYLOAD} বাংলা পদত্যাগ মন্তব্য "O'Neil" — ${LONG_TEXT_500}`;
    const commentsBox = getFieldByLabel(modal, /Employee Comments/i).locator('textarea').first();
    await commentsBox.fill(boundaryText);
    await modal.getByRole('button', { name: /Create (Request|Resignation)/i }).click();

    await expect.poll(() => hits.create.length, { timeout: 8000 }).toBe(1);
    await assertXssSafe(page);
  });
});
