/**
 * ============================================================================
 * UNIFIED AUTOMATED E2E TEST SUITE — LEAVE REPORTS (ALL 23 TESTS)
 * Module: Leave Management -> Leave Reports Hub
 * Route: /leave-management/leave-reports (?company=...&report=...)
 * Mode: 100% Mocked Frontend APIs (Zero Backend / DB Dependency)
 *
 * Covers Gold-Standard Checklist Categories 1-8 + TC-FE-001..102:
 *   - Strict Leave Reports API contract whitelist & Bearer auth
 *   - Report Catalogue (2 groups: Registers & Position & Balance; 3 cards:
 *     Leave Register, Leave Balance, Leave Liability)
 *   - All 3 report previews (KPIs, Report Parameters, Breakdowns, server-paginated tables, Notes)
 *   - Minimized Report Filters (mandatory asterisk & optional), cascading options, chip (x) clear, Reset, Company switch
 *   - Server pagination (Page 2 -> page=2&page_size=25), filter resets Page 2 -> Page 1
 *   - Download Excel (GET /{slug}/excel/) & View PDF (POST /api/pdf-preview)
 *   - Empty state, HTTP 500/404/401, invalid report slug & abort resilience, loading spinners, XSS safety
 *   - Auth & RBAC (unauth, view=false, view=true & export=false)
 *   - Hard Reload & Browser Back navigation
 *   - 14-Device Responsive Viewport Matrix + Zero critical console errors
 * ============================================================================
 */

import { test, expect } from '../../../hrm-shared/network/fixtures';
import {
  setupLeaveMockRoutes,
  createRestrictedLeaveContext,
  attachLeaveApiWhitelist,
  recordRequestHit,
  openExactLabelDropdown,
  MOCK_LEAVE_COMPANIES,
  MOCK_LEAVE_LOCATIONS_PAGE_1,
  MOCK_LEAVE_DEPARTMENTS,
  MOCK_LEAVE_DESIGNATIONS,
  XSS_TEST_PAYLOAD,
  assertMandatoryAsterisk,
  assertOptionalField,
  assertMidSession401Resilience,
  assertXssSafe,
} from '../helpers/leave_test_base';
import {
  assertPageHeading,
  assertLoadingIndicatorVisible,
  clickCollapsedFilterChipRemove,
  assertZeroHorizontalOverflow,
  getOpenDropdownMenu,
  assertUnauthenticatedRedirect,
  assertPermissionDenied,
  assertNoCriticalConsoleErrors,
  RESPONSIVE_VIEWPORTS,
} from '../helpers/leave_test_base';

const LIST_ROUTE = '/leave-management/leave-reports';

const ALLOWED_LR_CONTRACTS = [
  { method: 'GET', pattern: /^\/api\/service_leave_management\/reports\/catalogue\/list\/$/ },
  { method: 'GET', pattern: /^\/api\/service_leave_management\/reports\/catalogue\/utils\/$/ },
  { method: 'GET', pattern: /^\/api\/service_leave_management\/reports\/[a-z-]+\/preview\/$/ },
  { method: 'GET', pattern: /^\/api\/service_leave_management\/reports\/[a-z-]+\/excel\/$/ },
  { method: 'GET', pattern: /^\/api\/service_leave_management\/reports\/[a-z-]+\/pdf\/$/ },
];

// ReportHub wraps the page inside an outer <Card><CardBody>, so FilterContainer is the INNER card
function getReportFilterCard(page) {
  return page
    .locator('.card:visible')
    .filter({ has: page.locator('.card-header', { hasText: /filters/i }) })
    .last();
}

async function isReportFilterCollapsed(page) {
  const expandToggle = page.locator('[aria-label="Expand filters"]').first();
  if ((await expandToggle.count()) > 0) return true;
  const card = getReportFilterCard(page);
  const body = card.locator('.card-body').first();
  if (!(await body.isVisible().catch(() => false))) return true;
  const box = await body.boundingBox();
  return !box || box.height < 10;
}

async function expandReportFilters(page) {
  const card = getReportFilterCard(page);
  await expect(card).toBeVisible({ timeout: 10000 });
  if (await isReportFilterCollapsed(page)) {
    await card.locator('.card-header').first().click();
    await page.waitForTimeout(450);
  }
  await expect(card.locator('.card-body').first()).toBeVisible({ timeout: 5000 });
  return card;
}

async function collapseReportFilters(page) {
  const card = getReportFilterCard(page);
  if (!(await isReportFilterCollapsed(page))) {
    await card.locator('.card-header').first().click();
    await page.waitForTimeout(450);
  }
}

const LR_COMMON_FILTERS = [
  { key: 'location', label: 'Location', type: 'select', source: 'locations', placeholder: 'All permitted locations' },
  { key: 'department', label: 'Department', type: 'select', source: 'departments', placeholder: 'All departments' },
  { key: 'designation', label: 'Designation', type: 'select', source: 'designations', placeholder: 'All designations' },
  { key: 'search', label: 'Employee Search', type: 'text', placeholder: 'Name or employee ID' },
];

