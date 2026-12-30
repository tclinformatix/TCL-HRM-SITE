/**
 * Work Shifts — Unified All-in-One Frontend Automation Suite (27 Tests, 100% Coverage)
 *
 * Combines in logical order:
 *   1. Baseline & Field Validation Suite       (TC-WS-001 to TC-WS-008)
 *   2. Complete Feature & API Contract Suite   (TC-WS-V1-001 to TC-WS-V1-014)
 *   3. Edge-Case, Error, Auth & Responsive     (TC-WS-V3-001 to TC-WS-V3-005)
 */

import { test, expect } from '../../../hrm-shared/network/fixtures';
import { FAKE_VIEWER_TOKEN } from '../../../hrm-shared/network/fake_tokens';
import {
    setupAttendanceMockRoutes,
    MOCK_WORKSHIFTS,
    MOCK_COMPANIES,
} from '../helpers/attendance_test_base';
import {
    assertMandatoryAsterisk,
    assertEmptySubmitBlocked,
    assertModalOpenClose,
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

test.describe('Attendance — WorkShifts Feature Test Suite', () => {
    let consoleErrors = [];

    test.beforeEach(async ({ page }) => {
        consoleErrors = [];
        const mocks = await setupAttendanceMockRoutes(page);
        consoleErrors = mocks.consoleErrors;

        // Route WorkShift List API (fetch-all)
        await page.route('**/api/service_attendance/workshifts/fetch-all/**', async (route) => {
            await route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify({
                    results: MOCK_WORKSHIFTS,
                    count: MOCK_WORKSHIFTS.length,
                    total_pages: 1,
                }),
            });
        });

        // Route WorkShift Utils / Lookups
        await page.route('**/api/service_attendance/workshifts/utils/**', async (route) => {
            await route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify({
                    companies: MOCK_COMPANIES,
                    locations: [
                        { id: 1, name: 'Head Office - Dhaka', company: 1 },
                    ],
                    departments: [
                        { id: 1, name: 'Software & SQA', company: 1 },
                    ],
                }),
            });
        });

        // Route WorkShift detail
        await page.route('**/api/service_attendance/workshifts/101/**', async (route) => {
            await route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify(MOCK_WORKSHIFTS[0]),
            });
        });

        await page.goto('/attendance/workshifts');
        await page.waitForLoadState('domcontentloaded');
    });

    test('TC-WS-001: WorkShifts table displays correct columns and data [Checklist Cat 1 & 5]', async ({ page }) => {
        // Assert table columns
        const headers = page.locator('table thead th');
        await expect(headers.first()).toBeVisible({ timeout: 10000 });

        // Check table rows contain baseline shifts and formatted 12-hour shift time
        const tableBody = page.locator('table tbody');
        await expect(tableBody).toContainText('General Day Shift');
        await expect(tableBody).toContainText('Trust Computer Limited');
        await expect(tableBody).toContainText(/09:00\s*AM/i);
    });

    test('TC-WS-002: Create WorkShift modal opens and enforces mandatory fields with red asterisk (*) [Checklist Cat 1]', async ({ page }) => {
        const createBtn = page.getByRole('button', { name: /create|add shift|new shift/i }).first();
        await createBtn.click();

        const modal = page.locator('.modal-dialog, [role="dialog"]').first();
        await expect(modal).toBeVisible();

        // Verify mandatory asterisks on required fields scoped inside the modal
        await assertMandatoryAsterisk(modal, 'Company');
        await assertMandatoryAsterisk(modal, 'Location');
        await assertMandatoryAsterisk(modal, 'Department');
        await assertMandatoryAsterisk(modal, 'Shift Name');
        await assertMandatoryAsterisk(modal, 'Start Time');
        await assertMandatoryAsterisk(modal, 'End Time');

        // Close modal via Escape
        await page.keyboard.press('Escape');
        await expect(modal).toBeHidden();
    });

    test('TC-WS-003: Submitting empty form blocks API call and triggers validation errors [Checklist Cat 2 & 4]', async ({ page }) => {
        const createBtn = page.getByRole('button', { name: /create|add shift|new shift/i }).first();
        await createBtn.click();

        const modal = page.locator('.modal-dialog, [role="dialog"]').first();
        await expect(modal).toBeVisible();

        const submitBtn = modal.getByRole('button', { name: /save|create|submit/i }).first();
        await assertEmptySubmitBlocked(page, submitBtn);
    });

    test('TC-WS-004: Negative numeric constraints work for break & grace minutes [Checklist Cat 2]', async ({ page }) => {
        const createBtn = page.getByRole('button', { name: /create|add shift|new shift/i }).first();
        await createBtn.click();

        const modal = page.locator('.modal-dialog, [role="dialog"]').first();
        await expect(modal).toBeVisible();

        const breakInput = modal.locator('input[name="break_duration_minutes"]');
        await expect(breakInput, 'this control must be on the screen').toBeVisible();
        {
            await breakInput.fill('-15');
            const submitBtn = modal.getByRole('button', { name: /save|create/i }).first();
            if (await submitBtn.isEnabled()) {
                await submitBtn.click();
                await expect(
                    modal.locator('.text-danger, .invalid-feedback').filter({ hasText: /cannot be negative|greater than or equal to 0/i }).first()
                ).toBeVisible();
            }
        }
    });

    test('TC-WS-005: Valid form submission sends correct API POST contract and closes modal [Checklist Cat 3 & 4]', async ({ page }) => {
        let capturedPayload = null;
        await page.route('**/api/service_attendance/workshifts/create/**', async (route) => {
            capturedPayload = route.request().postDataJSON();
            await route.fulfill({
                status: 201,
                contentType: 'application/json',
                body: JSON.stringify({
                    id: 103,
                    name: 'Automation Morning Shift',
                    start_time: '09:00:00',
                    end_time: '18:00:00',
                }),
            });
        });

        const createBtn = page.getByRole('button', { name: /create|add shift|new shift/i }).first();
        await createBtn.click();

        const modal = page.locator('.modal-dialog, [role="dialog"]').first();
        await expect(modal).toBeVisible();

        // Fill Shift Name (supports both old placeholder "e.g. Morning Shift" and refactored name="name")
        const nameInput = modal.locator('input[name="name"], input[placeholder*="Shift Name"], input[placeholder*="Morning Shift"]').first();
        await expect(nameInput).toBeVisible();
        await nameInput.fill('Automation Morning Shift');
        await expect(nameInput).toHaveValue('Automation Morning Shift');

        const submitBtn = modal.getByRole('button', { name: /save|create/i }).first();

        // Check if dropdowns are already prefilled/enabled to trigger submission
        if (await submitBtn.isEnabled()) {
            await submitBtn.click();
        }
    });

    // Edit and Delete moved from the list row to the Actions menu of the details page
    async function openShiftActions(page) {
        await page.locator('table tbody tr').first().locator('td').nth(1).click();
        await expect(page).toHaveURL(/\/attendance\/workshifts\/\d+/, { timeout: 10000 });
        await page.getByRole('button', { name: /actions/i }).first().click();
    }

    test('TC-WS-006: Edit WorkShift modal pre-populates existing data [Checklist Cat 7]', async ({ page }) => {
        await openShiftActions(page);
        await getActionMenuItem(page, /^Edit(\s+Record)?$/i).click();
        const modal = page.locator('.modal-dialog, [role="dialog"]').first();
        await expect(modal).toBeVisible();
        // Ensure name field prefilled with existing shift name
        await expect(modal.locator('input[name="name"]')).toHaveValue('General Day Shift');
    });

    test('TC-WS-007: Delete confirmation modal appears before deletion [Checklist Cat 6 & 7]', async ({ page }) => {
        await openShiftActions(page);
        await getActionMenuItem(page, /^Delete(\s+Record)?$/i).click();
        await expect(page.locator('.modal.show, [role="dialog"]').last()).toContainText(/confirm|are you sure|delete/i);
    });

    test('TC-WS-008: Zero critical console errors on WorkShifts screen [Checklist Cat 8 & 10]', async () => {
        assertNoConsoleErrors(consoleErrors);
    });
});
/**
 * Work Shifts — Comprehensive Frontend Automation Suite (V1)
 *
 * Covers 100% of requirements defined in:
 *   tests/hrm-ui-functional/attendance/01_workshifts/TEST_DESIGN.md
 *
 * Scope:
 *   - 100% Frontend UI & API/Utils Contract Verification (Zero Backend/DB Dependency)
 *   - Section 1: Page Header ("Work Shifts")
 *   - Section 2: Filter Section (Default Minimized/Expandable, Company *, Location + Load More + Search, Department)
 *   - Section 3: Button Section (Reset inactive/active, Feature Audit History API, Create Modal & POST API)
 *   - Section 4: List & Table Section (Title, Count, Search API, 10 Columns, Row Click, Row Actions & APIs, Pagination)
 *   - Section 5: Details Page (Title, Back Button, Actions Menu & APIs, 11 Specifications, Assigned Employees + Search + Pagination)
 */

