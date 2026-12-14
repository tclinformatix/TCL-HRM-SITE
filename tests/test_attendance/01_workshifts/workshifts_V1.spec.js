/**
 * Work Shifts — Comprehensive Frontend Automation Suite (V1)
 *
 * Covers 100% of requirements defined in:
 *   tests/test_attendance/01_workshifts/workshifts_manual_automation_test_design.md
 *
 * Scope:
 *   - 100% Frontend UI & API/Utils Contract Verification (Zero Backend/DB Dependency)
 *   - Section 1: Page Header ("Work Shifts")
 *   - Section 2: Filter Section (Default Minimized/Expandable, Company *, Location + Load More + Search, Department)
 *   - Section 3: Button Section (Reset inactive/active, Feature Audit History API, Create Modal & POST API)
 *   - Section 4: List & Table Section (Title, Count, Search API, 10 Columns, Row Click, Row Actions & APIs, Pagination)
 *   - Section 5: Details Page (Title, Back Button, Actions Menu & APIs, 11 Specifications, Assigned Employees + Search + Pagination)
 */

import { test, expect } from '@playwright/test';
import { setupAttendanceMockRoutes } from '../helpers/attendance_test_base';
import {
  assertMandatoryAsterisk,
  assertNoConsoleErrors,
  getFilterCard,
  isFilterPanelCollapsed,
  expandFiltersIfCollapsed,
  getFieldByLabel,
  openDropdownByLabel,
  getOpenDropdownMenu,
  getActionMenuItem,
} from '../helpers/checklist_assertions';

// ─────────────────────────────────────────────────────────────────────────────
// Mock Fixtures Matching WorkShift Backend Contracts
// ─────────────────────────────────────────────────────────────────────────────
const V1_COMPANIES = [
  { id: 1, name: 'Tanvir Constructions Limited', code: 'TCL' },
  { id: 2, name: 'Trust Computer Limited', code: 'TRCL' },
];

const V1_LOCATIONS_PAGE_1 = [
  { id: 10, name: "Motijheel Children's Park", location_code: 'MCP-01', company: 1 },
  { id: 11, name: 'Head Office - Dhaka', location_code: 'HO-01', company: 1 },
  { id: 12, name: 'Uttara Field Office', location_code: 'UFO-02', company: 1 },
];

const V1_LOCATIONS_PAGE_2 = [
  { id: 13, name: 'Banani Project Site', location_code: 'BPS-03', company: 1 },
  { id: 14, name: 'Chittagong Site Hub', location_code: 'CSH-04', company: 1 },
];

const V1_DEPARTMENTS = [
  { id: 20, name: 'Project Accounts', department_code: 'PA-01', company: 1 },
  { id: 21, name: 'Civil Engineering', department_code: 'CE-02', company: 1 },
];

const V1_WORKSHIFT_PAGE_1 = [
  {
    id: 31,
    name: "Motijheel Children's Park",
    company: [{ id: 1, name: 'Tanvir Constructions Limited' }],
    location: [{ id: 10, name: "Motijheel Children's Park" }],
    department: [{ id: 20, name: 'Project Accounts' }],
    start_time: '08:00:00',
    end_time: '21:00:00',
    break_duration_minutes: 60,
    grace_period_minutes: 15,
    flexible_hours: true,
    is_night_shift: false,
    repeat_late_schedule: 0,
    is_24_hour_shift: false,
    created_at: '2026-11-01T08:00:00Z',
  },
  {
    id: 32,
    name: 'Night Security Shift',
    company: [{ id: 1, name: 'Tanvir Constructions Limited' }],
    location: [{ id: 11, name: 'Head Office - Dhaka' }],
    department: [{ id: 21, name: 'Civil Engineering' }],
    start_time: '20:00:00',
    end_time: '05:00:00',
    break_duration_minutes: 45,
    grace_period_minutes: 10,
    flexible_hours: false,
    is_night_shift: true,
    repeat_late_schedule: 2,
    is_24_hour_shift: false,
    created_at: '2026-11-02T09:00:00Z',
  },
];

const V1_WORKSHIFT_PAGE_2 = [
  {
    id: 33,
    name: 'Evening Operations Shift',
    company: [{ id: 1, name: 'Tanvir Constructions Limited' }],
    location: [{ id: 12, name: 'Uttara Field Office' }],
    department: [{ id: 20, name: 'Project Accounts' }],
    start_time: '14:00:00',
    end_time: '22:00:00',
    break_duration_minutes: 30,
    grace_period_minutes: 10,
    flexible_hours: false,
    is_night_shift: false,
    repeat_late_schedule: 1,
    is_24_hour_shift: false,
    created_at: '2026-11-03T09:00:00Z',
  },
];

const V1_WORKSHIFT_DETAILS_31 = {
  id: 31,
  name: "Motijheel Children's Park",
  company: [1],
  location: [10],
  department: [20],
  company_details: [{ id: 1, name: 'Tanvir Constructions Limited' }],
  location_details: [{ id: 10, name: "Motijheel Children's Park" }],
  department_details: [{ id: 20, name: 'Project Accounts' }],
  start_time: '08:00:00',
  end_time: '21:00:00',
  break_duration_minutes: 60,
  grace_period_minutes: 15,
  flexible_hours: true,
  is_night_shift: false,
  repeat_late_schedule: 0,
  is_24_hour_shift: false,
  created_at: '2026-11-01T08:00:00Z',
};

const V1_ASSIGNED_EMPLOYEES_PAGE_1 = [
  {
    id: 1,
    employee_id: 'TCL10001',
    employee_first_name: 'Farhan',
    employee_last_name: 'Rahman',
    employee_full_name: 'Farhan Rahman',
    department: { id: 20, name: 'Project Accounts' },
    designation: { id: 1, name: 'Senior Accountant' },
  },
  {
    id: 2,
    employee_id: 'TCL10002',
    employee_first_name: 'Tanvir',
    employee_last_name: 'Hossain',
    employee_full_name: 'Tanvir Hossain',
    department: { id: 20, name: 'Project Accounts' },
    designation: { id: 2, name: 'Project Coordinator' },
  },
];

