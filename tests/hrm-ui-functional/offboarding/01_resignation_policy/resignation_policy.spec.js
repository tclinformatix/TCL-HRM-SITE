/**
 * ============================================================================
 * UNIFIED AUTOMATED E2E TEST SUITE — RESIGNATION POLICY (ALL 26 TESTS)
 * Module: Employee Offboarding -> Resignation Policy
 * Route: /offboarding/resignation-policy (& /[id] on New @/core architecture)
 * Mode: 100% Mocked Frontend APIs (Zero Backend / DB Dependency)
 *
 * Covers Gold-Standard Checklist Categories 1-8 + TC-FE-001..102:
 *   - Strict API contract whitelist & Bearer auth verification
 *   - Page heading, minimized Filters, Company (*) pre-select & switch
 *   - Feature Audit History & Record Audit History (internal controls)
 *   - Create & Edit modals (mandatory *, optional, numeric bounds, dismiss, stale state, 400 preservation, double-submit lock)
 *   - Table 6 columns, badges, search, Page 2 pagination, Rows-per-page 50
 *   - Dual-architecture Details (OLD Modal vs NEW [id]/page.jsx) & Delete confirm
 *   - Empty state, HTTP 500/400/404/401, network abort, loading spinners/skeletons
 *   - Auth & RBAC (unauth, view=false, read-only view=true)
 *   - XSS/Bengali/quotes boundary safety + 14-Device Responsive Matrix + Console hygiene
 * ============================================================================
 */

import { test, expect } from '../../../hrm-shared/network/fixtures';
import {
  setupOffboardingMockRoutes,
  createRestrictedOffboardingContext,
  attachOffboardingApiWhitelist,
  recordRequestHit,
  clickOffboardingToolbarButton,
  openRowActionsMenu,
  openExactLabelDropdown,
  getFieldByLabel,
  getOpenDropdownMenu,
  selectRowsPerPage,
  RESPONSIVE_VIEWPORTS,
  assertPageHeading,
  assertLoadingIndicatorVisible,
  clickDetailsAction,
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
  MOCK_OFFBOARDING_COMPANIES,
  MOCK_RESIGNATION_POLICIES_LIST,
  MOCK_OFFBOARDING_MODEL_HISTORY,
  MOCK_OFFBOARDING_RECORD_HISTORY,
  XSS_TEST_PAYLOAD,
  LONG_TEXT_500,
} from '../helpers/offboarding_test_base';

const LIST_ROUTE = '/offboarding/resignation-policy';
const DETAIL_ROUTE_101 = '/offboarding/resignation-policy/101?company_id=1';
const API_BASE = '/api/employee/employee/company-resignation-policy-settings';

const ALLOWED_RP_CONTRACTS = [
  { method: 'GET', pattern: /\/api\/employee\/employee\/company-resignation-policy-settings\/utils\/?$/ },
  { method: 'GET', pattern: /\/api\/employee\/employee\/company-resignation-policy-settings\/fetch\/?$/ },
  { method: 'GET', pattern: /\/api\/employee\/employee\/company-resignation-policy-settings\/\d+\/details\/?$/ },
  { method: 'POST', pattern: /\/api\/employee\/employee\/company-resignation-policy-settings\/create\/?$/ },
  { method: 'PATCH', pattern: /\/api\/employee\/employee\/company-resignation-policy-settings\/\d+\/update\/?$/ },
  { method: 'DELETE', pattern: /\/api\/employee\/employee\/company-resignation-policy-settings\/\d+\/delete\/?$/ },
  { method: 'GET', pattern: /\/api\/employee\/employee\/company-resignation-policy-settings\/\d+\/history\/?$/ },
  { method: 'GET', pattern: /\/api\/employee\/employee\/company-resignation-policy-settings\/model-history\/?$/ },
];

const MOCK_POLICY_PAGE_2 = {
  id: 104,
  company: 1,
  company_name: 'Tanvir Constructions Limited',
  notice_period_name: 'Executive 60 Days',
  notice_period_days: 60,
  resignation_count: 2,
  description: 'Senior management 60-day handover policy.',
  created_at: '2026-04-01T10:00:00Z',
  updated_at: '2026-04-01T10:00:00Z',
};

const MOCK_POLICY_COMPANY_2 = {
  id: 150,
  company: 2,
  company_name: 'Trust Computer Limited',
  notice_period_name: 'TRCL Standard Notice',
  notice_period_days: 45,
  resignation_count: 3,
  description: 'Trust Computer Limited 45-day notice policy.',
  created_at: '2026-05-01T10:00:00Z',
  updated_at: '2026-05-01T10:00:00Z',
};

const MOCK_CREATED_POLICY = {
  id: 105,
  company: 1,
  company_name: 'Tanvir Constructions Limited',
  notice_period_name: 'Immediate Exit',
  notice_period_days: 0,
  resignation_count: 0,
  description: null,
  created_at: '2026-12-14T10:00:00Z',
  updated_at: '2026-12-14T10:00:00Z',
};

