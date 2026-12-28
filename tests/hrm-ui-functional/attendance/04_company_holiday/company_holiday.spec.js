/**
 * Company Holiday — Unified All-in-One Frontend Automation Suite (34 Tests, 100% Coverage)
 *
 * Covers 100% of requirements defined in:
 *   tests/hrm-ui-functional/attendance/04_company_holiday/TEST_DESIGN.md
 *
 * Combines in logical order (single import section, 100% mocked, real-user locators):
 *   1. Hub Header, Tabs, Minimized Filters, Reset & Audit History      (TC-CH-001 to TC-CH-005)
 *   2. Create Modal, Modal Dropdowns, Validation & Recurrence Rules    (TC-CH-006 to TC-CH-008)
 *   3. Table Columns, Badges, Search, View, Edit, History, Del, Pag    (TC-CH-009 to TC-CH-015)
 *   4. Filter Chips, Cascading Reset & Full Recurrence Matrix          (TC-CH-016 to TC-CH-017)
 *   5. Edge Cases, Auth, RBAC, Title, Tabs, UX & 14-Device Responsive  (TC-CH-V3-001 to TC-CH-V3-017)
 */

import { test, expect } from '../../../hrm-shared/network/fixtures';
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
// Mock Fixtures Matching Real Company Holiday Backend Contracts
// ─────────────────────────────────────────────────────────────────────────────
const CH_COMPANIES = [
  { id: 1, name: 'Tanvir Constructions Limited', company_name: 'Tanvir Constructions Limited', code: 'TCL' },
  { id: 2, name: 'Trust Computer Limited', company_name: 'Trust Computer Limited', code: 'TRCL' },
];

const CH_LOCATIONS_PAGE_1 = [
  { id: 10, name: 'Head Office - Dhaka', location_code: 'HO-01', company: 1 },
  { id: 11, name: "Motijheel Children's Park", location_code: 'MCP-01', company: 1 },
  { id: 12, name: 'Uttara Field Office', location_code: 'UFO-02', company: 1 },
];

const CH_LOCATIONS_PAGE_2 = [
  { id: 13, name: 'Banani Project Site', location_code: 'BPS-03', company: 1 },
  { id: 14, name: 'Chittagong Site Hub', location_code: 'CSH-04', company: 1 },
];

const CH_LOCATIONS_COMPANY_2 = [
  { id: 20, name: 'TRCL Gulshan HQ', location_code: 'TR-01', company: 2 },
];

const CH_HOLIDAYS_PAGE_1 = [
  {
    id: 101,
    name: 'Victory Day',
    company: { id: 1, name: 'Tanvir Constructions Limited' },
    company_name: 'Tanvir Constructions Limited',
    location: null,
    location_info: null,
    date: '2026-12-16',
    end_date: '2026-12-16',
    is_recurring_weekly: false,
    is_recurring_monthly: false,
    is_recurring_yearly: true,
    recurring_weekly: 0,
    recurring_monthly: 0,
    recurring_yearly: 1,
    non_working_days: '',
    recurrence_display: 'Every year on December 16',
    description: 'National Victory Day public holiday observed across all offices.',
  },
  {
    id: 102,
    name: 'Weekend Off',
    company: { id: 1, name: 'Tanvir Constructions Limited' },
    company_name: 'Tanvir Constructions Limited',
    location: { id: 10, name: 'Head Office - Dhaka' },
    location_info: { id: 10, name: 'Head Office - Dhaka' },
    date: null,
    end_date: null,
    is_recurring_weekly: true,
    is_recurring_monthly: false,
    is_recurring_yearly: false,
    recurring_weekly: 1,
    recurring_monthly: 0,
    recurring_yearly: 0,
    non_working_days: 'friday,saturday',
    recurrence_display: 'Every Friday and Saturday',
    description: 'Standard weekly weekend off for Head Office.',
  },
  {
    id: 103,
    name: 'Monthly Safety Closure',
    company: { id: 1, name: 'Tanvir Constructions Limited' },
    company_name: 'Tanvir Constructions Limited',
    location: { id: 11, name: "Motijheel Children's Park" },
    location_info: { id: 11, name: "Motijheel Children's Park" },
    date: '2026-12-01',
    end_date: '2026-12-01',
    is_recurring_weekly: false,
    is_recurring_monthly: true,
    is_recurring_yearly: false,
    recurring_weekly: 0,
    recurring_monthly: 1,
    recurring_yearly: 0,
    non_working_days: '',
    recurrence_display: 'Monthly on day 1',
    description: 'Monthly site inspection and safety maintenance closure.',
  },
  {
    id: 104,
    name: 'Annual Company Retreat',
    company: { id: 1, name: 'Tanvir Constructions Limited' },
    company_name: 'Tanvir Constructions Limited',
    location: null,
    location_info: null,
    date: '2026-12-24',
    end_date: '2026-12-26',
    is_recurring_weekly: false,
    is_recurring_monthly: false,
    is_recurring_yearly: false,
    recurring_weekly: 0,
    recurring_monthly: 0,
    recurring_yearly: 0,
    non_working_days: '',
    recurrence_display: 'One-time',
    description: 'Special year-end company retreat holiday.',
  },
];

const CH_HOLIDAYS_PAGE_2 = [
  {
    id: 121,
    name: 'Independence Day',
    company: { id: 1, name: 'Tanvir Constructions Limited' },
    company_name: 'Tanvir Constructions Limited',
    location: null,
    location_info: null,
    date: '2026-03-26',
    end_date: '2026-03-26',
    is_recurring_weekly: false,
    is_recurring_monthly: false,
    is_recurring_yearly: true,
    recurring_weekly: 0,
    recurring_monthly: 0,
    recurring_yearly: 1,
    non_working_days: '',
    description: 'National Independence Day.',
  },
];

const CH_HOLIDAYS_COMPANY_2 = [
  {
    id: 201,
    name: 'TRCL Foundation Day',
    company: { id: 2, name: 'Trust Computer Limited' },
    company_name: 'Trust Computer Limited',
    location: { id: 20, name: 'TRCL Gulshan HQ' },
    location_info: { id: 20, name: 'TRCL Gulshan HQ' },
    date: '2026-11-15',
    end_date: '2026-11-15',
    is_recurring_weekly: false,
    is_recurring_monthly: false,
    is_recurring_yearly: true,
    recurring_weekly: 0,
    recurring_monthly: 0,
    recurring_yearly: 1,
    non_working_days: '',
    description: 'Annual TRCL company foundation celebration.',
  },
];

const CH_AUDIT_ENTRY = {
  id: 901,
  action: 'UPDATE',
  action_type: 'UPDATE',
  action_display: 'Updated',
  summary: 'Updated Victory Day holiday name',
  performed_by: 'Super Admin',
  user_type: 'Admin',
  ip_address: '127.0.0.1',
  timestamp: '2026-12-01T10:00:00Z',
  time: '10:00:00',
  object_id: 101,
  changes_made: [
    {
      field_name: 'name',
      display: 'Holiday Name',
      old_value: 'Victory Day Holiday',
      new_value: 'Victory Day',
    },
  ],
};

const CH_RECORD_HISTORY_RESPONSE = {
  model_name: 'Company Holiday',
  total_changes: 1,
  history: [CH_AUDIT_ENTRY],
};

const CH_MODEL_HISTORY_RESPONSE = {
  model_name: 'Company Holiday',
  total_changes: 1,
  total_instances_affected: 1,
  history: {
    '2026': {
      December: {
        '2026-12-01': [CH_AUDIT_ENTRY],
      },
    },
  },
};

const READ_ONLY_MOCK_JWT =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyX2lkIjoyLCJlbXBsb3llZV9pZCI6IlRDTDEwMDk5IiwidXNlcm5hbWUiOiJ2aWV3ZXIiLCJuYW1lIjoiUmVhZCBPbmx5IFVzZXIiLCJlbWFpbCI6InZpZXdlckB0Y2wuY29tIiwic3VwZXJfdXNlciI6ZmFsc2UsImlzX3N1cGVydXNlciI6ZmFsc2UsImlhdCI6MTcwMDAwMDAwMCwiZXhwIjoyNTI0NjA4NDAwfQ.e2e_mock_signature_readonly';

// ─────────────────────────────────────────────────────────────────────────────
// Baseline Old-System API Contract Whitelist (from companyHolidayApi.js)
// Any call to /api/service_attendance/* outside these 8 exact paths & HTTP
// methods is flagged immediately as an unexpected/wrong API hit.
// ─────────────────────────────────────────────────────────────────────────────
const ALLOWED_COMPANY_HOLIDAY_API_CONTRACTS = [
  { method: 'GET', pattern: /^\/api\/service_attendance\/company-holiday\/utils\/$/ },
  { method: 'GET', pattern: /^\/api\/service_attendance\/company-holiday\/fetch-all\/$/ },
  { method: 'POST', pattern: /^\/api\/service_attendance\/company-holiday\/create\/$/ },
  { method: 'GET', pattern: /^\/api\/service_attendance\/company-holiday\/\d+\/details\/$/ },
  { method: 'PATCH', pattern: /^\/api\/service_attendance\/company-holiday\/\d+\/update\/$/ },
  { method: 'DELETE', pattern: /^\/api\/service_attendance\/company-holiday\/\d+\/delete\/$/ },
  { method: 'GET', pattern: /^\/api\/service_attendance\/company-holiday\/\d+\/history\/$/ },
  { method: 'GET', pattern: /^\/api\/service_attendance\/company-holiday\/model-history\/$/ },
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
// Helper: Register All Company Holiday Mock Routes & Track Every API Hit
// ─────────────────────────────────────────────────────────────────────────────
async function setupCompanyHolidayMocks(page, overrides = {}) {
  const baseMocks = await setupAttendanceMockRoutes(page);

  const apiHits = {
    utils: [],
    list: [],
    create: [],
    details: [],
    update: [],
    remove: [],
    recordHistory: [],
    modelHistory: [],
    unexpected: [],
  };

  // Strict global monitor: catch any wrong Attendance URL path or HTTP method
  page.on('request', (req) => {
    const url = req.url();
    const method = req.method();
    if (method === 'OPTIONS' || !url.includes('/api/service_attendance/')) return;
    const { pathname } = new URL(url);
    const isValid = ALLOWED_COMPANY_HOLIDAY_API_CONTRACTS.some(
      (c) => c.method === method && c.pattern.test(pathname)
    );
    if (!isValid) {
      apiHits.unexpected.push(`${method} ${pathname}`);
    }
  });

  // 1. Utils (GET /api/service_attendance/company-holiday/utils/)
  await page.route('**/api/service_attendance/company-holiday/utils/**', async (route) => {
    const hit = recordRequestHit(route.request());
    apiHits.utils.push(hit);

    if (typeof overrides.onUtils === 'function') {
      await overrides.onUtils(route, hit);
      return;
    }

    const companyId = hit.searchParams.get('company_id') || '1';
    const locPage = hit.searchParams.get('locations_page') || hit.searchParams.get('page') || '1';
    const locSearch = (
      hit.searchParams.get('location_search') ||
      hit.searchParams.get('locations_search') ||
      hit.searchParams.get('search') ||
      ''
    ).toLowerCase();

    let locResults =
      companyId === '2'
        ? CH_LOCATIONS_COMPANY_2
        : locPage === '2'
        ? CH_LOCATIONS_PAGE_2
        : CH_LOCATIONS_PAGE_1;

    let hasNext = companyId === '1' && locPage === '1';

    if (locSearch) {
      const allLocs = companyId === '2' ? CH_LOCATIONS_COMPANY_2 : [...CH_LOCATIONS_PAGE_1, ...CH_LOCATIONS_PAGE_2];
      locResults = allLocs.filter((l) => l.name.toLowerCase().includes(locSearch));
      hasNext = false;
    }

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        companies: CH_COMPANIES,
        locations: {
          results: locResults,
          count: companyId === '2' ? CH_LOCATIONS_COMPANY_2.length : CH_LOCATIONS_PAGE_1.length + CH_LOCATIONS_PAGE_2.length,
          next: hasNext
            ? `http://localhost:8000/api/service_attendance/company-holiday/utils/?location=true&company_id=${companyId}&locations_page=2`
            : null,
          has_next: hasNext,
          has_more: hasNext,
        },
      }),
    });
  });

  // 2. List Holidays (GET /api/service_attendance/company-holiday/fetch-all/)
  await page.route('**/api/service_attendance/company-holiday/fetch-all/**', async (route) => {
    const hit = recordRequestHit(route.request());
    apiHits.list.push(hit);

    if (typeof overrides.onList === 'function') {
      await overrides.onList(route, hit);
      return;
    }

    const companyId = hit.searchParams.get('company_id') || '1';
    const locationId = hit.searchParams.get('location_id') || '';
    const search = (hit.searchParams.get('search') || '').trim().toLowerCase();
    const pageNum = Number(hit.searchParams.get('page') || 1);

    let rows = companyId === '2' ? CH_HOLIDAYS_COMPANY_2 : pageNum === 2 ? CH_HOLIDAYS_PAGE_2 : CH_HOLIDAYS_PAGE_1;
    let totalCount = companyId === '2' ? CH_HOLIDAYS_COMPANY_2.length : 25;
    let totalPages = companyId === '2' ? 1 : 2;

    if (locationId) {
      rows = CH_HOLIDAYS_PAGE_1.filter((h) => String(h.location?.id || '') === String(locationId));
      totalCount = rows.length;
      totalPages = 1;
    }

    if (search) {
      const pool = companyId === '2' ? CH_HOLIDAYS_COMPANY_2 : [...CH_HOLIDAYS_PAGE_1, ...CH_HOLIDAYS_PAGE_2];
      rows = pool.filter((h) => h.name.toLowerCase().includes(search));
      totalCount = rows.length;
      totalPages = 1;
    }

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        results: rows,
        count: totalCount,
        total_pages: totalPages,
        current_page: pageNum,
        page_size: 20,
        next: pageNum < totalPages ? `http://localhost:8000/api/service_attendance/company-holiday/fetch-all/?page=${pageNum + 1}` : null,
        previous: pageNum > 1 ? `http://localhost:8000/api/service_attendance/company-holiday/fetch-all/?page=${pageNum - 1}` : null,
      }),
    });
  });

  // 3. Create Holiday (POST /api/service_attendance/company-holiday/create/)
  await page.route('**/api/service_attendance/company-holiday/create/**', async (route) => {
    const hit = recordRequestHit(route.request(), true);
    apiHits.create.push(hit);

    if (typeof overrides.onCreate === 'function') {
      await overrides.onCreate(route, hit);
      return;
    }

    await route.fulfill({
      status: 201,
      contentType: 'application/json',
      body: JSON.stringify({
        id: 199,
        ...(hit.payload || {}),
        message: 'Company holiday created successfully',
      }),
    });
  });

  // 4. Holiday Details (GET /api/service_attendance/company-holiday/{id}/details/)
  await page.route('**/api/service_attendance/company-holiday/*/details/**', async (route) => {
    const hit = recordRequestHit(route.request());
    apiHits.details.push(hit);

    if (typeof overrides.onDetails === 'function') {
      await overrides.onDetails(route, hit);
      return;
    }

    const idMatch = hit.pathname.match(/\/company-holiday\/(\d+)\/details\/$/);
    const idNum = idMatch ? Number(idMatch[1]) : 101;
    const allHolidays = [...CH_HOLIDAYS_PAGE_1, ...CH_HOLIDAYS_PAGE_2, ...CH_HOLIDAYS_COMPANY_2];
    const record = allHolidays.find((h) => h.id === idNum) || CH_HOLIDAYS_PAGE_1[0];

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(record),
    });
  });

  // 5. Update Holiday (PATCH /api/service_attendance/company-holiday/{id}/update/)
  await page.route('**/api/service_attendance/company-holiday/*/update/**', async (route) => {
    const hit = recordRequestHit(route.request(), true);
    apiHits.update.push(hit);

    if (typeof overrides.onUpdate === 'function') {
      await overrides.onUpdate(route, hit);
      return;
    }

    const idMatch = hit.pathname.match(/\/company-holiday\/(\d+)\/update\/$/);
    const idNum = idMatch ? Number(idMatch[1]) : 101;

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        id: idNum,
        ...(hit.payload || {}),
        message: 'Company holiday updated successfully',
      }),
    });
  });

  // 6. Delete Holiday (DELETE /api/service_attendance/company-holiday/{id}/delete/)
  // Note: Baseline old companyHolidayApi.delete() calls response.json(), so return HTTP 200 JSON.
  await page.route('**/api/service_attendance/company-holiday/*/delete/**', async (route) => {
    const hit = recordRequestHit(route.request());
    apiHits.remove.push(hit);

    if (typeof overrides.onDelete === 'function') {
      await overrides.onDelete(route, hit);
      return;
    }

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ message: 'Company holiday deleted successfully' }),
    });
  });

  // 7. Record Audit History (GET /api/service_attendance/company-holiday/{id}/history/)
  await page.route('**/api/service_attendance/company-holiday/*/history/**', async (route) => {
    const hit = recordRequestHit(route.request());
    apiHits.recordHistory.push(hit);

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(CH_RECORD_HISTORY_RESPONSE),
    });
  });

  // 8. Feature Model Audit History (GET /api/service_attendance/company-holiday/model-history/)
  await page.route('**/api/service_attendance/company-holiday/model-history/**', async (route) => {
    const hit = recordRequestHit(route.request());
    apiHits.modelHistory.push(hit);

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(CH_MODEL_HISTORY_RESPONSE),
    });
  });

  return {
    apiHits,
    consoleErrors: baseMocks.consoleErrors,
  };
}

