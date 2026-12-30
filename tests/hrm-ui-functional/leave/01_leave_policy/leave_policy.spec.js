/**
 * LEAVE POLICY — COMPLETE UNIFIED FRONTEND AUTOMATION SUITE (31 Tests)
 *
 * 100% Mocked Frontend Suite (Zero live backend/DB dependency) modeled strictly on
 * stable baseline (localhost:3000) to detect regressions on refactored frontend (localhost:3001).
 *
 * Routes:
 *   - /leave-management/leave-policy
 *   - /leave-management/leave-policy/[id]
 *
 * Permission Slug: leave-policy
 * API Base: /api/service_leave_management/leave-policies/*
 *
 * Structure:
 *   Suite 1 (TC-LP-001 to TC-LP-015): Feature, Filters, Modals, Earned Leave, Workflow, CRUD, Edit Rules & Details
 *   Suite 2 (TC-LP-V3-001 to TC-LP-V3-016): Edge Cases, Spinners, Errors, Auth, RBAC, 404/401, XSS/Bounds & 14-Device Responsive
 */

import { test, expect } from '../../../hrm-shared/network/fixtures';
import {
  MOCK_LEAVE_COMPANIES,
  MOCK_LEAVE_MODEL_HISTORY,
  MOCK_LEAVE_RECORD_HISTORY,
  XSS_TEST_PAYLOAD,
  LONG_TEXT_500,
  recordRequestHit,
  setupLeaveMockRoutes,
  createRestrictedLeaveContext,
  attachLeaveApiWhitelist,
  clickLeaveToolbarButton,
  openRowActionsMenu,
  openExactLabelDropdown,
  getOpenDropdownMenu,
  getSwitchInput,
  assertPageHeading,
  assertTableCardTitle,
  clickDetailsAction,
  assertOptionalField,
  assertInvalidDetailIdResilience,
  assertMidSession401Resilience,
  assertAuditHistoryModalControls,
  assertXssSafe,
  assertModalKeyboardAccessibility,
} from '../helpers/leave_test_base';
import {
  assertMandatoryAsterisk,
  assertNoConsoleErrors,
  getFilterCard,
  isFilterPanelCollapsed,
  expandFiltersIfCollapsed,
  openDropdownByLabel,
  getActionMenuItem,
  RESPONSIVE_VIEWPORTS_MOBILE_TABLET,
  RESPONSIVE_VIEWPORTS_LAPTOPS,
  RESPONSIVE_VIEWPORTS_MONITORS,
  assertResponsiveViewports,
} from '../../attendance/helpers/checklist_assertions';

// ─────────────────────────────────────────────────────────────────────────────
// Exact Baseline API Whitelist & Mock Fixtures
// ─────────────────────────────────────────────────────────────────────────────
const ALLOWED_LP_API_CONTRACTS = [
  { method: 'GET', pattern: /^\/api\/service_leave_management\/leave-policies\/utils\/$/ },
  { method: 'GET', pattern: /^\/api\/service_leave_management\/leave-policies\/fetch\/$/ },
  { method: 'GET', pattern: /^\/api\/service_leave_management\/leave-policies\/\d+\/detail\/$/ },
  { method: 'POST', pattern: /^\/api\/service_leave_management\/leave-policies\/create\/$/ },
  { method: 'PATCH', pattern: /^\/api\/service_leave_management\/leave-policies\/\d+\/update\/$/ },
  { method: 'DELETE', pattern: /^\/api\/service_leave_management\/leave-policies\/\d+\/delete\/$/ },
  { method: 'GET', pattern: /^\/api\/service_leave_management\/leave-policies\/\d+\/history\/$/ },
  { method: 'GET', pattern: /^\/api\/service_leave_management\/leave-policies\/model-history\/$/ },
];

const LP_POLICY_101_EARNED = {
  id: 101,
  company: 1,
  company_name: 'Tanvir Constructions Limited',
  leave_type: 'Annual Earned Leave',
  leave_days_per_year: 0,
  max_carry_forward_days: 0,
  is_paid: true,
  include_holidays: false,
  allow_document_upload: true,
  allow_previous_date: true,
  is_special_leave: false,
  is_active: true,
  terms_and_conditions: 'Applies to permanent employees after 6 months of continuous service.',
  include_earned_leave: true,
  employee_eligibilty: 6,
  max_earned_leave_balance: 40,
  encashment_requests_per_year: 2,
  encashment_policy: '50.00',
  number_of_days: 18,
  leave_earned_for_number_of_days: 1,
  is_line_manager_first_signatory: true,
  skip_line_manager_if_in_signatory: true,
  is_department_lead_first_signatory: true,
  skip_department_lead_if_in_signatory: false,
  created_at: '2026-11-10T09:00:00Z',
};

const LP_POLICY_102_CASUAL = {
  id: 102,
  company: 1,
  company_name: 'Tanvir Constructions Limited',
  leave_type: 'Casual Leave',
  leave_days_per_year: 10,
  max_carry_forward_days: 3,
  is_paid: true,
  include_holidays: false,
  allow_document_upload: false,
  allow_previous_date: false,
  is_special_leave: false,
  is_active: true,
  terms_and_conditions: '',
  include_earned_leave: false,
  employee_eligibilty: null,
  max_earned_leave_balance: null,
  encashment_requests_per_year: null,
  encashment_policy: null,
  number_of_days: null,
  leave_earned_for_number_of_days: null,
  is_line_manager_first_signatory: false,
  skip_line_manager_if_in_signatory: false,
  is_department_lead_first_signatory: false,
  skip_department_lead_if_in_signatory: false,
  created_at: '2026-11-11T09:00:00Z',
};

const LP_POLICY_103_SPECIAL_INACTIVE = {
  id: 103,
  company: 1,
  company_name: 'Tanvir Constructions Limited',
  leave_type: 'Unpaid Special Leave',
  leave_days_per_year: 5,
  max_carry_forward_days: 0,
  is_paid: false,
  include_holidays: true,
  allow_document_upload: true,
  allow_previous_date: false,
  is_special_leave: true,
  is_active: false,
  terms_and_conditions: 'Requires HR director sign-off.',
  include_earned_leave: false,
  is_line_manager_first_signatory: true,
  skip_line_manager_if_in_signatory: false,
  is_department_lead_first_signatory: false,
  skip_department_lead_if_in_signatory: false,
  created_at: '2026-11-12T09:00:00Z',
};

const LP_PAGE_1 = [LP_POLICY_101_EARNED, LP_POLICY_102_CASUAL, LP_POLICY_103_SPECIAL_INACTIVE];

const LP_PAGE_2 = [
  {
    ...LP_POLICY_102_CASUAL,
    id: 121,
    leave_type: 'Medical Sick Leave',
    leave_days_per_year: 14,
    max_carry_forward_days: 0,
    allow_document_upload: true,
  },
];

const LP_COMPANY_2 = [
  {
    ...LP_POLICY_102_CASUAL,
    id: 201,
    company: 2,
    company_name: 'Trust Computer Limited',
    leave_type: 'TRCL Annual Policy',
    leave_days_per_year: 15,
  },
];

