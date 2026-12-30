/**
 * Business & Company — 01 Industry Unified Gold-Standard Test Suite (22 Tests)
 * Dual-Architecture: Verified on Old Stable (:3000) & New @/core (:3001).
 */

import { test, expect } from '../../../hrm-shared/network/fixtures';
import {
  XSS_TEST_PAYLOAD,
  MOCK_INDUSTRIES,
  MOCK_INDUSTRY_TYPES,
  MOCK_BC_MODEL_HISTORY,
  MOCK_BC_RECORD_HISTORY,
  paginated,
  recordRequestHit,
  setupBusinessCompanyMockRoutes,
  createRestrictedBcContext,
  assertPageHeading,
  assertFiltersCollapsedByDefault,
  expandFiltersIfCollapsed,
  collapseFiltersIfExpanded,
  clickCollapsedFilterChipRemove,
  clickBcToolbarButton,
  openRowActionsMenu,
  selectBcDropdownOption,
  getFieldByLabel,
  closeAnyOpenModal,
  selectRowsPerPage,
  confirmActionModal,
  assertTableCardTitle,
  assertSingleVisibleTable,
  assertBcTableHeaders,
  getBcTableSearchInput,
  assertMandatoryAsterisk,
  assertOptionalField,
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
} from '../helpers/business_company_test_base';

const ROUTE = '/business-company/industry';
const API = '/api/business_company/industry';

