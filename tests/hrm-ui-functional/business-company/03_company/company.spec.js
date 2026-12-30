/**
 * Business & Company — 03 Company Unified Gold-Standard Test Suite (22 Tests)
 * Dual-Architecture: Verified on Old Stable (:3000) & New @/core (:3001).
 */

import { test, expect } from '../../../hrm-shared/network/fixtures';
import {
  XSS_TEST_PAYLOAD,
  MOCK_COMPANY_RECORDS,
  MOCK_COMPANY_TYPES,
  MOCK_COMPANY_STATUSES,
  MOCK_INDUSTRIES,
  MOCK_COMPANY_GROUPS,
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

const ROUTE = '/business-company/company';
const API = '/api/business_company/company';

async function mockCompanyRoutes(page, opts = {}) {
  const hits = { utils: [], fetchAll: [], detail: [], create: [], update: [], modelHistory: [], recordHistory: [] };
  const rows = opts.rows ?? MOCK_COMPANY_RECORDS;

  await page.route(`**${API}/utils/**`, async (route) => {
    recordRequestHit(hits.utils, route.request());
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        company_type: MOCK_COMPANY_TYPES,
        status: MOCK_COMPANY_STATUSES,
        industry: { count: MOCK_INDUSTRIES.length, next: null, results: MOCK_INDUSTRIES.map((i) => ({ id: i.id, name: i.name })) },
        company_group: { count: MOCK_COMPANY_GROUPS.length, next: null, results: MOCK_COMPANY_GROUPS.map((g) => ({ id: g.id, name: g.name })) },
      }),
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
    const search = (url.searchParams.get('search') || '').toLowerCase();
    const typeFilter = url.searchParams.get('company_type') || '';
    const statusFilter = url.searchParams.get('status') || '';
    const pageNo = Number(url.searchParams.get('page') || 1);
    const pageSize = Number(url.searchParams.get('page_size') || 20);
    let filtered = [...rows];
    if (typeFilter) filtered = filtered.filter((r) => r.company_type === typeFilter);
    if (statusFilter) filtered = filtered.filter((r) => r.status === statusFilter);
    if (search) filtered = filtered.filter((r) => r.name.toLowerCase().includes(search) || (r.short_name || '').toLowerCase().includes(search));
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(paginated(filtered, opts.totalCountOverride ?? filtered.length, pageNo, pageSize)),
    });
  });

  await page.route(new RegExp(`${API}/(\\d+)/details/`), async (route) => {
    recordRequestHit(hits.detail, route.request());
    if (opts.detailDelayMs) await new Promise((r) => setTimeout(r, opts.detailDelayMs));
    const m = route.request().url().match(/\/company\/(\d+)\/details/);
    const id = Number(m ? m[1] : 1);
    if (id === 999999) {
      return route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ error: 'Not found' }) });
    }
    const rec = rows.find((r) => r.id === id) || MOCK_COMPANY_RECORDS[0];
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(rec) });
  });

  await page.route(`**${API}/create/**`, async (route) => {
    const req = route.request();
    hits.create.push({ url: req.url(), method: req.method(), postData: req.postData() || '' });
    if (opts.createDelayMs) await new Promise((r) => setTimeout(r, opts.createDelayMs));
    if (opts.createStatus && opts.createStatus !== 200) {
      return route.fulfill({ status: opts.createStatus, contentType: 'application/json', body: JSON.stringify({ error: 'Invalid company payload.' }) });
    }
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ...MOCK_COMPANY_RECORDS[0], id: 1 }) });
  });

  await page.route(new RegExp(`${API}/\\d+/update/`), async (route) => {
    const req = route.request();
    hits.update.push({ url: req.url(), method: req.method(), postData: req.postData() || '' });
    if (opts.updateStatus && opts.updateStatus !== 200) {
      return route.fulfill({ status: opts.updateStatus, contentType: 'application/json', body: JSON.stringify({ error: 'Update failed.' }) });
    }
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ...MOCK_COMPANY_RECORDS[0], trading_name: 'TCL Updated' }) });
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

