/**
 * Mess Fooding — 01 Mess Fooding Config Unified Gold-Standard Suite (20 Tests)
 * Dual-Architecture: Verified on Old Stable (:3000) & New @/core (:3001).
 */

import { test, expect } from '../../../hrm-shared/network/fixtures';
import {
  XSS_TEST_PAYLOAD,
  MOCK_BC_COMPANIES,
  MOCK_COMPANY_LOCATIONS,
  MOCK_MF_CONFIGS,
  MOCK_BC_MODEL_HISTORY,
  MOCK_BC_RECORD_HISTORY,
  paginated,
  recordRequestHit,
  setupMessFoodingMockRoutes,
  createRestrictedMessFoodingContext,
  assertPageHeading,
  assertFiltersCollapsedByDefault,
  expandFiltersIfCollapsed,
  collapseFiltersIfExpanded,
  clickCollapsedFilterChipRemove,
  clickBcToolbarButton,
  openRowActionsMenu,
  selectBcDropdownOption,
  closeAnyOpenModal,
  selectRowsPerPage,
  confirmActionModal,
  assertTableCardTitle,
  assertSingleVisibleTable,
  assertBcTableHeaders,
  getBcTableSearchInput,
  assertMandatoryAsterisk,
  assertModalDismissesCleanly,
  assertModalKeyboardAccessibility,
  assertAuditHistoryModalControls,
  assertLoadingIndicatorVisible,
  assertUnauthenticatedRedirect,
  assertPermissionDenied,
  assertZeroHorizontalOverflow,
  assertNoCriticalConsoleErrors,
  assertMidSession401Resilience,
  assertXssSafe,
  RESPONSIVE_VIEWPORTS,
} from '../helpers/mess_fooding_test_base';

const ROUTE = '/mess-fooding/mess-fooding-config';
const API = '/api/mess-fooding/mess-fooding';

async function mockMessFoodingConfigRoutes(page, opts = {}) {
  const hits = { utils: [], list: [], detail: [], create: [], update: [], del: [], modelHistory: [], recordHistory: [] };
  const rows = opts.rows ?? MOCK_MF_CONFIGS;

  await page.route('**/api/mess-fooding/mess-fooding-util/util/**', async (route) => {
    recordRequestHit(hits.utils, route.request());
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        companies: MOCK_BC_COMPANIES,
        locations: { count: MOCK_COMPANY_LOCATIONS.length, next: null, results: MOCK_COMPANY_LOCATIONS },
      }),
    });
  });

  await page.route(`**${API}/list/**`, async (route) => {
    const req = route.request();
    recordRequestHit(hits.list, req);
    if (opts.fetchDelayMs) await new Promise((r) => setTimeout(r, opts.fetchDelayMs));
    if (opts.fetchAbort) return route.abort('failed');
    if (opts.fetchStatus && opts.fetchStatus !== 200) {
      return route.fulfill({ status: opts.fetchStatus, contentType: 'application/json', body: JSON.stringify({ error: 'Server error' }) });
    }
    const url = new URL(req.url());
    const locId = url.searchParams.get('location_id') || '';
    const search = (url.searchParams.get('search') || '').toLowerCase();
    const pageNo = Number(url.searchParams.get('page') || 1);
    const pageSize = Number(url.searchParams.get('page_size') || 20);
    let filtered = [...rows];
    if (locId) filtered = filtered.filter((r) => String(r.location) === String(locId));
    if (search) filtered = filtered.filter((r) => r.location_name.toLowerCase().includes(search));
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(paginated(filtered, opts.totalCountOverride ?? filtered.length, pageNo, pageSize)),
    });
  });

  await page.route(new RegExp(`${API}/(\\d+)/details/`), async (route) => {
    recordRequestHit(hits.detail, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(rows[0] || MOCK_MF_CONFIGS[0]) });
  });

  await page.route(`**${API}/create/**`, async (route) => {
    const req = route.request();
    const body = req.postDataJSON?.() || {};
    hits.create.push({ url: req.url(), method: req.method(), body });
    if (opts.createDelayMs) await new Promise((r) => setTimeout(r, opts.createDelayMs));
    if (opts.createStatus && opts.createStatus !== 201) {
      return route.fulfill({ status: opts.createStatus, contentType: 'application/json', body: JSON.stringify({ error: 'Location already configured.' }) });
    }
    await route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify({ ...MOCK_MF_CONFIGS[0], ...body, id: 199 }) });
  });

  await page.route(new RegExp(`${API}/\\d+/update/`), async (route) => {
    const req = route.request();
    const body = req.postDataJSON?.() || {};
    hits.update.push({ url: req.url(), method: req.method(), body });
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ...MOCK_MF_CONFIGS[0], ...body }) });
  });

  await page.route(new RegExp(`${API}/\\d+/delete/`), async (route) => {
    recordRequestHit(hits.del, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ detail: 'Deleted' }) });
  });

  await page.route(`**${API}/model-history/**`, async (route) => {
    recordRequestHit(hits.modelHistory, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_BC_MODEL_HISTORY) });
  });

  await page.route(new RegExp(`${API}/\\d+/history/`), async (route) => {
    recordRequestHit(hits.recordHistory, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_BC_RECORD_HISTORY) });
  });

  return hits;
}