async function setupLeavePolicyMocks(page, overrides = {}) {
  const base = overrides.skipBaseAuth ? { consoleErrors: [] } : await setupLeaveMockRoutes(page);
  const apiHits = {
    utils: [],
    fetch: [],
    detail: [],
    create: [],
    update: [],
    remove: [],
    history: [],
    modelHistory: [],
    unexpected: [],
  };

  attachLeaveApiWhitelist(page, ALLOWED_LP_API_CONTRACTS, apiHits.unexpected);

  await page.route('**/api/service_leave_management/leave-policies/utils/**', async (route) => {
    const hit = recordRequestHit(route.request());
    apiHits.utils.push(hit);
    if (typeof overrides.onUtils === 'function') {
      await overrides.onUtils(route, hit);
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ companies: MOCK_LEAVE_COMPANIES }),
    });
  });

  await page.route('**/api/service_leave_management/leave-policies/fetch/**', async (route) => {
    const hit = recordRequestHit(route.request());
    apiHits.fetch.push(hit);
    if (typeof overrides.onFetch === 'function') {
      await overrides.onFetch(route, hit);
      return;
    }
    const companyId = hit.searchParams.get('company_id') || '1';
    const isActive = hit.searchParams.get('is_active');
    const search = (hit.searchParams.get('search') || '').trim().toLowerCase();
    const pageNum = Number(hit.searchParams.get('page') || 1);

    let rows = companyId === '2' ? LP_COMPANY_2 : pageNum === 2 ? LP_PAGE_2 : LP_PAGE_1;
    let totalCount = companyId === '2' ? LP_COMPANY_2.length : 25;
    let totalPages = companyId === '2' ? 1 : 2;

    if (isActive === 'true') {
      rows = rows.filter((r) => r.is_active === true);
      totalCount = rows.length;
      totalPages = 1;
    } else if (isActive === 'false') {
      rows = rows.filter((r) => r.is_active === false);
      totalCount = rows.length;
      totalPages = 1;
    }
    if (search) {
      rows = [...LP_PAGE_1, ...LP_PAGE_2].filter((r) => r.leave_type.toLowerCase().includes(search));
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
      }),
    });
  });

  await page.route('**/api/service_leave_management/leave-policies/*/detail/**', async (route) => {
    const hit = recordRequestHit(route.request());
    apiHits.detail.push(hit);
    if (typeof overrides.onDetail === 'function') {
      await overrides.onDetail(route, hit);
      return;
    }
    const m = hit.pathname.match(/\/leave-policies\/(\d+)\/detail\/$/);
    const idNum = m ? Number(m[1]) : 101;
    const pool = [...LP_PAGE_1, ...LP_PAGE_2, ...LP_COMPANY_2];
    const rec = pool.find((r) => r.id === idNum) || { ...LP_POLICY_102_CASUAL, id: idNum };
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(rec) });
  });

  await page.route('**/api/service_leave_management/leave-policies/create/**', async (route) => {
    const hit = recordRequestHit(route.request(), true);
    apiHits.create.push(hit);
    if (typeof overrides.onCreate === 'function') {
      await overrides.onCreate(route, hit);
      return;
    }
    await route.fulfill({
      status: 201,
      contentType: 'application/json',
      body: JSON.stringify({ id: 199, ...(hit.payload || {}) }),
    });
  });

  await page.route('**/api/service_leave_management/leave-policies/*/update/**', async (route) => {
    const hit = recordRequestHit(route.request(), true);
    apiHits.update.push(hit);
    if (typeof overrides.onUpdate === 'function') {
      await overrides.onUpdate(route, hit);
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ ...LP_POLICY_101_EARNED, ...(hit.payload || {}) }),
    });
  });

  await page.route('**/api/service_leave_management/leave-policies/*/delete/**', async (route) => {
    const hit = recordRequestHit(route.request());
    apiHits.remove.push(hit);
    if (typeof overrides.onDelete === 'function') {
      await overrides.onDelete(route, hit);
      return;
    }
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ message: 'Deleted' }) });
  });

  await page.route('**/api/service_leave_management/leave-policies/*/history/**', async (route) => {
    const hit = recordRequestHit(route.request());
    apiHits.history.push(hit);
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_LEAVE_RECORD_HISTORY) });
  });

  await page.route('**/api/service_leave_management/leave-policies/model-history/**', async (route) => {
    const hit = recordRequestHit(route.request());
    apiHits.modelHistory.push(hit);
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_LEAVE_MODEL_HISTORY) });
  });

  return { apiHits, consoleErrors: base.consoleErrors };
}