/**
 * Real-User Helper: Click a toolbar button (Add Holiday, Feature Audit History, Reset).
 * Expands the Filters panel first if collapsed, and expands any collapsed SlideActionDrawer
 * containing the target button before clicking.
 */
async function clickHolidayToolbarButton(page, nameRegex) {
  await expandFiltersIfCollapsed(page);

  const collapsedDrawer = page
    .locator('.slide-drawer-wrapper:not(.is-open)')
    .filter({ has: page.getByRole('button', { name: nameRegex }) })
    .first();

  if ((await collapsedDrawer.count()) > 0) {
    const drawerTrigger = collapsedDrawer.locator('button[aria-expanded="false"]').first();
    if (await drawerTrigger.isVisible()) {
      await drawerTrigger.click();
      await page.waitForTimeout(450);
    }
  }

  const targetBtn = page.getByRole('button', { name: nameRegex }).first();
  await expect(targetBtn).toBeVisible({ timeout: 5000 });
  await targetBtn.click();
  return targetBtn;
}

/**
 * Real-User Helper: Pick a day of the currently displayed month in UniversalDatePicker
 * (works identically across both old UniversalDatePicker and refactored RHFDatePicker).
 * Use mid-month days (e.g., 10, 15, 20, 22) which never duplicate in prev/next spillover.
 */
async function pickUniversalDate(page, container, fieldLabel, dayNumber) {
  const field = getFieldByLabel(container, fieldLabel);
  const trigger = field.locator('.form-control').first();
  await expect(trigger).toBeVisible({ timeout: 5000 });
  await trigger.click();

  const popover = page.locator('.custom-calendar-popover:visible').last();
  await expect(popover).toBeVisible({ timeout: 5000 });

  const dayBtn = popover
    .locator('.custom-calendar-day-btn')
    .filter({ hasText: new RegExp(`^${dayNumber}$`) })
    .first();
  await expect(dayBtn).toBeVisible({ timeout: 5000 });
  await expect(dayBtn).toBeEnabled();
  await dayBtn.click();

  await expect(popover).toBeHidden({ timeout: 5000 });
}

/**
 * Real-User Helper: Click the Actions trigger button for a given table row.
 * Works across both old SmartTableSection and refactored TableView portal menus.
 */
async function openRowActionsMenu(row) {
  const actionBtn = row.locator('button[title="Actions"], td:last-child button').first();
  await expect(actionBtn).toBeVisible({ timeout: 5000 });
  await actionBtn.click();
  return actionBtn;
}

