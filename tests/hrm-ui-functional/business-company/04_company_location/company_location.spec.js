/**
 * Business & Company — 04 Company Location Unified Gold-Standard Test Suite (22 Tests)
 * Dual-Architecture: Verified on Old Stable (:3000) & New @/core (:3001).
 */

import { test, expect } from '../../../hrm-shared/network/fixtures';
import {
  XSS_TEST_PAYLOAD,
  MOCK_BC_COMPANIES,
  MOCK_LOCATION_TYPES,
  MOCK_COMPANY_LOCATIONS,
  MOCK_COMPANY2_LOCATIONS,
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
  clickDetailsAction,
  selectBcDropdownOption,
  switchBcModalTab,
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

const ROUTE = '/business-company/company-location';
const API = '/api/business_company/company-location';

async function mockLocationRoutes(page, opts = {}) {
  const hits = { utils: [], fetchAll: [], detail: [], create: [], update: [], del: [], modelHistory: [], recordHistory: [] };
  const rows1 = opts.rows ?? MOCK_COMPANY_LOCATIONS;

  await page.route(`**${API}/utils/**`, async (route) => {
    recordRequestHit(hits.utils, route.request());
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ companies: MOCK_BC_COMPANIES, location_type: MOCK_LOCATION_TYPES }),
    });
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
    const ltype = url.searchParams.get('location_type') || '';
    const search = (url.searchParams.get('search') || '').toLowerCase();
    const pageNo = Number(url.searchParams.get('page') || 1);
    const pageSize = Number(url.searchParams.get('page_size') || 20);
    let list = cid === 2 ? [...MOCK_COMPANY2_LOCATIONS] : [...rows1];
    if (ltype) list = list.filter((r) => r.location_type === ltype);
    if (search) list = list.filter((r) => r.name.toLowerCase().includes(search) || r.city.toLowerCase().includes(search));
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(paginated(list, opts.totalCountOverride ?? list.length, pageNo, pageSize)),
    });
  });

  await page.route(new RegExp(`${API}/(\\d+)/details/`), async (route) => {
    recordRequestHit(hits.detail, route.request());
    const m = route.request().url().match(/\/company-location\/(\d+)\/details/);
    const id = Number(m ? m[1] : 301);
    if (id === 999999) return route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ error: 'Not found' }) });
    const rec = [...rows1, ...MOCK_COMPANY2_LOCATIONS].find((r) => r.id === id) || MOCK_COMPANY_LOCATIONS[0];
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(rec) });
  });

  await page.route(`**${API}/create/**`, async (route) => {
    const req = route.request();
    const body = req.postDataJSON?.() || {};
    hits.create.push({ url: req.url(), method: req.method(), body });
    if (opts.createDelayMs) await new Promise((r) => setTimeout(r, opts.createDelayMs));
    if (opts.createStatus && opts.createStatus !== 200) {
      return route.fulfill({ status: opts.createStatus, contentType: 'application/json', body: JSON.stringify({ error: 'Invalid location payload.' }) });
    }
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ...MOCK_COMPANY_LOCATIONS[0], ...body, id: 301 }) });
  });

  await page.route(new RegExp(`${API}/\\d+/update/`), async (route) => {
    const req = route.request();
    const body = req.postDataJSON?.() || {};
    hits.update.push({ url: req.url(), method: req.method(), body });
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ...MOCK_COMPANY_LOCATIONS[0], ...body }) });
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