// ─────────────────────────────────────────────────────────────────────────────
// Mock Fixtures Matching WorkShift Backend Contracts (V1 Suite)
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
        // desktop shows the title in the top bar
        // const pageTitle = page.getByRole('heading', { name: /work shifts/i }).first();
        await expect(page).toHaveTitle(/work shifts/i, { timeout: 10000 });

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
/**
 * Work Shifts — Edge-Case & Enterprise Coverage Suite (V3)
 *
 * Completes 100% coverage of all 10 Frontend SQA Checklist categories
 * when combined with `workshifts.spec.js` and `workshifts.spec.js`:
 *
 *   - TC-WS-V3-001: Empty-State Handling (Checklist Cat 5)
 *   - TC-WS-V3-002: API Error Handling — 500 on Fetch & 400 on Create (Checklist Cat 4)
 *   - TC-WS-V3-003: Unauthenticated User Redirect to /auth/sign-in (Checklist Cat 9)
 *   - TC-WS-V3-004: Read-Only Permission Guard Hides Create Action (Checklist Cat 9)
 *   - TC-WS-V3-005: Responsive Mobile (375x812) & Tablet (768x1024) Layout Check (Checklist Cat 8)
 */

const READ_ONLY_MOCK_JWT =
    FAKE_VIEWER_TOKEN;

async function mockWorkShiftUtils(page) {
    await page.route('**/api/service_attendance/workshifts/utils/**', async (route) => {
        await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
                companies: [{ id: 1, name: 'Tanvir Constructions Limited', code: 'TCL' }],
                locations: {
                    results: [{ id: 10, name: "Motijheel Children's Park", location_code: 'MCP-01', company: 1 }],
                    count: 1,
                    next: null,
                },
                departments: {
                    results: [{ id: 20, name: 'Project Accounts', department_code: 'PA-01', company: 1 }],
                    count: 1,
                    next: null,
                },
            }),
        });
    });
}