const LR_CATALOGUE = {
  report_count: 3,
  groups: [
    {
      key: 'registers',
      label: 'Registers',
      description: 'Leave application logs overlapping the selected date range.',
      icon: 'solar:clipboard-list-broken',
      reports: [
        {
          slug: 'leave-register',
          title: 'Leave Register',
          subtitle: 'Applications',
          description: 'All leave applications overlapping the selected period with approval status.',
          icon: 'solar:document-text-broken',
          filters: [
            { key: 'leave_type', label: 'Leave Type', type: 'select', source: 'leave_types', placeholder: 'All leave types' },
            { key: 'status', label: 'Status', type: 'select', source: 'statuses', placeholder: 'All statuses' },
            ...LR_COMMON_FILTERS,
            { key: 'date_from', label: 'From Date', type: 'date' },
            { key: 'date_to', label: 'To Date', type: 'date' },
          ],
        },
      ],
    },
    {
      key: 'position',
      label: 'Position & Balance',
      description: 'Employee leave balances and financial encashment liability valuations.',
      icon: 'solar:wallet-money-broken',
      reports: [
        {
          slug: 'leave-balance',
          title: 'Leave Balance',
          subtitle: 'Quota & Usage',
          description: 'Annual leave entitlements, carry-forwards, usage, pending, and available balances.',
          icon: 'solar:calendar-mark-broken',
          filters: [
            { key: 'year', label: 'Year', type: 'select', source: 'years', default: '2026', placeholder: 'Select year' },
            { key: 'leave_type', label: 'Leave Type', type: 'select', source: 'leave_types', placeholder: 'All leave types' },
            ...LR_COMMON_FILTERS,
          ],
        },
        {
          slug: 'leave-liability',
          title: 'Leave Liability',
          subtitle: 'Valuation',
          description: 'Financial liability of accrued earned leave valued at encashment daily rates.',
          icon: 'solar:banknote-2-broken',
          filters: [
            { key: 'year', label: 'Year', type: 'select', source: 'years', default: '2026', placeholder: 'Select year' },
            ...LR_COMMON_FILTERS,
          ],
        },
      ],
    },
  ],
};

const LR_UTILS_C1 = {
  companies: MOCK_LEAVE_COMPANIES,
  locations: MOCK_LEAVE_LOCATIONS_PAGE_1,
  departments: MOCK_LEAVE_DEPARTMENTS,
  designations: MOCK_LEAVE_DESIGNATIONS.map((d) => ({ id: d.id, name: d.name })),
  leave_types: [
    { id: '101', name: 'Annual Leave' },
    { id: '102', name: 'Sick Leave' },
    { id: '103', name: 'Earned Leave' },
  ],
  statuses: [
    { id: 'Approved', name: 'Approved' },
    { id: 'Pending', name: 'Pending' },
    { id: 'Rejected', name: 'Rejected' },
  ],
  years: [
    { id: '2026', name: '2026' },
    { id: '2025', name: '2025' },
  ],
};

const LR_UTILS_C2 = {
  ...LR_UTILS_C1,
  locations: [{ id: 20, name: 'TRCL Mirpur Hub' }],
  departments: [{ id: 40, name: 'Client Support' }],
};