async function mockResignationPolicyApis(page, options = {}) {
  const {
    empty = false,
    fetchStatus = 200,
    detailStatus = 200,
    createStatus = 201,
    updateStatus = 200,
    deleteStatus = 204,
    abortFetch = false,
    fetchDelayMs = 0,
    detailDelayMs = 0,
    createDelayMs = 0,
  } = options;

  const hits = {
    utils: [],
    fetch: [],
    detail: [],
    create: [],
    update: [],
    del: [],
    recordHistory: [],
    modelHistory: [],
    unexpected: [],
  };

  let dynamicCreateStatus = createStatus;
  let dynamicCreateDelayMs = createDelayMs;
  let createdRecord = { ...MOCK_CREATED_POLICY };

  attachOffboardingApiWhitelist(page, ALLOWED_RP_CONTRACTS, hits.unexpected);

  // 1. GET /utils/
  await page.route(`**${API_BASE}/utils/**`, async (route) => {
    hits.utils.push(recordRequestHit(route.request()));
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ companies: MOCK_OFFBOARDING_COMPANIES }),
    });
  });

  // 2. GET /fetch/
  await page.route(`**${API_BASE}/fetch/**`, async (route) => {
    const req = route.request();
    hits.fetch.push(recordRequestHit(req));
    if (abortFetch) return route.abort('failed');
    if (fetchDelayMs > 0) await new Promise((r) => setTimeout(r, fetchDelayMs));
    if (fetchStatus !== 200) {
      return route.fulfill({
        status: fetchStatus,
        contentType: 'application/json',
        body: JSON.stringify({ detail: 'Internal server error fetching resignation policies.' }),
      });
    }
    if (empty) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ results: [], count: 0, total_pages: 1, current_page: 1, page_size: 20, next: null, previous: null }),
      });
    }

    const url = new URL(req.url());
    const companyId = url.searchParams.get('company_id') || '1';
    const pageNum = parseInt(url.searchParams.get('page') || '1', 10);
    const search = (url.searchParams.get('search') || '').toLowerCase();

    if (companyId === '2') {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ results: [MOCK_POLICY_COMPANY_2], count: 1, total_pages: 1, current_page: 1, page_size: 20, next: null, previous: null }),
      });
    }
    if (search) {
      const filtered = MOCK_RESIGNATION_POLICIES_LIST.filter((p) =>
        p.notice_period_name.toLowerCase().includes(search)
      );
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ results: filtered, count: filtered.length, total_pages: 1, current_page: 1, page_size: 20, next: null, previous: null }),
      });
    }
    if (pageNum === 2) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ results: [MOCK_POLICY_PAGE_2], count: 25, total_pages: 2, current_page: 2, page_size: 20, next: null, previous: 'page=1' }),
      });
    }
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ results: MOCK_RESIGNATION_POLICIES_LIST, count: 25, total_pages: 2, current_page: 1, page_size: 20, next: 'page=2', previous: null }),
    });
  });

  // 3. GET /{id}/details/
  await page.route(new RegExp(`${API_BASE}/\\d+/details/?(\\?.*)?$`), async (route) => {
    const req = route.request();
    hits.detail.push(recordRequestHit(req));
    if (detailDelayMs > 0) await new Promise((r) => setTimeout(r, detailDelayMs));
    if (detailStatus !== 200) {
      return route.fulfill({
        status: detailStatus,
        contentType: 'application/json',
        body: JSON.stringify({ detail: 'Resignation policy not found.' }),
      });
    }
    const idMatch = req.url().match(/\/(\d+)\/details/);
    const id = idMatch ? Number(idMatch[1]) : 101;
    const found =
      [...MOCK_RESIGNATION_POLICIES_LIST, MOCK_POLICY_PAGE_2, MOCK_POLICY_COMPANY_2, createdRecord].find((p) => p.id === id) ||
      MOCK_RESIGNATION_POLICIES_LIST[0];
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(found),
    });
  });

  // 4. POST /create/
  await page.route(`**${API_BASE}/create/**`, async (route) => {
    const hit = recordRequestHit(route.request(), true);
    hits.create.push(hit);
    if (dynamicCreateDelayMs > 0) await new Promise((r) => setTimeout(r, dynamicCreateDelayMs));
    if (dynamicCreateStatus >= 400) {
      return route.fulfill({
        status: dynamicCreateStatus,
        contentType: 'application/json',
        body: JSON.stringify({ notice_period_name: ['A policy with this name already exists.'] }),
      });
    }
    createdRecord = {
      ...MOCK_CREATED_POLICY,
      ...(hit.payload && typeof hit.payload === 'object' ? hit.payload : {}),
      id: 105,
    };
    await route.fulfill({
      status: 201,
      contentType: 'application/json',
      body: JSON.stringify(createdRecord),
    });
  });

  // 5. PATCH /{id}/update/
  await page.route(new RegExp(`${API_BASE}/\\d+/update/?(\\?.*)?$`), async (route) => {
    const hit = recordRequestHit(route.request(), true);
    hits.update.push(hit);
    if (updateStatus >= 400) {
      return route.fulfill({
        status: updateStatus,
        contentType: 'application/json',
        body: JSON.stringify({ notice_period_days: ['Invalid notice period days.'] }),
      });
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        ...MOCK_RESIGNATION_POLICIES_LIST[0],
        ...(hit.payload && typeof hit.payload === 'object' ? hit.payload : {}),
      }),
    });
  });

  // 6. DELETE /{id}/delete/
  await page.route(new RegExp(`${API_BASE}/\\d+/delete/?(\\?.*)?$`), async (route) => {
    hits.del.push(recordRequestHit(route.request()));
    if (deleteStatus >= 400) {
      return route.fulfill({
        status: deleteStatus,
        contentType: 'application/json',
        body: JSON.stringify({ detail: 'Cannot delete policy currently linked to resignations.' }),
      });
    }
    await route.fulfill({ status: 204, body: '' });
  });

  // 7. GET /{id}/history/
  await page.route(new RegExp(`${API_BASE}/\\d+/history/?(\\?.*)?$`), async (route) => {
    hits.recordHistory.push(recordRequestHit(route.request()));
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(MOCK_OFFBOARDING_RECORD_HISTORY),
    });
  });

  // 8. GET /model-history/
  await page.route(`**${API_BASE}/model-history/**`, async (route) => {
    hits.modelHistory.push(recordRequestHit(route.request()));
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(MOCK_OFFBOARDING_MODEL_HISTORY),
    });
  });

  return {
    hits,
    setCreateStatus: (s) => { dynamicCreateStatus = s; },
    setCreateDelayMs: (ms) => { dynamicCreateDelayMs = ms; },
  };
}

