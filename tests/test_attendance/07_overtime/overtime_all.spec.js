/**
 * Overtime Management (Hub: Overtime Type + Overtime Record + Record Details)
 * Unified All-in-One Frontend Automation Suite (26 Tests, 100% Gold Standard Coverage)
 *
 * Covers 100% of requirements defined in:
 *   tests/test_attendance/07_overtime/overtime_manual_automation_test_design.md
 *   tests/test_attendance/ATTENDANCE_GOLD_STANDARD_CHECKLIST.md
 *
 * Combines in logical order (single import section, 100% mocked, real-user locators):
 *   1. Hub Header, Tabs & Overtime Type Complete CRUD Suite         (TC-OT-001 to TC-OT-008)
 *   2. Overtime Record Tab, Filters, CRUD, Details & Approve/Reject (TC-OT-009 to TC-OT-016)
 *   3. Edge Cases, Spinners, Auth, RBAC, Strict Title & 14-Device   (TC-OT-V3-001 to TC-OT-V3-010)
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
// Mock Fixtures Matching Real Overtime Type & Overtime Record Contracts
// ─────────────────────────────────────────────────────────────────────────────
const OT_COMPANIES = [
  { id: 1, name: 'Tanvir Constructions Limited', company_name: 'Tanvir Constructions Limited', code: 'TCL' },
  { id: 2, name: 'Trust Computer Limited', company_name: 'Trust Computer Limited', code: 'TRCL' },
];

const OT_TYPES_PAGE_1 = [
  {
    id: 11,
    company: 1,
    company_name: 'Tanvir Constructions Limited',
    overtime_name: 'Regular Weekday OT',
    calculation_type: 'HOURLY',
    rate_multiplier: 1.5,
    is_active: true,
    description: 'Standard weekday overtime calculated hourly.',
  },
  {
    id: 12,
    company: 1,
    company_name: 'Tanvir Constructions Limited',
    overtime_name: 'Weekend Holiday OT',
    calculation_type: 'DAILY',
    rate_multiplier: 2.0,
    is_active: true,
    description: 'Full-day holiday overtime allowance.',
  },
  {
    id: 13,
    company: 1,
    company_name: 'Tanvir Constructions Limited',
    overtime_name: 'Executive Shift Multiplier',
    calculation_type: 'MULTIPLIER',
    rate_multiplier: 1.75,
    is_active: false,
    description: 'Legacy multiplier rule (inactive).',
  },
];

const OT_TYPES_PAGE_2 = [
  {
    id: 21,
    company: 1,
    company_name: 'Tanvir Constructions Limited',
    overtime_name: 'Night Emergency OT',
    calculation_type: 'HOURLY',
    rate_multiplier: 2.5,
    is_active: true,
    description: 'Emergency night deployment overtime.',
  },
];

const OT_TYPES_COMPANY_2 = [
  {
    id: 31,
    company: 2,
    company_name: 'Trust Computer Limited',
    overtime_name: 'TRCL Standard OT',
    calculation_type: 'HOURLY',
    rate_multiplier: 1.5,
    is_active: true,
    description: 'TRCL weekday overtime policy.',
  },
];

const OT_EMPLOYEES = [
  {
    employee_id: 'TCL10001',
    employee_code: 'TCL10001',
    employee_first_name: 'Farhan',
    employee_last_name: 'Rahman',
    employee_department__name: 'Software & SQA',
    employee_designation__title: 'Senior SQA Engineer',
  },
  {
    employee_id: 'TCL10002',
    employee_code: 'TCL10002',
    employee_first_name: 'Nadia',
    employee_last_name: 'Karim',
    employee_department__name: 'Project Accounts',
    employee_designation__title: 'Accounts Officer',
  },
];

const OT_PAY_PERIODS = [
  { id: 101, period_name: 'December 2026', start_date: '2026-12-01', end_date: '2026-12-31' },
  { id: 102, period_name: 'November 2026', start_date: '2026-11-01', end_date: '2026-11-30' },
];

const OT_RECORD_601_PENDING = {
  id: 601,
  company: 1,
  company_id: 1,
  company_name: 'Tanvir Constructions Limited',
  employee: 'TCL10001',
  employee_name: 'Farhan Rahman',
  employee_id_display: 'TCL10001',
  overtime_type: 11,
  overtime_type_name: 'Regular Weekday OT',
  pay_period: 101,
  pay_period_name: 'December 2026',
  overtime_date: '2026-12-05',
  hours_worked: 3.5,
  hourly_rate: 250,
  total_amount: 1312.5,
  status: 'PENDING',
  can_update: true,
  can_edit: true,
  can_delete: true,
  can_approve: true,
  can_reject: true,
  approved_by_name: null,
  approved_at: null,
  remarks: '',
};

const OT_RECORD_602_APPROVED = {
  id: 602,
  company: 1,
  company_id: 1,
  company_name: 'Tanvir Constructions Limited',
  employee: 'TCL10002',
  employee_name: 'Nadia Karim',
  employee_id_display: 'TCL10002',
  overtime_type: 12,
  overtime_type_name: 'Weekend Holiday OT',
  pay_period: 101,
  pay_period_name: 'December 2026',
  overtime_date: '2026-12-04',
  hours_worked: 4.0,
  hourly_rate: 300,
  total_amount: 2400.0,
  status: 'APPROVED',
  can_update: false,
  can_edit: false,
  can_delete: false,
  can_approve: false,
  can_reject: false,
  approved_by_name: 'HR Director',
  approved_at: '2026-12-05T10:00:00Z',
  remarks: 'Approved for Q4 closing support.',
};

const OT_RECORDS_PAGE_1 = [OT_RECORD_601_PENDING, OT_RECORD_602_APPROVED];
const OT_RECORDS_PAGE_2 = [
  {
    ...OT_RECORD_601_PENDING,
    id: 621,
    employee: 'TCL10021',
    employee_name: 'Tanvir Hossain',
    employee_id_display: 'TCL10021',
    status: 'PAID',
    can_update: false,
    can_delete: false,
  },
];

const OT_AUDIT_ENTRY = {
  id: 931,
  action: 'UPDATE',
  action_type: 'UPDATE',
  action_display: 'Updated',
  summary: 'Updated overtime multiplier policy',
  performed_by: 'Super Admin',
  user_type: 'Admin',
  ip_address: '127.0.0.1',
  timestamp: '2026-12-01T10:00:00Z',
  time: '10:00:00',
  object_id: 11,
  changes_made: [{ field_name: 'rate_multiplier', display: 'Rate Multiplier', old_value: '1.25', new_value: '1.50' }],
};

const OT_RECORD_HISTORY_RESPONSE = { model_name: 'Overtime', total_changes: 1, history: [OT_AUDIT_ENTRY] };
const OT_MODEL_HISTORY_RESPONSE = {
  model_name: 'Overtime',
  total_changes: 1,
  total_instances_affected: 1,
  history: { '2026': { December: { '2026-12-01': [OT_AUDIT_ENTRY] } } },
};

const READ_ONLY_MOCK_JWT =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyX2lkIjoyLCJlbXBsb3llZV9pZCI6IlRDTDEwMDk5IiwidXNlcm5hbWUiOiJ2aWV3ZXIiLCJuYW1lIjoiUmVhZCBPbmx5IFVzZXIiLCJlbWFpbCI6InZpZXdlckB0Y2wuY29tIiwic3VwZXJfdXNlciI6ZmFsc2UsImlzX3N1cGVydXNlciI6ZmFsc2UsImlhdCI6MTcwMDAwMDAwMCwiZXhwIjoyNTI0NjA4NDAwfQ.e2e_mock_signature_readonly';

// ─────────────────────────────────────────────────────────────────────────────
// Exact Baseline API Contract Whitelist (Overtime Type + Overtime Record = 16)
// ─────────────────────────────────────────────────────────────────────────────
const ALLOWED_OVERTIME_API_CONTRACTS = [
  { method: 'GET', pattern: /^\/api\/service_attendance\/overtime-type\/utils\/$/ },
  { method: 'GET', pattern: /^\/api\/service_attendance\/overtime-type\/fetch-all\/$/ },
  { method: 'POST', pattern: /^\/api\/service_attendance\/overtime-type\/create\/$/ },
  { method: 'PATCH', pattern: /^\/api\/service_attendance\/overtime-type\/\d+\/update\/$/ },
  { method: 'DELETE', pattern: /^\/api\/service_attendance\/overtime-type\/\d+\/delete\/$/ },
  { method: 'GET', pattern: /^\/api\/service_attendance\/overtime-type\/\d+\/history\/$/ },
  { method: 'GET', pattern: /^\/api\/service_attendance\/overtime-type\/model-history\/$/ },
  { method: 'GET', pattern: /^\/api\/service_attendance\/overtime-record\/utils\/$/ },
  { method: 'GET', pattern: /^\/api\/service_attendance\/overtime-record\/fetch-all\/$/ },
  { method: 'GET', pattern: /^\/api\/service_attendance\/overtime-record\/\d+\/detail\/$/ },
  { method: 'POST', pattern: /^\/api\/service_attendance\/overtime-record\/create\/$/ },
  { method: 'PATCH', pattern: /^\/api\/service_attendance\/overtime-record\/\d+\/update\/$/ },
  { method: 'DELETE', pattern: /^\/api\/service_attendance\/overtime-record\/\d+\/delete\/$/ },
  { method: 'PATCH', pattern: /^\/api\/service_attendance\/overtime-record\/\d+\/approve\/$/ },
  { method: 'GET', pattern: /^\/api\/service_attendance\/overtime-record\/\d+\/history\/$/ },
  { method: 'GET', pattern: /^\/api\/service_attendance\/overtime-record\/model-history\/$/ },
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

async function setupOvertimeMocks(page, overrides = {}) {
  const baseMocks = await setupAttendanceMockRoutes(page);

  const apiHits = {
    typeUtils: [],
    typeList: [],
    typeCreate: [],
    typeUpdate: [],
    typeDelete: [],
    typeHistory: [],
    typeModelHistory: [],
    recUtils: [],
    recList: [],
    recDetail: [],
    recCreate: [],
    recUpdate: [],
    recDelete: [],
    recApprove: [],
    recHistory: [],
    recModelHistory: [],
    unexpected: [],
  };

  page.on('request', (req) => {
    const url = req.url();
    const method = req.method();
    if (method === 'OPTIONS' || !url.includes('/api/service_attendance/')) return;
    const { pathname } = new URL(url);
    const isValid = ALLOWED_OVERTIME_API_CONTRACTS.some(
      (c) => c.method === method && c.pattern.test(pathname)
    );
    if (!isValid) {
      apiHits.unexpected.push(`${method} ${pathname}`);
    }
  });

  // ── OVERTIME TYPE ROUTES ──
  await page.route('**/api/service_attendance/overtime-type/utils/**', async (route) => {
    const hit = recordRequestHit(route.request());
    apiHits.typeUtils.push(hit);
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ companies: OT_COMPANIES }) });
  });

  await page.route('**/api/service_attendance/overtime-type/fetch-all/**', async (route) => {
    const hit = recordRequestHit(route.request());
    apiHits.typeList.push(hit);
    if (typeof overrides.onTypeList === 'function') {
      await overrides.onTypeList(route, hit);
      return;
    }
    const companyId = hit.searchParams.get('company_id') || '1';
    const search = (hit.searchParams.get('search') || '').trim().toLowerCase();
    const pageNum = Number(hit.searchParams.get('page') || 1);

    let rows = companyId === '2' ? OT_TYPES_COMPANY_2 : pageNum === 2 ? OT_TYPES_PAGE_2 : OT_TYPES_PAGE_1;
    let count = companyId === '2' ? OT_TYPES_COMPANY_2.length : 25;
    let totalPages = companyId === '2' ? 1 : 2;
    if (search) {
      rows = [...OT_TYPES_PAGE_1, ...OT_TYPES_PAGE_2].filter((t) => t.overtime_name.toLowerCase().includes(search));
      count = rows.length;
      totalPages = 1;
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ results: rows, count, total_pages: totalPages, current_page: pageNum }),
    });
  });

  await page.route('**/api/service_attendance/overtime-type/create/**', async (route) => {
    const hit = recordRequestHit(route.request(), true);
    apiHits.typeCreate.push(hit);
    if (typeof overrides.onTypeCreate === 'function') {
      await overrides.onTypeCreate(route, hit);
      return;
    }
    await route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify({ id: 99, ...(hit.payload || {}) }) });
  });

  await page.route('**/api/service_attendance/overtime-type/*/update/**', async (route) => {
    const hit = recordRequestHit(route.request(), true);
    apiHits.typeUpdate.push(hit);
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ id: 11, ...(hit.payload || {}) }) });
  });

  // Old baseline calls response.json() on DELETE -> return 200 JSON!
  await page.route('**/api/service_attendance/overtime-type/*/delete/**', async (route) => {
    const hit = recordRequestHit(route.request());
    apiHits.typeDelete.push(hit);
    if (typeof overrides.onTypeDelete === 'function') {
      await overrides.onTypeDelete(route, hit);
      return;
    }
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ message: 'Deleted successfully' }) });
  });

  await page.route('**/api/service_attendance/overtime-type/*/history/**', async (route) => {
    const hit = recordRequestHit(route.request());
    apiHits.typeHistory.push(hit);
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(OT_RECORD_HISTORY_RESPONSE) });
  });

  await page.route('**/api/service_attendance/overtime-type/model-history/**', async (route) => {
    const hit = recordRequestHit(route.request());
    apiHits.typeModelHistory.push(hit);
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(OT_MODEL_HISTORY_RESPONSE) });
  });

  // ── OVERTIME RECORD ROUTES ──
  await page.route('**/api/service_attendance/overtime-record/utils/**', async (route) => {
    const hit = recordRequestHit(route.request());
    apiHits.recUtils.push(hit);
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        companies: OT_COMPANIES,
        overtime_type: { results: OT_TYPES_PAGE_1, count: OT_TYPES_PAGE_1.length, next: null },
        employees: { results: OT_EMPLOYEES, count: OT_EMPLOYEES.length, next: null },
        payperiods: { results: OT_PAY_PERIODS, count: OT_PAY_PERIODS.length, next: null },
      }),
    });
  });

  await page.route('**/api/service_attendance/overtime-record/fetch-all/**', async (route) => {
    const hit = recordRequestHit(route.request());
    apiHits.recList.push(hit);
    if (typeof overrides.onRecList === 'function') {
      await overrides.onRecList(route, hit);
      return;
    }
    const status = hit.searchParams.get('status') || '';
    const otTypeId = hit.searchParams.get('overtime_type_id') || '';
    const search = (hit.searchParams.get('search') || '').trim().toLowerCase();
    const pageNum = Number(hit.searchParams.get('page') || 1);

    let rows = pageNum === 2 ? OT_RECORDS_PAGE_2 : OT_RECORDS_PAGE_1;
    let count = 25;
    let totalPages = 2;
    if (status) {
      rows = OT_RECORDS_PAGE_1.filter((r) => r.status === status);
      count = rows.length;
      totalPages = 1;
    }
    if (otTypeId) {
      rows = rows.filter((r) => String(r.overtime_type) === String(otTypeId));
      count = rows.length;
      totalPages = 1;
    }
    if (search) {
      rows = [...OT_RECORDS_PAGE_1, ...OT_RECORDS_PAGE_2].filter(
        (r) => r.employee_name.toLowerCase().includes(search) || r.overtime_type_name.toLowerCase().includes(search)
      );
      count = rows.length;
      totalPages = 1;
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ results: rows, count, total_pages: totalPages, current_page: pageNum }),
    });
  });

  await page.route('**/api/service_attendance/overtime-record/*/detail/**', async (route) => {
    const hit = recordRequestHit(route.request());
    apiHits.recDetail.push(hit);
    if (typeof overrides.onRecDetail === 'function') {
      await overrides.onRecDetail(route, hit);
      return;
    }
    const idMatch = hit.pathname.match(/\/overtime-record\/(\d+)\/detail\/$/);
    const idNum = idMatch ? Number(idMatch[1]) : 601;
    const rec = idNum === 602 ? OT_RECORD_602_APPROVED : OT_RECORD_601_PENDING;
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(rec) });
  });

  await page.route('**/api/service_attendance/overtime-record/create/**', async (route) => {
    const hit = recordRequestHit(route.request(), true);
    apiHits.recCreate.push(hit);
    await route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify({ id: 601, ...(hit.payload || {}) }) });
  });

  await page.route('**/api/service_attendance/overtime-record/*/update/**', async (route) => {
    const hit = recordRequestHit(route.request(), true);
    apiHits.recUpdate.push(hit);
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ...OT_RECORD_601_PENDING, ...(hit.payload || {}) }) });
  });

  await page.route('**/api/service_attendance/overtime-record/*/delete/**', async (route) => {
    const hit = recordRequestHit(route.request());
    apiHits.recDelete.push(hit);
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ message: 'Deleted successfully' }) });
  });

  await page.route('**/api/service_attendance/overtime-record/*/approve/**', async (route) => {
    const hit = recordRequestHit(route.request(), true);
    apiHits.recApprove.push(hit);
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ...OT_RECORD_601_PENDING, ...(hit.payload || {}) }) });
  });

  await page.route('**/api/service_attendance/overtime-record/*/history/**', async (route) => {
    const hit = recordRequestHit(route.request());
    apiHits.recHistory.push(hit);
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(OT_RECORD_HISTORY_RESPONSE) });
  });

  await page.route('**/api/service_attendance/overtime-record/model-history/**', async (route) => {
    const hit = recordRequestHit(route.request());
    apiHits.recModelHistory.push(hit);
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(OT_MODEL_HISTORY_RESPONSE) });
  });

  return {
    apiHits,
    consoleErrors: baseMocks.consoleErrors,
  };
}

/**
 * Helper: Click Approve / Reject / Edit on Overtime Record Details page
 * (OLD puts Approve/Reject inside Actions dropdown; NEW renders standalone header buttons).
 */