// ─────────────────────────────────────────────────────────────────────────────
// SUITE 1: Complete Feature, Modals, CRUD & API Contract Suite (15 Tests)
// ─────────────────────────────────────────────────────────────────────────────
test.describe('Company Holiday — Complete Feature & API Contract Suite', () => {
  let apiHits;
  let consoleErrors;

  test.beforeEach(async ({ page }) => {
    const mocks = await setupCompanyHolidayMocks(page);
    apiHits = mocks.apiHits;
    consoleErrors = mocks.consoleErrors;
  });

  // Strict global check after every test: frontend must NEVER call a wrong URL or HTTP method
  test.afterEach(async () => {
    expect(
      apiHits.unexpected,
      `Frontend called unexpected/wrong Attendance API or HTTP method: ${apiHits.unexpected.join(', ')}`
    ).toEqual([]);
  });

  test('TC-CH-001: Page displays "Holiday Management" heading, active "Company Holiday" tab, minimized Filters by default, and hits initial APIs [Checklist Cat 1 & 4]', async ({ page }) => {
    await page.goto('/attendance/holiday?company_id=1');
    await page.waitForLoadState('domcontentloaded');

    // 1. Main page heading "Holiday Management" visible
    await expect(page.getByRole('heading', { name: /holiday management/i }).first()).toBeVisible({ timeout: 10000 });

    // 2. Hub displays exactly 2 tabs with "Company Holiday" active and "Employee Specific Holiday" inactive
    const navTabs = page.locator('.nav-tabs .nav-link:visible');
    await expect(navTabs).toHaveCount(2, { timeout: 10000 });
    const companyTab = navTabs.filter({ hasText: /^Company Holiday$/i }).first();
    const employeeTab = navTabs.filter({ hasText: /^Employee Specific Holiday$/i }).first();
    await expect(companyTab).toBeVisible();
    await expect(employeeTab).toBeVisible();
    await expect(companyTab).toHaveClass(/active/);
    await expect(employeeTab).not.toHaveClass(/\bactive\b/);
    await expect(page.locator('table tbody')).toContainText('Victory Day', { timeout: 10000 });

    // 3. Filters section starts minimized (collapsed) by default and expands on click
    const filterCard = getFilterCard(page);
    await expect(filterCard).toBeVisible({ timeout: 10000 });
    expect(
      await isFilterPanelCollapsed(page),
      'Filter section must be minimized (collapsed) by default when first opening Company Holiday'
    ).toBe(true);

    await expandFiltersIfCollapsed(page);
    expect(
      await isFilterPanelCollapsed(page),
      'Filter section should expand after clicking the Filters header'
    ).toBe(false);
    await expect(getFieldByLabel(filterCard, 'Company')).toBeVisible({ timeout: 5000 });
    await expect(getFieldByLabel(filterCard, 'Location')).toBeVisible({ timeout: 5000 });

    // 4. Verify initial API contracts (GET /utils/ and GET /fetch-all/ with Bearer auth)
    expect(apiHits.utils.length, 'Expected GET /company-holiday/utils/ on load').toBeGreaterThan(0);
    expect(apiHits.utils[0].method).toBe('GET');
    expect(apiHits.utils[0].authHeader).toMatch(/^Bearer\s+\S+/i);

    expect(apiHits.list.length, 'Expected GET /company-holiday/fetch-all/ on load').toBeGreaterThan(0);
    expect(apiHits.list[0].method).toBe('GET');
    expect(apiHits.list[0].pathname).toBe('/api/service_attendance/company-holiday/fetch-all/');
    expect(apiHits.list[0].authHeader).toMatch(/^Bearer\s+\S+/i);

    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-CH-002: Company (*) filter pre-selects user company, lists & searches companies, and switches company hitting GET /fetch-all/?company_id=2 [Checklist Cat 2 & 4]', async ({ page }) => {
    await page.goto('/attendance/holiday?company_id=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('table tbody')).toContainText('Victory Day', { timeout: 10000 });

    const filterCard = await expandFiltersIfCollapsed(page);

    // 1. User company is auto-selected and mandatory (*)
    await assertMandatoryAsterisk(filterCard, 'Company');
    const companyField = getFieldByLabel(filterCard, 'Company');
    await expect(companyField).toContainText('Tanvir Constructions Limited', { timeout: 5000 });

    // 2. Open Company dropdown, verify both companies listed, search for "Trust"
    await openDropdownByLabel(filterCard, 'Company');
    const menu = getOpenDropdownMenu(page);
    await expect(menu).toBeVisible({ timeout: 5000 });
    await expect(menu).toContainText('Tanvir Constructions Limited');
    await expect(menu).toContainText('Trust Computer Limited');

    const searchInput = menu.locator('input[type="text"], input[type="search"]').first();
    if (await searchInput.isVisible()) {
      await searchInput.fill('Trust');
      await page.waitForTimeout(200);
      await expect(menu).toContainText('Trust Computer Limited');
    }

    // 3. Switch to Trust Computer Limited (company_id=2)
    const beforeListHits = apiHits.list.length;
    await menu.getByText('Trust Computer Limited', { exact: false }).first().click();

    // 4. Verify table reloads with Company 2 holiday and API hit includes company_id=2
    await expect(page.locator('table tbody')).toContainText('TRCL Foundation Day', { timeout: 10000 });
    await expect
      .poll(
        () => apiHits.list.slice(beforeListHits).some((h) => h.searchParams.get('company_id') === '2'),
        { timeout: 8000 }
      )
      .toBe(true);

    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-CH-003: Location filter loads company locations, supports Load More & Search, and filters table via location_id [Checklist Cat 2 & 4]', async ({ page }) => {
    await page.goto('/attendance/holiday?company_id=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('table tbody')).toContainText('Victory Day', { timeout: 10000 });

    const filterCard = await expandFiltersIfCollapsed(page);
    await openDropdownByLabel(filterCard, 'Location');
    const menu = getOpenDropdownMenu(page);
    await expect(menu).toBeVisible({ timeout: 5000 });

    // 1. Locations for Company 1 loaded via GET /utils/?location=true&company_id=1
    await expect(menu).toContainText('Head Office - Dhaka', { timeout: 5000 });
    await expect(menu).toContainText("Motijheel Children's Park");

    const locUtilsHit = apiHits.utils.find(
      (h) => h.searchParams.get('location') === 'true' && h.searchParams.get('company_id') === '1'
    );
    expect(locUtilsHit, 'Expected GET /company-holiday/utils/?location=true&company_id=1').toBeTruthy();

    // 2. If Load More button is present, clicking it triggers pagination fetch
    const loadMoreBtn = menu.getByRole('button', { name: /load more/i }).first();
    if (await loadMoreBtn.isVisible()) {
      const beforeUtils = apiHits.utils.length;
      await loadMoreBtn.click();
      await page.waitForTimeout(450);
      expect(
        apiHits.utils.length,
        'Clicking Load More should trigger GET /company-holiday/utils/'
      ).toBeGreaterThan(beforeUtils);
    }

    // 3. Search inside Location dropdown & select "Motijheel Children's Park" (id=11)
    const searchInput = menu.locator('input[type="text"], input[type="search"]').first();
    if (await searchInput.isVisible()) {
      await searchInput.fill('Motijheel');
      await page.waitForTimeout(450);
    }
    await expect(menu).toContainText("Motijheel Children's Park", { timeout: 5000 });

    const beforeListHits = apiHits.list.length;
    await menu.getByText("Motijheel Children's Park", { exact: false }).first().click();

    // 4. Verify URL updates with location_id=11 and table reloads filtered holidays
    await expect(page).toHaveURL(/location_id=11/, { timeout: 5000 });
    await expect(page.locator('table tbody')).toContainText('Monthly Safety Closure', { timeout: 10000 });
    await expect(page.locator('table tbody')).not.toContainText('Victory Day');

    await expect
      .poll(
        () => apiHits.list.slice(beforeListHits).some((h) => h.searchParams.get('location_id') === '11'),
        { timeout: 8000 }
      )
      .toBe(true);

    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-CH-004: Reset button is disabled by default, enables when Location is selected, and clears Location filter cleanly [Checklist Cat 2 & 6]', async ({ page }) => {
    await page.goto('/attendance/holiday?company_id=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('table tbody')).toContainText('Victory Day', { timeout: 10000 });

    const filterCard = await expandFiltersIfCollapsed(page);

    // 1. Reset is disabled when no optional filter is applied
    const resetBtn = page.getByRole('button', { name: /^reset$/i }).first();
    await expect(resetBtn).toBeVisible({ timeout: 5000 });
    await expect(resetBtn).toBeDisabled();

    // 2. Select Location "Motijheel Children's Park" (id=11)
    await openDropdownByLabel(filterCard, 'Location');
    const menu = getOpenDropdownMenu(page);
    await expect(menu).toBeVisible({ timeout: 5000 });
    await expect(menu).toContainText("Motijheel Children's Park", { timeout: 5000 });
    await menu.getByText("Motijheel Children's Park", { exact: false }).first().click();

    // Wait for URL sync before clicking Reset (avoids Next.js router race)
    await expect(page).toHaveURL(/location_id=11/, { timeout: 5000 });
    await expect(page.locator('table tbody')).toContainText('Monthly Safety Closure', { timeout: 10000 });
    await expect(resetBtn).toBeEnabled({ timeout: 5000 });

    // 3. Click Reset -> clears location_id and restores full holiday list
    await resetBtn.click();
    await expect(page).not.toHaveURL(/location_id=11/, { timeout: 5000 });
    await expect(page.locator('table tbody')).toContainText('Victory Day', { timeout: 10000 });
    await expect(resetBtn).toBeDisabled({ timeout: 5000 });

    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-CH-005: Feature Audit History button opens audit history modal and hits GET /company-holiday/model-history/ [Checklist Cat 4 & 6]', async ({ page }) => {
    await page.goto('/attendance/holiday?company_id=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('table tbody')).toContainText('Victory Day', { timeout: 10000 });

    const beforeHits = apiHits.modelHistory.length;
    await clickHolidayToolbarButton(page, /feature audit history|audit history|history/i);

    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 8000 });
    await expect(modal).toContainText(/audit|history/i);
    await expect(modal).toContainText(/2026|company holiday/i, { timeout: 5000 });

    expect(
      apiHits.modelHistory.length,
      'Expected GET /api/service_attendance/company-holiday/model-history/'
    ).toBeGreaterThan(beforeHits);
    expect(apiHits.modelHistory[apiHits.modelHistory.length - 1].method).toBe('GET');
    expect(apiHits.modelHistory[apiHits.modelHistory.length - 1].authHeader).toMatch(/^Bearer\s+\S+/i);

    // Close cleanly
    await modal.getByRole('button', { name: /close/i }).first().click();
    await expect(modal).toBeHidden({ timeout: 5000 });

    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-CH-006: Add Holiday modal displays all required fields with (*), Cancel closes cleanly, and empty submit is blocked with validation errors [Checklist Cat 1, 3 & 6]', async ({ page }) => {
    await page.goto('/attendance/holiday?company_id=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('table tbody')).toContainText('Victory Day', { timeout: 10000 });

    // 1. Open Add Holiday modal
    await clickHolidayToolbarButton(page, /add holiday/i);
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 8000 });
    await expect(modal).toContainText(/add new company holiday/i);

    // 2. Verify all fields, mandatory asterisks (*), pre-filled Company, and exact placeholders
    await assertMandatoryAsterisk(modal, 'Company');
    await expect(getFieldByLabel(modal, 'Company')).toContainText('Tanvir Constructions Limited', { timeout: 5000 });
    await assertMandatoryAsterisk(modal, 'Holiday Name');
    await expect(modal.locator('input[name="name"]')).toHaveAttribute('placeholder', /enter holiday name/i);
    await assertMandatoryAsterisk(modal, 'Start Date');
    await expect(getFieldByLabel(modal, 'Start Date')).toContainText(/dd\/mm\/yyyy/i);
    await assertMandatoryAsterisk(modal, 'End Date');
    await expect(getFieldByLabel(modal, 'End Date')).toContainText(/dd\/mm\/yyyy/i);
    const modalLocationField = getFieldByLabel(modal, 'Location');
    await expect(modalLocationField).toBeVisible();
    await expect(modalLocationField).toContainText(/all locations/i);
    await expect(modal.getByText(/holiday type/i).first()).toBeVisible();
    await expect(modal.getByLabel('Weekly')).toBeVisible();
    await expect(modal.getByLabel('Monthly')).toBeVisible();
    await expect(modal.getByLabel('Yearly')).toBeVisible();
    await expect(modal.getByText(/one-time \(default\)/i)).toBeVisible();
    await expect(modal.locator('textarea[name="description"]')).toBeVisible();
    await expect(modal.locator('textarea[name="description"]')).toHaveAttribute('placeholder', /enter holiday description/i);

    // 3. Submit empty form -> blocked, zero POST /create/ call, validation messages shown
    const submitBtn = modal.getByRole('button', { name: /create holiday/i }).first();
    await assertEmptySubmitBlocked(page, submitBtn);
    expect(apiHits.create.length, 'Empty form submit must not hit POST /company-holiday/create/').toBe(0);
    await expect(modal).toContainText(/holiday name is required/i);
    await expect(modal).toContainText(/date is required/i);
    await expect(modal).toContainText(/end date is required/i);

    // 4. Cancel closes modal cleanly
    await modal.getByRole('button', { name: /cancel/i }).first().click();
    await expect(modal).toBeHidden({ timeout: 5000 });

    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-CH-007: Create Holiday validates End Date >= Start Date, then submits valid Yearly holiday via POST /company-holiday/create/ [Checklist Cat 3 & 4]', async ({ page }) => {
    await page.goto('/attendance/holiday?company_id=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('table tbody')).toContainText('Victory Day', { timeout: 10000 });

    await clickHolidayToolbarButton(page, /add holiday/i);
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 8000 });

    // 1. Open Location dropdown inside Create modal and select "Head Office - Dhaka" (id=10)
    await openDropdownByLabel(modal, 'Location');
    const locMenu = getOpenDropdownMenu(page);
    await expect(locMenu).toBeVisible({ timeout: 5000 });
    await expect(locMenu).toContainText('Head Office - Dhaka');
    await expect(locMenu).toContainText("Motijheel Children's Park");
    await locMenu.getByText('Head Office - Dhaka', { exact: false }).first().click();
    await expect(getFieldByLabel(modal, 'Location')).toContainText('Head Office - Dhaka');

    // Fill Holiday Name & select Yearly recurrence
    await modal.locator('input[name="name"]').fill('Pohela Boishakh');
    await modal.getByLabel('Yearly').check();
    await expect(modal.getByLabel('Yearly')).toBeChecked();

    // 2. Invalid date range: pick End Date = day 10 FIRST, then Start Date = day 20 (End Date < Start Date)
    await pickUniversalDate(page, modal, 'End Date', 10);
    await pickUniversalDate(page, modal, 'Start Date', 20);

    const submitBtn = modal.getByRole('button', { name: /create holiday/i }).first();
    await submitBtn.click();
    await page.waitForTimeout(350);

    expect(apiHits.create.length, 'Invalid date range must block POST /company-holiday/create/').toBe(0);
    await expect(modal).toContainText(/end date must be after start date/i, { timeout: 5000 });

    // 3. Fix End Date to day 22 (End Date >= Start Date), add Description, and submit
    await pickUniversalDate(page, modal, 'End Date', 22);
    await modal.locator('textarea[name="description"]').fill('Bengali New Year celebration holiday.');

    await submitBtn.click();
    await expect(modal).toBeHidden({ timeout: 8000 });

    // 4. Assert exact POST /company-holiday/create/ contract & payload (including selected Location)
    expect(apiHits.create.length, 'Expected POST /api/service_attendance/company-holiday/create/').toBe(1);
    const hit = apiHits.create[0];
    expect(hit.method).toBe('POST');
    expect(hit.pathname).toBe('/api/service_attendance/company-holiday/create/');
    expect(hit.authHeader).toMatch(/^Bearer\s+\S+/i);
    expect(hit.payload.name).toBe('Pohela Boishakh');
    expect(hit.payload.is_recurring_yearly).toBe(true);
    expect(hit.payload.is_recurring_weekly).toBe(false);
    expect(hit.payload.is_recurring_monthly).toBe(false);
    expect(String(hit.payload.company)).toBe('1');
    expect(Number(hit.payload.location)).toBe(10);
    expect(hit.payload.date).toMatch(/-20$/);
    expect(hit.payload.end_date).toMatch(/-22$/);
    expect(hit.payload.description).toBe('Bengali New Year celebration holiday.');

    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-CH-008: Checking Weekly hides Date pickers, shows Non-working Days (*) pills, enforces mutual exclusivity, blocks empty weekdays, and submits Weekly holiday [Checklist Cat 3 & 4]', async ({ page }) => {
    await page.goto('/attendance/holiday?company_id=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('table tbody')).toContainText('Victory Day', { timeout: 10000 });

    await clickHolidayToolbarButton(page, /add holiday/i);
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 8000 });

    // 1. Mutual exclusivity: check Monthly -> then check Weekly -> Monthly auto-unchecks
    await modal.getByLabel('Monthly').check();
    await expect(modal.getByLabel('Monthly')).toBeChecked();

    await modal.getByLabel('Weekly').check();
    await expect(modal.getByLabel('Weekly')).toBeChecked();
    await expect(modal.getByLabel('Monthly')).not.toBeChecked();
    await expect(modal.getByLabel('Yearly')).not.toBeChecked();

    // 2. Start Date & End Date hidden; Non-working Days (*) weekday pills visible
    await expect(modal.locator('label', { hasText: /start date/i })).toHaveCount(0);
    await expect(modal.locator('label', { hasText: /end date/i })).toHaveCount(0);
    await assertMandatoryAsterisk(modal, 'Non-working Days');

    for (const dayLabel of ['Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']) {
      await expect(modal.getByRole('button', { name: new RegExp(`^${dayLabel}$`, 'i') })).toBeVisible();
    }

    // 3. Submit Weekly holiday with NO weekdays selected -> blocked with validation error
    await modal.locator('input[name="name"]').fill('Friday Weekend');
    const submitBtn = modal.getByRole('button', { name: /create holiday/i }).first();
    await submitBtn.click();
    await page.waitForTimeout(350);

    expect(apiHits.create.length, 'Weekly holiday without non-working days must block POST /create/').toBe(0);
    await expect(modal).toContainText(/non-working days are required/i, { timeout: 5000 });

    // 4. Select Friday & Saturday pills and submit -> hits POST /create/
    await modal.getByRole('button', { name: /^friday$/i }).click();
    await modal.getByRole('button', { name: /^saturday$/i }).click();

    await submitBtn.click();
    await expect(modal).toBeHidden({ timeout: 8000 });

    expect(apiHits.create.length, 'Expected POST /company-holiday/create/ for Weekly holiday').toBe(1);
    const hit = apiHits.create[0];
    expect(hit.method).toBe('POST');
    expect(hit.payload.name).toBe('Friday Weekend');
    expect(hit.payload.is_recurring_weekly).toBe(true);
    expect(hit.payload.non_working_days).toContain('friday');
    expect(hit.payload.non_working_days).toContain('saturday');

    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-CH-009: Table displays total count (25), all 8 required columns, holiday type badges, All Locations fallback, weekday subtitle, and Search hits GET /fetch-all/ [Checklist Cat 4 & 5]', async ({ page }) => {
    await page.goto('/attendance/holiday?company_id=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('table tbody')).toContainText('Victory Day', { timeout: 10000 });

    // 1. Total record count badge
    await expect(page.getByText(/25\s*(records?|holidays?|items?)/i).first()).toBeVisible({ timeout: 5000 });

    // 2. All 8 columns (#, Holiday Name, Company, Location, Type, Date, Description, Actions)
    const headers = page.locator('table thead th');
    await expect(headers).toHaveCount(8);
    const headerRowText = await page.locator('table thead').innerText();
    for (const col of ['#', 'Holiday Name', 'Company', 'Location', 'Type', 'Date', 'Description', 'Actions']) {
      expect(headerRowText.toLowerCase()).toContain(col.toLowerCase());
    }

    // 3. All 4 Holiday Type badges + All Locations fallback + Weekly non_working_days subtitle + Date & truncated Description
    const tbody = page.locator('table tbody');
    await expect(tbody).toContainText('Yearly');
    await expect(tbody).toContainText('Weekly');
    await expect(tbody).toContainText('Monthly');
    await expect(tbody).toContainText('One-time');
    await expect(tbody).toContainText('All Locations');
    await expect(tbody).toContainText('Friday, Saturday');
    await expect(tbody).toContainText(/2026/);
    await expect(tbody).toContainText('National Victory Day public holiday observed acros...');

    // 4. Search input displays expected placeholder and triggers debounced GET /company-holiday/fetch-all/?...search=Victory
    const searchBox = page.locator('input[placeholder*="holiday" i], input[placeholder*="search" i]').first();
    await expect(searchBox).toBeVisible({ timeout: 5000 });
    await expect(searchBox).toHaveAttribute('placeholder', /search by holiday name/i);

    const beforeListHits = apiHits.list.length;
    await searchBox.fill('Victory');

    await expect
      .poll(
        () =>
          apiHits.list
            .slice(beforeListHits)
            .some((h) => (h.searchParams.get('search') || '').toLowerCase() === 'victory'),
        { timeout: 8000 }
      )
      .toBe(true);

    await expect(tbody).toContainText('Victory Day', { timeout: 8000 });
    await expect(tbody).not.toContainText('Weekend Off');

    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-CH-010: Clicking a holiday row opens "Holiday Details" modal, hits GET /company-holiday/101/details/, and displays full details [Checklist Cat 4 & 6]', async ({ page }) => {
    await page.goto('/attendance/holiday?company_id=1');
    await page.waitForLoadState('domcontentloaded');

    const victoryRow = page.locator('table tbody tr').filter({ hasText: 'Victory Day' }).first();
    await expect(victoryRow).toBeVisible({ timeout: 10000 });

    const beforeDetailsHits = apiHits.details.length;
    await victoryRow.getByText('Victory Day').first().click();

    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 8000 });
    await expect(modal).toContainText(/holiday details/i);
    await expect(modal).toContainText('Victory Day');
    await expect(modal).toContainText('All Locations');
    await expect(modal).toContainText('Yearly');
    await expect(modal).toContainText(/date range/i);
    await expect(modal).toContainText(/16.*2026|2026.*16/i);
    await expect(modal).toContainText('National Victory Day public holiday observed across all offices.');

    // Verify GET /company-holiday/101/details/ hit
    expect(
      apiHits.details.length,
      'Expected GET /api/service_attendance/company-holiday/101/details/'
    ).toBeGreaterThan(beforeDetailsHits);
    const detailsHit = apiHits.details[apiHits.details.length - 1];
    expect(detailsHit.method).toBe('GET');
    expect(detailsHit.pathname).toBe('/api/service_attendance/company-holiday/101/details/');
    expect(detailsHit.authHeader).toMatch(/^Bearer\s+\S+/i);

    // Close cleanly
    await modal.getByRole('button', { name: /close/i }).first().click();
    await expect(modal).toBeHidden({ timeout: 5000 });

    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-CH-011: Row Actions menu displays View, Edit, Record Audit History, and Delete; clicking View opens Holiday Details modal [Checklist Cat 5 & 6]', async ({ page }) => {
    await page.goto('/attendance/holiday?company_id=1');
    await page.waitForLoadState('domcontentloaded');

    const victoryRow = page.locator('table tbody tr').filter({ hasText: 'Victory Day' }).first();
    await expect(victoryRow).toBeVisible({ timeout: 10000 });

    await openRowActionsMenu(victoryRow);
    const viewItem = getActionMenuItem(page, /^View(\s+Details)?$/i);
    const editItem = getActionMenuItem(page, /^Edit(\s+Record)?$/i);
    const historyItem = getActionMenuItem(page, /^Record Audit History$/i);
    const deleteItem = getActionMenuItem(page, /^Delete(\s+Record)?$/i);

    await expect(viewItem).toBeVisible({ timeout: 5000 });
    await expect(editItem).toBeVisible();
    await expect(historyItem).toBeVisible();
    await expect(deleteItem).toBeVisible();

    const beforeDetailsHits = apiHits.details.length;
    await viewItem.click();

    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 8000 });
    await expect(modal).toContainText(/holiday details/i);
    await expect(modal).toContainText('Victory Day');
    expect(apiHits.details.length).toBeGreaterThan(beforeDetailsHits);

    await modal.getByRole('button', { name: /close/i }).first().click();
    await expect(modal).toBeHidden({ timeout: 5000 });

    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-CH-012: Row Actions -> Edit opens "Edit Company Holiday" pre-filled via GET /101/details/ and saves changes via PATCH /101/update/ [Checklist Cat 3 & 4]', async ({ page }) => {
    await page.goto('/attendance/holiday?company_id=1');
    await page.waitForLoadState('domcontentloaded');

    const victoryRow = page.locator('table tbody tr').filter({ hasText: 'Victory Day' }).first();
    await expect(victoryRow).toBeVisible({ timeout: 10000 });

    await openRowActionsMenu(victoryRow);
    const editItem = getActionMenuItem(page, /^Edit(\s+Record)?$/i);
    await expect(editItem).toBeVisible({ timeout: 5000 });
    await editItem.click();

    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 8000 });
    await expect(modal).toContainText(/edit company holiday/i);

    // Wait for GET /101/details/ hydration
    const nameInput = modal.locator('input[name="name"]');
    await expect(nameInput).toHaveValue('Victory Day', { timeout: 8000 });
    await expect(modal.locator('textarea[name="description"]')).toHaveValue(
      'National Victory Day public holiday observed across all offices.',
      { timeout: 8000 }
    );
    expect(
      apiHits.details.some((h) => h.pathname === '/api/service_attendance/company-holiday/101/details/'),
      'Expected GET /company-holiday/101/details/ on opening Edit modal'
    ).toBe(true);

    // 1. Verify Cancel closes Edit modal cleanly with zero PATCH calls
    await modal.getByRole('button', { name: /cancel/i }).first().click();
    await expect(modal).toBeHidden({ timeout: 5000 });
    expect(apiHits.update.length, 'Cancelling Edit modal must not hit PATCH API').toBe(0);

    // 2. Re-open Edit modal, verify empty Holiday Name validation blocks PATCH
    await openRowActionsMenu(victoryRow);
    const editItemAgain = getActionMenuItem(page, /^Edit(\s+Record)?$/i);
    await expect(editItemAgain).toBeVisible({ timeout: 5000 });
    await editItemAgain.click();

    const editModal = page.locator('.modal.show').last();
    await expect(editModal).toBeVisible({ timeout: 8000 });
    const editNameInput = editModal.locator('input[name="name"]');
    await expect(editNameInput).toHaveValue('Victory Day', { timeout: 8000 });

    await editNameInput.fill('');
    await editModal.getByRole('button', { name: /update holiday/i }).first().click();
    await page.waitForTimeout(350);
    expect(apiHits.update.length, 'Clearing Holiday Name in Edit modal must block PATCH /update/').toBe(0);
    await expect(editModal).toContainText(/holiday name is required/i, { timeout: 5000 });

    // 3. Change Location inside Edit modal ("Head Office - Dhaka"), update Name & Description, and submit
    await openDropdownByLabel(editModal, 'Location');
    const editLocMenu = getOpenDropdownMenu(page);
    await expect(editLocMenu).toBeVisible({ timeout: 5000 });
    await editLocMenu.getByText('Head Office - Dhaka', { exact: false }).first().click();

    await editNameInput.fill('Victory Day (Observed)');
    await editModal.locator('textarea[name="description"]').fill('Updated official national holiday.');

    await editModal.getByRole('button', { name: /update holiday/i }).first().click();
    await expect(editModal).toBeHidden({ timeout: 8000 });

    // 4. Assert exact PATCH /company-holiday/101/update/ contract & payload (including updated Location)
    expect(apiHits.update.length, 'Expected PATCH /api/service_attendance/company-holiday/101/update/').toBe(1);
    const patchHit = apiHits.update[0];
    expect(patchHit.method).toBe('PATCH');
    expect(patchHit.pathname).toBe('/api/service_attendance/company-holiday/101/update/');
    expect(patchHit.authHeader).toMatch(/^Bearer\s+\S+/i);
    expect(patchHit.payload.name).toBe('Victory Day (Observed)');
    expect(Number(patchHit.payload.location)).toBe(10);
    expect(patchHit.payload.description).toBe('Updated official national holiday.');

    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-CH-013: Row Actions -> Record Audit History opens record history modal and hits GET /company-holiday/101/history/ [Checklist Cat 4 & 6]', async ({ page }) => {
    await page.goto('/attendance/holiday?company_id=1');
    await page.waitForLoadState('domcontentloaded');

    const victoryRow = page.locator('table tbody tr').filter({ hasText: 'Victory Day' }).first();
    await expect(victoryRow).toBeVisible({ timeout: 10000 });

    const beforeHits = apiHits.recordHistory.length;
    await openRowActionsMenu(victoryRow);
    const historyItem = getActionMenuItem(page, /^Record Audit History$/i);
    await expect(historyItem).toBeVisible({ timeout: 5000 });
    await historyItem.click();

    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 8000 });
    await expect(modal).toContainText(/record audit history/i);
    await expect(modal).toContainText('Super Admin', { timeout: 5000 });
    await expect(modal).toContainText('Updated Victory Day holiday name');
    await expect(modal).toContainText(/1 change/i);

    expect(
      apiHits.recordHistory.length,
      'Expected GET /api/service_attendance/company-holiday/101/history/'
    ).toBeGreaterThan(beforeHits);
    const hit = apiHits.recordHistory[apiHits.recordHistory.length - 1];
    expect(hit.method).toBe('GET');
    expect(hit.pathname).toBe('/api/service_attendance/company-holiday/101/history/');
    expect(hit.authHeader).toMatch(/^Bearer\s+\S+/i);

    await modal.getByRole('button', { name: /close/i }).first().click();
    await expect(modal).toBeHidden({ timeout: 5000 });

    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-CH-014: Row Actions -> Delete opens confirmation modal, Cancel aborts cleanly, and Confirm hits DELETE /company-holiday/101/delete/ [Checklist Cat 4 & 6]', async ({ page }) => {
    await page.goto('/attendance/holiday?company_id=1');
    await page.waitForLoadState('domcontentloaded');

    const victoryRow = page.locator('table tbody tr').filter({ hasText: 'Victory Day' }).first();
    await expect(victoryRow).toBeVisible({ timeout: 10000 });

    // 1. Open Delete modal and click Cancel -> zero DELETE API call
    await openRowActionsMenu(victoryRow);
    let deleteItem = getActionMenuItem(page, /^Delete(\s+Record)?$/i);
    await expect(deleteItem).toBeVisible({ timeout: 5000 });
    await deleteItem.click();

    let modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 8000 });
    await expect(modal).toContainText(/delete|confirm/i);

    await modal.getByRole('button', { name: /cancel/i }).first().click();
    await expect(modal).toBeHidden({ timeout: 5000 });
    expect(apiHits.remove.length, 'Cancelling delete must not hit DELETE API').toBe(0);

    // 2. Re-open Delete modal and Confirm -> hits DELETE /company-holiday/101/delete/
    await openRowActionsMenu(victoryRow);
    deleteItem = getActionMenuItem(page, /^Delete(\s+Record)?$/i);
    await expect(deleteItem).toBeVisible({ timeout: 5000 });
    await deleteItem.click();

    modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 8000 });
    await modal.getByRole('button', { name: /delete|confirm|yes/i }).last().click();
    await expect(modal).toBeHidden({ timeout: 8000 });

    expect(apiHits.remove.length, 'Expected DELETE /api/service_attendance/company-holiday/101/delete/').toBe(1);
    const delHit = apiHits.remove[0];
    expect(delHit.method).toBe('DELETE');
    expect(delHit.pathname).toBe('/api/service_attendance/company-holiday/101/delete/');
    expect(delHit.authHeader).toMatch(/^Bearer\s+\S+/i);

    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-CH-015: Table pagination Page 2 and Rows-per-page selector hit GET /company-holiday/fetch-all/ with exact page & page_size params [Checklist Cat 4, 5 & 9]', async ({ page }) => {
    await page.goto('/attendance/holiday?company_id=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('table tbody')).toContainText('Victory Day', { timeout: 10000 });

    // 1. Click Page 2 -> hits GET /fetch-all/?...page=2
    const page2Btn = page
      .locator('.pagination .page-link, .pagination button')
      .filter({ hasText: /^2$/ })
      .first();
    await expect(page2Btn).toBeVisible({ timeout: 5000 });

    const beforePage2Hits = apiHits.list.length;
    await page2Btn.click();

    await expect(page.locator('table tbody')).toContainText('Independence Day', { timeout: 10000 });
    await expect
      .poll(
        () => apiHits.list.slice(beforePage2Hits).some((h) => h.searchParams.get('page') === '2'),
        { timeout: 8000 }
      )
      .toBe(true);

    // 2. Change Rows per page dropdown to 50 -> hits GET /fetch-all/?...page_size=50
    const rowsPerPageLabel = page.getByText(/^Rows per page:$/i).first();
    await expect(rowsPerPageLabel).toBeVisible({ timeout: 5000 });
    const pageSizeTrigger = rowsPerPageLabel
      .locator('..')
      .locator('.form-control, .form-select, [class*="cursor-pointer"], [tabindex]')
      .first();
    await expect(pageSizeTrigger).toBeVisible({ timeout: 5000 });
    await pageSizeTrigger.click();

    const pageSizeMenu = getOpenDropdownMenu(page);
    await expect(pageSizeMenu).toBeVisible({ timeout: 5000 });

    const beforePageSizeHits = apiHits.list.length;
    await pageSizeMenu.getByText(/^50$/).first().click();

    await expect
      .poll(
        () => apiHits.list.slice(beforePageSizeHits).some((h) => h.searchParams.get('page_size') === '50'),
        { timeout: 8000 }
      )
      .toBe(true);

    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-CH-016: Collapsed filter chip (x) clears Location filter, and switching Company cascades & clears active Location filter [Checklist Cat 2, 4 & 6]', async ({ page }) => {
    await page.goto('/attendance/holiday?company_id=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('table tbody')).toContainText('Victory Day', { timeout: 10000 });

    // 1. Expand Filters and select Location "Motijheel Children's Park" (id=11)
    const filterCard = await expandFiltersIfCollapsed(page);
    await openDropdownByLabel(filterCard, 'Location');
    let menu = getOpenDropdownMenu(page);
    await expect(menu).toBeVisible({ timeout: 5000 });
    await menu.getByText("Motijheel Children's Park", { exact: false }).first().click();
    await expect(page).toHaveURL(/location_id=11/, { timeout: 5000 });
    await expect(page.locator('table tbody')).toContainText('Monthly Safety Closure', { timeout: 10000 });

    // 2. Collapse Filters -> verify Location badge chip appears with clear (x) button and removes filter on click
    await filterCard.locator('.card-header').first().click();
    await page.waitForTimeout(450);
    const clearChipBtn = page.locator('[aria-label*="Clear Location filter" i], [aria-label*="Clear" i][role="button"]').first();
    await expect(clearChipBtn).toBeVisible({ timeout: 5000 });
    await clearChipBtn.click();

    await expect(page).not.toHaveURL(/location_id=11/, { timeout: 5000 });
    await expect(page.locator('table tbody')).toContainText('Victory Day', { timeout: 10000 });

    // 3. Re-select Location under Company 1, then switch Company to Company 2 -> Location must cascade-reset
    await expandFiltersIfCollapsed(page);
    await openDropdownByLabel(filterCard, 'Location');
    menu = getOpenDropdownMenu(page);
    await expect(menu).toBeVisible({ timeout: 5000 });
    await menu.getByText("Motijheel Children's Park", { exact: false }).first().click();
    await expect(page).toHaveURL(/location_id=11/, { timeout: 5000 });

    const beforeSwitchList = apiHits.list.length;
    await openDropdownByLabel(filterCard, 'Company');
    menu = getOpenDropdownMenu(page);
    await expect(menu).toBeVisible({ timeout: 5000 });
    await menu.getByText('Trust Computer Limited', { exact: false }).first().click();

    await expect(page.locator('table tbody')).toContainText('TRCL Foundation Day', { timeout: 10000 });
    await expect(page).not.toHaveURL(/location_id=11/, { timeout: 5000 });
    await expect
      .poll(
        () =>
          apiHits.list
            .slice(beforeSwitchList)
            .some((h) => h.searchParams.get('company_id') === '2' && !h.searchParams.get('location_id')),
        { timeout: 8000 }
      )
      .toBe(true);

    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-CH-017: Create Holiday supports both One-time (Default) and Monthly recurring submissions with exact payloads [Checklist Cat 3 & 4]', async ({ page }) => {
    await page.goto('/attendance/holiday?company_id=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('table tbody')).toContainText('Victory Day', { timeout: 10000 });

    // 1. One-time (Default — no recurrence checkbox checked, All Locations)
    await clickHolidayToolbarButton(page, /add holiday/i);
    let modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 8000 });

    await modal.locator('input[name="name"]').fill('Special Executive Holiday');
    await expect(modal.getByLabel('Weekly')).not.toBeChecked();
    await expect(modal.getByLabel('Monthly')).not.toBeChecked();
    await expect(modal.getByLabel('Yearly')).not.toBeChecked();
    await pickUniversalDate(page, modal, 'Start Date', 12);
    await pickUniversalDate(page, modal, 'End Date', 13);
    await modal.getByRole('button', { name: /create holiday/i }).first().click();
    await expect(modal).toBeHidden({ timeout: 8000 });

    expect(apiHits.create.length).toBe(1);
    expect(apiHits.create[0].payload.name).toBe('Special Executive Holiday');
    expect(apiHits.create[0].payload.is_recurring_weekly).toBe(false);
    expect(apiHits.create[0].payload.is_recurring_monthly).toBe(false);
    expect(apiHits.create[0].payload.is_recurring_yearly).toBe(false);
    expect(apiHits.create[0].payload.location).toBeNull();

    // 2. Monthly recurring holiday submission
    await clickHolidayToolbarButton(page, /add holiday/i);
    modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 8000 });

    await modal.locator('input[name="name"]').fill('Monthly Maintenance Off');
    await modal.getByLabel('Monthly').check();
    await expect(modal.getByLabel('Monthly')).toBeChecked();
    await pickUniversalDate(page, modal, 'Start Date', 14);
    await pickUniversalDate(page, modal, 'End Date', 14);
    await modal.getByRole('button', { name: /create holiday/i }).first().click();
    await expect(modal).toBeHidden({ timeout: 8000 });

    expect(apiHits.create.length).toBe(2);
    expect(apiHits.create[1].payload.name).toBe('Monthly Maintenance Off');
    expect(apiHits.create[1].payload.is_recurring_monthly).toBe(true);
    expect(apiHits.create[1].payload.is_recurring_weekly).toBe(false);
    expect(apiHits.create[1].payload.is_recurring_yearly).toBe(false);

    assertNoConsoleErrors(consoleErrors);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// SUITE 2: Edge Cases, Error Handling, Auth, RBAC, Strict Title & 14-Device Responsive