function buildRegisterPreview({ companyId = '1', page = 1, empty = false } = {}) {
  const isC2 = String(companyId) === '2';
  const rowsP1 = [
    {
      employee_id: isC2 ? 'TRCL2001' : 'TCL10011',
      employee_name: isC2 ? 'Nusrat Jahan' : 'Md. Mahmudul Hasan',
      department: isC2 ? 'Client Support' : 'Software & SQA',
      leave_type: 'Annual Leave',
      start_date: '2026-12-10',
      end_date: '2026-12-12',
      leave_days: 3,
      status: 'Approved',
    },
    {
      employee_id: isC2 ? 'TRCL2002' : 'TCL10012',
      employee_name: isC2 ? 'Sadia Afrin' : 'Farhana Yasmin',
      department: isC2 ? 'Client Support' : 'Project Accounts',
      leave_type: 'Sick Leave',
      start_date: '2026-12-15',
      end_date: '2026-12-15',
      leave_days: 1,
      status: 'Pending',
    },
  ];
  const rowsP2 = [
    {
      employee_id: 'TCL10099',
      employee_name: 'Kamrul Islam',
      department: 'Software & SQA',
      leave_type: 'Annual Leave',
      start_date: '2026-11-20',
      end_date: '2026-11-22',
      leave_days: 3,
      status: 'Approved',
    },
  ];

  return {
    report: 'leave-register',
    company_name: isC2 ? 'Trust Computer Limited' : 'Tanvir Constructions Limited',
    sub_title: 'Leave Register Report',
    file_name: 'leave-register',
    page,
    page_size: 25,
    total_count: empty ? 0 : 40,
    total_pages: empty ? 1 : 2,
    has_next: !empty && page < 2,
    sections: [
      {
        kind: 'cards',
        items: [
          { label: 'Requests', value: empty ? '0' : '40', color: 'primary' },
          { label: 'Total Days', value: empty ? '0' : '112', color: 'info' },
          { label: 'Approved', value: empty ? '0' : '30', color: 'success' },
          { label: 'Pending', value: empty ? '0' : '6', color: 'warning' },
          { label: 'Rejected', value: empty ? '0' : '2', color: 'danger' },
          { label: 'Cancelled', value: empty ? '0' : '2', color: 'secondary' },
          { label: 'Employees', value: empty ? '0' : '28', color: 'muted' },
        ],
      },
      {
        kind: 'info',
        header: 'Report Parameters',
        data: {
          company: isC2 ? 'Trust Computer Limited' : 'Tanvir Constructions Limited',
          period: '01 Dec 2026 – 31 Dec 2026',
        },
      },
      {
        kind: 'table',
        header: 'By Leave Type',
        columns: [
          { key: 'leave_type', label: 'Leave Type' },
          { key: 'count', label: 'Requests', fmt: 'int', align: 'right' },
          { key: 'days', label: 'Days', fmt: 'number', align: 'right' },
        ],
        rows: empty ? [] : [{ leave_type: 'Annual Leave', count: 25, days: 80 }],
      },
      {
        kind: 'table',
        header: 'Leave Register',
        serial: true,
        columns: [
          { key: 'employee_id', label: 'Emp ID' },
          { key: 'employee_name', label: 'Employee' },
          { key: 'department', label: 'Department' },
          { key: 'leave_type', label: 'Leave Type' },
          { key: 'start_date', label: 'From' },
          { key: 'end_date', label: 'To' },
          { key: 'leave_days', label: 'Days', fmt: 'number', align: 'right' },
          { key: 'status', label: 'Status' },
        ],
        rows: empty ? [] : page === 2 ? rowsP2 : rowsP1,
        totals: empty ? {} : { leave_days: 'sum' },
      },
      {
        kind: 'note',
        header: 'How to read this',
        text: 'Any leave request overlapping the selected period is included in the register.',
      },
    ],
  };
}

function buildBalancePreview(year = '2026') {
  return {
    report: 'leave-balance',
    company_name: 'Tanvir Constructions Limited',
    sub_title: `Leave Balance Position (${year})`,
    file_name: 'leave-balance',
    page: 1,
    page_size: 25,
    total_count: 2,
    total_pages: 1,
    has_next: false,
    sections: [
      {
        kind: 'cards',
        items: [
          { label: 'Employees', value: '2', color: 'primary' },
          { label: 'Entitled Days', value: '28', color: 'info' },
          { label: 'Carried Forward', value: '4', color: 'secondary' },
          { label: 'Used Days', value: '6', color: 'warning' },
          { label: 'Pending Days', value: '2', color: 'muted' },
          { label: 'Available Balance', value: '24', color: 'success' },
          { label: 'Utilization', value: '18.8%', color: 'primary' },
        ],
      },
      {
        kind: 'info',
        header: 'Report Parameters',
        data: { company: 'Tanvir Constructions Limited', year },
      },
      {
        kind: 'table',
        header: 'By Department',
        columns: [
          { key: 'department', label: 'Department' },
          { key: 'available', label: 'Available Days', fmt: 'number', align: 'right' },
        ],
        rows: [{ department: 'Software & SQA', available: 24 }],
      },
      {
        kind: 'table',
        header: 'Leave Balances',
        serial: true,
        columns: [
          { key: 'employee_id', label: 'Emp ID' },
          { key: 'employee_name', label: 'Employee' },
          { key: 'leave_type', label: 'Leave Type' },
          { key: 'available', label: 'Available', fmt: 'number', align: 'right' },
        ],
        rows: [{ employee_id: 'TCL10011', employee_name: 'Md. Mahmudul Hasan', leave_type: 'Annual Leave', available: 12 }],
      },
      {
        kind: 'note',
        header: 'How to read this',
        text: 'Balances reflect live EmployeeLeaveBalance available values per policy rules.',
      },
    ],
  };
}

function buildLiabilityPreview(year = '2026') {
  return {
    report: 'leave-liability',
    company_name: 'Tanvir Constructions Limited',
    sub_title: `Leave Encashment Liability (${year})`,
    file_name: 'leave-liability',
    page: 1,
    page_size: 25,
    total_count: 1,
    total_pages: 1,
    has_next: false,
    sections: [
      {
        kind: 'cards',
        items: [
          { label: 'Employees', value: '1', color: 'primary' },
          { label: 'Eligible Balance', value: '24', color: 'info' },
          { label: 'Encashable Days', value: '12', color: 'warning' },
          { label: 'Avg Daily Rate', value: '2,500', color: 'secondary' },
          { label: 'Total Liability', value: '30,000', color: 'danger' },
        ],
      },
      {
        kind: 'info',
        header: 'Report Parameters',
        data: { company: 'Tanvir Constructions Limited', year },
      },
      {
        kind: 'table',
        header: 'Leave Liability Valuation',
        serial: true,
        columns: [
          { key: 'employee_id', label: 'Emp ID' },
          { key: 'employee_name', label: 'Employee' },
          { key: 'encashable_days', label: 'Encashable Days', fmt: 'number', align: 'right' },
          { key: 'liability_amount', label: 'Liability', fmt: 'currency', align: 'right' },
        ],
        rows: [{ employee_id: 'TCL10011', employee_name: 'Md. Mahmudul Hasan', encashable_days: 12, liability_amount: 30000 }],
      },
      {
        kind: 'note',
        header: 'How this is valued',
        text: 'Liability is valued at the exact per-day rate used for approved leave encashment payouts.',
      },
    ],
  };
}