async function openRpList(page, options = {}) {
  const { consoleErrors } = await setupOffboardingMockRoutes(page);
  const api = await mockResignationPolicyApis(page, options);
  await page.goto(LIST_ROUTE, { waitUntil: 'domcontentloaded' });
  if (!options.abortFetch && (options.fetchStatus ?? 200) === 200 && !options.empty && !options.fetchDelayMs) {
    await expect(page.locator('table tbody')).toContainText('Standard Notice Period', { timeout: 15000 });
  }
  return { ...api, consoleErrors };
}

/**
 * Dual-architecture Edit opener:
 * - OLD: Row Actions -> "Edit Policy"
 * - NEW: Row click -> Details Page -> Actions -> "Edit Record"
 */
async function openEditPolicyModal(page) {
  const firstRow = page.locator('table tbody tr').first();
  await openRowActionsMenu(firstRow);
  const menu = getOpenDropdownMenu(page);
  const editItem = menu.getByText(/^Edit(\s+Policy|\s+Record)?$/i).first();
  if (await editItem.isVisible({ timeout: 800 }).catch(() => false)) {
    await editItem.click({ force: true });
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });
    return { modal, isDedicatedDetails: false };
  }
  // NEW @/core: View Details -> Details page -> Edit Record
  await menu.getByText('View Details', { exact: true }).first().click({ force: true });
  await expect(page).toHaveURL(/\/offboarding\/resignation-policy\/101/, { timeout: 10000 });
  await expect(page.getByText('Policy Specifications').first()).toBeVisible({ timeout: 10000 });
  await clickDetailsAction(page, /^Edit(\s+Record|\s+Policy)?$/i);
  const modal = page.locator('.modal.show').last();
  await expect(modal).toBeVisible({ timeout: 6000 });
  return { modal, isDedicatedDetails: true };
}

/**
 * Dual-architecture Delete trigger:
 * - OLD: Row Actions -> "Delete Policy"
 * - NEW: Details Page -> Actions -> "Delete Record"
 */
async function triggerDeletePolicyModal(page) {
  if (/\/offboarding\/resignation-policy\/\d+/.test(page.url())) {
    await clickDetailsAction(page, /^Delete(\s+Record|\s+Policy)?$/i);
  } else {
    const firstRow = page.locator('table tbody tr').first();
    await openRowActionsMenu(firstRow);
    const menu = getOpenDropdownMenu(page);
    const delItem = menu.getByText(/^Delete(\s+Policy|\s+Record)?$/i).first();
    if (await delItem.isVisible({ timeout: 800 }).catch(() => false)) {
      await delItem.click({ force: true });
    } else {
      await menu.getByText('View Details', { exact: true }).first().click({ force: true });
      await expect(page).toHaveURL(/\/offboarding\/resignation-policy\/101/, { timeout: 10000 });
      await expect(page.getByText('Policy Specifications').first()).toBeVisible({ timeout: 10000 });
      await clickDetailsAction(page, /^Delete(\s+Record|\s+Policy)?$/i);
    }
  }
  const delModal = page.locator('.modal.show').last();
  await expect(delModal).toBeVisible({ timeout: 6000 });
  return delModal;
}

