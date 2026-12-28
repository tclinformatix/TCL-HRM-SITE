/**
 * Attendance Settings — Unified All-in-One Frontend Automation Suite (22 Tests, 100% Coverage)
 *
 * Covers 100% of requirements defined in:
 *   tests/hrm-ui-functional/attendance/03_attendance_settings/TEST_DESIGN.md
 *
 * Combines in logical order (single import section, 100% mocked, real-user locators):
 *   1. Header, Minimized Filters, Company Switch & Dashboard Cards  (TC-AS-001 to TC-AS-004)
 *   2. Create/Edit Modals, Conditional Toggles, Reset & Histories   (TC-AS-005 to TC-AS-010)
 *   3. Punch Window by Location Table & Override CRUD               (TC-AS-011 to TC-AS-014)
 *   4. Numeric Validation Constraints & Zero Console Errors         (TC-AS-015 to TC-AS-016)
 *   5. Edge-Case, Error Handling, Auth, RBAC & Responsive Suite     (TC-AS-V3-001 to TC-AS-V3-006)
 */

import { test, expect } from '../../../hrm-shared/network/fixtures';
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
  RESPONSIVE_VIEWPORTS_MOBILE_TABLET,
  RESPONSIVE_VIEWPORTS_LAPTOPS,
  RESPONSIVE_VIEWPORTS_MONITORS,
  assertResponsiveViewports,
} from '../helpers/checklist_assertions';

// ─────────────────────────────────────────────────────────────────────────────
// Mock Fixtures Matching Real Attendance Settings Backend Contracts
// ─────────────────────────────────────────────────────────────────────────────
const AS_COMPANIES = [
  { id: 1, name: 'Tanvir Constructions Limited', company_name: 'Tanvir Constructions Limited', code: 'TCL' },
  { id: 2, name: 'Trust Computer Limited', company_name: 'Trust Computer Limited', code: 'TRCL' },
];

const AS_CHOICES = {
  tracking_methods: {
    biometric: 'Biometric',
    web: 'Web Portal',
    mobile: 'Mobile App',
    manual: 'Manual Entry',
  },
  day_choices: {
    sunday: 'Sunday',
    monday: 'Monday',
    tuesday: 'Tuesday',
    wednesday: 'Wednesday',
    thursday: 'Thursday',
    friday: 'Friday',
    saturday: 'Saturday',
  },
};

const AS_SETTINGS_COMPANY_1 = {
  id: 501,
  company: 1,
  company_name: 'Tanvir Constructions Limited',
  standard_work_hours: '8.00',
  week_start_date: 0, // index 0 -> 'sunday' -> Sunday
  working_days: ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday'],
  tracking_methods: ['biometric', 'web'],
  overtime_enabled: true,
  geolocation_required: true,
  strict_attendance: false,
  auto_lock_enabled: true,
  lock_day_of_month: 5,
  punch_before_shift_minutes: 60, // "1h before shift"
  punch_after_shift_minutes: 120, // "2h after shift"
  day_start_time: '04:00:00',     // "04:00"
};

const AS_SETTINGS_COMPANY_2 = {
  id: 502,
  company: 2,
  company_name: 'Trust Computer Limited',
  standard_work_hours: '9.00',
  week_start_date: 1, // index 1 -> 'monday' -> Monday
  working_days: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'],
  tracking_methods: ['mobile', 'manual'],
  overtime_enabled: false,
  geolocation_required: false,
  strict_attendance: true,
  auto_lock_enabled: false,
  lock_day_of_month: 10,
  punch_before_shift_minutes: 0,  // "From shift start"
  punch_after_shift_minutes: 0,   // "Until shift end"
  day_start_time: '00:00:00',     // "00:00"
};

const AS_LOCATIONS_COMPANY_1 = [
  {
    location: 10,
    location_name: 'Head Office - Dhaka',
    override: null,
  },
  {
    location: 11,
    location_name: 'Chittagong Site Hub',
    override: {
      id: 901,
      company: 1,
      location: 11,
      punch_before_shift_minutes: 30, // "30m before shift"
      punch_after_shift_minutes: 90,  // "1h 30m after shift"
      day_start_time: '05:30:00',     // "05:30"
    },
  },
];

const AS_LOCATIONS_COMPANY_2 = [
  {
    location: 20,
    location_name: 'TRCL Banani Hub',
    override: null,
  },
];

const AS_HISTORY_RESPONSE = {
  count: 1,
  total_pages: 1,
  current_page: 1,
  results: [
    {
      id: 801,
      action: 'Updated',
      changed_by: 'Super Admin',
      timestamp: '2026-12-01T10:00:00Z',
      changes: { standard_work_hours: { old: '8.00', new: '9.00' } },
    },
  ],
  history: [
    {
      id: 801,
      action: 'Updated',
      user: 'Super Admin',
      timestamp: '2026-12-01T10:00:00Z',
      changes: [{ field: 'standard_work_hours', old: '8.00', new: '9.00' }],
    },
  ],
};

const READ_ONLY_MOCK_JWT =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyX2lkIjoyLCJlbXBsb3llZV9pZCI6IlRDTDEwMDk5IiwidXNlcm5hbWUiOiJ2aWV3ZXIiLCJuYW1lIjoiUmVhZCBPbmx5IFVzZXIiLCJlbWFpbCI6InZpZXdlckB0Y2wuY29tIiwic3VwZXJfdXNlciI6ZmFsc2UsImlzX3N1cGVydXNlciI6ZmFsc2UsImlhdCI6MTcwMDAwMDAwMCwiZXhwIjoyNTI0NjA4NDAwfQ.e2e_mock_signature_readonly';