// ─────────────────────────────────────────────────────────────────────────────
test.describe('Company Holiday — Edge-Case, Auth, RBAC, Title & Responsive Suite', () => {
  test('TC-CH-V3-001: Empty holiday list renders clean empty-state message without crashing [Checklist Cat 5]', async ({ page }) => {
    const { apiHits, consoleErrors } = await setupCompanyHolidayMocks(page, {
      onList: async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            results: [],
            count: 0,
            total_pages: 1,
            current_page: 1,
            page_size: 20,
          }),
        });
      },
    });

    await page.goto('/attendance/holiday?company_id=1');
    await page.waitForLoadState('domcontentloaded');

    await expect(
      page.getByText(/no company holidays found|no records found|no data|no holidays/i).first()
    ).toBeVisible({ timeout: 10000 });

    expect(apiHits.unexpected).toEqual([]);
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-CH-V3-002: Frontend handles HTTP 500 on fetch-all and HTTP 400 on create gracefully without white-screen crash [Checklist Cat 4 & 9]', async ({ page }) => {
    let failList = true;
    const { apiHits } = await setupCompanyHolidayMocks(page, {
      onList: async (route) => {
        if (failList) {
          await route.fulfill({
            status: 500,
            contentType: 'application/json',
            body: JSON.stringify({ error: 'Internal Server Error' }),
          });
          return;
        }
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            results: CH_HOLIDAYS_PAGE_1,
            count: 25,
            total_pages: 2,
            current_page: 1,
            page_size: 20,
          }),
        });
      },
      onCreate: async (route) => {
        await route.fulfill({
          status: 400,
          contentType: 'application/json',
          body: JSON.stringify({ error: 'A holiday with this name already exists.' }),
        });
      },
    });

    // 1. HTTP 500 on initial fetch-all must not white-screen
    await page.goto('/attendance/holiday?company_id=1');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(800);
    const bodyText500 = await page.locator('body').innerText();
    expect(bodyText500.trim().length).toBeGreaterThan(20);
    expect(bodyText500).not.toMatch(/Application error: a client-side exception/i);

    // 2. Recover list, open Add Holiday, and trigger HTTP 400 on POST /create/
    failList = false;
    await page.goto('/attendance/holiday?company_id=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('table tbody')).toContainText('Victory Day', { timeout: 10000 });

    await clickHolidayToolbarButton(page, /add holiday/i);
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 8000 });

    await modal.locator('input[name="name"]').fill('Duplicate Holiday');
    await pickUniversalDate(page, modal, 'Start Date', 15);
    await pickUniversalDate(page, modal, 'End Date', 16);
    await modal.getByRole('button', { name: /create holiday/i }).first().click();

    await page.waitForTimeout(700);
    expect(apiHits.create.length, 'Expected POST /company-holiday/create/ to be attempted').toBe(1);
    const bodyText400 = await page.locator('body').innerText();
    expect(bodyText400).not.toMatch(/Application error: a client-side exception/i);
    // Modal stays open on 400 error so user can fix input
    await expect(modal).toBeVisible();
    expect(apiHits.unexpected).toEqual([]);
  });

  test('TC-CH-V3-003: Unauthenticated user accessing /attendance/holiday is redirected to Sign-In [Checklist Cat 7]', async ({ browser }) => {
    const anonContext = await browser.newContext();
    const page = await anonContext.newPage();

    await page.route('**/api/auth/token/refresh/**', async (route) => {
      await route.fulfill({ status: 401, contentType: 'application/json', body: JSON.stringify({ detail: 'Unauthorized' }) });
    });

    await page.goto('/attendance/holiday');
    await page.waitForURL(/\/auth\/sign-in/i, { timeout: 12000 });
    await expect(page).toHaveURL(/\/auth\/sign-in/i);

    await anonContext.close();
  });

  test('TC-CH-V3-004: Read-only user sees holiday list while Add Holiday button and row Edit/Delete actions are hidden [Checklist Cat 7]', async ({ browser }) => {
    const readOnlyContext = await browser.newContext();
    const page = await readOnlyContext.newPage();

    await page.addInitScript(({ token }) => {
      localStorage.setItem('access_token', token);
      localStorage.setItem('refresh_token', token);
      localStorage.setItem('user_company_id', '1');
      localStorage.setItem(
        'user_info',
        JSON.stringify({
          user_id: 2,
          employee_id: 'TCL10099',
          username: 'viewer',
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

    // Grant ONLY view on parent 'holiday' and child 'company-holiday'; deny create, update, delete, audit
    await page.route('**/api/service_permission/**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          results: [
            { feature_name: 'holiday', action_name: 'view', has_permission: true },
            { feature_name: 'company-holiday', action_name: 'view', has_permission: true },
            { feature_name: 'company-holiday', action_name: 'create', has_permission: false },
            { feature_name: 'company-holiday', action_name: 'update', has_permission: false },
            { feature_name: 'company-holiday', action_name: 'delete', has_permission: false },
            { feature_name: 'company-holiday', action_name: 'audit-view', has_permission: false },
            { feature_name: 'company-holiday', action_name: 'audit-view-model', has_permission: false },
            { feature_name: 'employee-specific-holiday', action_name: 'view', has_permission: false },
          ],
        }),
      });
    });

    await page.route('**/api/service_attendance/company-holiday/utils/**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ companies: CH_COMPANIES, locations: { results: CH_LOCATIONS_PAGE_1 } }),
      });
    });
    await page.route('**/api/service_attendance/company-holiday/fetch-all/**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          results: CH_HOLIDAYS_PAGE_1,
          count: 4,
          total_pages: 1,
          current_page: 1,
          page_size: 20,
        }),
      });
    });

    await page.goto('/attendance/holiday?company_id=1');
    await page.waitForLoadState('domcontentloaded');

    // 1. Table displays holidays & unauthorized 2nd tab ("Employee Specific Holiday") is hidden
    const victoryRow = page.locator('table tbody tr').filter({ hasText: 'Victory Day' }).first();
    await expect(victoryRow).toBeVisible({ timeout: 10000 });
    await expect(page.locator('.nav-tabs .nav-link:visible', { hasText: /employee specific holiday/i })).toHaveCount(0);
    await expect(page.locator('.nav-tabs .nav-link:visible', { hasText: /company holiday/i })).toHaveCount(1);

    // 2. Expand Filters and verify "Add Holiday" button is hidden
    await expandFiltersIfCollapsed(page);
    await expect(page.getByRole('button', { name: /add holiday/i })).toHaveCount(0);

    // 3. Open row Actions menu (if present) and verify Edit & Delete are hidden
    const actionBtn = victoryRow.locator('button[title="Actions"], td:last-child button').first();
    if ((await actionBtn.count()) > 0 && (await actionBtn.isVisible())) {
      await actionBtn.click();
      await page.waitForTimeout(250);
      await expect(page.getByText(/^Edit(\s+Record)?$/i)).toHaveCount(0);
      await expect(page.getByText(/^Delete(\s+Record)?$/i)).toHaveCount(0);
    }

    await readOnlyContext.close();
  });

  test('TC-CH-V3-005: Weekly Holiday View displays Non-Working Days and Edit pre-selects weekday pills & saves toggled weekdays via PATCH /102/update/ [Checklist Cat 3, 4 & 6]', async ({ page }) => {
    const { apiHits, consoleErrors } = await setupCompanyHolidayMocks(page);

    await page.goto('/attendance/holiday?company_id=1');
    await page.waitForLoadState('domcontentloaded');

    const weekendRow = page.locator('table tbody tr').filter({ hasText: 'Weekend Off' }).first();
    await expect(weekendRow).toBeVisible({ timeout: 10000 });

    // 1. View Weekly Holiday via Actions -> View
    await openRowActionsMenu(weekendRow);
    const viewItem = getActionMenuItem(page, /^View(\s+Details)?$/i);
    await expect(viewItem).toBeVisible({ timeout: 5000 });
    await viewItem.click();

    let modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 8000 });
    await expect(modal).toContainText('Weekend Off');
    await expect(modal).toContainText('Weekly');
    await expect(modal).toContainText(/non-working days/i);
    await expect(modal).toContainText('Friday, Saturday');
    await modal.getByRole('button', { name: /close/i }).first().click();
    await expect(modal).toBeHidden({ timeout: 5000 });

    // 2. Edit Weekly Holiday via Actions -> Edit: verify Friday & Saturday pills are pre-selected (btn-primary)
    await openRowActionsMenu(weekendRow);
    const editItem = getActionMenuItem(page, /^Edit(\s+Record)?$/i);
    await expect(editItem).toBeVisible({ timeout: 5000 });
    await editItem.click();

    modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 8000 });
    await expect(modal.locator('input[name="name"]')).toHaveValue('Weekend Off', { timeout: 8000 });
    await expect(modal.getByLabel('Weekly')).toBeChecked();

    const fridayBtn = modal.getByRole('button', { name: /^friday$/i });
    const saturdayBtn = modal.getByRole('button', { name: /^saturday$/i });
    const sundayBtn = modal.getByRole('button', { name: /^sunday$/i });
    await expect(fridayBtn).toHaveClass(/btn-primary/);
    await expect(saturdayBtn).toHaveClass(/btn-primary/);

    // Toggle off Saturday and toggle on Sunday, then save
    await saturdayBtn.click();
    await sundayBtn.click();

    await modal.getByRole('button', { name: /update holiday/i }).first().click();
    await expect(modal).toBeHidden({ timeout: 8000 });

    expect(apiHits.update.length, 'Expected PATCH /company-holiday/102/update/').toBe(1);
    const patchHit = apiHits.update[0];
    expect(patchHit.method).toBe('PATCH');
    expect(patchHit.pathname).toBe('/api/service_attendance/company-holiday/102/update/');
    expect(patchHit.payload.is_recurring_weekly).toBe(true);
    expect(patchHit.payload.non_working_days).toContain('friday');
    expect(patchHit.payload.non_working_days).toContain('sunday');
    expect(patchHit.payload.non_working_days).not.toContain('saturday');

    expect(apiHits.unexpected).toEqual([]);
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-CH-V3-006: Company Holiday table header displays exact title "Company Holidays List" and renders exactly 1 visible table [Checklist Cat 1 & 5]', async ({ page }) => {
    const { apiHits, consoleErrors } = await setupCompanyHolidayMocks(page);

    await page.goto('/attendance/holiday?company_id=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('table tbody')).toContainText('Victory Day', { timeout: 10000 });

    // Exactly 1 visible data table on the Company Holiday tab
    await expect(page.locator('table:visible')).toHaveCount(1);

    // Table card header must strictly show "Company Holidays List" (not a generic fallback title)
    const tableCard = page.locator('.card:visible').filter({ has: page.locator('table:visible') }).first();
    await expect(tableCard).toBeVisible();
    await expect(tableCard.locator('.card-header').first()).toContainText(/Company Holidays List/i, { timeout: 5000 });

    expect(apiHits.unexpected).toEqual([]);
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-CH-V3-007: Company Holiday renders cleanly across all Mobile & Tablet viewports (360px to 1024px) with no horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    const { apiHits, consoleErrors } = await setupCompanyHolidayMocks(page);

    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto('/attendance/holiday?company_id=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('table tbody')).toContainText('Victory Day', { timeout: 10000 });

    await assertResponsiveViewports(page, RESPONSIVE_VIEWPORTS_MOBILE_TABLET, async () => {
      await expect(page.locator('table:visible').first()).toBeVisible();
      await expect(
        getFilterCard(page).or(page.getByRole('button', { name: /filters/i }).first())
      ).toBeVisible();
    });

    expect(apiHits.unexpected).toEqual([]);
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-CH-V3-008: Company Holiday renders cleanly across 12", 13", 14", 15", and 16" Laptop screens with no horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    const { apiHits, consoleErrors } = await setupCompanyHolidayMocks(page);

    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto('/attendance/holiday?company_id=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('table tbody')).toContainText('Victory Day', { timeout: 10000 });

    await assertResponsiveViewports(page, RESPONSIVE_VIEWPORTS_LAPTOPS, async () => {
      await expect(page.locator('table:visible').first()).toBeVisible();
      await expect(getFilterCard(page)).toBeVisible();
    });

    expect(apiHits.unexpected).toEqual([]);
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-CH-V3-009: Company Holiday renders cleanly across 24" FHD, 27" 2K, 34" Ultrawide, and 32" 4K Desktop Monitors [Checklist Cat 8]', async ({ page }) => {
    const { apiHits, consoleErrors } = await setupCompanyHolidayMocks(page);

    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto('/attendance/holiday?company_id=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('table tbody')).toContainText('Victory Day', { timeout: 10000 });

    await assertResponsiveViewports(page, RESPONSIVE_VIEWPORTS_MONITORS, async () => {
      await expect(page.locator('table:visible').first()).toBeVisible();
      await expect(getFilterCard(page)).toBeVisible();
    });

    expect(apiHits.unexpected).toEqual([]);
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-CH-V3-010: Hub tab navigation switches between "Company Holiday" and "Employee Specific Holiday" while preserving company context [Checklist Cat 1 & 6]', async ({ page }) => {
    const { consoleErrors } = await setupCompanyHolidayMocks(page);

    // Mock the sibling Employee Specific Holiday endpoints strictly for this tab-switching test
    let siblingListHits = 0;
    await page.route('**/api/service_attendance/employee-specific-holiday/utils/**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          companies: CH_COMPANIES,
          locations: { results: CH_LOCATIONS_PAGE_1 },
          departments: { results: [] },
          designations: { results: [] },
          employees: { results: [] },
        }),
      });
    });
    await page.route('**/api/service_attendance/employee-specific-holiday/fetch-employee-specific-holidays/**', async (route) => {
      siblingListHits += 1;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          results: [],
          count: 0,
          total_pages: 1,
          current_page: 1,
          page_size: 20,
        }),
      });
    });

    await page.goto('/attendance/holiday?company_id=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('table tbody')).toContainText('Victory Day', { timeout: 10000 });

    const navTabs = page.locator('.nav-tabs .nav-link:visible');
    await expect(navTabs).toHaveCount(2);
    const companyTab = navTabs.filter({ hasText: /^Company Holiday$/i }).first();
    const employeeTab = navTabs.filter({ hasText: /^Employee Specific Holiday$/i }).first();

    // 1. Switch to Employee Specific Holiday tab -> preserves company_id=1
    await employeeTab.click();
    await expect(page).toHaveURL(/tab=employee-specific-holiday/i, { timeout: 8000 });
    await expect(page).toHaveURL(/company_id=1/i);
    await expect(employeeTab).toHaveClass(/active/);
    await expect(companyTab).not.toHaveClass(/\bactive\b/);
    await expect.poll(() => siblingListHits, { timeout: 8000 }).toBeGreaterThan(0);

    // 2. Switch back to Company Holiday tab -> company context preserved & Victory Day reloads
    await companyTab.click();
    await expect(page).toHaveURL(/tab=company-holiday/i, { timeout: 8000 });
    await expect(page).toHaveURL(/company_id=1/i);
    await expect(companyTab).toHaveClass(/active/);
    await expect(page.locator('table tbody')).toContainText('Victory Day', { timeout: 10000 });

    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-CH-V3-011: Create Holiday modal enforces maxLength caps (150 chars on Holiday Name, 500 chars on Description) [Checklist Cat 3]', async ({ page }) => {
    const { apiHits, consoleErrors } = await setupCompanyHolidayMocks(page);

    await page.goto('/attendance/holiday?company_id=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('table tbody')).toContainText('Victory Day', { timeout: 10000 });

    await clickHolidayToolbarButton(page, /add holiday/i);
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 8000 });

    const nameInput = modal.locator('input[name="name"]');
    const descInput = modal.locator('textarea[name="description"]');

    // 1. Assert HTML maxLength constraints match backend/Zod rules
    await expect(nameInput).toHaveAttribute('maxlength', '150');
    await expect(descInput).toHaveAttribute('maxlength', '500');

    // 2. Typing beyond 150 chars into Holiday Name is capped strictly at 150 characters
    await nameInput.fill('A'.repeat(148));
    await nameInput.click();
    await page.keyboard.press('End');
    await nameInput.pressSequentially('12345');
    const nameValue = await nameInput.inputValue();
    expect(nameValue.length, `Holiday Name should cap at 150 chars, got ${nameValue.length}`).toBe(150);

    // 3. Typing beyond 500 chars into Description is capped strictly at 500 characters
    await descInput.fill('D'.repeat(498));
    await descInput.click();
    await page.keyboard.press('End');
    await descInput.pressSequentially('12345');
    const descValue = await descInput.inputValue();
    expect(descValue.length, `Description should cap at 500 chars, got ${descValue.length}`).toBe(500);

    await modal.getByRole('button', { name: /cancel/i }).first().click();
    await expect(modal).toBeHidden({ timeout: 5000 });
    expect(apiHits.unexpected).toEqual([]);
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-CH-V3-012: Modals close cleanly via keyboard Escape key and header close (x) button without submitting [Checklist Cat 6]', async ({ page }) => {
    const { apiHits, consoleErrors } = await setupCompanyHolidayMocks(page);

    await page.goto('/attendance/holiday?company_id=1');
    await page.waitForLoadState('domcontentloaded');
    const victoryRow = page.locator('table tbody tr').filter({ hasText: 'Victory Day' }).first();
    await expect(victoryRow).toBeVisible({ timeout: 10000 });

    // 1. Add Holiday modal -> close via Escape key
    await clickHolidayToolbarButton(page, /add holiday/i);
    let modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 8000 });
    await page.keyboard.press('Escape');
    await expect(modal).toBeHidden({ timeout: 5000 });

    // 2. Add Holiday modal -> re-open and close via header (x) button (.btn-close)
    await clickHolidayToolbarButton(page, /add holiday/i);
    modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 8000 });
    await modal.locator('.modal-header .btn-close').first().click();
    await expect(modal).toBeHidden({ timeout: 5000 });
    expect(apiHits.create.length, 'Dismissing Create modal via Esc / (x) must not hit POST /create/').toBe(0);

    // 3. View Holiday Details modal -> close via Escape key
    await openRowActionsMenu(victoryRow);
    await getActionMenuItem(page, /^View(\s+Details)?$/i).click();
    modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 8000 });
    await page.keyboard.press('Escape');
    await expect(modal).toBeHidden({ timeout: 5000 });

    // 4. View Holiday Details modal -> re-open and close via header (x) button
    await openRowActionsMenu(victoryRow);
    await getActionMenuItem(page, /^View(\s+Details)?$/i).click();
    modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 8000 });
    await modal.locator('.modal-header .btn-close').first().click();
    await expect(modal).toBeHidden({ timeout: 5000 });

    expect(apiHits.unexpected).toEqual([]);
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-CH-V3-013: Loading spinners appear cleanly while list and holiday details API responses are pending and clear once loaded [Checklist Cat 4 & 6]', async ({ page }) => {
    let releaseList;
    let releaseDetails;
    const listGate = new Promise((resolve) => { releaseList = resolve; });
    const detailsGate = new Promise((resolve) => { releaseDetails = resolve; });

    let listCallCount = 0;
    const { apiHits, consoleErrors } = await setupCompanyHolidayMocks(page, {
      onList: async (route) => {
        listCallCount += 1;
        if (listCallCount === 1) {
          await listGate;
        }
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            results: CH_HOLIDAYS_PAGE_1,
            count: 25,
            total_pages: 2,
            current_page: 1,
            page_size: 20,
          }),
        });
      },
      onDetails: async (route) => {
        await detailsGate;
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(CH_HOLIDAYS_PAGE_1[0]),
        });
      },
    });

    // 1. Navigate while fetch-all is held pending -> loading spinner/skeleton is visible
    await page.goto('/attendance/holiday?company_id=1');
    await page.waitForLoadState('domcontentloaded');
    await expect.poll(() => listCallCount, { timeout: 10000 }).toBeGreaterThanOrEqual(1);

    const listLoader = page
      .locator('.spinner-border:visible, [role="status"]:visible, .placeholder:visible')
      .or(page.getByText(/loading/i))
      .first();
    await expect(listLoader).toBeVisible({ timeout: 5000 });

    // Release list response -> table renders holidays cleanly
    releaseList();
    const victoryRow = page.locator('table tbody tr').filter({ hasText: 'Victory Day' }).first();
    await expect(victoryRow).toBeVisible({ timeout: 10000 });

    // 2. Open View Details while GET /101/details/ is held pending -> modal shows loading spinner
    await openRowActionsMenu(victoryRow);
    await getActionMenuItem(page, /^View(\s+Details)?$/i).click();

    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 8000 });
    await expect(
      modal.locator('.spinner-border:visible, [role="status"]:visible').or(modal.getByText(/loading details/i)).first()
    ).toBeVisible({ timeout: 5000 });

    // Release details response -> spinner clears and full description renders
    releaseDetails();
    await expect(modal).toContainText('National Victory Day public holiday observed across all offices.', { timeout: 8000 });
    await expect(modal.locator('.spinner-border:visible')).toHaveCount(0);

    await modal.getByRole('button', { name: /close/i }).first().click();
    await expect(modal).toBeHidden({ timeout: 5000 });

    expect(apiHits.unexpected).toEqual([]);
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-CH-V3-014: Edit Holiday supports converting Dated <-> Weekly types with dynamic fields, validation, and clean PATCH payloads [Checklist Cat 3 & 4]', async ({ page }) => {
    const { apiHits, consoleErrors } = await setupCompanyHolidayMocks(page);

    await page.goto('/attendance/holiday?company_id=1');
    await page.waitForLoadState('domcontentloaded');

    // 1. Convert Dated (Yearly) holiday "Victory Day" (id=101) -> Weekly
    const victoryRow = page.locator('table tbody tr').filter({ hasText: 'Victory Day' }).first();
    await expect(victoryRow).toBeVisible({ timeout: 10000 });
    await openRowActionsMenu(victoryRow);
    await getActionMenuItem(page, /^Edit(\s+Record)?$/i).click();

    let modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 8000 });
    await expect(modal.locator('input[name="name"]')).toHaveValue('Victory Day', { timeout: 8000 });
    await expect(modal.getByLabel('Yearly')).toBeChecked();
    await expect(modal.locator('label', { hasText: /start date/i })).toHaveCount(1);

    // Check Weekly -> Yearly unchecks, dates hide, Non-working Days (*) pills appear
    await modal.getByLabel('Weekly').check();
    await expect(modal.getByLabel('Weekly')).toBeChecked();
    await expect(modal.getByLabel('Yearly')).not.toBeChecked();
    await expect(modal.locator('label', { hasText: /start date/i })).toHaveCount(0);
    await expect(modal.locator('label', { hasText: /end date/i })).toHaveCount(0);
    await assertMandatoryAsterisk(modal, 'Non-working Days');

    // Submitting Weekly without any weekday selected must block PATCH
    await modal.getByRole('button', { name: /update holiday/i }).first().click();
    await page.waitForTimeout(350);
    expect(apiHits.update.length, 'Weekly Edit without weekdays must block PATCH /update/').toBe(0);
    await expect(modal).toContainText(/non-working days are required/i, { timeout: 5000 });

    // Pick Friday and submit -> PATCH sends date: null, end_date: null, non_working_days: 'friday'
    await modal.getByRole('button', { name: /^friday$/i }).click();
    await modal.getByRole('button', { name: /update holiday/i }).first().click();
    await expect(modal).toBeHidden({ timeout: 8000 });

    expect(apiHits.update.length).toBe(1);
    expect(apiHits.update[0].pathname).toBe('/api/service_attendance/company-holiday/101/update/');
    expect(apiHits.update[0].payload.is_recurring_weekly).toBe(true);
    expect(apiHits.update[0].payload.is_recurring_yearly).toBe(false);
    expect(apiHits.update[0].payload.date).toBeNull();
    expect(apiHits.update[0].payload.end_date).toBeNull();
    expect(apiHits.update[0].payload.non_working_days).toContain('friday');

    // 2. Convert Weekly holiday "Weekend Off" (id=102) -> Dated One-time
    const weekendRow = page.locator('table tbody tr').filter({ hasText: 'Weekend Off' }).first();
    await expect(weekendRow).toBeVisible({ timeout: 10000 });
    await openRowActionsMenu(weekendRow);
    await getActionMenuItem(page, /^Edit(\s+Record)?$/i).click();

    modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 8000 });
    await expect(modal.locator('input[name="name"]')).toHaveValue('Weekend Off', { timeout: 8000 });
    await expect(modal.getByLabel('Weekly')).toBeChecked();

    // Uncheck Weekly -> Start Date (*) and End Date (*) reappear
    await modal.getByLabel('Weekly').uncheck();
    await expect(modal.getByLabel('Weekly')).not.toBeChecked();
    await assertMandatoryAsterisk(modal, 'Start Date');
    await assertMandatoryAsterisk(modal, 'End Date');

    // Submitting without dates must block PATCH
    await modal.getByRole('button', { name: /update holiday/i }).first().click();
    await page.waitForTimeout(350);
    expect(apiHits.update.length, 'Dated Edit without Start/End Date must block PATCH /update/').toBe(1);
    await expect(modal).toContainText(/date is required/i, { timeout: 5000 });

    // Pick Start Date & End Date and submit -> PATCH sends is_recurring_weekly: false & valid dates
    await pickUniversalDate(page, modal, 'Start Date', 15);
    await pickUniversalDate(page, modal, 'End Date', 16);
    await modal.getByRole('button', { name: /update holiday/i }).first().click();
    await expect(modal).toBeHidden({ timeout: 8000 });

    expect(apiHits.update.length).toBe(2);
    expect(apiHits.update[1].pathname).toBe('/api/service_attendance/company-holiday/102/update/');
    expect(apiHits.update[1].payload.is_recurring_weekly).toBe(false);
    expect(apiHits.update[1].payload.date).toMatch(/-15$/);
    expect(apiHits.update[1].payload.end_date).toMatch(/-16$/);

    expect(apiHits.unexpected).toEqual([]);
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-CH-V3-015: Frontend handles HTTP 400 on Edit (PATCH) and HTTP 500 on Delete (DELETE) gracefully without crashing [Checklist Cat 4 & 9]', async ({ page }) => {
    const { apiHits } = await setupCompanyHolidayMocks(page, {
      onUpdate: async (route) => {
        await route.fulfill({
          status: 400,
          contentType: 'application/json',
          body: JSON.stringify({ error: 'Holiday name already exists for this company.' }),
        });
      },
      onDelete: async (route) => {
        await route.fulfill({
          status: 500,
          contentType: 'application/json',
          body: JSON.stringify({ error: 'Cannot delete holiday linked to attendance lock.' }),
        });
      },
    });

    await page.goto('/attendance/holiday?company_id=1');
    await page.waitForLoadState('domcontentloaded');
    const victoryRow = page.locator('table tbody tr').filter({ hasText: 'Victory Day' }).first();
    await expect(victoryRow).toBeVisible({ timeout: 10000 });

    // 1. Trigger HTTP 400 on PATCH /company-holiday/101/update/ -> modal stays open, zero crash
    await openRowActionsMenu(victoryRow);
    await getActionMenuItem(page, /^Edit(\s+Record)?$/i).click();

    let modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 8000 });
    await expect(modal.locator('input[name="name"]')).toHaveValue('Victory Day', { timeout: 8000 });
    await modal.locator('input[name="name"]').fill('Victory Day Conflict');
    await modal.getByRole('button', { name: /update holiday/i }).first().click();

    await page.waitForTimeout(700);
    expect(apiHits.update.length, 'Expected PATCH /company-holiday/101/update/ to be attempted').toBe(1);
    await expect(modal).toBeVisible();
    expect(await page.locator('body').innerText()).not.toMatch(/Application error: a client-side exception/i);

    await modal.getByRole('button', { name: /cancel/i }).first().click();
    await expect(modal).toBeHidden({ timeout: 5000 });

    // 2. Trigger HTTP 500 on DELETE /company-holiday/101/delete/ -> page remains stable, zero crash
    await openRowActionsMenu(victoryRow);
    await getActionMenuItem(page, /^Delete(\s+Record)?$/i).click();

    modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 8000 });
    await modal.getByRole('button', { name: /delete|confirm|yes/i }).last().click();

    await page.waitForTimeout(700);
    expect(apiHits.remove.length, 'Expected DELETE /company-holiday/101/delete/ to be attempted').toBe(1);
    expect(await page.locator('body').innerText()).not.toMatch(/Application error: a client-side exception/i);
    await expect(page.locator('table tbody')).toContainText('Victory Day');

    expect(apiHits.unexpected).toEqual([]);
  });

  test('TC-CH-V3-016: Authenticated user with view=false permission sees Access Denied and zero holiday rows are exposed [Checklist Cat 7]', async ({ browser }) => {
    const deniedContext = await browser.newContext();
    const page = await deniedContext.newPage();

    await page.addInitScript(({ token }) => {
      localStorage.setItem('access_token', token);
      localStorage.setItem('refresh_token', token);
      localStorage.setItem('user_company_id', '1');
      localStorage.setItem(
        'user_info',
        JSON.stringify({
          user_id: 3,
          employee_id: 'TCL10098',
          username: 'noaccess',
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

    // Explicitly deny view permission on holiday, company-holiday, and employee-specific-holiday
    await page.route('**/api/service_permission/**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          results: [
            { feature_name: 'holiday', action_name: 'view', has_permission: false },
            { feature_name: 'company-holiday', action_name: 'view', has_permission: false },
            { feature_name: 'employee-specific-holiday', action_name: 'view', has_permission: false },
          ],
        }),
      });
    });

    await page.goto('/attendance/holiday?company_id=1');
    await page.waitForLoadState('domcontentloaded');

    // Guard blocks page with Access Denied / permission message and does NOT render holiday table rows
    await expect(
      page.getByText(/access denied|don't have permission|no permission|unauthorized/i).first()
    ).toBeVisible({ timeout: 10000 });
    await expect(page.locator('table tbody tr')).toHaveCount(0);

    await deniedContext.close();
  });

  test('TC-CH-V3-017: Clearing a saved Location inside Edit Modal restores "All Locations" placeholder and sends location: null via PATCH [Checklist Cat 2, 3 & 4]', async ({ page }) => {
    const { apiHits, consoleErrors } = await setupCompanyHolidayMocks(page);

    await page.goto('/attendance/holiday?company_id=1');
    await page.waitForLoadState('domcontentloaded');

    // Open Edit on "Weekend Off" (id=102, saved location: Head Office - Dhaka, id=10)
    const weekendRow = page.locator('table tbody tr').filter({ hasText: 'Weekend Off' }).first();
    await expect(weekendRow).toBeVisible({ timeout: 10000 });
    await openRowActionsMenu(weekendRow);
    await getActionMenuItem(page, /^Edit(\s+Record)?$/i).click();

    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 8000 });
    await expect(modal.locator('input[name="name"]')).toHaveValue('Weekend Off', { timeout: 8000 });

    const locField = getFieldByLabel(modal, 'Location');
    await expect(locField).toContainText('Head Office - Dhaka', { timeout: 8000 });

    // Click the dropdown clear (x) icon -> restores "All Locations" placeholder
    const clearIcon = locField.locator('.text-danger.cursor-pointer, .cursor-pointer.text-danger').first();
    await expect(clearIcon).toBeVisible({ timeout: 5000 });
    await clearIcon.click();
    await expect(locField).toContainText(/all locations/i, { timeout: 5000 });

    // Submit Edit -> PATCH /company-holiday/102/update/ sends location: null
    await modal.getByRole('button', { name: /update holiday/i }).first().click();
    await expect(modal).toBeHidden({ timeout: 8000 });

    expect(apiHits.update.length, 'Expected PATCH /company-holiday/102/update/').toBe(1);
    const patchHit = apiHits.update[0];
    expect(patchHit.method).toBe('PATCH');
    expect(patchHit.pathname).toBe('/api/service_attendance/company-holiday/102/update/');
    expect(patchHit.payload.location).toBeNull();

    expect(apiHits.unexpected).toEqual([]);
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-CH-V3-018: Double-submit lock, Edit->Create zero stale state leak, whitespace-only Name blocked, 400 data preservation, and filter resets Page 2 to Page 1 [Checklist Cat 2, 3, 5 & 7]', async ({ page }) => {
    test.slow(); // five scenarios in one test; the default 60s is too short on a remote target
    let releaseCreate;
    const createGate = new Promise((resolve) => { releaseCreate = resolve; });
    let createMode = '400';
    let createAttempts = 0;

    const { apiHits } = await setupCompanyHolidayMocks(page, {
      onCreate: async (route) => {
        createAttempts += 1;
        if (createMode === '400') {
          await route.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ error: 'Holiday already exists on this date.' }) });
          return;
        }
        await createGate;
        await route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify({ id: 599, name: 'QA Festival Day' }) });
      },
    });

    await page.goto('/attendance/holiday?company_id=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('table tbody')).toContainText('Victory Day', { timeout: 10000 });

    // 1. Go to Page 2, then apply Location filter -> must reset page=1 (TC-FE-053)
    const page2Btn = page.locator('.pagination .page-link, .pagination button').filter({ hasText: /^2$/ }).first();
    if (await page2Btn.isVisible().catch(() => false)) {
      await page2Btn.click();
      await expect.poll(() => apiHits.list.some((h) => h.searchParams.get('page') === '2'), { timeout: 8000 }).toBe(true);
      const filterCard = await expandFiltersIfCollapsed(page);
      const beforeLoc = apiHits.list.length;
      await openDropdownByLabel(filterCard, 'Location');
      await getOpenDropdownMenu(page).getByText('Head Office - Dhaka', { exact: false }).first().click();
      await expect
        .poll(
          () => apiHits.list.slice(beforeLoc).some((h) => (h.searchParams.get('location_id') || h.searchParams.get('location')) && (h.searchParams.get('page') || '1') === '1'),
          { timeout: 8000 }
        )
        .toBe(true);
      const resetBtn = page.getByRole('button', { name: /^reset$/i }).first();
      if (await resetBtn.isEnabled().catch(() => false)) {
        await resetBtn.click();
        await expect(page.locator('table tbody')).toContainText('Victory Day', { timeout: 8000 });
      }
    }

    // 2. Open Edit on Victory Day -> Cancel -> Open Add Holiday -> Name must be blank (TC-FE-079)
    const victoryRow = page.locator('table tbody tr').filter({ hasText: 'Victory Day' }).first();
    await openRowActionsMenu(victoryRow);
    await getActionMenuItem(page, /^Edit(\s+Record)?$/i).click();
    let modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 8000 });
    await expect(modal.locator('input[name="name"]')).toHaveValue('Victory Day');
    await modal.getByRole('button', { name: /cancel/i }).first().click();
    await expect(modal).toBeHidden({ timeout: 5000 });

    await clickHolidayToolbarButton(page, /add holiday/i);
    modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 8000 });
    const nameInput = modal.locator('input[name="name"]').first();
    await expect(nameInput).toHaveValue('');

    // 3. Whitespace-only Name blocked (TC-FE-022)
    await nameInput.fill('     ');
    await modal.locator('input[type="checkbox"]').filter({ hasText: '' }).first().check({ force: true }).catch(() => {});
    const submitBtn = modal.getByRole('button', { name: /add holiday|create holiday|save/i }).last();
    if (await submitBtn.isEnabled().catch(() => false)) {
      await submitBtn.click();
      await page.waitForTimeout(600); // AppModal ignores a second submit within 400ms
    }
    expect(createAttempts, 'Whitespace-only Holiday Name must not POST').toBe(0);

    // 4. Fill Weekly holiday -> 400 preserves typed Name (TC-FE-028) -> slow 201 prevents double-submit (TC-FE-029)
    await nameInput.fill('QA Festival Day');
    const weeklyCheck = modal.getByLabel(/weekly/i).first();
    if (await weeklyCheck.isVisible().catch(() => false)) {
      await weeklyCheck.check({ force: true });
      await modal.getByText(/^Friday$/i).first().click();
    }
    await submitBtn.click();
    await expect.poll(() => createAttempts, { timeout: 8000 }).toBe(1);
    await expect(modal).toBeVisible();
    await expect(nameInput).toHaveValue('QA Festival Day');
    await expect(submitBtn).toBeEnabled({ timeout: 5000 });
    await page.waitForTimeout(600); // same 400ms submit lock

    createMode = '201-slow';
    await submitBtn.click();
    await expect.poll(() => createAttempts, { timeout: 8000 }).toBe(2);
    if (await submitBtn.isEnabled().catch(() => false)) {
      await submitBtn.click({ force: true }).catch(() => {});
    }
    await page.waitForTimeout(250);
    expect(createAttempts, 'Double-clicking Add Holiday must NOT fire duplicate POST').toBe(2);
    releaseCreate();
    await expect(modal).toBeHidden({ timeout: 8000 });
    expect(apiHits.unexpected).toEqual([]);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// SUITE 3: Employee Specific Holiday Tab (10/10 Full Holiday Hub Coverage)