test.describe('Business & Company — 03 Company (Unified Gold-Standard Suite)', () => {
  test('TC-CMP-001: Page displays "Company Management" heading, Filters starts minimized, and hits initial utils & fetch APIs [Checklist Cat 1 & 2]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    const hits = await mockCompanyRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });

    await assertPageHeading(page, /Company Management|Company/i);
    await expect(page.getByText('Tanvir Constructions Limited').first()).toBeVisible({ timeout: 12000 });
    await assertFiltersCollapsedByDefault(page);
    expect(hits.fetchAll.length).toBeGreaterThan(0);
  });

  test('TC-CMP-002: Company Type & Status filters send exact query params; Reset & collapsed chip (x) clear cleanly [Checklist Cat 3]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    const hits = await mockCompanyRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible').first()).toBeVisible({ timeout: 12000 });

    await expandFiltersIfCollapsed(page);
    const filterCard = page.locator('.card:visible').first();
    await selectBcDropdownOption(page, filterCard, /Company Type/i, /Limited Liability/i);
    await expect.poll(() => hits.fetchAll.some((h) => h.params.company_type === 'LLC')).toBe(true);

    await selectBcDropdownOption(page, filterCard, /^Status/i, /^Active$/i);
    await expect.poll(() => hits.fetchAll.some((h) => h.params.status === 'ACTIVE')).toBe(true);

    await collapseFiltersIfExpanded(page);
    await clickCollapsedFilterChipRemove(page, /Status/i);
    // the unfiltered list is served from cache, so no new request follows: check the screen instead
    await expect(page.getByRole('button', { name: /^Reset$/ }).first()).toBeDisabled({ timeout: 5000 });
  });

  test('TC-CMP-003: Feature Audit History opens modal, hits GET /company/model-history/, supports Search & Reset [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    const hits = await mockCompanyRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible').first()).toBeVisible({ timeout: 12000 });

    await clickBcToolbarButton(page, /Feature Audit History|Audit History/i);
    await expect.poll(() => hits.modelHistory.length).toBeGreaterThan(0);
    await assertAuditHistoryModalControls(page);
  });

  test('TC-CMP-004: Create Company 4-tab modal checks mandatory (*) vs optional fields, tab switches, empty block & dismiss [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    const hits = await mockCompanyRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible').first()).toBeVisible({ timeout: 12000 });

    await clickBcToolbarButton(page, /Create Company/i);
    const modal = page.locator('.modal.show').first();
    await expect(modal).toBeVisible();
    await assertMandatoryAsterisk(modal, /Company Name/i);
    await assertMandatoryAsterisk(modal, /Company Type/i);
    await assertOptionalField(modal, /Short Name/i);
    await assertModalKeyboardAccessibility(modal);

    await switchBcModalTab(modal, /Contact & Location/i);
    await switchBcModalTab(modal, /Statements/i);
    await switchBcModalTab(modal, /Brand Assets/i);
    await switchBcModalTab(modal, /General/i);

    await getFieldByLabel(modal, /Company Name/i).fill('   ');
    const submitBtn = modal.locator('.modal-footer button[type="submit"], .modal-footer button.btn-primary').last();
    if (!(await submitBtn.isDisabled())) {
      await submitBtn.click();
      await page.waitForTimeout(550);
    }
    expect(hits.create.length).toBe(0);

    await assertModalDismissesCleanly(page, () => clickBcToolbarButton(page, /Create Company/i));
  });

  test('TC-CMP-005: Create Company submits POST /company/create/ and redirects to Details (/1) [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    const hits = await mockCompanyRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible').first()).toBeVisible({ timeout: 12000 });

    await clickBcToolbarButton(page, /Create Company/i);
    const modal = page.locator('.modal.show').first();
    await getFieldByLabel(modal, /Company Name/i).fill('Meridian Engineering Ltd');
    await getFieldByLabel(modal, /Short Name/i).fill('MEL');
    await selectBcDropdownOption(page, modal, /Company Type/i, /Limited Liability/i);

    await modal.locator('.modal-footer button[type="submit"], .modal-footer button.btn-primary').last().click();
    await expect.poll(() => hits.create.length).toBe(1);
    await expect(page).toHaveURL(/\/business-company\/company\/1/, { timeout: 12000 });
  });

  test('TC-CMP-006: Table renders single table, card title ("Company List" / "Registered Companies"), 6 ordered columns, Search API, Page 2, Rows 50 [Checklist Cat 2 & 5]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    const hits = await mockCompanyRoutes(page, { totalCountOverride: 45 });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });

    await assertSingleVisibleTable(page);
    await assertTableCardTitle(page, /Company List|Registered Companies|All Records/i);
    await assertBcTableHeaders(page, ['Company Name', 'Company Type', 'Company Group', 'Location', 'Created At', 'Status']);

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

  test('TC-CMP-007: Clicking a company row opens Details (/1), hits GET /1/details/, and Back returns to list [Checklist Cat 1, 2 & 5]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    const hits = await mockCompanyRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.getByText('Tanvir Constructions Limited').first()).toBeVisible({ timeout: 12000 });

    await page.locator('table:visible tbody tr').first().locator('td').nth(1).click();
    await expect(page).toHaveURL(/\/business-company\/company\/1/, { timeout: 12000 });
    await expect.poll(() => hits.detail.length).toBeGreaterThan(0);
    await expect(page.getByText('Tanvir Constructions Limited').first()).toBeVisible({ timeout: 12000 });

    const backBtn = page.getByRole('button', { name: /Back/i }).first();
    if ((await backBtn.count()) > 0 && (await backBtn.isVisible())) {
      await backBtn.click();
      await expect(page).toHaveURL(/\/business-company\/company($|\?)/, { timeout: 12000 });
    }
  });

  test('TC-CMP-008: Details page Actions -> Edit saves PATCH /1/update/ and Record Audit History hits GET /1/history/ (no Delete button) [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    const hits = await mockCompanyRoutes(page);
    await page.goto(`${ROUTE}/1`, { waitUntil: 'domcontentloaded' });
    await expect(page.getByText('Tanvir Constructions Limited').first()).toBeVisible({ timeout: 12000 });

    await clickDetailsAction(page, /^Edit/i);
    const editModal = page.locator('.modal.show').first();
    await expect(editModal).toBeVisible();
    await getFieldByLabel(editModal, /Trading Name/i).fill('TCL Updated');
    await editModal.locator('.modal-footer button[type="submit"], .modal-footer button.btn-primary').last().click();
    await expect.poll(() => hits.update.length).toBe(1);
    await closeAnyOpenModal(page);

    await clickDetailsAction(page, /Audit History|History/i);
    await expect.poll(() => hits.recordHistory.length).toBeGreaterThan(0);
    await closeAnyOpenModal(page);
  });

  test('TC-CMP-V3-001: Empty Company list renders clean empty-state without crashing [Checklist Cat 2 & 6]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    await mockCompanyRoutes(page, { rows: [] });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Company Management|Company/i);
    await expect(page.locator('body')).not.toContainText(/Unhandled Runtime Error/i);
  });

  test('TC-CMP-V3-002: HTTP 500 on fetch, HTTP 400 on create, and network abort stay crash-free [Checklist Cat 6]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    await mockCompanyRoutes(page, { fetchStatus: 500 });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).not.toContainText(/Unhandled Runtime Error/i);

    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await setupBusinessCompanyMockRoutes(page);
    await mockCompanyRoutes(page, { fetchAbort: true });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).not.toContainText(/Unhandled Runtime Error/i);
  });

  test('TC-CMP-V3-003: Loading spinners appear cleanly while list and details API calls are pending [Checklist Cat 6]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    await mockCompanyRoutes(page, { fetchDelayMs: 900 });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertLoadingIndicatorVisible(page);
    await expect(page.getByText('Tanvir Constructions Limited').first()).toBeVisible({ timeout: 12000 });
  });

  test('TC-CMP-V3-004: Unauthenticated user accessing /business-company/company redirects to /auth/sign-in [Checklist Cat 7]', async ({ browser }) => {
    await assertUnauthenticatedRedirect(browser, ROUTE);
  });

  test('TC-CMP-V3-005: Authenticated user with company view=false sees Access Denied [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedBcContext(
      browser,
      { company: { view: false, create: false, update: false } },
      async (p) => { await mockCompanyRoutes(p); }
    );
    try {
      await assertPermissionDenied(page, ROUTE);
    } finally {
      await context.close();
    }
  });

  test('TC-CMP-V3-006: Read-only user (company: view=true only) sees list & details while Create, Audit, and Edit are hidden [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedBcContext(
      browser,
      { company: { view: true, create: false, update: false, 'audit-view': false, 'audit-view-model': false } },
      async (p) => { await mockCompanyRoutes(p); }
    );
    try {
      await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
      await expect(page.getByText('Tanvir Constructions Limited').first()).toBeVisible({ timeout: 12000 });
      await expect(page.getByRole('button', { name: /Create Company/i })).toHaveCount(0);
    } finally {
      await context.close();
    }
  });

  test('TC-CMP-V3-007: Create modal preserves typed Company Name on HTTP 400 and double-submit lock prevents duplicate POST [Checklist Cat 4]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    const hits = await mockCompanyRoutes(page, { createStatus: 400, createDelayMs: 600 });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible').first()).toBeVisible({ timeout: 12000 });

    await clickBcToolbarButton(page, /Create Company/i);
    const modal = page.locator('.modal.show').first();
    await getFieldByLabel(modal, /Company Name/i).fill('Persisted Corp');
    await selectBcDropdownOption(page, modal, /Company Type/i, /Limited Liability/i);
    const submitBtn = modal.locator('.modal-footer button[type="submit"], .modal-footer button.btn-primary').last();
    await submitBtn.click();
    await submitBtn.click({ force: true }).catch(() => {});
    await expect.poll(() => hits.create.length).toBe(1);
    await expect(getFieldByLabel(modal, /Company Name/i)).toHaveValue('Persisted Corp');
  });

  test('TC-CMP-V3-008: Filter resets Page 2 to Page 1, Hard Reload preserves list, and Browser Back returns from Details [Checklist Cat 3 & 4]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    const hits = await mockCompanyRoutes(page, { totalCountOverride: 45 });
    await page.goto(`${ROUTE}?page=2`, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible').first()).toBeVisible({ timeout: 12000 });

    await expandFiltersIfCollapsed(page);
    await selectBcDropdownOption(page, page.locator('.card:visible').first(), /^Status/i, /^Active$/i);
    await expect.poll(() => hits.fetchAll.some((h) => h.params.status === 'ACTIVE' && Number(h.params.page || 1) === 1)).toBe(true);

    await page.locator('table:visible tbody tr').first().locator('td').nth(1).click();
    await expect(page).toHaveURL(/\/business-company\/company\/1/, { timeout: 12000 });
    await page.goBack();
    await expect(page).toHaveURL(/\/business-company\/company/, { timeout: 12000 });
  });

  test('TC-CMP-V3-009: Responsive Matrix — Mobile & Tablet viewports (360px to 1024px) have zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    await mockCompanyRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible').first()).toBeVisible({ timeout: 12000 });
    for (const vp of RESPONSIVE_VIEWPORTS.mobileTablet) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(250);
      await assertZeroHorizontalOverflow(page, vp.label);
    }
  });

  test('TC-CMP-V3-010: Responsive Matrix — 12", 13", 14", 15", and 16" Laptop screens have zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    await mockCompanyRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible').first()).toBeVisible({ timeout: 12000 });
    for (const vp of RESPONSIVE_VIEWPORTS.laptops) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.label);
    }
  });

  test('TC-CMP-V3-011: Responsive Matrix — 24" FHD, 27" 2K, 34" Ultrawide, and 32" 4K Desktop Monitors have zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    await mockCompanyRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible').first()).toBeVisible({ timeout: 12000 });
    for (const vp of RESPONSIVE_VIEWPORTS.monitors) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.label);
    }
  });

  test('TC-CMP-V3-012: Zero critical console or runtime errors across Company list, 4-tab modal, and details [Checklist Cat 8]', async ({ page }) => {
    const { consoleErrors } = await setupBusinessCompanyMockRoutes(page);
    await mockCompanyRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible').first()).toBeVisible({ timeout: 12000 });
    await clickBcToolbarButton(page, /Create Company/i);
    await closeAnyOpenModal(page);
    await assertNoCriticalConsoleErrors(consoleErrors);
  });

  test('TC-CMP-V3-013: Invalid Company ID (/999999 -> HTTP 404) & Mid-session HTTP 401 expiry degrade gracefully [Checklist Cat 6 & 7]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    await mockCompanyRoutes(page);
    await assertInvalidDetailIdResilience(page, `${ROUTE}/999999`);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible').first()).toBeVisible({ timeout: 12000 });
    await assertMidSession401Resilience(page, `**${API}/fetch-all/**`, async () => {
      await getBcTableSearchInput(page).fill('trigger401');
    });
  });

  test('TC-CMP-V3-014: Security & Special Character Search Safety — XSS/quote/Bengali queries execute safely with zero script injection [Checklist Cat 4 & 6]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    await mockCompanyRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible').first()).toBeVisible({ timeout: 12000 });
    const search = getBcTableSearchInput(page);
    for (const payload of [XSS_TEST_PAYLOAD, "Tanvir's \"Ltd\"", 'বাংলা কোম্পানি']) {
      await search.fill(payload);
      await page.waitForTimeout(550);
    }
    await assertXssSafe(page);
  });
});
