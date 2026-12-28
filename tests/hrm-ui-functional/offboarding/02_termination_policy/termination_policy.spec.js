/**
 * ============================================================================
 * UNIFIED AUTOMATED E2E TEST SUITE — TERMINATION POLICY (ALL 26 TESTS)
 * Module: Employee Offboarding -> Termination Policy
 * Route: /offboarding/termination-policy & /offboarding/termination-policy/[id]
 * Mode: 100% Mocked Frontend APIs (Zero Backend / DB Dependency)
 *
 * Covers Gold-Standard Checklist Categories 1-8 + TC-FE-001..102:
 *   - Strict API contract whitelist & Bearer auth
 *   - Page heading, minimized Filters, Company (*) pre-select & switch
 *   - Feature Audit History & Record Audit History (internal controls)
 *   - Create & Edit modals (mandatory *, optional, numeric bounds, dismiss, stale state, 400 preservation, double-submit lock)
 *   - Table 7-column parity (catches dropped Created At column!), badges, Search, Page 2, Rows-per-page 50, Row Actions
 *   - Details page (/201 & /202), Edit PATCH, Delete Cancel/Confirm, Back navigation
 *   - Empty state, HTTP 500/400/404/401, abort resilience, loading spinners/skeletons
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
  MOCK_TERMINATION_POLICIES_LIST,
  MOCK_OFFBOARDING_MODEL_HISTORY,
  MOCK_OFFBOARDING_RECORD_HISTORY,
  XSS_TEST_PAYLOAD,
  LONG_TEXT_500,
} from '../helpers/offboarding_test_base';

const LIST_ROUTE = '/offboarding/termination-policy';
const DETAIL_ROUTE_201 = '/offboarding/termination-policy/201?company_id=1';
const DETAIL_ROUTE_202 = '/offboarding/termination-policy/202?company_id=1';
const API_BASE = '/api/employee/employee/company-termination-policy-settings';

const ALLOWED_TP_CONTRACTS = [
  { method: 'GET', pattern: /\/api\/employee\/employee\/company-termination-policy-settings\/utils\/?$/ },
  { method: 'GET', pattern: /\/api\/employee\/employee\/company-termination-policy-settings\/fetch\/?$/ },
  { method: 'GET', pattern: /\/api\/employee\/employee\/company-termination-policy-settings\/\d+\/details\/?$/ },
  { method: 'POST', pattern: /\/api\/employee\/employee\/company-termination-policy-settings\/create\/?$/ },
  { method: 'PATCH', pattern: /\/api\/employee\/employee\/company-termination-policy-settings\/\d+\/update\/?$/ },
  { method: 'DELETE', pattern: /\/api\/employee\/employee\/company-termination-policy-settings\/\d+\/delete\/?$/ },
  { method: 'GET', pattern: /\/api\/employee\/employee\/company-termination-policy-settings\/\d+\/history\/?$/ },
  { method: 'GET', pattern: /\/api\/employee\/employee\/company-termination-policy-settings\/model-history\/?$/ },
];

const MOCK_TERM_PAGE_2 = {
  id: 204,
  company: 1,
  company_name: 'Tanvir Constructions Limited',
  notice_period_name: 'Redundancy 60 Days',
  notice_period_days: 60,
  termination_count: 1,
  description: 'Extended redundancy termination policy.',
  created_at: '2026-04-10T10:00:00Z',
  updated_at: '2026-04-10T10:00:00Z',
};

const MOCK_TERM_COMPANY_2 = {
  id: 250,
  company: 2,
  company_name: 'Trust Computer Limited',
  notice_period_name: 'TRCL Termination Rule',
  notice_period_days: 45,
  termination_count: 2,
  description: 'Trust Computer Limited termination rule.',
  created_at: '2026-05-01T10:00:00Z',
  updated_at: '2026-05-01T10:00:00Z',
};

const MOCK_CREATED_TERM = {
  id: 205,
  company: 1,
  company_name: 'Tanvir Constructions Limited',
  notice_period_name: 'Zero Day Dismissal',
  notice_period_days: 0,
  termination_count: 0,
  description: null,
  created_at: '2026-12-14T10:00:00Z',
  updated_at: '2026-12-14T10:00:00Z',
};

async function mockTerminationPolicyApis(page, options = {}) {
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
  let createdRecord = { ...MOCK_CREATED_TERM };

  attachOffboardingApiWhitelist(page, ALLOWED_TP_CONTRACTS, hits.unexpected);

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
        body: JSON.stringify({ detail: 'Server error loading termination policies.' }),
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
        body: JSON.stringify({ results: [MOCK_TERM_COMPANY_2], count: 1, total_pages: 1, current_page: 1, page_size: 20, next: null, previous: null }),
      });
    }
    if (search) {
      const filtered = MOCK_TERMINATION_POLICIES_LIST.filter((p) =>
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
        body: JSON.stringify({ results: [MOCK_TERM_PAGE_2], count: 25, total_pages: 2, current_page: 2, page_size: 20, next: null, previous: 'page=1' }),
      });
    }
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ results: MOCK_TERMINATION_POLICIES_LIST, count: 25, total_pages: 2, current_page: 1, page_size: 20, next: 'page=2', previous: null }),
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
        body: JSON.stringify({ detail: 'Termination policy not found.' }),
      });
    }
    const idMatch = req.url().match(/\/(\d+)\/details/);
    const id = idMatch ? Number(idMatch[1]) : 201;
    const found =
      [...MOCK_TERMINATION_POLICIES_LIST, MOCK_TERM_PAGE_2, MOCK_TERM_COMPANY_2, createdRecord].find((p) => p.id === id) ||
      MOCK_TERMINATION_POLICIES_LIST[0];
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
        body: JSON.stringify({ notice_period_name: ['Termination policy already exists.'] }),
      });
    }
    createdRecord = {
      ...MOCK_CREATED_TERM,
      ...(hit.payload && typeof hit.payload === 'object' ? hit.payload : {}),
      id: 205,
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
        body: JSON.stringify({ notice_period_days: ['Invalid termination notice days.'] }),
      });
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        ...MOCK_TERMINATION_POLICIES_LIST[0],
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
        body: JSON.stringify({ detail: 'Policy is linked to active terminations.' }),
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

async function openTpList(page, options = {}) {
  const { consoleErrors } = await setupOffboardingMockRoutes(page);
  const api = await mockTerminationPolicyApis(page, options);
  await page.goto(LIST_ROUTE, { waitUntil: 'domcontentloaded' });
  if (!options.abortFetch && (options.fetchStatus ?? 200) === 200 && !options.empty && !options.fetchDelayMs) {
    await expect(page.locator('table tbody')).toContainText('Standard Termination', { timeout: 15000 });
  }
  return { ...api, consoleErrors };
}

async function openTpDetail(page, route = DETAIL_ROUTE_201, options = {}) {
  const { consoleErrors } = await setupOffboardingMockRoutes(page);
  const api = await mockTerminationPolicyApis(page, options);
  await page.goto(route, { waitUntil: 'domcontentloaded' });
  if ((options.detailStatus ?? 200) === 200 && !options.detailDelayMs) {
    await expect(page.getByText('Policy Specifications').first()).toBeVisible({ timeout: 15000 });
  }
  return { ...api, consoleErrors };
}

// ============================================================================
// PART 1: COMPLETE FEATURE & API CONTRACT SUITE (TC-TP-001 to TC-TP-010)
// ============================================================================
test.describe('Termination Policy — Complete Feature & API Contract Suite (TC-TP-001 to TC-TP-010)', () => {
  test('TC-TP-001: Page displays "Termination Policy" heading, Filters starts minimized by default, and hits initial utils & fetch APIs [Checklist Cat 1 & 2]', async ({ page }) => {
    const { hits } = await openTpList(page);

    await assertPageHeading(page, /Termination Policy/i);
    await assertFiltersCollapsedByDefault(page);

    expect(hits.utils.length).toBeGreaterThanOrEqual(1);
    expect(hits.fetch.length).toBeGreaterThanOrEqual(1);
    expect(hits.fetch[0].authHeader).toMatch(/^Bearer /);
    expect(hits.fetch[0].searchParams.get('company_id')).toBe('1');
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-TP-002: Company (*) filter pre-selects user company, supports search, and switching Company hits GET /fetch/?company_id=2 [Checklist Cat 1 & 3]', async ({ page }) => {
    const { hits } = await openTpList(page);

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

    await expect.poll(() => hits.fetch.some((h) => h.searchParams.get('company_id') === '2'), { timeout: 8000 }).toBeTruthy();
    await expect(page.locator('table tbody')).toContainText('TRCL Termination Rule');
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-TP-003: Feature Audit History opens modal, hits GET /model-history/, supports Search & Reset controls, and closes cleanly [Checklist Cat 1 & 4]', async ({ page }) => {
    const { hits } = await openTpList(page);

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

  test('TC-TP-004: Create Termination Policy modal verifies mandatory (*) vs optional labels, keyboard focus, blocks empty/whitespace names, and dismisses cleanly [Checklist Cat 4]', async ({ page }) => {
    const { hits } = await openTpList(page);

    await clickOffboardingToolbarButton(page, /^Create(\s+Termination)?\s+Policy$/i);
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });
    await expect(modal).toContainText('Create Termination Policy');

    await assertMandatoryAsterisk(modal, 'Notice Period Name');
    await assertMandatoryAsterisk(modal, 'Notice Period (Days)');
    await assertOptionalField(modal, 'Description');
    await assertModalKeyboardAccessibility(page, modal);

    await modal.getByRole('button', { name: /Create Policy/i }).click();
    await page.waitForTimeout(250);
    expect(hits.create.length).toBe(0);

    await getFieldByLabel(modal, 'Notice Period Name').locator('input').first().fill('   ');
    await modal.getByRole('button', { name: /Create Policy/i }).click();
    await page.waitForTimeout(250);
    expect(hits.create.length).toBe(0);

    await assertModalDismissesCleanly(
      page,
      async () => {
        if ((await page.locator('.modal.show').count()) === 0) {
          await page.waitForTimeout(300);
          await clickOffboardingToolbarButton(page, /^Create(\s+Termination)?\s+Policy$/i);
          await page.waitForTimeout(350);
        }
      },
      { modalSelector: '.modal.show' }
    );
    expect(hits.create.length).toBe(0);
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-TP-005: Create Termination Policy blocks negative notice days, allows 0 days, submits exact POST /create/ payload, and redirects to Details (/205) [Checklist Cat 1 & 4]', async ({ page }) => {
    const { hits } = await openTpList(page);

    await clickOffboardingToolbarButton(page, /^Create(\s+Termination)?\s+Policy$/i);
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });

    const nameInput = getFieldByLabel(modal, 'Notice Period Name').locator('input').first();
    const daysInput = getFieldByLabel(modal, 'Notice Period (Days)').locator('input').first();
    await expect(daysInput).toHaveAttribute('min', '0');

    await nameInput.fill('Zero Day Dismissal');
    await daysInput.fill('-3');
    await modal.getByRole('button', { name: /Create Policy/i }).click();
    await page.waitForTimeout(550);
    expect(hits.create.length).toBe(0);

    await daysInput.fill('0');
    await modal.getByRole('button', { name: /Create Policy/i }).click();
    await expect.poll(() => hits.create.length, { timeout: 8000 }).toBe(1);

    const payload = hits.create[0].payload;
    expect(payload.company).toBe(1);
    expect(payload.notice_period_name).toBe('Zero Day Dismissal');
    expect(payload.notice_period_days).toBe(0);
    expect(payload.description === null || payload.description === '').toBeTruthy();

    await expect(page).toHaveURL(/\/offboarding\/termination-policy\/205/, { timeout: 10000 });
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-TP-006: Table displays count (25 records), all 7 columns (including Created At), badges, search API, Page 2, Rows-per-page 50, and Row Actions [Checklist Cat 5]', async ({ page }) => {
    const { hits } = await openTpList(page);

    await expect(page.getByText(/25\s+records?/i).first()).toBeVisible();
    const headers = (await page.locator('table thead th').allTextContents()).map((t) => t.trim());
    for (const col of ['#', 'Notice Period Name', 'Notice Period', 'Linked Terminations', 'Description', 'Created At', 'Actions']) {
      expect(headers.some((h) => h.includes(col)), `Expected column "${col}"`).toBeTruthy();
    }

    await expect(page.locator('table tbody')).toContainText('Standard Termination');
    await expect(page.locator('table tbody')).toContainText('30 Days');
    await expect(page.locator('table tbody')).toContainText('3 Records');

    // Row Actions -> View Details & Record Audit History (no Delete on list)
    await openRowActionsMenu(page.locator('table tbody tr').first());
    const menu = getOpenDropdownMenu(page);
    await expect(menu).toContainText('View Details');
    await expect(menu).toContainText('Record Audit History');
    await expect(menu).not.toContainText('Delete');
    await page.keyboard.press('Escape');

    // Debounced Search
    const searchInput = page.locator('input[placeholder*="period name" i], input.table-search-input').first();
    await expect(searchInput).toBeVisible();
    await searchInput.fill('Immediate');
    await expect.poll(() => hits.fetch.some((h) => h.searchParams.get('search') === 'Immediate'), { timeout: 8000 }).toBeTruthy();
    await expect(page.locator('table tbody')).toContainText('Immediate Dismissal');
    await searchInput.fill('');
    await expect(page.locator('table tbody')).toContainText('Standard Termination', { timeout: 8000 });

    // Page 2
    const page2Btn = page.locator('.pagination button, .pagination a').filter({ hasText: /^2$/ }).first();
    await expect(page2Btn).toBeVisible({ timeout: 6000 });
    await page2Btn.click();
    await expect.poll(() => hits.fetch.some((h) => h.searchParams.get('page') === '2'), { timeout: 8000 }).toBeTruthy();
    await expect(page.locator('table tbody')).toContainText('Redundancy 60 Days');

    // Rows per page 50
    await selectRowsPerPage(page, '50');
    await expect.poll(() => hits.fetch.some((h) => h.searchParams.get('page_size') === '50'), { timeout: 8000 }).toBeTruthy();
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-TP-007: Clicking a policy row opens Details (/201), renders Policy Specifications, duration & linked count, and Back returns to list [Checklist Cat 1, 2 & 5]', async ({ page }) => {
    const { hits } = await openTpList(page);

    await page.locator('table tbody tr').first().locator('td').nth(2).click();
    await expect(page).toHaveURL(/\/offboarding\/termination-policy\/201/, { timeout: 10000 });
    await expect(page.getByText('Policy Specifications').first()).toBeVisible({ timeout: 10000 });

    await expect(page.locator('body')).toContainText('Standard Termination');
    await expect(page.locator('body')).toContainText(/30\s*(Calendar\s*)?Days/i);
    await expect(page.locator('body')).toContainText(/3\s*Records?|Applied to 3 termination records/i);
    await expect(page.locator('body')).toContainText('Standard 30-day termination notice policy');
    expect(hits.detail.length).toBeGreaterThanOrEqual(1);

    await page.getByRole('button', { name: /Back/i }).first().click();
    await expect(page).toHaveURL(/\/offboarding\/termination-policy(\?|$)/, { timeout: 10000 });
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-TP-008: Details page Actions -> Edit opens pre-filled Edit Termination Policy modal and saves PATCH /201/update/ [Checklist Cat 1 & 4]', async ({ page }) => {
    const { hits } = await openTpDetail(page);

    await clickDetailsAction(page, /^Edit(\s+Record|\s+Policy)?$/i);
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });
    await expect(modal).toContainText('Edit Termination Policy');

    const nameInput = getFieldByLabel(modal, 'Notice Period Name').locator('input').first();
    const daysInput = getFieldByLabel(modal, 'Notice Period (Days)').locator('input').first();
    await expect(nameInput).toHaveValue('Standard Termination');
    await expect(daysInput).toHaveValue('30');

    await nameInput.fill('Revised Termination Rule');
    await daysInput.fill('45');
    await modal.locator('textarea').first().fill('Updated 45-day severance and termination notice.');
    await modal.getByRole('button', { name: /Save Changes/i }).click();

    await expect.poll(() => hits.update.length, { timeout: 8000 }).toBe(1);
    expect(hits.update[0].pathname).toContain('/201/update/');
    expect(hits.update[0].payload).toMatchObject({
      notice_period_name: 'Revised Termination Rule',
      notice_period_days: 45,
      description: 'Updated 45-day severance and termination notice.',
    });
    await expect(modal).toBeHidden({ timeout: 6000 });
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-TP-009: Details page Record Audit History (GET /201/history/) and Delete (Cancel aborts, Confirm DELETE /201/delete/ -> list) work cleanly [Checklist Cat 1 & 4]', async ({ page }) => {
    const { hits } = await openTpDetail(page);

    await clickDetailsAction(page, /Record Audit History|History/i);
    await expect.poll(() => hits.recordHistory.length, { timeout: 8000 }).toBeGreaterThanOrEqual(1);
    const histModal = page.locator('.modal.show').last();
    await assertAuditHistoryModalControls(page, histModal, hits.recordHistory, { isRecordHistory: true });
    await page.keyboard.press('Escape');
    await expect(page.locator('.modal.show')).toHaveCount(0, { timeout: 5000 });

    // Delete -> Cancel aborts
    await clickDetailsAction(page, /^Delete(\s+Record|\s+Policy)?$/i);
    let delModal = page.locator('.modal.show').last();
    await expect(delModal).toBeVisible({ timeout: 5000 });
    await delModal.getByRole('button', { name: /^Cancel$/i }).click();
    await expect(delModal).toBeHidden({ timeout: 5000 });
    expect(hits.del.length).toBe(0);

    // Delete -> Confirm
    await clickDetailsAction(page, /^Delete(\s+Record|\s+Policy)?$/i);
    delModal = page.locator('.modal.show').last();
    await expect(delModal).toBeVisible({ timeout: 5000 });
    await delModal.getByRole('button', { name: /^Delete$|Confirm/i }).last().click();
    await expect.poll(() => hits.del.length, { timeout: 8000 }).toBe(1);
    expect(hits.del[0].pathname).toContain('/201/delete/');
    await expect(page).toHaveURL(/\/offboarding\/termination-policy(\?|$)/, { timeout: 10000 });
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-TP-010: Zero-day Immediate Dismissal policy (/202) with blank description displays 0 Days and clean empty fallback [Checklist Cat 2 & 5]', async ({ page }) => {
    const { hits } = await openTpDetail(page, DETAIL_ROUTE_202);

    await expect(page.locator('body')).toContainText('Immediate Dismissal');
    await expect(page.locator('body')).toContainText(/0\s*(Calendar\s*)?Days/i);
    await expect(page.locator('body')).toContainText(/No description provided|Policy Notes & Guidelines/i);
    expect(hits.unexpected).toEqual([]);
  });
});

// ============================================================================
// PART 2: EDGE CASES, AUTH, RBAC, SECURITY & RESPONSIVE (TC-TP-V3-001 to 016)
// ============================================================================
test.describe('Termination Policy — Edge Cases, Auth, RBAC, Security & Responsive Suite (TC-TP-V3-001 to TC-TP-V3-016)', () => {
  test('TC-TP-V3-001: Empty termination policies list (results: []) renders clean empty-state message without crashing [Checklist Cat 6]', async ({ page }) => {
    await openTpList(page, { empty: true });
    await expect(page.getByText(/No termination policies found/i)).toBeVisible({ timeout: 15000 });
  });

  test('TC-TP-V3-002: HTTP 500 on fetch and network abort stay crash-free without white screen [Checklist Cat 6]', async ({ page }) => {
    await openTpList(page, { fetchStatus: 500 });
    await page.waitForTimeout(800);
    await expect(page.locator('body')).not.toBeEmpty();

    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await page.goto('about:blank');
    await setupOffboardingMockRoutes(page);
    await mockTerminationPolicyApis(page, { abortFetch: true });
    await page.goto(LIST_ROUTE, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(800);
    await expect(page.locator('body')).not.toBeEmpty();
  });

  test('TC-TP-V3-003: Loading spinners / skeletons appear cleanly while list and details API calls are pending and clear once resolved [Checklist Cat 6]', async ({ page }) => {
    await setupOffboardingMockRoutes(page);
    await mockTerminationPolicyApis(page, { fetchDelayMs: 900, detailDelayMs: 900 });

    await page.goto(LIST_ROUTE, { waitUntil: 'domcontentloaded' });
    await assertLoadingIndicatorVisible(page, 4000);
    await expect(page.locator('table tbody tr').first()).toBeVisible({ timeout: 12000 });

    await page.goto(DETAIL_ROUTE_201, { waitUntil: 'domcontentloaded' });
    await assertLoadingIndicatorVisible(page, 4000);
    await expect(page.getByText('Policy Specifications').first()).toBeVisible({ timeout: 12000 });
  });

  test('TC-TP-V3-004: Unauthenticated user accessing /offboarding/termination-policy redirects to /auth/sign-in [Checklist Cat 7]', async ({ browser }) => {
    await assertUnauthenticatedRedirect(browser, LIST_ROUTE);
  });

  test('TC-TP-V3-005: Permission Denied (company-termination-policy-settings: view=false) displays Access Denied and exposes zero rows [Checklist Cat 7]', async ({ browser }) => {
    const { ctx, page } = await createRestrictedOffboardingContext(browser, [
      { feature_name: 'company-termination-policy-settings', action_name: 'view', has_permission: false },
    ]);
    try {
      await mockTerminationPolicyApis(page);
      await assertPermissionDenied(page, LIST_ROUTE);
      await expect(page.locator('body')).not.toContainText('Standard Termination');
      await expect(page.locator('table tbody')).toHaveCount(0);
    } finally {
      await ctx.close();
    }
  });

  test('TC-TP-V3-006: Read-only user (view=true only) sees list & details while Create, Feature Audit History, Edit, and Delete are hidden [Checklist Cat 7]', async ({ browser }) => {
    const { ctx, page } = await createRestrictedOffboardingContext(browser, [
      { feature_name: 'company-termination-policy-settings', action_name: 'view', has_permission: true },
      { feature_name: 'company-termination-policy-settings', action_name: 'create', has_permission: false },
      { feature_name: 'company-termination-policy-settings', action_name: 'update', has_permission: false },
      { feature_name: 'company-termination-policy-settings', action_name: 'delete', has_permission: false },
      { feature_name: 'company-termination-policy-settings', action_name: 'audit-view', has_permission: false },
      { feature_name: 'company-termination-policy-settings', action_name: 'audit-view-model', has_permission: false },
    ]);
    try {
      await mockTerminationPolicyApis(page);
      await page.goto(LIST_ROUTE, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('table tbody tr').first()).toBeVisible({ timeout: 15000 });
      await expandFiltersIfCollapsed(page);

      await expect(page.getByRole('button', { name: /^Create(\s+Termination)?\s+Policy$/i })).toHaveCount(0);
      await expect(page.getByRole('button', { name: /Feature Audit History/i })).toHaveCount(0);

      await page.goto(DETAIL_ROUTE_201, { waitUntil: 'domcontentloaded' });
      await expect(page.getByText('Policy Specifications').first()).toBeVisible({ timeout: 15000 });
      await expect(page.getByRole('button', { name: /^Edit(\s+Record)?$/i })).toHaveCount(0);
      await expect(page.getByRole('button', { name: /^Delete(\s+Record)?$/i })).toHaveCount(0);
    } finally {
      await ctx.close();
    }
  });

  test('TC-TP-V3-007: Table card header displays valid title ("Termination Policies" or "All Records") and renders exactly 1 visible table [Checklist Cat 2]', async ({ page }) => {
    await openTpList(page);
    await assertTableCardTitle(page, /Termination Policies|All Records/i);
    await assertSingleVisibleTable(page);
  });

  test('TC-TP-V3-008: Create modal preserves typed data on HTTP 400 and double-submit lock prevents duplicate POST on slow submit [Checklist Cat 4]', async ({ page }) => {
    const { hits, setCreateStatus, setCreateDelayMs } = await openTpList(page, { createStatus: 400 });

    await clickOffboardingToolbarButton(page, /^Create(\s+Termination)?\s+Policy$/i);
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });

    const nameInput = getFieldByLabel(modal, 'Notice Period Name').locator('input').first();
    const daysInput = getFieldByLabel(modal, 'Notice Period (Days)').locator('input').first();
    await nameInput.fill('Duplicate Term Policy');
    await daysInput.fill('15');

    const submitBtn = modal.getByRole('button', { name: /Create Policy/i });
    await submitBtn.click();
    await expect.poll(() => hits.create.length, { timeout: 8000 }).toBe(1);

    await page.waitForTimeout(550);
    await expect(modal).toBeVisible();
    await expect(nameInput).toHaveValue('Duplicate Term Policy');
    await expect(daysInput).toHaveValue('15');

    setCreateStatus(201);
    setCreateDelayMs(800);
    await submitBtn.click();
    await modal.locator('button[type="submit"]').first().click({ force: true, timeout: 300 }).catch(() => {});
    await expect(page).toHaveURL(/\/offboarding\/termination-policy\/205/, { timeout: 10000 });
    expect(hits.create.length).toBe(2);
  });

  test('TC-TP-V3-009: Search resets Page 2 to Page 1, Hard Reload preserves list, Browser Back returns from Details, and Edit -> Create has zero stale state [Checklist Cat 3 & 4]', async ({ page }) => {
    const { hits } = await openTpList(page);

    const page2Btn = page.locator('.pagination button, .pagination a').filter({ hasText: /^2$/ }).first();
    await expect(page2Btn).toBeVisible({ timeout: 6000 });
    await page2Btn.click();
    await expect.poll(() => hits.fetch.some((h) => h.searchParams.get('page') === '2'), { timeout: 8000 }).toBeTruthy();

    const searchInput = page.locator('input[placeholder*="period name" i], input.table-search-input').first();
    await searchInput.fill('Immediate');
    await expect
      .poll(
        () =>
          hits.fetch.some(
            (h) => h.searchParams.get('search') === 'Immediate' && (h.searchParams.get('page') === '1' || !h.searchParams.get('page'))
          ),
        { timeout: 8000 }
      )
      .toBeTruthy();

    await searchInput.fill('');
    await expect(page.locator('table tbody')).toContainText('Standard Termination', { timeout: 8000 });

    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('table tbody')).toContainText('Standard Termination', { timeout: 15000 });

    // Row click -> Details -> Edit -> Escape -> Back -> Create has blank Name
    await page.locator('table tbody tr').first().locator('td').nth(2).click();
    await expect(page).toHaveURL(/\/offboarding\/termination-policy\/201/, { timeout: 10000 });
    await expect(page.getByText('Policy Specifications').first()).toBeVisible({ timeout: 10000 });
    await clickDetailsAction(page, /^Edit(\s+Record|\s+Policy)?$/i);
    await expect(page.locator('.modal.show').last()).toBeVisible({ timeout: 6000 });
    await page.keyboard.press('Escape');
    await expect(page.locator('.modal.show')).toHaveCount(0, { timeout: 5000 });

    await page.goBack();
    await expect(page).toHaveURL(/\/offboarding\/termination-policy(\?|$)/, { timeout: 10000 });
    await clickOffboardingToolbarButton(page, /^Create(\s+Termination)?\s+Policy$/i);
    const createModal = page.locator('.modal.show').last();
    await expect(createModal).toBeVisible({ timeout: 6000 });
    await expect(getFieldByLabel(createModal, 'Notice Period Name').locator('input').first()).toHaveValue('');
    await page.keyboard.press('Escape');
  });

  test('TC-TP-V3-010: Responsive Matrix — Mobile & Tablet viewports (360px to 1024px) have zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await openTpList(page);
    for (const vp of RESPONSIVE_VIEWPORTS.mobileAndTablet) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-TP-V3-011: Responsive Matrix — 12", 13", 14", 15", and 16" Laptop screens have zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await openTpList(page);
    for (const vp of RESPONSIVE_VIEWPORTS.laptops) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-TP-V3-012: Responsive Matrix — 24" FHD, 27" 2K, 34" Ultrawide, and 32" 4K Desktop Monitors have zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await openTpList(page);
    for (const vp of RESPONSIVE_VIEWPORTS.desktopMonitors) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-TP-V3-013: Zero critical console or runtime errors across Termination Policy list, modals, and details flows [Checklist Cat 8]', async ({ page }) => {
    const { consoleErrors } = await openTpList(page);
    await expandFiltersIfCollapsed(page);

    await clickOffboardingToolbarButton(page, /^Create(\s+Termination)?\s+Policy$/i);
    await expect(page.locator('.modal.show').last()).toBeVisible({ timeout: 5000 });
    await page.keyboard.press('Escape');

    await page.locator('table tbody tr').first().locator('td').nth(2).click();
    await expect(page.getByText('Policy Specifications').first()).toBeVisible({ timeout: 10000 });
    assertNoCriticalConsoleErrors(consoleErrors);
  });

  test('TC-TP-V3-014: Mutation Error Resilience — HTTP 400 on Edit PATCH /201/update/ preserves typed input and HTTP 500 on Delete stays crash-free [Checklist Cat 6]', async ({ page }) => {
    const { hits } = await openTpDetail(page, DETAIL_ROUTE_201, { updateStatus: 400, deleteStatus: 500 });

    await clickDetailsAction(page, /^Edit(\s+Record|\s+Policy)?$/i);
    const editModal = page.locator('.modal.show').last();
    await expect(editModal).toBeVisible({ timeout: 6000 });
    const nameInput = getFieldByLabel(editModal, 'Notice Period Name').locator('input').first();
    await nameInput.fill('Preserved Term Edit');
    await editModal.getByRole('button', { name: /Save Changes/i }).click();
    await expect.poll(() => hits.update.length, { timeout: 8000 }).toBe(1);
    await page.waitForTimeout(450);
    await expect(editModal).toBeVisible();
    await expect(nameInput).toHaveValue('Preserved Term Edit');
    await page.keyboard.press('Escape');
    await expect(page.locator('.modal.show')).toHaveCount(0, { timeout: 5000 });

    await clickDetailsAction(page, /^Delete(\s+Record|\s+Policy)?$/i);
    const delModal = page.locator('.modal.show').last();
    await expect(delModal).toBeVisible({ timeout: 5000 });
    await delModal.getByRole('button', { name: /^Delete$|Confirm/i }).last().click();
    await expect.poll(() => hits.del.length, { timeout: 8000 }).toBe(1);
    await page.waitForTimeout(400);
    expect(await page.locator('body').innerText()).not.toMatch(/Application error: a client-side exception/i);
  });

  test('TC-TP-V3-015: Invalid Termination Policy ID (/999999 -> HTTP 404) & Mid-session HTTP 401 expiry degrade gracefully without crashing [Checklist Cat 6 & 7]', async ({ page }) => {
    await setupOffboardingMockRoutes(page);
    await mockTerminationPolicyApis(page, { detailStatus: 404 });
    await assertInvalidDetailIdResilience(page, '/offboarding/termination-policy/999999?company_id=1');

    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await openTpList(page);
    await assertMidSession401Resilience(page, `**${API_BASE}/fetch/**`, async () => {
      const searchInput = page.locator('input[placeholder*="period name" i], input.table-search-input').first();
      await searchInput.fill('ExpiredSession');
    });
  });

  test('TC-TP-V3-016: Security & Boundary Inputs — XSS payload, Bengali Unicode, quotes & long description submit safely with zero script injection [Checklist Cat 4 & 6]', async ({ page }) => {
    const { hits } = await openTpList(page);

    await clickOffboardingToolbarButton(page, /^Create(\s+Termination)?\s+Policy$/i);
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });

    await getFieldByLabel(modal, 'Notice Period Name').locator('input').first().fill(`O'Connor — অব্যাহতি`);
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