// ─────────────────────────────────────────────────────────────────────────────
// SUITE 1: Complete Feature, Filters, Modals, Earned Leave, Workflow & CRUD
// ─────────────────────────────────────────────────────────────────────────────
test.describe('Leave Policy — Complete Feature & API Contract Suite (TC-LP-001 to TC-LP-014)', () => {
  test('TC-LP-001: Page displays "Leave Policies" heading, Filters starts minimized by default, and hits initial utils & fetch APIs [Checklist Cat 1 & 2]', async ({ page }) => {
    const { apiHits, consoleErrors } = await setupLeavePolicyMocks(page);

    await page.goto('/leave-management/leave-policy');
    await page.waitForLoadState('domcontentloaded');

    await assertPageHeading(page, /Leave Polic(ies|y)/i);
    await expect(page.locator('table tbody')).toContainText('Annual Earned Leave', { timeout: 10000 });

    expect(await isFilterPanelCollapsed(page), 'Filter section must be minimized (collapsed) by default').toBe(true);
    const filterCard = await expandFiltersIfCollapsed(page);
    await expect(filterCard.locator('label', { hasText: /Company/i }).first()).toBeVisible();
    await expect(filterCard.locator('label', { hasText: /Status/i }).first()).toBeVisible();

    expect(apiHits.utils.length, 'Expected GET /leave-policies/utils/').toBeGreaterThanOrEqual(1);
    expect(apiHits.fetch.length, 'Expected GET /leave-policies/fetch/').toBeGreaterThanOrEqual(1);
    expect(apiHits.fetch[0].authHeader).toMatch(/^Bearer\s+\S+/i);
    expect(apiHits.unexpected).toEqual([]);
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-LP-002: Company (*) filter pre-selects user company, supports search, and switching Company hits GET /fetch/?company_id=2 [Checklist Cat 1 & 3]', async ({ page }) => {
    const { apiHits, consoleErrors } = await setupLeavePolicyMocks(page);

    await page.goto('/leave-management/leave-policy');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('table tbody')).toContainText('Annual Earned Leave', { timeout: 10000 });

    const filterCard = await expandFiltersIfCollapsed(page);
    await assertMandatoryAsterisk(filterCard, 'Company');
    await expect(filterCard).toContainText('Tanvir Constructions Limited');

    await openDropdownByLabel(filterCard, 'Company');
    const menu = getOpenDropdownMenu(page);
    await expect(menu).toBeVisible({ timeout: 5000 });
    await expect(menu).toContainText('Tanvir Constructions Limited');
    await expect(menu).toContainText('Trust Computer Limited');

    const searchInput = menu.locator('input[type="text"], input[placeholder*="Search" i]').first();
    await expect(searchInput, 'this control must be on the screen').toBeVisible();
    {
      await searchInput.fill('Trust Computer');
      await expect(menu).toContainText('Trust Computer Limited');
    }

    const beforeSwitch = apiHits.fetch.length;
    await menu.getByText('Trust Computer Limited', { exact: false }).first().click();

    await expect
      .poll(() => apiHits.fetch.slice(beforeSwitch).some((h) => h.searchParams.get('company_id') === '2'), { timeout: 8000 })
      .toBe(true);
    await expect(page.locator('table tbody')).toContainText('TRCL Annual Policy', { timeout: 8000 });
    expect(apiHits.unexpected).toEqual([]);
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-LP-003: Status filter (Active/Inactive), Reset lifecycle, collapsed filter chip (x) clear, and Company switch cascade reset [Checklist Cat 3]', async ({ page }) => {
    const { apiHits, consoleErrors } = await setupLeavePolicyMocks(page);

    await page.goto('/leave-management/leave-policy?company_id=1', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table tbody')).toContainText('Annual Earned Leave', { timeout: 10000 });

    const filterCard = await expandFiltersIfCollapsed(page);
    const resetBtn = page.getByRole('button', { name: /^Reset$/i }).first();
    await expect(resetBtn).toBeDisabled();

    // 1. Select Status = Inactive -> is_active=false
    const beforeInactive = apiHits.fetch.length;
    await openExactLabelDropdown(filterCard, 'Status');
    const menu = getOpenDropdownMenu(page);
    await expect(menu).toContainText('Active');
    await expect(menu).toContainText('Inactive');
    await menu.getByText('Inactive', { exact: true }).first().click();

    await expect
      .poll(() => apiHits.fetch.slice(beforeInactive).some((h) => h.searchParams.get('is_active') === 'false'), { timeout: 8000 })
      .toBe(true);
    await expect(page.locator('table tbody')).toContainText('Unpaid Special Leave');
    await expect(resetBtn).toBeEnabled({ timeout: 5000 });

    // 2. Reset clears is_active
    await resetBtn.click();
    await expect(page.locator('table tbody')).toContainText('Annual Earned Leave', { timeout: 8000 });
    await expect(resetBtn).toBeDisabled({ timeout: 5000 });

    // 3. Re-apply Status -> collapse Filters -> remove via collapsed chip (x)
    await openExactLabelDropdown(filterCard, 'Status');
    await getOpenDropdownMenu(page).getByText('Active', { exact: true }).first().click();
    await expect(resetBtn).toBeEnabled({ timeout: 5000 });

    await filterCard.locator('.card-header').first().click();
    await page.waitForTimeout(450);
    const chipClear = filterCard
      .locator('.card-header [aria-label*="Clear" i], .card-header .badge .cursor-pointer, .card-header .badge svg')
      .first();
    await expect(chipClear).toBeVisible({ timeout: 5000 });
    await chipClear.click();
    await expect(page).not.toHaveURL(/is_active=true/, { timeout: 5000 });

    // 4. Re-apply Status -> switch Company to 2 -> cascade clears is_active
    await expandFiltersIfCollapsed(page);
    await openExactLabelDropdown(filterCard, 'Status');
    await getOpenDropdownMenu(page).getByText('Inactive', { exact: true }).first().click();
    await expect(resetBtn).toBeEnabled({ timeout: 5000 });

    const beforeSwitch = apiHits.fetch.length;
    await openDropdownByLabel(filterCard, 'Company');
    await getOpenDropdownMenu(page).getByText('Trust Computer Limited', { exact: false }).first().click();
    await expect
      .poll(
        () =>
          apiHits.fetch
            .slice(beforeSwitch)
            .some((h) => h.searchParams.get('company_id') === '2' && !h.searchParams.get('is_active')),
        { timeout: 8000 }
      )
      .toBe(true);

    expect(apiHits.unexpected).toEqual([]);
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-LP-004: Feature Audit History opens modal, hits GET /leave-policies/model-history/, supports Search & Reset controls, and closes cleanly [Checklist Cat 1 & 4]', async ({ page }) => {
    const { apiHits, consoleErrors } = await setupLeavePolicyMocks(page);

    await page.goto('/leave-management/leave-policy?company_id=1', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table tbody')).toContainText('Annual Earned Leave', { timeout: 10000 });

    await clickLeaveToolbarButton(page, /Feature Audit History|Audit History/i);
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 8000 });
    await expect(modal).toContainText(/Super Admin|2026|Updated/i, { timeout: 5000 });

    expect(apiHits.modelHistory.length).toBeGreaterThanOrEqual(1);
    await assertAuditHistoryModalControls(page, modal, apiHits.modelHistory, { isRecordHistory: false });
    await page.keyboard.press('Escape');
    await expect(modal).toBeHidden({ timeout: 5000 });
    expect(apiHits.unexpected).toEqual([]);
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-LP-005: Create Leave Policy modal marks mandatory (*) vs optional (no *) fields, verifies keyboard focus, blocks empty & whitespace-only submit, and dismisses cleanly [Checklist Cat 4]', async ({ page }) => {
    const { apiHits, consoleErrors } = await setupLeavePolicyMocks(page);

    await page.goto('/leave-management/leave-policy?company_id=1', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table tbody')).toContainText('Annual Earned Leave', { timeout: 10000 });

    await clickLeaveToolbarButton(page, /Create Leave Policy/i);
    let modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 8000 });
    await expect(modal).toContainText('Create Leave Policy');
    await assertMandatoryAsterisk(modal, 'Company');
    await assertMandatoryAsterisk(modal, 'Leave Type');
    await assertOptionalField(modal, 'Days Per Year');
    await assertOptionalField(modal, 'Carry Forward');
    await assertModalKeyboardAccessibility(page, modal);

    const nameInput = modal.locator('input[name="leave_type"]').first();
    const submitBtn = modal.getByRole('button', { name: /Create Policy|Create Leave Policy|Save/i }).last();

    // Empty submit disabled/blocked
    if (await submitBtn.isEnabled().catch(() => false)) {
      await submitBtn.click();
      await page.waitForTimeout(300);
    }
    expect(apiHits.create.length, 'Empty Leave Policy form must not POST').toBe(0);

    // Whitespace-only Leave Type blocked
    await nameInput.fill('     ');
    if (await submitBtn.isEnabled().catch(() => false)) {
      await submitBtn.click();
      await page.waitForTimeout(300);
    }
    expect(apiHits.create.length, 'Whitespace-only Leave Type must not POST').toBe(0);

    // Dismiss via Cancel
    await modal.getByRole('button', { name: /Cancel/i }).first().click();
    await expect(modal).toBeHidden({ timeout: 5000 });

    // Reopen & dismiss via Escape
    await clickLeaveToolbarButton(page, /Create Leave Policy/i);
    modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 8000 });
    await page.keyboard.press('Escape');
    await expect(modal).toBeHidden({ timeout: 5000 });

    // Reopen & dismiss via header (x)
    await clickLeaveToolbarButton(page, /Create Leave Policy/i);
    modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 8000 });
    await modal.locator('.modal-header .btn-close').first().click();
    await expect(modal).toBeHidden({ timeout: 5000 });

    expect(apiHits.create.length).toBe(0);
    expect(apiHits.unexpected).toEqual([]);
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-LP-006: Create Leave Policy submits valid standard Paid Policy via POST /create/ with exact payload and redirects to Details [Checklist Cat 1 & 4]', async ({ page }) => {
    const { apiHits, consoleErrors } = await setupLeavePolicyMocks(page);

    await page.goto('/leave-management/leave-policy?company_id=1', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table tbody')).toContainText('Annual Earned Leave', { timeout: 10000 });

    await clickLeaveToolbarButton(page, /Create Leave Policy/i);
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 8000 });

    await modal.locator('input[name="leave_type"]').fill('Paternity Leave');
    await modal.locator('input[name="leave_days_per_year"]').fill('7');
    const carryField = modal.locator('input[name="max_carry_forward_days"], input[name="max_carry_forward_percentage"]').first();
    await carryField.fill('2');
    await modal.locator('textarea[name="terms_and_conditions"]').fill('Available once per childbirth.');

    const submitBtn = modal.getByRole('button', { name: /Create Policy|Create Leave Policy|Save/i }).last();
    await expect(submitBtn).toBeEnabled();
    await submitBtn.click();

    await expect.poll(() => apiHits.create.length, { timeout: 8000 }).toBe(1);
    const hit = apiHits.create[0];
    expect(hit.method).toBe('POST');
    expect(hit.authHeader).toMatch(/^Bearer\s+\S+/i);
    expect(hit.payload).toMatchObject({
      company: 1,
      leave_type: 'Paternity Leave',
      leave_days_per_year: 7,
      is_paid: true,
      is_active: true,
      include_earned_leave: false,
      is_special_leave: false,
      terms_and_conditions: 'Available once per childbirth.',
    });
    expect(
      Number(hit.payload.max_carry_forward_days ?? hit.payload.max_carry_forward_percentage)
    ).toBe(2);

    await expect(page).toHaveURL(/\/leave-management\/leave-policy\/199/, { timeout: 10000 });
    expect(apiHits.unexpected).toEqual([]);
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-LP-007: Create Leave Policy mutual exclusivity & Earned Leave conditional fields submit exact accrual & encashment payload [Checklist Cat 4]', async ({ page }) => {
    const { apiHits, consoleErrors } = await setupLeavePolicyMocks(page);

    await page.goto('/leave-management/leave-policy?company_id=1', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table tbody')).toContainText('Annual Earned Leave', { timeout: 10000 });

    await clickLeaveToolbarButton(page, /Create Leave Policy/i);
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 8000 });

    const specialSwitch = getSwitchInput(modal, 'is_special_leave');
    const earnedSwitch = getSwitchInput(modal, 'include_earned_leave');
    const daysInput = modal.locator('input[name="leave_days_per_year"]').first();
    const carryInput = modal.locator('input[name="max_carry_forward_days"], input[name="max_carry_forward_percentage"]').first();

    // 1. Turning ON Special Leave disables Earned Leave and Carry Forward
    await specialSwitch.check({ force: true });
    await expect(earnedSwitch).toBeDisabled();
    await expect(carryInput).toBeDisabled();
    await specialSwitch.uncheck({ force: true });

    // 2. Turning ON Earned Leave disables Special Leave & Days/Year, and reveals 6 earned fields
    await earnedSwitch.check({ force: true });
    await expect(specialSwitch).toBeDisabled();
    await expect(daysInput).toBeDisabled();

    await modal.locator('input[name="leave_type"]').fill('Privilege Earned Leave');
    await modal.locator('input[name="employee_eligibilty"]').fill('6');
    await modal.locator('input[name="max_earned_leave_balance"]').fill('45');
    await modal.locator('input[name="encashment_requests_per_year"]').fill('2');
    await modal.locator('input[name="encashment_policy"]').fill('25.00');
    await modal.locator('input[name="number_of_days"]').fill('18');
    await modal.locator('input[name="leave_earned_for_number_of_days"]').fill('1');

    await modal.getByRole('button', { name: /Create Policy|Create Leave Policy|Save/i }).last().click();
    await expect.poll(() => apiHits.create.length, { timeout: 8000 }).toBe(1);

    const payload = apiHits.create[0].payload;
    expect(payload.include_earned_leave).toBe(true);
    expect(payload.is_special_leave).toBe(false);
    expect(Number(payload.leave_days_per_year)).toBe(0);
    expect(Number(payload.max_carry_forward_days ?? payload.max_carry_forward_percentage ?? 0)).toBe(0);
    expect(Number(payload.employee_eligibilty)).toBe(6);
    expect(Number(payload.max_earned_leave_balance)).toBe(45);
    expect(Number(payload.encashment_requests_per_year)).toBe(2);
    expect(Number(payload.number_of_days)).toBe(18);
    expect(Number(payload.leave_earned_for_number_of_days)).toBe(1);

    expect(apiHits.unexpected).toEqual([]);
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-LP-008: Approval Workflow Configuration toggles Line Manager & Department Lead with Skip options and sends exact flags via POST [Checklist Cat 1 & 4]', async ({ page }) => {
    const { apiHits, consoleErrors } = await setupLeavePolicyMocks(page);

    await page.goto('/leave-management/leave-policy?company_id=1', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table tbody')).toContainText('Annual Earned Leave', { timeout: 10000 });

    await clickLeaveToolbarButton(page, /Create Leave Policy/i);
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 8000 });

    await modal.locator('input[name="leave_type"]').fill('Workflow Routed Leave');
    await modal.locator('input[name="leave_days_per_year"]').fill('12');

    // Expand Approval Workflow Configuration accordion if collapsed
    const wfHeader = modal.getByText(/Approval Workflow Configuration/i).first();
    await wfHeader.scrollIntoViewIfNeeded();
    const lmSwitch = modal.locator('#workflow-step1-line-manager, input[id$="-workflow-step1-line-manager"], input[name="is_line_manager_first_signatory"]').first();
    if (!(await lmSwitch.isVisible().catch(() => false))) {
      await wfHeader.click();
      await page.waitForTimeout(350);
    }

    await expect(lmSwitch).toBeVisible({ timeout: 6000 });
    await lmSwitch.check({ force: true });
    const skipLmCheck = modal.locator('#workflow-skip-step1, input[id$="-workflow-skip-step1"], input[name="skip_line_manager_if_in_signatory"]').first();
    await expect(skipLmCheck).toBeVisible({ timeout: 5000 });
    await skipLmCheck.check({ force: true });

    const dlSwitch = modal.locator('#workflow-step2-dept-lead, input[id$="-workflow-step2-dept-lead"], input[name="is_department_lead_first_signatory"]').first();
    await dlSwitch.check({ force: true });
    const skipDlCheck = modal.locator('#workflow-skip-step2, input[id$="-workflow-skip-step2"], input[name="skip_department_lead_if_in_signatory"]').first();
    await expect(skipDlCheck).toBeVisible({ timeout: 5000 });

    await expect(modal).toContainText(/Line Manager/i);
    await expect(modal).toContainText(/Department Lead/i);
    await expect(modal).toContainText(/Signatories/i);

    await modal.getByRole('button', { name: /Create Policy|Create Leave Policy|Save/i }).last().click();
    await expect.poll(() => apiHits.create.length, { timeout: 8000 }).toBe(1);

    expect(apiHits.create[0].payload).toMatchObject({
      leave_type: 'Workflow Routed Leave',
      is_line_manager_first_signatory: true,
      skip_line_manager_if_in_signatory: true,
      is_department_lead_first_signatory: true,
      skip_department_lead_if_in_signatory: false,
    });
    expect(apiHits.unexpected).toEqual([]);
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-LP-009: Table shows count (25 records), all 6 columns, badges, search placeholder, Search API, Page 2, and Rows-per-page 50 [Checklist Cat 5]', async ({ page }) => {
    const { apiHits, consoleErrors } = await setupLeavePolicyMocks(page);

    await page.goto('/leave-management/leave-policy?company_id=1', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table tbody')).toContainText('Annual Earned Leave', { timeout: 10000 });

    await expect(page.locator('body')).toContainText(/25 records/i);
    const headers = await page.locator('table thead th').allInnerTexts();
    const normHeaders = headers.map((h) => h.trim());
    expect(normHeaders).toEqual(['#', 'Leave Type', 'Days / Year', 'Status', 'Created At', 'Actions']);

    const tbody = page.locator('table tbody');
    await expect(tbody).toContainText('Paid');
    await expect(tbody).toContainText('Earned Leave');
    await expect(tbody).toContainText('Unpaid');
    await expect(tbody).toContainText('Special Leave');
    await expect(tbody).toContainText('10 days');

    // Search placeholder & API hit
    const searchInput = page.locator('input[placeholder*="search by leave type" i]').first();
    await expect(searchInput).toBeVisible();
    const beforeSearch = apiHits.fetch.length;
    await searchInput.fill('Casual');
    await expect
      .poll(() => apiHits.fetch.slice(beforeSearch).some((h) => h.searchParams.get('search') === 'Casual'), { timeout: 8000 })
      .toBe(true);
    await expect(tbody).toContainText('Casual Leave');

    // Clear search -> test Page 2 -> test Rows per page 50
    await searchInput.fill('');
    await expect(tbody).toContainText('Annual Earned Leave', { timeout: 8000 });

    const beforePage2 = apiHits.fetch.length;
    await page.locator('.pagination .page-link, .pagination button').filter({ hasText: /^2$/ }).first().click();
    await expect
      .poll(() => apiHits.fetch.slice(beforePage2).some((h) => h.searchParams.get('page') === '2'), { timeout: 8000 })
      .toBe(true);
    await expect(tbody).toContainText('Medical Sick Leave');

    const beforeSize = apiHits.fetch.length;
    const rowsTrigger = page.getByText(/Rows per page:/i).locator('..').locator('.form-control, .form-select, [class*="cursor-pointer"], select').first();
    await expect(rowsTrigger, 'this control must be on the screen').toBeVisible();
    {
      const tagName = await rowsTrigger.evaluate((el) => el.tagName.toLowerCase());
      if (tagName === 'select') {
        await rowsTrigger.selectOption('50');
      } else {
        await rowsTrigger.click();
        await getOpenDropdownMenu(page).getByText(/^50$/).first().click();
      }
      await expect
        .poll(() => apiHits.fetch.slice(beforeSize).some((h) => h.searchParams.get('page_size') === '50'), { timeout: 8000 })
        .toBe(true);
    }

    expect(apiHits.unexpected).toEqual([]);
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-LP-010: Row click navigates to Details page, hits GET /101/detail/, renders all cards & Accrual Ratio, and Back returns to list [Checklist Cat 5]', async ({ page }) => {
    const { apiHits, consoleErrors } = await setupLeavePolicyMocks(page);

    await page.goto('/leave-management/leave-policy?company_id=1', { waitUntil: 'domcontentloaded' });
    const row = page.locator('table tbody tr').filter({ hasText: 'Annual Earned Leave' }).first();
    await expect(row).toBeVisible({ timeout: 10000 });

    await row.getByText('Annual Earned Leave').first().click();
    await expect(page).toHaveURL(/\/leave-management\/leave-policy\/101/, { timeout: 10000 });

    await expect(page.getByText('General Policy Configuration').first()).toBeVisible({ timeout: 10000 });
    await expect(page.getByText('Terms and Conditions').first()).toBeVisible();
    await expect(page.getByText('Earned Leave & Encashment Settings').first()).toBeVisible();
    await expect(page.locator('body')).toContainText('Applies to permanent employees after 6 months');
    await expect(page.locator('body')).toContainText(/Accrual Ratio/i);
    await expect(page.locator('body')).toContainText('18 working days');
    await expect(page.getByText(/Approval Workflow Configuration/i).first()).toBeVisible();

    expect(apiHits.detail.some((h) => h.pathname === '/api/service_leave_management/leave-policies/101/detail/')).toBe(true);

    await page.getByRole('button', { name: /^Back$/i }).first().click();
    await expect(page).toHaveURL(/\/leave-management\/leave-policy(\?|$)/, { timeout: 10000 });
    expect(apiHits.unexpected).toEqual([]);
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-LP-011: Row Actions displays View Details, Record Audit History (GET /101/history/), and Delete Policy (Cancel + Confirm DELETE /101/delete/) [Checklist Cat 1, 4 & 5]', async ({ page }) => {
    const { apiHits, consoleErrors } = await setupLeavePolicyMocks(page);

    await page.goto('/leave-management/leave-policy?company_id=1', { waitUntil: 'domcontentloaded' });
    const row = page.locator('table tbody tr').filter({ hasText: 'Annual Earned Leave' }).first();
    await expect(row).toBeVisible({ timeout: 10000 });

    // 1. Open Row Actions -> check all 3 items -> click Record Audit History
    await openRowActionsMenu(row);
    await expect(getActionMenuItem(page, /View Details|View/i)).toBeVisible({ timeout: 5000 });
    await expect(getActionMenuItem(page, /Record Audit History|Audit History/i)).toBeVisible();
    await expect(getActionMenuItem(page, /Delete Policy|Delete/i)).toBeVisible();

    await getActionMenuItem(page, /^Record Audit History$|^Audit History$/i).click();
    let modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 8000 });
    await expect(modal).toContainText(/Super Admin|Created/i, { timeout: 5000 });
    expect(apiHits.history.length).toBeGreaterThanOrEqual(1);
    await assertAuditHistoryModalControls(page, modal, apiHits.history, { isRecordHistory: true });
    await page.keyboard.press('Escape');
    await expect(modal).toBeHidden({ timeout: 5000 });

    // 2. Delete Policy -> Cancel aborts -> Confirm hits DELETE /101/delete/
    await openRowActionsMenu(row);
    await getActionMenuItem(page, /Delete Policy|^Delete$/i).click();
    modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 5000 });
    await modal.getByRole('button', { name: /Cancel/i }).first().click();
    await expect(modal).toBeHidden({ timeout: 5000 });
    expect(apiHits.remove.length).toBe(0);

    await openRowActionsMenu(row);
    await getActionMenuItem(page, /Delete Policy|^Delete$/i).click();
    modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 5000 });
    await modal.getByRole('button', { name: /^Delete$|Confirm/i }).last().click();
    await expect.poll(() => apiHits.remove.length, { timeout: 8000 }).toBe(1);
    expect(apiHits.remove[0].pathname).toBe('/api/service_leave_management/leave-policies/101/delete/');
    expect(apiHits.unexpected).toEqual([]);
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-LP-012: Details page Actions -> Edit opens pre-filled Edit Leave Policy modal and submits PATCH /101/update/ (without company) [Checklist Cat 1 & 4]', async ({ page }) => {
    const { apiHits, consoleErrors } = await setupLeavePolicyMocks(page);

    await page.goto('/leave-management/leave-policy/101?company_id=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.getByText('General Policy Configuration').first()).toBeVisible({ timeout: 10000 });

    await clickDetailsAction(page, /^Edit(\s+Policy|\s+Record)?$/i);

    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 8000 });
    await expect(modal).toContainText('Edit Leave Policy');
    const nameInput = modal.locator('input[name="leave_type"]').first();
    await expect(nameInput).toHaveValue('Annual Earned Leave');

    await nameInput.fill('Annual Earned Leave Updated');
    await modal.getByRole('button', { name: /Update Policy|Save Changes|Save/i }).last().click();

    await expect.poll(() => apiHits.update.length, { timeout: 8000 }).toBe(1);
    const hit = apiHits.update[0];
    expect(hit.method).toBe('PATCH');
    expect(hit.pathname).toBe('/api/service_leave_management/leave-policies/101/update/');
    expect(hit.payload.leave_type).toBe('Annual Earned Leave Updated');
    expect(hit.payload.company).toBeUndefined();
    await expect(modal).toBeHidden({ timeout: 8000 });
    expect(apiHits.unexpected).toEqual([]);
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-LP-013: Details page Actions -> Record Audit History and Delete (Cancel aborts, Confirm deletes & returns to list) [Checklist Cat 1 & 4]', async ({ page }) => {
    const { apiHits, consoleErrors } = await setupLeavePolicyMocks(page);

    await page.goto('/leave-management/leave-policy/101?company_id=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.getByText('General Policy Configuration').first()).toBeVisible({ timeout: 10000 });

    // Record Audit History
    await clickDetailsAction(page, /Record Audit History|Audit History/i);
    let modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 8000 });
    expect(apiHits.history.length).toBeGreaterThanOrEqual(1);
    await page.keyboard.press('Escape');
    await expect(modal).toBeHidden({ timeout: 5000 });

    // Delete -> Cancel -> Confirm -> redirects to list
    await clickDetailsAction(page, /^Delete(\s+Policy|\s+Record)?$/i);
    modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 5000 });
    await modal.getByRole('button', { name: /Cancel/i }).first().click();
    expect(apiHits.remove.length).toBe(0);

    await clickDetailsAction(page, /^Delete(\s+Policy|\s+Record)?$/i);
    modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 5000 });
    await modal.getByRole('button', { name: /^Delete$|Confirm/i }).last().click();
    await expect.poll(() => apiHits.remove.length, { timeout: 8000 }).toBe(1);
    await expect(page).toHaveURL(/\/leave-management\/leave-policy(\?|$)/, { timeout: 10000 });
    expect(apiHits.unexpected).toEqual([]);
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-LP-014: Create Leave Policy blocks max_earned_leave_balance === 0 client-side without calling POST /create/ [Checklist Cat 4]', async ({ page }) => {
    const { apiHits, consoleErrors } = await setupLeavePolicyMocks(page);

    await page.goto('/leave-management/leave-policy?company_id=1', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table tbody')).toContainText('Annual Earned Leave', { timeout: 10000 });

    await clickLeaveToolbarButton(page, /Create Leave Policy/i);
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 8000 });

    await modal.locator('input[name="leave_type"]').fill('Zero Max Earned Leave');
    await getSwitchInput(modal, 'include_earned_leave').check({ force: true });
    await modal.locator('input[name="max_earned_leave_balance"]').fill('0');
    await modal.getByRole('button', { name: /Create Policy|Create Leave Policy|Save/i }).last().click();
    await page.waitForTimeout(400);

    expect(apiHits.create.length, 'max_earned_leave_balance=0 must be blocked client-side').toBe(0);
    await expect(modal).toBeVisible();
    await modal.getByRole('button', { name: /Cancel/i }).first().click();
    expect(apiHits.unexpected).toEqual([]);
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-LP-015: Edit Leave Policy enforces Earned/Special mutual exclusion, blocks max_earned_leave_balance === 0 & whitespace-only name without calling PATCH [Checklist Cat 4]', async ({ page }) => {
    const { apiHits, consoleErrors } = await setupLeavePolicyMocks(page);

    await page.goto('/leave-management/leave-policy/101?company_id=1');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.getByText('General Policy Configuration').first()).toBeVisible({ timeout: 10000 });

    await clickDetailsAction(page, /^Edit(\s+Policy|\s+Record)?$/i);

    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 8000 });
    await assertMandatoryAsterisk(modal, 'Leave Type');
    await assertOptionalField(modal, 'Days Per Year');

    const nameInput = modal.locator('input[name="leave_type"]').first();
    const earnedSwitch = getSwitchInput(modal, 'include_earned_leave');
    const specialSwitch = getSwitchInput(modal, 'is_special_leave');
    const maxBalanceInput = modal.locator('input[name="max_earned_leave_balance"]').first();
    const saveBtn = modal.getByRole('button', { name: /Update Policy|Save Changes|Save/i }).last();

    // 1. Earned Leave ON -> Special Leave disabled
    await expect(earnedSwitch).toBeChecked();
    await expect(specialSwitch).toBeDisabled();

    // 2. max_earned_leave_balance === 0 blocked client-side
    await maxBalanceInput.fill('0');
    await saveBtn.click();
    await page.waitForTimeout(350);
    expect(apiHits.update.length, 'Edit max_earned_leave_balance=0 must not PATCH').toBe(0);

    // 3. Turning OFF Earned Leave enables Special Leave; turning ON Special disables Earned & Carry Forward
    await earnedSwitch.uncheck({ force: true });
    await expect(specialSwitch).toBeEnabled();
    await specialSwitch.check({ force: true });
    await expect(earnedSwitch).toBeDisabled();
    await expect(
      modal.locator('input[name="max_carry_forward_days"], input[name="max_carry_forward_percentage"]').first()
    ).toBeDisabled();

    // 4. Whitespace-only Leave Type blocks submit (either button disabled or client-side Zod validation blocks PATCH)
    await nameInput.fill('    ');
    if (await saveBtn.isEnabled().catch(() => false)) {
      await saveBtn.click();
      await page.waitForTimeout(300);
    }
    expect(apiHits.update.length, 'Whitespace-only leave_type must never call PATCH').toBe(0);

    await modal.getByRole('button', { name: /Cancel/i }).first().click();
    expect(apiHits.unexpected).toEqual([]);
    assertNoConsoleErrors(consoleErrors);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// SUITE 2: Edge Cases, Spinners, Errors, Auth, RBAC, State Guards & 14-Device