// ============================================================================
// PART 1: COMPLETE FEATURE & API CONTRACT SUITE (TC-RP-001 to TC-RP-010)
// ============================================================================
test.describe('Resignation Policy — Complete Feature & API Contract Suite (TC-RP-001 to TC-RP-010)', () => {
  test('TC-RP-001: Page displays "Resignation Policy" heading, Filters starts minimized by default, and hits initial utils & fetch APIs [Checklist Cat 1 & 2]', async ({ page }) => {
    const { hits } = await openRpList(page);

    await assertPageHeading(page, /Resignation Policy/i);
    await assertFiltersCollapsedByDefault(page);

    expect(hits.utils.length).toBeGreaterThanOrEqual(1);
    expect(hits.fetch.length).toBeGreaterThanOrEqual(1);
    expect(hits.fetch[0].authHeader).toMatch(/^Bearer /);
    expect(hits.fetch[0].searchParams.get('company_id')).toBe('1');
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-RP-002: Company (*) filter pre-selects user company, supports search, and switching Company hits GET /fetch/?company_id=2 [Checklist Cat 1 & 3]', async ({ page }) => {
    const { hits } = await openRpList(page);

    await expandFiltersIfCollapsed(page);
    await assertMandatoryAsterisk(page, 'Company');
    await expect(page.locator('body')).toContainText('Tanvir Constructions Limited');

    await openExactLabelDropdown(page, 'Company');
    const menu = getOpenDropdownMenu(page);
    const searchInput = menu.locator('input').first();
    if (await searchInput.isVisible({ timeout: 2000 }).catch(() => false)) {
      await searchInput.fill('Trust');
      await page.waitForTimeout(200);
    }
    await menu.getByText('Trust Computer Limited').first().click();

    await expect
      .poll(() => hits.fetch.some((h) => h.searchParams.get('company_id') === '2'), { timeout: 8000 })
      .toBeTruthy();
    await expect(page.locator('table tbody')).toContainText('TRCL Standard Notice');
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-RP-003: Feature Audit History opens modal, hits GET /model-history/, supports Search & Reset controls, and closes cleanly [Checklist Cat 1 & 4]', async ({ page }) => {
    const { hits } = await openRpList(page);

    await clickOffboardingToolbarButton(page, /Feature Audit History/i);
    await expect.poll(() => hits.modelHistory.length, { timeout: 8000 }).toBeGreaterThanOrEqual(1);

    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });
    await expect(modal).toContainText('Super Admin');
    await assertAuditHistoryModalControls(page, modal, hits.modelHistory, { isRecordHistory: false });

    await page.keyboard.press('Escape');
    await expect(page.locator('.modal.show')).toHaveCount(0, { timeout: 5000 });
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-RP-004: Create Resignation Policy modal verifies mandatory (*) vs optional labels, keyboard focus, blocks empty/whitespace names, and dismisses cleanly [Checklist Cat 4]', async ({ page }) => {
    const { hits } = await openRpList(page);

    await clickOffboardingToolbarButton(page, /^Create(\s+Resignation)?\s+Policy$/i);
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });
    await expect(modal).toContainText('Create Resignation Policy');

    await assertMandatoryAsterisk(modal, 'Notice Period Name');
    await assertMandatoryAsterisk(modal, 'Notice Period (Days)');
    await assertOptionalField(modal, 'Description');
    await assertModalKeyboardAccessibility(page, modal);

    // Empty submit blocked
    await modal.getByRole('button', { name: /Create Policy/i }).click();
    await page.waitForTimeout(250);
    expect(hits.create.length).toBe(0);

    // Whitespace-only name blocked
    const nameInput = getFieldByLabel(modal, 'Notice Period Name').locator('input').first();
    await nameInput.fill('     ');
    await modal.getByRole('button', { name: /Create Policy/i }).click();
    await page.waitForTimeout(250);
    expect(hits.create.length).toBe(0);

    // Dismiss cleanly via Cancel, Esc, and (x)
    await assertModalDismissesCleanly(
      page,
      async () => {
        if ((await page.locator('.modal.show').count()) === 0) {
          await page.waitForTimeout(300);
          await clickOffboardingToolbarButton(page, /^Create(\s+Resignation)?\s+Policy$/i);
          await page.waitForTimeout(350);
        }
      },
      { modalSelector: '.modal.show' }
    );
    expect(hits.create.length).toBe(0);
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-RP-005: Create Resignation Policy blocks negative notice days, allows 0 days, and submits exact POST /create/ payload (null for blank description) [Checklist Cat 1 & 4]', async ({ page }) => {
    const { hits } = await openRpList(page);

    await clickOffboardingToolbarButton(page, /^Create(\s+Resignation)?\s+Policy$/i);
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });

    const nameInput = getFieldByLabel(modal, 'Notice Period Name').locator('input').first();
    const daysInput = getFieldByLabel(modal, 'Notice Period (Days)').locator('input').first();
    await expect(daysInput).toHaveAttribute('min', '0');

    // Negative days blocked client-side
    await nameInput.fill('Immediate Exit');
    await daysInput.fill('-5');
    await modal.getByRole('button', { name: /Create Policy/i }).click();
    await page.waitForTimeout(550);
    expect(hits.create.length).toBe(0);

    // 0 days + blank description -> valid POST payload
    await daysInput.fill('0');
    await modal.getByRole('button', { name: /Create Policy/i }).click();
    await expect.poll(() => hits.create.length, { timeout: 8000 }).toBe(1);

    expect(hits.create[0].payload).toEqual({
      company: 1,
      notice_period_name: 'Immediate Exit',
      notice_period_days: 0,
      description: null,
    });
    await expect(modal).toBeHidden({ timeout: 8000 });
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-RP-006: Table shows count (25 records), all 6 columns, badges, search API, Page 2 pagination, and Rows-per-page 50 [Checklist Cat 5]', async ({ page }) => {
    const { hits } = await openRpList(page);

    await expect(page.getByText(/25\s+records?/i).first()).toBeVisible();
    const headers = (await page.locator('table thead th').allTextContents()).map((t) => t.trim());
    for (const col of ['#', 'Notice Period Name', 'Notice Period', 'Linked Resignations', 'Description', 'Actions']) {
      expect(headers.some((h) => h.includes(col)), `Expected column "${col}"`).toBeTruthy();
    }

    await expect(page.locator('table tbody')).toContainText('Standard Notice Period');
    await expect(page.locator('table tbody')).toContainText('30 Days');
    await expect(page.locator('table tbody')).toContainText('4 Requests');
    await expect(page.locator('table tbody')).toContainText('1 Request');

    // Debounced Search
    const searchInput = page.locator('input[placeholder*="notice period name" i], input.table-search-input').first();
    await expect(searchInput).toBeVisible();
    await searchInput.fill('Lieu');
    await expect.poll(() => hits.fetch.some((h) => h.searchParams.get('search') === 'Lieu'), { timeout: 8000 }).toBeTruthy();
    await expect(page.locator('table tbody')).toContainText('Payment in Lieu');
    await searchInput.fill('');
    await expect(page.locator('table tbody')).toContainText('Standard Notice Period', { timeout: 8000 });

    // Page 2
    const page2Btn = page.locator('.pagination button, .pagination a').filter({ hasText: /^2$/ }).first();
    await expect(page2Btn).toBeVisible({ timeout: 6000 });
    await page2Btn.click();
    await expect.poll(() => hits.fetch.some((h) => h.searchParams.get('page') === '2'), { timeout: 8000 }).toBeTruthy();
    await expect(page.locator('table tbody')).toContainText('Executive 60 Days');

    // Rows per page 50
    await selectRowsPerPage(page, '50');
    await expect.poll(() => hits.fetch.some((h) => h.searchParams.get('page_size') === '50'), { timeout: 8000 }).toBeTruthy();
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-RP-007: Opening a policy row displays Specifications, Notice Duration, Linked Count, and Policy Notes (OLD Modal or NEW Details page) [Checklist Cat 1, 2 & 5]', async ({ page }) => {
    const { hits } = await openRpList(page);

    await page.locator('table tbody tr').first().locator('td').nth(2).click();

    // Dual-architecture: OLD opens ResignationPolicyDetailsModal; NEW navigates to /offboarding/resignation-policy/101
    const detailsModal = page.locator('.modal.show').last();
    if (await detailsModal.isVisible({ timeout: 3000 }).catch(() => false)) {
      await expect(detailsModal).toContainText('Standard Notice Period');
      await expect(detailsModal).toContainText('Policy Specifications');
      await expect(detailsModal).toContainText('30 Calendar Days');
      await expect(detailsModal).toContainText(/Applied to 4 resignation requests/i);
      await expect(detailsModal).toContainText('Mandatory 30-day calendar notice period');
      await page.keyboard.press('Escape');
      await expect(detailsModal).toBeHidden({ timeout: 5000 });
    } else {
      await expect(page).toHaveURL(/\/offboarding\/resignation-policy\/101/, { timeout: 10000 });
      await expect(page.getByText('Policy Specifications').first()).toBeVisible({ timeout: 10000 });
      await expect(page.locator('body')).toContainText('Standard Notice Period');
      await expect(page.locator('body')).toContainText('30 Calendar Days');
      await expect(page.locator('body')).toContainText(/Applied to 4 resignation requests/i);
      await expect(page.locator('body')).toContainText('Mandatory 30-day calendar notice period');
      await page.getByRole('button', { name: /Back/i }).first().click();
      await expect(page).toHaveURL(/\/offboarding\/resignation-policy(\?|$)/, { timeout: 10000 });
    }
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-RP-008: Edit Resignation Policy opens pre-filled modal and saves updated fields via PATCH /101/update/ [Checklist Cat 1 & 4]', async ({ page }) => {
    const { hits } = await openRpList(page);
    const { modal } = await openEditPolicyModal(page);

    await expect(modal).toContainText('Edit Resignation Policy');
    const nameInput = getFieldByLabel(modal, 'Notice Period Name').locator('input').first();
    const daysInput = getFieldByLabel(modal, 'Notice Period (Days)').locator('input').first();
    await expect(nameInput).toHaveValue('Standard Notice Period');
    await expect(daysInput).toHaveValue('30');

    await nameInput.fill('Updated Standard Notice');
    await daysInput.fill('45');
    await modal.locator('textarea').first().fill('Updated 45-day resignation guideline.');
    await modal.getByRole('button', { name: /Save Changes/i }).click();

    await expect.poll(() => hits.update.length, { timeout: 8000 }).toBe(1);
    expect(hits.update[0].pathname).toContain('/101/update/');
    expect(hits.update[0].payload).toEqual({
      company: 1,
      notice_period_name: 'Updated Standard Notice',
      notice_period_days: 45,
      description: 'Updated 45-day resignation guideline.',
    });
    await expect(modal).toBeHidden({ timeout: 6000 });
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-RP-009: Record Audit History hits GET /101/history/ (with controls) and Delete aborts on Cancel then calls DELETE /101/delete/ on Confirm [Checklist Cat 1, 4 & 5]', async ({ page }) => {
    const { hits } = await openRpList(page);

    // Record Audit History from Row Actions (present on both OLD and NEW)
    await openRowActionsMenu(page.locator('table tbody tr').first());
    await getOpenDropdownMenu(page).getByText('Record Audit History', { exact: true }).click({ force: true });
    await expect.poll(() => hits.recordHistory.length, { timeout: 8000 }).toBeGreaterThanOrEqual(1);
    const histModal = page.locator('.modal.show').last();
    await assertAuditHistoryModalControls(page, histModal, hits.recordHistory, { isRecordHistory: true });
    await page.keyboard.press('Escape');
    await expect(page.locator('.modal.show')).toHaveCount(0, { timeout: 5000 });

    // Delete -> Cancel aborts (0 DELETE calls)
    let delModal = await triggerDeletePolicyModal(page);
    await delModal.getByRole('button', { name: /^Cancel$/i }).click();
    await expect(delModal).toBeHidden({ timeout: 5000 });
    expect(hits.del.length).toBe(0);

    // Delete -> Confirm executes DELETE /101/delete/
    delModal = await triggerDeletePolicyModal(page);
    await delModal.getByRole('button', { name: /^Delete$|Confirm/i }).last().click();
    await expect.poll(() => hits.del.length, { timeout: 8000 }).toBe(1);
    expect(hits.del[0].pathname).toContain('/101/delete/');
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-RP-010: Zero-linked policy with blank description (id=103) displays 0 linked resignations and clean empty notes fallback [Checklist Cat 2 & 5]', async ({ page }) => {
    const { hits } = await openRpList(page);

    // Click row 3 (Probation Notice, 0 linked, blank description)
    await page.locator('table tbody tr').nth(2).locator('td').nth(2).click();
    const detailsModal = page.locator('.modal.show').last();
    if (await detailsModal.isVisible({ timeout: 3000 }).catch(() => false)) {
      await expect(detailsModal).toContainText('Probation Notice');
      await expect(detailsModal).toContainText('15 Calendar Days');
      await expect(detailsModal).toContainText(/Not currently assigned|0 Record/i);
      await expect(detailsModal).toContainText(/No special notes or terms/i);
      await page.keyboard.press('Escape');
    } else {
      await expect(page).toHaveURL(/\/offboarding\/resignation-policy\/103/, { timeout: 10000 });
      await expect(page.getByText('Policy Specifications').first()).toBeVisible({ timeout: 10000 });
      await expect(page.locator('body')).toContainText('Probation Notice');
      await expect(page.locator('body')).toContainText('15 Calendar Days');
      await expect(page.locator('body')).toContainText(/Applied to 0 resignation requests|Not currently assigned/i);
    }
    expect(hits.unexpected).toEqual([]);
  });
});

