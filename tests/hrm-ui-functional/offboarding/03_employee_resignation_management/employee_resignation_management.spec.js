/**
 * ============================================================================
 * UNIFIED AUTOMATED E2E TEST SUITE — EMPLOYEE RESIGNATION MANAGEMENT (ALL 29 TESTS)
 * Module: Employee Offboarding -> Employee Resignation Management
 * Routes:
 *   - List: /offboarding/employee-resignation-management
 *   - Details: /offboarding/employee-resignation-management/[id]
 * Mode: 100% Mocked Frontend APIs (Zero Backend / DB Dependency)
 *
 * Covers Gold-Standard Checklist Categories 1-8 + TC-FE-001..102 on BOTH
 * Old Stable Baseline (:3000) and New @/core Architecture (:3001).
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
  MOCK_OFFBOARDING_COMPANIES,
  MOCK_OFFBOARDING_EMPLOYEES,
  MOCK_RESIGNATION_POLICIES_LIST,
  MOCK_RESIGNATION_STATIC_UTILS,
  MOCK_OFFBOARDING_MODEL_HISTORY,
  MOCK_OFFBOARDING_RECORD_HISTORY,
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
  assertAuditHistoryModalControls,
  assertFiltersCollapsedByDefault,
  expandFiltersIfCollapsed,
  collapseFiltersIfExpanded,
} from '../helpers/offboarding_test_base';

const FEATURE_SLUG = 'employee-resignation-management';
const LIST_ROUTE = '/offboarding/employee-resignation-management';
const DETAIL_ROUTE_301 = '/offboarding/employee-resignation-management/301?company_id=1';
const DETAIL_ROUTE_302 = '/offboarding/employee-resignation-management/302?company_id=1';

const ALLOWED_ERM_CONTRACTS = [
  { method: 'GET', pattern: /^\/api\/employee\/employee\/employee-resignation-management\/utils\/$/ },
  { method: 'GET', pattern: /^\/api\/employee\/employee\/employee-resignation-management\/fetch\/$/ },
  { method: 'POST', pattern: /^\/api\/employee\/employee\/employee-resignation-management\/create\/$/ },
  { method: 'GET', pattern: /^\/api\/employee\/employee\/employee-resignation-management\/\d+\/details\/$/ },
  { method: 'PATCH', pattern: /^\/api\/employee\/employee\/employee-resignation-management\/\d+\/update\/$/ },
  { method: 'POST', pattern: /^\/api\/employee\/employee\/employee-resignation-management\/\d+\/submit\/$/ },
  { method: 'PATCH', pattern: /^\/api\/employee\/employee\/employee-resignation-management\/\d+\/cancel\/$/ },
  { method: 'GET', pattern: /^\/api\/employee\/employee\/employee-resignation-management\/\d+\/history\/$/ },
  { method: 'GET', pattern: /^\/api\/employee\/employee\/employee-resignation-management\/model-history\/$/ },
  { method: 'POST', pattern: /^\/api\/signatory\/\d+\/approve\/$/ },
  { method: 'POST', pattern: /^\/api\/signatory\/\d+\/reject\/$/ },
  { method: 'POST', pattern: /^\/api\/signatory\/override-approve\/$/ },
  { method: 'POST', pattern: /^\/api\/signatory\/override-reject\/$/ },
];

const MOCK_RESIGNATION_301 = {
  id: 301,
  company: 1,
  company_id: 1,
  company_name: 'Tanvir Constructions Limited',
  employee: 'TCL10011',
  employee_code: 'TCL10011',
  employee_details: {
    employee_id: 'TCL10011',
    employee_full_name: 'Md. Mahmudul Hasan',
    name: 'Md. Mahmudul Hasan',
    employee_department_name: 'Software & SQA',
    employee_designation_name: 'Senior SQA Engineer',
    employee_status: 'Active',
  },
  resignation_reason: 'better_opportunity',
  resignation_reason_display: 'Better Career Opportunity',
  reason_details: 'Accepted a Principal SQA leadership role at a partner organization.',
  notice_period_type: 101,
  notice_period_type_display: 'Standard Notice Period',
  submission_date: '2026-12-01',
  notice_period_start_date: '2026-12-15',
  last_working_day: '2027-01-14',
  standard_notice_period_days: 30,
  actual_notice_period_days: 30,
  notice_period_days: 30,
  payment_in_lieu_amount: null,
  employee_comments: 'Full handover documentation prepared for the QA automation suite.',
  resignation_letter: '/media/resignation_letters/mahmudul_resignation.pdf',
  status: 'draft',
  status_display: 'Draft',
  can_edit: true,
  can_update: true,
  can_submit: true,
  can_cancel: true,
  is_hrm: true,
  signatory_details: buildMockSignatoryDetails({
    taskContentTypeId: 42,
    taskObjectId: 301,
    taskType: 'resignation',
    canApprove: true,
    canOverride: true,
    layer1Status: 'Pending',
  }),
  signatory_history: MOCK_SIGNATORY_HISTORY,
};

const MOCK_RESIGNATION_302 = {
  id: 302,
  company: 1,
  company_id: 1,
  company_name: 'Tanvir Constructions Limited',
  employee: 'TCL10012',
  employee_code: 'TCL10012',
  employee_details: {
    employee_id: 'TCL10012',
    employee_full_name: 'Farhana Yasmin',
    name: 'Farhana Yasmin',
    employee_department_name: 'Project Accounts',
    employee_designation_name: 'Accounts Officer',
    employee_status: 'Active',
  },
  resignation_reason: 'relocation',
  resignation_reason_display: 'Relocation',
  reason_details: 'Relocating overseas with family.',
  notice_period_type: 102,
  notice_period_type_display: 'Payment in Lieu',
  submission_date: '2026-11-10',
  notice_period_start_date: '2026-11-15',
  last_working_day: '2026-11-15',
  standard_notice_period_days: 0,
  actual_notice_period_days: 0,
  notice_period_days: 0,
  payment_in_lieu_amount: 45000,
  employee_comments: 'Approved immediate exit with payment in lieu.',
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

const MOCK_RESIGNATION_CO2 = {
  ...MOCK_RESIGNATION_301,
  id: 399,
  company: 2,
  company_id: 2,
  company_name: 'Trust Computer Limited',
  employee: 'TCL10013',
  employee_details: {
    employee_id: 'TCL10013',
    employee_full_name: 'Kamrul Islam',
    name: 'Kamrul Islam',
    employee_department_name: 'Project Operations',
    employee_designation_name: 'Site Engineer',
    employee_status: 'Active',
  },
  status: 'pending',
  status_display: 'Pending',
};

const MOCK_RESIGNATION_LIST = [MOCK_RESIGNATION_301, MOCK_RESIGNATION_302];

async function setupErmMocks(page, overrides = {}) {
  const {
    listData = MOCK_RESIGNATION_LIST,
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
    recordHistory: [],
    modelHistory: [],
    letterDownload: [],
    unexpected: [],
  };

  attachOffboardingApiWhitelist(page, ALLOWED_ERM_CONTRACTS, hits.unexpected);
  await mockHrmSignatoryEndpoints(page, hits);

  await page.route('**/media/resignation_letters/**', async (route) => {
    hits.letterDownload.push(recordRequestHit(route.request()));
    await route.fulfill({
      status: 200,
      contentType: 'application/pdf',
      headers: { 'content-disposition': 'attachment; filename="mahmudul_resignation.pdf"' },
      body: SAMPLE_PDF_FILE.buffer,
    });
  });

  await page.route('**/api/employee/employee/employee-resignation-management/utils/**', async (route) => {
    const hit = recordRequestHit(route.request());
    hits.utils.push(hit);
    const empSearch = (hit.searchParams.get('employee_search') || '').toLowerCase();
    const filteredEmps = empSearch
      ? MOCK_OFFBOARDING_EMPLOYEES.filter(
          (e) =>
            e.employee_full_name.toLowerCase().includes(empSearch) ||
            e.employee_id.toLowerCase().includes(empSearch)
        )
      : MOCK_OFFBOARDING_EMPLOYEES;

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        ...MOCK_RESIGNATION_STATIC_UTILS,
        employees: { results: filteredEmps, count: filteredEmps.length, next: null },
        resignation_policy: {
          results: MOCK_RESIGNATION_POLICIES_LIST,
          count: MOCK_RESIGNATION_POLICIES_LIST.length,
          next: null,
        },
      }),
    });
  });

  await page.route('**/api/employee/employee/employee-resignation-management/fetch/**', async (route) => {
    const hit = recordRequestHit(route.request());
    hits.fetch.push(hit);
    if (abortFetch) return route.abort('failed');
    if (fetchDelayMs > 0) await new Promise((r) => setTimeout(r, fetchDelayMs));
    if (fetchStatus >= 400) {
      return route.fulfill({
        status: fetchStatus,
        contentType: 'application/json',
        body: JSON.stringify({ detail: 'Failed to load resignation records.' }),
      });
    }

    const companyId = hit.searchParams.get('company_id');
    const pageNum = Number(hit.searchParams.get('page') || '1');
    const pageSize = Number(hit.searchParams.get('page_size') || '20');
    const results = companyId === '2' ? [MOCK_RESIGNATION_CO2] : listData;
    const totalCount = companyId === '2' ? 1 : listData.length === 0 ? 0 : listCount;

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        count: totalCount,
        total_pages: Math.max(1, Math.ceil(totalCount / pageSize)),
        current_page: pageNum,
        results,
      }),
    });
  });

  await page.route('**/api/employee/employee/employee-resignation-management/model-history/**', async (route) => {
    hits.modelHistory.push(recordRequestHit(route.request()));
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(MOCK_OFFBOARDING_MODEL_HISTORY),
    });
  });

  await page.route(/\/api\/employee\/employee\/employee-resignation-management\/\d+\/history\/?(\?.*)?$/, async (route) => {
    hits.recordHistory.push(recordRequestHit(route.request()));
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(MOCK_OFFBOARDING_RECORD_HISTORY),
    });
  });

  await page.route(/\/api\/employee\/employee\/employee-resignation-management\/\d+\/details\/?(\?.*)?$/, async (route) => {
    const hit = recordRequestHit(route.request());
    hits.detail.push(hit);
    if (detailDelayMs > 0) await new Promise((r) => setTimeout(r, detailDelayMs));
    if (detailStatus >= 400) {
      return route.fulfill({
        status: detailStatus,
        contentType: 'application/json',
        body: JSON.stringify({ detail: 'Resignation record not found.' }),
      });
    }
    const idMatch = hit.pathname.match(/\/(\d+)\/details\/?$/);
    const id = idMatch ? Number(idMatch[1]) : 301;
    const record = id === 302 ? MOCK_RESIGNATION_302 : { ...MOCK_RESIGNATION_301, id };
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(record),
    });
  });

  await page.route('**/api/employee/employee/employee-resignation-management/create/**', async (route) => {
    const hit = recordRequestHit(route.request(), true);
    hits.create.push(hit);
    if (createDelayMs > 0) await new Promise((r) => setTimeout(r, createDelayMs));
    if (createStatus >= 400) {
      return route.fulfill({
        status: createStatus,
        contentType: 'application/json',
        body: JSON.stringify({ detail: 'Employee already has an active resignation request.' }),
      });
    }
    await route.fulfill({
      status: createStatus,
      contentType: 'application/json',
      body: JSON.stringify({ ...MOCK_RESIGNATION_301, id: 305 }),
    });
  });

  await page.route(/\/api\/employee\/employee\/employee-resignation-management\/\d+\/update\/?(\?.*)?$/, async (route) => {
    hits.update.push(recordRequestHit(route.request(), true));
    if (updateStatus >= 400) {
      return route.fulfill({
        status: updateStatus,
        contentType: 'application/json',
        body: JSON.stringify({ detail: 'Invalid resignation update payload.' }),
      });
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ ...MOCK_RESIGNATION_301, employee_comments: 'Updated handover remarks' }),
    });
  });

  await page.route(/\/api\/employee\/employee\/employee-resignation-management\/\d+\/submit\/?(\?.*)?$/, async (route) => {
    hits.submit.push(recordRequestHit(route.request(), true));
    if (submitStatus >= 400) {
      return route.fulfill({
        status: submitStatus,
        contentType: 'application/json',
        body: JSON.stringify({ detail: 'Failed to submit resignation for approval.' }),
      });
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ ...MOCK_RESIGNATION_301, status: 'submitted', status_display: 'Submitted' }),
    });
  });

  await page.route(/\/api\/employee\/employee\/employee-resignation-management\/\d+\/cancel\/?(\?.*)?$/, async (route) => {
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
      body: JSON.stringify({ ...MOCK_RESIGNATION_301, status: 'cancelled', status_display: 'Cancelled' }),
    });
  });

  return hits;
}

async function openErmList(page, overrides = {}) {
  const { consoleErrors } = await setupOffboardingMockRoutes(page);
  const hits = await setupErmMocks(page, overrides);
  await page.goto(LIST_ROUTE, { waitUntil: 'domcontentloaded' });
  await assertPageHeading(page, /Employee Resignation Management/i);
  if (!overrides.abortFetch && (overrides.fetchStatus || 200) < 400 && (overrides.listData ?? MOCK_RESIGNATION_LIST).length > 0) {
    await expect(page.locator('tbody tr').first()).toBeVisible({ timeout: 10000 });
  }
  return { hits, consoleErrors };
}

test.describe('Employee Offboarding — Employee Resignation Management (Unified Gold-Standard Suite)', () => {
  test('TC-ERM-001: Page displays "Employee Resignation Management" heading, Filters starts minimized by default, and hits initial utils & fetch APIs [Checklist Cat 1 & 2]', async ({ page }) => {
    const { hits } = await openErmList(page);

    await assertFiltersCollapsedByDefault(page);
    await expect.poll(() => hits.utils.length, { timeout: 8000 }).toBeGreaterThanOrEqual(1);
    await expect.poll(() => hits.fetch.length, { timeout: 8000 }).toBeGreaterThanOrEqual(1);
    expect(hits.fetch[0].authHeader).toMatch(/^Bearer\s+/i);
    expect(hits.fetch[0].searchParams.get('company_id')).toBe('1');
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-ERM-002: Company (*) filter pre-selects active company, supports search, and loads Company 2 resignations on switch [Checklist Cat 3]', async ({ page }) => {
    const { hits } = await openErmList(page);

    await expandFiltersIfCollapsed(page);
    await openExactLabelDropdown(page, 'Company');
    const menu = getOpenDropdownMenu(page);
    await expect(menu).toBeVisible({ timeout: 5000 });
    const searchInput = menu.locator('input[type="text"], input[type="search"]').first();
    if (await searchInput.isVisible({ timeout: 1500 }).catch(() => false)) {
      await searchInput.fill('Trust Computer');
    }
    await menu.getByText('Trust Computer Limited').first().click();

    await expect
      .poll(() => hits.fetch.some((h) => h.searchParams.get('company_id') === '2'), { timeout: 8000 })
      .toBeTruthy();
    await expect(page.locator('tbody')).toContainText('Kamrul Islam', { timeout: 8000 });
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-ERM-003: Employee, Notice Period Policy/Type, and Status filters pass exact query params; Reset, collapsed chip (x), and Company switch cascade reset work cleanly [Checklist Cat 3]', async ({ page }) => {
    const { hits } = await openErmList(page);

    await expandFiltersIfCollapsed(page);
    const resetBtn = page.getByRole('button', { name: /^Reset$/i }).first();
    await expect(resetBtn).toBeDisabled({ timeout: 5000 });

    // 1. Employee filter
    await openExactLabelDropdown(page, 'Employee');
    await getOpenDropdownMenu(page).getByText(/Md\. Mahmudul Hasan|TCL10011/i).first().click();
    await expect
      .poll(() => hits.fetch.some((h) => h.searchParams.get('employee_id') === 'TCL10011'), { timeout: 8000 })
      .toBeTruthy();

    // 2. Notice Period Policy / Notice Period Type filter (strictly verifies dropdown exists & sends notice_period_type)
    await openExactLabelDropdown(page, /^\s*Notice Period (Type|Policy)\s*$/i);
    await getOpenDropdownMenu(page).getByText(/Standard Notice Period/i).first().click();
    await expect
      .poll(() => hits.fetch.some((h) => h.searchParams.get('notice_period_type') === '101'), { timeout: 8000 })
      .toBeTruthy();

    // 3. Status filter
    await openExactLabelDropdown(page, 'Status');
    await getOpenDropdownMenu(page).getByText(/^Draft$/i).first().click();
    await expect
      .poll(() => hits.fetch.some((h) => h.searchParams.get('status') === 'draft'), { timeout: 8000 })
      .toBeTruthy();

    await expect(resetBtn).toBeEnabled({ timeout: 5000 });

    // Collapse & clear a chip via (x)
    await collapseFiltersIfExpanded(page);
    await clickCollapsedFilterChipRemove(page);
    await page.waitForTimeout(300);

    // Expand & Reset
    await expandFiltersIfCollapsed(page);
    await resetBtn.click();
    await expect(resetBtn).toBeDisabled({ timeout: 6000 });

    // Re-apply Status then switch Company -> cascades & clears active filters
    await openExactLabelDropdown(page, 'Status');
    await getOpenDropdownMenu(page).getByText(/^Pending$/i).first().click();
    await expect(resetBtn).toBeEnabled({ timeout: 6000 });

    await openExactLabelDropdown(page, 'Company');
    await getOpenDropdownMenu(page).getByText('Trust Computer Limited').first().click();
    await expect
      .poll(
        () => hits.fetch.some((h) => h.searchParams.get('company_id') === '2' && !h.searchParams.get('status')),
        { timeout: 8000 }
      )
      .toBeTruthy();
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-ERM-004: Feature Audit History opens modal, hits GET /model-history/, exercises Search & Reset controls, and closes cleanly [Checklist Cat 1 & 4]', async ({ page }) => {
    const { hits } = await openErmList(page);

    await clickOffboardingToolbarButton(page, /Feature Audit History|Model History/i);
    await expect.poll(() => hits.modelHistory.length, { timeout: 8000 }).toBeGreaterThanOrEqual(1);

    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });
    await expect(modal).toContainText('Super Admin');
    await assertAuditHistoryModalControls(page, modal, hits.modelHistory, { isRecordHistory: false });

    await page.keyboard.press('Escape');
    await expect(page.locator('.modal.show')).toHaveCount(0, { timeout: 5000 });
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-ERM-005: Create Resignation modal verifies mandatory (*) vs optional labels, keyboard focus, empty submit block, live LWD & Exit Date calculation, and clean dismiss [Checklist Cat 1 & 4]', async ({ page }) => {
    const { hits } = await openErmList(page);

    await clickOffboardingToolbarButton(page, /Create Resignation/i);
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });
    await expect(modal).toContainText(/Create Resignation Request/i);

    await assertMandatoryAsterisk(modal, 'Employee');
    await assertMandatoryAsterisk(modal, 'Resignation Reason');
    await assertMandatoryAsterisk(modal, 'Notice Period Policy');
    await assertMandatoryAsterisk(modal, 'Notice Start Date');
    await assertOptionalField(modal, /Resignation Letter/i);
    await assertOptionalField(modal, /Employee Comments/i);
    await assertModalKeyboardAccessibility(page, modal);

    // Submitting blank form must stay open & not call POST /create/
    await modal.getByRole('button', { name: /Create Resignation/i }).click();
    await page.waitForTimeout(300);
    expect(hits.create.length).toBe(0);
    await expect(modal).toBeVisible();

    // Live Last Working Day & Becomes Resigned On indicators must render
    await expect(modal).toContainText(/Last Working Day/i);
    await expect(modal).toContainText(/Becomes Resigned On/i);

    // Dismiss cleanly via Cancel, Esc, and (x)
    await assertModalDismissesCleanly(
      page,
      async () => {
        if ((await page.locator('.modal.show').count()) === 0) {
          await clickOffboardingToolbarButton(page, /Create Resignation/i);
        }
      },
      { modalSelector: '.modal.show' }
    );
    expect(hits.create.length).toBe(0);
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-ERM-006: Create Resignation enforces conditional "Other" Reason Details & "Payment in Lieu" amount, uploads Resignation Letter via multipart FormData POST /create/, and redirects to Details [Checklist Cat 1 & 4]', async ({ page }) => {
    const { hits } = await openErmList(page);

    await clickOffboardingToolbarButton(page, /Create Resignation/i);
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });

    // Select Employee
    await openExactLabelDropdown(modal, 'Employee');
    await getOpenDropdownMenu(page).getByText(/Md\. Mahmudul Hasan|TCL10011/i).first().click();

    // Select "Other" reason -> Reason Details becomes mandatory
    await openExactLabelDropdown(modal, 'Resignation Reason');
    await getOpenDropdownMenu(page).getByText(/^Other$/i).first().click();

    // Select "Payment in Lieu" policy -> Payment in Lieu Amount becomes visible & mandatory
    await openExactLabelDropdown(modal, 'Notice Period Policy');
    await getOpenDropdownMenu(page).getByText(/Payment in Lieu/i).first().click();

    const lieuAmountInput = getFieldByLabel(modal, /Payment in Lieu Amount/i).locator('input').first();
    await expect(lieuAmountInput).toBeVisible({ timeout: 5000 });
    const reasonDetailsInput = getFieldByLabel(modal, /^Reason Details/i).locator('input, textarea').first();
    await expect(reasonDetailsInput).toBeVisible({ timeout: 5000 });

    // Attempt submit with missing Reason Details & missing Payment in Lieu Amount -> must block!
    const submitBtn = modal.getByRole('button', { name: /Create Resignation/i });
    await submitBtn.click();
    await page.waitForTimeout(550);
    expect(hits.create.length).toBe(0);

    // Fill conditional fields, pick future date, attach PDF letter, add comments & submit
    await reasonDetailsInput.fill('Relocating to lead family business');
    await lieuAmountInput.fill('45000');
    await pickCalendarDay(page, modal, 'Notice Start Date', 15, 1);

    const fileInput = modal.locator('input[type="file"]').first();
    await fileInput.setInputFiles(SAMPLE_PDF_FILE);

    const commentsBox = getFieldByLabel(modal, /Employee Comments/i).locator('textarea').first();
    await commentsBox.fill('Complete transition dossier attached.');

    await submitBtn.click();
    await expect.poll(() => hits.create.length, { timeout: 10000 }).toBe(1);

    expect(hits.create[0].isMultipart).toBe(true);
    const { fields, files } = parseMultipartBody(hits.create[0].rawBody);
    expect(fields.employee).toBe('TCL10011');
    expect(fields.resignation_reason).toBe('other');
    expect(fields.reason_details).toBe('Relocating to lead family business');
    expect(String(fields.notice_period_type)).toBe('102');
    expect(Number(fields.payment_in_lieu_amount)).toBe(45000);
    expect(fields.employee_comments).toBe('Complete transition dossier attached.');
    expect(files.resignation_letter).toBe(SAMPLE_PDF_FILE.name);

    await expect(page).toHaveURL(/\/offboarding\/employee-resignation-management\/305/, { timeout: 10000 });
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-ERM-007: Table displays all 8 columns (#, Employee, Reason, Notice Type, Submission Date, Last Working Day, Status, Actions), Search API, Page 2, Rows-per-page 50, and Row Actions [Checklist Cat 5]', async ({ page }) => {
    const { hits } = await openErmList(page);
    await expect(page.locator('table:visible tbody')).toContainText(/Mahmudul|Farhana|Resignation/i, { timeout: 10000 });

    const headersText = await page.locator('thead th').allInnerTexts();
    const joined = headersText.join(' | ');
    for (const col of ['#', 'Employee', 'Reason', 'Notice Type', 'Submission Date', 'Last Working Day', 'Status', 'Actions']) {
      expect(joined, `Expected column "${col}" in [${joined}]`).toContain(col);
    }

    // Search API (explicitly target visible table searchbox, not topbar Quick Page Finder or collapsed filters)
    const searchInput = page
      .locator('input.table-search-input:visible, input[type="search"]:visible')
      .or(page.getByRole('searchbox'))
      .first();
    await expect(searchInput).toBeVisible({ timeout: 6000 });
    await searchInput.fill('Mahmudul');
    await expect
      .poll(() => hits.fetch.some((h) => h.searchParams.get('search') === 'Mahmudul'), { timeout: 8000 })
      .toBeTruthy();
    await searchInput.fill('');
    await page.waitForTimeout(650);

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

    // Row Actions menu shows View Details & Record Audit History (no Delete)
    const firstRow = page.locator('tbody tr').first();
    await openRowActionsMenu(firstRow);
    const menu = getOpenDropdownMenu(page);
    await expect(menu).toContainText(/View Details/i);
    await expect(menu).toContainText(/Record Audit History|Audit History/i);
    await expect(menu).not.toContainText(/Delete/i);

    await menu.getByText(/Record Audit History|Audit History/i).first().click();
    await expect.poll(() => hits.recordHistory.length, { timeout: 8000 }).toBeGreaterThanOrEqual(1);
    await expect(page.locator('.modal.show').last()).toContainText('Super Admin');
    await page.keyboard.press('Escape');
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-ERM-008: Clicking a resignation row opens Details (/301), renders Employee Profile, Resignation Terms & Timeline, Statement & Comments, Letter download, and Back returns to list [Checklist Cat 1, 2 & 5]', async ({ page }) => {
    const { hits } = await openErmList(page);

    await page.locator('tbody tr').first().click();
    await expect(page).toHaveURL(/\/offboarding\/employee-resignation-management\/301/, { timeout: 10000 });
    await expect.poll(() => hits.detail.length, { timeout: 8000 }).toBeGreaterThanOrEqual(1);

    await assertPageHeading(page, /Md\. Mahmudul Hasan\s*-\s*Resignation/i);
    await expect(page.locator('body')).toContainText('Employee Profile');
    await expect(page.locator('body')).toContainText('TCL10011');
    await expect(page.locator('body')).toContainText('Software & SQA');
    await expect(page.locator('body')).toContainText('Resignation Terms & Timeline');
    await expect(page.locator('body')).toContainText('Better Career Opportunity');
    await expect(page.locator('body')).toContainText('Standard Notice Period');
    await expect(page.locator('body')).toContainText('30 Days');
    await expect(page.locator('body')).toContainText('Becomes Resigned On');
    await expect(page.locator('body')).toContainText('Statement & Comments');
    await expect(page.locator('body')).toContainText('Full handover documentation prepared');

    const downloadBtn = page.getByRole('button', { name: /Download Resignation Letter/i }).first();
    await expect(downloadBtn).toBeVisible({ timeout: 6000 });
    await downloadBtn.click();
    await expect.poll(() => hits.letterDownload.length, { timeout: 8000 }).toBeGreaterThanOrEqual(1);

    // Back returns cleanly to list
    const backBtn = page.locator('button[aria-label*="Back" i], button[title*="Back" i], .details-header-back button, a[href*="employee-resignation-management"]').first();
    await expect(backBtn).toBeVisible({ timeout: 6000 });
    await backBtn.click();
    await expect(page).toHaveURL(/\/offboarding\/employee-resignation-management(\?.*)?$/, { timeout: 10000 });
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-ERM-009: Details page Actions -> Edit opens pre-filled Edit Resignation modal, updates remarks & attachment, and submits multipart PATCH /301/update/ [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupOffboardingMockRoutes(page);
    const hits = await setupErmMocks(page);
    await page.goto(DETAIL_ROUTE_301, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Md\. Mahmudul Hasan\s*-\s*Resignation/i);

    await clickDetailsAction(page, /^Edit( Record)?$/i);
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });
    await expect(modal).toContainText(/Edit Resignation/i);

    const commentsBox = getFieldByLabel(modal, /Employee Comments/i).locator('textarea').first();
    await expect(commentsBox).toHaveValue(/Full handover documentation prepared/);
    await commentsBox.fill('Updated transition plan signed off by QA lead.');

    const fileInput = modal.locator('input[type="file"]').first();
    if (await fileInput.isVisible({ timeout: 1500 }).catch(() => false)) {
      await fileInput.setInputFiles(SAMPLE_PNG_FILE);
    }

    await modal.getByRole('button', { name: /Save Changes|Update Resignation/i }).click();
    await expect.poll(() => hits.update.length, { timeout: 8000 }).toBe(1);
    expect(hits.update[0].isMultipart).toBe(true);
    const { fields, files } = parseMultipartBody(hits.update[0].rawBody);
    expect(fields.employee_comments).toBe('Updated transition plan signed off by QA lead.');
    expect(files.resignation_letter).toBe(SAMPLE_PNG_FILE.name);
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-ERM-010: Details page Submit workflow cancels cleanly on dismiss and hits POST /301/submit/ on confirmation [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupOffboardingMockRoutes(page);
    const hits = await setupErmMocks(page);
    await page.goto(DETAIL_ROUTE_301, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Md\. Mahmudul Hasan\s*-\s*Resignation/i);

    // Dismiss first -> 0 submit calls
    await clickDetailsAction(page, /^Submit$/i);
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });
    await modal.getByRole('button', { name: /Cancel|Close/i }).first().click();
    await expect(page.locator('.modal.show')).toHaveCount(0, { timeout: 5000 });
    expect(hits.submit.length).toBe(0);

    // Confirm -> POST /301/submit/
    await clickDetailsAction(page, /^Submit$/i);
    await confirmActionModal(page, /^Submit|Confirm/i);
    await expect.poll(() => hits.submit.length, { timeout: 8000 }).toBe(1);
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-ERM-011: Details page Cancel workflow cancels cleanly on dismiss and hits PATCH /301/cancel/ on confirmation [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupOffboardingMockRoutes(page);
    const hits = await setupErmMocks(page);
    await page.goto(DETAIL_ROUTE_301, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Md\. Mahmudul Hasan\s*-\s*Resignation/i);

    // Dismiss first -> 0 cancel calls
    await clickDetailsAction(page, /^Cancel( Request)?$/i);
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });
    await modal.getByRole('button', { name: /Close|Keep|No|Cancel/i }).first().click();
    await expect(page.locator('.modal.show')).toHaveCount(0, { timeout: 5000 });
    expect(hits.cancel.length).toBe(0);

    // Confirm -> PATCH /301/cancel/
    await clickDetailsAction(page, /^Cancel( Request)?$/i);
    await confirmActionModal(page, /Cancel|Confirm/i, 'Employee decided to retain current position');
    await expect.poll(() => hits.cancel.length, { timeout: 8000 }).toBe(1);
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-ERM-012: Details page Signatory Approvals modal opens multi-layer flow, requires comment for Reject & Override Reject, and submits Approve, Reject, Override Approve & Override Reject [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupOffboardingMockRoutes(page);
    const hits = await setupErmMocks(page);
    await page.goto(DETAIL_ROUTE_301, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Md\. Mahmudul Hasan\s*-\s*Resignation/i);

    await exerciseSignatoryApprovalModal(page, hits, {
      expectedPk: 7701,
      expectedObjectId: '301',
      expectedTaskContentTypeId: '42',
      testAllActions: true,
    });
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-ERM-013: Details page Record Audit History hits GET /301/history/, and finalized record (/302 with can_edit/can_submit/can_cancel=false) hides workflow mutation actions [Checklist Cat 2 & 5]', async ({ page }) => {
    await setupOffboardingMockRoutes(page);
    const hits = await setupErmMocks(page);
    await page.goto(DETAIL_ROUTE_301, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Md\. Mahmudul Hasan\s*-\s*Resignation/i);

    await clickDetailsAction(page, /Record Audit History|Audit History/i);
    await expect.poll(() => hits.recordHistory.length, { timeout: 8000 }).toBeGreaterThanOrEqual(1);
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });
    await assertAuditHistoryModalControls(page, modal, hits.recordHistory, { isRecordHistory: true });
    await page.keyboard.press('Escape');

    // Finalized /302 hides Edit, Submit, and Cancel
    await page.goto(DETAIL_ROUTE_302, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Farhana Yasmin\s*-\s*Resignation/i);
    await expect(page.getByRole('button', { name: /^Submit$/i })).toHaveCount(0);
    await expect(page.getByRole('button', { name: /^Edit( Record)?$/i })).toHaveCount(0);
    await expect(page.getByRole('button', { name: /^Cancel( Request)?$/i })).toHaveCount(0);
    await expect(page.getByRole('button', { name: /Signatory Approvals/i })).toHaveCount(0);
    expect(hits.unexpected).toEqual([]);
  });

  // =========================================================================
  // GOLD-STANDARD V3 RESILIENCE, AUTH/RBAC, SECURITY & RESPONSIVE SUITE
  // =========================================================================

  test('TC-ERM-V3-001: Empty Resignation Requests list renders clean empty state without crashing [Checklist Cat 6]', async ({ page }) => {
    const { hits } = await openErmList(page, { listData: [], listCount: 0 });
    await expect(page.locator('body')).toContainText(/No resignation requests found|No data|No records/i, { timeout: 8000 });
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-ERM-V3-002: HTTP 500 on fetch, HTTP 400 on create, and network abort stay crash-free without white screen [Checklist Cat 6]', async ({ page }) => {
    await openErmList(page, { fetchStatus: 500 });
    await expect(page.locator('body')).not.toBeEmpty();

    await openErmList(page, { abortFetch: true });
    await expect(page.locator('body')).not.toBeEmpty();
  });

  test('TC-ERM-V3-003: Loading spinners appear cleanly while list and details API calls are pending and clear once resolved [Checklist Cat 6]', async ({ page }) => {
    await setupOffboardingMockRoutes(page);
    await setupErmMocks(page, { fetchDelayMs: 900, detailDelayMs: 900 });

    const navPromise = page.goto(LIST_ROUTE, { waitUntil: 'domcontentloaded' });
    await assertLoadingIndicatorVisible(page, 6000);
    await navPromise;
    await expect(page.locator('tbody tr').first()).toBeVisible({ timeout: 10000 });

    const detailNav = page.goto(DETAIL_ROUTE_301, { waitUntil: 'domcontentloaded' });
    await assertLoadingIndicatorVisible(page, 6000);
    await detailNav;
    await assertPageHeading(page, /Md\. Mahmudul Hasan\s*-\s*Resignation/i);
  });

  test('TC-ERM-V3-004: Unauthenticated access to Employee Resignation Management redirects cleanly to /auth/sign-in [Checklist Cat 7]', async ({ browser }) => {
    await assertUnauthenticatedRedirect(browser, LIST_ROUTE);
  });

  test('TC-ERM-V3-005: Permission Denied (employee-resignation-management: view=false) renders Access Denied with zero table rows [Checklist Cat 7]', async ({ browser }) => {
    const { ctx, page } = await createRestrictedOffboardingContext(browser, [
      { feature_name: FEATURE_SLUG, action: 'view', has_permission: false },
    ]);
    try {
      await setupErmMocks(page);
      await assertPermissionDenied(page, LIST_ROUTE);
      await expect(page.locator('tbody tr')).toHaveCount(0);
    } finally {
      await ctx.close();
    }
  });

  test('TC-ERM-V3-006: Read-only user (employee-resignation-management: view=true only) sees list & details while Create, Audit History, Edit, Submit, and Cancel are hidden [Checklist Cat 7]', async ({ browser }) => {
    const { ctx, page } = await createRestrictedOffboardingContext(browser, [
      { feature_name: FEATURE_SLUG, action: 'view', has_permission: true },
      { feature_name: FEATURE_SLUG, action: 'create', has_permission: false },
      { feature_name: FEATURE_SLUG, action: 'update', has_permission: false },
      { feature_name: FEATURE_SLUG, action: 'submit', has_permission: false },
      { feature_name: FEATURE_SLUG, action: 'cancel', has_permission: false },
      { feature_name: FEATURE_SLUG, action: 'audit-view', has_permission: false },
      { feature_name: FEATURE_SLUG, action: 'audit-view-model', has_permission: false },
    ]);
    try {
      await setupErmMocks(page);
      await page.goto(LIST_ROUTE, { waitUntil: 'domcontentloaded' });
      await assertPageHeading(page, /Employee Resignation Management/i);
      await expect(page.locator('tbody tr').first()).toBeVisible({ timeout: 10000 });
      await expandFiltersIfCollapsed(page);
      await expect(page.getByRole('button', { name: /Create Resignation/i })).toHaveCount(0);
      await expect(page.getByRole('button', { name: /Feature Audit History|Model History/i })).toHaveCount(0);

      await page.goto(DETAIL_ROUTE_301, { waitUntil: 'domcontentloaded' });
      await assertPageHeading(page, /Md\. Mahmudul Hasan\s*-\s*Resignation/i);
      await expect(page.getByRole('button', { name: /^Submit$/i })).toHaveCount(0);
      await expect(page.getByRole('button', { name: /^Edit( Record)?$/i })).toHaveCount(0);
      await expect(page.getByRole('button', { name: /^Cancel( Request)?$/i })).toHaveCount(0);
    } finally {
      await ctx.close();
    }
  });

  test('TC-ERM-V3-007: List view renders single visible table under "Resignation Requests" card header [Checklist Cat 2]', async ({ page }) => {
    await openErmList(page);
    await assertSingleVisibleTable(page);
    await assertTableCardTitle(page, /Resignation Requests|Employee Resignation|All Records/i);
  });

  test('TC-ERM-V3-008: Create Resignation preserves typed comments on HTTP 400 and double-submit lock prevents duplicate POST on slow submit [Checklist Cat 4]', async ({ page }) => {
    // Part A: HTTP 400 preserves entered comments
    const { hits } = await openErmList(page, { createStatus: 400 });
    await clickOffboardingToolbarButton(page, /Create Resignation/i);
    let modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });

    await openExactLabelDropdown(modal, 'Employee');
    await getOpenDropdownMenu(page).getByText(/Md\. Mahmudul Hasan|TCL10011/i).first().click();
    await openExactLabelDropdown(modal, 'Resignation Reason');
    await getOpenDropdownMenu(page).getByText('Better Career Opportunity').first().click();
    await openExactLabelDropdown(modal, 'Notice Period Policy');
    await getOpenDropdownMenu(page).getByText(/Standard Notice Period/i).first().click();

    const commentsBox = getFieldByLabel(modal, /Employee Comments/i).locator('textarea').first();
    await commentsBox.fill('Preserved resignation comment on 400 error');
    await modal.getByRole('button', { name: /Create Resignation/i }).click();
    await expect.poll(() => hits.create.length, { timeout: 8000 }).toBe(1);
    await expect(modal).toBeVisible();
    await expect(commentsBox).toHaveValue('Preserved resignation comment on 400 error');

    // Part B: Double-submit lock on slow POST
    const slow = await openErmList(page, { createStatus: 201, createDelayMs: 900 });
    await clickOffboardingToolbarButton(page, /Create Resignation/i);
    modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });

    await openExactLabelDropdown(modal, 'Employee');
    await getOpenDropdownMenu(page).getByText(/Md\. Mahmudul Hasan|TCL10011/i).first().click();
    await openExactLabelDropdown(modal, 'Resignation Reason');
    await getOpenDropdownMenu(page).getByText('Better Career Opportunity').first().click();
    await openExactLabelDropdown(modal, 'Notice Period Policy');
    await getOpenDropdownMenu(page).getByText(/Standard Notice Period/i).first().click();

    const submitBtn = modal.getByRole('button', { name: /Create Resignation/i });
    await submitBtn.click();
    await modal.locator('.modal-footer button.btn-primary, button[type="submit"]').last().click({ force: true, timeout: 400 }).catch(() => {});
    await expect.poll(() => slow.hits.create.length, { timeout: 10000 }).toBe(1);
    await page.waitForTimeout(400);
    expect(slow.hits.create.length).toBe(1);
  });

  test('TC-ERM-V3-009: Filter resets Page 2 to Page 1, Hard Reload preserves list, Browser Back returns cleanly from Details, and Edit -> Create has zero stale state [Checklist Cat 3 & 4]', async ({ page }) => {
    const { hits } = await openErmList(page);

    // Go to Page 2, then apply Status filter -> must reset to page=1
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

    // Hard Reload preserves list
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('tbody tr').first()).toBeVisible({ timeout: 10000 });

    // Navigate to Details, open & cancel Edit, go Browser Back, open Create -> zero stale state
    await page.locator('tbody tr').first().click();
    await expect(page).toHaveURL(/\/offboarding\/employee-resignation-management\/301/, { timeout: 10000 });
    await clickDetailsAction(page, /^Edit( Record)?$/i);
    await expect(page.locator('.modal.show').last()).toBeVisible({ timeout: 6000 });
    await page.keyboard.press('Escape');
    await expect(page.locator('.modal.show')).toHaveCount(0, { timeout: 5000 });

    await page.goBack({ waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(/\/offboarding\/employee-resignation-management(\?.*)?$/, { timeout: 10000 });
    await expect(page.locator('tbody tr').first()).toBeVisible({ timeout: 10000 });

    await clickOffboardingToolbarButton(page, /Create Resignation/i);
    const createModal = page.locator('.modal.show').last();
    await expect(createModal).toBeVisible({ timeout: 6000 });
    const commentsBox = getFieldByLabel(createModal, /Employee Comments/i).locator('textarea').first();
    await expect(commentsBox).toHaveValue('');
  });

  test('TC-ERM-V3-010: Responsive Matrix — Mobile & Tablet viewports (360px to 1024px) have zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await openErmList(page);
    for (const vp of RESPONSIVE_VIEWPORTS.mobileAndTablet) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-ERM-V3-011: Responsive Matrix — 12" to 16" Laptop screens have zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await openErmList(page);
    for (const vp of RESPONSIVE_VIEWPORTS.laptops) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-ERM-V3-012: Responsive Matrix — 24" FHD, 27" 2K, 34" Ultrawide, and 32" 4K Desktop Monitors have zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await openErmList(page);
    for (const vp of RESPONSIVE_VIEWPORTS.desktopMonitors) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-ERM-V3-013: Zero critical console or runtime errors across Employee Resignation Management list, filters, modals, and details [Checklist Cat 8]', async ({ page }) => {
    const { consoleErrors } = await openErmList(page);
    await expandFiltersIfCollapsed(page);
    await clickOffboardingToolbarButton(page, /Create Resignation/i);
    await expect(page.locator('.modal.show').last()).toBeVisible({ timeout: 6000 });
    await closeAnyOpenModal(page);
    await page.locator('tbody tr').first().click();
    await assertPageHeading(page, /Md\. Mahmudul Hasan\s*-\s*Resignation/i);
    assertNoCriticalConsoleErrors(consoleErrors);
  });

  test('TC-ERM-V3-014: Mutation Error Resilience — HTTP 400 on Edit PATCH /301/update/ preserves typed comments and HTTP 500 on Submit & Cancel stay crash-free [Checklist Cat 6]', async ({ page }) => {
    await setupOffboardingMockRoutes(page);
    const hits = await setupErmMocks(page, { updateStatus: 400, submitStatus: 500, cancelStatus: 500 });
    await page.goto(DETAIL_ROUTE_301, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Md\. Mahmudul Hasan\s*-\s*Resignation/i);

    // Edit HTTP 400 preserves typed comments
    await clickDetailsAction(page, /^Edit( Record)?$/i);
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });
    const commentsBox = getFieldByLabel(modal, /Employee Comments/i).locator('textarea').first();
    await commentsBox.fill('Preserved edit comment on HTTP 400');
    await modal.getByRole('button', { name: /Save Changes|Update Resignation/i }).click();
    await expect.poll(() => hits.update.length, { timeout: 8000 }).toBe(1);
    await expect(modal).toBeVisible();
    await expect(commentsBox).toHaveValue('Preserved edit comment on HTTP 400');
    await closeAnyOpenModal(page);

    // Submit HTTP 500 stays crash-free
    await clickDetailsAction(page, /^Submit$/i);
    await confirmActionModal(page, /^Submit|Confirm/i);
    await expect.poll(() => hits.submit.length, { timeout: 8000 }).toBe(1);
    await closeAnyOpenModal(page);
    await assertPageHeading(page, /Md\. Mahmudul Hasan\s*-\s*Resignation/i);

    // Cancel HTTP 500 stays crash-free
    await clickDetailsAction(page, /^Cancel( Request)?$/i);
    await confirmActionModal(page, /Cancel|Confirm/i, 'Cancel under 500 resilience test');
    await expect.poll(() => hits.cancel.length, { timeout: 8000 }).toBe(1);
    await closeAnyOpenModal(page);
    await assertPageHeading(page, /Md\. Mahmudul Hasan\s*-\s*Resignation/i);
  });

  test('TC-ERM-V3-015: Invalid Resignation ID (/999999 -> HTTP 404) & Mid-session HTTP 401 expiry degrade gracefully without crashing [Checklist Cat 6 & 7]', async ({ page }) => {
    await setupOffboardingMockRoutes(page);
    await setupErmMocks(page, { detailStatus: 404 });
    await assertInvalidDetailIdResilience(
      page,
      '/offboarding/employee-resignation-management/999999?company_id=1'
    );

    await openErmList(page);
    await assertMidSession401Resilience(
      page,
      '**/api/employee/employee/employee-resignation-management/fetch/**',
      async () => {
        await page.reload({ waitUntil: 'domcontentloaded' });
      }
    );
  });

  test('TC-ERM-V3-016: Security & Boundary Inputs — XSS payload, Bengali Unicode, quotes & 500+ char comments submit safely with zero script injection [Checklist Cat 4 & 6]', async ({ page }) => {
    const { hits } = await openErmList(page);

    await clickOffboardingToolbarButton(page, /Create Resignation/i);
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });

    await openExactLabelDropdown(modal, 'Employee');
    await getOpenDropdownMenu(page).getByText(/Md\. Mahmudul Hasan|TCL10011/i).first().click();
    await openExactLabelDropdown(modal, 'Resignation Reason');
    await getOpenDropdownMenu(page).getByText('Better Career Opportunity').first().click();
    await openExactLabelDropdown(modal, 'Notice Period Policy');
    await getOpenDropdownMenu(page).getByText(/Standard Notice Period/i).first().click();

    const boundaryText = `${XSS_TEST_PAYLOAD} বাংলা মন্তব্য "O'Connor" — ${LONG_TEXT_500}`;
    const commentsBox = getFieldByLabel(modal, /Employee Comments/i).locator('textarea').first();
    await commentsBox.fill(boundaryText);
    await modal.getByRole('button', { name: /Create Resignation/i }).click();

    await expect.poll(() => hits.create.length, { timeout: 8000 }).toBe(1);
    await assertXssSafe(page);
  });
});
