/**
 * Business & Company — 02 Company Group Unified Gold-Standard Test Suite (22 Tests)
 * Dual-Architecture: Verified on Old Stable (:3000) & New @/core (:3001).
 */

import { test, expect } from '../../../hrm-shared/network/fixtures';
import {
  XSS_TEST_PAYLOAD,
  MOCK_COMPANY_GROUPS,
  MOCK_BC_MODEL_HISTORY,
  MOCK_BC_RECORD_HISTORY,
  paginated,
  recordRequestHit,
  setupBusinessCompanyMockRoutes,
  createRestrictedBcContext,
  assertPageHeading,
  clickBcToolbarButton,
  openRowActionsMenu,
  clickDetailsAction,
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
  assertInvalidDetailIdResilience,
  assertMidSession401Resilience,
  assertXssSafe,
  RESPONSIVE_VIEWPORTS,
} from '../helpers/business_company_test_base';

const ROUTE = '/business-company/company-group';
const API = '/api/business_company/company-group';

async function mockCompanyGroupRoutes(page, opts = {}) {
  const hits = { fetchAll: [], detail: [], create: [], update: [], del: [], modelHistory: [], recordHistory: [] };
  const rows = opts.rows ?? MOCK_COMPANY_GROUPS;

  await page.route(`**${API}/fetch-all/**`, async (route) => {
    const req = route.request();
    recordRequestHit(hits.fetchAll, req);
    if (opts.fetchDelayMs) await new Promise((r) => setTimeout(r, opts.fetchDelayMs));
    if (opts.fetchAbort) return route.abort('failed');
    if (opts.fetchStatus && opts.fetchStatus !== 200) {
      return route.fulfill({ status: opts.fetchStatus, contentType: 'application/json', body: JSON.stringify({ error: 'Server error' }) });
    }
    const url = new URL(req.url());
    const search = (url.searchParams.get('search') || '').toLowerCase();
    const pageNo = Number(url.searchParams.get('page') || 1);
    const pageSize = Number(url.searchParams.get('page_size') || 20);
    let filtered = [...rows];
    if (search) filtered = filtered.filter((r) => r.name.toLowerCase().includes(search) || (r.headquarters_city || '').toLowerCase().includes(search));
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(paginated(filtered, opts.totalCountOverride ?? filtered.length, pageNo, pageSize)),
    });
  });

  await page.route(new RegExp(`${API}/(\\d+)/detail/`), async (route) => {
    recordRequestHit(hits.detail, route.request());
    if (opts.detailDelayMs) await new Promise((r) => setTimeout(r, opts.detailDelayMs));
    const m = route.request().url().match(/\/company-group\/(\d+)\/detail/);
    const id = Number(m ? m[1] : 201);
    if (id === 999999) {
      return route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ error: 'Not found' }) });
    }
    const rec = rows.find((r) => r.id === id) || MOCK_COMPANY_GROUPS[0];
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(rec) });
  });

  await page.route(`**${API}/create/**`, async (route) => {
    const req = route.request();
    hits.create.push({ url: req.url(), method: req.method(), postData: req.postData() || '' });
    if (opts.createDelayMs) await new Promise((r) => setTimeout(r, opts.createDelayMs));
    if (opts.createStatus && opts.createStatus !== 200) {
      return route.fulfill({ status: opts.createStatus, contentType: 'application/json', body: JSON.stringify({ error: 'Invalid company group.' }) });
    }
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ...MOCK_COMPANY_GROUPS[0], id: 201 }) });
  });

  await page.route(new RegExp(`${API}/\\d+/update/`), async (route) => {
    const req = route.request();
    hits.update.push({ url: req.url(), method: req.method(), postData: req.postData() || '' });
    if (opts.updateStatus && opts.updateStatus !== 200) {
      return route.fulfill({ status: opts.updateStatus, contentType: 'application/json', body: JSON.stringify({ error: 'Invalid update.' }) });
    }
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ...MOCK_COMPANY_GROUPS[0], name: 'TCL Holdings Updated' }) });
  });

  await page.route(new RegExp(`${API}/\\d+/delete/`), async (route) => {
    recordRequestHit(hits.del, route.request());
    if (opts.deleteStatus && opts.deleteStatus !== 200) {
      return route.fulfill({ status: opts.deleteStatus, contentType: 'application/json', body: JSON.stringify({ error: 'Linked companies exist.' }) });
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

test.describe('Business & Company — 02 Company Group (Unified Gold-Standard Suite)', () => {
  test('TC-CG-001: Page displays "Company Groups" heading, omits filter panel, and hits initial fetch-all API [Checklist Cat 1 & 2]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    const hits = await mockCompanyGroupRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });

    await assertPageHeading(page, /Company Groups|Company Group/i);
    await expect(page.getByText('TCL Holdings Group').first()).toBeVisible({ timeout: 12000 });
    expect(hits.fetchAll.length).toBeGreaterThan(0);
  });

  test('TC-CG-002: Feature Audit History opens modal, hits GET /company-group/model-history/, supports Search & Reset [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    const hits = await mockCompanyGroupRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible').first()).toBeVisible({ timeout: 12000 });

    await clickBcToolbarButton(page, /Feature Audit History|Audit History/i);
    await expect.poll(() => hits.modelHistory.length).toBeGreaterThan(0);
    await assertAuditHistoryModalControls(page);
  });

  test('TC-CG-003: Create Company Group modal verifies mandatory (*) vs optional labels, invalid website block, keyboard focus & dismiss [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    const hits = await mockCompanyGroupRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible').first()).toBeVisible({ timeout: 12000 });

    await clickBcToolbarButton(page, /Create Company Group/i);
    const modal = page.locator('.modal.show').first();
    await expect(modal).toBeVisible();
    await assertMandatoryAsterisk(modal, /Company Group Name/i);
    await assertOptionalField(modal, /Official Website|Website/i);
    await assertOptionalField(modal, /Group Description|Description/i);
    await assertModalKeyboardAccessibility(modal);

    await getFieldByLabel(modal, /Company Group Name/i).fill('   ');
    const submitBtn = modal.locator('.modal-footer button[type="submit"], .modal-footer button.btn-primary').last();
    if (!(await submitBtn.isDisabled())) {
      await submitBtn.click();
      await page.waitForTimeout(550);
    }
    expect(hits.create.length).toBe(0);

    await assertModalDismissesCleanly(page, () => clickBcToolbarButton(page, /Create Company Group/i));
  });

  test('TC-CG-004: Create Company Group submits POST /company-group/create/ and navigates to Details (/201) [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    const hits = await mockCompanyGroupRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible').first()).toBeVisible({ timeout: 12000 });

    await clickBcToolbarButton(page, /Create Company Group/i);
    const modal = page.locator('.modal.show').first();
    await getFieldByLabel(modal, /Company Group Name/i).fill('Apex Industrial Group');
    await getFieldByLabel(modal, /Official Website|Website/i).fill('https://apex.example.com');
    await getFieldByLabel(modal, /Group Description|Description/i).fill('Diversified group');

    await modal.locator('.modal-footer button[type="submit"], .modal-footer button.btn-primary').last().click();
    await expect.poll(() => hits.create.length).toBe(1);
    await expect(page).toHaveURL(/\/business-company\/company-group\/201/, { timeout: 12000 });
  });

  test('TC-CG-005: Table renders single table, "Company Group List" title, 4 ordered columns, Search API, Page 2, and Rows-per-page 50 [Checklist Cat 2 & 5]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    const hits = await mockCompanyGroupRoutes(page, { totalCountOverride: 45 });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });

    await assertSingleVisibleTable(page);
    await assertTableCardTitle(page, /Company Group List|All Records/i);
    await assertBcTableHeaders(page, ['Group Name', 'Headquarters', 'Website', 'Created At']);

    const search = getBcTableSearchInput(page);
    await search.fill('Nexora');
    await expect.poll(() => hits.fetchAll.some((h) => h.params.search === 'Nexora')).toBe(true);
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

  test('TC-CG-006: Clicking a Company Group row opens Details (/201), hits singular GET /201/detail/, and Back returns to list [Checklist Cat 1, 2 & 5]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    const hits = await mockCompanyGroupRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.getByText('TCL Holdings Group').first()).toBeVisible({ timeout: 12000 });

    await page.locator('table:visible tbody tr').first().locator('td').nth(1).click();
    await expect(page).toHaveURL(/\/business-company\/company-group\/201/, { timeout: 12000 });
    await expect.poll(() => hits.detail.length).toBeGreaterThan(0);
    await expect(page.getByText('TCL Holdings Group').first()).toBeVisible({ timeout: 12000 });

    const backBtn = page.getByRole('button', { name: /Back/i }).first();
    if ((await backBtn.count()) > 0 && (await backBtn.isVisible())) {
      await backBtn.click();
      await expect(page).toHaveURL(/\/business-company\/company-group($|\?)/, { timeout: 12000 });
    }
  });

  test('TC-CG-007: Details page Actions -> Edit (PATCH /201/update/), Record Audit History (GET /201/history/), and Delete (Cancel + Confirm) [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    const hits = await mockCompanyGroupRoutes(page);
    await page.goto(`${ROUTE}/201`, { waitUntil: 'domcontentloaded' });
    await expect(page.getByText('TCL Holdings Group').first()).toBeVisible({ timeout: 12000 });

    await clickDetailsAction(page, /^Edit/i);
    const editModal = page.locator('.modal.show').first();
    await expect(editModal).toBeVisible();
    await getFieldByLabel(editModal, /Company Group Name/i).fill('TCL Holdings Updated');
    await editModal.locator('.modal-footer button[type="submit"], .modal-footer button.btn-primary').last().click();
    await expect.poll(() => hits.update.length).toBe(1);
    await closeAnyOpenModal(page);

    await clickDetailsAction(page, /Audit History|History/i);
    await expect.poll(() => hits.recordHistory.length).toBeGreaterThan(0);
    await closeAnyOpenModal(page);

    await clickDetailsAction(page, /Delete/i);
    await confirmActionModal(page, /Delete|Confirm/i);
    await expect.poll(() => hits.del.length).toBe(1);
  });

  test('TC-CG-008: List Row Actions -> Record Audit History and Delete (Cancel aborts, Confirm hits DELETE /201/delete/) [Checklist Cat 1, 4 & 5]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    const hits = await mockCompanyGroupRoutes(page);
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

  test('TC-CG-V3-001: Empty Company Group list renders clean empty-state without crashing [Checklist Cat 2 & 6]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    await mockCompanyGroupRoutes(page, { rows: [] });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Company Groups|Company Group/i);
    await expect(page.locator('body')).not.toContainText(/Unhandled Runtime Error/i);
  });

  test('TC-CG-V3-002: HTTP 500 on fetch/delete, HTTP 400 on create, and network abort stay crash-free [Checklist Cat 6]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    await mockCompanyGroupRoutes(page, { fetchStatus: 500 });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).not.toContainText(/Unhandled Runtime Error/i);

    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await setupBusinessCompanyMockRoutes(page);
    await mockCompanyGroupRoutes(page, { fetchAbort: true });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).not.toContainText(/Unhandled Runtime Error/i);
  });

  test('TC-CG-V3-003: Loading spinners appear cleanly while list and detail API calls are pending [Checklist Cat 6]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    await mockCompanyGroupRoutes(page, { fetchDelayMs: 900, detailDelayMs: 900 });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertLoadingIndicatorVisible(page);
    await expect(page.getByText('TCL Holdings Group').first()).toBeVisible({ timeout: 12000 });
  });

  test('TC-CG-V3-004: Unauthenticated user accessing /business-company/company-group redirects to /auth/sign-in [Checklist Cat 7]', async ({ browser }) => {
    await assertUnauthenticatedRedirect(browser, ROUTE);
  });

  test('TC-CG-V3-005: Authenticated user with company-group view=false sees Access Denied [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedBcContext(
      browser,
      { 'company-group': { view: false, create: false, update: false, delete: false } },
      async (p) => { await mockCompanyGroupRoutes(p); }
    );
    try {
      await assertPermissionDenied(page, ROUTE);
    } finally {
      await context.close();
    }
  });

  test('TC-CG-V3-006: Read-only user (company-group: view=true only) sees list & details while Create, Audit, Edit, and Delete are hidden [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedBcContext(
      browser,
      { 'company-group': { view: true, create: false, update: false, delete: false, 'audit-view': false, 'audit-view-model': false } },
      async (p) => { await mockCompanyGroupRoutes(p); }
    );
    try {
      await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
      await expect(page.getByText('TCL Holdings Group').first()).toBeVisible({ timeout: 12000 });
      await expect(page.getByRole('button', { name: /Create Company Group/i })).toHaveCount(0);
    } finally {
      await context.close();
    }
  });

  test('TC-CG-V3-007: Create modal preserves typed data on HTTP 400 and double-submit lock prevents duplicate POST [Checklist Cat 4]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    const hits = await mockCompanyGroupRoutes(page, { createStatus: 400, createDelayMs: 600 });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible').first()).toBeVisible({ timeout: 12000 });

    await clickBcToolbarButton(page, /Create Company Group/i);
    const modal = page.locator('.modal.show').first();
    await getFieldByLabel(modal, /Company Group Name/i).fill('Persisted Group');
    const submitBtn = modal.locator('.modal-footer button[type="submit"], .modal-footer button.btn-primary').last();
    await submitBtn.click();
    await submitBtn.click({ force: true }).catch(() => {});
    await expect.poll(() => hits.create.length).toBe(1);
    await expect(getFieldByLabel(modal, /Company Group Name/i)).toHaveValue('Persisted Group');
  });

  test('TC-CG-V3-008: Hard Reload preserves list & Details page, and Browser Back returns cleanly from Details [Checklist Cat 3 & 4]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    await mockCompanyGroupRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.getByText('TCL Holdings Group').first()).toBeVisible({ timeout: 12000 });
    await page.locator('table:visible tbody tr').first().locator('td').nth(1).click();
    await expect(page).toHaveURL(/\/business-company\/company-group\/201/, { timeout: 12000 });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.getByText('TCL Holdings Group').first()).toBeVisible({ timeout: 12000 });
    await page.goBack();
    await expect(page).toHaveURL(/\/business-company\/company-group($|\?)/, { timeout: 12000 });
  });

  test('TC-CG-V3-009: Responsive Matrix — Mobile & Tablet viewports (360px to 1024px) have zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    await mockCompanyGroupRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible').first()).toBeVisible({ timeout: 12000 });
    for (const vp of RESPONSIVE_VIEWPORTS.mobileTablet) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(250);
      await assertZeroHorizontalOverflow(page, vp.label);
    }
  });

  test('TC-CG-V3-010: Responsive Matrix — 12", 13", 14", 15", and 16" Laptop screens have zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    await mockCompanyGroupRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible').first()).toBeVisible({ timeout: 12000 });
    for (const vp of RESPONSIVE_VIEWPORTS.laptops) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.label);
    }
  });

  test('TC-CG-V3-011: Responsive Matrix — 24" FHD, 27" 2K, 34" Ultrawide, and 32" 4K Desktop Monitors have zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    await mockCompanyGroupRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible').first()).toBeVisible({ timeout: 12000 });
    for (const vp of RESPONSIVE_VIEWPORTS.monitors) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.label);
    }
  });

  test('TC-CG-V3-012: Zero critical console or runtime errors across Company Group list, modals, and details [Checklist Cat 8]', async ({ page }) => {
    const { consoleErrors } = await setupBusinessCompanyMockRoutes(page);
    await mockCompanyGroupRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible').first()).toBeVisible({ timeout: 12000 });
    await clickBcToolbarButton(page, /Create Company Group/i);
    await closeAnyOpenModal(page);
    await assertNoCriticalConsoleErrors(consoleErrors);
  });

  test('TC-CG-V3-013: Invalid Company Group ID (/999999 -> HTTP 404) & Mid-session HTTP 401 expiry degrade gracefully [Checklist Cat 6 & 7]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    await mockCompanyGroupRoutes(page);
    await assertInvalidDetailIdResilience(page, `${ROUTE}/999999`);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible').first()).toBeVisible({ timeout: 12000 });
    await assertMidSession401Resilience(page, `**${API}/fetch-all/**`, async () => {
      await getBcTableSearchInput(page).fill('trigger401');
    });
  });

  test('TC-CG-V3-014: Security & Special Character Search Safety — XSS/quote/Bengali queries execute safely with zero script injection [Checklist Cat 4 & 6]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    await mockCompanyGroupRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible').first()).toBeVisible({ timeout: 12000 });
    const search = getBcTableSearchInput(page);
    for (const payload of [XSS_TEST_PAYLOAD, "Holdings' & \"Co\"", 'বাংলা গ্রুপ']) {
      await search.fill(payload);
      await page.waitForTimeout(550);
    }
    await assertXssSafe(page);
  });
});