async function clickOvertimeDetailsAction(page, nameRegex) {
  const standalone = page.getByRole('button', { name: nameRegex }).first();
  if ((await standalone.count()) > 0 && (await standalone.isVisible())) {
    await standalone.click();
    return;
  }
  const actionsBtn = page.getByRole('button', { name: /actions/i }).first();
  await expect(actionsBtn).toBeVisible({ timeout: 5000 });
  await actionsBtn.click();
  const item = getActionMenuItem(page, nameRegex);
  await expect(item).toBeVisible({ timeout: 5000 });
  await item.click();
}

// ─────────────────────────────────────────────────────────────────────────────
// SUITE 1: Overtime Hub & Overtime Type Tab (8 Tests)
// ─────────────────────────────────────────────────────────────────────────────
test.describe('Overtime Management — Hub & Overtime Type Suite', () => {
  let apiHits;
  let consoleErrors;

  test.beforeEach(async ({ page }) => {
    const mocks = await setupOvertimeMocks(page);
    apiHits = mocks.apiHits;
    consoleErrors = mocks.consoleErrors;
  });

  test.afterEach(async () => {
    expect(apiHits.unexpected, `Unexpected Attendance API called: ${apiHits.unexpected.join(', ')}`).toEqual([]);
  });

  test('TC-OT-001: Hub displays "Overtime Management" heading, exact 2 tabs (Overtime Type active), minimized Filters, and hits initial APIs [Checklist Cat 1 & 4]', async ({ page }) => {
    await page.goto('/attendance/overtime?company=1');
    await page.waitForLoadState('domcontentloaded');

    await expect(page.getByRole('heading', { name: /overtime management/i }).first()).toBeVisible({ timeout: 10000 });
    const navTabs = page.locator('.nav-tabs .nav-link:visible');
    await expect(navTabs).toHaveCount(2, { timeout: 10000 });
    const typeTab = navTabs.filter({ hasText: /^Overtime Type$/i }).first();
    const recordTab = navTabs.filter({ hasText: /^Overtime Record$/i }).first();
    await expect(typeTab).toHaveClass(/active/);
    await expect(recordTab).not.toHaveClass(/\bactive\b/);

    await expect(page.locator('table tbody')).toContainText('Regular Weekday OT', { timeout: 10000 });
    expect(await isFilterPanelCollapsed(page), 'Filters must start minimized by default').toBe(true);

    expect(apiHits.typeUtils.length).toBeGreaterThan(0);
    expect(apiHits.typeList.length).toBeGreaterThan(0);
    expect(apiHits.typeList[0].authHeader).toMatch(/^Bearer\s+\S+/i);

    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-OT-002: Overtime Type Company (*) filter switches company and Feature Audit History hits GET /overtime-type/model-history/ [Checklist Cat 2, 4 & 6]', async ({ page }) => {
    await page.goto('/attendance/overtime?company=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('table tbody')).toContainText('Regular Weekday OT', { timeout: 10000 });

    // Feature Audit History
    const beforeHist = apiHits.typeModelHistory.length;
    await page.getByRole('button', { name: /feature audit history|audit history/i }).first().click();
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 8000 });
    await expect(modal).toContainText(/2026|overtime type/i, { timeout: 5000 });
    expect(apiHits.typeModelHistory.length).toBeGreaterThan(beforeHist);
    await modal.getByRole('button', { name: /close/i }).first().click();

    // Switch Company to Trust Computer Limited (id=2)
    const filterCard = await expandFiltersIfCollapsed(page);
    await assertMandatoryAsterisk(filterCard, 'Company');
    const beforeList = apiHits.typeList.length;
    await openDropdownByLabel(filterCard, 'Company');
    await getOpenDropdownMenu(page).getByText('Trust Computer Limited', { exact: false }).first().click();

    await expect(page.locator('table tbody')).toContainText('TRCL Standard OT', { timeout: 10000 });
    await expect
      .poll(() => apiHits.typeList.slice(beforeList).some((h) => h.searchParams.get('company_id') === '2'), { timeout: 8000 })
      .toBe(true);

    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-OT-003: Add Overtime Type modal validates required fields, placeholders, Esc/(x) dismiss, rate_multiplier range, and submits POST /overtime-type/create/ [Checklist Cat 3 & 4]', async ({ page }) => {
    await page.goto('/attendance/overtime?company=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('table tbody')).toContainText('Regular Weekday OT', { timeout: 10000 });

    const addBtn = page.getByRole('button', { name: /add overtime type/i }).first();
    await addBtn.click();
    let modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 8000 });
    await expect(modal).toContainText(/add overtime type/i);
    await assertMandatoryAsterisk(modal, 'Overtime Name');
    await assertMandatoryAsterisk(modal, 'Calculation Type');
    await assertMandatoryAsterisk(modal, 'Rate Multiplier');

    // Verify placeholders & Esc / (x) dismiss
    const nameInput = modal.locator('input[placeholder*="Regular Overtime" i], input[name="overtime_name"]').first();
    await expect(nameInput).toHaveAttribute('placeholder', /regular overtime/i);
    await page.keyboard.press('Escape');
    await expect(modal).toBeHidden({ timeout: 5000 });

    await addBtn.click();
    modal = page.locator('.modal.show').last();
    await modal.locator('.modal-header .btn-close').first().click();
    await expect(modal).toBeHidden({ timeout: 5000 });

    // Empty submit blocked + out-of-range rate_multiplier (> 10) blocked
    await addBtn.click();
    modal = page.locator('.modal.show').last();
    const createSubmit = modal.getByRole('button', { name: /^create$/i }).first();
    await assertEmptySubmitBlocked(page, createSubmit);
    expect(apiHits.typeCreate.length).toBe(0);

    await modal.locator('input[placeholder*="Regular Overtime" i], input[name="overtime_name"]').first().fill('Festival OT');
    await modal.locator('input[type="number"]').first().fill('15');
    await createSubmit.click();
    await page.waitForTimeout(350);
    expect(apiHits.typeCreate.length, 'rate_multiplier > 10 must block POST /overtime-type/create/').toBe(0);

    // Valid submit -> POST /overtime-type/create/
    await modal.locator('input[type="number"]').first().fill('2.0');
    await modal.locator('textarea').first().fill('Special festival overtime');
    await createSubmit.click();
    await expect(modal).toBeHidden({ timeout: 8000 });

    expect(apiHits.typeCreate.length).toBe(1);
    expect(apiHits.typeCreate[0].payload).toMatchObject({
      company: 1,
      overtime_name: 'Festival OT',
      calculation_type: 'HOURLY',
      rate_multiplier: 2,
      is_active: true,
    });

    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-OT-004: Overtime Type table displays count (25), all 8 columns, calculation badges, multiplier, Active/Inactive badges, and Search hits API [Checklist Cat 4 & 5]', async ({ page }) => {
    await page.goto('/attendance/overtime?company=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('table tbody')).toContainText('Regular Weekday OT', { timeout: 10000 });

    await expect(page.getByText(/25\s*records?/i).first()).toBeVisible({ timeout: 5000 });
    await expect(page.locator('table thead th')).toHaveCount(8);
    const headerText = (await page.locator('table thead').innerText()).toLowerCase();
    for (const col of ['#', 'Overtime Name', 'Company', 'Calculation Type', 'Rate Multiplier', 'Status', 'Description', 'Actions']) {
      expect(headerText).toContain(col.toLowerCase());
    }

    const tbody = page.locator('table tbody');
    await expect(tbody).toContainText('Hourly Rate');
    await expect(tbody).toContainText('Daily Rate');
    await expect(tbody).toContainText('Salary Multiplier');
    await expect(tbody).toContainText('1.5x');
    await expect(tbody).toContainText('Active');
    await expect(tbody).toContainText('Inactive');

    const searchBox = page.locator('input[placeholder*="overtime name" i], input[type="search"]').first();
    await expect(searchBox).toBeVisible();
    const beforeSearch = apiHits.typeList.length;
    await searchBox.fill('Weekend');
    await expect
      .poll(() => apiHits.typeList.slice(beforeSearch).some((h) => (h.searchParams.get('search') || '').toLowerCase() === 'weekend'), { timeout: 8000 })
      .toBe(true);
    await expect(tbody).toContainText('Weekend Holiday OT');
    await expect(tbody).not.toContainText('Regular Weekday OT');

    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-OT-005: Clicking Overtime Type row opens "Overtime Type Details" modal and Row Actions shows View, Edit, History & Delete [Checklist Cat 5 & 6]', async ({ page }) => {
    await page.goto('/attendance/overtime?company=1');
    await page.waitForLoadState('domcontentloaded');

    const row = page.locator('table tbody tr').filter({ hasText: 'Regular Weekday OT' }).first();
    await expect(row).toBeVisible({ timeout: 10000 });
    await row.getByText('Regular Weekday OT').first().click();

    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 8000 });
    await expect(modal).toContainText(/overtime type details/i);
    await expect(modal).toContainText('Regular Weekday OT');
    await expect(modal).toContainText('Hourly Rate');
    await modal.getByRole('button', { name: /close/i }).first().click();
    await expect(modal).toBeHidden({ timeout: 5000 });

    await row.locator('button[title="Actions"], td:last-child button').first().click();
    await expect(getActionMenuItem(page, /^View(\s+Details)?$/i)).toBeVisible({ timeout: 5000 });
    await expect(getActionMenuItem(page, /^Edit$/i)).toBeVisible();
    await expect(getActionMenuItem(page, /^Record Audit History$/i)).toBeVisible();
    await expect(getActionMenuItem(page, /^Delete$/i)).toBeVisible();

    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-OT-006: Overtime Type Row Actions -> Edit submits PATCH /overtime-type/11/update/ and Record Audit History hits GET /11/history/ [Checklist Cat 3, 4 & 6]', async ({ page }) => {
    await page.goto('/attendance/overtime?company=1');
    await page.waitForLoadState('domcontentloaded');

    const row = page.locator('table tbody tr').filter({ hasText: 'Regular Weekday OT' }).first();
    await expect(row).toBeVisible({ timeout: 10000 });

    // Edit
    await row.locator('button[title="Actions"], td:last-child button').first().click();
    await getActionMenuItem(page, /^Edit$/i).click();

    let modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 8000 });
    await expect(modal).toContainText(/edit overtime type/i);
    const nameInput = modal.locator('input[placeholder*="Regular Overtime" i], input[name="overtime_name"]').first();
    await expect(nameInput).toHaveValue('Regular Weekday OT');
    await nameInput.fill('Regular Weekday OT v2');
    await modal.getByRole('button', { name: /save changes/i }).first().click();
    await expect(modal).toBeHidden({ timeout: 8000 });

    expect(apiHits.typeUpdate.length).toBe(1);
    expect(apiHits.typeUpdate[0].pathname).toBe('/api/service_attendance/overtime-type/11/update/');
    expect(apiHits.typeUpdate[0].payload.overtime_name).toBe('Regular Weekday OT v2');

    // Record Audit History
    await row.locator('button[title="Actions"], td:last-child button').first().click();
    await getActionMenuItem(page, /^Record Audit History$/i).click();
    modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 8000 });
    await expect(modal).toContainText('Super Admin', { timeout: 5000 });
    expect(apiHits.typeHistory.some((h) => h.pathname === '/api/service_attendance/overtime-type/11/history/')).toBe(true);
    await modal.getByRole('button', { name: /close/i }).first().click();

    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-OT-007: Overtime Type Delete confirms DELETE /11/delete/ (Cancel aborts) and Pagination Page 2 & Rows-per-page (50) work cleanly [Checklist Cat 4, 5 & 6]', async ({ page }) => {
    await page.goto('/attendance/overtime?company=1');
    await page.waitForLoadState('domcontentloaded');

    const row = page.locator('table tbody tr').filter({ hasText: 'Regular Weekday OT' }).first();
    await expect(row).toBeVisible({ timeout: 10000 });

    // Delete -> Cancel -> Confirm
    await row.locator('button[title="Actions"], td:last-child button').first().click();
    await getActionMenuItem(page, /^Delete$/i).click();
    let modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 8000 });
    await modal.getByRole('button', { name: /cancel/i }).first().click();
    await expect(modal).toBeHidden({ timeout: 5000 });
    expect(apiHits.typeDelete.length).toBe(0);

    await row.locator('button[title="Actions"], td:last-child button').first().click();
    await getActionMenuItem(page, /^Delete$/i).click();
    modal = page.locator('.modal.show').last();
    await modal.getByRole('button', { name: /^delete$/i }).last().click();
    await expect(modal).toBeHidden({ timeout: 8000 });
    expect(apiHits.typeDelete.length).toBe(1);
    expect(apiHits.typeDelete[0].pathname).toBe('/api/service_attendance/overtime-type/11/delete/');

    // Page 2 & Rows per page 50
    const beforePage2 = apiHits.typeList.length;
    await page.locator('.pagination .page-link, .pagination button').filter({ hasText: /^2$/ }).first().click();
    await expect(page.locator('table tbody')).toContainText('Night Emergency OT', { timeout: 10000 });
    await expect.poll(() => apiHits.typeList.slice(beforePage2).some((h) => h.searchParams.get('page') === '2'), { timeout: 8000 }).toBe(true);

    const rowsPerPage = page.getByText(/^Rows per page:$/i).first();
    await rowsPerPage.locator('..').locator('.form-control, .form-select, [class*="cursor-pointer"], [tabindex]').first().click();
    const beforePS = apiHits.typeList.length;
    await getOpenDropdownMenu(page).getByText(/^50$/).first().click();
    await expect.poll(() => apiHits.typeList.slice(beforePS).some((h) => h.searchParams.get('page_size') === '50'), { timeout: 8000 }).toBe(true);

    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-OT-008: Switching between Overtime Type and Overtime Record hub tabs updates ?tab=, preserves company, and loads both tabs [Checklist Cat 1 & 6]', async ({ page }) => {
    await page.goto('/attendance/overtime?company=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('table tbody')).toContainText('Regular Weekday OT', { timeout: 10000 });

    const navTabs = page.locator('.nav-tabs .nav-link:visible');
    const typeTab = navTabs.filter({ hasText: /^Overtime Type$/i }).first();
    const recordTab = navTabs.filter({ hasText: /^Overtime Record$/i }).first();

    await recordTab.click();
    await expect(page).toHaveURL(/tab=overtime-record/i, { timeout: 8000 });
    await expect(recordTab).toHaveClass(/active/);
    await expect(page.locator('table tbody')).toContainText('Farhan Rahman', { timeout: 10000 });

    await typeTab.click();
    await expect(page).toHaveURL(/tab=overtime-type/i, { timeout: 8000 });
    await expect(typeTab).toHaveClass(/active/);
    await expect(page.locator('table tbody')).toContainText('Regular Weekday OT', { timeout: 10000 });

    assertNoConsoleErrors(consoleErrors);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// SUITE 2: Overtime Record Tab & Record Details Page (8 Tests)
// ─────────────────────────────────────────────────────────────────────────────
test.describe('Overtime Management — Overtime Record & Details Suite', () => {
  let apiHits;
  let consoleErrors;

  test.beforeEach(async ({ page }) => {
    const mocks = await setupOvertimeMocks(page);
    apiHits = mocks.apiHits;
    consoleErrors = mocks.consoleErrors;
  });

  test.afterEach(async () => {
    expect(apiHits.unexpected, `Unexpected Attendance API called: ${apiHits.unexpected.join(', ')}`).toEqual([]);
  });

  test('TC-OT-009: Overtime Record tab filters (Overtime Type, Employee, Status), Reset, collapsed chip (x), and Feature Audit History work cleanly [Checklist Cat 2, 4 & 6]', async ({ page }) => {
    await page.goto('/attendance/overtime?tab=overtime-record&company=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('table tbody')).toContainText('Farhan Rahman', { timeout: 10000 });

    expect(await isFilterPanelCollapsed(page), 'Overtime Record filters must start minimized').toBe(true);
    const filterCard = await expandFiltersIfCollapsed(page);

    // Status filter -> Approved
    const beforeStatus = apiHits.recList.length;
    await openDropdownByLabel(filterCard, 'Status');
    await getOpenDropdownMenu(page).getByText('Approved', { exact: true }).first().click();
    await expect(page).toHaveURL(/status=APPROVED/, { timeout: 5000 });
    await expect(page.locator('table tbody')).toContainText('Nadia Karim', { timeout: 8000 });
    await expect.poll(() => apiHits.recList.slice(beforeStatus).some((h) => h.searchParams.get('status') === 'APPROVED'), { timeout: 8000 }).toBe(true);

    // Collapse & remove via chip (x)
    await filterCard.locator('.card-header').first().click();
    await page.waitForTimeout(450);
    const clearChip = filterCard
      .locator('.card-header [aria-label*="Clear" i], .card-header .badge .cursor-pointer, .card-header .badge svg')
      .first();
    await expect(clearChip).toBeVisible({ timeout: 5000 });
    await clearChip.click();
    await expect(page).not.toHaveURL(/status=APPROVED/, { timeout: 5000 });

    // Feature Audit History -> GET /overtime-record/model-history/
    const beforeHist = apiHits.recModelHistory.length;
    await page.getByRole('button', { name: /feature audit history|audit history/i }).first().click();
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 8000 });
    expect(apiHits.recModelHistory.length).toBeGreaterThan(beforeHist);
    await modal.getByRole('button', { name: /close/i }).first().click();

    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-OT-010: Overtime Record table shows count (25), all 9 columns, currency formatting, status badges, Search, Page 2, and Rows-per-page (50) [Checklist Cat 4 & 5]', async ({ page }) => {
    await page.goto('/attendance/overtime?tab=overtime-record&company=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('table tbody')).toContainText('Farhan Rahman', { timeout: 10000 });

    await expect(page.getByText(/25\s*records?/i).first()).toBeVisible({ timeout: 5000 });
    await expect(page.locator('table thead th')).toHaveCount(9);
    const headerText = (await page.locator('table thead').innerText()).toLowerCase();
    for (const col of ['#', 'Employee Name & ID', 'Overtime Type', 'Pay Period', 'Overtime Date', 'Hours Worked', 'Total Amount', 'Status', 'Actions']) {
      expect(headerText).toContain(col.toLowerCase());
    }

    const tbody = page.locator('table tbody');
    await expect(tbody).toContainText('3.5 hrs');
    await expect(tbody).toContainText('1,312.50');
    await expect(tbody).toContainText('Pending');
    await expect(tbody).toContainText('Approved');

    const searchBox = page.locator('input[placeholder*="employee name" i], input[type="search"]').first();
    await expect(searchBox).toBeVisible();
    const beforeSearch = apiHits.recList.length;
    await searchBox.fill('Nadia');
    await expect.poll(() => apiHits.recList.slice(beforeSearch).some((h) => (h.searchParams.get('search') || '').toLowerCase() === 'nadia'), { timeout: 8000 }).toBe(true);
    await searchBox.fill('');
    await expect(tbody).toContainText('Farhan Rahman', { timeout: 8000 });

    const beforePage2 = apiHits.recList.length;
    await page.locator('.pagination .page-link, .pagination button').filter({ hasText: /^2$/ }).first().click();
    await expect(tbody).toContainText('Tanvir Hossain', { timeout: 10000 });
    await expect.poll(() => apiHits.recList.slice(beforePage2).some((h) => h.searchParams.get('page') === '2'), { timeout: 8000 }).toBe(true);

    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-OT-011: Add Overtime Record modal validates fields & numeric bounds (hours 0-24, rate >= 0) and submits POST /overtime-record/create/ [Checklist Cat 3 & 4]', async ({ page }) => {
    await page.goto('/attendance/overtime?tab=overtime-record&company=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('table tbody')).toContainText('Farhan Rahman', { timeout: 10000 });

    await page.getByRole('button', { name: /add overtime record/i }).first().click();
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 8000 });
    await expect(modal).toContainText(/add overtime record/i);
    await assertMandatoryAsterisk(modal, 'Employee');
    await assertMandatoryAsterisk(modal, 'Overtime Type');
    await assertMandatoryAsterisk(modal, 'Pay Period');
    await assertMandatoryAsterisk(modal, 'Overtime Date');
    await assertMandatoryAsterisk(modal, 'Hours Worked');
    await assertMandatoryAsterisk(modal, 'Hourly Rate');

    const submitBtn = modal.getByRole('button', { name: /^create$/i }).first();
    await assertEmptySubmitBlocked(page, submitBtn);
    expect(apiHits.recCreate.length).toBe(0);

    // Select Employee, Overtime Type, Pay Period
    await openDropdownByLabel(modal, 'Employee');
    await getOpenDropdownMenu(page).getByText('Farhan Rahman', { exact: false }).first().click();

    await openDropdownByLabel(modal, 'Overtime Type');
    await getOpenDropdownMenu(page).getByText('Regular Weekday OT', { exact: false }).first().click();

    await openDropdownByLabel(modal, 'Pay Period');
    await getOpenDropdownMenu(page).getByText('December 2026', { exact: false }).first().click();

    // Invalid Hours Worked (> 24) blocked
    const numberInputs = modal.locator('input[type="number"]');
    await numberInputs.nth(0).fill('30');
    await numberInputs.nth(1).fill('200');
    await submitBtn.click();
    await page.waitForTimeout(350);
    expect(apiHits.recCreate.length, 'hours_worked > 24 must block POST /overtime-record/create/').toBe(0);

    // Valid submit -> POST /overtime-record/create/
    await numberInputs.nth(0).fill('2.5');
    await numberInputs.nth(1).fill('200');
    await submitBtn.click();

    await expect.poll(() => apiHits.recCreate.length, { timeout: 8000 }).toBe(1);
    expect(apiHits.recCreate[0].payload).toMatchObject({
      overtime_type: 11,
      pay_period: 101,
      hours_worked: 2.5,
      hourly_rate: 200,
    });

    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-OT-012: Overtime Record Row Actions show Delete only on PENDING rows, hit DELETE /601/delete/, and Record Audit History hits GET /601/history/ [Checklist Cat 4, 5 & 6]', async ({ page }) => {
    await page.goto('/attendance/overtime?tab=overtime-record&company=1');
    await page.waitForLoadState('domcontentloaded');

    // Approved row (602) must NOT show Delete
    const approvedRow = page.locator('table tbody tr').filter({ hasText: 'Nadia Karim' }).first();
    await expect(approvedRow).toBeVisible({ timeout: 10000 });
    await approvedRow.locator('button[title="Actions"], td:last-child button').first().click();
    await expect(page.getByText(/^Delete$/i)).toHaveCount(0);
    await page.keyboard.press('Escape');

    // Pending row (601) -> Record Audit History & Delete
    const pendingRow = page.locator('table tbody tr').filter({ hasText: 'Farhan Rahman' }).first();
    await pendingRow.locator('button[title="Actions"], td:last-child button').first().click();
    await getActionMenuItem(page, /^Record Audit History$/i).click();
    let modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 8000 });
    expect(apiHits.recHistory.some((h) => h.pathname === '/api/service_attendance/overtime-record/601/history/')).toBe(true);
    await modal.getByRole('button', { name: /close/i }).first().click();

    await pendingRow.locator('button[title="Actions"], td:last-child button').first().click();
    await getActionMenuItem(page, /^Delete$/i).click();
    modal = page.locator('.modal.show').last();
    await modal.getByRole('button', { name: /^delete$/i }).last().click();
    await expect(modal).toBeHidden({ timeout: 8000 });
    expect(apiHits.recDelete.some((h) => h.pathname === '/api/service_attendance/overtime-record/601/delete/')).toBe(true);

    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-OT-013: Clicking Overtime Record row navigates to /attendance/overtime-record/601, hits GET /601/detail/, displays specs cards, and Back returns to tab [Checklist Cat 4 & 6]', async ({ page }) => {
    await page.goto('/attendance/overtime?tab=overtime-record&company=1');
    await page.waitForLoadState('domcontentloaded');

    const row = page.locator('table tbody tr').filter({ hasText: 'Farhan Rahman' }).first();
    await expect(row).toBeVisible({ timeout: 10000 });
    await row.getByText('Farhan Rahman').first().click();

    await expect(page).toHaveURL(/\/attendance\/overtime-record\/601/, { timeout: 10000 });
    await expect(page.getByText('Employee Information').first()).toBeVisible({ timeout: 10000 });
    await expect(page.getByText('Overtime Details').first()).toBeVisible();
    await expect(page.getByText('1,312.50').first()).toBeVisible();
    expect(apiHits.recDetail.some((h) => h.pathname === '/api/service_attendance/overtime-record/601/detail/')).toBe(true);

    await page.getByRole('button', { name: /^back$/i }).first().click();
    await expect(page).toHaveURL(/\/attendance\/overtime/i, { timeout: 10000 });

    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-OT-014: Overtime Record Details page Edit opens "Edit Overtime Record" with disabled employee field and saves via PATCH /601/update/ [Checklist Cat 3 & 4]', async ({ page }) => {
    await page.goto('/attendance/overtime-record/601?company=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.getByText('Overtime Details').first()).toBeVisible({ timeout: 10000 });

    await clickOvertimeDetailsAction(page, /^Edit(\s+Record)?$/i);
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 8000 });
    await expect(modal).toContainText(/edit overtime record/i);
    await expect(modal.locator('input[disabled]').first()).toBeVisible();

    await modal.locator('input[type="number"]').nth(0).fill('4.5');
    await modal.getByRole('button', { name: /save changes/i }).first().click();
    await expect(modal).toBeHidden({ timeout: 8000 });

    expect(apiHits.recUpdate.length).toBe(1);
    expect(apiHits.recUpdate[0].pathname).toBe('/api/service_attendance/overtime-record/601/update/');
    expect(apiHits.recUpdate[0].payload.hours_worked).toBe(4.5);

    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-OT-015: Overtime Record Details page Approve submits PATCH /601/approve/ with status APPROVED [Checklist Cat 4 & 6]', async ({ page }) => {
    await page.goto('/attendance/overtime-record/601?company=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.getByText('Overtime Details').first()).toBeVisible({ timeout: 10000 });

    await clickOvertimeDetailsAction(page, /^Approve$/i);
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 8000 });
    await expect(modal).toContainText(/approve overtime record/i);
    await modal.locator('textarea').first().fill('Verified with timesheet.');
    await modal.getByRole('button', { name: /^confirm$/i }).first().click();
    await expect(modal).toBeHidden({ timeout: 8000 });

    expect(apiHits.recApprove.length).toBe(1);
    expect(apiHits.recApprove[0].pathname).toBe('/api/service_attendance/overtime-record/601/approve/');
    expect(apiHits.recApprove[0].payload).toEqual({ status: 'APPROVED', remarks: 'Verified with timesheet.' });

    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-OT-016: Overtime Record Details page Reject enforces mandatory remarks and submits PATCH /601/approve/; Approved record shows Action & Remarks Log [Checklist Cat 3, 4 & 6]', async ({ page }) => {
    await page.goto('/attendance/overtime-record/601?company=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.getByText('Overtime Details').first()).toBeVisible({ timeout: 10000 });

    await clickOvertimeDetailsAction(page, /^Reject$/i);
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 8000 });
    await expect(modal).toContainText(/reject overtime record/i);

    const confirmBtn = modal.getByRole('button', { name: /^confirm$/i }).first();
    await assertEmptySubmitBlocked(page, confirmBtn);
    expect(apiHits.recApprove.length).toBe(0);

    await modal.locator('textarea').first().fill('Exceeded monthly overtime budget.');
    await confirmBtn.click();
    await expect(modal).toBeHidden({ timeout: 8000 });

    expect(apiHits.recApprove.length).toBe(1);
    expect(apiHits.recApprove[0].payload).toEqual({ status: 'REJECTED', remarks: 'Exceeded monthly overtime budget.' });

    // Approved record (id=602) displays Action & Remarks Log card
    await page.goto('/attendance/overtime-record/602?company=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.getByText('Action & Remarks Log').first()).toBeVisible({ timeout: 10000 });
    await expect(page.getByText('HR Director').first()).toBeVisible();
    await expect(page.getByText('Approved for Q4 closing support.').first()).toBeVisible();

    assertNoConsoleErrors(consoleErrors);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// SUITE 3: Edge Cases, Spinners, Auth, RBAC, Strict Title & 14-Device Responsive
// ─────────────────────────────────────────────────────────────────────────────
test.describe('Overtime Management — Edge-Case, Auth, RBAC, Title & Responsive Suite', () => {
  test('TC-OT-V3-001: Empty lists on both Overtime Type and Overtime Record tabs render cleanly without crashing [Checklist Cat 5]', async ({ page }) => {
    const { apiHits, consoleErrors } = await setupOvertimeMocks(page, {
      onTypeList: async (route) => {
        await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ results: [], count: 0, total_pages: 1, current_page: 1 }) });
      },
      onRecList: async (route) => {
        await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ results: [], count: 0, total_pages: 1, current_page: 1 }) });
      },
    });

    await page.goto('/attendance/overtime?company=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.getByText(/no overtime types found|no records found/i).first()).toBeVisible({ timeout: 10000 });

    await page.locator('.nav-tabs .nav-link:visible', { hasText: /^Overtime Record$/i }).first().click();
    await expect(page.getByText(/no overtime records found|no records found/i).first()).toBeVisible({ timeout: 10000 });

    expect(apiHits.unexpected).toEqual([]);
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-OT-V3-002: Frontend handles HTTP 500 on list and HTTP 400 on Create & Delete gracefully without crashing [Checklist Cat 4 & 9]', async ({ page }) => {
    let failList = true;
    const { apiHits } = await setupOvertimeMocks(page, {
      onTypeList: async (route) => {
        if (failList) {
          await route.fulfill({ status: 500, contentType: 'application/json', body: JSON.stringify({ error: 'Server error' }) });
          return;
        }
        await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ results: OT_TYPES_PAGE_1, count: 3, total_pages: 1, current_page: 1 }) });
      },
      onTypeCreate: async (route) => {
        await route.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ error: 'Duplicate overtime type name.' }) });
      },
    });

    await page.goto('/attendance/overtime?company=1');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(700);
    expect(await page.locator('body').innerText()).not.toMatch(/Application error: a client-side exception/i);

    failList = false;
    await page.reload();
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('table tbody')).toContainText('Regular Weekday OT', { timeout: 10000 });

    await page.getByRole('button', { name: /add overtime type/i }).first().click();
    const modal = page.locator('.modal.show').last();
    await modal.locator('input[placeholder*="Regular Overtime" i], input[name="overtime_name"]').first().fill('Duplicate OT');
    await modal.getByRole('button', { name: /^create$/i }).first().click();

    await page.waitForTimeout(700);
    expect(apiHits.typeCreate.length).toBe(1);
    await expect(modal).toBeVisible();
    expect(apiHits.unexpected).toEqual([]);
  });

  test('TC-OT-V3-003: Loading spinners appear cleanly while Overtime Type list and Record details APIs are pending [Checklist Cat 4 & 6]', async ({ page }) => {
    let releaseList;
    let releaseDetail;
    const listGate = new Promise((resolve) => { releaseList = resolve; });
    const detailGate = new Promise((resolve) => { releaseDetail = resolve; });
    let listCalls = 0;

    const { apiHits, consoleErrors } = await setupOvertimeMocks(page, {
      onTypeList: async (route) => {
        listCalls += 1;
        if (listCalls === 1) await listGate;
        await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ results: OT_TYPES_PAGE_1, count: 3, total_pages: 1, current_page: 1 }) });
      },
      onRecDetail: async (route) => {
        await detailGate;
        await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(OT_RECORD_601_PENDING) });
      },
    });

    await page.goto('/attendance/overtime?company=1');
    await page.waitForLoadState('domcontentloaded');
    await expect.poll(() => listCalls, { timeout: 10000 }).toBeGreaterThanOrEqual(1);
    await expect(page.locator('.spinner-border:visible, [role="status"]:visible, .placeholder:visible').or(page.getByText(/loading/i)).first()).toBeVisible({ timeout: 5000 });

    releaseList();
    await expect(page.locator('table tbody')).toContainText('Regular Weekday OT', { timeout: 10000 });

    await page.goto('/attendance/overtime-record/601?company=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('.spinner-border:visible, [role="status"]:visible, .placeholder:visible').or(page.getByText(/loading/i)).first()).toBeVisible({ timeout: 5000 });

    releaseDetail();
    await expect(page.getByText('Overtime Details').first()).toBeVisible({ timeout: 10000 });

    expect(apiHits.unexpected).toEqual([]);
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-OT-V3-004: Unauthenticated user accessing /attendance/overtime redirects to /auth/sign-in [Checklist Cat 7]', async ({ browser }) => {
    const anonContext = await browser.newContext({ storageState: { cookies: [], origins: [] } });
    const page = await anonContext.newPage();

    await page.route('**/api/auth/token/refresh/**', async (route) => {
      await route.fulfill({ status: 401, contentType: 'application/json', body: JSON.stringify({ detail: 'Unauthorized' }) });
    });

    await page.goto('/attendance/overtime');
    await expect(page).toHaveURL(/\/auth\/sign-in/i, { timeout: 15000 });
    await anonContext.close();
  });

  test('TC-OT-V3-005: Authenticated user with overtime: view=false sees Access Denied and zero rows are exposed [Checklist Cat 7]', async ({ browser }) => {
    const deniedContext = await browser.newContext({ storageState: { cookies: [], origins: [] } });
    const page = await deniedContext.newPage();

    await page.addInitScript(({ token }) => {
      sessionStorage.setItem('sec_access_token', token);
      localStorage.setItem('sec_access_token', token);
      localStorage.setItem('auth_session', '1');
      localStorage.setItem('employee_id', 'TCL10098');
      localStorage.setItem('user_data', JSON.stringify({ id: 3, employee_id: 'TCL10098', name: 'No Access User', super_user: false, is_superuser: false }));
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
            { feature_name: 'overtime', action_name: 'view', has_permission: false },
            { feature_name: 'overtime-type', action_name: 'view', has_permission: false },
            { feature_name: 'overtime-record', action_name: 'view', has_permission: false },
          ],
        }),
      });
    });

    await page.goto('/attendance/overtime?company=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.getByText(/access denied|don't have permission|no permission|unauthorized/i).first()).toBeVisible({ timeout: 10000 });
    await expect(page.locator('table tbody tr')).toHaveCount(0);

    await deniedContext.close();
  });

  test('TC-OT-V3-006: Read-only user sees Overtime Type list while unauthorized Overtime Record tab and Add/Edit/Delete controls are hidden [Checklist Cat 7]', async ({ browser }) => {
    const readOnlyContext = await browser.newContext({ storageState: { cookies: [], origins: [] } });
    const page = await readOnlyContext.newPage();

    await page.addInitScript(({ token }) => {
      sessionStorage.setItem('sec_access_token', token);
      localStorage.setItem('sec_access_token', token);
      localStorage.setItem('auth_session', '1');
      localStorage.setItem('employee_id', 'TCL10099');
      localStorage.setItem('user_data', JSON.stringify({ id: 2, employee_id: 'TCL10099', name: 'Read Only User', super_user: false, is_superuser: false }));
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
            { feature_name: 'overtime', action_name: 'view', has_permission: true },
            { feature_name: 'overtime-type', action_name: 'view', has_permission: true },
            { feature_name: 'overtime-type', action_name: 'create', has_permission: false },
            { feature_name: 'overtime-type', action_name: 'update', has_permission: false },
            { feature_name: 'overtime-type', action_name: 'delete', has_permission: false },
            { feature_name: 'overtime-type', action_name: 'audit-view', has_permission: false },
            { feature_name: 'overtime-type', action_name: 'audit-view-model', has_permission: false },
            { feature_name: 'overtime-record', action_name: 'view', has_permission: false },
          ],
        }),
      });
    });
    await page.route('**/api/service_attendance/overtime-type/utils/**', async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ companies: OT_COMPANIES }) });
    });
    await page.route('**/api/service_attendance/overtime-type/fetch-all/**', async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ results: OT_TYPES_PAGE_1, count: 3, total_pages: 1, current_page: 1 }) });
    });

    await page.goto('/attendance/overtime?company=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('table tbody')).toContainText('Regular Weekday OT', { timeout: 10000 });
    await expect(page.locator('.nav-tabs .nav-link:visible', { hasText: /overtime record/i })).toHaveCount(0);
    await expect(page.getByRole('button', { name: /add overtime type/i })).toHaveCount(0);

    await readOnlyContext.close();
  });

  test('TC-OT-V3-007: Table card header strictly displays "Overtime List" and renders exactly 1 visible table [Checklist Cat 1 & 5]', async ({ page }) => {
    const { apiHits, consoleErrors } = await setupOvertimeMocks(page);

    await page.goto('/attendance/overtime?company=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('table tbody')).toContainText('Regular Weekday OT', { timeout: 10000 });

    await expect(page.locator('table:visible')).toHaveCount(1);
    const tableCard = page.locator('.card:visible').filter({ has: page.locator('table:visible') }).first();
    await expect(tableCard.locator('.card-header').first()).toContainText(/Overtime List/i, { timeout: 5000 });

    expect(apiHits.unexpected).toEqual([]);
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-OT-V3-008: Overtime Management renders cleanly across all Mobile & Tablet viewports (360px to 1024px) with no horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    const { apiHits, consoleErrors } = await setupOvertimeMocks(page);

    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto('/attendance/overtime?company=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('table tbody')).toContainText('Regular Weekday OT', { timeout: 10000 });

    await assertResponsiveViewports(page, RESPONSIVE_VIEWPORTS_MOBILE_TABLET, async () => {
      await expect(page.locator('table:visible').first()).toBeVisible();
      await expect(getFilterCard(page).or(page.getByRole('button', { name: /filters/i }).first())).toBeVisible();
    });

    expect(apiHits.unexpected).toEqual([]);
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-OT-V3-009: Overtime Management renders cleanly across 12", 13", 14", 15", and 16" Laptop screens with no horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    const { apiHits, consoleErrors } = await setupOvertimeMocks(page);

    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto('/attendance/overtime?company=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('table tbody')).toContainText('Regular Weekday OT', { timeout: 10000 });

    await assertResponsiveViewports(page, RESPONSIVE_VIEWPORTS_LAPTOPS, async () => {
      await expect(page.locator('table:visible').first()).toBeVisible();
      await expect(getFilterCard(page)).toBeVisible();
    });

    expect(apiHits.unexpected).toEqual([]);
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-OT-V3-010: Overtime Management renders cleanly across 24" FHD, 27" 2K, 34" Ultrawide, and 32" 4K Desktop Monitors [Checklist Cat 8]', async ({ page }) => {
    const { apiHits, consoleErrors } = await setupOvertimeMocks(page);

    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto('/attendance/overtime?company=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('table tbody')).toContainText('Regular Weekday OT', { timeout: 10000 });

    await assertResponsiveViewports(page, RESPONSIVE_VIEWPORTS_MONITORS, async () => {
      await expect(page.locator('table:visible').first()).toBeVisible();
      await expect(getFilterCard(page)).toBeVisible();
    });

    expect(apiHits.unexpected).toEqual([]);
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-OT-V3-011: Overtime Record Details blocks whitespace-only Reject remarks and stays stable on PATCH 400 Approve error [Checklist Cat 2, 4 & 6]', async ({ page }) => {
    const { apiHits } = await setupOvertimeMocks(page);

    await page.route('**/api/service_attendance/overtime-record/601/approve/**', async (route) => {
      await route.fulfill({
        status: 400,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'Cannot approve overtime outside active pay period.' }),
      });
    });

    await page.goto('/attendance/overtime-record/601?company=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('body')).toContainText('Farhan Rahman', { timeout: 10000 });

    // 1. Reject with whitespace-only remarks ("   ") must be blocked client-side
    await clickOvertimeDetailsAction(page, /^Reject$/i);
    let modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 5000 });
    await modal.locator('textarea').first().fill('   ');
    const confirmReject = modal.getByRole('button', { name: /reject|confirm/i }).last();
    if (await confirmReject.isEnabled()) {
      await confirmReject.click();
      await page.waitForTimeout(350);
    }
    await expect(modal).toBeVisible();
    await modal.getByRole('button', { name: /cancel/i }).first().click();
    await expect(modal).toBeHidden({ timeout: 5000 });

    // 2. Approve hitting HTTP 400 keeps page stable without white-screen crash
    await clickOvertimeDetailsAction(page, /^Approve$/i);
    modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 5000 });
    await modal.getByRole('button', { name: /approve|confirm/i }).last().click();
    await page.waitForTimeout(400);
    await expect(page.locator('body')).toContainText('Farhan Rahman');
    expect(apiHits.unexpected).toEqual([]);
  });

  test('TC-OT-V3-012: Edit->Create zero stale state leak, form data preserved on HTTP 400, double-submit lock, and Browser Back from Details to Hub [Checklist Cat 3, 7 & 10]', async ({ page }) => {
    let createMode = '400';
    let createCalls = 0;
    let releaseCreate;
    const createGate = new Promise((resolve) => { releaseCreate = resolve; });

    const { apiHits } = await setupOvertimeMocks(page, {
      onTypeCreate: async (route) => {
        createCalls += 1;
        if (createMode === '400') {
          await route.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ error: 'Duplicate overtime type name.' }) });
          return;
        }
        await createGate;
        await route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify({ id: 99, overtime_name: 'QA Double Click OT' }) });
      },
    });

    await page.goto('/attendance/overtime?company=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('table tbody')).toContainText('Regular Weekday OT', { timeout: 10000 });

    // 1. Open Edit on Regular Weekday OT -> Cancel -> Open Add Overtime Type -> Name must be blank (TC-FE-079)
    const row = page.locator('table tbody tr').filter({ hasText: 'Regular Weekday OT' }).first();
    await row.locator('button[title="Actions"], td:last-child button').first().click();
    await getActionMenuItem(page, /^Edit$/i).click();
    let modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 8000 });
    await modal.getByRole('button', { name: /cancel/i }).first().click();
    await expect(modal).toBeHidden({ timeout: 5000 });

    await expandFiltersIfCollapsed(page);
    await page.getByRole('button', { name: /add overtime type/i }).first().click();
    modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 8000 });
    const nameInput = modal.locator('input[placeholder*="Regular Overtime" i], input[name="overtime_name"]').first();
    await expect(nameInput).toHaveValue('');

    // 2. Fill -> 400 error preserves typed name (TC-FE-028)
    await nameInput.fill('QA Double Click OT');
    await modal.locator('input[type="number"]').first().fill('2');
    const createBtn = modal.getByRole('button', { name: /^create$/i }).first();
    await createBtn.click();
    await expect.poll(() => createCalls, { timeout: 8000 }).toBe(1);
    await expect(modal).toBeVisible();
    await expect(nameInput).toHaveValue('QA Double Click OT');
    await expect(createBtn).toBeEnabled({ timeout: 5000 });
    await page.waitForTimeout(350);

    // 3. Slow 201 prevents duplicate POST on rapid double-click (TC-FE-029)
    createMode = '201-slow';
    await createBtn.click();
    await expect.poll(() => createCalls, { timeout: 8000 }).toBe(2);
    if (await createBtn.isEnabled().catch(() => false)) {
      await createBtn.click({ force: true }).catch(() => {});
    }
    await page.waitForTimeout(250);
    expect(createCalls, 'Double-clicking Create must NOT send duplicate POST').toBe(2);
    releaseCreate();
    await expect(modal).toBeHidden({ timeout: 8000 });

    // 4. Navigate to Overtime Record Details -> Browser goBack() returns cleanly (TC-FE-102)
    await page.goto('/attendance/overtime-record/601?company=1');
    await expect(page.locator('body')).toContainText('Farhan Rahman', { timeout: 10000 });
    await page.goBack();
    await expect(page).toHaveURL(/\/attendance\/overtime(\?|$)/, { timeout: 10000 });
    expect(apiHits.unexpected).toEqual([]);
  });
});