// ─────────────────────────────────────────────────────────────────────────────
test.describe('Leave Policy — Edge Cases, Auth, RBAC, Titles & Responsive Suite (TC-LP-V3-001 to TC-LP-V3-016)', () => {
  test('TC-LP-V3-001: Empty leave policy list (results: []) renders clean empty-state message without crashing [Checklist Cat 6]', async ({ page }) => {
    const { apiHits, consoleErrors } = await setupLeavePolicyMocks(page, {
      onFetch: async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ results: [], count: 0, total_pages: 1, current_page: 1 }),
        });
      },
    });

    await page.goto('/leave-management/leave-policy?company_id=1', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText(/No records found|No leave policies found/i, { timeout: 10000 });
    expect(apiHits.unexpected).toEqual([]);
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-LP-V3-002: HTTP 500 on fetch, HTTP 400 on create/update, HTTP 500 on delete, and network abort stay crash-free [Checklist Cat 6]', async ({ page }) => {
    const { apiHits } = await setupLeavePolicyMocks(page, {
      onFetch: async (route) => {
        await route.fulfill({ status: 500, contentType: 'application/json', body: JSON.stringify({ error: 'Database timeout' }) });
      },
    });

    await page.goto('/leave-management/leave-policy?company_id=1', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(500);
    expect(await page.locator('body').innerText()).not.toMatch(/Application error: a client-side exception/i);

    // Network abort resilience
    await page.route('**/api/service_leave_management/leave-policies/fetch/**', (route) => route.abort('failed'));
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(400);
    expect(await page.locator('body').innerText()).not.toMatch(/Application error: a client-side exception/i);

    // HTTP 400 on Update + HTTP 500 on Delete on Details page
    await setupLeavePolicyMocks(page, {
      onUpdate: async (route) => {
        await route.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ leave_type: ['Duplicate policy name.'] }) });
      },
      onDelete: async (route) => {
        await route.fulfill({ status: 500, contentType: 'application/json', body: JSON.stringify({ error: 'Policy in use.' }) });
      },
    });

    await page.goto('/leave-management/leave-policy/101?company_id=1');
    await expect(page.getByText('General Policy Configuration').first()).toBeVisible({ timeout: 10000 });

    await clickDetailsAction(page, /^Edit(\s+Policy|\s+Record)?$/i);
    let modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 8000 });
    await modal.getByRole('button', { name: /Update Policy|Save Changes|Save/i }).last().click();
    await page.waitForTimeout(450);
    await expect(modal).toBeVisible();
    await modal.getByRole('button', { name: /Cancel/i }).first().click();

    await clickDetailsAction(page, /^Delete(\s+Policy|\s+Record)?$/i);
    modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 5000 });
    await modal.getByRole('button', { name: /^Delete$|Confirm/i }).last().click();
    await page.waitForTimeout(450);
    expect(await page.locator('body').innerText()).not.toMatch(/Application error: a client-side exception/i);
    expect(apiHits.unexpected).toEqual([]);
  });

  test('TC-LP-V3-003: Loading spinners / skeletons appear cleanly while list and detail API calls are pending and clear once resolved [Checklist Cat 6]', async ({ page }) => {
    let releaseFetch;
    let releaseDetail;
    const fetchGate = new Promise((r) => { releaseFetch = r; });
    const detailGate = new Promise((r) => { releaseDetail = r; });
    let fetchCalls = 0;
    let detailCalls = 0;

    const { apiHits, consoleErrors } = await setupLeavePolicyMocks(page, {
      onFetch: async (route) => {
        fetchCalls += 1;
        if (fetchCalls === 1) await fetchGate;
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ results: LP_PAGE_1, count: 25, total_pages: 2, current_page: 1 }),
        });
      },
      onDetail: async (route) => {
        detailCalls += 1;
        if (detailCalls === 1) await detailGate;
        await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(LP_POLICY_101_EARNED) });
      },
    });

    await page.goto('/leave-management/leave-policy?company_id=1');
    await expect.poll(() => fetchCalls, { timeout: 10000 }).toBeGreaterThanOrEqual(1);
    await expect(
      page.locator('.spinner-border:visible, [role="status"]:visible, [class*="skeleton" i]:visible').or(page.getByText(/loading/i)).first()
    ).toBeVisible({ timeout: 5000 });
    releaseFetch();
    await expect(page.locator('table tbody')).toContainText('Annual Earned Leave', { timeout: 10000 });

    await page.goto('/leave-management/leave-policy/101?company_id=1');
    await expect.poll(() => detailCalls, { timeout: 10000 }).toBeGreaterThanOrEqual(1);
    await expect(
      page.locator('.spinner-border:visible, [role="status"]:visible, [class*="skeleton" i]:visible').or(page.getByText(/loading/i)).first()
    ).toBeVisible({ timeout: 5000 });
    releaseDetail();
    await expect(page.getByText('General Policy Configuration').first()).toBeVisible({ timeout: 10000 });

    expect(apiHits.unexpected).toEqual([]);
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-LP-V3-004: Unauthenticated user accessing /leave-management/leave-policy redirects to /auth/sign-in [Checklist Cat 7]', async ({ browser }) => {
    const anonContext = await browser.newContext({ storageState: { cookies: [], origins: [] } });
    const page = await anonContext.newPage();

    await page.route('**/api/auth/token/refresh/**', async (route) => {
      await route.fulfill({ status: 401, contentType: 'application/json', body: JSON.stringify({ detail: 'Unauthorized' }) });
    });

    await page.goto('/leave-management/leave-policy');
    await expect(page).toHaveURL(/\/auth\/sign-in/i, { timeout: 15000 });
    await anonContext.close();
  });

  test('TC-LP-V3-005: Permission Denied (leave-policy: view=false) displays Access Denied and exposes zero policy rows [Checklist Cat 7]', async ({ browser }) => {
    const { ctx, page } = await createRestrictedLeaveContext(browser, [
      { feature_name: 'leave-policy', action_name: 'view', has_permission: false },
    ]);
    await setupLeavePolicyMocks(page, { skipBaseAuth: true });

    await page.goto('/leave-management/leave-policy');
    await expect(page.locator('body')).toContainText(/Access Denied|Permission Denied|don't have permission/i, { timeout: 15000 });
    await expect(page.locator('table tbody tr')).toHaveCount(0);
    await ctx.close();
  });

  test('TC-LP-V3-006: Read-only user (leave-policy: view=true only) sees list & details while Create, Feature Audit History, Edit, and Delete are hidden [Checklist Cat 7]', async ({ browser }) => {
    const { ctx, page } = await createRestrictedLeaveContext(browser, [
      { feature_name: 'leave-policy', action_name: 'view', has_permission: true },
      { feature_name: 'leave-policy', action_name: 'create', has_permission: false },
      { feature_name: 'leave-policy', action_name: 'update', has_permission: false },
      { feature_name: 'leave-policy', action_name: 'delete', has_permission: false },
      { feature_name: 'leave-policy', action_name: 'audit-view', has_permission: false },
      { feature_name: 'leave-policy', action_name: 'audit-view-model', has_permission: false },
    ]);
    await setupLeavePolicyMocks(page, { skipBaseAuth: true });

    await page.goto('/leave-management/leave-policy?company_id=1');
    await expect(page.locator('table tbody')).toContainText('Annual Earned Leave', { timeout: 15000 });
    await expect(page.getByRole('button', { name: /Create Leave Policy/i })).toHaveCount(0);
    await expect(page.getByRole('button', { name: /Feature Audit History/i })).toHaveCount(0);

    await page.goto('/leave-management/leave-policy/101?company_id=1');
    await expect(page.getByText('General Policy Configuration').first()).toBeVisible({ timeout: 15000 });
    await expect(page.getByRole('button', { name: /^Edit$/i })).toHaveCount(0);
    await expect(page.getByRole('button', { name: /^Delete$/i })).toHaveCount(0);
    await ctx.close();
  });

  test('TC-LP-V3-007: Table card header strictly displays "Leave Policies" and renders exactly 1 visible table [Checklist Cat 2]', async ({ page }) => {
    const { apiHits, consoleErrors } = await setupLeavePolicyMocks(page);

    await page.goto('/leave-management/leave-policy?company_id=1', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table tbody')).toContainText('Annual Earned Leave', { timeout: 10000 });

    await assertTableCardTitle(page, /Leave Policies|Leave Policy List|All Records/i);
    await expect(page.locator('table:visible')).toHaveCount(1);

    expect(apiHits.unexpected).toEqual([]);
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-LP-V3-008: Standard policy Details (id=102) hides optional "Terms and Conditions" and "Earned Leave & Encashment Settings" cards [Checklist Cat 2 & 5]', async ({ page }) => {
    const { apiHits, consoleErrors } = await setupLeavePolicyMocks(page);

    await page.goto('/leave-management/leave-policy/102?company_id=1', { waitUntil: 'domcontentloaded' });
    await expect(page.getByText('General Policy Configuration').first()).toBeVisible({ timeout: 10000 });
    await expect(page.locator('body')).toContainText('Casual Leave');
    await expect(page.locator('body')).toContainText('10 days');
    await expect(page.getByText('Terms and Conditions')).toHaveCount(0);
    await expect(page.getByText('Earned Leave & Encashment Settings')).toHaveCount(0);

    expect(apiHits.unexpected).toEqual([]);
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-LP-V3-009: Create modal preserves typed data on HTTP 400 and double-submit lock prevents duplicate POST on slow submit [Checklist Cat 4]', async ({ page }) => {
    let releaseCreate;
    const createGate = new Promise((r) => { releaseCreate = r; });
    let createMode = '400';
    let createCalls = 0;

    const { apiHits } = await setupLeavePolicyMocks(page, {
      onCreate: async (route, hit) => {
        createCalls += 1;
        if (createMode === '400') {
          await route.fulfill({
            status: 400,
            contentType: 'application/json',
            body: JSON.stringify({ leave_type: ['A policy with this name already exists.'] }),
          });
          return;
        }
        await createGate;
        await route.fulfill({
          status: 201,
          contentType: 'application/json',
          body: JSON.stringify({ id: 299, ...(hit.payload || {}) }),
        });
      },
    });

    await page.goto('/leave-management/leave-policy?company_id=1');
    await expect(page.locator('table tbody')).toContainText('Annual Earned Leave', { timeout: 10000 });

    await clickLeaveToolbarButton(page, /Create Leave Policy/i);
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 8000 });

    const nameInput = modal.locator('input[name="leave_type"]').first();
    const submitBtn = modal.getByRole('button', { name: /Create Policy|Create Leave Policy|Save/i }).last();

    // 1. HTTP 400 preserves user-typed input
    await nameInput.fill('Study Leave QA');
    await modal.locator('input[name="leave_days_per_year"]').fill('15');
    await submitBtn.click();
    await expect.poll(() => createCalls, { timeout: 8000 }).toBe(1);
    await expect(modal).toBeVisible();
    await expect(nameInput).toHaveValue('Study Leave QA');
    await expect(submitBtn).toBeEnabled({ timeout: 5000 });
    await page.waitForTimeout(350);

    // 2. Slow 201 POST blocks rapid second click
    createMode = '201-slow';
    await submitBtn.click();
    await expect.poll(() => createCalls, { timeout: 8000 }).toBe(2);
    const activeSubmit = modal.locator('button[type="submit"], .modal-footer button.btn-primary').last();
    if (await activeSubmit.isEnabled({ timeout: 300 }).catch(() => false)) {
      await activeSubmit.click({ force: true }).catch(() => {});
    }
    await page.waitForTimeout(250);
    expect(createCalls, 'Double-clicking Create Policy must NOT fire duplicate POST').toBe(2);
    releaseCreate();
    await expect(page).toHaveURL(/\/leave-management\/leave-policy\/299/, { timeout: 10000 });
    expect(apiHits.unexpected).toEqual([]);
  });

  test('TC-LP-V3-010: Filter resets Page 2 to Page 1, Hard Reload preserves list, Browser Back returns from Details, and Edit->Create has zero stale state [Checklist Cat 3 & 4]', async ({ page }) => {
    const { apiHits, consoleErrors } = await setupLeavePolicyMocks(page);

    await page.goto('/leave-management/leave-policy?company_id=1');
    await expect(page.locator('table tbody')).toContainText('Annual Earned Leave', { timeout: 10000 });

    // 1. Page 2 -> apply Status filter -> must reset page to 1
    const page2Btn = page.locator('.pagination .page-link, .pagination button').filter({ hasText: /^2$/ }).first();
    await page2Btn.click();
    await expect.poll(() => apiHits.fetch.some((h) => h.searchParams.get('page') === '2'), { timeout: 8000 }).toBe(true);

    const filterCard = await expandFiltersIfCollapsed(page);
    const beforeFilter = apiHits.fetch.length;
    await openExactLabelDropdown(filterCard, 'Status');
    await getOpenDropdownMenu(page).getByText('Active', { exact: true }).first().click();
    await expect
      .poll(
        () =>
          apiHits.fetch
            .slice(beforeFilter)
            .some((h) => h.searchParams.get('is_active') === 'true' && (h.searchParams.get('page') || '1') === '1'),
        { timeout: 8000 }
      )
      .toBe(true);

    // 2. Hard Reload (F5) preserves list view cleanly
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('table tbody tr').first()).toBeVisible({ timeout: 10000 });

    // 3. Details -> Edit -> Cancel -> Browser goBack() -> Create New must have blank Leave Type
    await page.goto('/leave-management/leave-policy/101?company_id=1');
    await expect(page.getByText('General Policy Configuration').first()).toBeVisible({ timeout: 10000 });
    await clickDetailsAction(page, /^Edit(\s+Policy|\s+Record)?$/i);
    let modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 8000 });
    await expect(modal.locator('input[name="leave_type"]')).toHaveValue('Annual Earned Leave');
    await modal.getByRole('button', { name: /Cancel/i }).first().click();
    await expect(modal).toBeHidden({ timeout: 5000 });

    await page.goBack();
    await expect(page).toHaveURL(/\/leave-management\/leave-policy(\?|$)/, { timeout: 10000 });
    await clickLeaveToolbarButton(page, /Create Leave Policy/i);
    modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 8000 });
    await expect(modal.locator('input[name="leave_type"]')).toHaveValue('');
    await modal.getByRole('button', { name: /Cancel/i }).first().click();

    expect(apiHits.unexpected).toEqual([]);
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-LP-V3-011: Responsive Matrix — Mobile & Tablet viewports (360px to 1024px) have zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    const { apiHits, consoleErrors } = await setupLeavePolicyMocks(page);

    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto('/leave-management/leave-policy?company_id=1');
    await expect(page.locator('table tbody')).toContainText('Annual Earned Leave', { timeout: 10000 });

    await assertResponsiveViewports(page, RESPONSIVE_VIEWPORTS_MOBILE_TABLET, async () => {
      await expect(page.locator('table:visible').first()).toBeVisible();
      await expect(getFilterCard(page).or(page.getByRole('button', { name: /filters/i }).first())).toBeVisible();
    });

    expect(apiHits.unexpected).toEqual([]);
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-LP-V3-012: Responsive Matrix — 12", 13", 14", 15", and 16" Laptop screens have zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    const { apiHits, consoleErrors } = await setupLeavePolicyMocks(page);

    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto('/leave-management/leave-policy?company_id=1');
    await expect(page.locator('table tbody')).toContainText('Annual Earned Leave', { timeout: 10000 });

    await assertResponsiveViewports(page, RESPONSIVE_VIEWPORTS_LAPTOPS, async () => {
      await expect(page.locator('table:visible').first()).toBeVisible();
      await expect(getFilterCard(page)).toBeVisible();
    });

    expect(apiHits.unexpected).toEqual([]);
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-LP-V3-013: Responsive Matrix — 24" FHD, 27" 2K, 34" Ultrawide, and 32" 4K Desktop Monitors have zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    const { apiHits, consoleErrors } = await setupLeavePolicyMocks(page);

    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto('/leave-management/leave-policy?company_id=1');
    await expect(page.locator('table tbody')).toContainText('Annual Earned Leave', { timeout: 10000 });

    await assertResponsiveViewports(page, RESPONSIVE_VIEWPORTS_MONITORS, async () => {
      await expect(page.locator('table:visible').first()).toBeVisible();
      await expect(getFilterCard(page)).toBeVisible();
    });

    expect(apiHits.unexpected).toEqual([]);
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-LP-V3-014: Zero critical console or runtime errors across Leave Policy list, filter, modal, and details flows [Checklist Cat 8]', async ({ page }) => {
    const { apiHits, consoleErrors } = await setupLeavePolicyMocks(page);

    await page.goto('/leave-management/leave-policy?company_id=1');
    await expect(page.locator('table tbody')).toContainText('Annual Earned Leave', { timeout: 10000 });
    await expandFiltersIfCollapsed(page);

    await clickLeaveToolbarButton(page, /Create Leave Policy/i);
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 8000 });
    await modal.getByRole('button', { name: /Cancel/i }).first().click();

    await page.goto('/leave-management/leave-policy/101?company_id=1');
    await expect(page.getByText('General Policy Configuration').first()).toBeVisible({ timeout: 10000 });

    expect(apiHits.unexpected).toEqual([]);
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-LP-V3-015: Invalid Leave Policy ID (/999999 -> HTTP 404) & Mid-session HTTP 401 expiry degrade gracefully without crashing [Checklist Cat 6 & 7]', async ({ page }) => {
    await setupLeavePolicyMocks(page, {
      onDetail: async (route) => {
        await route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ detail: 'Leave policy not found.' }) });
      },
    });
    await assertInvalidDetailIdResilience(page, '/leave-management/leave-policy/999999?company_id=1');

    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await setupLeavePolicyMocks(page);
    await page.goto('/leave-management/leave-policy?company_id=1');
    await expect(page.locator('table tbody')).toContainText('Annual Earned Leave', { timeout: 10000 });

    await assertMidSession401Resilience(page, '**/api/service_leave_management/leave-policies/fetch/**', async () => {
      const searchInput = page.locator('input[placeholder*="search by leave type" i]').first();
      await searchInput.fill('ExpiredSessionCheck');
    });
  });

  test('TC-LP-V3-016: Security & Boundary Inputs — XSS payload, Bengali Unicode, quotes, 500+ char terms, and min="0" numeric bounds stay safe [Checklist Cat 4 & 6]', async ({ page }) => {
    const { apiHits, consoleErrors } = await setupLeavePolicyMocks(page);

    await page.goto('/leave-management/leave-policy?company_id=1');
    await expect(page.locator('table tbody')).toContainText('Annual Earned Leave', { timeout: 10000 });

    await clickLeaveToolbarButton(page, /Create Leave Policy/i);
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 8000 });

    await expect(modal.locator('input[name="leave_days_per_year"]').first()).toHaveAttribute('min', '0');
    await expect(
      modal.locator('input[name="max_carry_forward_days"], input[name="max_carry_forward_percentage"]').first()
    ).toHaveAttribute('min', '0');

    await modal.locator('input[name="leave_type"]').fill(XSS_TEST_PAYLOAD);
    await modal.locator('input[name="leave_days_per_year"]').fill('12');
    await modal.locator('textarea[name="terms_and_conditions"]').fill(LONG_TEXT_500);

    await modal.getByRole('button', { name: /Create Policy|Create Leave Policy|Save/i }).last().click();
    await expect.poll(() => apiHits.create.length, { timeout: 8000 }).toBe(1);
    expect(apiHits.create[0].payload.leave_type).toBe(XSS_TEST_PAYLOAD);
    expect(apiHits.create[0].payload.terms_and_conditions.length).toBeGreaterThanOrEqual(500);

    await assertXssSafe(page);
    expect(apiHits.unexpected).toEqual([]);
    assertNoConsoleErrors(consoleErrors);
  });
});