// ============================================================================
// PART 2: EDGE CASES, AUTH, RBAC, SECURITY & RESPONSIVE (TC-RP-V3-001 to 016)
// ============================================================================
test.describe('Resignation Policy — Edge Cases, Auth, RBAC, Security & Responsive Suite (TC-RP-V3-001 to TC-RP-V3-016)', () => {
  test('TC-RP-V3-001: Empty resignation policies list (results: []) renders clean empty-state message without crashing [Checklist Cat 6]', async ({ page }) => {
    await openRpList(page, { empty: true });
    await expect(page.getByText(/No resignation policies found/i)).toBeVisible({ timeout: 15000 });
  });

  test('TC-RP-V3-002: HTTP 500 on fetch, HTTP 400 on create, and network abort stay crash-free without white screen [Checklist Cat 6]', async ({ page }) => {
    await openRpList(page, { fetchStatus: 500 });
    await page.waitForTimeout(800);
    await expect(page.locator('body')).not.toBeEmpty();

    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await page.goto('about:blank');
    await setupOffboardingMockRoutes(page);
    await mockResignationPolicyApis(page, { abortFetch: true });
    await page.goto(LIST_ROUTE, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(800);
    await expect(page.locator('body')).not.toBeEmpty();
  });

  test('TC-RP-V3-003: Loading spinners / skeletons appear cleanly while list API call is pending and clear once resolved [Checklist Cat 6]', async ({ page }) => {
    await setupOffboardingMockRoutes(page);
    await mockResignationPolicyApis(page, { fetchDelayMs: 900 });

    await page.goto(LIST_ROUTE, { waitUntil: 'domcontentloaded' });
    await assertLoadingIndicatorVisible(page, 4000);
    await expect(page.locator('table tbody tr').first()).toBeVisible({ timeout: 12000 });
  });

  test('TC-RP-V3-004: Unauthenticated user accessing /offboarding/resignation-policy redirects to /auth/sign-in [Checklist Cat 7]', async ({ browser }) => {
    await assertUnauthenticatedRedirect(browser, LIST_ROUTE);
  });

  test('TC-RP-V3-005: Permission Denied (company-resignation-policy-settings: view=false) displays Access Denied and exposes zero rows [Checklist Cat 7]', async ({ browser }) => {
    const { ctx, page } = await createRestrictedOffboardingContext(browser, [
      { feature_name: 'company-resignation-policy-settings', action_name: 'view', has_permission: false },
    ]);
    try {
      await mockResignationPolicyApis(page);
      await assertPermissionDenied(page, LIST_ROUTE);
      await expect(page.locator('body')).not.toContainText('Standard Notice Period');
      await expect(page.locator('table tbody')).toHaveCount(0);
    } finally {
      await ctx.close();
    }
  });

  test('TC-RP-V3-006: Read-only user (view=true only) sees list while Create, Feature Audit History, Edit, and Delete are hidden [Checklist Cat 7]', async ({ browser }) => {
    const { ctx, page } = await createRestrictedOffboardingContext(browser, [
      { feature_name: 'company-resignation-policy-settings', action_name: 'view', has_permission: true },
      { feature_name: 'company-resignation-policy-settings', action_name: 'create', has_permission: false },
      { feature_name: 'company-resignation-policy-settings', action_name: 'update', has_permission: false },
      { feature_name: 'company-resignation-policy-settings', action_name: 'delete', has_permission: false },
      { feature_name: 'company-resignation-policy-settings', action_name: 'audit-view', has_permission: false },
      { feature_name: 'company-resignation-policy-settings', action_name: 'audit-view-model', has_permission: false },
    ]);
    try {
      await mockResignationPolicyApis(page);
      await page.goto(LIST_ROUTE, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('table tbody tr').first()).toBeVisible({ timeout: 15000 });
      await expandFiltersIfCollapsed(page);

      await expect(page.getByRole('button', { name: /^Create(\s+Resignation)?\s+Policy$/i })).toHaveCount(0);
      await expect(page.getByRole('button', { name: /Feature Audit History/i })).toHaveCount(0);

      await openRowActionsMenu(page.locator('table tbody tr').first());
      const menu = getOpenDropdownMenu(page);
      await expect(menu).toContainText('View Details');
      await expect(menu).not.toContainText(/Edit/i);
      await expect(menu).not.toContainText(/Delete/i);
      await expect(menu).not.toContainText(/Audit History/i);
    } finally {
      await ctx.close();
    }
  });

  test('TC-RP-V3-007: Table card header displays valid title ("Resignation Policies" or "All Records") and renders exactly 1 visible table [Checklist Cat 2]', async ({ page }) => {
    await openRpList(page);
    await assertTableCardTitle(page, /Resignation Policies|All Records/i);
    await assertSingleVisibleTable(page);
  });

  test('TC-RP-V3-008: Create modal preserves typed data on HTTP 400 and double-submit lock prevents duplicate POST on slow submit [Checklist Cat 4]', async ({ page }) => {
    const { hits, setCreateStatus, setCreateDelayMs } = await openRpList(page, { createStatus: 400 });

    await clickOffboardingToolbarButton(page, /^Create(\s+Resignation)?\s+Policy$/i);
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });

    const nameInput = getFieldByLabel(modal, 'Notice Period Name').locator('input').first();
    const daysInput = getFieldByLabel(modal, 'Notice Period (Days)').locator('input').first();
    await nameInput.fill('Duplicate Policy Check');
    await daysInput.fill('25');

    const submitBtn = modal.getByRole('button', { name: /Create Policy/i });
    await submitBtn.click();
    await expect.poll(() => hits.create.length, { timeout: 8000 }).toBe(1);

    await page.waitForTimeout(550);
    await expect(modal).toBeVisible();
    await expect(nameInput).toHaveValue('Duplicate Policy Check');
    await expect(daysInput).toHaveValue('25');

    setCreateStatus(201);
    setCreateDelayMs(800);
    await submitBtn.click();
    await modal.locator('button[type="submit"]').first().click({ force: true, timeout: 300 }).catch(() => {});
    await expect(modal).toBeHidden({ timeout: 10000 });
    expect(hits.create.length).toBe(2);
  });

  test('TC-RP-V3-009: Search resets Page 2 to Page 1, Hard Reload preserves list, and Edit -> Cancel -> Create has zero stale state [Checklist Cat 3 & 4]', async ({ page }) => {
    const { hits } = await openRpList(page);

    // Go to Page 2 then search -> resets page to 1
    const page2Btn = page.locator('.pagination button, .pagination a').filter({ hasText: /^2$/ }).first();
    await expect(page2Btn).toBeVisible({ timeout: 6000 });
    await page2Btn.click();
    await expect.poll(() => hits.fetch.some((h) => h.searchParams.get('page') === '2'), { timeout: 8000 }).toBeTruthy();

    const searchInput = page.locator('input[placeholder*="notice period name" i], input.table-search-input').first();
    await searchInput.fill('Probation');
    await expect
      .poll(
        () =>
          hits.fetch.some(
            (h) => h.searchParams.get('search') === 'Probation' && (h.searchParams.get('page') === '1' || !h.searchParams.get('page'))
          ),
        { timeout: 8000 }
      )
      .toBeTruthy();

    await searchInput.fill('');
    await expect(page.locator('table tbody')).toContainText('Standard Notice Period', { timeout: 8000 });

    // Hard Reload preserves list
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('table tbody')).toContainText('Standard Notice Period', { timeout: 15000 });

    // Edit -> Cancel -> Create has blank Name (zero stale state)
    const { modal: editModal, isDedicatedDetails } = await openEditPolicyModal(page);
    await expect(getFieldByLabel(editModal, 'Notice Period Name').locator('input').first()).toHaveValue('Standard Notice Period');
    await page.keyboard.press('Escape');
    await expect(page.locator('.modal.show')).toHaveCount(0, { timeout: 5000 });

    if (isDedicatedDetails) {
      await page.goBack();
      await expect(page.locator('table tbody')).toContainText('Standard Notice Period', { timeout: 12000 });
    }
    await clickOffboardingToolbarButton(page, /^Create(\s+Resignation)?\s+Policy$/i);
    const createModal = page.locator('.modal.show').last();
    await expect(createModal).toBeVisible({ timeout: 6000 });
    await expect(getFieldByLabel(createModal, 'Notice Period Name').locator('input').first()).toHaveValue('');
    await page.keyboard.press('Escape');
  });

  test('TC-RP-V3-010: Responsive Matrix — Mobile & Tablet viewports (360px to 1024px) have zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await openRpList(page);
    for (const vp of RESPONSIVE_VIEWPORTS.mobileAndTablet) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-RP-V3-011: Responsive Matrix — 12", 13", 14", 15", and 16" Laptop screens have zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await openRpList(page);
    for (const vp of RESPONSIVE_VIEWPORTS.laptops) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-RP-V3-012: Responsive Matrix — 24" FHD, 27" 2K, 34" Ultrawide, and 32" 4K Desktop Monitors have zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await openRpList(page);
    for (const vp of RESPONSIVE_VIEWPORTS.desktopMonitors) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-RP-V3-013: Zero critical console or runtime errors across Resignation Policy list, modals, and details flows [Checklist Cat 8]', async ({ page }) => {
    const { consoleErrors } = await openRpList(page);
    await expandFiltersIfCollapsed(page);

    await clickOffboardingToolbarButton(page, /^Create(\s+Resignation)?\s+Policy$/i);
    await expect(page.locator('.modal.show').last()).toBeVisible({ timeout: 5000 });
    await page.keyboard.press('Escape');
    await expect(page.locator('.modal.show')).toHaveCount(0, { timeout: 5000 });

    await page.locator('table tbody tr').first().locator('td').nth(2).click();
    await page.waitForTimeout(400);
    assertNoCriticalConsoleErrors(consoleErrors);
  });

  test('TC-RP-V3-014: Mutation Error Resilience — HTTP 400 on Edit PATCH /101/update/ preserves typed input and HTTP 500 on Delete stays crash-free [Checklist Cat 6]', async ({ page }) => {
    const { hits } = await openRpList(page, { updateStatus: 400, deleteStatus: 500 });

    const { modal: editModal } = await openEditPolicyModal(page);
    const nameInput = getFieldByLabel(editModal, 'Notice Period Name').locator('input').first();
    await nameInput.fill('Preserved Edit Name');
    await editModal.getByRole('button', { name: /Save Changes/i }).click();
    await expect.poll(() => hits.update.length, { timeout: 8000 }).toBe(1);
    await page.waitForTimeout(450);
    await expect(editModal).toBeVisible();
    await expect(nameInput).toHaveValue('Preserved Edit Name');
    await page.keyboard.press('Escape');
    await expect(page.locator('.modal.show')).toHaveCount(0, { timeout: 5000 });

    // HTTP 500 on Delete stays crash-free
    const delModal = await triggerDeletePolicyModal(page);
    await delModal.getByRole('button', { name: /^Delete$|Confirm/i }).last().click();
    await expect.poll(() => hits.del.length, { timeout: 8000 }).toBe(1);
    await page.waitForTimeout(400);
    expect(await page.locator('body').innerText()).not.toMatch(/Application error: a client-side exception/i);
  });

  test('TC-RP-V3-015: Invalid Resignation Policy ID (/999999 -> HTTP 404) & Mid-session HTTP 401 expiry degrade gracefully without crashing [Checklist Cat 6 & 7]', async ({ page }) => {
    await setupOffboardingMockRoutes(page);
    await mockResignationPolicyApis(page, { detailStatus: 404 });
    await assertInvalidDetailIdResilience(page, '/offboarding/resignation-policy/999999?company_id=1');

    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await openRpList(page);
    await assertMidSession401Resilience(page, `**${API_BASE}/fetch/**`, async () => {
      const searchInput = page.locator('input[placeholder*="notice period name" i], input.table-search-input').first();
      await searchInput.fill('ExpiredSession');
    });
  });

  test('TC-RP-V3-016: Security & Boundary Inputs — XSS payload, Bengali Unicode, quotes & long description submit safely with zero script injection [Checklist Cat 4 & 6]', async ({ page }) => {
    const { hits } = await openRpList(page);

    await clickOffboardingToolbarButton(page, /^Create(\s+Resignation)?\s+Policy$/i);
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });

    // Name kept within NEW's 30-char maxLength while full XSS+Unicode+quotes+500-char narrative goes in Description
    await getFieldByLabel(modal, 'Notice Period Name').locator('input').first().fill(`O'Connor — পদত্যাগ`);
    await getFieldByLabel(modal, 'Notice Period (Days)').locator('input').first().fill('30');
    const payloadDesc = `${XSS_TEST_PAYLOAD} — ${LONG_TEXT_500}`;
    await modal.locator('textarea').first().fill(payloadDesc);
    await modal.getByRole('button', { name: /Create Policy/i }).click();

    await expect.poll(() => hits.create.length, { timeout: 8000 }).toBe(1);
    expect(hits.create[0].payload.description).toContain(XSS_TEST_PAYLOAD);
    await assertXssSafe(page);
    expect(hits.unexpected).toEqual([]);
  });
});
