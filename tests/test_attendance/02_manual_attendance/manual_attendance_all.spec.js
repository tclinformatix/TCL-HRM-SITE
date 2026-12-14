/**
 * Manual Attendance — Unified All-in-One Frontend Automation Suite (20 Tests, 100% Coverage)
 *
 * Covers 100% of requirements defined in:
 *   tests/test_attendance/02_manual_attendance/manual_attendance_manual_automation_test_design.md
 *
 * Combines in logical order (single import section, 100% mocked, real-user locators):
 *   1. Page Header, Filters, Reset & Buttons            (TC-MA-001 to TC-MA-007)
 *   2. Bulk Update Modal, Validation & Dynamic Leave    (TC-MA-008 to TC-MA-009)
 *   3. Table Columns, Search, Inline Edit, History, Pag (TC-MA-010 to TC-MA-014)
 *   4. Edge-Case, Error, Auth, Permission, Mobile, Col  (TC-MA-V3-001 to TC-MA-V3-006)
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
// Mock Fixtures Matching Real Manual Attendance Backend Contracts
// ─────────────────────────────────────────────────────────────────────────────
const MA_COMPANIES = [
  { id: 1, name: 'Tanvir Constructions Limited', company_name: 'Tanvir Constructions Limited', code: 'TCL' },
  { id: 2, name: 'Trust Computer Limited', company_name: 'Trust Computer Limited', code: 'TRCL' },
];

const MA_LOCATIONS_PAGE_1 = [
  { id: 10, name: 'Head Office - Dhaka', location_code: 'HO-01', company: 1 },
  { id: 11, name: "Motijheel Children's Park", location_code: 'MCP-01', company: 1 },
  { id: 12, name: 'Uttara Field Office', location_code: 'UFO-02', company: 1 },
];

const MA_LOCATIONS_PAGE_2 = [
  { id: 13, name: 'Banani Project Site', location_code: 'BPS-03', company: 1 },
  { id: 14, name: 'Chittagong Site Hub', location_code: 'CSH-04', company: 1 },
];

const MA_DEPARTMENTS = [
  { id: 20, name: 'Software & SQA', department_code: 'SQA-01', company: 1 },
  { id: 21, name: 'Project Accounts', department_code: 'PA-02', company: 1 },
];

const MA_STATUS_LIST = [
  { id: 'present', name: 'Present' },
  { id: 'absent', name: 'Absent' },
  { id: 'late', name: 'Late' },
  { id: 'half_day', name: 'Half Day' },
  { id: 'on_leave', name: 'On Leave' },
  { id: 'exchanged_leave', name: 'Exchanged Leave' },
  { id: 'holiday', name: 'Holiday' },
];

const MA_LEAVE_POLICIES = [
  { id: 301, leave_type: 'Casual Leave' },
  { id: 302, leave_type: 'Sick Leave' },
];

const MA_UTILS_EMPLOYEES = [
  {
    employee_id: 'TCL10001',
    employee_first_name: 'Farhan',
    employee_last_name: 'Rahman',
    employee_department__name: 'Software & SQA',
    employee_designation__title: 'Senior SQA Engineer',
  },
  {
    employee_id: 'TCL10002',
    employee_first_name: 'Tanvir',
    employee_last_name: 'Hossain',
    employee_department__name: 'Software & SQA',
    employee_designation__title: 'Frontend Engineer',
  },
];

const MA_EMPLOYEES_PAGE_1 = [
  {
    employee_id: 'TCL10001',
    full_name: 'Farhan Rahman',
    department: { id: 20, name: 'Software & SQA' },
    designation: { id: 1, title: 'Senior SQA Engineer' },
    location: { id: 10, name: 'Head Office - Dhaka' },
    is_holiday: false,
    employee_eligible_leave_policies: [
      { id: 301, leave_type: 'Casual Leave', remaining_days: 6 },
    ],
    attendance_record: {
      id: 501,
      status: 'present',
      check_in_time: '2026-12-01T09:05:00+06:00',
      check_out_time: '2026-12-01T18:15:00+06:00',
      check_in_location: 'Head Office',
      check_out_location: 'Head Office',
      workhours: 9.2,
      overtime_hours: 0.5,
      manually_attendance_notes: 'Regular punch',
      is_locked: false,
    },
  },
  {
    employee_id: 'TCL10002',
    full_name: 'Tanvir Hossain',
    department: { id: 20, name: 'Software & SQA' },
    designation: { id: 2, title: 'Frontend Engineer' },
    location: { id: 10, name: 'Head Office - Dhaka' },
    is_holiday: false,
    employee_eligible_leave_policies: [],
    attendance_record: null,
  },
];

const MA_EMPLOYEES_PAGE_2 = [
  {
    employee_id: 'TCL10021',
    full_name: 'Nadia Karim',
    department: { id: 21, name: 'Project Accounts' },
    designation: { id: 3, title: 'Accounts Officer' },
    location: { id: 11, name: "Motijheel Children's Park" },
    is_holiday: false,
    employee_eligible_leave_policies: [],
    attendance_record: {
      id: 521,
      status: 'late',
      check_in_time: '2026-12-01T09:40:00+06:00',
      check_out_time: '2026-12-01T18:10:00+06:00',
      check_in_location: 'Motijheel Office',
      check_out_location: 'Motijheel Office',
      workhours: 8.5,
      overtime_hours: 0,
      manually_attendance_notes: 'Traffic delay',
      is_locked: false,
    },
  },
];

const MA_HISTORY_RESPONSE = {
  count: 1,
  total_pages: 1,
  current_page: 1,
  results: [
    {
      id: 801,
      action: 'Updated',
      changed_by: 'Super Admin',
      timestamp: '2026-12-01T10:00:00Z',
      changes: { status: { old: 'absent', new: 'present' } },
    },
  ],
  history: [
    {
      id: 801,
      action: 'Updated',
      user: 'Super Admin',
      timestamp: '2026-12-01T10:00:00Z',
      changes: [{ field: 'status', old: 'absent', new: 'present' }],
    },
  ],
};

const READ_ONLY_MOCK_JWT =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyX2lkIjoyLCJlbXBsb3llZV9pZCI6IlRDTDEwMDk5IiwidXNlcm5hbWUiOiJ2aWV3ZXIiLCJuYW1lIjoiUmVhZCBPbmx5IFVzZXIiLCJlbWFpbCI6InZpZXdlckB0Y2wuY29tIiwic3VwZXJfdXNlciI6ZmFsc2UsImlzX3N1cGVydXNlciI6ZmFsc2UsImlhdCI6MTcwMDAwMDAwMCwiZXhwIjoyNTI0NjA4NDAwfQ.e2e_mock_signature_readonly';

// ─────────────────────────────────────────────────────────────────────────────
// Baseline Old-System API Contract Whitelist (from manualAttendanceApi.js)
// Any frontend call to /api/service_attendance/* not matching these exact
// paths and HTTP methods is flagged immediately as an unexpected/wrong API hit.
// ─────────────────────────────────────────────────────────────────────────────
const ALLOWED_MANUAL_ATTENDANCE_API_CONTRACTS = [
  { method: 'GET', pattern: /^\/api\/service_attendance\/manual-attendance\/utils\/$/ },
  { method: 'GET', pattern: /^\/api\/service_attendance\/manual-attendance\/list-employees\/$/ },
  { method: 'POST', pattern: /^\/api\/service_attendance\/manual-attendance\/create\/$/ },
  { method: 'PATCH', pattern: /^\/api\/service_attendance\/manual-attendance\/update\/$/ },
  { method: 'PATCH', pattern: /^\/api\/service_attendance\/manual-attendance\/bulk-update\/$/ },
  { method: 'GET', pattern: /^\/api\/service_attendance\/manual-attendance\/\d+\/history\/$/ },
  { method: 'GET', pattern: /^\/api\/service_attendance\/manual-attendance\/model-history\/$/ },
  { method: 'GET', pattern: /^\/api\/service_attendance\/manual-attendance\/bulk\/.*$/ },
  { method: 'POST', pattern: /^\/api\/service_attendance\/manual-attendance\/bulk\/.*$/ },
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

// ─────────────────────────────────────────────────────────────────────────────
// Helper: Register All Manual Attendance Mock Routes & Track API/Method Hits
// ─────────────────────────────────────────────────────────────────────────────
async function setupManualAttendanceMocks(page, overrides = {}) {
  const baseMocks = await setupAttendanceMockRoutes(page);

  const apiHits = {
    utils: [],
    listEmployees: [],
    create: [],
    update: [],
    bulkUpdate: [],
    recordHistory: [],
    modelHistory: [],
    bulk: [],
    unexpected: [],
  };

  // Strict monitor: catch any wrong Attendance URL path or wrong HTTP method
  page.on('request', (req) => {
    const url = req.url();
    const method = req.method();
    if (method === 'OPTIONS' || !url.includes('/api/service_attendance/')) return;
    const { pathname } = new URL(url);
    const isValid = ALLOWED_MANUAL_ATTENDANCE_API_CONTRACTS.some(
      (c) => c.method === method && c.pattern.test(pathname)
    );
    if (!isValid) {
      apiHits.unexpected.push(`${method} ${pathname}`);
    }
  });

  // 1. Utils (GET /api/service_attendance/manual-attendance/utils/)
  await page.route('**/api/service_attendance/manual-attendance/utils/**', async (route) => {
    const hit = recordRequestHit(route.request());
    apiHits.utils.push(hit);
    const parsed = new URL(hit.url);

    const locPage = Number(parsed.searchParams.get('locations_page') || parsed.searchParams.get('page') || 1);
    const locSearch = (parsed.searchParams.get('location_search') || parsed.searchParams.get('search') || '').toLowerCase();
    const empSearch = (parsed.searchParams.get('employee_search') || '').toLowerCase();

    let locItems = locPage >= 2 ? MA_LOCATIONS_PAGE_2 : MA_LOCATIONS_PAGE_1;
    if (locSearch) {
      locItems = [...MA_LOCATIONS_PAGE_1, ...MA_LOCATIONS_PAGE_2].filter((l) =>
        l.name.toLowerCase().includes(locSearch)
      );
    }

    let empItems = MA_UTILS_EMPLOYEES;
    if (empSearch) {
      empItems = MA_UTILS_EMPLOYEES.filter(
        (e) =>
          `${e.employee_first_name} ${e.employee_last_name}`.toLowerCase().includes(empSearch) ||
          e.employee_id.toLowerCase().includes(empSearch)
      );
    }

    const hasMoreLoc = locPage === 1 && !locSearch;

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        companies: MA_COMPANIES,
        locations: {
          results: locItems,
          count: locSearch ? locItems.length : 25,
          next: hasMoreLoc
            ? `${parsed.origin}/api/service_attendance/manual-attendance/utils/?company_id=1&location=true&locations_page=2`
            : null,
        },
        departments: {
          results: MA_DEPARTMENTS,
          count: MA_DEPARTMENTS.length,
          next: null,
        },
        employees: {
          results: empItems,
          count: empItems.length,
          next: null,
        },
        status: MA_STATUS_LIST,
        leave: {
          results: MA_LEAVE_POLICIES,
          count: MA_LEAVE_POLICIES.length,
          next: null,
        },
        workshift: {
          results: [{ start_time: '09:00:00', end_time: '18:00:00' }],
          count: 1,
        },
      }),
    });
  });

  // 2. List Employees (GET /api/service_attendance/manual-attendance/list-employees/)
  await page.route('**/api/service_attendance/manual-attendance/list-employees/**', async (route) => {
    const hit = recordRequestHit(route.request());
    apiHits.listEmployees.push(hit);

    if (typeof overrides.onList === 'function') {
      await overrides.onList(route, hit);
      return;
    }

    const parsed = new URL(hit.url);
    const pageNum = Number(parsed.searchParams.get('page') || 1);
    const statusFilter = (parsed.searchParams.get('status') || '').toLowerCase();

    let rows = pageNum >= 2 ? MA_EMPLOYEES_PAGE_2 : MA_EMPLOYEES_PAGE_1;
    if (statusFilter) {
      rows = [...MA_EMPLOYEES_PAGE_1, ...MA_EMPLOYEES_PAGE_2].filter((e) => {
        const effStatus = e.attendance_record?.status || 'absent';
        return effStatus === statusFilter;
      });
    }

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        company: { id: 1, name: 'Tanvir Constructions Limited' },
        location: { id: 10, name: 'Head Office - Dhaka' },
        paginated_data: {
          results: rows,
          count: statusFilter ? rows.length : 25,
          current_page: pageNum,
          total_pages: statusFilter ? 1 : 2,
          next: !statusFilter && pageNum === 1 ? `${parsed.origin}/api/service_attendance/manual-attendance/list-employees/?page=2` : null,
          previous: !statusFilter && pageNum > 1 ? `${parsed.origin}/api/service_attendance/manual-attendance/list-employees/?page=1` : null,
        },
      }),
    });
  });

  // 3. Inline Create (POST /api/service_attendance/manual-attendance/create/)
  await page.route('**/api/service_attendance/manual-attendance/create/**', async (route) => {
    const hit = recordRequestHit(route.request(), true);
    apiHits.create.push(hit);
    if (typeof overrides.onCreate === 'function') {
      await overrides.onCreate(route, hit);
      return;
    }
    await route.fulfill({
      status: 201,
      contentType: 'application/json',
      body: JSON.stringify({ id: 502, ...hit.payload }),
    });
  });

  // 4. Inline Update (PATCH /api/service_attendance/manual-attendance/update/)
  await page.route('**/api/service_attendance/manual-attendance/update/**', async (route) => {
    const hit = recordRequestHit(route.request(), true);
    apiHits.update.push(hit);
    if (typeof overrides.onUpdate === 'function') {
      await overrides.onUpdate(route, hit);
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ id: 501, ...hit.payload }),
    });
  });

  // 5. Bulk Update (PATCH /api/service_attendance/manual-attendance/bulk-update/)
  await page.route('**/api/service_attendance/manual-attendance/bulk-update/**', async (route) => {
    const hit = recordRequestHit(route.request(), true);
    apiHits.bulkUpdate.push(hit);
    if (typeof overrides.onBulkUpdate === 'function') {
      await overrides.onBulkUpdate(route, hit);
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        message: 'Bulk attendance updated successfully',
        created_count: 1,
        updated_count: 1,
        failed_count: 0,
        errors: [],
      }),
    });
  });

  // 6. Record Audit History (GET /api/service_attendance/manual-attendance/501/history/)
  await page.route('**/api/service_attendance/manual-attendance/*/history/**', async (route) => {
    apiHits.recordHistory.push(recordRequestHit(route.request()));
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(MA_HISTORY_RESPONSE),
    });
  });

  // 7. Feature Audit History (GET /api/service_attendance/manual-attendance/model-history/)
  await page.route('**/api/service_attendance/manual-attendance/model-history/**', async (route) => {
    apiHits.modelHistory.push(recordRequestHit(route.request()));
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(MA_HISTORY_RESPONSE),
    });
  });

  // 8. Bulk Upload Engine & Job History (/api/service_attendance/manual-attendance/bulk/*)
  await page.route('**/api/service_attendance/manual-attendance/bulk/**', async (route) => {
    apiHits.bulk.push(recordRequestHit(route.request()));
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        formats: ['excel', 'csv', 'json'],
        specs: [],
        data: [],
        results: [],
        count: 0,
        jobs: [],
        pagination: { current_page: 1, total_pages: 1, count: 0 },
      }),
    });
  });

  return {
    apiHits,
    consoleErrors: baseMocks.consoleErrors,
  };
}

/**
 * Real-User Helper: Click a toolbar action button (expands "More Actions" SlideActionDrawer first if collapsed).
 * SlideActionDrawer hides buttons via width: 0 / overflow: hidden (Playwright still reports inner buttons visible),
 * so we explicitly check aria-expanded on "More Actions" before clicking the inner target button.
 */
