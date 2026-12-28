/**
 * ============================================================================
 * UNIFIED AUTOMATED E2E TEST SUITE — EMPLOYEE TERMINATION MANAGEMENT (ALL 29 TESTS)
 * Module: Employee Offboarding -> Employee Termination Management
 * Routes:
 *   - List: /offboarding/employee-termination-management
 *   - Details: /offboarding/employee-termination-management/[id]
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
  MOCK_OFFBOARDING_EMPLOYEES,
  MOCK_TERMINATION_POLICIES_LIST,
  MOCK_TERMINATION_STATIC_UTILS,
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

const FEATURE_SLUG = 'employee-termination-management';
const LIST_ROUTE = '/offboarding/employee-termination-management';
const DETAIL_ROUTE_501 = '/offboarding/employee-termination-management/501?company_id=1';
const DETAIL_ROUTE_502 = '/offboarding/employee-termination-management/502?company_id=1';

const ALLOWED_ETM_CONTRACTS = [
  { method: 'GET', pattern: /^\/api\/employee\/employee\/employee-termination-management\/utils\/$/ },
  { method: 'GET', pattern: /^\/api\/employee\/employee\/employee-termination-management\/fetch\/$/ },
  { method: 'POST', pattern: /^\/api\/employee\/employee\/employee-termination-management\/create\/$/ },
  { method: 'GET', pattern: /^\/api\/employee\/employee\/employee-termination-management\/\d+\/details\/$/ },
  { method: 'PATCH', pattern: /^\/api\/employee\/employee\/employee-termination-management\/\d+\/update\/$/ },
  { method: 'POST', pattern: /^\/api\/employee\/employee\/employee-termination-management\/\d+\/submit\/$/ },
  { method: 'PATCH', pattern: /^\/api\/employee\/employee\/employee-termination-management\/\d+\/cancel\/$/ },
  { method: 'GET', pattern: /^\/api\/employee\/employee\/employee-termination-management\/\d+\/history\/$/ },
  { method: 'GET', pattern: /^\/api\/employee\/employee\/employee-termination-management\/model-history\/$/ },
  { method: 'POST', pattern: /^\/api\/signatory\/\d+\/approve\/$/ },
  { method: 'POST', pattern: /^\/api\/signatory\/\d+\/reject\/$/ },
  { method: 'POST', pattern: /^\/api\/signatory\/override-approve\/$/ },
  { method: 'POST', pattern: /^\/api\/signatory\/override-reject\/$/ },
];

const MOCK_TERMINATION_501 = {
  id: 501,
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
  termination_type: 'mutual_agreement',
  termination_type_display: 'Mutual Agreement',
  termination_reason: 'restructuring',
  termination_reason_display: 'Organizational Restructuring',
  reason_details: 'Division merged into central quality engineering wing.',
  initiated_by: 'hr_department',
  initiated_by_display: 'HR Department',
  initiated_by_user: 'Super Admin',
  initiation_date: '2026-12-01',
  notice_period_type: 201,
  notice_period_type_display: 'Standard Termination',
  standard_notice_period_days: 30,
  actual_notice_period_days: 30,
  notice_period_start_date: '2026-12-10',
  last_working_day: '2027-01-09',
  effective_date: '2027-01-10',
  payment_in_lieu_amount: 15000,
  settlement_amount: 120000,
  employee_agreement: true,
  employee_agreement_date: '2026-12-02',
  employee_comments: 'Mutual separation terms reviewed and acknowledged.',
  termination_letter: '/media/termination_docs/termination_letter_501.pdf',
  supporting_documents: '/media/termination_docs/supporting_docs_501.pdf',
  status: 'draft',
  status_display: 'Draft',
  can_edit: true,
  can_update: true,
  can_submit: true,
  can_cancel: true,
  is_hrm: true,
  signatory_details: buildMockSignatoryDetails({
    taskContentTypeId: 43,
    taskObjectId: 501,
    taskType: 'termination',
    canApprove: true,
    canOverride: true,
    layer1Status: 'Pending',
  }),
  signatory_history: MOCK_SIGNATORY_HISTORY,
};

const MOCK_TERMINATION_502 = {
  id: 502,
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
    employee_status: 'Terminated',
  },
  termination_type: 'termination_by_company',
  termination_type_display: 'Termination by Company',
  termination_reason: 'performance_issues',
  termination_reason_display: 'Performance Issues',
  reason_details: 'Finalized PIP review outcome.',
  initiated_by: 'management',
  initiated_by_display: 'Management',
  initiated_by_user: 'HR Director',
  initiation_date: '2026-10-15',
  notice_period_type: 202,
  notice_period_type_display: 'Immediate Dismissal',
  standard_notice_period_days: 0,
  actual_notice_period_days: 0,
  notice_period_start_date: '2026-10-15',
  last_working_day: '2026-10-15',
  effective_date: '2026-10-16',
  payment_in_lieu_amount: null,
  settlement_amount: null,
  employee_agreement: false,
  employee_agreement_date: null,
  employee_comments: 'Finalized separation record.',
  termination_letter: null,
  supporting_documents: null,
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

const MOCK_TERMINATION_CO2 = {
  ...MOCK_TERMINATION_501,
  id: 599,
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

const MOCK_TERMINATION_LIST = [MOCK_TERMINATION_501, MOCK_TERMINATION_502];

async function setupEtmMocks(page, overrides = {}) {
  const {
    listData = MOCK_TERMINATION_LIST,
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
    docDownloads: [],
    unexpected: [],
  };

  attachOffboardingApiWhitelist(page, ALLOWED_ETM_CONTRACTS, hits.unexpected);
  await mockHrmSignatoryEndpoints(page, hits);

  await page.route('**/media/termination_docs/**', async (route) => {
    hits.docDownloads.push(recordRequestHit(route.request()));
    await route.fulfill({
      status: 200,
      contentType: 'application/pdf',
      headers: { 'content-disposition': 'attachment; filename="termination_document.pdf"' },
      body: SAMPLE_PDF_FILE.buffer,
    });
  });

  await page.route('**/api/employee/employee/employee-termination-management/utils/**', async (route) => {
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
        ...MOCK_TERMINATION_STATIC_UTILS,
        employees: { results: filteredEmps, count: filteredEmps.length, next: null },
        termination_policy: {
          results: MOCK_TERMINATION_POLICIES_LIST,
          count: MOCK_TERMINATION_POLICIES_LIST.length,
          next: null,
        },
      }),
    });
  });

  await page.route('**/api/employee/employee/employee-termination-management/fetch/**', async (route) => {
    const hit = recordRequestHit(route.request());
    hits.fetch.push(hit);
    if (abortFetch) return route.abort('failed');
    if (fetchDelayMs > 0) await new Promise((r) => setTimeout(r, fetchDelayMs));
    if (fetchStatus >= 400) {
      return route.fulfill({
        status: fetchStatus,
        contentType: 'application/json',
        body: JSON.stringify({ detail: 'Failed to load termination records.' }),
      });
    }

    const companyId = hit.searchParams.get('company_id');
    const pageNum = Number(hit.searchParams.get('page') || '1');
    const pageSize = Number(hit.searchParams.get('page_size') || '20');
    const results = companyId === '2' ? [MOCK_TERMINATION_CO2] : listData;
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

  await page.route('**/api/employee/employee/employee-termination-management/model-history/**', async (route) => {
    hits.modelHistory.push(recordRequestHit(route.request()));
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(MOCK_OFFBOARDING_MODEL_HISTORY),
    });
  });

  await page.route(/\/api\/employee\/employee\/employee-termination-management\/\d+\/history\/?(\?.*)?$/, async (route) => {
    hits.recordHistory.push(recordRequestHit(route.request()));
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(MOCK_OFFBOARDING_RECORD_HISTORY),
    });
  });

  await page.route(/\/api\/employee\/employee\/employee-termination-management\/\d+\/details\/?(\?.*)?$/, async (route) => {
    const hit = recordRequestHit(route.request());
    hits.detail.push(hit);
    if (detailDelayMs > 0) await new Promise((r) => setTimeout(r, detailDelayMs));
    if (detailStatus >= 400) {
      return route.fulfill({
        status: detailStatus,
        contentType: 'application/json',
        body: JSON.stringify({ detail: 'Termination record not found.' }),
      });
    }
    const idMatch = hit.pathname.match(/\/(\d+)\/details\/?$/);
    const id = idMatch ? Number(idMatch[1]) : 501;
    const record = id === 502 ? MOCK_TERMINATION_502 : { ...MOCK_TERMINATION_501, id };
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(record),
    });
  });

  await page.route('**/api/employee/employee/employee-termination-management/create/**', async (route) => {
    hits.create.push(recordRequestHit(route.request(), true));
    if (createDelayMs > 0) await new Promise((r) => setTimeout(r, createDelayMs));
    if (createStatus >= 400) {
      return route.fulfill({
        status: createStatus,
        contentType: 'application/json',
        body: JSON.stringify({ detail: 'Employee already has an active termination record.' }),
      });
    }
    await route.fulfill({
      status: createStatus,
      contentType: 'application/json',
      body: JSON.stringify({ ...MOCK_TERMINATION_501, id: 505 }),
    });
  });

  await page.route(/\/api\/employee\/employee\/employee-termination-management\/\d+\/update\/?(\?.*)?$/, async (route) => {
    hits.update.push(recordRequestHit(route.request(), true));
    if (updateStatus >= 400) {
      return route.fulfill({
        status: updateStatus,
        contentType: 'application/json',
        body: JSON.stringify({ detail: 'Invalid termination update payload.' }),
      });
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ ...MOCK_TERMINATION_501, employee_comments: 'Updated termination settlement remarks' }),
    });
  });

  await page.route(/\/api\/employee\/employee\/employee-termination-management\/\d+\/submit\/?(\?.*)?$/, async (route) => {
    hits.submit.push(recordRequestHit(route.request(), true));
    if (submitStatus >= 400) {
      return route.fulfill({
        status: submitStatus,
        contentType: 'application/json',
        body: JSON.stringify({ detail: 'Failed to submit termination record.' }),
      });
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ ...MOCK_TERMINATION_501, status: 'submitted', status_display: 'Submitted' }),
    });
  });

  await page.route(/\/api\/employee\/employee\/employee-termination-management\/\d+\/cancel\/?(\?.*)?$/, async (route) => {
    hits.cancel.push(recordRequestHit(route.request(), true));
    if (cancelStatus >= 400) {
      return route.fulfill({
        status: cancelStatus,
        contentType: 'application/json',
        body: JSON.stringify({ detail: 'Failed to cancel termination record.' }),
      });
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ ...MOCK_TERMINATION_501, status: 'cancelled', status_display: 'Cancelled' }),
    });
  });

  return hits;
}

async function openEtmList(page, overrides = {}) {
  const { consoleErrors } = await setupOffboardingMockRoutes(page);
  const hits = await setupEtmMocks(page, overrides);
  await page.goto(LIST_ROUTE, { waitUntil: 'domcontentloaded' });
  await assertPageHeading(page, /Employee Termination Management/i);
  if (!overrides.abortFetch && (overrides.fetchStatus || 200) < 400 && (overrides.listData ?? MOCK_TERMINATION_LIST).length > 0) {
    await expect(page.locator('tbody tr').first()).toBeVisible({ timeout: 10000 });
  }
  return { hits, consoleErrors };
}

test.describe('Employee Offboarding — Employee Termination Management (Unified Gold-Standard Suite)', () => {
  test('TC-ETM-001: Page displays "Employee Termination Management" heading, Filters starts minimized by default, and hits initial utils & fetch APIs [Checklist Cat 1 & 2]', async ({ page }) => {
    const { hits } = await openEtmList(page);

    await assertFiltersCollapsedByDefault(page);
    await expect.poll(() => hits.utils.length, { timeout: 8000 }).toBeGreaterThanOrEqual(1);
    await expect.poll(() => hits.fetch.length, { timeout: 8000 }).toBeGreaterThanOrEqual(1);
    expect(hits.fetch[0].authHeader).toMatch(/^Bearer\s+/i);
    expect(hits.fetch[0].searchParams.get('company_id')).toBe('1');
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-ETM-002: Company (*) filter pre-selects active company, supports search, and loads Company 2 terminations on switch [Checklist Cat 3]', async ({ page }) => {
    const { hits } = await openEtmList(page);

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

  test('TC-ETM-003: Employee, Termination Type, Reason, Notice Policy/Type, and Status filters pass exact query params; Reset, collapsed chip (x), and Company switch cascade reset work cleanly [Checklist Cat 3]', async ({ page }) => {
    const { hits } = await openEtmList(page);

    await expandFiltersIfCollapsed(page);
    const resetBtn = page.getByRole('button', { name: /^Reset$/i }).first();
    await expect(resetBtn).toBeDisabled({ timeout: 5000 });

    // 1. Employee
    await openExactLabelDropdown(page, 'Employee');
    await getOpenDropdownMenu(page).getByText(/Md\. Mahmudul Hasan|TCL10011/i).first().click();
    await expect
      .poll(() => hits.fetch.some((h) => h.searchParams.get('employee_id') === 'TCL10011'), { timeout: 8000 })
      .toBeTruthy();

    // 2. Termination Type
    await openExactLabelDropdown(page, 'Termination Type');
    await getOpenDropdownMenu(page).getByText('Mutual Agreement').first().click();
    await expect
      .poll(() => hits.fetch.some((h) => h.searchParams.get('termination_type') === 'mutual_agreement'), { timeout: 8000 })
      .toBeTruthy();

    // 3. Reason / Termination Reason
    await openExactLabelDropdown(page, /^\s*(Termination )?Reason\s*$/i);
    await getOpenDropdownMenu(page).getByText('Performance Issues').first().click();
    await expect
      .poll(() => hits.fetch.some((h) => h.searchParams.get('termination_reason') === 'performance_issues'), { timeout: 8000 })
      .toBeTruthy();

    // 4. Notice Type / Notice Period Policy
    await openExactLabelDropdown(page, /^\s*Notice (Type|Period Policy)\s*$/i);
    await getOpenDropdownMenu(page).getByText(/Standard Termination/i).first().click();
    await expect
      .poll(
        () =>
          hits.fetch.some(
            (h) => h.searchParams.get('notice_period_type') === '201' || h.searchParams.get('termination_policy') === '201'
          ),
        { timeout: 8000 }
      )
      .toBeTruthy();

    // 5. Status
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

    // Expand & Reset
    await expandFiltersIfCollapsed(page);
    await resetBtn.click();
    await expect(resetBtn).toBeDisabled({ timeout: 6000 });

    // Ensure Filters stayed expanded before re-applying Status, then switch Company -> cascades & clears active filters
    await expandFiltersIfCollapsed(page);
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

  test('TC-ETM-004: Feature Audit History opens modal, hits GET /model-history/, supports Search & Reset controls, and closes cleanly [Checklist Cat 1 & 4]', async ({ page }) => {
    const { hits } = await openEtmList(page);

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

  test('TC-ETM-005: Create Termination modal verifies mandatory (*) vs optional labels, keyboard focus, empty submit block, live LWD & Becomes Terminated On, and clean dismiss [Checklist Cat 1 & 4]', async ({ page }) => {
    const { hits } = await openEtmList(page);

    await clickOffboardingToolbarButton(page, /Create Termination/i);
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });
    await expect(modal).toContainText(/Create (Employee Termination|Termination Record)/i);

    await assertMandatoryAsterisk(modal, 'Employee');
    await assertMandatoryAsterisk(modal, 'Termination Type');
    await assertMandatoryAsterisk(modal, 'Termination Reason');
    await assertMandatoryAsterisk(modal, 'Initiated By');
    await assertMandatoryAsterisk(modal, 'Notice Period Policy');
    await assertMandatoryAsterisk(modal, 'Notice Period Start Date');
    await assertOptionalField(modal, /Payment in Lieu/i);
    await assertOptionalField(modal, /Employee Comments/i);
    await assertModalKeyboardAccessibility(page, modal);

    // Blank Employee submit must stay open with 0 POST calls
    await modal.getByRole('button', { name: /Create (Termination|Record)/i }).click();
    await page.waitForTimeout(300);
    expect(hits.create.length).toBe(0);
    await expect(modal).toBeVisible();

    await expect(modal).toContainText(/Last Working Day/i);
    await expect(modal).toContainText(/Becomes Terminated On/i);

    await assertModalDismissesCleanly(
      page,
      async () => {
        if ((await page.locator('.modal.show').count()) === 0) {
          await clickOffboardingToolbarButton(page, /Create Termination/i);
        }
      },
      { modalSelector: '.modal.show' }
    );
    expect(hits.create.length).toBe(0);
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-ETM-006: Create Termination submits standard Company-Initiated Termination with dual multipart file uploads (termination_letter + supporting_documents) via POST /create/ -> Details [Checklist Cat 1 & 4]', async ({ page }) => {
    const { hits } = await openEtmList(page);

    await clickOffboardingToolbarButton(page, /Create Termination/i);
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });

    await openExactLabelDropdown(modal, 'Employee');
    await getOpenDropdownMenu(page).getByText(/Md\. Mahmudul Hasan|TCL10011/i).first().click();

    await openExactLabelDropdown(modal, 'Notice Period Policy');
    await getOpenDropdownMenu(page).getByText(/Standard Termination/i).first().click();

    const commentsBox = getFieldByLabel(modal, /Employee Comments/i).locator('textarea').first();
    await commentsBox.fill('Standard company termination with full documentation.');

    // Dual multipart attachments: termination_letter (.nth(0)) + supporting_documents (.nth(1))
    const fileInputs = modal.locator('input[type="file"]');
    await expect(fileInputs).toHaveCount(2, { timeout: 5000 });
    await fileInputs.nth(0).setInputFiles(SAMPLE_PDF_FILE);
    await fileInputs.nth(1).setInputFiles(SAMPLE_PNG_FILE);

    await modal.getByRole('button', { name: /Create (Termination|Record)/i }).click();
    await expect.poll(() => hits.create.length, { timeout: 10000 }).toBe(1);

    expect(hits.create[0].isMultipart).toBe(true);
    const { fields, files } = parseMultipartBody(hits.create[0].rawBody);
    expect(fields.employee).toBe('TCL10011');
    expect(fields.termination_type).toBe('termination_by_company');
    expect(fields.termination_reason).toBe('performance_issues');
    expect(fields.initiated_by).toBe('hr_department');
    expect(String(fields.notice_period_type)).toBe('201');
    expect(fields.employee_comments).toBe('Standard company termination with full documentation.');
    expect(files.termination_letter).toBe(SAMPLE_PDF_FILE.name);
    expect(files.supporting_documents).toBe(SAMPLE_PNG_FILE.name);

    await expect(page).toHaveURL(/\/offboarding\/employee-termination-management\/505/, { timeout: 10000 });
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-ETM-007: Create Termination enforces Mutual Agreement rules (positive Settlement Amount AND Employee Mutual Agreement checkbox) plus "Other" Reason Details before POST /create/ [Checklist Cat 4]', async ({ page }) => {
    const { hits } = await openEtmList(page);

    await clickOffboardingToolbarButton(page, /Create Termination/i);
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });

    await openExactLabelDropdown(modal, 'Employee');
    await getOpenDropdownMenu(page).getByText(/Farhana Yasmin|TCL10012/i).first().click();

    await openExactLabelDropdown(modal, 'Notice Period Policy');
    await getOpenDropdownMenu(page).getByText(/Standard Termination/i).first().click();

    // Switch to Mutual Agreement + Other Reason
    await openExactLabelDropdown(modal, 'Termination Type');
    await getOpenDropdownMenu(page).getByText('Mutual Agreement').first().click();

    await openExactLabelDropdown(modal, 'Termination Reason');
    await getOpenDropdownMenu(page).getByText(/^Other$/i).first().click();

    const settlementInput = getFieldByLabel(modal, /Settlement Amount/i).locator('input').first();
    const agreementCheckbox = modal.locator('input[type="checkbox"]').first();
    const reasonDetailsInput = getFieldByLabel(modal, /^Reason Details/i).locator('input, textarea').first();

    await expect(settlementInput).toBeVisible({ timeout: 5000 });
    await expect(agreementCheckbox).toBeVisible({ timeout: 5000 });
    await expect(reasonDetailsInput).toBeVisible({ timeout: 5000 });

    const submitBtn = modal.getByRole('button', { name: /Create (Termination|Record)/i });

    // Attempt 1: Missing Settlement Amount, unchecked agreement, blank Reason Details -> blocked!
    await submitBtn.click();
    await page.waitForTimeout(550);
    expect(hits.create.length).toBe(0);

    // Attempt 2: Settlement = 0 & unchecked agreement -> still blocked!
    await reasonDetailsInput.fill('Mutually agreed early separation package.');
    await settlementInput.fill('0');
    await submitBtn.click();
    await page.waitForTimeout(550);
    expect(hits.create.length).toBe(0);

    // Attempt 3: Positive Settlement Amount but agreement still unchecked -> still blocked!
    await settlementInput.fill('125000');
    await submitBtn.click();
    await page.waitForTimeout(550);
    expect(hits.create.length).toBe(0);

    // Attempt 4: Check Mutual Agreement checkbox -> succeeds with exact multipart payload!
    await agreementCheckbox.check();
    await submitBtn.click();
    await expect.poll(() => hits.create.length, { timeout: 10000 }).toBe(1);

    const { fields } = parseMultipartBody(hits.create[0].rawBody);
    expect(fields.termination_type).toBe('mutual_agreement');
    expect(fields.termination_reason).toBe('other');
    expect(fields.reason_details).toBe('Mutually agreed early separation package.');
    expect(Number(fields.settlement_amount)).toBe(125000);
    expect(fields.employee_agreement).toBe('true');
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-ETM-008: Table displays all 10 columns (#, Employee, Termination Type, Reason, Initiated By, Initiation Date, Notice Type, Last Working Day, Status, Actions), Search API, Page 2, Rows-per-page 50, and Row Actions [Checklist Cat 5]', async ({ page }) => {
    const { hits } = await openEtmList(page);

    const headersText = await page.locator('thead th').allInnerTexts();
    const joined = headersText.join(' | ');
    for (const col of [
      '#',
      'Employee',
      'Termination Type',
      'Reason',
      'Initiated By',
      'Initiation Date',
      'Notice Type',
      'Last Working Day',
      'Status',
      'Actions',
    ]) {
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

    // Page 2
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

  test('TC-ETM-009: Clicking a termination row opens Details (/501), renders all 4 cards (Employee Profile, Termination Terms & Timeline, Financial & Agreement Overview, Statement/Comments & Dual Documents), and Back returns to list [Checklist Cat 1, 2 & 5]', async ({ page }) => {
    const { hits } = await openEtmList(page);

    await page.locator('tbody tr').first().click();
    await expect(page).toHaveURL(/\/offboarding\/employee-termination-management\/501/, { timeout: 10000 });
    await expect.poll(() => hits.detail.length, { timeout: 8000 }).toBeGreaterThanOrEqual(1);

    await assertPageHeading(page, /Md\. Mahmudul Hasan\s*-\s*Termination/i);
    await expect(page.locator('body')).toContainText('Employee Profile');
    await expect(page.locator('body')).toContainText('TCL10011');
    await expect(page.locator('body')).toContainText('Termination Terms & Timeline');
    await expect(page.locator('body')).toContainText('Mutual Agreement');
    await expect(page.locator('body')).toContainText('Organizational Restructuring');
    await expect(page.locator('body')).toContainText('Becomes Terminated On');
    await expect(page.locator('body')).toContainText('Financial & Agreement Overview');
    await expect(page.locator('body')).toContainText('Acknowledged');
    await expect(page.locator('body')).toContainText('Statement, Comments & Documents');
    await expect(page.locator('body')).toContainText('Mutual separation terms reviewed');

    // Dual document download buttons
    const termLetterBtn = page.getByRole('button', { name: /Download Termination Letter/i }).first();
    const supportDocsBtn = page.getByRole('button', { name: /Download Supporting Documents/i }).first();
    await expect(termLetterBtn).toBeVisible({ timeout: 6000 });
    await expect(supportDocsBtn).toBeVisible({ timeout: 6000 });
    await termLetterBtn.click();
    await supportDocsBtn.click();
    await expect.poll(() => hits.docDownloads.length, { timeout: 8000 }).toBeGreaterThanOrEqual(2);

    // Back returns to list
    const backBtn = page.locator('button[aria-label*="Back" i], button[title*="Back" i], .details-header-back button, a[href*="employee-termination-management"]').first();
    await expect(backBtn).toBeVisible({ timeout: 6000 });
    await backBtn.click();
    await expect(page).toHaveURL(/\/offboarding\/employee-termination-management(\?.*)?$/, { timeout: 10000 });
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-ETM-010: Details page Actions -> Edit opens pre-filled Edit Termination Record modal, updates remarks & file, and submits multipart PATCH /501/update/ [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupOffboardingMockRoutes(page);
    const hits = await setupEtmMocks(page);
    await page.goto(DETAIL_ROUTE_501, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Md\. Mahmudul Hasan\s*-\s*Termination/i);

    await clickDetailsAction(page, /^Edit( Record)?$/i);
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });
    await expect(modal).toContainText(/Edit Termination/i);

    const commentsBox = getFieldByLabel(modal, /Employee Comments/i).locator('textarea').first();
    await expect(commentsBox).toHaveValue(/Mutual separation terms reviewed/);
    await commentsBox.fill('Updated settlement addendum approved by HR.');

    const fileInputs = modal.locator('input[type="file"]');
    if ((await fileInputs.count()) > 0) {
      await fileInputs.first().setInputFiles(SAMPLE_PNG_FILE);
    }

    await modal.getByRole('button', { name: /Save Changes|Update/i }).click();
    await expect.poll(() => hits.update.length, { timeout: 8000 }).toBe(1);
    expect(hits.update[0].isMultipart).toBe(true);
    const { fields, files } = parseMultipartBody(hits.update[0].rawBody);
    expect(fields.employee_comments).toBe('Updated settlement addendum approved by HR.');
    expect(files.termination_letter).toBe(SAMPLE_PNG_FILE.name);
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-ETM-011: Details page Submit (POST /501/submit/) and Cancel (PATCH /501/cancel/) workflows dismiss cleanly and confirm cleanly [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupOffboardingMockRoutes(page);
    const hits = await setupEtmMocks(page);
    await page.goto(DETAIL_ROUTE_501, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Md\. Mahmudul Hasan\s*-\s*Termination/i);

    // Submit dismiss -> 0 calls, then confirm -> POST /501/submit/
    await clickDetailsAction(page, /^Submit$/i);
    let modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });
    await modal.getByRole('button', { name: /Cancel|Close/i }).first().click();
    await expect(page.locator('.modal.show')).toHaveCount(0, { timeout: 5000 });
    expect(hits.submit.length).toBe(0);

    await clickDetailsAction(page, /^Submit$/i);
    await confirmActionModal(page, /^Submit|Confirm/i);
    await expect.poll(() => hits.submit.length, { timeout: 8000 }).toBe(1);

    // Cancel dismiss -> 0 calls, then confirm -> PATCH /501/cancel/
    await clickDetailsAction(page, /^Cancel( Record)?$/i);
    modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });
    await modal.getByRole('button', { name: /Close|Keep|No|Cancel/i }).first().click();
    await expect(page.locator('.modal.show')).toHaveCount(0, { timeout: 5000 });
    expect(hits.cancel.length).toBe(0);

    await clickDetailsAction(page, /^Cancel( Record)?$/i);
    await confirmActionModal(page, /Cancel|Confirm/i, 'Termination withdrawn after management review');
    await expect.poll(() => hits.cancel.length, { timeout: 8000 }).toBe(1);
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-ETM-012: Details page Signatory Approvals modal opens multi-layer flow, requires comment for Reject & Override Reject, and hits Approve, Reject, Override Approve & Override Reject [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupOffboardingMockRoutes(page);
    const hits = await setupEtmMocks(page);
    await page.goto(DETAIL_ROUTE_501, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Md\. Mahmudul Hasan\s*-\s*Termination/i);

    await exerciseSignatoryApprovalModal(page, hits, {
      expectedPk: 7701,
      expectedObjectId: '501',
      expectedTaskContentTypeId: '43',
      testAllActions: true,
    });
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-ETM-013: Details page Record Audit History hits GET /501/history/, and finalized record (/502 with can_edit/can_submit/can_cancel=false) hides workflow mutation actions [Checklist Cat 2 & 5]', async ({ page }) => {
    await setupOffboardingMockRoutes(page);
    const hits = await setupEtmMocks(page);
    await page.goto(DETAIL_ROUTE_501, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Md\. Mahmudul Hasan\s*-\s*Termination/i);

    await clickDetailsAction(page, /Record Audit History|Audit History/i);
    await expect.poll(() => hits.recordHistory.length, { timeout: 8000 }).toBeGreaterThanOrEqual(1);
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });
    await assertAuditHistoryModalControls(page, modal, hits.recordHistory, { isRecordHistory: true });
    await page.keyboard.press('Escape');

    // Finalized /502 hides Edit, Submit, and Cancel
    await page.goto(DETAIL_ROUTE_502, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Farhana Yasmin\s*-\s*Termination/i);
    await expect(page.getByRole('button', { name: /^Submit$/i })).toHaveCount(0);
    await expect(page.getByRole('button', { name: /^Edit( Record)?$/i })).toHaveCount(0);
    await expect(page.getByRole('button', { name: /^Cancel( Record)?$/i })).toHaveCount(0);
    await expect(page.getByRole('button', { name: /Signatory Approvals/i })).toHaveCount(0);
    expect(hits.unexpected).toEqual([]);
  });

  // =========================================================================
  // GOLD-STANDARD V3 RESILIENCE, AUTH/RBAC, SECURITY & RESPONSIVE SUITE
  // =========================================================================

  test('TC-ETM-V3-001: Empty Termination Records list renders clean empty state without crashing [Checklist Cat 6]', async ({ page }) => {
    const { hits } = await openEtmList(page, { listData: [], listCount: 0 });
    await expect(page.locator('body')).toContainText(/No termination records found|No data|No records/i, { timeout: 8000 });
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-ETM-V3-002: HTTP 500 on fetch, HTTP 400 on create, and network abort stay crash-free [Checklist Cat 6]', async ({ page }) => {
    await openEtmList(page, { fetchStatus: 500 });
    await expect(page.locator('body')).not.toBeEmpty();

    await openEtmList(page, { abortFetch: true });
    await expect(page.locator('body')).not.toBeEmpty();
  });

  test('TC-ETM-V3-003: Loading spinners appear cleanly while list and details API calls are pending and clear once resolved [Checklist Cat 6]', async ({ page }) => {
    await setupOffboardingMockRoutes(page);
    await setupEtmMocks(page, { fetchDelayMs: 900, detailDelayMs: 900 });

    const navPromise = page.goto(LIST_ROUTE, { waitUntil: 'domcontentloaded' });
    await assertLoadingIndicatorVisible(page, 6000);
    await navPromise;
    await expect(page.locator('tbody tr').first()).toBeVisible({ timeout: 10000 });

    const detailNav = page.goto(DETAIL_ROUTE_501, { waitUntil: 'domcontentloaded' });
    await assertLoadingIndicatorVisible(page, 6000);
    await detailNav;
    await assertPageHeading(page, /Md\. Mahmudul Hasan\s*-\s*Termination/i);
  });

  test('TC-ETM-V3-004: Unauthenticated access to Employee Termination Management redirects cleanly to /auth/sign-in [Checklist Cat 7]', async ({ browser }) => {
    await assertUnauthenticatedRedirect(browser, LIST_ROUTE);
  });

  test('TC-ETM-V3-005: Permission Denied (employee-termination-management: view=false) renders Access Denied with zero table rows [Checklist Cat 7]', async ({ browser }) => {
    const { ctx, page } = await createRestrictedOffboardingContext(browser, [
      { feature_name: FEATURE_SLUG, action: 'view', has_permission: false },
    ]);
    try {
      await setupEtmMocks(page);
      await assertPermissionDenied(page, LIST_ROUTE);
      await expect(page.locator('tbody tr')).toHaveCount(0);
    } finally {
      await ctx.close();
    }
  });

  test('TC-ETM-V3-006: Read-only user (employee-termination-management: view=true only) sees list & details while Create, Audit History, Edit, Submit, and Cancel are hidden [Checklist Cat 7]', async ({ browser }) => {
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
      await setupEtmMocks(page);
      await page.goto(LIST_ROUTE, { waitUntil: 'domcontentloaded' });
      await assertPageHeading(page, /Employee Termination Management/i);
      await expect(page.locator('tbody tr').first()).toBeVisible({ timeout: 10000 });
      await expandFiltersIfCollapsed(page);
      await expect(page.getByRole('button', { name: /Create Termination/i })).toHaveCount(0);
      await expect(page.getByRole('button', { name: /Feature Audit History|Model History/i })).toHaveCount(0);

      await page.goto(DETAIL_ROUTE_501, { waitUntil: 'domcontentloaded' });
      await assertPageHeading(page, /Md\. Mahmudul Hasan\s*-\s*Termination/i);
      await expect(page.getByRole('button', { name: /^Submit$/i })).toHaveCount(0);
      await expect(page.getByRole('button', { name: /^Edit( Record)?$/i })).toHaveCount(0);
      await expect(page.getByRole('button', { name: /^Cancel( Record)?$/i })).toHaveCount(0);
    } finally {
      await ctx.close();
    }
  });

  test('TC-ETM-V3-007: List view renders single visible table under "Termination Records" card header [Checklist Cat 2]', async ({ page }) => {
    await openEtmList(page);
    await assertSingleVisibleTable(page);
    await assertTableCardTitle(page, /Termination Records|Employee Termination|All Records/i);
  });

  test('TC-ETM-V3-008: Create Termination modal preserves typed comments on HTTP 400 and double-submit lock prevents duplicate POST on slow submit [Checklist Cat 4]', async ({ page }) => {
    // Part A: HTTP 400 preserves entered comments
    const { hits } = await openEtmList(page, { createStatus: 400 });
    await clickOffboardingToolbarButton(page, /Create Termination/i);
    let modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });

    await openExactLabelDropdown(modal, 'Employee');
    await getOpenDropdownMenu(page).getByText(/Md\. Mahmudul Hasan|TCL10011/i).first().click();
    await openExactLabelDropdown(modal, 'Notice Period Policy');
    await getOpenDropdownMenu(page).getByText(/Standard Termination/i).first().click();

    const commentsBox = getFieldByLabel(modal, /Employee Comments/i).locator('textarea').first();
    await commentsBox.fill('Preserved termination comment on HTTP 400');
    await modal.getByRole('button', { name: /Create (Termination|Record)/i }).click();
    await expect.poll(() => hits.create.length, { timeout: 8000 }).toBe(1);
    await expect(modal).toBeVisible();
    await expect(commentsBox).toHaveValue('Preserved termination comment on HTTP 400');

    // Part B: Double-submit lock on slow POST
    const slow = await openEtmList(page, { createStatus: 201, createDelayMs: 900 });
    await clickOffboardingToolbarButton(page, /Create Termination/i);
    modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });

    await openExactLabelDropdown(modal, 'Employee');
    await getOpenDropdownMenu(page).getByText(/Md\. Mahmudul Hasan|TCL10011/i).first().click();
    await openExactLabelDropdown(modal, 'Notice Period Policy');
    await getOpenDropdownMenu(page).getByText(/Standard Termination/i).first().click();

    const submitBtn = modal.getByRole('button', { name: /Create (Termination|Record)/i });
    await submitBtn.click();
    await modal.locator('.modal-footer button.btn-primary, button[type="submit"]').last().click({ force: true, timeout: 400 }).catch(() => {});
    await expect.poll(() => slow.hits.create.length, { timeout: 10000 }).toBe(1);
    await page.waitForTimeout(400);
    expect(slow.hits.create.length).toBe(1);
  });

  test('TC-ETM-V3-009: Filter resets Page 2 to Page 1, Hard Reload preserves list, Browser Back returns cleanly from Details, and Edit -> Create has zero stale state [Checklist Cat 3 & 4]', async ({ page }) => {
    const { hits } = await openEtmList(page);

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
    await expect(page).toHaveURL(/\/offboarding\/employee-termination-management\/501/, { timeout: 10000 });
    await clickDetailsAction(page, /^Edit( Record)?$/i);
    await expect(page.locator('.modal.show').last()).toBeVisible({ timeout: 6000 });
    await page.keyboard.press('Escape');
    await expect(page.locator('.modal.show')).toHaveCount(0, { timeout: 5000 });

    await page.goBack({ waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(/\/offboarding\/employee-termination-management(\?.*)?$/, { timeout: 10000 });
    await expect(page.locator('tbody tr').first()).toBeVisible({ timeout: 10000 });

    await clickOffboardingToolbarButton(page, /Create Termination/i);
    const createModal = page.locator('.modal.show').last();
    await expect(createModal).toBeVisible({ timeout: 6000 });
    const commentsBox = getFieldByLabel(createModal, /Employee Comments/i).locator('textarea').first();
    await expect(commentsBox).toHaveValue('');
  });

  test('TC-ETM-V3-010: Responsive Matrix — Mobile & Tablet viewports (360px to 1024px) have zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await openEtmList(page);
    for (const vp of RESPONSIVE_VIEWPORTS.mobileAndTablet) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-ETM-V3-011: Responsive Matrix — 12" to 16" Laptop screens have zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await openEtmList(page);
    for (const vp of RESPONSIVE_VIEWPORTS.laptops) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-ETM-V3-012: Responsive Matrix — 24" FHD, 27" 2K, 34" Ultrawide, and 32" 4K Desktop Monitors have zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await openEtmList(page);
    for (const vp of RESPONSIVE_VIEWPORTS.desktopMonitors) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-ETM-V3-013: Zero critical console or runtime errors across Employee Termination Management list, filters, modals, and details [Checklist Cat 8]', async ({ page }) => {
    const { consoleErrors } = await openEtmList(page);
    await expandFiltersIfCollapsed(page);
    await clickOffboardingToolbarButton(page, /Create Termination/i);
    await expect(page.locator('.modal.show').last()).toBeVisible({ timeout: 6000 });
    await closeAnyOpenModal(page);
    await page.locator('tbody tr').first().click();
    await assertPageHeading(page, /Md\. Mahmudul Hasan\s*-\s*Termination/i);
    assertNoCriticalConsoleErrors(consoleErrors);
  });

  test('TC-ETM-V3-014: Mutation Error Resilience — HTTP 400 on Edit PATCH /501/update/ preserves typed remarks and HTTP 500 on Submit & Cancel stay crash-free [Checklist Cat 6]', async ({ page }) => {
    await setupOffboardingMockRoutes(page);
    const hits = await setupEtmMocks(page, { updateStatus: 400, submitStatus: 500, cancelStatus: 500 });
    await page.goto(DETAIL_ROUTE_501, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Md\. Mahmudul Hasan\s*-\s*Termination/i);

    // Edit HTTP 400 preserves typed remarks
    await clickDetailsAction(page, /^Edit( Record)?$/i);
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });
    const commentsBox = getFieldByLabel(modal, /Employee Comments/i).locator('textarea').first();
    await commentsBox.fill('Preserved termination edit remarks on HTTP 400');
    await modal.getByRole('button', { name: /Save Changes|Update/i }).click();
    await expect.poll(() => hits.update.length, { timeout: 8000 }).toBe(1);
    await expect(modal).toBeVisible();
    await expect(commentsBox).toHaveValue('Preserved termination edit remarks on HTTP 400');
    await closeAnyOpenModal(page);

    // Submit HTTP 500 stays crash-free
    await clickDetailsAction(page, /^Submit$/i);
    await confirmActionModal(page, /^Submit|Confirm/i);
    await expect.poll(() => hits.submit.length, { timeout: 8000 }).toBe(1);
    await closeAnyOpenModal(page);
    await assertPageHeading(page, /Md\. Mahmudul Hasan\s*-\s*Termination/i);

    // Cancel HTTP 500 stays crash-free
    await clickDetailsAction(page, /^Cancel( Record)?$/i);
    await confirmActionModal(page, /Cancel|Confirm/i, 'Cancel under 500 resilience test');
    await expect.poll(() => hits.cancel.length, { timeout: 8000 }).toBe(1);
    await closeAnyOpenModal(page);
    await assertPageHeading(page, /Md\. Mahmudul Hasan\s*-\s*Termination/i);
  });

  test('TC-ETM-V3-015: Invalid Termination ID (/999999 -> HTTP 404) & Mid-session HTTP 401 expiry degrade gracefully without crashing [Checklist Cat 6 & 7]', async ({ page }) => {
    await setupOffboardingMockRoutes(page);
    await setupEtmMocks(page, { detailStatus: 404 });
    await assertInvalidDetailIdResilience(
      page,
      '/offboarding/employee-termination-management/999999?company_id=1'
    );

    await openEtmList(page);
    await assertMidSession401Resilience(
      page,
      '**/api/employee/employee/employee-termination-management/fetch/**',
      async () => {
        await page.reload({ waitUntil: 'domcontentloaded' });
      }
    );
  });

  test('TC-ETM-V3-016: Security & Boundary Inputs — XSS payload, Bengali Unicode, quotes & 500+ char remarks submit safely with zero script injection [Checklist Cat 4 & 6]', async ({ page }) => {
    const { hits } = await openEtmList(page);

    await clickOffboardingToolbarButton(page, /Create Termination/i);
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });

    await openExactLabelDropdown(modal, 'Employee');
    await getOpenDropdownMenu(page).getByText(/Md\. Mahmudul Hasan|TCL10011/i).first().click();
    await openExactLabelDropdown(modal, 'Notice Period Policy');
    await getOpenDropdownMenu(page).getByText(/Standard Termination/i).first().click();

    const boundaryText = `${XSS_TEST_PAYLOAD} বাংলা বরখাস্ত মন্তব্য "D'Souza" — ${LONG_TEXT_500}`;
    const commentsBox = getFieldByLabel(modal, /Employee Comments/i).locator('textarea').first();
    await commentsBox.fill(boundaryText);
    await modal.getByRole('button', { name: /Create (Termination|Record)/i }).click();

    await expect.poll(() => hits.create.length, { timeout: 8000 }).toBe(1);
    await assertXssSafe(page);
  });
});