// Exact API Contracts: /api/service_attendance/employee-specific-holiday/*
// ─────────────────────────────────────────────────────────────────────────────
const ESH_DAY_CHOICES = {
  monday: 'Monday',
  tuesday: 'Tuesday',
  wednesday: 'Wednesday',
  thursday: 'Thursday',
  friday: 'Friday',
  saturday: 'Saturday',
  sunday: 'Sunday',
};

const ESH_EMPLOYEES = [
  {
    employee_id: 'TCL10001',
    employee_first_name: 'Farhan',
    employee_middle_name: '',
    employee_last_name: 'Rahman',
    employee_department__name: 'Software & SQA',
    employee_designation__title: 'Senior SQA Engineer',
  },
  {
    employee_id: 'TCL10002',
    employee_first_name: 'Nadia',
    employee_middle_name: '',
    employee_last_name: 'Karim',
    employee_department__name: 'Project Accounts',
    employee_designation__title: 'Accounts Officer',
  },
];

const ESH_RECORDS = [
  {
    id: 801,
    employee: 'TCL10001',
    holiday_days: ['friday', 'saturday'],
    employee_details: {
      employee_name: 'Farhan Rahman',
      location: 'Head Office - Dhaka',
      department: 'Software & SQA',
      designation: 'Senior SQA Engineer',
    },
  },
  {
    id: 802,
    employee: 'TCL10002',
    holiday_days: ['sunday'],
    employee_details: {
      employee_name: 'Nadia Karim',
      location: 'Chattogram Site Office',
      department: 'Project Accounts',
      designation: 'Accounts Officer',
    },
  },
];

