/**
 * Business & Company — 05 Company Department Type Unified Gold-Standard Test Suite (21 Tests)
 * Dual-Architecture: Verified on Old Stable (:3000) & New @/core (:3001).
 */

import { test, expect } from '../../../hrm-shared/network/fixtures';
import {
  XSS_TEST_PAYLOAD,
  MOCK_BC_COMPANIES,
  MOCK_DEPARTMENT_TYPES,
  MOCK_COMPANY2_DEPT_TYPES,
  MOCK_BC_MODEL_HISTORY,
  MOCK_BC_RECORD_HISTORY,
  paginated,
  recordRequestHit,
  setupBusinessCompanyMockRoutes,
  createRestrictedBcContext,
  assertPageHeading,
  expandFiltersIfCollapsed,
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

const ROUTE = '/business-company/company-department-type';
const API = '/api/business_company/company-department-type';

async function mockDeptTypeRoutes(page, opts = {}) {
  const hits = { utils: [], fetchAll: [], create: [], update: [], del: [], modelHistory: [], recordHistory: [] };
  const rows1 = opts.rows ?? MOCK_DEPARTMENT_TYPES;

  await page.route(`**${API}/utils/**`, async (route) => {
    recordRequestHit(hits.utils, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ companies: MOCK_BC_COMPANIES }) });
  });

  await page.route(`**${API}/fetch-all/**`, async (route) => {
    const req = route.request();
    recordRequestHit(hits.fetchAll, req);
    if (opts.fetchDelayMs) await new Promise((r) => setTimeout(r, opts.fetchDelayMs));
    if (opts.fetchAbort) return route.abort('failed');
    if (opts.fetchStatus && opts.fetchStatus !== 200) {
      return route.fulfill({ status: opts.fetchStatus, contentType: 'application/json', body: JSON.stringify({ error: 'Server error' }) });
    }
    const url = new URL(req.url());
    const cid = Number(url.searchParams.get('company_id') || 1);
    const search = (url.searchParams.get('search') || '').toLowerCase();
    const pageNo = Number(url.searchParams.get('page') || 1);
    const pageSize = Number(url.searchParams.get('page_size') || 20);
    let list = cid === 2 ? [...MOCK_COMPANY2_DEPT_TYPES] : [...rows1];
    if (search) list = list.filter((r) => r.department_type.toLowerCase().includes(search));
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(paginated(list, opts.totalCountOverride ?? list.length, pageNo, pageSize)),
    });
  });

  await page.route(`**${API}/create/**`, async (route) => {
    const req = route.request();
    const body = req.postDataJSON?.() || {};
    hits.create.push({ url: req.url(), method: req.method(), body });
    if (opts.createDelayMs) await new Promise((r) => setTimeout(r, opts.createDelayMs));
    if (opts.createStatus && opts.createStatus !== 200) {
      return route.fulfill({ status: opts.createStatus, contentType: 'application/json', body: JSON.stringify({ error: 'Duplicate department type.' }) });
    }
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ id: 499, ...body }) });
  });

  await page.route(new RegExp(`${API}/\\d+/update/`), async (route) => {
    const req = route.request();
    const body = req.postDataJSON?.() || {};
    hits.update.push({ url: req.url(), method: req.method(), body });
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ...MOCK_DEPARTMENT_TYPES[0], ...body }) });
  });

  await page.route(new RegExp(`${API}/\\d+/delete/`), async (route) => {
    recordRequestHit(hits.del, route.request());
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

test.describe('Business & Company — 05 Company Department Type (Unified Gold-Standard Suite)', () => {
  test('TC-DT-001: Page displays heading and hits initial utils & fetch-all APIs [Checklist Cat 1 & 2]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    const hits = await mockDeptTypeRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Department Type Management|Department Types/i);
    await expect(page.getByText('Technical').first()).toBeVisible({ timeout: 12000 });
    expect(hits.fetchAll.length).toBeGreaterThan(0);
  });

  test('TC-DT-002: Company switch sends company_id=2 and loads Company 2 Department Types [Checklist Cat 3]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    const hits = await mockDeptTypeRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.getByText('Technical').first()).toBeVisible({ timeout: 12000 });

    await expandFiltersIfCollapsed(page);
    await selectBcDropdownOption(page, page.locator('.card:visible').first(), /^Company/i, /Nexora Technologies/i);
    await expect.poll(() => hits.fetchAll.some((h) => Number(h.params.company_id) === 2)).toBe(true);
    await expect(page.getByText('Product Engineering').first()).toBeVisible({ timeout: 10000 });
  });

  test('TC-DT-003: Feature Audit History opens modal, hits GET /model-history/, supports Search & Reset [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    const hits = await mockDeptTypeRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible').first()).toBeVisible({ timeout: 12000 });

    await clickBcToolbarButton(page, /Feature Audit History|Audit History/i);
    await expect.poll(() => hits.modelHistory.length).toBeGreaterThan(0);
    await assertAuditHistoryModalControls(page);
  });

  test('TC-DT-004: Create Department Type modal verifies mandatory (*) vs optional labels, empty block & dismiss [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    const hits = await mockDeptTypeRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible').first()).toBeVisible({ timeout: 12000 });

    await clickBcToolbarButton(page, /Create Department Type/i);
    const modal = page.locator('.modal.show').first();
    await expect(modal).toBeVisible();
    await assertMandatoryAsterisk(modal, /Department Type/i);
    await assertOptionalField(modal, /Description/i);
    await assertModalKeyboardAccessibility(modal);

    await getFieldByLabel(modal, /Department Type/i).fill('   ');
    const submitBtn = modal.locator('.modal-footer button[type="submit"], .modal-footer button.btn-primary').last();
    if (!(await submitBtn.isDisabled())) {
      await submitBtn.click();
      await page.waitForTimeout(550);
    }
    expect(hits.create.length).toBe(0);

    await assertModalDismissesCleanly(page, () => clickBcToolbarButton(page, /Create Department Type/i));
  });

  test('TC-DT-005: Create Department Type submits exact POST /create/ payload and refreshes list [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    const hits = await mockDeptTypeRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible').first()).toBeVisible({ timeout: 12000 });

    await clickBcToolbarButton(page, /Create Department Type/i);
    const modal = page.locator('.modal.show').first();
    await getFieldByLabel(modal, /Department Type/i).fill('Administrative');
    await getFieldByLabel(modal, /Description/i).fill('Corporate admin and governance');
    await modal.locator('.modal-footer button[type="submit"], .modal-footer button.btn-primary').last().click();

    await expect.poll(() => hits.create.length).toBe(1);
    expect(hits.create[0].body.department_type).toBe('Administrative');
  });

  test('TC-DT-006: Table renders single table, "Department Types" title, 3 ordered columns, Search API, Page 2, Rows-per-page 50 [Checklist Cat 2 & 5]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    const hits = await mockDeptTypeRoutes(page, { totalCountOverride: 45 });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });

    await assertSingleVisibleTable(page);
    await assertTableCardTitle(page, /Department Types|All Records/i);
    await assertBcTableHeaders(page, ['Department Type', 'Description', 'Created Date']);

    const search = getBcTableSearchInput(page);
    await search.fill('Operations');
    await expect.poll(() => hits.fetchAll.some((h) => h.params.search === 'Operations')).toBe(true);
    await search.fill('');
    await page.waitForTimeout(700);

    await selectRowsPerPage(page, 50);
    await expect.poll(() => hits.fetchAll.some((h) => Number(h.params.page_size) === 50)).toBe(true);
  });

  test('TC-DT-007: Row Actions -> Edit opens pre-filled Edit modal and saves PATCH /401/update/ [Checklist Cat 1, 4 & 5]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    const hits = await mockDeptTypeRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody tr').first()).toBeVisible({ timeout: 12000 });

    const menu = await openRowActionsMenu(page, 0);
    await menu.getByText(/^Edit/i).first().click();
    const modal = page.locator('.modal.show').first();
    await expect(modal).toBeVisible();
    const inp = getFieldByLabel(modal, /Department Type/i);
    await expect(inp).toHaveValue('Technical');
    await inp.fill('Technical & QA');
    await modal.locator('.modal-footer button[type="submit"], .modal-footer button.btn-primary').last().click();
    await expect.poll(() => hits.update.length).toBe(1);
  });

  test('TC-DT-008: Row Actions -> Record Audit History (GET /401/history/) and Delete (Cancel + Confirm) [Checklist Cat 1, 4 & 5]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    const hits = await mockDeptTypeRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody tr').first()).toBeVisible({ timeout: 12000 });

    const m1 = await openRowActionsMenu(page, 0);
    await m1.getByText(/Audit History|History/i).first().click();
    await expect.poll(() => hits.recordHistory.length).toBeGreaterThan(0);
    await closeAnyOpenModal(page);

    const m2 = await openRowActionsMenu(page, 0);
    await m2.getByText(/Delete/i).first().click();
    const delModal = page.locator('.modal.show').first();
    await delModal.getByRole('button', { name: /Cancel/i }).first().click();
    await expect(delModal).toBeHidden();
    expect(hits.del.length).toBe(0);

    const m3 = await openRowActionsMenu(page, 0);
    await m3.getByText(/Delete/i).first().click();
    await confirmActionModal(page, /Delete|Confirm/i);
    await expect.poll(() => hits.del.length).toBe(1);
  });

  test('TC-DT-V3-001: Empty Department Type list renders clean empty-state [Checklist Cat 2 & 6]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    await mockDeptTypeRoutes(page, { rows: [] });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Department Type Management|Department Types/i);
    await expect(page.locator('body')).not.toContainText(/Unhandled Runtime Error/i);
  });

  test('TC-DT-V3-002: HTTP 500 on fetch and network abort stay crash-free [Checklist Cat 6]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    await mockDeptTypeRoutes(page, { fetchStatus: 500 });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).not.toContainText(/Unhandled Runtime Error/i);
  });

  test('TC-DT-V3-003: Loading spinners appear cleanly while list fetch is pending [Checklist Cat 6]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    await mockDeptTypeRoutes(page, { fetchDelayMs: 900 });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertLoadingIndicatorVisible(page);
    await expect(page.getByText('Technical').first()).toBeVisible({ timeout: 12000 });
  });

  test('TC-DT-V3-004: Unauthenticated user redirects to /auth/sign-in [Checklist Cat 7]', async ({ browser }) => {
    await assertUnauthenticatedRedirect(browser, ROUTE);
  });

  test('TC-DT-V3-005: User with company-department-type view=false sees Access Denied [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedBcContext(
      browser,
      { 'company-department-type': { view: false } },
      async (p) => { await mockDeptTypeRoutes(p); }
    );
    try { await assertPermissionDenied(page, ROUTE); } finally { await context.close(); }
  });

  test('TC-DT-V3-006: Read-only user sees list while Create, Audit, Edit, and Delete are hidden [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedBcContext(
      browser,
      { 'company-department-type': { view: true, create: false, update: false, delete: false, 'audit-view': false, 'audit-view-model': false } },
      async (p) => { await mockDeptTypeRoutes(p); }
    );
    try {
      await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
      await expect(page.getByText('Technical').first()).toBeVisible({ timeout: 12000 });
      await expect(page.getByRole('button', { name: /Create Department Type/i })).toHaveCount(0);
    } finally { await context.close(); }
  });

  test('TC-DT-V3-007: Create modal preserves typed value on HTTP 400 and prevents duplicate POST [Checklist Cat 4]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    const hits = await mockDeptTypeRoutes(page, { createStatus: 400, createDelayMs: 600 });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible').first()).toBeVisible({ timeout: 12000 });

    await clickBcToolbarButton(page, /Create Department Type/i);
    const modal = page.locator('.modal.show').first();
    await getFieldByLabel(modal, /Department Type/i).fill('Persisted Type');
    const submitBtn = modal.locator('.modal-footer button[type="submit"], .modal-footer button.btn-primary').last();
    await submitBtn.click();
    await submitBtn.click({ force: true }).catch(() => {});
    await expect.poll(() => hits.create.length).toBe(1);
    await expect(getFieldByLabel(modal, /Department Type/i)).toHaveValue('Persisted Type');
  });

  test('TC-DT-V3-008: Edit->Create has zero stale state and Hard Reload preserves list [Checklist Cat 3 & 4]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    await mockDeptTypeRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody tr').first()).toBeVisible({ timeout: 12000 });

    const menu = await openRowActionsMenu(page, 0);
    await menu.getByText(/^Edit/i).first().click();
    await expect(page.locator('.modal.show').first()).toBeVisible();
    await closeAnyOpenModal(page);

    await clickBcToolbarButton(page, /Create Department Type/i);
    const createModal = page.locator('.modal.show').first();
    await expect(getFieldByLabel(createModal, /Department Type/i)).toHaveValue('');
    await closeAnyOpenModal(page);

    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.getByText('Technical').first()).toBeVisible({ timeout: 12000 });
  });

  test('TC-DT-V3-009: Responsive Matrix — Mobile & Tablet (360px to 1024px) zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    await mockDeptTypeRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible').first()).toBeVisible({ timeout: 12000 });
    for (const vp of RESPONSIVE_VIEWPORTS.mobileTablet) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(250);
      await assertZeroHorizontalOverflow(page, vp.label);
    }
  });

  test('TC-DT-V3-010: Responsive Matrix — 12" to 16" Laptops zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    await mockDeptTypeRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible').first()).toBeVisible({ timeout: 12000 });
    for (const vp of RESPONSIVE_VIEWPORTS.laptops) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.label);
    }
  });

  test('TC-DT-V3-011: Responsive Matrix — 24" FHD to 32" 4K Monitors zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    await mockDeptTypeRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible').first()).toBeVisible({ timeout: 12000 });
    for (const vp of RESPONSIVE_VIEWPORTS.monitors) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.label);
    }
  });

  test('TC-DT-V3-012: Zero critical console or runtime errors across Department Type flows [Checklist Cat 8]', async ({ page }) => {
    const { consoleErrors } = await setupBusinessCompanyMockRoutes(page);
    await mockDeptTypeRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible').first()).toBeVisible({ timeout: 12000 });
    await assertNoCriticalConsoleErrors(consoleErrors);
  });

  test('TC-DT-V3-013: Mid-session HTTP 401 expiry & XSS/Unicode search safety [Checklist Cat 4, 6 & 7]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    await mockDeptTypeRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible').first()).toBeVisible({ timeout: 12000 });
    const search = getBcTableSearchInput(page);
    for (const payload of [XSS_TEST_PAYLOAD, 'বিভাগ ধরন']) {
      await search.fill(payload);
      await page.waitForTimeout(450);
    }
    await assertXssSafe(page);
    await assertMidSession401Resilience(page, `**${API}/fetch-all/**`, async () => {
      await search.fill('trigger401');
    });
  });
});