// ─────────────────────────────────────────────────────────────────────────────
// Baseline Old-System API Contract Whitelist (from attendanceSettingsApi.js)
// Any call to /api/service_attendance/* outside these 11 exact paths/methods
// is flagged immediately as an unexpected/wrong API hit.
// ─────────────────────────────────────────────────────────────────────────────
const ALLOWED_ATTENDANCE_SETTINGS_API_CONTRACTS = [
  { method: 'GET', pattern: /^\/api\/service_attendance\/attendance-settings\/utils\/$/ },
  { method: 'GET', pattern: /^\/api\/service_attendance\/attendance-settings\/get-attendance-settings\/$/ },
  { method: 'POST', pattern: /^\/api\/service_attendance\/attendance-settings\/create\/$/ },
  { method: 'PATCH', pattern: /^\/api\/service_attendance\/attendance-settings\/\d+\/update\/$/ },
  { method: 'DELETE', pattern: /^\/api\/service_attendance\/attendance-settings\/\d+\/delete\/$/ },
  { method: 'GET', pattern: /^\/api\/service_attendance\/attendance-settings\/\d+\/history\/$/ },
  { method: 'GET', pattern: /^\/api\/service_attendance\/attendance-settings\/model-history\/$/ },
  { method: 'GET', pattern: /^\/api\/service_attendance\/attendance-location-settings\/list\/$/ },
  { method: 'POST', pattern: /^\/api\/service_attendance\/attendance-location-settings\/create\/$/ },
  { method: 'PATCH', pattern: /^\/api\/service_attendance\/attendance-location-settings\/\d+\/update\/$/ },
  { method: 'DELETE', pattern: /^\/api\/service_attendance\/attendance-location-settings\/\d+\/delete\/$/ },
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
// Helper: Register All Attendance Settings Mock Routes & Track API/Method Hits
// ─────────────────────────────────────────────────────────────────────────────
async function setupAttendanceSettingsMocks(page, overrides = {}) {
  const baseMocks = await setupAttendanceMockRoutes(page);

  const apiHits = {
    utils: [],
    getSettings: [],
    create: [],
    update: [],
    remove: [],
    recordHistory: [],
    modelHistory: [],
    locList: [],
    locCreate: [],
    locUpdate: [],
    locDelete: [],
    unexpected: [],
  };

  // Strict global monitor: catch any wrong Attendance URL path or HTTP method
  page.on('request', (req) => {
    const url = req.url();
    const method = req.method();
    if (method === 'OPTIONS' || !url.includes('/api/service_attendance/')) return;
    const { pathname } = new URL(url);
    const isValid = ALLOWED_ATTENDANCE_SETTINGS_API_CONTRACTS.some(
      (c) => c.method === method && c.pattern.test(pathname)
    );
    if (!isValid) {
      apiHits.unexpected.push(`${method} ${pathname}`);
    }
  });

  // 1. Utils (GET /api/service_attendance/attendance-settings/utils/)
  await page.route('**/api/service_attendance/attendance-settings/utils/**', async (route) => {
    const hit = recordRequestHit(route.request());
    apiHits.utils.push(hit);
    if (typeof overrides.onUtils === 'function') {
      await overrides.onUtils(route, hit);
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        companies: AS_COMPANIES,
        tracking_methods: AS_CHOICES.tracking_methods,
        day_choices: AS_CHOICES.day_choices,
      }),
    });
  });

  // 2. Get Company Settings (GET /api/service_attendance/attendance-settings/get-attendance-settings/)
  await page.route('**/api/service_attendance/attendance-settings/get-attendance-settings/**', async (route) => {
    const hit = recordRequestHit(route.request());
    apiHits.getSettings.push(hit);
    if (typeof overrides.onGetSettings === 'function') {
      await overrides.onGetSettings(route, hit);
      return;
    }
    const companyId = hit.searchParams.get('company_id') || '1';
    const body = companyId === '2' ? AS_SETTINGS_COMPANY_2 : AS_SETTINGS_COMPANY_1;
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(body),
    });
  });

  // 3. Create Settings (POST /api/service_attendance/attendance-settings/create/)
  await page.route('**/api/service_attendance/attendance-settings/create/**', async (route) => {
    const hit = recordRequestHit(route.request(), true);
    apiHits.create.push(hit);
    if (typeof overrides.onCreate === 'function') {
      await overrides.onCreate(route, hit);
      return;
    }
    await route.fulfill({
      status: 201,
      contentType: 'application/json',
      body: JSON.stringify({ id: 501, ...hit.payload }),
    });
  });

  // 4. Update Settings (PATCH /api/service_attendance/attendance-settings/{id}/update/)
  await page.route('**/api/service_attendance/attendance-settings/*/update/**', async (route) => {
    const hit = recordRequestHit(route.request(), true);
    apiHits.update.push(hit);
    if (typeof overrides.onUpdate === 'function') {
      await overrides.onUpdate(route, hit);
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ ...AS_SETTINGS_COMPANY_1, ...hit.payload }),
    });
  });

  // 5. Delete / Reset Settings (DELETE /api/service_attendance/attendance-settings/{id}/delete/)
  await page.route('**/api/service_attendance/attendance-settings/*/delete/**', async (route) => {
    const hit = recordRequestHit(route.request());
    apiHits.remove.push(hit);
    if (typeof overrides.onDelete === 'function') {
      await overrides.onDelete(route, hit);
      return;
    }
    await route.fulfill({ status: 204, body: '' });
  });

  // 6. Record Audit History (GET /api/service_attendance/attendance-settings/{id}/history/)
  await page.route('**/api/service_attendance/attendance-settings/*/history/**', async (route) => {
    const hit = recordRequestHit(route.request());
    apiHits.recordHistory.push(hit);
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(AS_HISTORY_RESPONSE),
    });
  });

  // 7. Feature Model Audit History (GET /api/service_attendance/attendance-settings/model-history/)
  await page.route('**/api/service_attendance/attendance-settings/model-history/**', async (route) => {
    const hit = recordRequestHit(route.request());
    apiHits.modelHistory.push(hit);
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(AS_HISTORY_RESPONSE),
    });
  });

  // 8. List Location Punch Windows (GET /api/service_attendance/attendance-location-settings/list/)
  await page.route('**/api/service_attendance/attendance-location-settings/list/**', async (route) => {
    const hit = recordRequestHit(route.request());
    apiHits.locList.push(hit);
    if (typeof overrides.onLocList === 'function') {
      await overrides.onLocList(route, hit);
      return;
    }
    const companyId = hit.searchParams.get('company_id') || '1';
    const rows = companyId === '2' ? AS_LOCATIONS_COMPANY_2 : AS_LOCATIONS_COMPANY_1;
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(rows),
    });
  });

  // 9. Create Location Override (POST /api/service_attendance/attendance-location-settings/create/)
  await page.route('**/api/service_attendance/attendance-location-settings/create/**', async (route) => {
    const hit = recordRequestHit(route.request(), true);
    apiHits.locCreate.push(hit);
    if (typeof overrides.onLocCreate === 'function') {
      await overrides.onLocCreate(route, hit);
      return;
    }
    await route.fulfill({
      status: 201,
      contentType: 'application/json',
      body: JSON.stringify({ id: 902, ...hit.payload }),
    });
  });

  // 10. Update Location Override (PATCH /api/service_attendance/attendance-location-settings/{id}/update/)
  await page.route('**/api/service_attendance/attendance-location-settings/*/update/**', async (route) => {
    const hit = recordRequestHit(route.request(), true);
    apiHits.locUpdate.push(hit);
    if (typeof overrides.onLocUpdate === 'function') {
      await overrides.onLocUpdate(route, hit);
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ id: 901, ...hit.payload }),
    });
  });

  // 11. Delete Location Override (DELETE /api/service_attendance/attendance-location-settings/{id}/delete/)
  await page.route('**/api/service_attendance/attendance-location-settings/*/delete/**', async (route) => {
    const hit = recordRequestHit(route.request());
    apiHits.locDelete.push(hit);
    if (typeof overrides.onLocDelete === 'function') {
      await overrides.onLocDelete(route, hit);
      return;
    }
    await route.fulfill({ status: 204, body: '' });
  });

  return {
    apiHits,
    consoleErrors: baseMocks.consoleErrors,
  };
}

/**
 * Real-User Helper: Click a toolbar button (Edit Settings, Reset Settings, Record Audit History,
 * Feature Audit History). Automatically expands a collapsed SlideActionDrawer ("More Actions" on
 * old baseline, "Actions" on refactored) only if the target button lives inside that closed drawer.
 */
async function clickSettingsToolbarButton(page, nameRegex) {
  const targetBtn = page.getByRole('button', { name: nameRegex }).first();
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

  await expect(targetBtn).toBeVisible({ timeout: 5000 });
  await targetBtn.click();
  return targetBtn;
}

/**
 * Real-User Helper: Get the <Form.Group> wrapping a Punch Window LimitField by its visible label.
 */
function getPunchLimitGroup(container, labelRegex) {
  return container.locator('label', { hasText: labelRegex }).first().locator('..');
}