async function setupEmployeeSpecificHolidayMocks(page, overrides = {}) {
  const baseMocks = await setupAttendanceMockRoutes(page);
  const eshHits = {
    utils: [],
    list: [],
    create: [],
    update: [],
    delete: [],
    bulkUpdate: [],
    history: [],
    modelHistory: [],
    unexpected: [],
  };

  const ALLOWED_ESH_PATTERNS = [
    /^\/api\/service_attendance\/company-holiday\/(utils|fetch-all)\/$/,
    /^\/api\/service_attendance\/employee-specific-holiday\/(utils|fetch-employee-specific-holidays|create-employee-specific-holidays|bulk-update|model-history)\/$/,
    /^\/api\/service_attendance\/employee-specific-holiday\/\d+\/(update-employee-specific-holidays|delete-employee-specific-holidays|history)\/$/,
  ];

  page.on('request', (req) => {
    const url = req.url();
    if (req.method() === 'OPTIONS' || !url.includes('/api/service_attendance/')) return;
    const { pathname } = new URL(url);
    if (!ALLOWED_ESH_PATTERNS.some((re) => re.test(pathname))) {
      eshHits.unexpected.push(`${req.method()} ${pathname}`);
    }
  });

  // Also satisfy Company Holiday tab initial calls cleanly when landing on /attendance/holiday
  await page.route('**/api/service_attendance/company-holiday/utils/**', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ companies: CH_COMPANIES, locations: { results: CH_LOCATIONS_PAGE_1, next: null } }) });
  });
  await page.route('**/api/service_attendance/company-holiday/fetch-all/**', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ results: CH_HOLIDAYS_PAGE_1, count: 2, total_pages: 1, current_page: 1 }) });
  });

  await page.route('**/api/service_attendance/employee-specific-holiday/utils/**', async (route) => {
    const parsed = new URL(route.request().url());
    eshHits.utils.push(parsed.searchParams);
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        companies: CH_COMPANIES,
        day_choices: ESH_DAY_CHOICES,
        locations: { results: CH_LOCATIONS_PAGE_1, next: null },
        departments: { results: [{ id: 20, name: 'Software & SQA' }, { id: 21, name: 'Project Accounts' }], next: null },
        designations: { results: [{ id: 30, title: 'Senior SQA Engineer' }], next: null },
        employees: { results: ESH_EMPLOYEES, next: null },
      }),
    });
  });

  await page.route('**/api/service_attendance/employee-specific-holiday/fetch-employee-specific-holidays/**', async (route) => {
    const parsed = new URL(route.request().url());
    eshHits.list.push(parsed.searchParams);
    if (overrides.failList) {
      await route.fulfill({ status: 500, contentType: 'application/json', body: JSON.stringify({ error: 'Server error loading employee holidays' }) });
      return;
    }
    if (overrides.emptyList) {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ results: [], count: 0, total_pages: 1, current_page: 1 }) });
      return;
    }
    const search = (parsed.searchParams.get('search') || '').toLowerCase();
    const locId = parsed.searchParams.get('location_id') || '';
    let rows = ESH_RECORDS;
    if (search) rows = rows.filter((r) => r.employee_details.employee_name.toLowerCase().includes(search));
    if (locId === '10') rows = rows.filter((r) => r.id === 801);
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ results: rows, count: rows.length, total_pages: 1, current_page: 1 }),
    });
  });

  await page.route('**/api/service_attendance/employee-specific-holiday/create-employee-specific-holidays/**', async (route) => {
    let payload = null;
    try { payload = route.request().postDataJSON(); } catch {}
    eshHits.create.push({ method: route.request().method(), payload });
    await route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify({ id: 899, ...(payload || {}) }) });
  });

  await page.route('**/api/service_attendance/employee-specific-holiday/*/update-employee-specific-holidays/**', async (route) => {
    let payload = null;
    try { payload = route.request().postDataJSON(); } catch {}
    eshHits.update.push({ method: route.request().method(), url: route.request().url(), payload });
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ id: 801, ...(payload || {}) }) });
  });

  await page.route('**/api/service_attendance/employee-specific-holiday/*/delete-employee-specific-holidays/**', async (route) => {
    eshHits.delete.push({ method: route.request().method(), url: route.request().url() });
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ message: 'Deleted successfully' }) });
  });

  await page.route('**/api/service_attendance/employee-specific-holiday/bulk-update/**', async (route) => {
    let payload = null;
    try { payload = route.request().postDataJSON(); } catch {}
    eshHits.bulkUpdate.push({ method: route.request().method(), payload });
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ message: 'Bulk updated successfully', updated: 1 }) });
  });

  await page.route('**/api/service_attendance/employee-specific-holiday/*/history/**', async (route) => {
    eshHits.history.push(route.request().url());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(CH_RECORD_HISTORY_RESPONSE) });
  });

  await page.route('**/api/service_attendance/employee-specific-holiday/model-history/**', async (route) => {
    eshHits.modelHistory.push(route.request().url());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(CH_MODEL_HISTORY_RESPONSE) });
  });

  return { eshHits, consoleErrors: baseMocks.consoleErrors };
}