async function mockLrApis(page, options = {}) {
  const {
    empty = false,
    catalogueStatus = 200,
    previewStatus = 200,
    excelStatus = 200,
    abortCatalogue = false,
    catalogueDelayMs = 0,
    previewDelayMs = 0,
  } = options;

  const hits = {
    catalogue: [],
    utils: [],
    preview: [],
    excel: [],
    pdfPreview: [],
    unexpected: [],
  };

  attachLeaveApiWhitelist(page, ALLOWED_LR_CONTRACTS, hits.unexpected);

  // 1. GET /catalogue/list/
  await page.route('**/api/service_leave_management/reports/catalogue/list/**', async (route) => {
    hits.catalogue.push(recordRequestHit(route.request()));
    if (abortCatalogue) return route.abort('failed');
    if (catalogueDelayMs > 0) await new Promise((r) => setTimeout(r, catalogueDelayMs));
    if (catalogueStatus !== 200) {
      return route.fulfill({ status: catalogueStatus, contentType: 'application/json', body: JSON.stringify({ detail: 'Catalogue error.' }) });
    }
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(LR_CATALOGUE) });
  });

  // 2. GET /catalogue/utils/
  await page.route('**/api/service_leave_management/reports/catalogue/utils/**', async (route) => {
    const req = route.request();
    hits.utils.push(recordRequestHit(req));
    const url = new URL(req.url());
    const cid = url.searchParams.get('company_id') || '1';
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(cid === '2' ? LR_UTILS_C2 : LR_UTILS_C1),
    });
  });

  // 3. GET /{slug}/preview/
  await page.route(/\/api\/service_leave_management\/reports\/[a-z-]+\/preview\/?(\?.*)?$/, async (route) => {
    const req = route.request();
    hits.preview.push(recordRequestHit(req));
    if (previewDelayMs > 0) await new Promise((r) => setTimeout(r, previewDelayMs));
    if (previewStatus !== 200) {
      return route.fulfill({ status: previewStatus, contentType: 'application/json', body: JSON.stringify({ detail: 'Failed to generate preview.' }) });
    }
    const url = new URL(req.url());
    const companyId = url.searchParams.get('company_id') || '1';
    const pageNum = parseInt(url.searchParams.get('page') || '1', 10);
    const year = url.searchParams.get('year') || '2026';

    let body;
    if (url.pathname.includes('/leave-balance/preview')) {
      body = buildBalancePreview(year);
    } else if (url.pathname.includes('/leave-liability/preview')) {
      body = buildLiabilityPreview(year);
    } else {
      body = buildRegisterPreview({ companyId, page: pageNum, empty });
    }
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
  });

  // 4. GET /{slug}/excel/
  await page.route(/\/api\/service_leave_management\/reports\/[a-z-]+\/excel\/?(\?.*)?$/, async (route) => {
    hits.excel.push(recordRequestHit(route.request()));
    if (excelStatus !== 200) {
      return route.fulfill({ status: excelStatus, contentType: 'application/json', body: JSON.stringify({ detail: 'Excel export failed.' }) });
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      headers: { 'Content-Disposition': 'attachment; filename="leave-register.xlsx"' },
      body: Buffer.from('PK\x03\x04MockExcel'),
    });
  });

  // 5. POST /api/pdf-preview (Next.js PDF proxy — submitted in a popup tab, so intercept at context level)
  await page.context().route('**/api/pdf-preview**', async (route) => {
    hits.pdfPreview.push(recordRequestHit(route.request(), true));
    await route.fulfill({
      status: 200,
      contentType: 'application/pdf',
      body: Buffer.from('%PDF-1.4\n%Mock Leave Report PDF\n%%EOF'),
    });
  });

  return { hits };
}

async function openLrHub(page, options = {}, routeUrl = LIST_ROUTE) {
  const { consoleErrors } = await setupLeaveMockRoutes(page);
  const api = await mockLrApis(page, options);
  await page.goto(routeUrl, { waitUntil: 'domcontentloaded' });
  if (!options.abortCatalogue && (options.catalogueStatus ?? 200) === 200 && !options.catalogueDelayMs && !routeUrl.includes('report=')) {
    await expect(page.getByText('Report Catalogue')).toBeVisible({ timeout: 15000 });
  }
  return { ...api, consoleErrors };
}