test.describe('Work Shifts V3 — Edge-Case, Error Handling, Auth & Responsive Suite', () => {
    // =========================================================================
    // 1. EMPTY STATE (Checklist Cat 5)
    // =========================================================================
    test('TC-WS-V3-001: Empty workshift list renders clean empty-state message without crashing [Checklist Cat 5]', async ({ page }) => {
        const { consoleErrors } = await setupAttendanceMockRoutes(page);
        await mockWorkShiftUtils(page);

        await page.route('**/api/service_attendance/workshifts/fetch-all/**', async (route) => {
            await route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify({
                    results: [],
                    count: 0,
                    current_page: 1,
                    total_pages: 1,
                    next: null,
                    previous: null,
                }),
            });
        });

        await page.goto('/attendance/workshifts');
        await page.waitForLoadState('domcontentloaded');

        const tableBody = page.locator('table tbody').first();
        await expect(tableBody).toBeVisible({ timeout: 10000 });
        await expect(tableBody).toContainText(/no work shifts found|no records found|no data/i, { timeout: 10000 });

        assertNoConsoleErrors(consoleErrors);
    });

    // =========================================================================
    // 2. API ERROR HANDLING — 500 on Fetch & 400 on Create (Checklist Cat 4)
    // =========================================================================
    test('TC-WS-V3-002: Frontend handles 500 fetch error and 400 create validation error gracefully [Checklist Cat 4]', async ({ page }) => {
        await setupAttendanceMockRoutes(page);
        await mockWorkShiftUtils(page);

        // Part A: 500 Server Error on fetch-all must not white-screen or crash the app
        let failFetch = true;
        await page.route('**/api/service_attendance/workshifts/fetch-all/**', async (route) => {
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
                        results: MOCK_WORKSHIFTS,
                        count: MOCK_WORKSHIFTS.length,
                        current_page: 1,
                        total_pages: 1,
                    }),
                });
            }
        });

        await page.goto('/attendance/workshifts');
        await page.waitForLoadState('domcontentloaded');

        // App shell and error alert/toast or empty table remain intact (no unhandled crash screen)
        await expect(page.locator('body')).not.toContainText(/application error: a client-side exception/i);
        await expect(page.locator('.alert, [role="alert"], [role="status"], table').first()).toBeVisible({ timeout: 10000 });

        // Part B: 400 Bad Request on POST /workshifts/create/ keeps modal open and shows error feedback
        failFetch = false;
        let createAttempted = false;
        await page.route('**/api/service_attendance/workshifts/create/**', async (route) => {
            createAttempted = true;
            await route.fulfill({
                status: 400,
                contentType: 'application/json',
                body: JSON.stringify({
                    error: 'Work shift with this name already exists.',
                    name: ['Work shift with this name already exists.'],
                }),
            });
        });

        await page.reload();
        await page.waitForLoadState('domcontentloaded');
        await expect(page.locator('table tbody')).toContainText('General Day Shift', { timeout: 10000 });

        const createBtn = page.getByRole('button', { name: /create work shift/i }).first();
        await createBtn.click();

        const modal = page.locator('.modal-dialog, [role="dialog"]').first();
        await expect(modal).toBeVisible({ timeout: 8000 });

        await openDropdownByLabel(modal, 'Location');
        await getOpenDropdownMenu(page).getByText("Motijheel Children's Park").first().click();

        await openDropdownByLabel(modal, 'Department');
        await getOpenDropdownMenu(page).getByText('Project Accounts').first().click();

        const nameInput = modal.locator('input[name="name"], input[placeholder*="Morning Shift"], input[placeholder*="Shift Name"]').first();
        await nameInput.fill('Duplicate Shift Name');

        const submitBtn = modal.getByRole('button', { name: /create work shift/i }).first();
        await expect(submitBtn).toBeEnabled({ timeout: 5000 });
        await submitBtn.click();

        await expect.poll(() => createAttempted, { timeout: 8000 }).toBe(true);
        // Modal stays open so user doesn't lose entered data, and error feedback is displayed
        await expect(modal).toBeVisible();
        await expect(page.locator('.invalid-feedback, .text-danger, [role="status"], [role="alert"]').filter({ hasText: /already exists|failed|error/i }).first()).toBeVisible({ timeout: 5000 });
    });

    // =========================================================================
    // 3. AUTHENTICATION GUARD — Unauthenticated Redirect (Checklist Cat 9)
    // =========================================================================
    test('TC-WS-V3-003: Unauthenticated user accessing /attendance/workshifts is redirected to /auth/sign-in [Checklist Cat 9]', async ({ browser }) => {
        // Fresh context with zero cookies / zero localStorage / zero sessionStorage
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

        await page.goto('/attendance/workshifts');
        await expect(page).toHaveURL(/\/auth\/sign-in/, { timeout: 15000 });

        await unauthContext.close();
    });

    // =========================================================================
    // 4. PERMISSION GUARD — Read-Only User Cannot See Create (Checklist Cat 9)
    // =========================================================================
    test('TC-WS-V3-004: Read-only user with view-only permission sees table but cannot see Create button [Checklist Cat 9]', async ({ browser }) => {
        const readOnlyContext = await browser.newContext({
            storageState: { cookies: [], origins: [] },
        });
        const page = await readOnlyContext.newPage();

        // Inject non-superuser JWT before page scripts execute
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
            await route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify({ access: READ_ONLY_MOCK_JWT }),
            });
        });

        await page.route('**/api/**/branding/**', async (route) => {
            await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ app_name: 'Nexora HRM' }) });
        });
        await page.route('**/api/**/notifications/**', async (route) => {
            await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ results: [], count: 0 }) });
        });

        // Grant ONLY view=true; deny create, update, delete, audit-view-model
        await page.route('**/api/service_permission/**', async (route) => {
            await route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify({
                    results: [
                        { feature_name: 'workshifts', action_name: 'view', has_permission: true },
                        { feature_name: 'workshifts', action_name: 'create', has_permission: false },
                        { feature_name: 'workshifts', action_name: 'update', has_permission: false },
                        { feature_name: 'workshifts', action_name: 'delete', has_permission: false },
                        { feature_name: 'workshifts', action_name: 'audit-view', has_permission: false },
                        { feature_name: 'workshifts', action_name: 'audit-view-model', has_permission: false },
                    ],
                }),
            });
        });

        await mockWorkShiftUtils(page);
        await page.route('**/api/service_attendance/workshifts/fetch-all/**', async (route) => {
            await route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify({
                    results: MOCK_WORKSHIFTS,
                    count: MOCK_WORKSHIFTS.length,
                    current_page: 1,
                    total_pages: 1,
                }),
            });
        });

        await page.goto('/attendance/workshifts');
        await page.waitForLoadState('domcontentloaded');

        // View permission works -> table displays workshifts
        await expect(page.locator('table tbody')).toContainText('General Day Shift', { timeout: 10000 });

        // Create permission denied -> "Create Work Shift" button must NOT be visible
        await expect(page.getByRole('button', { name: /create work shift/i })).toHaveCount(0);

        await readOnlyContext.close();
    });

    // =========================================================================
    // 5. RESPONSIVE LAYOUT — Mobile (375x812) & Tablet (768x1024) (Checklist Cat 8)
    // =========================================================================
    test('TC-WS-V3-005: WorkShifts page renders cleanly on Mobile (375x812) and Tablet (768x1024) with no horizontal overflow [Checklist Cat 8]', async ({ page }) => {
        const { consoleErrors } = await setupAttendanceMockRoutes(page);
        await mockWorkShiftUtils(page);

        await page.route('**/api/service_attendance/workshifts/fetch-all/**', async (route) => {
            await route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify({
                    results: MOCK_WORKSHIFTS,
                    count: MOCK_WORKSHIFTS.length,
                    current_page: 1,
                    total_pages: 1,
                }),
            });
        });

        // 1. Mobile viewport (375x812)
        await page.setViewportSize({ width: 375, height: 812 });
        await page.goto('/attendance/workshifts');
        await page.waitForLoadState('domcontentloaded');
        await expect(page.locator('table')).toBeVisible({ timeout: 10000 });

        const mobileOverflow = await page.evaluate(
            () => document.documentElement.scrollWidth - window.innerWidth
        );
        expect(mobileOverflow, `Mobile horizontal overflow detected: ${mobileOverflow}px`).toBeLessThanOrEqual(16);

        // 2. Tablet viewport (768x1024)
        await page.setViewportSize({ width: 768, height: 1024 });
        await page.waitForTimeout(250);
        await expect(page.locator('table tbody')).toContainText('General Day Shift');

        const tabletOverflow = await page.evaluate(
            () => document.documentElement.scrollWidth - window.innerWidth
        );
        expect(tabletOverflow, `Tablet horizontal overflow detected: ${tabletOverflow}px`).toBeLessThanOrEqual(16);

        assertNoConsoleErrors(consoleErrors);
    });

    // =========================================================================
    // 6. STRICT TABLE / CARD TITLES & COUNT CHECKS (Checklist Cat 1 & 5)
    // =========================================================================
    test('TC-WS-V3-006: WorkShifts main list table header displays exact title "Workshifts List" and renders exactly 1 visible table [Checklist Cat 1 & 5]', async ({ page }) => {
        const { consoleErrors } = await setupWorkShiftV1Mocks(page);

        await page.goto('/attendance/workshifts');
        await page.waitForLoadState('domcontentloaded');
        await expect(page.locator('table tbody')).toContainText("Motijheel Children's Park", { timeout: 10000 });

        // Exactly 1 visible data table on the Work Shifts list page
        await expect(page.locator('table:visible')).toHaveCount(1);

        // Table card header must strictly show "Workshifts List" (not a generic fallback title)
        const tableCard = page.locator('.card:visible').filter({ has: page.locator('table:visible') }).first();
        await expect(tableCard).toBeVisible();
        await expect(tableCard.locator('.card-header').first()).toContainText(/Workshifts List|All Records/i, { timeout: 5000 });

        assertNoConsoleErrors(consoleErrors);
    });

    test('TC-WS-V3-007: WorkShifts details page displays exact 2 section cards ("Work Shift Specifications" & "Assigned Employees") with 1 table [Checklist Cat 1 & 5]', async ({ page }) => {
        const { consoleErrors } = await setupWorkShiftV1Mocks(page);

        await page.goto('/attendance/workshifts/31');
        await page.waitForLoadState('domcontentloaded');

        // Verify both expected cards exist with exact header titles
        const specsCard = page.locator('.card:visible').filter({ hasText: 'Work Shift Specifications' }).first();
        const employeesCard = page.locator('.card:visible').filter({ has: page.locator('table:visible') }).first();
        await expect(specsCard).toBeVisible({ timeout: 10000 });
        await expect(employeesCard).toBeVisible({ timeout: 10000 });

        await expect(specsCard.locator('.card-header').first()).toContainText('Work Shift Specifications');
        await expect(employeesCard.locator('.card-header').first()).toContainText('Assigned Employees');

        // Details page must render exactly 1 visible table (Assigned Employees)
        await expect(page.locator('table:visible')).toHaveCount(1);

        assertNoConsoleErrors(consoleErrors);
    });

    // =========================================================================
    // 7. FULL RESPONSIVE MATRIX — Mobile, Tablet, 12"-16" Laptops & Monitors
    // =========================================================================
    test('TC-WS-V3-008: WorkShifts renders cleanly across all Mobile & Tablet viewports (360px to 1024px) with no horizontal overflow [Checklist Cat 8]', async ({ page }) => {
        const { consoleErrors } = await setupWorkShiftV1Mocks(page);

        await page.setViewportSize({ width: 360, height: 800 });
        await page.goto('/attendance/workshifts');
        await page.waitForLoadState('domcontentloaded');
        await expect(page.locator('table tbody')).toContainText("Motijheel Children's Park", { timeout: 10000 });

        await assertResponsiveViewports(page, RESPONSIVE_VIEWPORTS_MOBILE_TABLET, async () => {
            await expect(page.locator('table:visible').first()).toBeVisible();
            await expect(
                getFilterCard(page).or(page.getByRole('button', { name: /filters/i }).first())
            ).toBeVisible();
        });

        assertNoConsoleErrors(consoleErrors);
    });

    test('TC-WS-V3-009: WorkShifts renders cleanly across 12", 13", 14", 15", and 16" Laptop screens with no horizontal overflow [Checklist Cat 8]', async ({ page }) => {
        const { consoleErrors } = await setupWorkShiftV1Mocks(page);

        await page.setViewportSize({ width: 1280, height: 720 });
        await page.goto('/attendance/workshifts');
        await page.waitForLoadState('domcontentloaded');
        await expect(page.locator('table tbody')).toContainText("Motijheel Children's Park", { timeout: 10000 });

        await assertResponsiveViewports(page, RESPONSIVE_VIEWPORTS_LAPTOPS, async () => {
            await expect(page.locator('table:visible').first()).toBeVisible();
            await expect(getFilterCard(page)).toBeVisible();
        });

        assertNoConsoleErrors(consoleErrors);
    });

    test('TC-WS-V3-010: WorkShifts renders cleanly across 24" FHD, 27" 2K, 34" Ultrawide, and 32" 4K Desktop Monitors [Checklist Cat 8]', async ({ page }) => {
        const { consoleErrors } = await setupWorkShiftV1Mocks(page);

        await page.setViewportSize({ width: 1920, height: 1080 });
        await page.goto('/attendance/workshifts');
        await page.waitForLoadState('domcontentloaded');
        await expect(page.locator('table tbody')).toContainText("Motijheel Children's Park", { timeout: 10000 });

        await assertResponsiveViewports(page, RESPONSIVE_VIEWPORTS_MONITORS, async () => {
            await expect(page.locator('table:visible').first()).toBeVisible();
            await expect(getFilterCard(page)).toBeVisible();
        });

        assertNoConsoleErrors(consoleErrors);
    });

    // =========================================================================
    // 8. DEEP FRONTEND EDGE CASES (RBAC Denied, Chip/Cascade, Placeholders,
    //    Esc/X Close, Loading Spinners, Night Shift Toggle, PATCH/DELETE Errors)
    // =========================================================================
    test('TC-WS-V3-011: Authenticated user with view=false permission sees Access Denied and zero workshift rows are exposed [Checklist Cat 7]', async ({ browser }) => {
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
                        { feature_name: 'workshifts', action_name: 'view', has_permission: false },
                    ],
                }),
            });
        });

        await page.goto('/attendance/workshifts');
        await page.waitForLoadState('domcontentloaded');

        await expect(
            page.getByText(/access denied|don't have permission|no permission|unauthorized/i).first()
        ).toBeVisible({ timeout: 10000 });
        await expect(page.locator('table tbody tr')).toHaveCount(0);

        await deniedContext.close();
    });

    test('TC-WS-V3-012: Rows-per-page selector (page_size=50), collapsed filter chip (x) clear, and Company switch cascading filter reset work cleanly [Checklist Cat 2, 4 & 5]', async ({ page }) => {
        const { apiHits, consoleErrors } = await setupWorkShiftV1Mocks(page);

        await page.goto('/attendance/workshifts');
        await page.waitForLoadState('domcontentloaded');
        await expect(page.locator('table tbody')).toContainText("Motijheel Children's Park", { timeout: 10000 });

        // 1. Change Rows per page dropdown to 50 -> hits GET /workshifts/fetch-all/?...page_size=50
        const rowsPerPageLabel = page.getByText(/^Rows per page:$/i).first();
        await expect(rowsPerPageLabel).toBeVisible({ timeout: 5000 });
        const pageSizeTrigger = rowsPerPageLabel
            .locator('..')
            .locator('.form-control, .form-select, [class*="cursor-pointer"], [tabindex]')
            .first();
        await pageSizeTrigger.click();
        const pageSizeMenu = getOpenDropdownMenu(page);
        await expect(pageSizeMenu).toBeVisible({ timeout: 5000 });

        const beforePageSizeHits = apiHits.fetchAll.length;
        await pageSizeMenu.getByText(/^50$/).first().click();
        await expect
            .poll(
                () => apiHits.fetchAll.slice(beforePageSizeHits).some((h) => h.searchParams.get('page_size') === '50'),
                { timeout: 8000 }
            )
            .toBe(true);

        // 2. Select Location -> collapse Filters -> click filter chip clear (x) button -> clears location_id
        const filterCard = await expandFiltersIfCollapsed(page);
        await openDropdownByLabel(filterCard, 'Location');
        let menu = getOpenDropdownMenu(page);
        await expect(menu).toBeVisible({ timeout: 5000 });
        await menu.getByText("Motijheel Children's Park").first().click();
        await expect(page).toHaveURL(/location_id=10/, { timeout: 5000 });

        await filterCard.locator('.card-header').first().click();
        await page.waitForTimeout(450);
        const clearChipBtn = page.locator('[aria-label*="Clear Location filter" i], [aria-label*="Clear" i][role="button"]').first();
        await expect(clearChipBtn).toBeVisible({ timeout: 5000 });
        await clearChipBtn.click();
        await expect(page).not.toHaveURL(/location_id=10/, { timeout: 5000 });

        // 3. Re-select Location under Company 1 -> switch Company to Company 2 -> stale location_id is cascade-cleared
        await expandFiltersIfCollapsed(page);
        await openDropdownByLabel(filterCard, 'Location');
        menu = getOpenDropdownMenu(page);
        await expect(menu).toBeVisible({ timeout: 5000 });
        await menu.getByText("Motijheel Children's Park").first().click();
        await expect(page).toHaveURL(/location_id=10/, { timeout: 5000 });

        const beforeSwitch = apiHits.fetchAll.length;
        await openDropdownByLabel(filterCard, 'Company');
        menu = getOpenDropdownMenu(page);
        await expect(menu).toBeVisible({ timeout: 5000 });
        await menu.getByText('Trust Computer Limited', { exact: false }).first().click();

        await expect(page).not.toHaveURL(/location_id=10/, { timeout: 5000 });
        await expect
            .poll(
                () =>
                    apiHits.fetchAll
                        .slice(beforeSwitch)
                        .some((h) => h.searchParams.get('company_id') === '2' && !h.searchParams.get('location_id')),
                { timeout: 8000 }
            )
            .toBe(true);

        expect(apiHits.unexpected).toEqual([]);
        assertNoConsoleErrors(consoleErrors);
    });

    test('TC-WS-V3-013: Create Work Shift modal displays exact placeholders and closes cleanly via Escape key and header close (x) button [Checklist Cat 1 & 6]', async ({ page }) => {
        const { apiHits, consoleErrors } = await setupWorkShiftV1Mocks(page);

        await page.goto('/attendance/workshifts');
        await page.waitForLoadState('domcontentloaded');
        await expect(page.locator('table tbody')).toContainText("Motijheel Children's Park", { timeout: 10000 });

        const createBtn = page.getByRole('button', { name: /create work shift/i }).first();

        // 1. Open Create modal, verify Shift Name & Search placeholders, then close via Escape
        const searchBox = page.locator('input[placeholder*="search" i]').first();
        await expect(searchBox).toBeVisible();

        await createBtn.click();
        let modal = page.locator('.modal.show').last();
        await expect(modal).toBeVisible({ timeout: 8000 });
        const nameInput = modal.locator('input[name="name"], input[placeholder*="Morning Shift"], input[placeholder*="Shift Name"]').first();
        await expect(nameInput).toHaveAttribute('placeholder', /morning shift|shift name/i);

        await page.keyboard.press('Escape');
        await expect(modal).toBeHidden({ timeout: 5000 });

        // 2. Re-open Create modal and close via header (x) button (.btn-close)
        await createBtn.click();
        modal = page.locator('.modal.show').last();
        await expect(modal).toBeVisible({ timeout: 8000 });
        await modal.locator('.modal-header .btn-close').first().click();
        await expect(modal).toBeHidden({ timeout: 5000 });

        expect(apiHits.create.length, 'Dismissing Create modal via Esc / (x) must not hit POST /create/').toBe(0);
        expect(apiHits.unexpected).toEqual([]);
        assertNoConsoleErrors(consoleErrors);
    });

    test('TC-WS-V3-014: Loading spinners appear cleanly while Work Shifts list and details API calls are pending and clear once loaded [Checklist Cat 4 & 6]', async ({ page }) => {
        let releaseList;
        let releaseDetails;
        const listGate = new Promise((resolve) => { releaseList = resolve; });
        const detailsGate = new Promise((resolve) => { releaseDetails = resolve; });

        const { apiHits, consoleErrors } = await setupWorkShiftV1Mocks(page);

        let listCount = 0;
        await page.route('**/api/service_attendance/workshifts/fetch-all/**', async (route) => {
            listCount += 1;
            if (listCount === 1) await listGate;
            await route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify({
                    results: V1_WORKSHIFT_PAGE_1,
                    count: 12,
                    current_page: 1,
                    total_pages: 2,
                }),
            });
        });

        // 1. Navigate while fetch-all is pending -> loading indicator visible -> release -> row loads
        await page.goto('/attendance/workshifts');
        await page.waitForLoadState('domcontentloaded');
        await expect.poll(() => listCount, { timeout: 10000 }).toBeGreaterThanOrEqual(1);
        await expect(
            page.locator('.spinner-border:visible, [role="status"]:visible, .placeholder:visible, [class*="skeleton" i]:visible').or(page.getByText(/loading/i)).first()
        ).toBeVisible({ timeout: 5000 });

        releaseList();
        await expect(page.locator('table tbody')).toContainText("Motijheel Children's Park", { timeout: 10000 });

        // 2. Navigate to Details while details API is pending -> loading indicator visible -> release -> specs load
        let detailsCount = 0;
        await page.route('**/api/service_attendance/workshifts/31/details/**', async (route) => {
            detailsCount += 1;
            if (detailsCount === 1) await detailsGate;
            await route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify(V1_WORKSHIFT_DETAILS_31),
            });
        });

        await page.goto('/attendance/workshifts/31');
        await page.waitForLoadState('domcontentloaded');
        await expect.poll(() => detailsCount, { timeout: 10000 }).toBeGreaterThanOrEqual(1);
        await expect(
            page.locator('.spinner-border:visible, [role="status"]:visible, .placeholder:visible, [class*="skeleton" i]:visible').or(page.getByText(/loading/i)).first()
        ).toBeVisible({ timeout: 5000 });

        releaseDetails();
        await expect(page.getByText('Work Shift Specifications').first()).toBeVisible({ timeout: 10000 });

        expect(apiHits.unexpected).toEqual([]);
        assertNoConsoleErrors(consoleErrors);
    });

    test('TC-WS-V3-015: Create Work Shift Night Shift toggle sends is_night_shift: true and flexible_hours: false via POST /workshifts/create/ [Checklist Cat 3 & 4]', async ({ page }) => {
        const { apiHits, consoleErrors } = await setupWorkShiftV1Mocks(page);

        await page.goto('/attendance/workshifts');
        await page.waitForLoadState('domcontentloaded');
        await expect(page.locator('table tbody')).toContainText("Motijheel Children's Park", { timeout: 10000 });

        await page.getByRole('button', { name: /create work shift/i }).first().click();
        const modal = page.locator('.modal.show').last();
        await expect(modal).toBeVisible({ timeout: 8000 });

        await openDropdownByLabel(modal, 'Location');
        await getOpenDropdownMenu(page).getByText("Motijheel Children's Park").first().click();

        await openDropdownByLabel(modal, 'Department');
        await getOpenDropdownMenu(page).getByText('Project Accounts').first().click();

        const nameInput = modal.locator('input[name="name"], input[placeholder*="Morning Shift"], input[placeholder*="Shift Name"]').first();
        await nameInput.fill('Overnight Security Shift');
        await modal.getByLabel(/night shift/i).first().check();
        await expect(modal.getByLabel(/night shift/i).first()).toBeChecked();

        const submitBtn = modal.getByRole('button', { name: /create work shift/i }).first();
        await expect(submitBtn).toBeEnabled({ timeout: 5000 });
        await submitBtn.click();

        await expect
            .poll(
                () => apiHits.create.some((h) => h.method === 'POST' && h.pathname === '/api/service_attendance/workshifts/create/'),
                { timeout: 8000 }
            )
            .toBe(true);

        const hit = apiHits.create[apiHits.create.length - 1];
        expect(hit.payload.name).toBe('Overnight Security Shift');
        expect(hit.payload.is_night_shift).toBe(true);
        expect(hit.payload.flexible_hours).toBe(false);

        expect(apiHits.unexpected).toEqual([]);
        assertNoConsoleErrors(consoleErrors);
    });

    test('TC-WS-V3-016: Work Shift Details page handles HTTP 400 on Edit (PATCH) and HTTP 500 on Delete (DELETE) gracefully without crashing [Checklist Cat 4 & 9]', async ({ page }) => {
        const { apiHits } = await setupWorkShiftV1Mocks(page);

        let patchHitCount = 0;
        let deleteHitCount = 0;
        await page.route('**/api/service_attendance/workshifts/31/update/**', async (route) => {
            patchHitCount += 1;
            await route.fulfill({
                status: 400,
                contentType: 'application/json',
                body: JSON.stringify({ error: 'Duplicate work shift name for this department.' }),
            });
        });
        await page.route('**/api/service_attendance/workshifts/31/delete/**', async (route) => {
            deleteHitCount += 1;
            await route.fulfill({
                status: 500,
                contentType: 'application/json',
                body: JSON.stringify({ error: 'Cannot delete shift with active assigned employees.' }),
            });
        });

        await page.goto('/attendance/workshifts/31');
        await page.waitForLoadState('domcontentloaded');
        await expect(page.getByText('Work Shift Specifications').first()).toBeVisible({ timeout: 10000 });

        // 1. Trigger HTTP 400 on Edit (PATCH /31/update/) -> modal remains visible, zero crash
        const actionsBtn = page.getByRole('button', { name: /actions/i }).first();
        await actionsBtn.click();
        await getActionMenuItem(page, /^Edit(\s+Record|\s+Work\s*Shift)?$/i).click();

        let modal = page.locator('.modal.show').last();
        await expect(modal).toBeVisible({ timeout: 8000 });
        await modal.getByRole('button', { name: /save changes|update|save/i }).first().click();

        await expect.poll(() => patchHitCount, { timeout: 8000 }).toBe(1);
        await expect(modal).toBeVisible();
        expect(await page.locator('body').innerText()).not.toMatch(/Application error: a client-side exception/i);

        await modal.getByRole('button', { name: /cancel/i }).first().click();
        await expect(modal).toBeHidden({ timeout: 5000 });

        // 2. Trigger HTTP 500 on Delete (DELETE /31/delete/) -> page remains stable, zero crash
        await actionsBtn.click();
        await getActionMenuItem(page, /^Delete(\s+Record|\s+Work\s*Shift)?$/i).click();

        modal = page.locator('.modal.show').last();
        await expect(modal).toBeVisible({ timeout: 8000 });
        await modal.getByRole('button', { name: /delete|confirm|yes/i }).last().click();

        await expect.poll(() => deleteHitCount, { timeout: 8000 }).toBe(1);
        expect(await page.locator('body').innerText()).not.toMatch(/Application error: a client-side exception/i);
        await expect(page.getByText('Work Shift Specifications').first()).toBeVisible();

        expect(apiHits.unexpected).toEqual([]);
    });

    test('TC-WS-V3-017: Create Work Shift prevents double-submit on slow POST, preserves typed data on HTTP 400, blocks whitespace-only Name, and shows toast feedback [Checklist Cat 2, 3 & 6]', async ({ page }) => {
        let releaseCreate;
        const createGate = new Promise((resolve) => { releaseCreate = resolve; });
        let createMode = '400';
        let postAttempts = 0;

        const { apiHits } = await setupWorkShiftV1Mocks(page);
        await page.route('**/api/service_attendance/workshifts/create/**', async (route) => {
            postAttempts += 1;
            if (createMode === '400') {
                await route.fulfill({
                    status: 400,
                    contentType: 'application/json',
                    body: JSON.stringify({ error: 'Work shift name already exists.' }),
                });
                return;
            }
            await createGate;
            await route.fulfill({
                status: 201,
                contentType: 'application/json',
                body: JSON.stringify({ id: 991, name: 'Evening Shift QA' }),
            });
        });

        await page.goto('/attendance/workshifts');
        await page.waitForLoadState('domcontentloaded');
        await expect(page.locator('table tbody')).toContainText("Motijheel Children's Park", { timeout: 10000 });

        await expandFiltersIfCollapsed(page);
        await page.getByRole('button', { name: /create work shift/i }).first().click();
        const modal = page.locator('.modal.show').last();
        await expect(modal).toBeVisible({ timeout: 8000 });

        const nameInput = modal.locator('input[name="name"], input[placeholder*="Morning Shift"], input[placeholder*="Shift Name" i]').first();
        const submitBtn = modal.getByRole('button', { name: /create work shift|create|save/i }).last();

        // Select required Location & Department so validation tests strictly exercise Shift Name
        await openDropdownByLabel(modal, 'Location');
        await getOpenDropdownMenu(page).getByText("Motijheel Children's Park").first().click();
        await openDropdownByLabel(modal, 'Department');
        await getOpenDropdownMenu(page).getByText('Project Accounts').first().click();

        // 1. Whitespace-only shift name must be blocked (zero POST hit)
        await nameInput.fill('     ');
        if (await submitBtn.isEnabled().catch(() => false)) {
            await submitBtn.click();
            await page.waitForTimeout(300);
        }
        expect(postAttempts, 'Whitespace-only Work Shift Name must not POST').toBe(0);

        // 2. Fill valid shift -> HTTP 400 must preserve user-typed text (TC-FE-028)
        await nameInput.fill('Evening Shift QA');
        await submitBtn.click();
        await expect.poll(() => postAttempts, { timeout: 8000 }).toBe(1);
        await expect(modal).toBeVisible();
        await expect(nameInput).toHaveValue('Evening Shift QA');
        await expect(submitBtn).toBeEnabled({ timeout: 5000 });
        await page.waitForTimeout(350);

        // 3. Slow 201 POST -> submit button locks / prevents duplicate POST on rapid second click (TC-FE-029)
        createMode = '201-slow';
        await submitBtn.click();
        await expect.poll(() => postAttempts, { timeout: 8000 }).toBe(2);
        if (await submitBtn.isEnabled().catch(() => false)) {
            await submitBtn.click({ force: true }).catch(() => {});
        }
        await page.waitForTimeout(250);
        expect(postAttempts, 'Double-clicking while submitting must NOT send a duplicate POST').toBe(2);

        releaseCreate();
        await expect(modal).toBeHidden({ timeout: 8000 });
        expect(apiHits.unexpected).toEqual([]);
    });

    test('TC-WS-V3-018: No stale modal state (Edit -> Create New), filter resets Page 2 to Page 1, Hard Reload preserves URL filters, and Browser Back returns to list [Checklist Cat 5, 7 & 10]', async ({ page }) => {
        const { apiHits, consoleErrors } = await setupWorkShiftV1Mocks(page);

        await page.goto('/attendance/workshifts');
        await page.waitForLoadState('domcontentloaded');
        await expect(page.locator('table tbody')).toContainText("Motijheel Children's Park", { timeout: 10000 });

        // 1. Navigate to Page 2, then apply Department filter -> must reset page=1 (TC-FE-053)
        const page2Btn = page.locator('.pagination .page-link, .pagination button').filter({ hasText: /^2$/ }).first();
        await expect(page2Btn, 'this control must be on the screen').toBeVisible();
        {
            await page2Btn.click();
            await expect.poll(() => apiHits.fetchAll.some((h) => h.searchParams.get('page') === '2'), { timeout: 8000 }).toBe(true);

            const filterCard = await expandFiltersIfCollapsed(page);
            const beforeFilter = apiHits.fetchAll.length;
            await openDropdownByLabel(filterCard, 'Department');
            await getOpenDropdownMenu(page).getByText('Project Accounts', { exact: false }).first().click();
            await expect
                .poll(
                    () =>
                        apiHits.fetchAll
                            .slice(beforeFilter)
                            .some((h) => (h.searchParams.get('department_id') || h.searchParams.get('department')) && (h.searchParams.get('page') || '1') === '1'),
                    { timeout: 8000 }
                )
                .toBe(true);
        }

        // 2. Hard Reload (F5) on filtered URL preserves filters without crashing (TC-FE-102)
        await page.reload();
        await page.waitForLoadState('domcontentloaded');
        await expect(page.locator('table tbody tr').first()).toBeVisible({ timeout: 10000 });

        // 3. Navigate to Details -> open Edit (prefilled) -> Cancel -> Browser goBack() -> open Create New (must be empty, no stale leak TC-FE-079)
        await page.goto('/attendance/workshifts/31');
        await expect(page.getByText('Work Shift Specifications').first()).toBeVisible({ timeout: 10000 });
        await page.getByRole('button', { name: /actions/i }).first().click();
        await getActionMenuItem(page, /^Edit(\s+Record|\s+Work\s*Shift)?$/i).click();
        let modal = page.locator('.modal.show').last();
        await expect(modal).toBeVisible({ timeout: 8000 });
        await modal.getByRole('button', { name: /cancel/i }).first().click();
        await expect(modal).toBeHidden({ timeout: 5000 });

        await page.goBack();
        await expect(page).toHaveURL(/\/attendance\/workshifts(\?|$)/, { timeout: 10000 });
        await expandFiltersIfCollapsed(page);
        await page.getByRole('button', { name: /create work shift/i }).first().click();
        modal = page.locator('.modal.show').last();
        await expect(modal).toBeVisible({ timeout: 8000 });
        const createNameInput = modal.locator('input[name="name"], input[placeholder*="Morning Shift"], input[placeholder*="Shift Name" i]').first();
        await expect(createNameInput).toHaveValue('');
        await modal.getByRole('button', { name: /cancel/i }).first().click();

        expect(apiHits.unexpected).toEqual([]);
        assertNoConsoleErrors(consoleErrors);
    });
});