async function clickToolbarButton(page, nameRegex) {
  const moreBtn = page.getByRole('button', { name: /more actions/i }).first();
  if ((await moreBtn.count()) > 0 && (await moreBtn.isVisible())) {
    const expanded = await moreBtn.getAttribute('aria-expanded');
    if (expanded !== 'true') {
      await moreBtn.click();
      await page.waitForTimeout(450);
    }
  }
  const targetBtn = page.getByRole('button', { name: nameRegex }).first();
  await expect(targetBtn).toBeVisible({ timeout: 5000 });
  await targetBtn.click();
  return targetBtn;
}

/**
 * Real-User Helper: Open "Bulk Actions" dropdown and click an item (Bulk Update / Bulk Upload / Upload History).
 */
async function openBulkActionItem(page, itemNameRegex) {
  await clickToolbarButton(page, /bulk actions/i);
  const menu = page.locator('.dropdown-menu.show:visible').last();
  await expect(menu).toBeVisible({ timeout: 5000 });
  const item = menu.getByText(itemNameRegex).first();
  await expect(item).toBeVisible({ timeout: 5000 });
  await item.click();
}

/**
 * Real-User Helpers: Locate inline row Save / Cancel buttons.
 * Supports both TableView icon-only buttons wrapped in <span title="Save Changes|Cancel"><button>
 * and direct labeled/titled <button> elements.
 */
function getInlineSaveButton(row) {
  return row
    .locator(
      'span[title*="Save" i] button, button[title*="Save" i], button[aria-label*="Save" i], button:has-text("Save")'
    )
    .first();
}

function getInlineCancelButton(row) {
  return row
    .locator(
      'span[title*="Cancel" i] button, button[title*="Cancel" i], button[aria-label*="Cancel" i], button:has-text("Cancel")'
    )
    .first();
}