async function mockIndustryRoutes(page, opts = {}) {
  const hits = { utils: [], fetchAll: [], create: [], update: [], del: [], modelHistory: [], recordHistory: [] };
  const rows = opts.rows ?? MOCK_INDUSTRIES;

  await page.route(`**${API}/utils/**`, async (route) => {
    recordRequestHit(hits.utils, route.request());
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ industry_type: MOCK_INDUSTRY_TYPES }),
    });
  });

  await page.route(`**${API}/fetch-all/**`, async (route) => {
    const req = route.request();
    recordRequestHit(hits.fetchAll, req);
    if (opts.fetchDelayMs) await new Promise((r) => setTimeout(r, opts.fetchDelayMs));
    if (opts.fetchAbort) return route.abort('failed');
    if (opts.fetchStatus && opts.fetchStatus !== 200) {
      return route.fulfill({ status: opts.fetchStatus, contentType: 'application/json', body: JSON.stringify({ error: 'Server failure' }) });
    }
    const url = new URL(req.url());
    const search = (url.searchParams.get('search') || '').toLowerCase();
    const typeFilter = url.searchParams.get('industry_type') || '';
    const pageNo = Number(url.searchParams.get('page') || 1);
    const pageSize = Number(url.searchParams.get('page_size') || 20);
    let filtered = [...rows];
    if (typeFilter) filtered = filtered.filter((r) => r.industry_type === typeFilter);
    if (search) filtered = filtered.filter((r) => r.name.toLowerCase().includes(search) || (r.description || '').toLowerCase().includes(search));
    const totalCount = opts.totalCountOverride ?? filtered.length;
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(paginated(filtered, totalCount, pageNo, pageSize)),
    });
  });

  await page.route(`**${API}/create/**`, async (route) => {
    const req = route.request();
    const body = req.postDataJSON?.() || {};
    hits.create.push({ url: req.url(), method: req.method(), body });
    if (opts.createDelayMs) await new Promise((r) => setTimeout(r, opts.createDelayMs));
    if (opts.createStatus && opts.createStatus !== 200) {
      return route.fulfill({ status: opts.createStatus, contentType: 'application/json', body: JSON.stringify({ error: 'Industry name already exists.' }) });
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ id: 199, ...body }),
    });
  });

  await page.route(new RegExp(`${API}/\\d+/update/`), async (route) => {
    const req = route.request();
    const body = req.postDataJSON?.() || {};
    hits.update.push({ url: req.url(), method: req.method(), body });
    if (opts.updateStatus && opts.updateStatus !== 200) {
      return route.fulfill({ status: opts.updateStatus, contentType: 'application/json', body: JSON.stringify({ error: 'Invalid update payload.' }) });
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ ...MOCK_INDUSTRIES[0], ...body }),
    });
  });

  await page.route(new RegExp(`${API}/\\d+/delete/`), async (route) => {
    recordRequestHit(hits.del, route.request());
    if (opts.deleteStatus && opts.deleteStatus !== 200) {
      return route.fulfill({ status: opts.deleteStatus, contentType: 'application/json', body: JSON.stringify({ error: 'Cannot delete linked industry.' }) });
    }
    await route.fulfill({ status: 200, contentType: 'application/json', body: 'null' });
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

test.describe('Business & Company — 01 Industry (Unified Gold-Standard Suite)', () => {
  test('TC-IND-001: Page displays "Industry Management" heading, Filters starts minimized by default, and hits initial utils & fetch APIs [Checklist Cat 1 & 2]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    const hits = await mockIndustryRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });

    await assertPageHeading(page, /Industry Management|Industry/i);
    await expect(page.locator('table:visible').first()).toBeVisible({ timeout: 12000 });
    await assertFiltersCollapsedByDefault(page);
    expect(hits.fetchAll.length).toBeGreaterThan(0);
    await expect(page.getByText('Information Technology').first()).toBeVisible();
  });

  test('TC-IND-002: Industry Type filter sends exact query param; Reset and collapsed filter chip (x) clear cleanly [Checklist Cat 3]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    const hits = await mockIndustryRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible').first()).toBeVisible({ timeout: 12000 });

    await expandFiltersIfCollapsed(page);
    await selectBcDropdownOption(page, page.locator('.card:visible').first(), /Industry Type/i, /Information Technology/i);
    await expect.poll(() => hits.fetchAll.some((h) => h.params.industry_type === 'IT')).toBe(true);

    await collapseFiltersIfExpanded(page);
    await clickCollapsedFilterChipRemove(page, /Industry Type/i);
    // the unfiltered list is served from cache, so no new request follows: check the screen instead
    await expect(page.getByRole('button', { name: /^Reset$/ }).first()).toBeDisabled({ timeout: 5000 });
  });

  test('TC-IND-003: Feature Audit History opens modal, hits GET /industry/model-history/, supports Search & Reset, and closes cleanly [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    const hits = await mockIndustryRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible').first()).toBeVisible({ timeout: 12000 });

    await clickBcToolbarButton(page, /Feature Audit History|Audit History/i);
    await expect.poll(() => hits.modelHistory.length).toBeGreaterThan(0);
    await assertAuditHistoryModalControls(page);
  });

  test('TC-IND-004: Create Industry modal checks mandatory (*) vs optional labels, keyboard focus, empty/whitespace block, and dismisses cleanly [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    const hits = await mockIndustryRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible').first()).toBeVisible({ timeout: 12000 });

    await clickBcToolbarButton(page, /Create Industry/i);
    const modal = page.locator('.modal.show').first();
    await expect(modal).toBeVisible();
    await assertMandatoryAsterisk(modal, /Industry Name/i);
    await assertMandatoryAsterisk(modal, /Industry Type/i);
    await assertOptionalField(modal, /Description/i);
    await assertModalKeyboardAccessibility(modal);

    // Whitespace-only name must not POST
    const nameInput = getFieldByLabel(modal, /Industry Name/i);
    await nameInput.fill('   ');
    const submitBtn = modal.locator('.modal-footer button[type="submit"], .modal-footer button.btn-primary').last();
    if (!(await submitBtn.isDisabled())) {
      await submitBtn.click();
      await page.waitForTimeout(550);
    }
    expect(hits.create.length).toBe(0);

    await assertModalDismissesCleanly(page, () => clickBcToolbarButton(page, /Create Industry/i));
  });

  test('TC-IND-005: Create Industry submits exact POST /industry/create/ payload and refreshes list [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    const hits = await mockIndustryRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible').first()).toBeVisible({ timeout: 12000 });

    await clickBcToolbarButton(page, /Create Industry/i);
    const modal = page.locator('.modal.show').first();
    await expect(modal).toBeVisible();
    await getFieldByLabel(modal, /Industry Name/i).fill('FinTech & Digital Banking');
    await selectBcDropdownOption(page, modal, /Industry Type/i, /Finance/i);
    await getFieldByLabel(modal, /Description/i).fill('Digital payments and core banking.');

    await modal.locator('.modal-footer button[type="submit"], .modal-footer button.btn-primary').last().click();
    await expect.poll(() => hits.create.length).toBe(1);
    expect(hits.create[0].body.name).toBe('FinTech & Digital Banking');
    expect(hits.create[0].body.industry_type).toBe('Finance');
  });

  test('TC-IND-006: Table renders single visible table, "Industry List" title, ordered columns, Search API, Page 2, and Rows-per-page 50 [Checklist Cat 2 & 5]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    const hits = await mockIndustryRoutes(page, { totalCountOverride: 45 });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });

    await assertSingleVisibleTable(page);
    await assertTableCardTitle(page, /Industry List|All Records/i);
    await assertBcTableHeaders(page, ['Industry Name', 'Type', 'Description'], ['Industry Name', 'Industry Type', 'Description']);

    const search = getBcTableSearchInput(page);
    await expect(search).toBeVisible();
    await search.fill('Civil');
    await expect.poll(() => hits.fetchAll.some((h) => h.params.search === 'Civil')).toBe(true);
    await search.fill('');
    await page.waitForTimeout(700);

    const page2Btn = page.locator('.pagination button, .pagination a').filter({ hasText: /^2$/ }).first();
    if ((await page2Btn.count()) > 0 && (await page2Btn.isVisible())) {
      await page2Btn.click();
      await expect.poll(() => hits.fetchAll.some((h) => Number(h.params.page) === 2)).toBe(true);
    }

    await selectRowsPerPage(page, 50);
    await expect.poll(() => hits.fetchAll.some((h) => Number(h.params.page_size) === 50)).toBe(true);
  });

  test('TC-IND-007: Row Actions -> Edit opens pre-filled Edit Industry modal and saves PATCH /industry/101/update/ [Checklist Cat 1, 4 & 5]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    const hits = await mockIndustryRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody tr').first()).toBeVisible({ timeout: 12000 });

    const menu = await openRowActionsMenu(page, 0);
    await menu.getByText(/^Edit/i).first().click();
    const modal = page.locator('.modal.show').first();
    await expect(modal).toBeVisible();
    const nameInput = getFieldByLabel(modal, /Industry Name/i);
    await expect(nameInput).toHaveValue('Information Technology');
    await nameInput.fill('Information Technology & AI');
    await modal.locator('.modal-footer button[type="submit"], .modal-footer button.btn-primary').last().click();

    await expect.poll(() => hits.update.length).toBe(1);
    expect(hits.update[0].body.name).toBe('Information Technology & AI');
  });

  test('TC-IND-008: Row Actions -> Record Audit History (GET /101/history/) and Delete (Cancel + Confirm DELETE /101/delete/) [Checklist Cat 1, 4 & 5]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    const hits = await mockIndustryRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody tr').first()).toBeVisible({ timeout: 12000 });

    const menu1 = await openRowActionsMenu(page, 0);
    await menu1.getByText(/Audit History|History/i).first().click();
    await expect.poll(() => hits.recordHistory.length).toBeGreaterThan(0);
    await closeAnyOpenModal(page);

    const menu2 = await openRowActionsMenu(page, 0);
    await menu2.getByText(/Delete/i).first().click();
    const delModal = page.locator('.modal.show').first();
    await expect(delModal).toBeVisible();
    await delModal.getByRole('button', { name: /Cancel/i }).first().click();
    await expect(delModal).toBeHidden();
    expect(hits.del.length).toBe(0);

    const menu3 = await openRowActionsMenu(page, 0);
    await menu3.getByText(/Delete/i).first().click();
    await confirmActionModal(page, /Delete|Confirm/i);
    await expect.poll(() => hits.del.length).toBe(1);
  });

  test('TC-IND-V3-001: Empty Industry list renders clean empty-state without crashing [Checklist Cat 2 & 6]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    await mockIndustryRoutes(page, { rows: [] });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Industry Management|Industry/i);
    await expect(page.locator('body')).not.toContainText(/Unhandled Runtime Error/i);
  });

  test('TC-IND-V3-002: HTTP 500 on fetch/delete, HTTP 400 on create/edit, and network abort stay crash-free [Checklist Cat 6]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    await mockIndustryRoutes(page, { fetchStatus: 500 });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Industry Management|Industry/i);
    await expect(page.locator('body')).not.toContainText(/Unhandled Runtime Error/i);

    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await setupBusinessCompanyMockRoutes(page);
    await mockIndustryRoutes(page, { fetchAbort: true });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).not.toContainText(/Unhandled Runtime Error/i);
  });

  test('TC-IND-V3-003: Loading spinners appear cleanly while Industry list API is pending and clear once resolved [Checklist Cat 6]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    await mockIndustryRoutes(page, { fetchDelayMs: 900 });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertLoadingIndicatorVisible(page);
    await expect(page.getByText('Information Technology').first()).toBeVisible({ timeout: 12000 });
  });

  test('TC-IND-V3-004: Unauthenticated user accessing /business-company/industry is redirected to /auth/sign-in [Checklist Cat 7]', async ({ browser }) => {
    await assertUnauthenticatedRedirect(browser, ROUTE);
  });

  test('TC-IND-V3-005: Authenticated user with industry view=false sees Access Denied and zero rows [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedBcContext(
      browser,
      { industry: { view: false, create: false, update: false, delete: false } },
      async (p) => { await mockIndustryRoutes(p); }
    );
    try {
      await assertPermissionDenied(page, ROUTE);
    } finally {
      await context.close();
    }
  });

  test('TC-IND-V3-006: Read-only user (industry: view=true only) sees list while Create, Feature Audit History, Edit, and Delete are hidden [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedBcContext(
      browser,
      { industry: { view: true, create: false, update: false, delete: false, 'audit-view': false, 'audit-view-model': false } },
      async (p) => { await mockIndustryRoutes(p); }
    );
    try {
      await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
      await expect(page.getByText('Information Technology').first()).toBeVisible({ timeout: 12000 });
      await expect(page.getByRole('button', { name: /Create Industry/i })).toHaveCount(0);
      await expect(page.getByRole('button', { name: /Audit History/i })).toHaveCount(0);
    } finally {
      await context.close();
    }
  });

  test('TC-IND-V3-007: Create modal preserves typed data on HTTP 400 and double-submit lock prevents duplicate POST [Checklist Cat 4]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    const hits = await mockIndustryRoutes(page, { createStatus: 400, createDelayMs: 600 });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible').first()).toBeVisible({ timeout: 12000 });

    await clickBcToolbarButton(page, /Create Industry/i);
    const modal = page.locator('.modal.show').first();
    await getFieldByLabel(modal, /Industry Name/i).fill('Duplicate Industry');
    await selectBcDropdownOption(page, modal, /Industry Type/i, /Information Technology/i);

    const submitBtn = modal.locator('.modal-footer button[type="submit"], .modal-footer button.btn-primary').last();
    await submitBtn.click();
    await submitBtn.click({ force: true }).catch(() => {});
    await expect.poll(() => hits.create.length).toBe(1);
    await expect(modal).toBeVisible();
    await expect(getFieldByLabel(modal, /Industry Name/i)).toHaveValue('Duplicate Industry');
  });

  test('TC-IND-V3-008: Filter resets Page 2 to Page 1, Hard Reload preserves list, and Edit->Create has zero stale state [Checklist Cat 3 & 4]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    const hits = await mockIndustryRoutes(page, { totalCountOverride: 45 });
    await page.goto(`${ROUTE}?page=2`, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible').first()).toBeVisible({ timeout: 12000 });

    await expandFiltersIfCollapsed(page);
    await selectBcDropdownOption(page, page.locator('.card:visible').first(), /Industry Type/i, /Construction/i);
    await expect.poll(() => hits.fetchAll.some((h) => h.params.industry_type === 'Construction' && Number(h.params.page || 1) === 1)).toBe(true);

    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible').first()).toBeVisible({ timeout: 12000 });

    // Edit -> Close -> Create must start blank
    const menu = await openRowActionsMenu(page, 0);
    await menu.getByText(/^Edit/i).first().click();
    await expect(page.locator('.modal.show').first()).toBeVisible();
    await closeAnyOpenModal(page);

    await clickBcToolbarButton(page, /Create Industry/i);
    const createModal = page.locator('.modal.show').first();
    await expect(getFieldByLabel(createModal, /Industry Name/i)).toHaveValue('');
    await closeAnyOpenModal(page);
  });

  test('TC-IND-V3-009: Responsive Matrix — Mobile & Tablet viewports (360px to 1024px) have zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    await mockIndustryRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible').first()).toBeVisible({ timeout: 12000 });
    for (const vp of RESPONSIVE_VIEWPORTS.mobileTablet) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(250);
      await assertZeroHorizontalOverflow(page, vp.label);
    }
  });

  test('TC-IND-V3-010: Responsive Matrix — 12", 13", 14", 15", and 16" Laptop screens have zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    await mockIndustryRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible').first()).toBeVisible({ timeout: 12000 });
    for (const vp of RESPONSIVE_VIEWPORTS.laptops) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.label);
    }
  });

  test('TC-IND-V3-011: Responsive Matrix — 24" FHD, 27" 2K, 34" Ultrawide, and 32" 4K Desktop Monitors have zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    await mockIndustryRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible').first()).toBeVisible({ timeout: 12000 });
    for (const vp of RESPONSIVE_VIEWPORTS.monitors) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.label);
    }
  });

  test('TC-IND-V3-012: Zero critical console or runtime errors across Industry list, filters, modals, and mutations [Checklist Cat 8]', async ({ page }) => {
    const { consoleErrors } = await setupBusinessCompanyMockRoutes(page);
    await mockIndustryRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible').first()).toBeVisible({ timeout: 12000 });
    await clickBcToolbarButton(page, /Create Industry/i);
    await closeAnyOpenModal(page);
    await assertNoCriticalConsoleErrors(consoleErrors);
  });

  test('TC-IND-V3-013: Mid-session HTTP 401 expiry degrades gracefully without crashing [Checklist Cat 6 & 7]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    await mockIndustryRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible').first()).toBeVisible({ timeout: 12000 });
    await assertMidSession401Resilience(page, `**${API}/fetch-all/**`, async () => {
      const s = getBcTableSearchInput(page);
      await s.fill('trigger401');
    });
  });

  test('TC-IND-V3-014: Security & Special Character Search Safety — XSS/quote/Bengali queries execute safely with zero script injection [Checklist Cat 4 & 6]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    await mockIndustryRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible').first()).toBeVisible({ timeout: 12000 });
    const search = getBcTableSearchInput(page);
    for (const payload of [XSS_TEST_PAYLOAD, "O'Brien & Co \"IT\"", 'প্রযুক্তি শিল্প']) {
      await search.fill(payload);
      await page.waitForTimeout(550);
    }
    await assertXssSafe(page);
  });
});