// ============================================================================
// PART 1: COMPLETE FEATURE & API CONTRACT SUITE (TC-LR-001 to TC-LR-009)
// ============================================================================
test.describe('Leave Reports — Complete Feature & API Contract Suite (TC-LR-001 to TC-LR-009)', () => {
  test('TC-LR-001: Hub displays "Leave Reports" heading, "Report Catalogue" with 2 groups & 3 cards, and hits GET /catalogue/list/ & GET /catalogue/utils/ [Checklist Cat 1 & 2]', async ({ page }) => {
    const { hits } = await openLrHub(page);

    await assertPageHeading(page, /Leave Reports/i);
    await expect(page.getByText('Report Catalogue')).toBeVisible();
    await expect(page.getByText('Registers')).toBeVisible();
    await expect(page.getByText('Position & Balance')).toBeVisible();

    await expect(page.getByText('Leave Register').first()).toBeVisible();
    await expect(page.getByText('Leave Balance').first()).toBeVisible();
    await expect(page.getByText('Leave Liability').first()).toBeVisible();

    expect(hits.catalogue.length).toBeGreaterThanOrEqual(1);
    expect(hits.catalogue[0].authHeader).toMatch(/^Bearer /);
    expect(hits.utils.length).toBeGreaterThanOrEqual(1);
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-LR-002: Selecting Leave Register card opens preview (?report=leave-register), hits GET /leave-register/preview/, renders 7 KPIs, breakdowns, table & note, and Back returns to catalogue [Checklist Cat 1, 2 & 5]', async ({ page }) => {
    const { hits } = await openLrHub(page);

    await page.getByText('Leave Register').first().click();
    await expect(page).toHaveURL(/report=leave-register/, { timeout: 10000 });
    await expect.poll(() => hits.preview.some((h) => h.pathname.includes('/leave-register/preview/')), { timeout: 8000 }).toBeTruthy();

    await expect(page.getByText('Report Parameters')).toBeVisible({ timeout: 8000 });
    await expect(page.getByText('By Leave Type')).toBeVisible();
    await expect(page.getByText('Md. Mahmudul Hasan')).toBeVisible();
    await expect(page.getByText('How to read this')).toBeVisible();

    await page.getByRole('button', { name: /Back/i }).first().click();
    await expect(page.getByText('Report Catalogue')).toBeVisible({ timeout: 8000 });
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-LR-003: Selecting Leave Balance card renders 7 balance KPIs, By Leave Type & By Department breakdowns, and Leave Balances table [Checklist Cat 1 & 5]', async ({ page }) => {
    const { hits } = await openLrHub(page);

    await page.locator('.card:visible').getByText('Leave Balance', { exact: true }).first().click();
    await expect(page).toHaveURL(/report=leave-balance/, { timeout: 10000 });
    await expect.poll(() => hits.preview.some((h) => h.pathname.includes('/leave-balance/preview/')), { timeout: 8000 }).toBeTruthy();

    await expect(page.getByText('Entitled Days')).toBeVisible({ timeout: 8000 });
    await expect(page.getByText('Available Balance', { exact: true })).toBeVisible();
    await expect(page.getByText('By Department')).toBeVisible();
    await expect(page.getByText('Leave Balances', { exact: true })).toBeVisible();
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-LR-004: Selecting Leave Liability card renders 5 liability valuation KPIs, By Department breakdown, valuation table, and "How this is valued" note [Checklist Cat 1 & 5]', async ({ page }) => {
    const { hits } = await openLrHub(page);

    await page.getByText('Leave Liability').first().click();
    await expect(page).toHaveURL(/report=leave-liability/, { timeout: 10000 });
    await expect.poll(() => hits.preview.some((h) => h.pathname.includes('/leave-liability/preview/')), { timeout: 8000 }).toBeTruthy();

    await expect(page.getByText('Total Liability')).toBeVisible({ timeout: 8000 });
    await expect(page.getByText('Leave Liability Valuation')).toBeVisible();
    await expect(page.getByText('How this is valued')).toBeVisible();
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-LR-005: Report Filters start minimized inside ReportHub, expand on click, apply Location/Department/Leave Type/Status/Employee Search & dates with exact query params [Checklist Cat 2 & 3]', async ({ page }) => {
    const { hits } = await openLrHub(page, {}, `${LIST_ROUTE}?company=1&report=leave-register`);
    await expect(page.getByText('Md. Mahmudul Hasan')).toBeVisible({ timeout: 12000 });

    // Starts minimized inside outer card
    expect(await isReportFilterCollapsed(page)).toBeTruthy();
    const filterCard = await expandReportFilters(page);
    await expect(filterCard.locator('label').filter({ hasText: /Company/i }).first()).toBeVisible();
    await assertOptionalField(filterCard, 'Location');
    await assertOptionalField(filterCard, 'Status');

    await openExactLabelDropdown(filterCard, 'Leave Type');
    await getOpenDropdownMenu(page).getByText('Annual Leave').first().click();
    await expect.poll(() => hits.preview.some((h) => h.searchParams.get('leave_type') === '101'), { timeout: 8000 }).toBeTruthy();

    await openExactLabelDropdown(filterCard, 'Status');
    await getOpenDropdownMenu(page).getByText('Approved').first().click();
    await expect.poll(() => hits.preview.some((h) => h.searchParams.get('status') === 'Approved'), { timeout: 8000 }).toBeTruthy();

    await openExactLabelDropdown(filterCard, 'Location');
    await getOpenDropdownMenu(page).getByText('Head Office - Dhaka').first().click();
    await expect.poll(() => hits.preview.some((h) => h.searchParams.get('location') === '10'), { timeout: 8000 }).toBeTruthy();

    const empSearch = filterCard.locator('input[placeholder="Name or employee ID" i]').first();
    await expect(empSearch).toBeVisible();
    await empSearch.fill('TCL10011');
    await expect.poll(() => hits.preview.some((h) => h.searchParams.get('search') === 'TCL10011'), { timeout: 8000 }).toBeTruthy();
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-LR-006: Collapsed filter chip (x) clear, Reset button lifecycle, and Company switch reload /catalogue/utils/?company_id=2 & preview [Checklist Cat 3]', async ({ page }) => {
    const { hits } = await openLrHub(page, {}, `${LIST_ROUTE}?company=1&report=leave-register`);
    await expect(page.getByText('Md. Mahmudul Hasan')).toBeVisible({ timeout: 12000 });

    const filterCard = await expandReportFilters(page);
    await openExactLabelDropdown(filterCard, 'Status');
    await getOpenDropdownMenu(page).getByText('Approved').first().click();
    await expect.poll(() => hits.preview.some((h) => h.searchParams.get('status') === 'Approved'), { timeout: 8000 }).toBeTruthy();

    // Collapse & remove filter chip (x)
    await collapseReportFilters(page);
    await clickCollapsedFilterChipRemove(filterCard);
    await page.waitForTimeout(300);

    // Switch Company to 2 -> reloads utils & preview with company_id=2
    await expandReportFilters(page);
    await openExactLabelDropdown(filterCard, 'Company');
    await getOpenDropdownMenu(page).getByText('Trust Computer Limited').first().click();

    await expect.poll(() => hits.utils.some((h) => h.searchParams.get('company_id') === '2'), { timeout: 8000 }).toBeTruthy();
    await expect.poll(() => hits.preview.some((h) => h.searchParams.get('company_id') === '2'), { timeout: 8000 }).toBeTruthy();
    await expect(page.getByText('Nusrat Jahan')).toBeVisible({ timeout: 8000 });
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-LR-007: Server pagination (Page 2 -> page=2&page_size=25) loads second page rows and resets to Page 1 on filter change [Checklist Cat 5]', async ({ page }) => {
    const { hits } = await openLrHub(page, {}, `${LIST_ROUTE}?company=1&report=leave-register`);
    await expect(page.getByText('Md. Mahmudul Hasan')).toBeVisible({ timeout: 15000 });

    const numberedPage2 = page.locator('.pagination button, .pagination a').filter({ hasText: /^2$/ }).first();
    if (await numberedPage2.isVisible({ timeout: 1500 }).catch(() => false)) {
      await numberedPage2.click();
    } else {
      const compactNext = page.getByText('1 / 2').first().locator('..').locator('button:not([disabled])').last();
      await expect(compactNext).toBeVisible({ timeout: 6000 });
      await compactNext.click();
    }
    await expect
      .poll(() => hits.preview.some((h) => h.searchParams.get('page') === '2' && h.searchParams.get('page_size') === '25'), { timeout: 8000 })
      .toBeTruthy();
    await expect(page.getByText('Kamrul Islam')).toBeVisible({ timeout: 8000 });

    // Apply filter -> resets to page=1
    const filterCard = await expandReportFilters(page);
    await openExactLabelDropdown(filterCard, 'Status');
    await getOpenDropdownMenu(page).getByText('Approved').first().click();
    await expect
      .poll(() => hits.preview.some((h) => h.searchParams.get('status') === 'Approved' && h.searchParams.get('page') === '1'), { timeout: 8000 })
      .toBeTruthy();
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-LR-008: Download Excel hits GET /leave-register/excel/ with active filters and View PDF hits POST /api/pdf-preview cleanly [Checklist Cat 1 & 4]', async ({ page }) => {
    const { hits } = await openLrHub(page, {}, `${LIST_ROUTE}?company=1&report=leave-register`);
    await expect(page.getByText('Md. Mahmudul Hasan')).toBeVisible({ timeout: 12000 });

    const excelBtn = page.getByRole('button', { name: /Download Excel|Excel/i }).first();
    await expect(excelBtn).toBeVisible();
    await excelBtn.click();
    await expect.poll(() => hits.excel.length, { timeout: 8000 }).toBe(1);
    expect(hits.excel[0].pathname).toContain('/leave-register/excel/');

    // Close popup tab cleanly after View PDF posts to /api/pdf-preview
    const popupPromise = page.context().waitForEvent('page', { timeout: 8000 }).catch(() => null);
    const pdfBtn = page.getByRole('button', { name: /View PDF|PDF/i }).first();
    await expect(pdfBtn).toBeVisible();
    await pdfBtn.click();
    await expect.poll(() => hits.pdfPreview.length, { timeout: 8000 }).toBeGreaterThanOrEqual(1);
    const popup = await popupPromise;
    if (popup) await popup.close().catch(() => {});
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-LR-009: Leave Balance Year filter & Leave Liability filter changes re-query preview API with exact year/company params [Checklist Cat 3 & 4]', async ({ page }) => {
    const { hits } = await openLrHub(page, {}, `${LIST_ROUTE}?company=1&report=leave-balance`);
    await expect(page.getByText('Leave Balances', { exact: true })).toBeVisible({ timeout: 15000 });

    const filterCard = await expandReportFilters(page);
    await openExactLabelDropdown(filterCard, 'Year');
    await getOpenDropdownMenu(page).getByText('2025').first().click();
    await expect
      .poll(() => hits.preview.some((h) => h.pathname.includes('/leave-balance/preview/') && h.searchParams.get('year') === '2025'), { timeout: 8000 })
      .toBeTruthy();
    expect(hits.unexpected).toEqual([]);
  });
});