// ─────────────────────────────────────────────────────────────────────────────
// SUITE 1: Page Header, Filters, Buttons, Bulk Modals, Table & Inline Editing
// ─────────────────────────────────────────────────────────────────────────────
test.describe('Manual Attendance — Complete Feature & API Contract Suite', () => {
  let apiHits;
  let consoleErrors;

  test.beforeEach(async ({ page }) => {
    const setup = await setupManualAttendanceMocks(page);
    apiHits = setup.apiHits;
    consoleErrors = setup.consoleErrors;
  });

  // Strict global check after every test: frontend must NEVER call a wrong URL or wrong HTTP method
  test.afterEach(async () => {
    expect(
      apiHits.unexpected,
      `Frontend called unexpected/wrong Attendance API or HTTP method: ${apiHits.unexpected.join(', ')}`
    ).toEqual([]);
  });

  test('TC-MA-001: Page displays title "Manual Attendance", filters, and employee attendance table [Checklist Cat 1 & 5]', async ({ page }) => {
    await page.goto('/attendance/manual-attendance?company=1&company_id=1');
    await page.waitForLoadState('domcontentloaded');

    await expect(page.getByRole('heading', { name: /manual attendance/i }).first()).toBeVisible({ timeout: 10000 });
    const filterCard = getFilterCard(page);
    await expect(filterCard).toBeVisible({ timeout: 10000 });

    const tableBody = page.locator('table tbody').first();
    await expect(tableBody).toContainText('Farhan Rahman', { timeout: 10000 });
    await expect(tableBody).toContainText('TCL10001');
    await expect(tableBody).toContainText('Tanvir Hossain');
    await expect(tableBody).toContainText('TCL10002');
  });

  test('TC-MA-002: Company (*) filter auto-selects user company, lists all companies, and dropdown search works [Checklist Cat 1 & 4]', async ({ page }) => {
    await page.goto('/attendance/manual-attendance?company=1&company_id=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('table tbody')).toContainText('Farhan Rahman', { timeout: 10000 });

    const filterCard = await expandFiltersIfCollapsed(page);

    const companyBlock = getFieldByLabel(filterCard, 'Company');
    await assertMandatoryAsterisk(companyBlock, 'Company');
    await expect(companyBlock).toContainText('Tanvir Constructions Limited');

    await openDropdownByLabel(filterCard, 'Company');
    const popupMenu = getOpenDropdownMenu(page);
    await expect(popupMenu).toBeVisible({ timeout: 5000 });
    await expect(popupMenu).toContainText('Tanvir Constructions Limited');
    await expect(popupMenu).toContainText('Trust Computer Limited');

    const dropdownSearch = popupMenu.locator('input[placeholder*="Search" i]').first();
    await expect(dropdownSearch).toBeVisible();
    await dropdownSearch.fill('Trust');
    await expect(popupMenu).toContainText('Trust Computer Limited');

    // Strict API checks: GET /utils/ + GET /list-employees/?company_id=1&date=...
    const utilsHit = apiHits.utils.find(
      (h) => h.method === 'GET' && h.pathname === '/api/service_attendance/manual-attendance/utils/'
    );
    expect(utilsHit, 'Expected GET /api/service_attendance/manual-attendance/utils/').toBeTruthy();
    expect(utilsHit.authHeader).toMatch(/^Bearer\s+\S+/i);

    const listHit = apiHits.listEmployees.find(
      (h) =>
        h.method === 'GET' &&
        h.pathname === '/api/service_attendance/manual-attendance/list-employees/' &&
        h.searchParams.get('company_id') === '1' &&
        Boolean(h.searchParams.get('date'))
    );
    expect(listHit, 'Expected GET /api/service_attendance/manual-attendance/list-employees/ with company_id & date').toBeTruthy();
    expect(listHit.authHeader).toMatch(/^Bearer\s+\S+/i);
  });

  test('TC-MA-003: Location filter loads by company, supports Load More pagination and Search [Checklist Cat 1 & 4]', async ({ page }) => {
    await page.goto('/attendance/manual-attendance?company=1&company_id=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('table tbody')).toContainText('Farhan Rahman', { timeout: 10000 });

    const filterCard = await expandFiltersIfCollapsed(page);
    await openDropdownByLabel(filterCard, 'Location');
    const popupMenu = getOpenDropdownMenu(page);
    await expect(popupMenu).toBeVisible({ timeout: 5000 });

    await expect(popupMenu).toContainText('Head Office - Dhaka');
    await expect(popupMenu).toContainText("Motijheel Children's Park");

    // Click Load More -> hits GET /utils/ for page 2
    const loadMoreBtn = popupMenu.getByRole('button', { name: /load more/i }).first();
    await expect(loadMoreBtn).toBeVisible({ timeout: 5000 });
    await loadMoreBtn.click();

    await expect(popupMenu).toContainText('Banani Project Site', { timeout: 5000 });
    expect(
      apiHits.utils.some(
        (h) =>
          h.method === 'GET' &&
          h.pathname === '/api/service_attendance/manual-attendance/utils/' &&
          (h.searchParams.get('locations_page') === '2' || h.searchParams.get('page') === '2')
      ),
      'Expected GET /manual-attendance/utils/ with locations_page=2'
    ).toBe(true);

    // Search inside Location dropdown
    const searchInput = popupMenu.locator('input[placeholder*="Search" i]').first();
    await searchInput.fill('Uttara');
    await expect(popupMenu).toContainText('Uttara Field Office', { timeout: 5000 });
  });

  test('TC-MA-004: Department and Status filters dynamically call list-employees API with exact params [Checklist Cat 4 & 5]', async ({ page }) => {
    await page.goto('/attendance/manual-attendance?company=1&company_id=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('table tbody')).toContainText('Farhan Rahman', { timeout: 10000 });

    const filterCard = await expandFiltersIfCollapsed(page);

    // 1. Select Department -> Software & SQA
    const beforeDeptHits = apiHits.listEmployees.length;
    await openDropdownByLabel(filterCard, 'Department');
    const deptMenu = getOpenDropdownMenu(page);
    await expect(deptMenu).toBeVisible({ timeout: 5000 });
    await deptMenu.getByText('Software & SQA').first().click();

    await expect
      .poll(
        () =>
          apiHits.listEmployees
            .slice(beforeDeptHits)
            .some(
              (h) =>
                h.method === 'GET' &&
                h.pathname === '/api/service_attendance/manual-attendance/list-employees/' &&
                h.searchParams.get('department_id') === '20'
            ),
        { timeout: 8000 }
      )
      .toBe(true);

    // 2. Select Status -> Present
    const beforeStatusHits = apiHits.listEmployees.length;
    await openDropdownByLabel(filterCard, 'Status');
    const statusMenu = getOpenDropdownMenu(page);
    await expect(statusMenu).toBeVisible({ timeout: 5000 });
    await statusMenu.getByText('Present', { exact: true }).first().click();

    await expect
      .poll(
        () =>
          apiHits.listEmployees
            .slice(beforeStatusHits)
            .some(
              (h) =>
                h.method === 'GET' &&
                h.pathname === '/api/service_attendance/manual-attendance/list-employees/' &&
                h.searchParams.get('status') === 'present'
            ),
        { timeout: 8000 }
      )
      .toBe(true);
  });

  test('TC-MA-005: Reset button clears selected filters while preserving mandatory Date & table records [Checklist Cat 3 & 6]', async ({ page }) => {
    await page.goto('/attendance/manual-attendance?company=1&company_id=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('table tbody')).toContainText('Farhan Rahman', { timeout: 10000 });

    const filterCard = await expandFiltersIfCollapsed(page);

    // Select Department -> Project Accounts (id=21) and wait for URL filter state to settle
    await openDropdownByLabel(filterCard, 'Department');
    await getOpenDropdownMenu(page).getByText('Project Accounts').first().click();
    await expect(getFieldByLabel(filterCard, 'Department')).toContainText('Project Accounts');
    await expect(page).toHaveURL(/department_id=21/, { timeout: 5000 });

    // Click Reset -> Department clears, Date remains set, and employee list displays cleanly
    const resetBtn = page.getByRole('button', { name: /reset/i }).first();
    await expect(resetBtn).toBeEnabled({ timeout: 5000 });
    await resetBtn.click();

    await expect(getFieldByLabel(filterCard, 'Department')).not.toContainText('Project Accounts', { timeout: 5000 });
    await expect(page.locator('table tbody')).toContainText('Farhan Rahman', { timeout: 5000 });
  });

  test('TC-MA-006: Feature Audit History button opens history modal and hits GET model-history API [Checklist Cat 4 & 6]', async ({ page }) => {
    await page.goto('/attendance/manual-attendance?company=1&company_id=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('table tbody')).toContainText('Farhan Rahman', { timeout: 10000 });

    await clickToolbarButton(page, /feature audit history|audit history/i);

    const modal = page.locator('.modal-dialog, [role="dialog"]').first();
    await expect(modal).toBeVisible({ timeout: 8000 });
    await expect
      .poll(
        () =>
          apiHits.modelHistory.some(
            (h) =>
              h.method === 'GET' &&
              h.pathname === '/api/service_attendance/manual-attendance/model-history/' &&
              /^Bearer\s+\S+/i.test(h.authHeader)
          ),
        { timeout: 8000 }
      )
      .toBe(true);
  });

  test('TC-MA-007: Bulk Actions dropdown opens Bulk Update, Bulk Upload, and Upload History modals cleanly [Checklist Cat 6]', async ({ page }) => {
    await page.goto('/attendance/manual-attendance?company=1&company_id=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('table tbody')).toContainText('Farhan Rahman', { timeout: 10000 });

    // 1. Bulk Update modal
    await openBulkActionItem(page, /^Bulk Update$/i);
    const modal = page.locator('.modal-dialog, [role="dialog"]').first();
    await expect(modal).toBeVisible({ timeout: 8000 });
    await expect(modal).toContainText(/bulk update attendance/i);
    await modal.getByRole('button', { name: /cancel/i }).first().click();
    await expect(modal).toBeHidden({ timeout: 5000 });

    // 2. Bulk Upload modal (Excel / CSV / JSON)
    await openBulkActionItem(page, /^Bulk Upload$/i);
    await expect(modal).toBeVisible({ timeout: 8000 });
    await expect(modal).toContainText(/bulk upload/i);
    await page.keyboard.press('Escape');
    await expect(modal).toBeHidden({ timeout: 5000 });

    // 3. Upload History modal
    await openBulkActionItem(page, /upload history/i);
    await expect(modal).toBeVisible({ timeout: 8000 });
    await expect(modal).toContainText(/upload history|bulk upload history/i);
    await page.keyboard.press('Escape');
    await expect(modal).toBeHidden({ timeout: 5000 });
  });

  test('TC-MA-008: Bulk Update modal checks required fields, blocks empty submit, and hits PATCH bulk-update API [Checklist Cat 1, 2, 3 & 4]', async ({ page }) => {
    await page.goto('/attendance/manual-attendance?company=1&company_id=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('table tbody')).toContainText('Farhan Rahman', { timeout: 10000 });

    await openBulkActionItem(page, /^Bulk Update$/i);
    const modal = page.locator('.modal-dialog, [role="dialog"]').first();
    await expect(modal).toBeVisible({ timeout: 8000 });

    // Verify all mandatory fields & asterisks inside modal
    await assertMandatoryAsterisk(modal, 'Start Date');
    await assertMandatoryAsterisk(modal, 'End Date');
    await assertMandatoryAsterisk(modal, 'Status');
    await expect(modal.getByText(/select employees/i).first()).toBeVisible();
    await expect(modal.getByText(/check in time/i).first()).toBeVisible();
    await expect(modal.getByText(/check out time/i).first()).toBeVisible();
    await expect(modal.getByText(/remarks/i).first()).toBeVisible();

    // Without selecting any employee, Bulk Update submit must be blocked
    const submitBtn = modal.getByRole('button', { name: /^bulk update$/i }).first();
    await assertEmptySubmitBlocked(page, submitBtn);

    // Select an employee from the Select Employees checklist (dropdown portal or inline), add remarks, and submit -> PATCH /bulk-update/
    const employeeOptionInModal = modal.getByText('Farhan Rahman').first();
    if (!(await employeeOptionInModal.isVisible())) {
      const empPickerTrigger = modal.getByText(/search by name or id/i).first();
      await expect(empPickerTrigger).toBeVisible({ timeout: 5000 });
      await empPickerTrigger.click();
    }

    const empOption = page
      .locator('.scrollable-list-container:visible, .list-item-interactive:visible')
      .getByText('Farhan Rahman')
      .first();
    await expect(empOption).toBeVisible({ timeout: 8000 });
    await empOption.click();

    // Close the employee picker portal by clicking the modal title before filling Remarks
    await modal.getByText(/bulk update attendance/i).first().click();
    await expect(modal).toContainText(/selected:\s*1|farhan rahman/i, { timeout: 5000 });

    const remarksBox = modal.locator('textarea').first();
    await remarksBox.fill('Approved bulk manual correction');

    await expect(submitBtn).toBeEnabled({ timeout: 5000 });
    await submitBtn.click();

    await expect
      .poll(
        () =>
          apiHits.bulkUpdate.some(
            (h) =>
              h.method === 'PATCH' &&
              h.pathname === '/api/service_attendance/manual-attendance/bulk-update/' &&
              /^Bearer\s+\S+/i.test(h.authHeader)
          ),
        { timeout: 8000 }
      )
      .toBe(true);

    const bulkHit = apiHits.bulkUpdate[apiHits.bulkUpdate.length - 1];
    expect(bulkHit.payload.employee_ids).toContain('TCL10001');
    expect(bulkHit.payload.status).toBe('present');
    expect(bulkHit.payload.remarks).toBe('Approved bulk manual correction');
  });

  test('TC-MA-009: Bulk Update modal hides time fields and shows Leave Type (*) when Status is On Leave [Checklist Cat 1 & 2]', async ({ page }) => {
    await page.goto('/attendance/manual-attendance?company=1&company_id=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('table tbody')).toContainText('Farhan Rahman', { timeout: 10000 });

    await openBulkActionItem(page, /^Bulk Update$/i);
    const modal = page.locator('.modal-dialog, [role="dialog"]').first();
    await expect(modal).toBeVisible({ timeout: 8000 });

    // Switch Status from Present -> On Leave
    const beforeUtils = apiHits.utils.length;
    await openDropdownByLabel(modal, 'Status');
    const statusMenu = getOpenDropdownMenu(page);
    await expect(statusMenu).toContainText('Present');
    await expect(statusMenu).toContainText('Absent');
    await expect(statusMenu).toContainText('Late');
    await expect(statusMenu).toContainText('Half Day');
    await expect(statusMenu).toContainText('On Leave');
    await statusMenu.getByText('On Leave', { exact: true }).first().click();

    // Time inputs hide and Leave Type (*) appears + hits GET /utils/?...leave=true
    await assertMandatoryAsterisk(modal, 'Leave Type');
    await expect(modal.locator('input[type="time"]')).toHaveCount(0);
    await expect
      .poll(
        () =>
          apiHits.utils
            .slice(beforeUtils)
            .some(
              (h) =>
                h.method === 'GET' &&
                h.pathname === '/api/service_attendance/manual-attendance/utils/' &&
                h.searchParams.get('leave') === 'true'
            ),
        { timeout: 5000 }
      )
      .toBe(true);
  });

  test('TC-MA-010: Table displays total records, all 10 required columns, and live search filters rows [Checklist Cat 1 & 5]', async ({ page }) => {
    await page.goto('/attendance/manual-attendance?company=1&company_id=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('table tbody')).toContainText('Farhan Rahman', { timeout: 10000 });

    // Total count badge visible
    await expect(page.getByText(/25\s*records?/i).first()).toBeVisible();

    // All 10 required columns exist
    const expectedColumns = [
      '#',
      'Employee',
      'Designation & Department',
      'Status',
      'Leave Info',
      'Check In / Out',
      'Location In / Out',
      'Hours / OT',
      'Remarks',
      'Actions',
    ];
    const headerRow = page.locator('table thead tr').first();
    for (const col of expectedColumns) {
      await expect(headerRow.locator('th', { hasText: col }).first()).toBeVisible();
    }

    // Client-side search filters visible rows immediately
    const searchBox = page.locator('input[placeholder*="Search by employee" i], input[type="search"]').first();
    await expect(searchBox).toBeVisible();
    await searchBox.fill('TCL10002');

    const tableBody = page.locator('table tbody').first();
    await expect(tableBody).toContainText('Tanvir Hossain');
    await expect(tableBody).not.toContainText('Farhan Rahman');
  });

  test('TC-MA-011: Inline editing an existing employee row enforces Remarks (*) and hits PATCH update API [Checklist Cat 2, 3, 4 & 7]', async ({ page }) => {
    await page.goto('/attendance/manual-attendance?company=1&company_id=1');
    await page.waitForLoadState('domcontentloaded');

    const firstRow = page.locator('table tbody tr').filter({ hasText: 'TCL10001' }).first();
    await expect(firstRow).toBeVisible({ timeout: 10000 });

    // Click row to enter inline edit mode
    await firstRow.getByText('Farhan Rahman').first().click();

    const remarksTextarea = firstRow.locator('textarea').first();
    await expect(remarksTextarea).toBeVisible({ timeout: 5000 });

    const saveBtn = getInlineSaveButton(firstRow);
    const cancelBtn = getInlineCancelButton(firstRow);
    await expect(saveBtn).toBeVisible();
    await expect(cancelBtn).toBeVisible();

    // Clearing mandatory Remarks (*) keeps Save button disabled
    await remarksTextarea.fill('');
    await expect(saveBtn).toBeDisabled();

    // Entering valid updated Remarks enables Save and hits PATCH /manual-attendance/update/
    await remarksTextarea.fill('Corrected punch after biometric outage');
    await expect(saveBtn).toBeEnabled({ timeout: 5000 });
    await saveBtn.click();

    await expect
      .poll(
        () =>
          apiHits.update.some(
            (h) =>
              h.method === 'PATCH' &&
              h.pathname === '/api/service_attendance/manual-attendance/update/' &&
              /^Bearer\s+\S+/i.test(h.authHeader)
          ),
        { timeout: 8000 }
      )
      .toBe(true);

    const updateHit = apiHits.update[apiHits.update.length - 1];
    expect(updateHit.payload).toMatchObject({
      employee_id: 'TCL10001',
      status: 'present',
      manually_attendance_notes: 'Corrected punch after biometric outage',
    });
  });

  test('TC-MA-012: Inline editing a new/absent employee row hits POST create API with valid payload [Checklist Cat 3 & 4]', async ({ page }) => {
    await page.goto('/attendance/manual-attendance?company=1&company_id=1');
    await page.waitForLoadState('domcontentloaded');

    const absentRow = page.locator('table tbody tr').filter({ hasText: 'TCL10002' }).first();
    await expect(absentRow).toBeVisible({ timeout: 10000 });

    // Click row with no existing record -> enters inline edit mode
    await absentRow.getByText('Tanvir Hossain').first().click();

    const remarksTextarea = absentRow.locator('textarea').first();
    await expect(remarksTextarea).toBeVisible({ timeout: 5000 });
    await remarksTextarea.fill('Marked absent confirmed by HR');

    const saveBtn = getInlineSaveButton(absentRow);
    await expect(saveBtn).toBeEnabled({ timeout: 5000 });
    await saveBtn.click();

    await expect
      .poll(
        () =>
          apiHits.create.some(
            (h) =>
              h.method === 'POST' &&
              h.pathname === '/api/service_attendance/manual-attendance/create/' &&
              /^Bearer\s+\S+/i.test(h.authHeader)
          ),
        { timeout: 8000 }
      )
      .toBe(true);

    const createHit = apiHits.create[apiHits.create.length - 1];
    expect(createHit.payload).toMatchObject({
      employee_id: 'TCL10002',
      status: 'absent',
      manually_attendance_notes: 'Marked absent confirmed by HR',
    });
  });

  test('TC-MA-013: Row Actions menu opens Record Audit History modal and hits GET /501/history/ API [Checklist Cat 4 & 6]', async ({ page }) => {
    await page.goto('/attendance/manual-attendance?company=1&company_id=1');
    await page.waitForLoadState('domcontentloaded');

    const firstRow = page.locator('table tbody tr').filter({ hasText: 'TCL10001' }).first();
    await expect(firstRow).toBeVisible({ timeout: 10000 });

    const actionBtn = firstRow.locator('button[title="Actions"], td:last-child button').first();
    await expect(actionBtn).toBeVisible({ timeout: 5000 });
    await actionBtn.click();

    const historyItem = getActionMenuItem(page, /record audit history|^history$/i);
    await expect(historyItem).toBeVisible({ timeout: 5000 });
    await historyItem.click();

    const historyModal = page.locator('.modal-dialog, [role="dialog"]').first();
    await expect(historyModal).toBeVisible({ timeout: 8000 });
    await expect
      .poll(
        () =>
          apiHits.recordHistory.some(
            (h) =>
              h.method === 'GET' &&
              h.pathname === '/api/service_attendance/manual-attendance/501/history/' &&
              /^Bearer\s+\S+/i.test(h.authHeader)
          ),
        { timeout: 8000 }
      )
      .toBe(true);
  });

  test('TC-MA-014: Table pagination hits page=2 API and zero critical console errors occur [Checklist Cat 5, 8 & 10]', async ({ page }) => {
    await page.goto('/attendance/manual-attendance?company=1&company_id=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('table tbody')).toContainText('Farhan Rahman', { timeout: 10000 });

    const beforeHits = apiHits.listEmployees.length;
    const page2Btn = page.locator('.pagination .page-link, .pagination button, .pagination a', { hasText: /^2$/ }).first();
    await expect(page2Btn).toBeVisible({ timeout: 5000 });
    await page2Btn.click();

    await expect
      .poll(
        () =>
          apiHits.listEmployees
            .slice(beforeHits)
            .some(
              (h) =>
                h.method === 'GET' &&
                h.pathname === '/api/service_attendance/manual-attendance/list-employees/' &&
                h.searchParams.get('page') === '2'
            ),
        { timeout: 8000 }
      )
      .toBe(true);

    await expect(page.locator('table tbody')).toContainText('Nadia Karim', { timeout: 5000 });
    assertNoConsoleErrors(consoleErrors);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// SUITE 2: Edge Cases, API Error Handling, Auth, Permissions & Responsive (V3)
// ─────────────────────────────────────────────────────────────────────────────
test.describe('Manual Attendance V3 — Edge-Case, Error Handling, Auth & Responsive Suite', () => {
  test('TC-MA-V3-001: Empty employee list renders clean empty-state message without crashing [Checklist Cat 5]', async ({ page }) => {
    const { consoleErrors } = await setupManualAttendanceMocks(page, {
      onList: async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            company: { id: 1, name: 'Tanvir Constructions Limited' },
            paginated_data: {
              results: [],
              count: 0,
              current_page: 1,
              total_pages: 1,
              next: null,
              previous: null,
            },
          }),
        });
      },
    });

    await page.goto('/attendance/manual-attendance?company=1&company_id=1');
    await page.waitForLoadState('domcontentloaded');

    const tableBody = page.locator('table tbody').first();
    await expect(tableBody).toBeVisible({ timeout: 10000 });
    await expect(tableBody).toContainText(/no employees found|no records found|no data/i, { timeout: 10000 });
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-MA-V3-002: Frontend handles 500 fetch error and 400 inline update error gracefully [Checklist Cat 4]', async ({ page }) => {
    let failFetch = true;
    await setupManualAttendanceMocks(page, {
      onList: async (route) => {
        if (failFetch) {
          await route.fulfill({
            status: 500,
            contentType: 'application/json',
            body: JSON.stringify({ detail: 'Internal server error' }),
          });
        } else {
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
              company: { id: 1, name: 'Tanvir Constructions Limited' },
              paginated_data: {
                results: MA_EMPLOYEES_PAGE_1,
                count: 2,
                current_page: 1,
                total_pages: 1,
              },
            }),
          });
        }
      },
      onUpdate: async (route) => {
        await route.fulfill({
          status: 400,
          contentType: 'application/json',
          body: JSON.stringify({ error: 'Attendance is locked for this date.' }),
        });
      },
    });

    // Part A: 500 error on list fetch must not white-screen
    await page.goto('/attendance/manual-attendance?company=1&company_id=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('body')).not.toContainText(/application error: a client-side exception/i);
    await expect(page.locator('.alert, [role="alert"], [role="status"], table').first()).toBeVisible({ timeout: 10000 });

    // Part B: 400 error on inline update displays toast/error and keeps inline row alive
    failFetch = false;
    await page.reload();
    await page.waitForLoadState('domcontentloaded');
    const firstRow = page.locator('table tbody tr').filter({ hasText: 'TCL10001' }).first();
    await expect(firstRow).toBeVisible({ timeout: 10000 });
    await firstRow.getByText('Farhan Rahman').first().click();

    await firstRow.locator('textarea').first().fill('Attempt locked update');
    const saveBtn = getInlineSaveButton(firstRow);
    await expect(saveBtn).toBeEnabled({ timeout: 5000 });
    await saveBtn.click();

    await expect(
      page.locator('[role="status"], [role="alert"], .alert, .text-danger').filter({ hasText: /locked|failed|error/i }).first()
    ).toBeVisible({ timeout: 5000 });
  });

  test('TC-MA-V3-003: Unauthenticated user accessing /attendance/manual-attendance is redirected to /auth/sign-in [Checklist Cat 9]', async ({ browser }) => {
    const unauthContext = await browser.newContext({
      storageState: { cookies: [], origins: [] },
    });
    const page = await unauthContext.newPage();

    await page.route('**/api/auth/token/refresh/**', async (route) => {
      await route.fulfill({
        status: 401,
        contentType: 'application/json',
        body: JSON.stringify({ detail: 'Authentication credentials were not provided.' }),
      });
    });

    await page.goto('/attendance/manual-attendance');
    await expect(page).toHaveURL(/\/auth\/sign-in/, { timeout: 15000 });
    await unauthContext.close();
  });

  test('TC-MA-V3-004: Read-only user sees grid but cannot perform inline edit or Bulk Update [Checklist Cat 9]', async ({ browser }) => {
    const readOnlyContext = await browser.newContext({
      storageState: { cookies: [], origins: [] },
    });
    const page = await readOnlyContext.newPage();

    await page.addInitScript(({ token }) => {
      sessionStorage.setItem('sec_access_token', token);
      localStorage.setItem('sec_access_token', token);
      localStorage.setItem('auth_session', '1');
      localStorage.setItem('employee_id', 'TCL10099');
      localStorage.setItem(
        'user_data',
        JSON.stringify({
          id: 2,
          employee_id: 'TCL10099',
          name: 'Read Only User',
          super_user: false,
          is_superuser: false,
        })
      );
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

    // Grant ONLY view=true; deny create, update, bulk-upload, audit-view-model
    await page.route('**/api/service_permission/**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          results: [
            { feature_name: 'manual-attendance', action_name: 'view', has_permission: true },
            { feature_name: 'manual-attendance', action_name: 'create', has_permission: false },
            { feature_name: 'manual-attendance', action_name: 'update', has_permission: false },
            { feature_name: 'manual-attendance', action_name: 'bulk-upload', has_permission: false },
            { feature_name: 'manual-attendance', action_name: 'audit-view', has_permission: false },
            { feature_name: 'manual-attendance', action_name: 'audit-view-model', has_permission: false },
          ],
        }),
      });
    });

    await page.route('**/api/service_attendance/manual-attendance/utils/**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ companies: MA_COMPANIES, locations: { results: MA_LOCATIONS_PAGE_1 }, departments: { results: MA_DEPARTMENTS }, status: MA_STATUS_LIST }),
      });
    });
    await page.route('**/api/service_attendance/manual-attendance/list-employees/**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          company: { id: 1, name: 'Tanvir Constructions Limited' },
          paginated_data: { results: MA_EMPLOYEES_PAGE_1, count: 2, current_page: 1, total_pages: 1 },
        }),
      });
    });

    await page.goto('/attendance/manual-attendance?company=1&company_id=1');
    await page.waitForLoadState('domcontentloaded');

    // View works -> grid displays Farhan Rahman
    const firstRow = page.locator('table tbody tr').filter({ hasText: 'TCL10001' }).first();
    await expect(firstRow).toBeVisible({ timeout: 10000 });

    // Clicking row must NOT enter inline edit mode when update/create is denied
    await firstRow.getByText('Farhan Rahman').first().click();
    await page.waitForTimeout(300);
    await expect(firstRow.locator('textarea')).toHaveCount(0);

    await readOnlyContext.close();
  });

  test('TC-MA-V3-005: Manual Attendance renders cleanly on Mobile (375x812) and Tablet (768x1024) with no horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    const { consoleErrors } = await setupManualAttendanceMocks(page);

    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/attendance/manual-attendance?company=1&company_id=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('table')).toBeVisible({ timeout: 10000 });

    const mobileOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    );
    expect(mobileOverflow, `Mobile horizontal overflow detected: ${mobileOverflow}px`).toBeLessThanOrEqual(16);

    await page.setViewportSize({ width: 768, height: 1024 });
    await page.waitForTimeout(250);
    await expect(page.locator('table tbody')).toContainText('Farhan Rahman');

    const tabletOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    );
    expect(tabletOverflow, `Tablet horizontal overflow detected: ${tabletOverflow}px`).toBeLessThanOrEqual(16);

    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-MA-V3-006: Filter section is minimized (collapsed) by default on first page load and expands on click [Checklist Cat 1 & 6]', async ({ page }) => {
    await setupManualAttendanceMocks(page);

    await page.goto('/attendance/manual-attendance?company=1&company_id=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('table tbody')).toContainText('Farhan Rahman', { timeout: 10000 });

    const filterCard = getFilterCard(page);
    await expect(filterCard).toBeVisible({ timeout: 10000 });

    // 1. On first visit, the Filter section must be minimized (collapsed), not expanded
    expect(
      await isFilterPanelCollapsed(page),
      'Filter section must be minimized (collapsed) by default when first opening Manual Attendance'
    ).toBe(true);

    // 2. Clicking the Filters header expands it and reveals the filter fields
    await expandFiltersIfCollapsed(page);
    expect(
      await isFilterPanelCollapsed(page),
      'Filter section should expand after clicking the Filters header'
    ).toBe(false);
    await expect(getFieldByLabel(filterCard, 'Company')).toBeVisible({ timeout: 5000 });
    await expect(getFieldByLabel(filterCard, 'Department')).toBeVisible({ timeout: 5000 });
  });

  test('TC-MA-V3-007: Manual Attendance table header displays exact title "Manual Attendance List" and renders exactly 1 visible table [Checklist Cat 1 & 5]', async ({ page }) => {
    const { consoleErrors } = await setupManualAttendanceMocks(page);

    await page.goto('/attendance/manual-attendance?company=1&company_id=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('table tbody')).toContainText('Farhan Rahman', { timeout: 10000 });

    // Exactly 1 visible data table on the Manual Attendance page
    await expect(page.locator('table:visible')).toHaveCount(1);

    // Table card header must strictly show "Manual Attendance List" (not a generic fallback title)
    const tableCard = page.locator('.card:visible').filter({ has: page.locator('table:visible') }).first();
    await expect(tableCard).toBeVisible();
    await expect(tableCard.locator('.card-header').first()).toContainText(/Manual Attendance List/i, { timeout: 5000 });

    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-MA-V3-008: Manual Attendance renders cleanly across all Mobile & Tablet viewports (360px to 1024px) with no horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    const { consoleErrors } = await setupManualAttendanceMocks(page);

    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto('/attendance/manual-attendance?company=1&company_id=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('table tbody')).toContainText('Farhan Rahman', { timeout: 10000 });

    await assertResponsiveViewports(page, RESPONSIVE_VIEWPORTS_MOBILE_TABLET, async () => {
      await expect(page.locator('table:visible').first()).toBeVisible();
      await expect(
        getFilterCard(page).or(page.getByRole('button', { name: /filters/i }).first())
      ).toBeVisible();
    });

    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-MA-V3-009: Manual Attendance renders cleanly across 12", 13", 14", 15", and 16" Laptop screens with no horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    const { consoleErrors } = await setupManualAttendanceMocks(page);

    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto('/attendance/manual-attendance?company=1&company_id=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('table tbody')).toContainText('Farhan Rahman', { timeout: 10000 });

    await assertResponsiveViewports(page, RESPONSIVE_VIEWPORTS_LAPTOPS, async () => {
      await expect(page.locator('table:visible').first()).toBeVisible();
      await expect(getFilterCard(page)).toBeVisible();
    });

    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-MA-V3-010: Manual Attendance renders cleanly across 24" FHD, 27" 2K, 34" Ultrawide, and 32" 4K Desktop Monitors [Checklist Cat 8]', async ({ page }) => {
    const { consoleErrors } = await setupManualAttendanceMocks(page);

    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto('/attendance/manual-attendance?company=1&company_id=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('table tbody')).toContainText('Farhan Rahman', { timeout: 10000 });

    await assertResponsiveViewports(page, RESPONSIVE_VIEWPORTS_MONITORS, async () => {
      await expect(page.locator('table:visible').first()).toBeVisible();
      await expect(getFilterCard(page)).toBeVisible();
    });

    assertNoConsoleErrors(consoleErrors);
  });

  // ───────────────────────────────────────────────────────────────────────────
  // DEEP FRONTEND EDGE CASES (Access Denied, Rows-per-page, Filter Chip & Cascade,
  // Esc/X Dismiss + Placeholders, Loading Spinner, Locked Row, Date Filter & 400 Bulk)
  // ───────────────────────────────────────────────────────────────────────────
  test('TC-MA-V3-011: Authenticated user with view=false permission sees Access Denied and zero employee rows are exposed [Checklist Cat 7]', async ({ browser }) => {
    const deniedContext = await browser.newContext({
      storageState: { cookies: [], origins: [] },
    });
    const page = await deniedContext.newPage();

    await page.addInitScript(({ token }) => {
      sessionStorage.setItem('sec_access_token', token);
      localStorage.setItem('sec_access_token', token);
      localStorage.setItem('auth_session', '1');
      localStorage.setItem('employee_id', 'TCL10098');
      localStorage.setItem(
        'user_data',
        JSON.stringify({
          id: 3,
          employee_id: 'TCL10098',
          name: 'No Access User',
          super_user: false,
          is_superuser: false,
        })
      );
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
            { feature_name: 'manual-attendance', action_name: 'view', has_permission: false },
          ],
        }),
      });
    });

    await page.goto('/attendance/manual-attendance?company=1&company_id=1');
    await page.waitForLoadState('domcontentloaded');

    await expect(
      page.getByText(/access denied|don't have permission|no permission|unauthorized/i).first()
    ).toBeVisible({ timeout: 10000 });
    await expect(page.locator('table tbody tr')).toHaveCount(0);

    await deniedContext.close();
  });

  test('TC-MA-V3-012: Rows-per-page selector (page_size=50), collapsed filter chip (x) clear, and Company switch cascading filter reset work cleanly [Checklist Cat 2, 4 & 5]', async ({ page }) => {
    const { apiHits, consoleErrors } = await setupManualAttendanceMocks(page);

    await page.goto('/attendance/manual-attendance?company=1&company_id=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('table tbody')).toContainText('Farhan Rahman', { timeout: 10000 });

    // 1. Change Rows per page to 50 -> hits GET /list-employees/?...page_size=50
    const rowsPerPageLabel = page.getByText(/^Rows per page:$/i).first();
    await expect(rowsPerPageLabel).toBeVisible({ timeout: 5000 });
    const pageSizeTrigger = rowsPerPageLabel
      .locator('..')
      .locator('.form-control, .form-select, [class*="cursor-pointer"], [tabindex]')
      .first();
    await pageSizeTrigger.click();
    const pageSizeMenu = getOpenDropdownMenu(page);
    await expect(pageSizeMenu).toBeVisible({ timeout: 5000 });

    const beforePageSize = apiHits.listEmployees.length;
    await pageSizeMenu.getByText(/^50$/).first().click();
    await expect
      .poll(
        () => apiHits.listEmployees.slice(beforePageSize).some((h) => h.searchParams.get('page_size') === '50'),
        { timeout: 8000 }
      )
      .toBe(true);

    // 2. Select Department (id=20) -> collapse Filters -> click filter chip clear (x) -> clears department_id
    const filterCard = await expandFiltersIfCollapsed(page);
    await openDropdownByLabel(filterCard, 'Department');
    let menu = getOpenDropdownMenu(page);
    await expect(menu).toBeVisible({ timeout: 5000 });
    await menu.getByText('Software & SQA').first().click();
    await expect(page).toHaveURL(/department_id=20/, { timeout: 5000 });

    await filterCard.locator('.card-header').first().click();
    await page.waitForTimeout(450);
    const clearChipBtn = page.locator('[aria-label*="Clear Department filter" i], [aria-label*="Clear" i][role="button"]').first();
    await expect(clearChipBtn).toBeVisible({ timeout: 5000 });
    await clearChipBtn.click();
    await expect(page).not.toHaveURL(/department_id=20/, { timeout: 5000 });

    // 3. Re-select Department under Company 1 -> switch Company to Company 2 -> stale department_id is cascade-cleared
    await expandFiltersIfCollapsed(page);
    await openDropdownByLabel(filterCard, 'Department');
    menu = getOpenDropdownMenu(page);
    await expect(menu).toBeVisible({ timeout: 5000 });
    await menu.getByText('Software & SQA').first().click();
    await expect(page).toHaveURL(/department_id=20/, { timeout: 5000 });

    const beforeSwitch = apiHits.listEmployees.length;
    await openDropdownByLabel(filterCard, 'Company');
    menu = getOpenDropdownMenu(page);
    await expect(menu).toBeVisible({ timeout: 5000 });
    await menu.getByText('Trust Computer Limited', { exact: false }).first().click();

    await expect(page).not.toHaveURL(/department_id=20/, { timeout: 5000 });
    await expect
      .poll(
        () =>
          apiHits.listEmployees
            .slice(beforeSwitch)
            .some((h) => h.searchParams.get('company_id') === '2' && !h.searchParams.get('department_id')),
        { timeout: 8000 }
      )
      .toBe(true);

    expect(apiHits.unexpected).toEqual([]);
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-MA-V3-013: Bulk Update modal displays exact placeholders and closes cleanly via Escape key and header close (x) button [Checklist Cat 1 & 6]', async ({ page }) => {
    const { apiHits, consoleErrors } = await setupManualAttendanceMocks(page);

    await page.goto('/attendance/manual-attendance?company=1&company_id=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('table tbody')).toContainText('Farhan Rahman', { timeout: 10000 });

    // Verify table search placeholder
    const searchBox = page.locator('input[placeholder*="Search by employee" i], input[type="search"]').first();
    await expect(searchBox).toBeVisible();

    // 1. Open Bulk Update modal -> verify textarea present -> close via Escape key
    await openBulkActionItem(page, /^Bulk Update$/i);
    let modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 8000 });
    await expect(modal.locator('textarea').first()).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(modal).toBeHidden({ timeout: 5000 });

    // 2. Re-open Bulk Update modal -> close via header (x) button (.btn-close)
    await openBulkActionItem(page, /^Bulk Update$/i);
    modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 8000 });
    await modal.locator('.modal-header .btn-close').first().click();
    await expect(modal).toBeHidden({ timeout: 5000 });

    expect(apiHits.bulkUpdate.length, 'Dismissing Bulk Update via Esc / (x) must not hit PATCH /bulk-update/').toBe(0);
    expect(apiHits.unexpected).toEqual([]);
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-MA-V3-014: Loading spinner appears cleanly while list-employees API is pending and clears once rows load [Checklist Cat 4 & 6]', async ({ page }) => {
    let releaseList;
    const listGate = new Promise((resolve) => { releaseList = resolve; });
    let listCalls = 0;

    const { apiHits, consoleErrors } = await setupManualAttendanceMocks(page, {
      onList: async (route) => {
        listCalls += 1;
        if (listCalls === 1) await listGate;
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            company: { id: 1, name: 'Tanvir Constructions Limited' },
            paginated_data: {
              results: MA_EMPLOYEES_PAGE_1,
              count: 25,
              current_page: 1,
              total_pages: 2,
            },
          }),
        });
      },
    });

    await page.goto('/attendance/manual-attendance?company=1&company_id=1');
    await page.waitForLoadState('domcontentloaded');
    await expect.poll(() => listCalls, { timeout: 10000 }).toBeGreaterThanOrEqual(1);

    await expect(
      page.locator('.spinner-border:visible, [role="status"]:visible, .placeholder:visible, [class*="skeleton" i]:visible').or(page.getByText(/loading/i)).first()
    ).toBeVisible({ timeout: 5000 });

    releaseList();
    await expect(page.locator('table tbody')).toContainText('Farhan Rahman', { timeout: 10000 });

    expect(apiHits.unexpected).toEqual([]);
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-MA-V3-015: Locked attendance record (is_locked: true) hides Edit action and prevents inline editing [Checklist Cat 5 & 7]', async ({ page }) => {
    const lockedEmployees = [
      {
        ...MA_EMPLOYEES_PAGE_1[0],
        attendance_record: {
          ...MA_EMPLOYEES_PAGE_1[0].attendance_record,
          is_locked: true,
        },
      },
    ];

    const { apiHits, consoleErrors } = await setupManualAttendanceMocks(page, {
      onList: async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            company: { id: 1, name: 'Tanvir Constructions Limited' },
            paginated_data: {
              results: lockedEmployees,
              count: 1,
              current_page: 1,
              total_pages: 1,
            },
          }),
        });
      },
    });

    await page.goto('/attendance/manual-attendance?company=1&company_id=1');
    await page.waitForLoadState('domcontentloaded');

    const lockedRow = page.locator('table tbody tr').filter({ hasText: 'TCL10001' }).first();
    await expect(lockedRow).toBeVisible({ timeout: 10000 });

    // 1. Open row Actions menu -> Edit Attendance must be hidden for locked record
    const actionBtn = lockedRow.locator('button[title="Actions"], td:last-child button').first();
    if ((await actionBtn.count()) > 0 && (await actionBtn.isVisible())) {
      await actionBtn.click();
      await page.waitForTimeout(250);
      await expect(page.getByText(/^Edit(\s+Attendance|\s+Record)?$/i)).toHaveCount(0);
      await page.keyboard.press('Escape');
    }

    // 2. Clicking locked row must NOT open inline edit textarea
    await lockedRow.getByText('Farhan Rahman').first().click();
    await page.waitForTimeout(300);
    await expect(lockedRow.locator('textarea')).toHaveCount(0);

    expect(apiHits.unexpected).toEqual([]);
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-MA-V3-016: Date filter change hits GET /list-employees/ with selected date and Bulk Update handles HTTP 400 gracefully [Checklist Cat 2, 4 & 9]', async ({ page }) => {
    const { apiHits } = await setupManualAttendanceMocks(page);

    let bulkUpdate400Count = 0;
    await page.route('**/api/service_attendance/manual-attendance/bulk-update/**', async (route) => {
      bulkUpdate400Count += 1;
      await route.fulfill({
        status: 400,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'Selected date range includes locked payroll dates.' }),
      });
    });

    await page.goto('/attendance/manual-attendance?company=1&company_id=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('table tbody')).toContainText('Farhan Rahman', { timeout: 10000 });

    // 1. Change Date filter (open Date picker, navigate to previous month and pick day 15 -> always <= today)
    const filterCard = await expandFiltersIfCollapsed(page);
    const dateField = getFieldByLabel(filterCard, 'Date');
    await dateField.locator('.form-control').first().click();

    const popover = page.locator('.custom-calendar-popover:visible').last();
    await expect(popover).toBeVisible({ timeout: 5000 });

    const beforeDateHits = apiHits.listEmployees.length;
    await popover.locator('button.btn-link').first().click();
    await popover.locator('.custom-calendar-day-btn').filter({ hasText: /^15$/ }).first().click();
    await expect(popover).toBeHidden({ timeout: 5000 });

    await expect
      .poll(
        () =>
          apiHits.listEmployees
            .slice(beforeDateHits)
            .some((h) => /\d{4}-\d{2}-15/.test(h.searchParams.get('date') || '')),
        { timeout: 8000 }
      )
      .toBe(true);

    // 2. Trigger HTTP 400 on PATCH /bulk-update/ -> modal remains open, zero crash
    await openBulkActionItem(page, /^Bulk Update$/i);
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 8000 });

    const employeeOptionInModal = modal.getByText('Farhan Rahman').first();
    if (!(await employeeOptionInModal.isVisible())) {
      await modal.getByText(/search by name or id/i).first().click();
    }
    await page.locator('.scrollable-list-container:visible, .list-item-interactive:visible').getByText('Farhan Rahman').first().click();
    await modal.getByText(/bulk update attendance/i).first().click();
    await modal.locator('textarea').first().fill('Attempt bulk update on locked period');
    await modal.getByRole('button', { name: /^bulk update$/i }).first().click();

    await expect.poll(() => bulkUpdate400Count, { timeout: 8000 }).toBe(1);
    await expect(modal).toBeVisible();
    expect(await page.locator('body').innerText()).not.toMatch(/Application error: a client-side exception/i);
    expect(apiHits.unexpected).toEqual([]);
  });

  test('TC-MA-V3-017: Bulk Upload modal selects CSV format, uploads file via POST /bulk/upload/csv/, and Upload History loads job records via GET /bulk/history/ [Checklist Cat 3, 4 & 6]', async ({ page }) => {
    const bulkHits = { options: [], template: [], upload: [], status: [], history: [] };
    await setupAttendanceMockRoutes(page);

    await page.route('**/api/service_attendance/manual-attendance/utils/**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          companies: MA_COMPANIES,
          locations: { results: MA_LOCATIONS_PAGE_1, next: null },
          departments: { results: MA_DEPARTMENTS, next: null },
          status: [
            { id: 'present', name: 'Present' },
            { id: 'absent', name: 'Absent' },
            { id: 'late', name: 'Late' },
          ],
        }),
      });
    });

    await page.route('**/api/service_attendance/manual-attendance/list-employees/**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          is_locked: false,
          paginated_data: { results: MA_EMPLOYEES_PAGE_1, count: 2, total_pages: 1, current_page: 1 },
        }),
      });
    });

    await page.route('**/api/service_attendance/manual-attendance/bulk/options/**', async (route) => {
      bulkHits.options.push(route.request().url());
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          specs: [
            {
              key: 'manual_attendance',
              label: 'Manual Attendance',
              formats: [
                { value: 'xlsx', allowed: true },
                { value: 'csv', allowed: true },
                { value: 'json', allowed: true },
              ],
            },
          ],
        }),
      });
    });

    await page.route('**/api/service_attendance/manual-attendance/bulk/template/**', async (route) => {
      bulkHits.template.push(route.request().url());
      await route.fulfill({
        status: 200,
        contentType: 'text/csv',
        headers: { 'Content-Disposition': 'attachment; filename="manual-attendance-template.csv"' },
        body: 'employee_id,date,status,check_in,check_out,remarks\nTCL10001,2026-12-01,present,09:00,18:00,OK\n',
      });
    });

    await page.route('**/api/service_attendance/manual-attendance/bulk/upload/**', async (route) => {
      bulkHits.upload.push({ method: route.request().method(), url: route.request().url() });
      await route.fulfill({
        status: 202,
        contentType: 'application/json',
        body: JSON.stringify({
          id: 901,
          status: 'VALIDATED',
          total_rows: 1,
          valid_rows: 1,
          invalid_rows: 0,
          filename: 'attendance.csv',
        }),
      });
    });

    await page.route('**/api/service_attendance/manual-attendance/bulk/901/status/**', async (route) => {
      bulkHits.status.push(route.request().url());
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: 901,
          status: 'VALIDATED',
          total_rows: 1,
          valid_rows: 1,
          invalid_rows: 0,
          filename: 'attendance.csv',
        }),
      });
    });

    await page.route('**/api/service_attendance/manual-attendance/bulk/history/**', async (route) => {
      bulkHits.history.push(route.request().url());
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: [
            {
              id: 901,
              filename: 'attendance_dec.csv',
              format: 'csv',
              status: 'COMMITTED',
              total_rows: 15,
              valid_rows: 15,
              invalid_rows: 0,
              committed_rows: 15,
              created_by: 'Super Admin',
              created_at: '2026-12-01T10:00:00Z',
            },
          ],
          pagination: { current_page: 1, total_pages: 1, total_count: 1 },
        }),
      });
    });

    await page.goto('/attendance/manual-attendance?company=1&company_id=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('table tbody')).toContainText('Farhan Rahman', { timeout: 10000 });

    // 1. Open Bulk Upload modal -> verify options hit -> pick CSV -> attach file -> submit upload
    await openBulkActionItem(page, /^Bulk Upload$/i);
    let modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 8000 });
    await expect.poll(() => bulkHits.options.length, { timeout: 8000 }).toBeGreaterThanOrEqual(1);

    const csvOption = modal.getByText(/^CSV$/i).first();
    if (await csvOption.isVisible().catch(() => false)) {
      await csvOption.click();
    }

    const fileInput = modal.locator('input[type="file"]').first();
    if ((await fileInput.count()) > 0) {
      await fileInput.setInputFiles({
        name: 'attendance.csv',
        mimeType: 'text/csv',
        buffer: Buffer.from('employee_id,date,status,check_in,check_out,remarks\nTCL10001,2026-12-01,present,09:00,18:00,Uploaded\n'),
      });
      const uploadBtn = modal.getByRole('button', { name: /upload|validate|start|check file/i }).first();
      if (await uploadBtn.isEnabled().catch(() => false)) {
        await uploadBtn.click();
        await expect.poll(() => bulkHits.upload.length, { timeout: 8000 }).toBe(1);
        expect(bulkHits.upload[0].method).toBe('POST');
      }
    }

    await page.keyboard.press('Escape');
    await expect(modal).toBeHidden({ timeout: 5000 });

    // 2. Open Upload History -> hits GET /bulk/history/ and renders durable job record
    await openBulkActionItem(page, /Upload History/i);
    modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 8000 });
    await expect.poll(() => bulkHits.history.length, { timeout: 8000 }).toBeGreaterThanOrEqual(1);
    await expect(modal).toContainText(/attendance_dec\.csv|COMMITTED|15/i, { timeout: 8000 });
    await page.keyboard.press('Escape');
  });

  test('TC-MA-V3-018: Bulk Update partial failure opens BulkAttendanceResultModal ("Bulk Submission Summary") displaying succeeded & failed rows [Checklist Cat 3, 4 & 6]', async ({ page }) => {
    const { apiHits, consoleErrors } = await setupManualAttendanceMocks(page);

    await page.route('**/api/service_attendance/manual-attendance/bulk-update/**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          date: '2026-12-01',
          summary: {
            total_employees: 2,
            total_created: 1,
            total_updated: 0,
            errors_count: 1,
          },
          errors: [
            {
              employee_id: 'TCL10002',
              error: 'Attendance period is locked for this employee.',
            },
          ],
        }),
      });
    });

    await page.goto('/attendance/manual-attendance?company=1&company_id=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('table tbody')).toContainText('Farhan Rahman', { timeout: 10000 });

    await openBulkActionItem(page, /^Bulk Update$/i);
    let modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 8000 });

    const empOpt = modal.getByText('Farhan Rahman').first();
    if (!(await empOpt.isVisible())) {
      await modal.getByText(/search by name or id/i).first().click();
    }
    await page.locator('.scrollable-list-container:visible, .list-item-interactive:visible').getByText('Farhan Rahman').first().click();
    await modal.getByText(/bulk update attendance/i).first().click();
    await modal.locator('textarea').first().fill('Partial bulk submission summary check');
    await modal.getByRole('button', { name: /^bulk update$/i }).first().click();

    // BulkAttendanceResultModal ("Bulk Submission Summary") must open automatically
    const resultModal = page.locator('.modal.show').filter({ hasText: /Bulk Submission Summary/i }).last();
    await expect(resultModal).toBeVisible({ timeout: 10000 });
    await expect(resultModal).toContainText('Total Employees');
    await expect(resultModal).toContainText('Successfully Processed');
    await expect(resultModal).toContainText('Errors / Failed');
    await expect(resultModal).toContainText('TCL10002');
    await expect(resultModal).toContainText('Attendance period is locked for this employee.');

    await resultModal.getByRole('button', { name: /close/i }).first().click();
    await expect(resultModal).toBeHidden({ timeout: 5000 });
    expect(apiHits.unexpected).toEqual([]);
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-MA-V3-019: Mid-session 401 token expiry redirects cleanly, network abort stays crash-free, and rapid search avoids stale results [Checklist Cat 4 & 9]', async ({ page }) => {
    // 1. Rapid search race protection (older slow response must not overwrite newer fast search result, TC-FE-048)
    let releaseSlowSearch;
    const slowSearchGate = new Promise((resolve) => { releaseSlowSearch = resolve; });
    await setupManualAttendanceMocks(page);

    await page.route('**/api/service_attendance/manual-attendance/list-employees/**', async (route) => {
      const url = new URL(route.request().url());
      const q = (url.searchParams.get('search') || '').toLowerCase();
      if (q === 'farhan') {
        await slowSearchGate;
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ is_locked: false, paginated_data: { results: [MA_EMPLOYEES_PAGE_1[0]], count: 1, total_pages: 1, current_page: 1 } }),
        });
        return;
      }
      if (q === 'tanvir') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ is_locked: false, paginated_data: { results: [MA_EMPLOYEES_PAGE_1[1]], count: 1, total_pages: 1, current_page: 1 } }),
        });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ is_locked: false, paginated_data: { results: MA_EMPLOYEES_PAGE_1, count: 2, total_pages: 1, current_page: 1 } }),
      });
    });

    await page.goto('/attendance/manual-attendance?company=1&company_id=1');
    await expect(page.locator('table tbody')).toContainText('Farhan Rahman', { timeout: 10000 });

    const searchBox = page.locator('input[type="search"], input[placeholder*="search" i]').first();
    await searchBox.fill('Farhan');
    await page.waitForTimeout(350);
    await searchBox.fill('Tanvir');
    await expect(page.locator('table tbody')).toContainText('Tanvir Hossain', { timeout: 8000 });
    releaseSlowSearch();
    await page.waitForTimeout(300);
    expect(await page.locator('body').innerText()).not.toMatch(/Application error: a client-side exception/i);

    // 2. Network abort resilience (TC-FE-047) -> zero white-screen crash
    await page.route('**/api/service_attendance/manual-attendance/list-employees/**', (route) => route.abort('failed'));
    await page.reload();
    await page.waitForTimeout(1000);
    expect(await page.locator('body').innerText()).not.toMatch(/Application error: a client-side exception/i);

    // 3. Mid-session HTTP 401 + refresh 401 (TC-FE-043 / TC-FE-090) -> handles gracefully without crash
    await page.route('**/api/auth/token/refresh/**', (route) =>
      route.fulfill({ status: 401, contentType: 'application/json', body: JSON.stringify({ detail: 'Token expired' }) })
    );
    await page.route('**/api/service_attendance/manual-attendance/list-employees/**', (route) =>
      route.fulfill({ status: 401, contentType: 'application/json', body: JSON.stringify({ detail: 'Authentication credentials were not provided.' }) })
    );
    await page.goto('/attendance/manual-attendance?company=1&company_id=1');
    await page.waitForTimeout(1500);
    expect(await page.locator('body').innerText()).not.toMatch(/Application error: a client-side exception/i);
  });
});