// ─────────────────────────────────────────────────────────────────────────────
// SUITE 1: Complete Feature, Dashboard, Modals, Location Overrides & API Contracts
// ─────────────────────────────────────────────────────────────────────────────
test.describe('Attendance Settings — Complete Feature & API Contract Suite', () => {
  let apiHits;
  let consoleErrors;

  test.beforeEach(async ({ page }) => {
    const mocks = await setupAttendanceSettingsMocks(page);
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

  test('TC-AS-001: Page displays title "Attendance Settings", Filters starts minimized by default with expand option, and hits initial APIs [Checklist Cat 1 & 4]', async ({ page }) => {
    await page.goto('/attendance/attendance-settings?company=1');
    await page.waitForLoadState('domcontentloaded');

    // 1. Main page heading "Attendance Settings" visible
    await expect(page.getByRole('heading', { name: /attendance settings/i }).first()).toBeVisible({ timeout: 10000 });

    // 2. Dashboard loads
    await expect(page.getByText('General & Shifts').first()).toBeVisible({ timeout: 10000 });

    // 3. Filter section starts minimized (collapsed) by default and expands when clicked
    const filterCard = getFilterCard(page);
    await expect(filterCard).toBeVisible({ timeout: 10000 });
    expect(
      await isFilterPanelCollapsed(page),
      'Filter section must be minimized (collapsed) by default when first opening Attendance Settings'
    ).toBe(true);

    await expandFiltersIfCollapsed(page);
    expect(
      await isFilterPanelCollapsed(page),
      'Filter section should expand after clicking the Filters header'
    ).toBe(false);
    await expect(getFieldByLabel(filterCard, 'Company')).toBeVisible({ timeout: 5000 });

    // 4. Verify all 3 initial GET API calls fired with Bearer token
    expect(
      apiHits.utils.some(
        (h) =>
          h.method === 'GET' &&
          h.pathname === '/api/service_attendance/attendance-settings/utils/' &&
          /^Bearer\s+\S+/i.test(h.authHeader)
      ),
      'Expected GET /attendance-settings/utils/ with Bearer token'
    ).toBe(true);

    expect(
      apiHits.getSettings.some(
        (h) =>
          h.method === 'GET' &&
          h.pathname === '/api/service_attendance/attendance-settings/get-attendance-settings/' &&
          h.searchParams.get('company_id') === '1' &&
          /^Bearer\s+\S+/i.test(h.authHeader)
      ),
      'Expected GET /attendance-settings/get-attendance-settings/?company_id=1 with Bearer token'
    ).toBe(true);

    expect(
      apiHits.locList.some(
        (h) =>
          h.method === 'GET' &&
          h.pathname === '/api/service_attendance/attendance-location-settings/list/' &&
          h.searchParams.get('company_id') === '1' &&
          /^Bearer\s+\S+/i.test(h.authHeader)
      ),
      'Expected GET /attendance-location-settings/list/?company_id=1 with Bearer token'
    ).toBe(true);
  });

  test('TC-AS-002: Company (*) filter auto-selects user company, lists all companies, searches, and switches company settings [Checklist Cat 1 & 4]', async ({ page }) => {
    await page.goto('/attendance/attendance-settings?company=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.getByText('General & Shifts').first()).toBeVisible({ timeout: 10000 });

    const filterCard = await expandFiltersIfCollapsed(page);
    const companyBlock = getFieldByLabel(filterCard, 'Company');
    await assertMandatoryAsterisk(companyBlock, 'Company');
    await expect(companyBlock).toContainText('Tanvir Constructions Limited');

    // Open Company dropdown -> both companies appear, search filters cleanly
    await openDropdownByLabel(filterCard, 'Company');
    const popupMenu = getOpenDropdownMenu(page);
    await expect(popupMenu).toBeVisible({ timeout: 5000 });
    await expect(popupMenu).toContainText('Tanvir Constructions Limited');
    await expect(popupMenu).toContainText('Trust Computer Limited');

    const dropdownSearch = popupMenu.locator('input[placeholder*="Search" i]').first();
    if (await dropdownSearch.isVisible()) {
      await dropdownSearch.fill('Trust');
      await expect(popupMenu).toContainText('Trust Computer Limited');
    }

    // Select Company 2 -> re-fetches settings & location punch windows for company_id=2
    await popupMenu.getByText('Trust Computer Limited').first().click();

    await expect
      .poll(
        () =>
          apiHits.getSettings.some(
            (h) =>
              h.method === 'GET' &&
              h.pathname === '/api/service_attendance/attendance-settings/get-attendance-settings/' &&
              h.searchParams.get('company_id') === '2'
          ),
        { timeout: 8000 }
      )
      .toBe(true);

    await expect
      .poll(
        () =>
          apiHits.locList.some(
            (h) =>
              h.method === 'GET' &&
              h.pathname === '/api/service_attendance/attendance-location-settings/list/' &&
              h.searchParams.get('company_id') === '2'
          ),
        { timeout: 8000 }
      )
      .toBe(true);

    // Company 2 settings values reflect immediately on dashboard
    await expect(page.locator('body')).toContainText('9.00 hrs', { timeout: 8000 });
    await expect(page.locator('body')).toContainText('TRCL Banani Hub');
  });

  test('TC-AS-003: Structured Settings Dashboard displays all 4 configuration cards with exact formatted values [Checklist Cat 1 & 5]', async ({ page }) => {
    await page.goto('/attendance/attendance-settings?company=1');
    await page.waitForLoadState('domcontentloaded');

    // Card 1: General & Shifts
    const generalCard = page.locator('.card').filter({ hasText: 'General & Shifts' }).first();
    await expect(generalCard).toBeVisible({ timeout: 10000 });
    await expect(generalCard).toContainText('Standard Work Hours');
    await expect(generalCard).toContainText('8.00 hrs');
    await expect(generalCard).toContainText('Week Start Date');
    await expect(generalCard).toContainText('Sunday');
    await expect(generalCard).toContainText('Working Days');
    await expect(generalCard).toContainText('5 Days (Sunday, Monday, Tuesday, Wednesday, Thursday)');

    // Card 2: Tracking & Access
    const trackingCard = page.locator('.card').filter({ hasText: 'Tracking & Access' }).first();
    await expect(trackingCard).toBeVisible();
    await expect(trackingCard).toContainText('Geolocation Required');
    await expect(trackingCard).toContainText('Enabled');
    await expect(trackingCard).toContainText('Strict Attendance');
    await expect(trackingCard).toContainText('Disabled');
    await expect(trackingCard).toContainText('Tracking Methods');
    await expect(trackingCard).toContainText('Biometric, Web Portal');

    // Card 3: Rules & Control
    const rulesCard = page.locator('.card').filter({ hasText: 'Rules & Control' }).first();
    await expect(rulesCard).toBeVisible();
    await expect(rulesCard).toContainText('Overtime Enabled');
    await expect(rulesCard).toContainText('Auto Lock Enabled');
    await expect(rulesCard).toContainText('Lock Day of Month');
    await expect(rulesCard).toContainText('Day 5');

    // Card 4: Punch Window
    const punchCard = page.locator('.card').filter({ hasText: /^Punch Window(?! by Location)/i }).first();
    await expect(punchCard).toBeVisible();
    await expect(punchCard).toContainText('Before Shift Start');
    await expect(punchCard).toContainText('1h before shift');
    await expect(punchCard).toContainText('After Shift End');
    await expect(punchCard).toContainText('2h after shift');
    await expect(punchCard).toContainText('Day Starts At');
    await expect(punchCard).toContainText('04:00');
  });

  test('TC-AS-004: Unconfigured company (404) displays Pending Configuration badge and Initialize Attendance Settings empty state [Checklist Cat 5]', async ({ page }) => {
    const unconfiguredMocks = await setupAttendanceSettingsMocks(page, {
      onGetSettings: async (route) => {
        await route.fulfill({
          status: 404,
          contentType: 'application/json',
          body: JSON.stringify({ detail: 'Not found.' }),
        });
      },
    });
    apiHits = unconfiguredMocks.apiHits;

    await page.goto('/attendance/attendance-settings?company=1');
    await page.waitForLoadState('domcontentloaded');

    await expect(page.getByText(/pending configuration/i).first()).toBeVisible({ timeout: 10000 });
    await expect(page.getByRole('heading', { name: /initialize attendance settings/i }).first()).toBeVisible();
    await expect(page.getByRole('button', { name: /configure attendance settings/i }).first()).toBeVisible();
  });

  test('TC-AS-005: Create Attendance Settings modal shows all 4 tabs, Cancel closes cleanly, and Submit hits POST create API [Checklist Cat 1, 3, 4 & 6]', async ({ page }) => {
    let created = false;
    const createMocks = await setupAttendanceSettingsMocks(page, {
      onGetSettings: async (route) => {
        if (!created) {
          await route.fulfill({
            status: 404,
            contentType: 'application/json',
            body: JSON.stringify({ detail: 'Not found.' }),
          });
        } else {
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify(AS_SETTINGS_COMPANY_1),
          });
        }
      },
      onCreate: async (route, hit) => {
        created = true;
        await route.fulfill({
          status: 201,
          contentType: 'application/json',
          body: JSON.stringify({ id: 501, ...hit.payload }),
        });
      },
    });
    apiHits = createMocks.apiHits;

    await page.goto('/attendance/attendance-settings?company=1');
    await page.waitForLoadState('domcontentloaded');

    // Open Create modal and test Cancel closes cleanly
    const configureBtn = page.getByRole('button', { name: /configure attendance settings/i }).first();
    await expect(configureBtn).toBeVisible({ timeout: 10000 });
    await configureBtn.click();

    const modal = page.locator('.modal-dialog, [role="dialog"]').first();
    await expect(modal).toBeVisible({ timeout: 8000 });
    await expect(modal).toContainText(/create attendance settings/i);

    // Cancel closes cleanly without API hit
    await modal.getByRole('button', { name: /cancel/i }).first().click();
    await expect(modal).toBeHidden({ timeout: 5000 });
    expect(apiHits.create.length).toBe(0);

    // Re-open, verify all 4 tabs & fill fields across tabs
    await configureBtn.click();
    await expect(modal).toBeVisible({ timeout: 8000 });

    // Tab 1: General Settings
    await expect(modal.getByRole('tab', { name: /general settings/i }).first()).toBeVisible();
    await expect(modal.getByText(/standard work hours/i).first()).toBeVisible();
    await expect(modal.getByText(/week start (date|day)/i).first()).toBeVisible();
    const hoursInput = modal.locator('.tab-pane.active input[type="number"]').first();
    await hoursInput.fill('8.5');

    // Tab 2: Working Days & Tracking (select days & methods so both HTML5 & Zod pass)
    await modal.getByRole('tab', { name: /working days & tracking/i }).first().click();
    await modal.locator('.tab-pane.active').getByLabel('Sunday').first().check();
    await modal.locator('.tab-pane.active').getByLabel('Monday').first().check();
    await modal.locator('.tab-pane.active').getByLabel('Biometric').first().check();

    // Tab 3: Validation & Locking
    await modal.getByRole('tab', { name: /validation & locking/i }).first().click();
    await expect(modal.locator('.tab-pane.active').getByLabel(/overtime enabled/i).first()).toBeVisible();
    await expect(modal.locator('.tab-pane.active').getByLabel(/geolocation required/i).first()).toBeVisible();
    await expect(modal.locator('.tab-pane.active').getByLabel(/strict attendance/i).first()).toBeVisible();
    await expect(modal.locator('.tab-pane.active').getByLabel(/auto lock enabled/i).first()).toBeVisible();
    await expect(modal.locator('.tab-pane.active').getByText(/lock day of month/i).first()).toBeVisible();

    // Tab 4: Punch Window
    await modal.getByRole('tab', { name: /punch window/i }).first().click();
    await expect(modal.locator('.tab-pane.active').getByText(/accept punches before shift start/i).first()).toBeVisible();
    await expect(modal.locator('.tab-pane.active').getByText(/accept punches after shift end/i).first()).toBeVisible();
    await expect(modal.locator('.tab-pane.active').getByText(/day starts at/i).first()).toBeVisible();

    // Submit -> POST /api/service_attendance/attendance-settings/create/
    await modal.getByRole('button', { name: /create settings/i }).first().click();

    await expect
      .poll(
        () =>
          apiHits.create.some(
            (h) =>
              h.method === 'POST' &&
              h.pathname === '/api/service_attendance/attendance-settings/create/' &&
              /^Bearer\s+\S+/i.test(h.authHeader)
          ),
        { timeout: 8000 }
      )
      .toBe(true);

    const createHit = apiHits.create[apiHits.create.length - 1];
    expect(Number(createHit.payload.company)).toBe(1);
    expect(Number(createHit.payload.standard_work_hours)).toBe(8.5);
    expect(createHit.payload.working_days).toEqual(expect.arrayContaining(['sunday', 'monday']));
    expect(createHit.payload.tracking_methods).toContain('biometric');
  });

  test('TC-AS-006: Edit Attendance Settings modal pre-populates existing data across all 4 tabs and hits PATCH update API [Checklist Cat 3, 4 & 7]', async ({ page }) => {
    await page.goto('/attendance/attendance-settings?company=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.getByText('General & Shifts').first()).toBeVisible({ timeout: 10000 });

    await clickSettingsToolbarButton(page, /edit settings/i);

    const modal = page.locator('.modal-dialog, [role="dialog"]').first();
    await expect(modal).toBeVisible({ timeout: 8000 });
    await expect(modal).toContainText(/edit attendance settings/i);

    // Tab 1: Standard Work Hours pre-populated with 8
    const hoursInput = modal.locator('.tab-pane.active input[type="number"]').first();
    await expect(hoursInput).toHaveValue(/^8(\.0+)?$/);
    await hoursInput.fill('9');

    // Tab 2: Pre-populated working days & tracking methods
    await modal.getByRole('tab', { name: /working days & tracking/i }).first().click();
    await expect(modal.locator('.tab-pane.active').getByLabel('Sunday').first()).toBeChecked();
    await expect(modal.locator('.tab-pane.active').getByLabel('Biometric').first()).toBeChecked();
    await modal.locator('.tab-pane.active').getByLabel('Mobile App').first().check();

    // Tab 3: Pre-populated switches & Lock Day of Month
    await modal.getByRole('tab', { name: /validation & locking/i }).first().click();
    await expect(modal.locator('.tab-pane.active').getByLabel(/overtime enabled/i).first()).toBeChecked();
    await expect(modal.locator('.tab-pane.active').getByLabel(/auto lock enabled/i).first()).toBeChecked();
    const lockDayInput = modal.locator('.tab-pane.active input[type="number"]').first();
    await expect(lockDayInput).toHaveValue('5');
    await lockDayInput.fill('7');

    // Tab 4: Pre-populated punch window values
    await modal.getByRole('tab', { name: /punch window/i }).first().click();
    const beforeGroup = getPunchLimitGroup(modal.locator('.tab-pane.active'), /accept punches before shift start/i);
    await expect(beforeGroup.locator('input[type="number"]').first()).toHaveValue('60');

    // Submit -> PATCH /api/service_attendance/attendance-settings/501/update/
    await modal.getByRole('button', { name: /update settings/i }).first().click();

    await expect
      .poll(
        () =>
          apiHits.update.some(
            (h) =>
              h.method === 'PATCH' &&
              h.pathname === '/api/service_attendance/attendance-settings/501/update/' &&
              /^Bearer\s+\S+/i.test(h.authHeader)
          ),
        { timeout: 8000 }
      )
      .toBe(true);

    const updateHit = apiHits.update[apiHits.update.length - 1];
    expect(Number(updateHit.payload.standard_work_hours)).toBe(9);
    expect(Number(updateHit.payload.lock_day_of_month)).toBe(7);
    expect(updateHit.payload.tracking_methods).toContain('mobile');
  });

  test('TC-AS-007: Auto Lock Enabled toggle shows/hides Lock Day of Month and Punch Window Any time switch shows/hides minutes input [Checklist Cat 2 & 6]', async ({ page }) => {
    await page.goto('/attendance/attendance-settings?company=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.getByText('General & Shifts').first()).toBeVisible({ timeout: 10000 });

    await clickSettingsToolbarButton(page, /edit settings/i);
    const modal = page.locator('.modal-dialog, [role="dialog"]').first();
    await expect(modal).toBeVisible({ timeout: 8000 });

    // 1. Validation & Locking tab: Auto Lock Enabled OFF hides Lock Day of Month; ON restores it
    await modal.getByRole('tab', { name: /validation & locking/i }).first().click();
    const activeRulesPane = modal.locator('.tab-pane.active');
    const autoLockSwitch = activeRulesPane.getByLabel(/auto lock enabled/i).first();
    await expect(autoLockSwitch).toBeChecked();
    await expect(activeRulesPane.getByText(/lock day of month/i).first()).toBeVisible();

    await autoLockSwitch.uncheck();
    await expect(activeRulesPane.getByText(/lock day of month/i)).toHaveCount(0);

    await autoLockSwitch.check();
    await expect(activeRulesPane.getByText(/lock day of month/i).first()).toBeVisible();

    // 2. Punch Window tab: Any time ON hides minutes input; OFF reveals it with default 60
    await modal.getByRole('tab', { name: /punch window/i }).first().click();
    const activePunchPane = modal.locator('.tab-pane.active');
    const beforeGroup = getPunchLimitGroup(activePunchPane, /accept punches before shift start/i);
    const beforeAnySwitch = beforeGroup.locator('input[type="checkbox"]').first();
    await expect(beforeAnySwitch).not.toBeChecked();
    await expect(beforeGroup.locator('input[type="number"]').first()).toBeVisible();

    await beforeAnySwitch.check();
    await expect(beforeGroup.locator('input[type="number"]')).toHaveCount(0);

    await beforeAnySwitch.uncheck();
    await expect(beforeGroup.locator('input[type="number"]').first()).toBeVisible();
    await expect(beforeGroup.locator('input[type="number"]').first()).toHaveValue('60');
  });

  test('TC-AS-008: Reset Settings opens confirmation modal, Cancel aborts, and Confirm hits DELETE API [Checklist Cat 4, 6 & 7]', async ({ page }) => {
    let deleted = false;
    const deleteMocks = await setupAttendanceSettingsMocks(page, {
      onGetSettings: async (route) => {
        if (deleted) {
          await route.fulfill({
            status: 404,
            contentType: 'application/json',
            body: JSON.stringify({ detail: 'Not found.' }),
          });
        } else {
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify(AS_SETTINGS_COMPANY_1),
          });
        }
      },
      onDelete: async (route) => {
        deleted = true;
        await route.fulfill({ status: 204, body: '' });
      },
    });
    apiHits = deleteMocks.apiHits;

    await page.goto('/attendance/attendance-settings?company=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.getByText('General & Shifts').first()).toBeVisible({ timeout: 10000 });

    // Open Reset Settings -> Cancel aborts with zero DELETE hits
    await clickSettingsToolbarButton(page, /reset settings/i);
    const confirmModal = page.locator('.modal-dialog, [role="dialog"]').first();
    await expect(confirmModal).toBeVisible({ timeout: 8000 });
    await expect(confirmModal).toContainText(/confirm delete|permanently delete/i);

    await confirmModal.getByRole('button', { name: /cancel/i }).first().click();
    await expect(confirmModal).toBeHidden({ timeout: 5000 });
    expect(apiHits.remove.length).toBe(0);

    // Re-open -> Confirm Delete hits DELETE /attendance-settings/501/delete/
    await clickSettingsToolbarButton(page, /reset settings/i);
    await expect(confirmModal).toBeVisible({ timeout: 8000 });
    await confirmModal.getByRole('button', { name: /^delete$/i }).first().click();

    await expect
      .poll(
        () =>
          apiHits.remove.some(
            (h) =>
              h.method === 'DELETE' &&
              h.pathname === '/api/service_attendance/attendance-settings/501/delete/' &&
              /^Bearer\s+\S+/i.test(h.authHeader)
          ),
        { timeout: 8000 }
      )
      .toBe(true);

    // Page transitions cleanly to Pending Configuration / Initialize state
    await expect(page.getByText(/initialize attendance settings|pending configuration/i).first()).toBeVisible({
      timeout: 8000,
    });
  });

  test('TC-AS-009: Feature Audit History button opens history modal and hits GET model-history API [Checklist Cat 4 & 6]', async ({ page }) => {
    await page.goto('/attendance/attendance-settings?company=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.getByText('General & Shifts').first()).toBeVisible({ timeout: 10000 });

    await clickSettingsToolbarButton(page, /feature audit history/i);

    const modal = page.locator('.modal-dialog, [role="dialog"]').first();
    await expect(modal).toBeVisible({ timeout: 8000 });
    await expect
      .poll(
        () =>
          apiHits.modelHistory.some(
            (h) =>
              h.method === 'GET' &&
              h.pathname === '/api/service_attendance/attendance-settings/model-history/' &&
              /^Bearer\s+\S+/i.test(h.authHeader)
          ),
        { timeout: 8000 }
      )
      .toBe(true);
  });

  test('TC-AS-010: Record Audit History button opens record history modal and hits GET /501/history/ API [Checklist Cat 4 & 6]', async ({ page }) => {
    await page.goto('/attendance/attendance-settings?company=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.getByText('General & Shifts').first()).toBeVisible({ timeout: 10000 });

    await clickSettingsToolbarButton(page, /record audit history/i);

    const modal = page.locator('.modal-dialog, [role="dialog"]').first();
    await expect(modal).toBeVisible({ timeout: 8000 });
    await expect
      .poll(
        () =>
          apiHits.recordHistory.some(
            (h) =>
              h.method === 'GET' &&
              h.pathname === '/api/service_attendance/attendance-settings/501/history/' &&
              /^Bearer\s+\S+/i.test(h.authHeader)
          ),
        { timeout: 8000 }
      )
      .toBe(true);
  });

  test('TC-AS-011: Punch Window by Location table displays title, all 6 columns, default/override badges, and exact action buttons [Checklist Cat 1 & 5]', async ({ page }) => {
    await page.goto('/attendance/attendance-settings?company=1');
    await page.waitForLoadState('domcontentloaded');

    const locCard = page.locator('.card').filter({ hasText: 'Punch Window by Location' }).first();
    await expect(locCard).toBeVisible({ timeout: 10000 });

    const expectedCols = ['Location', 'Before shift', 'After shift', 'Day starts at', 'Source', 'Actions'];
    const headerRow = locCard.locator('table thead tr').first();
    for (const col of expectedCols) {
      await expect(headerRow.locator('th', { hasText: col }).first()).toBeVisible();
    }

    // Row 1: Head Office - Dhaka (Company default -> inherits 1h before shift, 2h after shift, 04:00 -> Override button)
    const dhakaRow = locCard.locator('table tbody tr').filter({ hasText: 'Head Office - Dhaka' }).first();
    await expect(dhakaRow).toBeVisible();
    await expect(dhakaRow).toContainText('1h before shift');
    await expect(dhakaRow).toContainText('2h after shift');
    await expect(dhakaRow).toContainText('04:00');
    await expect(dhakaRow).toContainText('Company default');
    await expect(dhakaRow.getByRole('button', { name: /^override$/i }).first()).toBeVisible();

    // Row 2: Chittagong Site Hub (Location override -> 30m before shift, 1h 30m after shift, 05:30 -> Edit & Remove buttons)
    const ctgRow = locCard.locator('table tbody tr').filter({ hasText: 'Chittagong Site Hub' }).first();
    await expect(ctgRow).toBeVisible();
    await expect(ctgRow).toContainText('30m before shift');
    await expect(ctgRow).toContainText('1h 30m after shift');
    await expect(ctgRow).toContainText('05:30');
    await expect(ctgRow).toContainText('Location override');
    await expect(ctgRow.getByRole('button', { name: /^edit$/i }).first()).toBeVisible();
    await expect(ctgRow.getByRole('button', { name: /^remove$/i }).first()).toBeVisible();
  });

  test('TC-AS-012: Creating a location punch window override opens modal and hits POST location-settings create API [Checklist Cat 3, 4 & 6]', async ({ page }) => {
    await page.goto('/attendance/attendance-settings?company=1');
    await page.waitForLoadState('domcontentloaded');

    const locCard = page.locator('.card').filter({ hasText: 'Punch Window by Location' }).first();
    const dhakaRow = locCard.locator('table tbody tr').filter({ hasText: 'Head Office - Dhaka' }).first();
    await expect(dhakaRow).toBeVisible({ timeout: 10000 });

    await dhakaRow.getByRole('button', { name: /^override$/i }).first().click();

    const modal = page.locator('.modal-dialog, [role="dialog"]').first();
    await expect(modal).toBeVisible({ timeout: 8000 });
    await expect(modal).toContainText(/punch window.*head office - dhaka/i);

    // Edit Before Shift minutes and Day Starts At
    const beforeGroup = getPunchLimitGroup(modal, /accept punches before shift start/i);
    await beforeGroup.locator('input[type="number"]').first().fill('45');
    await modal.locator('input[type="time"]').first().fill('03:00');

    await modal.getByRole('button', { name: /save override/i }).first().click();

    await expect
      .poll(
        () =>
          apiHits.locCreate.some(
            (h) =>
              h.method === 'POST' &&
              h.pathname === '/api/service_attendance/attendance-location-settings/create/' &&
              /^Bearer\s+\S+/i.test(h.authHeader)
          ),
        { timeout: 8000 }
      )
      .toBe(true);

    const createHit = apiHits.locCreate[apiHits.locCreate.length - 1];
    expect(Number(createHit.payload.company)).toBe(1);
    expect(Number(createHit.payload.location)).toBe(10);
    expect(Number(createHit.payload.punch_before_shift_minutes)).toBe(45);
    expect(String(createHit.payload.day_start_time)).toContain('03:00');
  });

  test('TC-AS-013: Editing an existing location punch window override pre-populates values and hits PATCH location-settings update API [Checklist Cat 3, 4 & 7]', async ({ page }) => {
    await page.goto('/attendance/attendance-settings?company=1');
    await page.waitForLoadState('domcontentloaded');

    const locCard = page.locator('.card').filter({ hasText: 'Punch Window by Location' }).first();
    const ctgRow = locCard.locator('table tbody tr').filter({ hasText: 'Chittagong Site Hub' }).first();
    await expect(ctgRow).toBeVisible({ timeout: 10000 });

    await ctgRow.getByRole('button', { name: /^edit$/i }).first().click();

    const modal = page.locator('.modal-dialog, [role="dialog"]').first();
    await expect(modal).toBeVisible({ timeout: 8000 });
    await expect(modal).toContainText(/punch window.*chittagong site hub/i);

    // Verify existing override values (30, 90, 05:30) are pre-populated
    const beforeGroup = getPunchLimitGroup(modal, /accept punches before shift start/i);
    const afterGroup = getPunchLimitGroup(modal, /accept punches after shift end/i);
    await expect(beforeGroup.locator('input[type="number"]').first()).toHaveValue('30');
    await expect(afterGroup.locator('input[type="number"]').first()).toHaveValue('90');
    await expect(modal.locator('input[type="time"]').first()).toHaveValue('05:30');

    // Update after-shift minutes -> PATCH /attendance-location-settings/901/update/
    await afterGroup.locator('input[type="number"]').first().fill('150');
    await modal.getByRole('button', { name: /update override/i }).first().click();

    await expect
      .poll(
        () =>
          apiHits.locUpdate.some(
            (h) =>
              h.method === 'PATCH' &&
              h.pathname === '/api/service_attendance/attendance-location-settings/901/update/' &&
              /^Bearer\s+\S+/i.test(h.authHeader)
          ),
        { timeout: 8000 }
      )
      .toBe(true);

    const updateHit = apiHits.locUpdate[apiHits.locUpdate.length - 1];
    expect(Number(updateHit.payload.punch_after_shift_minutes)).toBe(150);
  });

  test('TC-AS-014: Removing an existing location punch window override opens Confirm Remove modal, Cancel aborts, and Confirm hits DELETE API [Checklist Cat 4, 6 & 7]', async ({ page }) => {
    await page.goto('/attendance/attendance-settings?company=1');
    await page.waitForLoadState('domcontentloaded');

    const locCard = page.locator('.card').filter({ hasText: 'Punch Window by Location' }).first();
    const ctgRow = locCard.locator('table tbody tr').filter({ hasText: 'Chittagong Site Hub' }).first();
    await expect(ctgRow).toBeVisible({ timeout: 10000 });

    // Open Confirm Remove -> Cancel aborts
    await ctgRow.getByRole('button', { name: /^remove$/i }).first().click();
    const confirmModal = page.locator('.modal-dialog, [role="dialog"]').first();
    await expect(confirmModal).toBeVisible({ timeout: 8000 });
    await expect(confirmModal).toContainText(/confirm remove/i);
    await expect(confirmModal).toContainText('Chittagong Site Hub');

    await confirmModal.getByRole('button', { name: /cancel/i }).first().click();
    await expect(confirmModal).toBeHidden({ timeout: 5000 });
    expect(apiHits.locDelete.length).toBe(0);

    // Re-open -> Confirm Remove hits DELETE /attendance-location-settings/901/delete/
    await ctgRow.getByRole('button', { name: /^remove$/i }).first().click();
    await expect(confirmModal).toBeVisible({ timeout: 8000 });
    await confirmModal.getByRole('button', { name: /^remove$/i }).first().click();

    await expect
      .poll(
        () =>
          apiHits.locDelete.some(
            (h) =>
              h.method === 'DELETE' &&
              h.pathname === '/api/service_attendance/attendance-location-settings/901/delete/' &&
              /^Bearer\s+\S+/i.test(h.authHeader)
          ),
        { timeout: 8000 }
      )
      .toBe(true);
  });

  test('TC-AS-015: Numeric boundary validation enforces valid ranges on Work Hours (1-24), Lock Day (1-31), and Punch Minutes (0-1440) [Checklist Cat 2]', async ({ page }) => {
    await page.goto('/attendance/attendance-settings?company=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.getByText('General & Shifts').first()).toBeVisible({ timeout: 10000 });

    await clickSettingsToolbarButton(page, /edit settings/i);
    const modal = page.locator('.modal-dialog, [role="dialog"]').first();
    await expect(modal).toBeVisible({ timeout: 8000 });

    // 1. Standard Work Hours constraints (min=1, max=24)
    const hoursInput = modal.locator('.tab-pane.active input[type="number"]').first();
    expect(await hoursInput.getAttribute('min')).toBe('1');
    expect(await hoursInput.getAttribute('max')).toBe('24');
    await hoursInput.fill('30');
    expect(await hoursInput.evaluate((el) => el.checkValidity())).toBe(false);
    await hoursInput.fill('8');
    expect(await hoursInput.evaluate((el) => el.checkValidity())).toBe(true);

    // 2. Lock Day of Month constraints (min=1, max=31)
    await modal.getByRole('tab', { name: /validation & locking/i }).first().click();
    const lockInput = modal.locator('.tab-pane.active input[type="number"]').first();
    expect(await lockInput.getAttribute('min')).toBe('1');
    expect(await lockInput.getAttribute('max')).toBe('31');
    await lockInput.fill('45');
    expect(await lockInput.evaluate((el) => el.checkValidity())).toBe(false);
    await lockInput.fill('5');
    expect(await lockInput.evaluate((el) => el.checkValidity())).toBe(true);

    // 3. Punch Window minutes constraints (min=0, max=1440)
    await modal.getByRole('tab', { name: /punch window/i }).first().click();
    const beforeGroup = getPunchLimitGroup(modal.locator('.tab-pane.active'), /accept punches before shift start/i);
    const beforeInput = beforeGroup.locator('input[type="number"]').first();
    expect(await beforeInput.getAttribute('min')).toBe('0');
    expect(await beforeInput.getAttribute('max')).toBe('1440');
    await beforeInput.fill('-10');
    expect(await beforeInput.evaluate((el) => el.checkValidity())).toBe(false);
    await beforeInput.fill('1500');
    expect(await beforeInput.evaluate((el) => el.checkValidity())).toBe(false);
    await beforeInput.fill('60');
    expect(await beforeInput.evaluate((el) => el.checkValidity())).toBe(true);

    await modal.getByRole('button', { name: /cancel/i }).first().click();
    await expect(modal).toBeHidden({ timeout: 5000 });
  });

  test('TC-AS-016: Zero critical console or runtime errors occur across full Attendance Settings screen [Checklist Cat 8 & 10]', async ({ page }) => {
    await page.goto('/attendance/attendance-settings?company=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.getByText('General & Shifts').first()).toBeVisible({ timeout: 10000 });
    await expect(page.getByText('Punch Window by Location').first()).toBeVisible({ timeout: 10000 });

    // Open & close Edit Settings modal to confirm zero runtime issues during modal lifecycle
    await clickSettingsToolbarButton(page, /edit settings/i);
    const modal = page.locator('.modal-dialog, [role="dialog"]').first();
    await expect(modal).toBeVisible({ timeout: 8000 });
    await page.keyboard.press('Escape');
    await expect(modal).toBeHidden({ timeout: 5000 });

    assertNoConsoleErrors(consoleErrors);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// SUITE 2: Edge-Case, Error Handling, Auth, RBAC & Responsive Suite (V3)
// ─────────────────────────────────────────────────────────────────────────────
test.describe('Attendance Settings V3 — Edge-Case, Error Handling, Auth & Responsive Suite', () => {
  test('TC-AS-V3-001: Empty company locations list renders "No locations for this company." cleanly without crashing [Checklist Cat 5]', async ({ page }) => {
    const { consoleErrors } = await setupAttendanceSettingsMocks(page, {
      onLocList: async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify([]),
        });
      },
    });

    await page.goto('/attendance/attendance-settings?company=1');
    await page.waitForLoadState('domcontentloaded');

    const locCard = page.locator('.card').filter({ hasText: 'Punch Window by Location' }).first();
    await expect(locCard).toBeVisible({ timeout: 10000 });
    await expect(locCard).toContainText(/no locations for this company/i);
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-AS-V3-002: Dashboard hides Lock Day of Month when Auto Lock is disabled and formats 0/null punch limits cleanly [Checklist Cat 1 & 5]', async ({ page }) => {
    const { consoleErrors } = await setupAttendanceSettingsMocks(page, {
      onGetSettings: async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            ...AS_SETTINGS_COMPANY_1,
            auto_lock_enabled: false,
            punch_before_shift_minutes: 0,    // "From shift start"
            punch_after_shift_minutes: null,  // "Any time"
            day_start_time: '00:00:00',
          }),
        });
      },
    });

    await page.goto('/attendance/attendance-settings?company=1');
    await page.waitForLoadState('domcontentloaded');

    const rulesCard = page.locator('.card').filter({ hasText: 'Rules & Control' }).first();
    await expect(rulesCard).toBeVisible({ timeout: 10000 });
    await expect(rulesCard).toContainText('Auto Lock Enabled');
    await expect(rulesCard).not.toContainText('Lock Day of Month');

    const punchCard = page.locator('.card').filter({ hasText: /^Punch Window(?! by Location)/i }).first();
    await expect(punchCard).toContainText('From shift start');
    await expect(punchCard).toContainText('Any time');
    await expect(punchCard).toContainText('00:00');
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-AS-V3-003: Frontend handles HTTP 500 load error and HTTP 400 update error gracefully [Checklist Cat 4]', async ({ page }) => {
    let failLoad = true;
    await setupAttendanceSettingsMocks(page, {
      onGetSettings: async (route) => {
        if (failLoad) {
          await route.fulfill({
            status: 500,
            contentType: 'application/json',
            body: JSON.stringify({ detail: 'Internal server error while loading settings.' }),
          });
        } else {
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify(AS_SETTINGS_COMPANY_1),
          });
        }
      },
      onUpdate: async (route) => {
        await route.fulfill({
          status: 400,
          contentType: 'application/json',
          body: JSON.stringify({ error: 'Invalid standard work hours configuration.' }),
        });
      },
    });

    // Part A: 500 error on settings fetch must display error alert and not white-screen
    await page.goto('/attendance/attendance-settings?company=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('body')).not.toContainText(/application error: a client-side exception/i);
    await expect(page.locator('.alert, [role="alert"], [role="status"]').first()).toBeVisible({ timeout: 10000 });

    // Part B: 400 error on update displays toast/error and keeps modal intact
    failLoad = false;
    await page.reload();
    await page.waitForLoadState('domcontentloaded');
    await expect(page.getByText('General & Shifts').first()).toBeVisible({ timeout: 10000 });

    await clickSettingsToolbarButton(page, /edit settings/i);
    const modal = page.locator('.modal-dialog, [role="dialog"]').first();
    await expect(modal).toBeVisible({ timeout: 8000 });
    await modal.getByRole('button', { name: /update settings/i }).first().click();

    await expect(
      page.locator('[role="status"], [role="alert"], .alert, .text-danger').filter({ hasText: /invalid|failed|error/i }).first()
    ).toBeVisible({ timeout: 5000 });
  });

  test('TC-AS-V3-004: Unauthenticated user accessing /attendance/attendance-settings is redirected to /auth/sign-in [Checklist Cat 9]', async ({ browser }) => {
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

    await page.goto('/attendance/attendance-settings');
    await expect(page).toHaveURL(/\/auth\/sign-in/, { timeout: 15000 });
    await unauthContext.close();
  });

  test('TC-AS-V3-005: Read-only user sees dashboard cards but cannot see Edit, Reset, Override, or Remove controls [Checklist Cat 9]', async ({ browser }) => {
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

    // Grant ONLY view=true; deny create, update, delete, audit-view, audit-view-model
    await page.route('**/api/service_permission/**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          results: [
            { feature_name: 'attendance-settings', action_name: 'view', has_permission: true },
            { feature_name: 'attendance-settings', action_name: 'create', has_permission: false },
            { feature_name: 'attendance-settings', action_name: 'update', has_permission: false },
            { feature_name: 'attendance-settings', action_name: 'delete', has_permission: false },
            { feature_name: 'attendance-settings', action_name: 'audit-view', has_permission: false },
            { feature_name: 'attendance-settings', action_name: 'audit-view-model', has_permission: false },
          ],
        }),
      });
    });

    await page.route('**/api/service_attendance/attendance-settings/utils/**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          companies: AS_COMPANIES,
          tracking_methods: AS_CHOICES.tracking_methods,
          day_choices: AS_CHOICES.day_choices,
        }),
      });
    });
    await page.route('**/api/service_attendance/attendance-settings/get-attendance-settings/**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(AS_SETTINGS_COMPANY_1),
      });
    });
    await page.route('**/api/service_attendance/attendance-location-settings/list/**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(AS_LOCATIONS_COMPANY_1),
      });
    });

    await page.goto('/attendance/attendance-settings?company=1');
    await page.waitForLoadState('domcontentloaded');

    // View works -> dashboard cards & location rows display
    await expect(page.getByText('General & Shifts').first()).toBeVisible({ timeout: 10000 });
    await expect(page.getByText('Punch Window by Location').first()).toBeVisible();
    await expect(page.getByText('Head Office - Dhaka').first()).toBeVisible();

    // Mutation controls must NOT exist for read-only user
    await expect(page.getByRole('button', { name: /edit settings/i })).toHaveCount(0);
    await expect(page.getByRole('button', { name: /reset settings/i })).toHaveCount(0);

    const locCard = page.locator('.card').filter({ hasText: 'Punch Window by Location' }).first();
    await expect(locCard.getByRole('button', { name: /^override$/i })).toHaveCount(0);
    await expect(locCard.getByRole('button', { name: /^edit$/i })).toHaveCount(0);
    await expect(locCard.getByRole('button', { name: /^remove$/i })).toHaveCount(0);

    await readOnlyContext.close();
  });

  test('TC-AS-V3-006: Attendance Settings renders cleanly on Mobile (375x812) and Tablet (768x1024) with no horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    const { consoleErrors } = await setupAttendanceSettingsMocks(page);

    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/attendance/attendance-settings?company=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.getByText('General & Shifts').first()).toBeVisible({ timeout: 10000 });

    const mobileOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    );
    expect(mobileOverflow, `Mobile horizontal overflow detected: ${mobileOverflow}px`).toBeLessThanOrEqual(16);

    await page.setViewportSize({ width: 768, height: 1024 });
    await page.waitForTimeout(250);
    await expect(page.getByText('Punch Window by Location').first()).toBeVisible();

    const tabletOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    );
    expect(tabletOverflow, `Tablet horizontal overflow detected: ${tabletOverflow}px`).toBeLessThanOrEqual(16);

    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-AS-V3-007: Attendance Settings renders cleanly across all Mobile & Tablet viewports (360px to 1024px) with no horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    const { consoleErrors } = await setupAttendanceSettingsMocks(page);

    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto('/attendance/attendance-settings?company=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.getByText('General & Shifts').first()).toBeVisible({ timeout: 10000 });

    await assertResponsiveViewports(page, RESPONSIVE_VIEWPORTS_MOBILE_TABLET, async () => {
      await expect(page.getByText('General & Shifts').first()).toBeVisible();
      await expect(page.getByText('Punch Window by Location').first()).toBeVisible();
    });

    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-AS-V3-008: Attendance Settings renders cleanly across 12", 13", 14", 15", and 16" Laptop screens with no horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    const { consoleErrors } = await setupAttendanceSettingsMocks(page);

    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto('/attendance/attendance-settings?company=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.getByText('General & Shifts').first()).toBeVisible({ timeout: 10000 });

    await assertResponsiveViewports(page, RESPONSIVE_VIEWPORTS_LAPTOPS, async () => {
      await expect(page.getByText('General & Shifts').first()).toBeVisible();
      await expect(page.getByText('Punch Window by Location').first()).toBeVisible();
    });

    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-AS-V3-009: Attendance Settings renders cleanly across 24" FHD, 27" 2K, 34" Ultrawide, and 32" 4K Desktop Monitors [Checklist Cat 8]', async ({ page }) => {
    const { consoleErrors } = await setupAttendanceSettingsMocks(page);

    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto('/attendance/attendance-settings?company=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.getByText('General & Shifts').first()).toBeVisible({ timeout: 10000 });

    await assertResponsiveViewports(page, RESPONSIVE_VIEWPORTS_MONITORS, async () => {
      await expect(page.getByText('General & Shifts').first()).toBeVisible();
      await expect(page.getByText('Punch Window by Location').first()).toBeVisible();
    });

    assertNoConsoleErrors(consoleErrors);
  });

  // ───────────────────────────────────────────────────────────────────────────
  // DEEP FRONTEND EDGE CASES (Strict 5-Section Structural Check, Access Denied,
  // Esc/X Modal Dismiss, Loading Spinner, Override/Delete HTTP Error Resilience)
  // ───────────────────────────────────────────────────────────────────────────
  test('TC-AS-V3-010: Attendance Settings page displays all 5 exact section titles (4 configuration cards + 1 "Punch Window by Location" table) [Checklist Cat 1 & 5]', async ({ page }) => {
    const { apiHits, consoleErrors } = await setupAttendanceSettingsMocks(page);

    await page.goto('/attendance/attendance-settings?company=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.getByText('Punch Window by Location').first()).toBeVisible({ timeout: 10000 });

    // Strictly verify all 4 configuration card titles + 1 location table card title (5 sections total)
    const expectedSectionTitles = [
      'General & Shifts',
      'Tracking & Access',
      'Rules & Control',
      'Punch Window',
      'Punch Window by Location',
    ];
    for (const title of expectedSectionTitles) {
      const card = page
        .locator('.card:visible')
        .filter({ has: page.locator('.card-header, h5, h6', { hasText: new RegExp(`^${title}$`, 'i') }) })
        .first();
      await expect(card, `Expected section card "${title}" to be visible with exact title`).toBeVisible({ timeout: 5000 });
    }

    // Exactly 1 visible data table ("Punch Window by Location")
    await expect(page.locator('table:visible')).toHaveCount(1);
    const tableCard = page.locator('.card:visible').filter({ has: page.locator('table:visible') }).first();
    await expect(tableCard.locator('.card-header').first()).toContainText(/Punch Window by Location/i);

    expect(apiHits.unexpected).toEqual([]);
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-AS-V3-011: Authenticated user with view=false permission sees Access Denied and zero settings cards or location rows are exposed [Checklist Cat 7]', async ({ browser }) => {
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
            { feature_name: 'attendance-settings', action_name: 'view', has_permission: false },
          ],
        }),
      });
    });

    await page.goto('/attendance/attendance-settings?company=1');
    await page.waitForLoadState('domcontentloaded');

    await expect(
      page.getByText(/access denied|don't have permission|no permission|unauthorized/i).first()
    ).toBeVisible({ timeout: 10000 });
    await expect(page.getByText('General & Shifts')).toHaveCount(0);
    await expect(page.locator('table tbody tr')).toHaveCount(0);

    await deniedContext.close();
  });

  test('TC-AS-V3-012: Edit Settings and Location Override modals close cleanly via Escape key and header close (x) button without submitting [Checklist Cat 6]', async ({ page }) => {
    const { apiHits, consoleErrors } = await setupAttendanceSettingsMocks(page);

    await page.goto('/attendance/attendance-settings?company=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.getByText('Punch Window by Location').first()).toBeVisible({ timeout: 10000 });

    // 1. Edit Settings modal -> close via header (x) button
    await clickSettingsToolbarButton(page, /edit settings/i);
    let modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 8000 });
    await modal.locator('.modal-header .btn-close').first().click();
    await expect(modal).toBeHidden({ timeout: 5000 });
    expect(apiHits.update.length, 'Dismissing Edit Settings via (x) must not hit PATCH').toBe(0);

    // 2. Location Override modal -> close via Escape key, then re-open and close via header (x) button
    const locCard = page.locator('.card').filter({ hasText: 'Punch Window by Location' }).first();
    const dhakaRow = locCard.locator('table tbody tr').filter({ hasText: 'Head Office - Dhaka' }).first();
    await dhakaRow.getByRole('button', { name: /^override$/i }).first().click();

    modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 8000 });
    await page.keyboard.press('Escape');
    await expect(modal).toBeHidden({ timeout: 5000 });

    await dhakaRow.getByRole('button', { name: /^override$/i }).first().click();
    modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 8000 });
    await modal.locator('.modal-header .btn-close').first().click();
    await expect(modal).toBeHidden({ timeout: 5000 });

    expect(apiHits.locCreate.length, 'Dismissing Location Override via Esc / (x) must not hit POST').toBe(0);
    expect(apiHits.unexpected).toEqual([]);
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-AS-V3-013: Loading spinner appears cleanly while Attendance Settings API is pending and clears once cards render [Checklist Cat 4 & 6]', async ({ page }) => {
    let releaseSettings;
    const settingsGate = new Promise((resolve) => { releaseSettings = resolve; });
    let settingsCalls = 0;

    const { apiHits, consoleErrors } = await setupAttendanceSettingsMocks(page, {
      onGetSettings: async (route) => {
        settingsCalls += 1;
        if (settingsCalls === 1) await settingsGate;
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(AS_SETTINGS_COMPANY_1),
        });
      },
    });

    await page.goto('/attendance/attendance-settings?company=1');
    await page.waitForLoadState('domcontentloaded');
    await expect.poll(() => settingsCalls, { timeout: 10000 }).toBeGreaterThanOrEqual(1);

    await expect(
      page
        .locator(
          '.spinner-border:visible, [role="status"]:visible, .placeholder:visible, .skeleton-table-row:visible, [class*="skeleton" i]:visible, table:visible thead th:empty'
        )
        .or(page.getByText(/loading/i))
        .first()
    ).toBeVisible({ timeout: 5000 });

    releaseSettings();
    await expect(page.getByText('General & Shifts').first()).toBeVisible({ timeout: 10000 });

    expect(apiHits.unexpected).toEqual([]);
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-AS-V3-014: Frontend handles HTTP 400 on Location Override Create and HTTP 500 on Settings Reset (DELETE) gracefully without crashing [Checklist Cat 4 & 9]', async ({ page }) => {
    const { apiHits } = await setupAttendanceSettingsMocks(page, {
      onLocCreate: async (route) => {
        await route.fulfill({
          status: 400,
          contentType: 'application/json',
          body: JSON.stringify({ error: 'Invalid punch window minutes for this location.' }),
        });
      },
      onDelete: async (route) => {
        await route.fulfill({
          status: 500,
          contentType: 'application/json',
          body: JSON.stringify({ error: 'Failed to reset attendance settings.' }),
        });
      },
    });

    await page.goto('/attendance/attendance-settings?company=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.getByText('Punch Window by Location').first()).toBeVisible({ timeout: 10000 });

    // 1. Trigger HTTP 400 on POST /attendance-location-settings/create/ -> modal stays open, zero crash
    const locCard = page.locator('.card').filter({ hasText: 'Punch Window by Location' }).first();
    const dhakaRow = locCard.locator('table tbody tr').filter({ hasText: 'Head Office - Dhaka' }).first();
    await dhakaRow.getByRole('button', { name: /^override$/i }).first().click();

    let modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 8000 });
    await modal.getByRole('button', { name: /save override/i }).first().click();

    await page.waitForTimeout(700);
    expect(apiHits.locCreate.length, 'Expected POST /attendance-location-settings/create/ to be attempted').toBe(1);
    await expect(modal).toBeVisible();
    expect(await page.locator('body').innerText()).not.toMatch(/Application error: a client-side exception/i);

    await modal.getByRole('button', { name: /cancel/i }).first().click();
    await expect(modal).toBeHidden({ timeout: 5000 });

    // 2. Trigger HTTP 500 on DELETE /attendance-settings/501/delete/ -> dashboard stays intact, zero crash
    await clickSettingsToolbarButton(page, /reset settings/i);
    modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 8000 });
    await modal.getByRole('button', { name: /delete|reset|confirm/i }).last().click();

    await page.waitForTimeout(700);
    expect(apiHits.remove.length, 'Expected DELETE /attendance-settings/501/delete/ to be attempted').toBe(1);
    expect(await page.locator('body').innerText()).not.toMatch(/Application error: a client-side exception/i);
    await expect(page.getByText('General & Shifts').first()).toBeVisible();

    expect(apiHits.unexpected).toEqual([]);
  });

  test('TC-AS-V3-015: Edit Settings prevents double-submit, preserves values on 400 error, resets dirty fields on Cancel->Reopen, and Hard Reload keeps selected company [Checklist Cat 3, 7 & 10]', async ({ page }) => {
    let releasePatch;
    const patchGate = new Promise((resolve) => { releasePatch = resolve; });
    let patchMode = '400';
    let patchCount = 0;

    const { apiHits } = await setupAttendanceSettingsMocks(page, {
      onUpdate: async (route) => {
        patchCount += 1;
        if (patchMode === '400') {
          await route.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ error: 'Invalid work hours.' }) });
          return;
        }
        await patchGate;
        await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ id: 501, default_work_hours_per_day: 9 }) });
      },
    });

    await page.goto('/attendance/attendance-settings?company=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.getByText('General & Shifts').first()).toBeVisible({ timeout: 10000 });

    // 1. Edit -> modify value -> Cancel -> Reopen must NOT leak stale dirty input (TC-FE-079)
    await clickSettingsToolbarButton(page, /edit settings/i);
    let modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 8000 });
    const firstNumInput = modal.locator('input[type="number"]').first();
    const originalVal = await firstNumInput.inputValue();
    await firstNumInput.fill('11');
    await modal.getByRole('button', { name: /cancel/i }).first().click();
    await expect(modal).toBeHidden({ timeout: 5000 });

    await clickSettingsToolbarButton(page, /edit settings/i);
    modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 8000 });
    await expect(modal.locator('input[type="number"]').first()).toHaveValue(originalVal);

    // 2. HTTP 400 preserves user-typed value (TC-FE-028)
    await modal.locator('input[type="number"]').first().fill('9');
    const updateBtn = modal.getByRole('button', { name: /update settings|save/i }).first();
    await updateBtn.click();
    await expect.poll(() => patchCount, { timeout: 8000 }).toBe(1);
    await expect(modal).toBeVisible();
    await expect(modal.locator('input[type="number"]').first()).toHaveValue('9');
    await expect(updateBtn).toBeEnabled({ timeout: 5000 });
    await page.waitForTimeout(350);

    // 3. Slow 200 PATCH prevents duplicate submission on rapid click (TC-FE-029)
    patchMode = '200-slow';
    await updateBtn.click();
    await expect.poll(() => patchCount, { timeout: 8000 }).toBe(2);
    if (await updateBtn.isEnabled().catch(() => false)) {
      await updateBtn.click({ force: true }).catch(() => {});
    }
    await page.waitForTimeout(250);
    expect(patchCount, 'Double-clicking Update Settings must NOT fire duplicate PATCH').toBe(2);
    releasePatch();
    await expect(modal).toBeHidden({ timeout: 8000 });

    // 4. Hard Reload (F5) preserves ?company=1 cleanly (TC-FE-102)
    await page.reload();
    await page.waitForLoadState('domcontentloaded');
    await expect(page.getByText('General & Shifts').first()).toBeVisible({ timeout: 10000 });
    expect(apiHits.unexpected).toEqual([]);
  });
});