const V1_ASSIGNED_EMPLOYEES_PAGE_2 = [
  {
    id: 11,
    employee_id: 'TCL10011',
    employee_first_name: 'Nadia',
    employee_last_name: 'Karim',
    employee_full_name: 'Nadia Karim',
    department: { id: 20, name: 'Project Accounts' },
    designation: { id: 3, name: 'Accounts Officer' },
  },
];

const V1_HISTORY_RESPONSE = {
  count: 1,
  total_pages: 1,
  current_page: 1,
  results: [
    {
      id: 901,
      action: 'Updated',
      changed_by: 'Super Admin',
      timestamp: '2026-11-28T10:30:00Z',
      changes: { name: { old: 'Old Shift', new: "Motijheel Children's Park" } },
    },
  ],
  history: [
    {
      id: 901,
      action: 'Updated',
      user: 'Super Admin',
      timestamp: '2026-11-28T10:30:00Z',
      changes: [{ field: 'name', old: 'Old Shift', new: "Motijheel Children's Park" }],
    },
  ],
};

// ─────────────────────────────────────────────────────────────────────────────
// Baseline Old-System API Contract Whitelist (from workShiftApi.js)
// Any frontend call to /api/service_attendance/* not matching these exact
// paths and HTTP methods is flagged immediately as an unexpected/wrong API hit.
// ─────────────────────────────────────────────────────────────────────────────
const ALLOWED_WORKSHIFT_API_CONTRACTS = [
  { method: 'GET', pattern: /^\/api\/service_attendance\/workshifts\/utils\/$/ },
  { method: 'GET', pattern: /^\/api\/service_attendance\/workshifts\/fetch-all\/$/ },
  { method: 'GET', pattern: /^\/api\/service_attendance\/workshifts\/model-history\/$/ },
  { method: 'POST', pattern: /^\/api\/service_attendance\/workshifts\/create\/$/ },
  { method: 'GET', pattern: /^\/api\/service_attendance\/workshifts\/\d+\/details\/$/ },
  { method: 'GET', pattern: /^\/api\/service_attendance\/workshifts\/\d+\/history\/$/ },
  { method: 'PATCH', pattern: /^\/api\/service_attendance\/workshifts\/\d+\/update\/$/ },
  { method: 'DELETE', pattern: /^\/api\/service_attendance\/workshifts\/\d+\/delete\/$/ },
  { method: 'GET', pattern: /^\/api\/service_attendance\/workshifts\/\d+\/fetch-workshift-employees\/$/ },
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
// Helper: Register All Mock Routes & Strictly Track Frontend API/Method Hits
// ─────────────────────────────────────────────────────────────────────────────
async function setupWorkShiftV1Mocks(page) {
  const baseMocks = await setupAttendanceMockRoutes(page);

  const apiHits = {
    utils: [],
    fetchAll: [],
    modelHistory: [],
    create: [],
    details: [],
    recordHistory: [],
    update: [],
    delete: [],
    employees: [],
    unexpected: [],
  };

  // Strict monitor: flag any wrong Attendance URL path or wrong HTTP method
  page.on('request', (req) => {
    const url = req.url();
    const method = req.method();
    if (method === 'OPTIONS' || !url.includes('/api/service_attendance/')) return;
    const { pathname } = new URL(url);
    const isValid = ALLOWED_WORKSHIFT_API_CONTRACTS.some(
      (c) => c.method === method && c.pattern.test(pathname)
    );
    if (!isValid) {
      apiHits.unexpected.push(`${method} ${pathname}`);
    }
  });

  // 1. WorkShifts Utils (GET /api/service_attendance/workshifts/utils/)
  await page.route('**/api/service_attendance/workshifts/utils/**', async (route) => {
    const hit = recordRequestHit(route.request());
    apiHits.utils.push(hit);
    const parsed = new URL(hit.url);

    const locPage = Number(parsed.searchParams.get('locations_page') || parsed.searchParams.get('page') || 1);
    const locSearch = (parsed.searchParams.get('location_search') || parsed.searchParams.get('search') || '').toLowerCase();
    const deptSearch = (parsed.searchParams.get('department_search') || '').toLowerCase();

    let locItems = locPage >= 2 ? V1_LOCATIONS_PAGE_2 : V1_LOCATIONS_PAGE_1;
    if (locSearch) {
      locItems = [...V1_LOCATIONS_PAGE_1, ...V1_LOCATIONS_PAGE_2].filter((l) =>
        l.name.toLowerCase().includes(locSearch)
      );
    }

    let deptItems = V1_DEPARTMENTS;
    if (deptSearch) {
      deptItems = V1_DEPARTMENTS.filter((d) => d.name.toLowerCase().includes(deptSearch));
    }

    const hasMoreLoc = locPage === 1 && !locSearch;

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        companies: V1_COMPANIES,
        locations: {
          results: locItems,
          count: locSearch ? locItems.length : 25,
          next: hasMoreLoc
            ? `${parsed.origin}/api/service_attendance/workshifts/utils/?company_id=1&location=true&locations_page=2`
            : null,
        },
        departments: {
          results: deptItems,
          count: deptItems.length,
          next: null,
        },
      }),
    });
  });

  // 2. WorkShifts List (GET /api/service_attendance/workshifts/fetch-all/)
  await page.route('**/api/service_attendance/workshifts/fetch-all/**', async (route) => {
    const hit = recordRequestHit(route.request());
    apiHits.fetchAll.push(hit);
    const parsed = new URL(hit.url);

    const pageNum = Number(parsed.searchParams.get('page') || 1);
    const search = (parsed.searchParams.get('search') || '').toLowerCase();

    let rows = pageNum >= 2 ? V1_WORKSHIFT_PAGE_2 : V1_WORKSHIFT_PAGE_1;
    if (search) {
      rows = [...V1_WORKSHIFT_PAGE_1, ...V1_WORKSHIFT_PAGE_2].filter((r) =>
        r.name.toLowerCase().includes(search)
      );
    }

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        results: rows,
        count: search ? rows.length : 12,
        current_page: pageNum,
        total_pages: search ? 1 : 2,
        next: !search && pageNum === 1 ? `${parsed.origin}/api/service_attendance/workshifts/fetch-all/?page=2` : null,
        previous: !search && pageNum > 1 ? `${parsed.origin}/api/service_attendance/workshifts/fetch-all/?page=1` : null,
      }),
    });
  });

  // 3. Feature Audit History (GET /api/service_attendance/workshifts/model-history/)
  await page.route('**/api/service_attendance/workshifts/model-history/**', async (route) => {
    apiHits.modelHistory.push(recordRequestHit(route.request()));
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(V1_HISTORY_RESPONSE),
    });
  });

  // 4. Create WorkShift (POST /api/service_attendance/workshifts/create/)
  await page.route('**/api/service_attendance/workshifts/create/**', async (route) => {
    apiHits.create.push(recordRequestHit(route.request(), true));
    await route.fulfill({
      status: 201,
      contentType: 'application/json',
      body: JSON.stringify({ ...V1_WORKSHIFT_DETAILS_31, id: 35, name: 'Automation V1 Shift' }),
    });
  });

  // 5. WorkShift Details (GET /api/service_attendance/workshifts/31/details/)
  await page.route('**/api/service_attendance/workshifts/31/details/**', async (route) => {
    apiHits.details.push(recordRequestHit(route.request()));
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(V1_WORKSHIFT_DETAILS_31),
    });
  });

  // 6. Record Audit History (GET /api/service_attendance/workshifts/31/history/)
  await page.route('**/api/service_attendance/workshifts/31/history/**', async (route) => {
    apiHits.recordHistory.push(recordRequestHit(route.request()));
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(V1_HISTORY_RESPONSE),
    });
  });

  // 7. Update WorkShift (PATCH /api/service_attendance/workshifts/31/update/)
  await page.route('**/api/service_attendance/workshifts/31/update/**', async (route) => {
    apiHits.update.push(recordRequestHit(route.request(), true));
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ ...V1_WORKSHIFT_DETAILS_31, name: "Motijheel Children's Park Updated" }),
    });
  });

  // 8. Delete WorkShift (DELETE /api/service_attendance/workshifts/31/delete/)
  await page.route('**/api/service_attendance/workshifts/31/delete/**', async (route) => {
    apiHits.delete.push(recordRequestHit(route.request()));
    await route.fulfill({
      status: 204,
      body: '',
    });
  });

  // 9. Assigned Employees on Details Page (GET /api/service_attendance/workshifts/31/fetch-workshift-employees/)
  await page.route('**/api/service_attendance/workshifts/31/fetch-workshift-employees/**', async (route) => {
    const hit = recordRequestHit(route.request());
    apiHits.employees.push(hit);
    const parsed = new URL(hit.url);

    const empPage = Number(parsed.searchParams.get('page') || 1);
    const empSearch = (parsed.searchParams.get('search') || '').toLowerCase();

    let rows = empPage >= 2 ? V1_ASSIGNED_EMPLOYEES_PAGE_2 : V1_ASSIGNED_EMPLOYEES_PAGE_1;
    if (empSearch) {
      rows = [...V1_ASSIGNED_EMPLOYEES_PAGE_1, ...V1_ASSIGNED_EMPLOYEES_PAGE_2].filter(
        (e) =>
          e.employee_full_name.toLowerCase().includes(empSearch) ||
          e.employee_id.toLowerCase().includes(empSearch)
      );
    }

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        results: rows,
        count: empSearch ? rows.length : 15,
        current_page: empPage,
        total_pages: empSearch ? 1 : 2,
        next: !empSearch && empPage === 1 ? `${parsed.origin}/api/service_attendance/workshifts/31/fetch-workshift-employees/?page=2` : null,
        previous: !empSearch && empPage > 1 ? `${parsed.origin}/api/service_attendance/workshifts/31/fetch-workshift-employees/?page=1` : null,
      }),
    });
  });

  return {
    apiHits,
    consoleErrors: baseMocks.consoleErrors,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Test Suite: Work Shifts V1 (List Page + Filter + Buttons + Modal + Details)
// All UI interactions locate elements by visible text/labels like a real user.
// ─────────────────────────────────────────────────────────────────────────────
test.describe('Work Shifts V1 — Complete Feature & API Contract Suite', () => {
  let apiHits;
  let consoleErrors;

  test.beforeEach(async ({ page }) => {
    const setup = await setupWorkShiftV1Mocks(page);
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

  // =========================================================================
  // SECTION 1 & 2: Page Header + Filter Section
  // =========================================================================

  test('TC-WS-V1-001: Page displays title "Work Shifts" and Filter section is minimized by default with expand option', async ({ page }) => {
    await page.goto('/attendance/workshifts');
    await page.waitForLoadState('domcontentloaded');

    // 1. Top page title "Work Shifts" visible on screen
    const pageTitle = page.getByRole('heading', { name: /work shifts/i }).first();
    await expect(pageTitle).toBeVisible({ timeout: 10000 });

    // 2. Filter section is minimized (collapsed) by default and can be expanded by clicking "Filters"
    const filterCard = getFilterCard(page);
    await expect(filterCard).toBeVisible({ timeout: 10000 });
    expect(await isFilterPanelCollapsed(page)).toBe(true);

    // 3. Clicking the visible "Filters" header expands the panel and reveals Company, Location, Department
    await expandFiltersIfCollapsed(page);
    expect(await isFilterPanelCollapsed(page)).toBe(false);

    await expect(getFieldByLabel(filterCard, 'Company')).toBeVisible();
    await expect(getFieldByLabel(filterCard, 'Location')).toBeVisible();
    await expect(getFieldByLabel(filterCard, 'Department')).toBeVisible();
  });

  test('TC-WS-V1-002: Company (*) filter auto-selects user company, lists all companies, and dropdown search works', async ({ page }) => {
    await page.goto('/attendance/workshifts');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('table tbody')).toContainText("Motijheel Children's Park", { timeout: 10000 });

    const filterCard = await expandFiltersIfCollapsed(page);

    // Company label permanently has mandatory asterisk (*)
    const companyFilterBlock = getFieldByLabel(filterCard, 'Company');
    await assertMandatoryAsterisk(companyFilterBlock, 'Company');

    // User's company auto-selected by default
    await expect(companyFilterBlock).toContainText('Tanvir Constructions Limited');

    // Open Company dropdown -> all available companies appear
    await openDropdownByLabel(filterCard, 'Company');
    const popupMenu = getOpenDropdownMenu(page);
    await expect(popupMenu).toBeVisible({ timeout: 5000 });
    await expect(popupMenu).toContainText('Tanvir Constructions Limited');
    await expect(popupMenu).toContainText('Trust Computer Limited');

    // Dropdown search works accurately
    const dropdownSearch = popupMenu.locator('input[placeholder*="Search" i]').first();
    await expect(dropdownSearch).toBeVisible();
    await dropdownSearch.fill('Trust');
    await expect(popupMenu).toContainText('Trust Computer Limited');

    // Strict API contract check: GET /workshifts/utils/ + Bearer auth + GET /workshifts/fetch-all/?company_id=1
    const utilsHit = apiHits.utils.find(
      (h) => h.method === 'GET' && h.pathname === '/api/service_attendance/workshifts/utils/'
    );
    expect(utilsHit, 'Expected GET /api/service_attendance/workshifts/utils/').toBeTruthy();
    expect(utilsHit.authHeader).toMatch(/^Bearer\s+\S+/i);

    const listHit = apiHits.fetchAll.find(
      (h) =>
        h.method === 'GET' &&
        h.pathname === '/api/service_attendance/workshifts/fetch-all/' &&
        h.searchParams.get('company_id') === '1'
    );
    expect(listHit, 'Expected GET /api/service_attendance/workshifts/fetch-all/?company_id=1').toBeTruthy();
    expect(listHit.authHeader).toMatch(/^Bearer\s+\S+/i);
  });

  test('TC-WS-V1-003: Location filter loads by selected company, supports Search, and supports Load More pagination', async ({ page }) => {
    await page.goto('/attendance/workshifts');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('table tbody')).toContainText("Motijheel Children's Park", { timeout: 10000 });

    const filterCard = await expandFiltersIfCollapsed(page);

    // Open Location dropdown by visible label
    await openDropdownByLabel(filterCard, 'Location');
    const popupMenu = getOpenDropdownMenu(page);
    await expect(popupMenu).toBeVisible({ timeout: 5000 });

    // Company-specific locations loaded
    await expect(popupMenu).toContainText("Motijheel Children's Park");
    await expect(popupMenu).toContainText('Head Office - Dhaka');

    // Load More button appears for large dataset and hits GET /workshifts/utils/ for page 2
    const loadMoreBtn = popupMenu.getByRole('button', { name: /load more/i }).first();
    await expect(loadMoreBtn).toBeVisible({ timeout: 5000 });
    await loadMoreBtn.click();

    await expect(popupMenu).toContainText('Banani Project Site', { timeout: 5000 });
    expect(
      apiHits.utils.some(
        (h) =>
          h.method === 'GET' &&
          h.pathname === '/api/service_attendance/workshifts/utils/' &&
          (h.searchParams.get('locations_page') === '2' || h.searchParams.get('page') === '2')
      ),
      'Expected GET /api/service_attendance/workshifts/utils/ with locations_page=2'
    ).toBe(true);

    // Dropdown search inside Location works and hits GET /workshifts/utils/ with search param
    const beforeSearch = apiHits.utils.length;
    const searchInput = popupMenu.locator('input[placeholder*="Search" i]').first();
    await searchInput.fill('Uttara');
    await expect(popupMenu).toContainText('Uttara Field Office', { timeout: 5000 });
    await expect
      .poll(
        () =>
          apiHits.utils
            .slice(beforeSearch)
            .some(
              (h) =>
                h.method === 'GET' &&
                h.pathname === '/api/service_attendance/workshifts/utils/' &&
                (h.searchParams.get('location_search') === 'Uttara' || h.searchParams.get('search') === 'Uttara')
            ),
        { timeout: 5000 }
      )
      .toBe(true);
  });

  test('TC-WS-V1-004: Department filter loads dynamically based on company and filters table via fetch-all API', async ({ page }) => {
    await page.goto('/attendance/workshifts');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('table tbody')).toContainText("Motijheel Children's Park", { timeout: 10000 });

    const filterCard = await expandFiltersIfCollapsed(page);

    // Open Department dropdown by visible label
    await openDropdownByLabel(filterCard, 'Department');
    const popupMenu = getOpenDropdownMenu(page);
    await expect(popupMenu).toBeVisible({ timeout: 5000 });

    await expect(popupMenu).toContainText('Project Accounts');
    await expect(popupMenu).toContainText('Civil Engineering');

    // Select a Department -> triggers GET /workshifts/fetch-all/ with company_id=1 & department_id=20
    const beforeHits = apiHits.fetchAll.length;
    await popupMenu.getByText('Project Accounts').first().click();

    await expect
      .poll(
        () =>
          apiHits.fetchAll
            .slice(beforeHits)
            .some(
              (h) =>
                h.method === 'GET' &&
                h.pathname === '/api/service_attendance/workshifts/fetch-all/' &&
                h.searchParams.get('company_id') === '1' &&
                h.searchParams.get('department_id') === '20'
            ),
        { timeout: 8000 }
      )
      .toBe(true);
  });

  // =========================================================================
  // SECTION 3: Button Section (Reset, Feature Audit History, Create Modal)
  // =========================================================================

  test('TC-WS-V1-005: Reset button is inactive by default and becomes active once a filter is selected', async ({ page }) => {
    await page.goto('/attendance/workshifts');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('table tbody')).toContainText("Motijheel Children's Park", { timeout: 10000 });

    // Default state: Reset button is disabled (inactive)
    const resetBtn = page.getByRole('button', { name: /reset/i }).first();
    await expect(resetBtn).toBeVisible({ timeout: 5000 });
    await expect(resetBtn).toBeDisabled();

    // Select a filter (Department -> Project Accounts)
    const filterCard = await expandFiltersIfCollapsed(page);
    await openDropdownByLabel(filterCard, 'Department');
    const popupMenu = getOpenDropdownMenu(page);
    await popupMenu.getByText('Project Accounts').first().click();

    // Reset button becomes active/enabled
    await expect(resetBtn).toBeEnabled({ timeout: 5000 });

    // Clicking Reset clears active filter, returns button to inactive, and restores unfiltered table
    await resetBtn.click();
    await expect(resetBtn).toBeDisabled({ timeout: 5000 });
    await expect(getFieldByLabel(filterCard, 'Department')).not.toContainText('Project Accounts', { timeout: 5000 });
    await expect(page.locator('table tbody')).toContainText("Motijheel Children's Park", { timeout: 5000 });
    await expect(page.getByText(/12\s*records?/i).first()).toBeVisible({ timeout: 5000 });
  });

  test('TC-WS-V1-006: Feature Audit History button opens history modal and hits model-history API', async ({ page }) => {
    await page.goto('/attendance/workshifts');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('table tbody')).toContainText("Motijheel Children's Park", { timeout: 10000 });

    // Open "More Actions" drawer if Feature Audit History is nested inside it
    const moreActionsBtn = page.getByRole('button', { name: /more actions/i }).first();
    const historyBtn = page.getByRole('button', { name: /feature audit history|audit history/i }).first();
    if (!(await historyBtn.isVisible()) && (await moreActionsBtn.isVisible())) {
      await moreActionsBtn.click();
      await page.waitForTimeout(250);
    }

    await expect(historyBtn).toBeVisible({ timeout: 5000 });
    await historyBtn.click();

    // Modal opens and GET /api/service_attendance/workshifts/model-history/ is hit with auth header
    const modal = page.locator('.modal-dialog, [role="dialog"]').first();
    await expect(modal).toBeVisible({ timeout: 8000 });
    await expect
      .poll(
        () =>
          apiHits.modelHistory.some(
            (h) =>
              h.method === 'GET' &&
              h.pathname === '/api/service_attendance/workshifts/model-history/' &&
              /^Bearer\s+\S+/i.test(h.authHeader)
          ),
        { timeout: 8000 }
      )
      .toBe(true);
  });

  test('TC-WS-V1-007: Create button opens modal with all 11 fields, Cancel closes it, and Submit hits create API', async ({ page }) => {
    await page.goto('/attendance/workshifts');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('table tbody')).toContainText("Motijheel Children's Park", { timeout: 10000 });

    const createBtn = page.getByRole('button', { name: /create work shift/i }).first();
    await expect(createBtn).toBeVisible({ timeout: 10000 });
    await createBtn.click();

    const modal = page.locator('.modal-dialog, [role="dialog"]').first();
    await expect(modal).toBeVisible({ timeout: 8000 });

    // Verify mandatory fields with (*) inside modal
    await assertMandatoryAsterisk(modal, 'Company');
    await assertMandatoryAsterisk(modal, 'Location');
    await assertMandatoryAsterisk(modal, 'Department');
    await assertMandatoryAsterisk(modal, 'Shift Name');
    await assertMandatoryAsterisk(modal, 'Start Time');
    await assertMandatoryAsterisk(modal, 'End Time');

    // Company defaults to employee/active company
    await expect(modal).toContainText('Tanvir Constructions Limited');

    // Verify optional numeric fields and checkboxes exist
    await expect(modal.getByText(/break duration/i).first()).toBeVisible();
    await expect(modal.getByText(/grace period/i).first()).toBeVisible();
    await expect(modal.getByText(/repeat late schedule/i).first()).toBeVisible();
    await expect(modal.getByLabel(/flexible hours/i).first()).toBeVisible();
    await expect(modal.getByLabel(/night shift/i).first()).toBeVisible();

    // Verify Cancel & Create Work Shift buttons exist
    const cancelBtn = modal.getByRole('button', { name: /cancel/i }).first();
    const submitBtn = modal.getByRole('button', { name: /create work shift/i }).first();
    await expect(cancelBtn).toBeVisible();
    await expect(submitBtn).toBeVisible();

    // Test Cancel button closes modal cleanly
    await cancelBtn.click();
    await expect(modal).toBeHidden({ timeout: 5000 });

    // Re-open modal, fill all required fields, and submit -> hits POST /workshifts/create/
    await createBtn.click();
    await expect(modal).toBeVisible({ timeout: 8000 });

    // Select Location by visible label
    await openDropdownByLabel(modal, 'Location');
    const locMenu = getOpenDropdownMenu(page);
    await expect(locMenu).toBeVisible({ timeout: 5000 });
    await locMenu.getByText("Motijheel Children's Park").first().click();

    // Select Department by visible label
    await openDropdownByLabel(modal, 'Department');
    const deptMenu = getOpenDropdownMenu(page);
    await expect(deptMenu).toBeVisible({ timeout: 5000 });
    await deptMenu.getByText('Project Accounts').first().click();

    // Fill Shift Name & toggle Flexible Hours
    const nameInput = modal.locator('input[name="name"], input[placeholder*="Morning Shift"], input[placeholder*="Shift Name"]').first();
    await nameInput.fill('Automation V1 Shift');
    await modal.getByLabel(/flexible hours/i).first().check();

    // Submit and verify strict POST /api/service_attendance/workshifts/create/ contract + payload
    await expect(submitBtn).toBeEnabled({ timeout: 5000 });
    await submitBtn.click();

    await expect
      .poll(
        () =>
          apiHits.create.some(
            (h) => h.method === 'POST' && h.pathname === '/api/service_attendance/workshifts/create/'
          ),
        { timeout: 8000 }
      )
      .toBe(true);

    const createHit = apiHits.create[apiHits.create.length - 1];
    expect(createHit.authHeader).toMatch(/^Bearer\s+\S+/i);
    expect(createHit.payload).toMatchObject({
      company: [1],
      location: [10],
      department: [20],
      name: 'Automation V1 Shift',
      flexible_hours: true,
      is_night_shift: false,
    });
    expect(createHit.payload.start_time).toMatch(/^\d{2}:\d{2}:\d{2}$/);
    expect(createHit.payload.end_time).toMatch(/^\d{2}:\d{2}:\d{2}$/);
  });

  // =========================================================================
  // SECTION 4: List & Table Section
  // =========================================================================

  test('TC-WS-V1-008: List header shows table title, total count, search hitting API, and all 10 table columns', async ({ page }) => {
    await page.goto('/attendance/workshifts');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('table tbody')).toContainText("Motijheel Children's Park", { timeout: 10000 });

    // Table title and total row count ("12 records" / "12") visible
    await expect(page.getByText(/workshifts list|work shifts/i).first()).toBeVisible();
    await expect(page.getByText(/12\s*records?/i).first()).toBeVisible();

    // Verify all 10 required table columns exist
    const expectedColumns = [
      '#',
      'Shift Name',
      'Company',
      'Location',
      'Department',
      'Shift Time',
      'Break',
      'Grace Period',
      'Created',
      'Actions',
    ];
    const headerRow = page.locator('table thead tr').first();
    for (const col of expectedColumns) {
      await expect(headerRow.locator('th', { hasText: col }).first()).toBeVisible();
    }

    // Table search hits GET /workshifts/fetch-all/ with search=Motijheel
    const searchInput = page.locator('input[placeholder*="search" i]').first();
    await expect(searchInput).toBeVisible();
    const beforeSearchHits = apiHits.fetchAll.length;
    await searchInput.fill('Motijheel');

    await expect
      .poll(
        () =>
          apiHits.fetchAll
            .slice(beforeSearchHits)
            .some(
              (h) =>
                h.method === 'GET' &&
                h.pathname === '/api/service_attendance/workshifts/fetch-all/' &&
                h.searchParams.get('search') === 'Motijheel'
            ),
        { timeout: 8000 }
      )
      .toBe(true);
  });

  test('TC-WS-V1-009: Clicking a table row redirects to Work Shift Details page and hits details API', async ({ page }) => {
    await page.goto('/attendance/workshifts');
    await page.waitForLoadState('domcontentloaded');

    const firstRowShiftCell = page.locator('table tbody tr').first().getByText("Motijheel Children's Park").first();
    await expect(firstRowShiftCell).toBeVisible({ timeout: 10000 });
    await firstRowShiftCell.click();

    await expect(page).toHaveURL(/\/attendance\/workshifts\/31/, { timeout: 10000 });
    await expect
      .poll(
        () =>
          apiHits.details.some(
            (h) =>
              h.method === 'GET' &&
              h.pathname === '/api/service_attendance/workshifts/31/details/' &&
              /^Bearer\s+\S+/i.test(h.authHeader)
          ),
        { timeout: 8000 }
      )
      .toBe(true);
  });

  test('TC-WS-V1-010: Row Actions menu displays View, Record Audit History, Delete and hits exact APIs', async ({ page }) => {
    await page.goto('/attendance/workshifts');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('table tbody')).toContainText("Motijheel Children's Park", { timeout: 10000 });

    const firstRow = page.locator('table tbody tr').first();
    const actionBtn = firstRow.locator('button[title="Actions"], td:last-child button').first();
    await expect(actionBtn).toBeVisible({ timeout: 5000 });

    // 1. Open row Actions dropdown and verify View / View Details, Record Audit History, Delete
    await actionBtn.click();
    const viewItem = getActionMenuItem(page, /^View(\s+Details)?$/i);
    const historyItem = getActionMenuItem(page, /^Record Audit History$/i);
    const deleteItem = getActionMenuItem(page, /^Delete(\s+Record)?$/i);
    await expect(viewItem).toBeVisible({ timeout: 5000 });
    await expect(historyItem).toBeVisible();
    await expect(deleteItem).toBeVisible();

    // 2. Click Record Audit History -> opens modal & hits GET /workshifts/31/history/
    await historyItem.click();
    const historyModal = page.locator('.modal-dialog, [role="dialog"]').first();
    await expect(historyModal).toBeVisible({ timeout: 8000 });
    await expect
      .poll(
        () =>
          apiHits.recordHistory.some(
            (h) =>
              h.method === 'GET' &&
              h.pathname === '/api/service_attendance/workshifts/31/history/' &&
              /^Bearer\s+\S+/i.test(h.authHeader)
          ),
        { timeout: 8000 }
      )
      .toBe(true);
    await page.keyboard.press('Escape');
    await expect(historyModal).toBeHidden({ timeout: 5000 });

    // 3. Re-open Actions -> Click Delete -> opens confirm modal -> Confirm hits DELETE /workshifts/31/delete/
    await actionBtn.click();
    await getActionMenuItem(page, /^Delete(\s+Record)?$/i).click();
    const deleteModal = page.locator('.modal-dialog, [role="dialog"]').first();
    await expect(deleteModal).toBeVisible({ timeout: 8000 });
    await deleteModal.getByRole('button', { name: /^delete$|confirm/i }).first().click();

    await expect
      .poll(
        () =>
          apiHits.delete.some(
            (h) =>
              h.method === 'DELETE' &&
              h.pathname === '/api/service_attendance/workshifts/31/delete/' &&
              /^Bearer\s+\S+/i.test(h.authHeader)
          ),
        { timeout: 8000 }
      )
      .toBe(true);

    // 4. Re-open Actions -> Click View -> redirects to Details page /attendance/workshifts/31
    await expect(deleteModal).toBeHidden({ timeout: 5000 });
    await actionBtn.click();
    await getActionMenuItem(page, /^View(\s+Details)?$/i).click();
    await expect(page).toHaveURL(/\/attendance\/workshifts\/31/, { timeout: 10000 });
  });

  // =========================================================================
  // SECTION 5: Details Page (Specs, Back, Actions, Assigned Employees, Pagination)
  // =========================================================================

  test('TC-WS-V1-011: Details page shows title, all 11 Work Shift Specifications, and Back button returns to list', async ({ page }) => {
    await page.goto('/attendance/workshifts/31');
    await page.waitForLoadState('domcontentloaded');

    // Page heading ("Work Shift Details" on old UI or shift name heading on refactored UI) and "Work Shift Specifications"
    await expect(
      page.getByRole('heading', { name: /work shift details|motijheel children's park/i }).first()
    ).toBeVisible({ timeout: 10000 });
    await expect(page.getByText('Work Shift Specifications').first()).toBeVisible({ timeout: 10000 });

    // Strict GET /workshifts/31/details/ hit verified
    expect(
      apiHits.details.some(
        (h) => h.method === 'GET' && h.pathname === '/api/service_attendance/workshifts/31/details/'
      )
    ).toBe(true);

    // Verify all 11 Specification labels & values inside the visible Specifications card
    const specsCard = page.locator('.card:visible', { hasText: 'Work Shift Specifications' }).first();
    await expect(specsCard).toBeVisible();

    const specAssertions = [
      ['Shift Name', "Motijheel Children's Park"],
      ['Time Window', /08:00\s*AM\s*[-–]\s*09:00\s*PM/i],
      ['Company', 'Tanvir Constructions Limited'],
      ['Location', "Motijheel Children's Park"],
      ['Department', 'Project Accounts'],
      ['Break Duration', '60 minutes'],
      ['Grace Period', '15 minutes'],
      ['Flexible Hours', 'Yes'],
      ['Night Shift', 'No'],
      ['Repeat Late Schedule', '0 times'],
      ['24 Hour Shift', 'No'],
    ];

    for (const [label, expectedVal] of specAssertions) {
      await expect(specsCard).toContainText(label);
      await expect(specsCard).toContainText(expectedVal);
    }

    // Back button navigates back to previous active Work Shifts list page
    const backBtn = page.getByRole('button', { name: /back/i }).first();
    await expect(backBtn).toBeVisible({ timeout: 5000 });
    await backBtn.click();
    await expect(page).toHaveURL(/\/attendance\/workshifts(\?|$)/, { timeout: 10000 });
  });

  test('TC-WS-V1-012: Details page Actions menu opens Edit, Record Audit History, Delete and hits exact APIs', async ({ page }) => {
    await page.goto('/attendance/workshifts/31');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.getByText('Work Shift Specifications').first()).toBeVisible({ timeout: 10000 });

    const actionsBtn = page.getByRole('button', { name: /actions/i }).first();
    await expect(actionsBtn).toBeVisible({ timeout: 5000 });

    // 1. Open Actions menu -> verify Edit / Edit Record, Record Audit History, Delete / Delete Record exist
    await actionsBtn.click();
    await expect(getActionMenuItem(page, /^Edit(\s+Record)?$/i)).toBeVisible({ timeout: 5000 });
    await expect(getActionMenuItem(page, /^Record Audit History$/i)).toBeVisible();
    await expect(getActionMenuItem(page, /^Delete(\s+Record)?$/i)).toBeVisible();

    // 2. Click Edit -> modal opens -> submit hits PATCH /workshifts/31/update/ with valid payload
    await getActionMenuItem(page, /^Edit(\s+Record)?$/i).click();
    const editModal = page.locator('.modal-dialog, [role="dialog"]').first();
    await expect(editModal).toBeVisible({ timeout: 8000 });

    const saveBtn = editModal.getByRole('button', { name: /save changes|update|save/i }).first();
    await expect(saveBtn).toBeEnabled({ timeout: 5000 });
    await saveBtn.click();

    await expect
      .poll(
        () =>
          apiHits.update.some(
            (h) =>
              h.method === 'PATCH' &&
              h.pathname === '/api/service_attendance/workshifts/31/update/' &&
              /^Bearer\s+\S+/i.test(h.authHeader)
          ),
        { timeout: 8000 }
      )
      .toBe(true);

    const updateHit = apiHits.update[apiHits.update.length - 1];
    expect(updateHit.payload).toMatchObject({
      company: [1],
      location: [10],
      department: [20],
      name: "Motijheel Children's Park",
    });
    await expect(editModal).toBeHidden({ timeout: 5000 });

    // 3. Actions -> Record Audit History -> hits GET /workshifts/31/history/
    await actionsBtn.click();
    await getActionMenuItem(page, /^Record Audit History$/i).click();
    const historyModal = page.locator('.modal-dialog, [role="dialog"]').first();
    await expect(historyModal).toBeVisible({ timeout: 8000 });
    await expect
      .poll(
        () =>
          apiHits.recordHistory.some(
            (h) =>
              h.method === 'GET' &&
              h.pathname === '/api/service_attendance/workshifts/31/history/' &&
              /^Bearer\s+\S+/i.test(h.authHeader)
          ),
        { timeout: 8000 }
      )
      .toBe(true);
    await page.keyboard.press('Escape');
    await expect(historyModal).toBeHidden({ timeout: 5000 });

    // 4. Actions -> Delete -> confirms & hits DELETE /workshifts/31/delete/
    await actionsBtn.click();
    await getActionMenuItem(page, /^Delete(\s+Record)?$/i).click();
    const deleteModal = page.locator('.modal-dialog, [role="dialog"]').first();
    await expect(deleteModal).toBeVisible({ timeout: 8000 });
    await deleteModal.getByRole('button', { name: /^delete$|confirm/i }).first().click();

    await expect
      .poll(
        () =>
          apiHits.delete.some(
            (h) =>
              h.method === 'DELETE' &&
              h.pathname === '/api/service_attendance/workshifts/31/delete/' &&
              /^Bearer\s+\S+/i.test(h.authHeader)
          ),
        { timeout: 8000 }
      )
      .toBe(true);
  });

  test('TC-WS-V1-013: Details page Assigned Employees table shows title, total records, 5 columns, search API & pagination API', async ({ page }) => {
    await page.goto('/attendance/workshifts/31');
    await page.waitForLoadState('domcontentloaded');

    const empSection = page.locator('.card:visible', { hasText: 'Assigned Employees' }).first();
    await expect(empSection).toBeVisible({ timeout: 10000 });

    // Title & Total Records count ("15 records")
    await expect(empSection).toContainText('Assigned Employees');
    await expect(empSection).toContainText(/15\s*records?/i);

    // All 5 required columns
    const expectedEmpCols = ['#', 'Employee ID', 'Full Name', 'Department', 'Designation'];
    const empHeaderRow = empSection.locator('table thead tr').first();
    for (const col of expectedEmpCols) {
      await expect(empHeaderRow.locator('th', { hasText: col }).first()).toBeVisible();
    }

    // Page 1 employee row rendered
    const empBody = empSection.locator('table tbody');
    await expect(empBody).toContainText('TCL10001');
    await expect(empBody).toContainText('Farhan Rahman');
    await expect(empBody).toContainText('Project Accounts');
    await expect(empBody).toContainText('Senior Accountant');

    // Pagination: click Page 2 -> hits GET /workshifts/31/fetch-workshift-employees/ with page=2
    const beforePageHits = apiHits.employees.length;
    const page2Btn = empSection.locator('.pagination .page-link, .pagination button, .pagination a', { hasText: /^2$/ }).first();
    await expect(page2Btn).toBeVisible({ timeout: 5000 });
    await page2Btn.click();

    await expect
      .poll(
        () =>
          apiHits.employees
            .slice(beforePageHits)
            .some(
              (h) =>
                h.method === 'GET' &&
                h.pathname === '/api/service_attendance/workshifts/31/fetch-workshift-employees/' &&
                h.searchParams.get('page') === '2'
            ),
        { timeout: 8000 }
      )
      .toBe(true);
    await expect(empBody).toContainText('TCL10011', { timeout: 5000 });
    await expect(empBody).toContainText('Nadia Karim');

    // Search in Assigned Employees -> hits GET /workshifts/31/fetch-workshift-employees/ with search=Farhan
    const empSearchInput = empSection.locator('input[placeholder*="Search employees" i], input[placeholder*="Search" i]').first();
    await expect(empSearchInput).toBeVisible();
    const beforeSearchHits = apiHits.employees.length;
    await empSearchInput.fill('Farhan');

    await expect
      .poll(
        () =>
          apiHits.employees
            .slice(beforeSearchHits)
            .some(
              (h) =>
                h.method === 'GET' &&
                h.pathname === '/api/service_attendance/workshifts/31/fetch-workshift-employees/' &&
                h.searchParams.get('search') === 'Farhan'
            ),
        { timeout: 8000 }
      )
      .toBe(true);
  });

  test('TC-WS-V1-014: Main list pagination hits page=2 API and zero critical console errors occur', async ({ page }) => {
    await page.goto('/attendance/workshifts');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('table tbody')).toContainText("Motijheel Children's Park", { timeout: 10000 });

    // Click Page 2 in main table pagination -> hits GET /workshifts/fetch-all/ with page=2
    const beforeHits = apiHits.fetchAll.length;
    const page2Btn = page.locator('.pagination .page-link, .pagination button, .pagination a', { hasText: /^2$/ }).first();
    await expect(page2Btn).toBeVisible({ timeout: 5000 });
    await page2Btn.click();

    await expect
      .poll(
        () =>
          apiHits.fetchAll
            .slice(beforeHits)
            .some(
              (h) =>
                h.method === 'GET' &&
                h.pathname === '/api/service_attendance/workshifts/fetch-all/' &&
                h.searchParams.get('page') === '2'
            ),
        { timeout: 8000 }
      )
      .toBe(true);
    await expect(page.locator('table tbody')).toContainText('Evening Operations Shift', { timeout: 5000 });

    // Verify zero unhandled critical browser errors
    assertNoConsoleErrors(consoleErrors);
  });
});