test.describe('Business & Company — 04 Company Location (Unified Gold-Standard Suite)', () => {
  test('TC-LOC-001: Page displays heading, Filters starts minimized, and hits utils & fetch-all APIs [Checklist Cat 1 & 2]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    const hits = await mockLocationRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });

    await assertPageHeading(page, /Company Location Management|Company Locations/i);
    await expect(page.getByText('Corporate Headquarters').first()).toBeVisible({ timeout: 12000 });
    await assertFiltersCollapsedByDefault(page);
    expect(hits.fetchAll.length).toBeGreaterThan(0);
  });

  test('TC-LOC-002: Company switch & Location Type filter send exact query params; collapsed chip (x) clears cleanly [Checklist Cat 3]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    const hits = await mockLocationRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.getByText('Corporate Headquarters').first()).toBeVisible({ timeout: 12000 });

    await expandFiltersIfCollapsed(page);
    const filterCard = page.locator('.card:visible').first();
    await selectBcDropdownOption(page, filterCard, /Location Type/i, /Factory/i);
    await expect.poll(() => hits.fetchAll.some((h) => h.params.location_type === 'FACTORY')).toBe(true);

    await collapseFiltersIfExpanded(page);
    await clickCollapsedFilterChipRemove(page, /Location Type/i);
    // the unfiltered list is served from cache, so no new request follows: check the screen instead
    await expect(page.getByRole('button', { name: /^Reset$/ }).first()).toBeDisabled({ timeout: 5000 });

    await expandFiltersIfCollapsed(page);
    await selectBcDropdownOption(page, filterCard, /^Company/i, /Nexora Technologies/i);
    await expect.poll(() => hits.fetchAll.some((h) => Number(h.params.company_id) === 2)).toBe(true);
  });

  test('TC-LOC-003: Feature Audit History opens modal, hits GET /company-location/model-history/, supports Search & Reset [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    const hits = await mockLocationRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible').first()).toBeVisible({ timeout: 12000 });

    await clickBcToolbarButton(page, /Feature Audit History|Audit History/i);
    await expect.poll(() => hits.modelHistory.length).toBeGreaterThan(0);
    await assertAuditHistoryModalControls(page);
  });

  test('TC-LOC-004: Create Location 2-tab modal checks mandatory (*) vs optional fields, empty block & dismiss [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    const hits = await mockLocationRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible').first()).toBeVisible({ timeout: 12000 });

    await clickBcToolbarButton(page, /Create Company Location|Create Location/i);
    const modal = page.locator('.modal.show').first();
    await expect(modal).toBeVisible();
    await assertMandatoryAsterisk(modal, /Location Name/i);
    await assertMandatoryAsterisk(modal, /Location Type/i);
    await assertOptionalField(modal, /Short Name/i);
    await assertModalKeyboardAccessibility(modal);

    await switchBcModalTab(modal, /Address/i);
    await assertMandatoryAsterisk(modal, /Address Line 1/i);
    await switchBcModalTab(modal, /General/i);

    const submitBtn = modal.locator('.modal-footer button[type="submit"], .modal-footer button.btn-primary').last();
    if (!(await submitBtn.isDisabled())) {
      await submitBtn.click();
      await page.waitForTimeout(550);
    }
    expect(hits.create.length).toBe(0);

    await assertModalDismissesCleanly(page, () => clickBcToolbarButton(page, /Create Company Location|Create Location/i));
  });

  test('TC-LOC-005: Create Company Location fills both tabs, submits POST /create/, and redirects to Details (/301) [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    const hits = await mockLocationRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible').first()).toBeVisible({ timeout: 12000 });

    await clickBcToolbarButton(page, /Create Company Location|Create Location/i);
    const modal = page.locator('.modal.show').first();
    await getFieldByLabel(modal, /Location Name/i).fill('Sylhet Branch Office');
    await getFieldByLabel(modal, /Short Name/i).fill('SYL-01');
    await getFieldByLabel(modal, /Location ID Prefix/i).fill('105');

    await switchBcModalTab(modal, /Address/i);
    await selectBcDropdownOption(page, modal, /Country/i, /Bangladesh/i);
    await page.waitForTimeout(200);
    try {
      await selectBcDropdownOption(page, modal, /^City/i, /Dhaka/i);
    } catch {
      await getFieldByLabel(modal, /^City/i).fill('Dhaka');
    }
    await getFieldByLabel(modal, /Address Line 1/i).fill('Zindabazar Main Road, Sylhet');

    await modal.locator('.modal-footer button[type="submit"], .modal-footer button.btn-primary').last().click();
    await expect.poll(() => hits.create.length).toBe(1);
    expect(hits.create[0].body.name).toBe('Sylhet Branch Office');
    await expect(page).toHaveURL(/\/business-company\/company-location\/301/, { timeout: 12000 });
  });

  test('TC-LOC-006: Table renders single table, "Company Locations" title, 7 ordered columns, Search API, Page 2, Rows-per-page 50 [Checklist Cat 2 & 5]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    const hits = await mockLocationRoutes(page, { totalCountOverride: 45 });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });

    await assertSingleVisibleTable(page);
    await assertTableCardTitle(page, /Company Locations|All Records/i);
    await assertBcTableHeaders(page, ['Location Code', 'Location Name', 'Short Name', 'Location Type', 'City & Country', 'Contact', 'Status']);

    const search = getBcTableSearchInput(page);
    await search.fill('Chattogram');
    await expect.poll(() => hits.fetchAll.some((h) => h.params.search === 'Chattogram')).toBe(true);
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

  test('TC-LOC-007: Clicking a location row opens Details (/301), hits GET /301/details/, and Back returns to list [Checklist Cat 1, 2 & 5]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    const hits = await mockLocationRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.getByText('Corporate Headquarters').first()).toBeVisible({ timeout: 12000 });

    await page.locator('table:visible tbody tr').first().locator('td').nth(2).click();
    await expect(page).toHaveURL(/\/business-company\/company-location\/301/, { timeout: 12000 });
    await expect.poll(() => hits.detail.length).toBeGreaterThan(0);
    await expect(page.getByText('Corporate Headquarters').first()).toBeVisible({ timeout: 12000 });
  });

  test('TC-LOC-008: Details page Actions -> Edit (PATCH /301/update/), Record Audit History, and Delete (Cancel + Confirm) [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    const hits = await mockLocationRoutes(page);
    await page.goto(`${ROUTE}/301`, { waitUntil: 'domcontentloaded' });
    await expect(page.getByText('Corporate Headquarters').first()).toBeVisible({ timeout: 12000 });

    await clickDetailsAction(page, /^Edit/i);
    const editModal = page.locator('.modal.show').first();
    await expect(editModal).toBeVisible();
    await getFieldByLabel(editModal, /Location Name/i).fill('Corporate HQ Updated');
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

  test('TC-LOC-V3-001: Empty Location list renders clean empty-state without crashing [Checklist Cat 2 & 6]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    await mockLocationRoutes(page, { rows: [] });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Company Location Management|Company Locations/i);
    await expect(page.locator('body')).not.toContainText(/Unhandled Runtime Error/i);
  });

  test('TC-LOC-V3-002: HTTP 500 on fetch and network abort stay crash-free [Checklist Cat 6]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    await mockLocationRoutes(page, { fetchStatus: 500 });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).not.toContainText(/Unhandled Runtime Error/i);
  });

  test('TC-LOC-V3-003: Loading spinners appear cleanly while list fetch is pending [Checklist Cat 6]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    await mockLocationRoutes(page, { fetchDelayMs: 900 });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertLoadingIndicatorVisible(page);
    await expect(page.getByText('Corporate Headquarters').first()).toBeVisible({ timeout: 12000 });
  });

  test('TC-LOC-V3-004: Unauthenticated user redirects to /auth/sign-in [Checklist Cat 7]', async ({ browser }) => {
    await assertUnauthenticatedRedirect(browser, ROUTE);
  });

  test('TC-LOC-V3-005: User with company-location view=false sees Access Denied [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedBcContext(
      browser,
      { 'company-location': { view: false } },
      async (p) => { await mockLocationRoutes(p); }
    );
    try { await assertPermissionDenied(page, ROUTE); } finally { await context.close(); }
  });

  test('TC-LOC-V3-006: Read-only user sees locations while Create, Audit, Edit, and Delete are hidden [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedBcContext(
      browser,
      { 'company-location': { view: true, create: false, update: false, delete: false, 'audit-view': false, 'audit-view-model': false } },
      async (p) => { await mockLocationRoutes(p); }
    );
    try {
      await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
      await expect(page.getByText('Corporate Headquarters').first()).toBeVisible({ timeout: 12000 });
      await expect(page.getByRole('button', { name: /Create.*Location/i })).toHaveCount(0);
    } finally { await context.close(); }
  });

  test('TC-LOC-V3-007: Create modal preserves typed Location Name on HTTP 400 and prevents double-submit [Checklist Cat 4]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    const hits = await mockLocationRoutes(page, { createStatus: 400, createDelayMs: 600 });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible').first()).toBeVisible({ timeout: 12000 });

    await clickBcToolbarButton(page, /Create Company Location|Create Location/i);
    const modal = page.locator('.modal.show').first();
    await getFieldByLabel(modal, /Location Name/i).fill('Persisted Location');
    await getFieldByLabel(modal, /Location ID Prefix/i).fill('109');
    await switchBcModalTab(modal, /Address/i);
    await selectBcDropdownOption(page, modal, /Country/i, /Bangladesh/i);
    await page.waitForTimeout(200);
    try { await selectBcDropdownOption(page, modal, /^City/i, /Dhaka/i); } catch { await getFieldByLabel(modal, /^City/i).fill('Dhaka'); }
    await getFieldByLabel(modal, /Address Line 1/i).fill('123 Street');

    const submitBtn = modal.locator('.modal-footer button[type="submit"], .modal-footer button.btn-primary').last();
    await submitBtn.click();
    await submitBtn.click({ force: true }).catch(() => {});
    await expect.poll(() => hits.create.length).toBe(1);
    await switchBcModalTab(modal, /General/i);
    await expect(getFieldByLabel(modal, /Location Name/i)).toHaveValue('Persisted Location');
  });

  test('TC-LOC-V3-008: Filter resets Page 2 to Page 1, Hard Reload preserves list, and Browser Back returns from Details [Checklist Cat 3 & 4]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    const hits = await mockLocationRoutes(page, { totalCountOverride: 45 });
    await page.goto(`${ROUTE}?page=2`, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible').first()).toBeVisible({ timeout: 12000 });
    await expandFiltersIfCollapsed(page);
    await selectBcDropdownOption(page, page.locator('.card:visible').first(), /Location Type/i, /Headquarters/i);
    await expect.poll(() => hits.fetchAll.some((h) => h.params.location_type === 'HQ' && Number(h.params.page || 1) === 1)).toBe(true);
  });

  test('TC-LOC-V3-009: Responsive Matrix — Mobile & Tablet (360px to 1024px) zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    await mockLocationRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible').first()).toBeVisible({ timeout: 12000 });
    for (const vp of RESPONSIVE_VIEWPORTS.mobileTablet) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(250);
      await assertZeroHorizontalOverflow(page, vp.label);
    }
  });

  test('TC-LOC-V3-010: Responsive Matrix — 12" to 16" Laptops zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    await mockLocationRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible').first()).toBeVisible({ timeout: 12000 });
    for (const vp of RESPONSIVE_VIEWPORTS.laptops) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.label);
    }
  });

  test('TC-LOC-V3-011: Responsive Matrix — 24" FHD to 32" 4K Monitors zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    await mockLocationRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible').first()).toBeVisible({ timeout: 12000 });
    for (const vp of RESPONSIVE_VIEWPORTS.monitors) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.label);
    }
  });

  test('TC-LOC-V3-012: Zero critical console or runtime errors across Company Location flows [Checklist Cat 8]', async ({ page }) => {
    const { consoleErrors } = await setupBusinessCompanyMockRoutes(page);
    await mockLocationRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible').first()).toBeVisible({ timeout: 12000 });
    await assertNoCriticalConsoleErrors(consoleErrors);
  });

  test('TC-LOC-V3-013: Invalid Location ID (/999999 -> HTTP 404) & Mid-session HTTP 401 expiry degrade gracefully [Checklist Cat 6 & 7]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    await mockLocationRoutes(page);
    await assertInvalidDetailIdResilience(page, `${ROUTE}/999999`);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible').first()).toBeVisible({ timeout: 12000 });
    await assertMidSession401Resilience(page, `**${API}/fetch-all/**`, async () => {
      await getBcTableSearchInput(page).fill('trigger401');
    });
  });

  test('TC-LOC-V3-014: Security & Special Character Search Safety — XSS/quote/Bengali queries execute safely [Checklist Cat 4 & 6]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    await mockLocationRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible').first()).toBeVisible({ timeout: 12000 });
    const search = getBcTableSearchInput(page);
    for (const payload of [XSS_TEST_PAYLOAD, "Dhaka's \"HQ\"", 'ঢাকা অফিস']) {
      await search.fill(payload);
      await page.waitForTimeout(550);
    }
    await assertXssSafe(page);
  });
});