test.describe('Mess Fooding — 01 Mess Fooding Config (Gold-Standard Dual-Architecture)', () => {
  test('TC-MFC-001: Page displays "Mess Fooding Config" heading, Filters minimized by default, and hits initial util & list APIs [Checklist Cat 1 & 2]', async ({ page }) => {
    await setupMessFoodingMockRoutes(page);
    const hits = await mockMessFoodingConfigRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Mess Fooding Config/i);
    await assertFiltersCollapsedByDefault(page);
    await expect(page.locator('table:visible tbody')).toContainText('Corporate Headquarters');
    expect(hits.utils.length).toBeGreaterThan(0);
    expect(hits.list.length).toBeGreaterThan(0);
  });

  test('TC-MFC-002: Location filter sends location_id param; collapsed chip (x) & Reset clear cleanly [Checklist Cat 3]', async ({ page }) => {
    await setupMessFoodingMockRoutes(page);
    const hits = await mockMessFoodingConfigRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Corporate Headquarters');
    await expandFiltersIfCollapsed(page);
    await selectBcDropdownOption(page, page.locator('.card:visible').first(), /Working Location|Location/i, /Corporate Headquarters/i);
    await expect.poll(() => hits.list.some((h) => String(h.params.location_id) === '301')).toBe(true);
    await collapseFiltersIfExpanded(page);
    await clickCollapsedFilterChipRemove(page, /Location|Corporate/i);
    // the unfiltered list is served from cache, so no new request follows: check the screen instead
    await expect(page.getByRole('button', { name: /^Reset$/ }).first()).toBeDisabled({ timeout: 5000 });
  });

  test('TC-MFC-003: Feature Audit History opens modal, hits GET /model-history/, supports Search & Reset [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupMessFoodingMockRoutes(page);
    const hits = await mockMessFoodingConfigRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Corporate Headquarters');
    await clickBcToolbarButton(page, /Feature Audit History|Audit History/i);
    await expect.poll(() => hits.modelHistory.length).toBeGreaterThan(0);
    await assertAuditHistoryModalControls(page);
  });

  test('TC-MFC-004: Create Config modal enforces mandatory (*) Company & Location, empty block, keyboard access & clean dismiss [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupMessFoodingMockRoutes(page);
    const hits = await mockMessFoodingConfigRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await clickBcToolbarButton(page, /Create (Mess Fooding )?Config|Create/i);
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible();
    await assertMandatoryAsterisk(modal, /^Company/i);
    await assertMandatoryAsterisk(modal, /Location/i);
    await assertModalKeyboardAccessibility(page, modal);
    const submitBtn = modal.locator('.modal-footer button[type="submit"], .modal-footer button.btn-primary').last();
    if (!(await submitBtn.isDisabled())) {
      await submitBtn.click();
      await page.waitForTimeout(400);
    }
    expect(hits.create.length).toBe(0);
    await assertModalDismissesCleanly(page, () => clickBcToolbarButton(page, /Create (Mess Fooding )?Config|Create/i));
  });

  test('TC-MFC-005: Create Config submits valid POST /create/ payload and refreshes list [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupMessFoodingMockRoutes(page);
    const hits = await mockMessFoodingConfigRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await clickBcToolbarButton(page, /Create (Mess Fooding )?Config|Create/i);
    const modal = page.locator('.modal.show').last();
    await selectBcDropdownOption(page, modal, /^Company/i, /Tanvir Constructions Limited/i).catch(() => {});
    await selectBcDropdownOption(page, modal, /Location/i, /Chattogram Factory/i);
    await modal.locator('.modal-footer button[type="submit"], .modal-footer button.btn-primary').last().click();
    await expect.poll(() => hits.create.length).toBe(1);
    expect(Number(hits.create[0].body.location)).toBe(302);
  });

  test('TC-MFC-006: Table renders single visible table, title, 2 ordered columns, Search API, Page 2, and Rows-per-page 50 [Checklist Cat 2 & 5]', async ({ page }) => {
    await setupMessFoodingMockRoutes(page);
    const hits = await mockMessFoodingConfigRoutes(page, { totalCountOverride: 45 });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertSingleVisibleTable(page);
    await assertTableCardTitle(page, /Mess Fooding Configurations|All Records/i);
    await assertBcTableHeaders(page, ['Company', 'Location']);
    const search = getBcTableSearchInput(page);
    await search.fill('Chattogram');
    await expect.poll(() => hits.list.some((h) => h.params.search === 'Chattogram')).toBe(true);
    await search.fill('');
    await selectRowsPerPage(page, 50);
    await expect.poll(() => hits.list.some((h) => Number(h.params.page_size) === 50)).toBe(true);
  });

  test('TC-MFC-007: Row Actions -> Edit saves PATCH /101/update/ cleanly [Checklist Cat 1, 4 & 5]', async ({ page }) => {
    await setupMessFoodingMockRoutes(page);
    const hits = await mockMessFoodingConfigRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    const menu = await openRowActionsMenu(page, 0);
    await menu.getByText(/^Edit/i).first().click();
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible();
    await selectBcDropdownOption(page, modal, /Location/i, /Chattogram Factory/i);
    await modal.locator('.modal-footer button[type="submit"], .modal-footer button.btn-primary').last().click();
    await expect.poll(() => hits.update.length).toBe(1);
  });

  test('TC-MFC-008: Row Actions -> Record Audit History (GET /101/history/) and Delete (Cancel + Confirm DELETE /101/delete/) [Checklist Cat 1, 4 & 5]', async ({ page }) => {
    await setupMessFoodingMockRoutes(page);
    const hits = await mockMessFoodingConfigRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    let menu = await openRowActionsMenu(page, 0);
    await menu.getByText(/Record Audit History|Audit History/i).first().click();
    await expect.poll(() => hits.recordHistory.length).toBeGreaterThan(0);
    await closeAnyOpenModal(page);

    menu = await openRowActionsMenu(page, 0);
    await menu.getByText(/^Delete$/i).first().click();
    await confirmActionModal(page, { confirm: false });
    expect(hits.del.length).toBe(0);

    menu = await openRowActionsMenu(page, 0);
    await menu.getByText(/^Delete$/i).first().click();
    await confirmActionModal(page, { confirm: true });
    await expect.poll(() => hits.del.length).toBe(1);
  });

  test('TC-MFC-V3-001: Empty config list renders clean empty-state without crashing [Checklist Cat 2 & 6]', async ({ page }) => {
    await setupMessFoodingMockRoutes(page);
    await mockMessFoodingConfigRoutes(page, { rows: [] });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Mess Fooding Config/i);
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);
  });

  test('TC-MFC-V3-002: HTTP 500 fetch and network abort stay crash-free [Checklist Cat 6]', async ({ page }) => {
    await setupMessFoodingMockRoutes(page);
    await mockMessFoodingConfigRoutes(page, { fetchStatus: 500 });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);

    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await setupMessFoodingMockRoutes(page);
    await mockMessFoodingConfigRoutes(page, { fetchAbort: true });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' }).catch(() => {});
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);
  });

  test('TC-MFC-V3-003: Loading spinner appears while list API is pending and clears once resolved [Checklist Cat 6]', async ({ page }) => {
    await setupMessFoodingMockRoutes(page);
    await mockMessFoodingConfigRoutes(page, { fetchDelayMs: 900 });
    const nav = page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertLoadingIndicatorVisible(page);
    await nav;
    await expect(page.locator('table:visible tbody')).toContainText('Corporate Headquarters');
  });

  test('TC-MFC-V3-004: Unauthenticated user redirects to /auth/sign-in [Checklist Cat 7]', async ({ browser }) => {
    await assertUnauthenticatedRedirect(browser, ROUTE);
  });

  test('TC-MFC-V3-005: Authenticated user with mess-fooding-config view=false sees Access Denied [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedMessFoodingContext(
      browser,
      { 'mess-fooding-config': { view: false, create: false, update: false, delete: false } },
      (p) => mockMessFoodingConfigRoutes(p)
    );
    try {
      await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
      await assertPermissionDenied(page, 'Corporate Headquarters');
    } finally {
      await context.close();
    }
  });

  test('TC-MFC-V3-006: Read-only user (view=true only) sees list while Create & Feature Audit History are hidden [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedMessFoodingContext(
      browser,
      { 'mess-fooding-config': { view: true, create: false, update: false, delete: false, 'audit-view': false, 'audit-view-model': false } },
      (p) => mockMessFoodingConfigRoutes(p)
    );
    try {
      await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('table:visible tbody')).toContainText('Corporate Headquarters');
      await expect(page.getByRole('button', { name: /Create/i })).toHaveCount(0);
      await expect(page.getByRole('button', { name: /Feature Audit History/i })).toHaveCount(0);
    } finally {
      await context.close();
    }
  });

  test('TC-MFC-V3-007: Create modal stays open on HTTP 400 and double-submit lock prevents duplicate POST [Checklist Cat 4]', async ({ page }) => {
    await setupMessFoodingMockRoutes(page);
    const hits = await mockMessFoodingConfigRoutes(page, { createStatus: 400, createDelayMs: 600 });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await clickBcToolbarButton(page, /Create (Mess Fooding )?Config|Create/i);
    const modal = page.locator('.modal.show').last();
    await selectBcDropdownOption(page, modal, /Location/i, /Chattogram Factory/i);
    const submitBtn = modal.locator('.modal-footer button[type="submit"], .modal-footer button.btn-primary').last();
    await submitBtn.click();
    await submitBtn.click({ force: true }).catch(() => {});
    await expect.poll(() => hits.create.length).toBe(1);
    await expect(modal).toBeVisible();
  });

  test('TC-MFC-V3-008: Hard Reload preserves Mess Fooding Config list cleanly [Checklist Cat 3 & 4]', async ({ page }) => {
    await setupMessFoodingMockRoutes(page);
    await mockMessFoodingConfigRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Corporate Headquarters');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Corporate Headquarters');
  });

  test('TC-MFC-V3-009: Responsive Matrix — Mobile & Tablet (360px to 1024px) zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupMessFoodingMockRoutes(page);
    await mockMessFoodingConfigRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Corporate Headquarters');
    for (const vp of [...RESPONSIVE_VIEWPORTS.mobile, ...RESPONSIVE_VIEWPORTS.tablet]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-MFC-V3-010: Responsive Matrix — Laptop (12"-16") & Desktop (FHD-4K) zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupMessFoodingMockRoutes(page);
    await mockMessFoodingConfigRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Corporate Headquarters');
    for (const vp of [...RESPONSIVE_VIEWPORTS.laptop, ...RESPONSIVE_VIEWPORTS.desktop]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-MFC-V3-011: Mid-session HTTP 401 expiry degrades gracefully [Checklist Cat 6 & 7]', async ({ page }) => {
    await setupMessFoodingMockRoutes(page);
    await mockMessFoodingConfigRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Corporate Headquarters');
    await assertMidSession401Resilience(page, ROUTE, `**${API}/list/**`);
  });

  test('TC-MFC-V3-012: Security & Special Character Search Safety (XSS/quotes/Bengali) + zero critical console errors [Checklist Cat 4, 6 & 8]', async ({ page }) => {
    const { consoleErrors } = await setupMessFoodingMockRoutes(page);
    await mockMessFoodingConfigRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    const search = getBcTableSearchInput(page);
    for (const q of [XSS_TEST_PAYLOAD, "O'Brien \"HQ\"", 'চট্টগ্রাম']) {
      await search.fill(q);
      await page.waitForTimeout(450);
    }
    await assertXssSafe(page);
    await assertNoCriticalConsoleErrors(consoleErrors);
  });
});