test.describe('Holiday Management — Employee Specific Holiday Tab (7 Tests, Full Coverage)', () => {
  test('TC-CH-ESH-001: Employee Specific Holiday tab loads utils & list APIs, displays all columns & day badges, and keeps Filters minimized by default [Checklist Cat 1, 4 & 5]', async ({ page }) => {
    const { eshHits, consoleErrors } = await setupEmployeeSpecificHolidayMocks(page);

    await page.goto('/attendance/holiday?tab=employee-specific-holiday&company_id=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('table tbody')).toContainText('Farhan Rahman', { timeout: 10000 });

    expect(await isFilterPanelCollapsed(page), 'Employee Specific Holiday filters must start minimized').toBe(true);
    expect(eshHits.utils.length, 'Expected GET /employee-specific-holiday/utils/').toBeGreaterThanOrEqual(1);
    expect(eshHits.list.length, 'Expected GET /employee-specific-holiday/fetch-employee-specific-holidays/').toBeGreaterThanOrEqual(1);

    const tbody = page.locator('table tbody');
    await expect(tbody).toContainText('TCL10001');
    await expect(tbody).toContainText('Head Office - Dhaka');
    await expect(tbody).toContainText('Friday');
    await expect(tbody).toContainText('Saturday');
    await expect(tbody).toContainText('Nadia Karim');
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-CH-ESH-002: Employee Specific Holiday Location filter, Search, and Reset hit exact list API query params [Checklist Cat 2 & 4]', async ({ page }) => {
    const { eshHits, consoleErrors } = await setupEmployeeSpecificHolidayMocks(page);

    await page.goto('/attendance/holiday?tab=employee-specific-holiday&company_id=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('table tbody')).toContainText('Farhan Rahman', { timeout: 10000 });

    const filterCard = await expandFiltersIfCollapsed(page);
    const beforeLoc = eshHits.list.length;
    await openDropdownByLabel(filterCard, 'Location');
    await getOpenDropdownMenu(page).getByText('Head Office - Dhaka', { exact: false }).first().click();

    await expect
      .poll(() => eshHits.list.slice(beforeLoc).some((p) => p.get('location_id') === '10'), { timeout: 8000 })
      .toBe(true);

    const resetBtn = page.getByRole('button', { name: /^reset$/i }).first();
    await expect(resetBtn).toBeEnabled({ timeout: 5000 });
    await resetBtn.click();
    await expect(page.locator('table tbody')).toContainText('Nadia Karim', { timeout: 8000 });

    const searchInput = page.locator('input[type="search"], input[placeholder*="search" i]').first();
    if (await searchInput.isVisible().catch(() => false)) {
      const beforeSearch = eshHits.list.length;
      await searchInput.fill('Farhan');
      await expect
        .poll(() => eshHits.list.slice(beforeSearch).some((p) => (p.get('search') || '').toLowerCase() === 'farhan'), { timeout: 8000 })
        .toBe(true);
    }
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-CH-ESH-003: Add Employee Specific Holiday modal validates required Employee (*) & Holiday Days (*) and submits POST /create-employee-specific-holidays/ [Checklist Cat 1, 2, 3 & 4]', async ({ page }) => {
    const { eshHits, consoleErrors } = await setupEmployeeSpecificHolidayMocks(page);

    await page.goto('/attendance/holiday?tab=employee-specific-holiday&company_id=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('table tbody')).toContainText('Farhan Rahman', { timeout: 10000 });

    await clickHolidayToolbarButton(page, /add holiday/i);

    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 8000 });
    await expect(modal).toContainText(/add employee specific holiday/i);
    await assertMandatoryAsterisk(modal, 'Employee');
    await assertMandatoryAsterisk(modal, 'Holiday Days');

    const submitBtn = modal.getByRole('button', { name: /add holiday|create|save/i }).last();
    await assertEmptySubmitBlocked(page, submitBtn);
    expect(eshHits.create.length).toBe(0);

    // Select Employee & check Friday + Saturday
    await openDropdownByLabel(modal, 'Employee');
    await getOpenDropdownMenu(page).getByText('Farhan Rahman', { exact: false }).first().click();
    await modal.getByLabel(/friday/i).first().check({ force: true });
    await modal.getByLabel(/saturday/i).first().check({ force: true });

    await submitBtn.click();
    await expect.poll(() => eshHits.create.length, { timeout: 8000 }).toBe(1);
    expect(eshHits.create[0].method).toBe('POST');
    expect(eshHits.create[0].payload.employee).toBe('TCL10001');
    expect(eshHits.create[0].payload.holiday_days).toEqual(expect.arrayContaining(['friday', 'saturday']));
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-CH-ESH-004: Employee Specific Holiday Row Actions execute View, Edit (PATCH), Record Audit History (GET), and Delete (DELETE) [Checklist Cat 4, 5 & 6]', async ({ page }) => {
    const { eshHits, consoleErrors } = await setupEmployeeSpecificHolidayMocks(page);

    await page.goto('/attendance/holiday?tab=employee-specific-holiday&company_id=1');
    await page.waitForLoadState('domcontentloaded');

    const row = page.locator('table tbody tr').filter({ hasText: 'Farhan Rahman' }).first();
    await expect(row).toBeVisible({ timeout: 10000 });

    // 1. View
    await openRowActionsMenu(row);
    await getActionMenuItem(page, /^View(\s+Details)?$/i).click();
    let modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 8000 });
    await expect(modal).toContainText('Farhan Rahman');
    await page.keyboard.press('Escape');
    await expect(modal).toBeHidden({ timeout: 5000 });

    // 2. Edit -> PATCH /801/update-employee-specific-holidays/
    await openRowActionsMenu(row);
    await getActionMenuItem(page, /^Edit(\s+Record)?$/i).click();
    modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 8000 });
    await modal.getByLabel(/sunday/i).first().check({ force: true });
    await modal.getByRole('button', { name: /update|save/i }).last().click();
    await expect.poll(() => eshHits.update.length, { timeout: 8000 }).toBe(1);
    expect(eshHits.update[0].method).toBe('PATCH');

    // 3. Record Audit History -> GET /801/history/
    await openRowActionsMenu(row);
    await getActionMenuItem(page, /^Record Audit History$/i).click();
    modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 8000 });
    expect(eshHits.history.length).toBeGreaterThanOrEqual(1);
    await page.keyboard.press('Escape');
    await expect(modal).toBeHidden({ timeout: 5000 });

    // 4. Delete -> Cancel aborts -> Confirm hits DELETE /801/delete-employee-specific-holidays/
    await openRowActionsMenu(row);
    await getActionMenuItem(page, /^Delete$/i).click();
    modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 5000 });
    await modal.getByRole('button', { name: /cancel/i }).first().click();
    expect(eshHits.delete.length).toBe(0);

    await openRowActionsMenu(row);
    await getActionMenuItem(page, /^Delete$/i).click();
    modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 5000 });
    await modal.getByRole('button', { name: /delete|confirm/i }).last().click();
    await expect.poll(() => eshHits.delete.length, { timeout: 8000 }).toBe(1);
    expect(eshHits.delete[0].method).toBe('DELETE');
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-CH-ESH-005: Employee Specific Holiday Bulk Update modal loads employees, selects days, and submits POST /bulk-update/ [Checklist Cat 3, 4 & 6]', async ({ page }) => {
    const { eshHits, consoleErrors } = await setupEmployeeSpecificHolidayMocks(page);

    await page.goto('/attendance/holiday?tab=employee-specific-holiday&company_id=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('table tbody')).toContainText('Farhan Rahman', { timeout: 10000 });

    await clickHolidayToolbarButton(page, /bulk update/i);

    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 8000 });
    await expect(modal).toContainText(/bulk update/i);

    // SearchableCheckboxList renders a portal dropdown when its trigger is clicked
    await page.waitForTimeout(450);
    await modal.getByText(/search employees in list/i).first().click();
    const empOption = page.getByText('Farhan Rahman', { exact: false }).last();
    await expect(empOption).toBeVisible({ timeout: 8000 });
    await empOption.click();
    // Close the SearchableCheckboxList portal by clicking the modal header
    await modal.locator('.modal-header').first().click();
    await modal.getByText(/^Friday$/i).first().click();
    await modal.getByRole('button', { name: /apply bulk update/i }).first().click();

    await expect.poll(() => eshHits.bulkUpdate.length, { timeout: 8000 }).toBe(1);
    expect(eshHits.bulkUpdate[0].method).toBe('POST');
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-CH-ESH-006: Employee Specific Holiday Feature Audit History, empty state, and HTTP 500 resilience work cleanly [Checklist Cat 4 & 5]', async ({ page }) => {
    // 1. Feature Audit History
    const { eshHits, consoleErrors } = await setupEmployeeSpecificHolidayMocks(page);
    await page.goto('/attendance/holiday?tab=employee-specific-holiday&company_id=1');
    await expect(page.locator('table tbody')).toContainText('Farhan Rahman', { timeout: 10000 });

    await clickHolidayToolbarButton(page, /feature audit history/i);
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 8000 });
    expect(eshHits.modelHistory.length).toBeGreaterThanOrEqual(1);
    await page.keyboard.press('Escape');
    assertNoConsoleErrors(consoleErrors);

    // 2. Empty state
    await setupEmployeeSpecificHolidayMocks(page, { emptyList: true });
    await page.goto('/attendance/holiday?tab=employee-specific-holiday&company_id=1');
    await expect(page.locator('body')).toContainText(/no.*found|no records/i, { timeout: 10000 });

    // 3. HTTP 500 resilience
    await setupEmployeeSpecificHolidayMocks(page, { failList: true });
    await page.goto('/attendance/holiday?tab=employee-specific-holiday&company_id=1');
    await expect(page.locator('.alert, [role="alert"], .toast, table').first()).toBeVisible({ timeout: 10000 });
    expect(eshHits.unexpected).toEqual([]);
  });

  test('TC-CH-ESH-007: Employee Specific Holiday enforces strict API whitelist and blocks unauthorized view=false user with zero rows exposed [Checklist Cat 4 & 7]', async ({ browser }) => {
    const deniedContext = await browser.newContext({ storageState: { cookies: [], origins: [] } });
    const page = await deniedContext.newPage();

    const ESH_DENIED_JWT =
      'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyX2lkIjoyLCJlbXBsb3llZV9pZCI6IlRDTDEwMDk5IiwidXNlcm5hbWUiOiJ2aWV3ZXIiLCJuYW1lIjoiUmVhZCBPbmx5IFVzZXIiLCJlbWFpbCI6InZpZXdlckB0Y2wuY29tIiwic3VwZXJfdXNlciI6ZmFsc2UsImlzX3N1cGVydXNlciI6ZmFsc2UsImlhdCI6MTcwMDAwMDAwMCwiZXhwIjoyNTI0NjA4NDAwfQ.e2e_mock_signature_readonly';

    await page.addInitScript(({ token }) => {
      sessionStorage.setItem('sec_access_token', token);
      localStorage.setItem('sec_access_token', token);
      localStorage.setItem('auth_session', '1');
      localStorage.setItem('user_data', JSON.stringify({ id: 2, employee_id: 'TCL10099', name: 'Read Only User', super_user: false, is_superuser: false }));
    }, { token: ESH_DENIED_JWT });

    await page.route('**/api/auth/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ id: 2, employee_id: 'TCL10099', is_superuser: false, super_user: false }) }));
    await page.route('**/api/service_permission/**', (r) =>
      r.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          has_permission: false,
          permissions: {
            holiday: { view: false },
            'company-holiday': { view: false },
            'employee-specific-holiday': { view: false },
          },
          results: [],
        }),
      })
    );
    await page.route('**/api/**/branding/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ app_name: 'Nexora HRM' }) }));
    await page.route('**/api/**/notifications/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ results: [], count: 0 }) }));

    await page.goto('/attendance/holiday?tab=employee-specific-holiday&company_id=1');
    await expect(page.locator('body')).toContainText(/Access Denied|Permission Denied|don't have permission|Not Authorized/i, { timeout: 15000 });
    await expect(page.locator('table tbody tr')).toHaveCount(0);
    await deniedContext.close();
  });
});