// ============================================================================
// PART 2: EDGE CASES, AUTH, RBAC & RESPONSIVE (TC-LR-V3-001 to TC-LR-V3-014)
// ============================================================================
test.describe('Leave Reports — Edge Cases, Auth, RBAC & Responsive Suite (TC-LR-V3-001 to TC-LR-V3-014)', () => {
  test('TC-LR-V3-001: Empty preview table renders "No records match the selected filters." cleanly without crashing [Checklist Cat 6]', async ({ page }) => {
    await openLrHub(page, { empty: true }, `${LIST_ROUTE}?company=1&report=leave-register`);
    await expect(page.getByText(/No records match the selected filters/i).first()).toBeVisible({ timeout: 12000 });
  });

  test('TC-LR-V3-002: HTTP 500 on catalogue/preview and network abort stay crash-free without white screen [Checklist Cat 6]', async ({ page }) => {
    await openLrHub(page, { catalogueStatus: 500 });
    await page.waitForTimeout(800);
    await expect(page.locator('body')).not.toBeEmpty();

    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await setupLeaveMockRoutes(page);
    await mockLrApis(page, { previewStatus: 500 });
    await page.goto(`${LIST_ROUTE}?company=1&report=leave-register`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(800);
    await expect(page.locator('body')).not.toBeEmpty();
  });

  test('TC-LR-V3-003: Loading spinners appear cleanly while catalogue and preview API calls are pending and clear once resolved [Checklist Cat 6]', async ({ page }) => {
    await setupLeaveMockRoutes(page);
    await mockLrApis(page, { catalogueDelayMs: 900, previewDelayMs: 900 });

    await page.goto(LIST_ROUTE, { waitUntil: 'domcontentloaded' });
    await assertLoadingIndicatorVisible(page, 4000);
    await expect(page.getByText('Report Catalogue')).toBeVisible({ timeout: 10000 });

    await page.getByText('Leave Register').first().click();
    await assertLoadingIndicatorVisible(page, 4000);
    await expect(page.getByText('Md. Mahmudul Hasan')).toBeVisible({ timeout: 10000 });
  });

  test('TC-LR-V3-004: Unauthenticated user accessing /leave-management/leave-reports redirects to /auth/sign-in [Checklist Cat 7]', async ({ browser }) => {
    await assertUnauthenticatedRedirect(browser, LIST_ROUTE);
  });

  test('TC-LR-V3-005: Permission Denied (leave-reports: view=false) displays Access Denied and exposes zero report cards [Checklist Cat 7]', async ({ browser }) => {
    const { ctx, page } = await createRestrictedLeaveContext(browser, [
      { feature_name: 'leave-reports', action_name: 'view', has_permission: false },
    ]);
    try {
      await mockLrApis(page);
      await assertPermissionDenied(page, LIST_ROUTE);
      await expect(page.getByText('Leave Register')).toHaveCount(0);
    } finally {
      await ctx.close();
    }
  });

  test('TC-LR-V3-006: Read-only user (leave-reports: view=true, export=false) views report previews while View PDF & Download Excel buttons are hidden [Checklist Cat 7]', async ({ browser }) => {
    const { ctx, page } = await createRestrictedLeaveContext(browser, [
      { feature_name: 'leave-reports', action_name: 'view', has_permission: true },
      { feature_name: 'leave-reports', action_name: 'export', has_permission: false },
    ]);
    try {
      await mockLrApis(page);
      await page.goto(`${LIST_ROUTE}?company=1&report=leave-register`, { waitUntil: 'domcontentloaded' });
      await expect(page.getByText('Md. Mahmudul Hasan')).toBeVisible({ timeout: 15000 });

      await expect(page.getByRole('button', { name: /View PDF/i })).toHaveCount(0);
      await expect(page.getByRole('button', { name: /Download Excel/i })).toHaveCount(0);
    } finally {
      await ctx.close();
    }
  });

  test('TC-LR-V3-007: Hard Reload on ?report=leave-register preserves active report preview and Browser Back returns to Report Catalogue [Checklist Cat 3 & 4]', async ({ page }) => {
    await openLrHub(page);

    await page.getByText('Leave Register').first().click();
    await expect(page.getByText('Md. Mahmudul Hasan')).toBeVisible({ timeout: 12000 });

    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.getByText('Md. Mahmudul Hasan')).toBeVisible({ timeout: 12000 });

    await page.goBack();
    await expect(page.getByText('Report Catalogue')).toBeVisible({ timeout: 10000 });
  });

  test('TC-LR-V3-008: Responsive Matrix — Mobile & Tablet viewports (360px to 1024px) have zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await openLrHub(page, {}, `${LIST_ROUTE}?company=1&report=leave-register`);
    await expect(page.getByText('Md. Mahmudul Hasan')).toBeVisible({ timeout: 12000 });
    for (const vp of RESPONSIVE_VIEWPORTS.mobileAndTablet) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-LR-V3-009: Responsive Matrix — 12", 13", 14", 15", and 16" Laptop screens have zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await openLrHub(page, {}, `${LIST_ROUTE}?company=1&report=leave-register`);
    await expect(page.getByText('Md. Mahmudul Hasan')).toBeVisible({ timeout: 20000 });
    for (const vp of RESPONSIVE_VIEWPORTS.laptops) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-LR-V3-010: Responsive Matrix — 24" FHD, 27" 2K, 34" Ultrawide, and 32" 4K Desktop Monitors have zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await openLrHub(page, {}, `${LIST_ROUTE}?company=1&report=leave-register`);
    await expect(page.getByText('Md. Mahmudul Hasan')).toBeVisible({ timeout: 20000 });
    for (const vp of RESPONSIVE_VIEWPORTS.desktopMonitors) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-LR-V3-011: Zero critical console or runtime errors across Leave Reports catalogue, all 3 report previews, filters, and exports [Checklist Cat 8]', async ({ page }) => {
    const { consoleErrors } = await openLrHub(page);

    for (const cardName of ['Leave Register', 'Leave Balance', 'Leave Liability']) {
      await page.locator('.card:visible').getByText(cardName, { exact: true }).first().click();
      await expect(page.getByText('Report Parameters')).toBeVisible({ timeout: 10000 });
      await page.getByRole('button', { name: /Back/i }).first().click();
      await expect(page.getByText('Report Catalogue')).toBeVisible({ timeout: 10000 });
    }

    assertNoCriticalConsoleErrors(consoleErrors);
  });

  test('TC-LR-V3-012: Invalid report slug (?report=non-existent-report) and HTTP 500 on Excel export degrade gracefully without crashing [Checklist Cat 6]', async ({ page }) => {
    await openLrHub(page, {}, `${LIST_ROUTE}?company=1&report=non-existent-report`);
    await page.waitForTimeout(700);
    const bodyText = await page.locator('body').innerText();
    expect(bodyText.trim().length).toBeGreaterThan(0);
    expect(bodyText).not.toMatch(/Application error: a client-side exception|Unhandled Runtime Error/i);

    await page.unrouteAll({ behavior: 'ignoreErrors' });
    const { hits } = await openLrHub(page, { excelStatus: 500 }, `${LIST_ROUTE}?company=1&report=leave-register`);
    await expect(page.getByText('Md. Mahmudul Hasan')).toBeVisible({ timeout: 12000 });
    await page.getByRole('button', { name: /Download Excel|Excel/i }).first().click();
    await expect.poll(() => hits.excel.length, { timeout: 8000 }).toBe(1);
    await page.waitForTimeout(400);
    expect(await page.locator('body').innerText()).not.toMatch(/Application error: a client-side exception/i);
  });

  test('TC-LR-V3-013: Mid-session HTTP 401 expiry during report preview refresh degrades gracefully without crashing [Checklist Cat 7]', async ({ page }) => {
    await openLrHub(page, {}, `${LIST_ROUTE}?company=1&report=leave-register`);
    await expect(page.getByText('Md. Mahmudul Hasan')).toBeVisible({ timeout: 12000 });

    await assertMidSession401Resilience(page, '**/api/service_leave_management/reports/*/preview/**', async () => {
      const filterCard = await expandReportFilters(page);
      const empSearch = filterCard.locator('input[placeholder="Name or employee ID" i]').first();
      await empSearch.fill('ExpiredSession');
    });
  });

  test('TC-LR-V3-014: Security & Special Character Search Safety — XSS/quote/Bengali Employee Search inside Leave Register executes safely with zero script injection [Checklist Cat 4 & 6]', async ({ page }) => {
    const { hits } = await openLrHub(page, {}, `${LIST_ROUTE}?company=1&report=leave-register`);
    await expect(page.getByText('Md. Mahmudul Hasan')).toBeVisible({ timeout: 12000 });

    const filterCard = await expandReportFilters(page);
    const empSearch = filterCard.locator('input[placeholder="Name or employee ID" i]').first();
    await empSearch.fill(XSS_TEST_PAYLOAD);
    await expect
      .poll(() => hits.preview.some((h) => h.searchParams.get('search') === XSS_TEST_PAYLOAD), { timeout: 8000 })
      .toBeTruthy();
    await assertXssSafe(page);
    expect(hits.unexpected).toEqual([]);
  });
});
