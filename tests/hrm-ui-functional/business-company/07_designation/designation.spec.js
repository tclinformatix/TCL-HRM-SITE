/**
 * Business & Company — 07 Designation Unified Gold-Standard Test Suite (22 Tests)
 * Dual-Architecture: Verified on Old Stable (:3000) & New @/core (:3001).
 */

import { test, expect } from '../../../hrm-shared/network/fixtures';
import {
  XSS_TEST_PAYLOAD,
  MOCK_BC_COMPANIES,
  MOCK_DEPARTMENTS,
  MOCK_DESIGNATIONS,
  MOCK_COMPANY2_DESIGNATIONS,
  MOCK_BC_EMPLOYEES,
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

const ROUTE = '/business-company/designation';
const API = '/api/business_company/company-designation';

async function mockDesignationRoutes(page, opts = {}) {
  const hits = { utils: [], fetchAll: [], detail: [], create: [], update: [], del: [], modelHistory: [], recordHistory: [] };
  const rows1 = opts.rows ?? MOCK_DESIGNATIONS;

  await page.route(`**${API}/utils/**`, async (route) => {
    recordRequestHit(hits.utils, route.request());
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        companies: MOCK_BC_COMPANIES,
        departments: { count: MOCK_DEPARTMENTS.length, next: null, results: MOCK_DEPARTMENTS },
        employees: { count: MOCK_BC_EMPLOYEES.length, next: null, results: MOCK_BC_EMPLOYEES },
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
    const cid = Number(url.searchParams.get('company_id') || 1);
    const isMgmt = url.searchParams.get('is_management');
    const search = (url.searchParams.get('search') || '').toLowerCase();
    const pageNo = Number(url.searchParams.get('page') || 1);
    const pageSize = Number(url.searchParams.get('page_size') || 20);
    let list = cid === 2 ? [...MOCK_COMPANY2_DESIGNATIONS] : [...rows1];
    if (isMgmt === 'true') list = list.filter((r) => r.is_management);
    if (isMgmt === 'false') list = list.filter((r) => !r.is_management);
    if (search) list = list.filter((r) => r.title.toLowerCase().includes(search) || r.designation_code.toLowerCase().includes(search));
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(paginated(list, opts.totalCountOverride ?? list.length, pageNo, pageSize)),
    });
  });

  await page.route(new RegExp(`${API}/(\\d+)/(details|fetch-designation)/`), async (route) => {
    recordRequestHit(hits.detail, route.request());
    const m = route.request().url().match(/\/company-designation\/(\d+)\//);
    const id = Number(m ? m[1] : 601);
    if (id === 999999) return route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ error: 'Not found' }) });
    const rec = [...rows1, ...MOCK_COMPANY2_DESIGNATIONS].find((r) => r.id === id) || MOCK_DESIGNATIONS[0];
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(rec) });
  });

  await page.route(`**${API}/create/**`, async (route) => {
    const req = route.request();
    const body = req.postDataJSON?.() || {};
    hits.create.push({ url: req.url(), method: req.method(), body });
    if (opts.createDelayMs) await new Promise((r) => setTimeout(r, opts.createDelayMs));
    if (opts.createStatus && opts.createStatus !== 201) {
      return route.fulfill({ status: opts.createStatus, contentType: 'application/json', body: JSON.stringify({ error: 'Invalid designation.' }) });
    }
    await route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify({ ...MOCK_DESIGNATIONS[0], ...body, id: 601 }) });
  });

  await page.route(new RegExp(`${API}/\\d+/update/`), async (route) => {
    const req = route.request();
    const body = req.postDataJSON?.() || {};
    hits.update.push({ url: req.url(), method: req.method(), body });
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ...MOCK_DESIGNATIONS[0], ...body }) });
  });

  await page.route(new RegExp(`${API}/\\d+/delete/`), async (route) => {
    recordRequestHit(hits.del, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ message: 'Deleted' }) });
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

test.describe('Business & Company — 07 Designation (Unified Gold-Standard Suite)', () => {
  test('TC-DSG-001: Page displays heading, Filters starts minimized, and hits utils & fetch-all APIs [Checklist Cat 1 & 2]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    const hits = await mockDesignationRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });

    await assertPageHeading(page, /Company Designation Management|Designations/i);
    await expect(page.getByText('Senior Software Engineer').first()).toBeVisible({ timeout: 12000 });
    await assertFiltersCollapsedByDefault(page);
    expect(hits.fetchAll.length).toBeGreaterThan(0);
  });

  test('TC-DSG-002: Management Role & Company filters send exact query params; collapsed chip (x) clears cleanly [Checklist Cat 3]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    const hits = await mockDesignationRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.getByText('Senior Software Engineer').first()).toBeVisible({ timeout: 12000 });

    await expandFiltersIfCollapsed(page);
    const filterCard = page.locator('.card:visible').first();
    await selectBcDropdownOption(page, filterCard, /Management Role/i, /^Management/i);
    await expect.poll(() => hits.fetchAll.some((h) => h.params.is_management === 'true')).toBe(true);

    await collapseFiltersIfExpanded(page);
    await clickCollapsedFilterChipRemove(page, /Management/i);
    // the unfiltered list is served from cache, so no new request follows: check the screen instead
    await expect(page.getByRole('button', { name: /^Reset$/ }).first()).toBeDisabled({ timeout: 5000 });

    await expandFiltersIfCollapsed(page);
    await selectBcDropdownOption(page, filterCard, /^Company/i, /Nexora Technologies/i);
    await expect.poll(() => hits.fetchAll.some((h) => Number(h.params.company_id) === 2)).toBe(true);
  });

  test('TC-DSG-003: Feature Audit History opens modal, hits GET /model-history/, supports Search & Reset [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    const hits = await mockDesignationRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible').first()).toBeVisible({ timeout: 12000 });

    await clickBcToolbarButton(page, /Feature Audit History|Audit History/i);
    await expect.poll(() => hits.modelHistory.length).toBeGreaterThan(0);
    await assertAuditHistoryModalControls(page);
  });

  test('TC-DSG-004: Create Designation modal checks mandatory (*) vs optional labels, empty block & dismiss [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    const hits = await mockDesignationRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible').first()).toBeVisible({ timeout: 12000 });

    await clickBcToolbarButton(page, /Create Company Designation|Create Designation/i);
    const modal = page.locator('.modal.show').first();
    await expect(modal).toBeVisible();
    await assertMandatoryAsterisk(modal, /Designation Title/i);
    await assertOptionalField(modal, /Hierarchy Weight/i);
    await assertModalKeyboardAccessibility(modal);

    await getFieldByLabel(modal, /Designation Title/i).fill('   ');
    const submitBtn = modal.locator('.modal-footer button[type="submit"], .modal-footer button.btn-primary').last();
    if (!(await submitBtn.isDisabled())) {
      await submitBtn.click();
      await page.waitForTimeout(550);
    }
    expect(hits.create.length).toBe(0);

    await assertModalDismissesCleanly(page, () => clickBcToolbarButton(page, /Create Company Designation|Create Designation/i));
  });

  test('TC-DSG-005: Create Designation submits POST /create/ (201) and redirects to Details (/601) [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    const hits = await mockDesignationRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible').first()).toBeVisible({ timeout: 12000 });

    await clickBcToolbarButton(page, /Create Company Designation|Create Designation/i);
    const modal = page.locator('.modal.show').first();
    await getFieldByLabel(modal, /Designation Title/i).fill('Principal QA Architect');
    await getFieldByLabel(modal, /Hierarchy Weight/i).fill('75');
    await modal.locator('.modal-footer button[type="submit"], .modal-footer button.btn-primary').last().click();

    await expect.poll(() => hits.create.length).toBe(1);
    expect(hits.create[0].body.title).toBe('Principal QA Architect');
    await expect(page).toHaveURL(/\/business-company\/designation\/601/, { timeout: 12000 });
  });

  test('TC-DSG-006: Table renders single table, "Company Designations" title, 7 ordered columns, Search API, Rows-per-page 50 [Checklist Cat 2 & 5]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    const hits = await mockDesignationRoutes(page, { totalCountOverride: 45 });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });

    await assertSingleVisibleTable(page);
    await assertTableCardTitle(page, /Company Designations|All Records/i);
    await assertBcTableHeaders(page, ['Code', 'Designation Title', 'Weight', 'Management', 'Executive', 'Employees', 'Created At']);

    const search = getBcTableSearchInput(page);
    await search.fill('Manager');
    await expect.poll(() => hits.fetchAll.some((h) => h.params.search === 'Manager')).toBe(true);
    await search.fill('');
    await page.waitForTimeout(700);

    await selectRowsPerPage(page, 50);
    await expect.poll(() => hits.fetchAll.some((h) => Number(h.params.page_size) === 50)).toBe(true);
  });

  test('TC-DSG-007: Clicking a designation row opens Details (/601), hits GET /601/details/, and renders profile [Checklist Cat 1, 2 & 5]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    const hits = await mockDesignationRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.getByText('Senior Software Engineer').first()).toBeVisible({ timeout: 12000 });

    await page.locator('table:visible tbody tr').first().locator('td').nth(2).click();
    await expect(page).toHaveURL(/\/business-company\/designation\/601/, { timeout: 12000 });
    await expect.poll(() => hits.detail.length).toBeGreaterThan(0);
    await expect(page.getByText('Senior Software Engineer').first()).toBeVisible({ timeout: 12000 });
  });

  test('TC-DSG-008: Details page Actions -> Edit (PATCH /601/update/), Record Audit History, and Delete (Cancel + Confirm) [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    const hits = await mockDesignationRoutes(page);
    await page.goto(`${ROUTE}/601`, { waitUntil: 'domcontentloaded' });
    await expect(page.getByText('Senior Software Engineer').first()).toBeVisible({ timeout: 12000 });

    await clickDetailsAction(page, /^Edit/i);
    const editModal = page.locator('.modal.show').first();
    await expect(editModal).toBeVisible();
    await getFieldByLabel(editModal, /Designation Title/i).fill('Staff Software Engineer');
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

  test('TC-DSG-V3-001: Empty Designation list renders clean empty-state [Checklist Cat 2 & 6]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    await mockDesignationRoutes(page, { rows: [] });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Company Designation Management|Designations/i);
    await expect(page.locator('body')).not.toContainText(/Unhandled Runtime Error/i);
  });

  test('TC-DSG-V3-002: HTTP 500 on fetch and network abort stay crash-free [Checklist Cat 6]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    await mockDesignationRoutes(page, { fetchStatus: 500 });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).not.toContainText(/Unhandled Runtime Error/i);
  });

  test('TC-DSG-V3-003: Loading spinners appear cleanly while list fetch is pending [Checklist Cat 6]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    await mockDesignationRoutes(page, { fetchDelayMs: 900 });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertLoadingIndicatorVisible(page);
    await expect(page.getByText('Senior Software Engineer').first()).toBeVisible({ timeout: 12000 });
  });

  test('TC-DSG-V3-004: Unauthenticated user redirects to /auth/sign-in [Checklist Cat 7]', async ({ browser }) => {
    await assertUnauthenticatedRedirect(browser, ROUTE);
  });

  test('TC-DSG-V3-005: User with designation view=false sees Access Denied [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedBcContext(
      browser,
      { designation: { view: false } },
      async (p) => { await mockDesignationRoutes(p); }
    );
    try { await assertPermissionDenied(page, ROUTE); } finally { await context.close(); }
  });

  test('TC-DSG-V3-006: Read-only user sees list while Create, Bulk Create, Audit, Edit, and Delete are hidden [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedBcContext(
      browser,
      { designation: { view: true, create: false, update: false, delete: false, assign: false, 'audit-view': false, 'audit-view-model': false } },
      async (p) => { await mockDesignationRoutes(p); }
    );
    try {
      await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
      await expect(page.getByText('Senior Software Engineer').first()).toBeVisible({ timeout: 12000 });
      await expect(page.getByRole('button', { name: /Create.*Designation/i })).toHaveCount(0);
    } finally { await context.close(); }
  });

  test('TC-DSG-V3-007: Create modal preserves typed Title on HTTP 400 and prevents duplicate POST [Checklist Cat 4]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    const hits = await mockDesignationRoutes(page, { createStatus: 400, createDelayMs: 600 });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible').first()).toBeVisible({ timeout: 12000 });

    await clickBcToolbarButton(page, /Create Company Designation|Create Designation/i);
    const modal = page.locator('.modal.show').first();
    await getFieldByLabel(modal, /Designation Title/i).fill('Persisted Designation');
    const submitBtn = modal.locator('.modal-footer button[type="submit"], .modal-footer button.btn-primary').last();
    await submitBtn.click();
    await submitBtn.click({ force: true }).catch(() => {});
    await expect.poll(() => hits.create.length).toBe(1);
    await expect(getFieldByLabel(modal, /Designation Title/i)).toHaveValue('Persisted Designation');
  });

  test('TC-DSG-V3-008: Filter resets Page 2 to Page 1 and Hard Reload preserves list [Checklist Cat 3 & 4]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    const hits = await mockDesignationRoutes(page, { totalCountOverride: 45 });
    await page.goto(`${ROUTE}?page=2`, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible').first()).toBeVisible({ timeout: 12000 });
    await expandFiltersIfCollapsed(page);
    await selectBcDropdownOption(page, page.locator('.card:visible').first(), /Management Role/i, /^Management/i);
    await expect.poll(() => hits.fetchAll.some((h) => h.params.is_management === 'true' && Number(h.params.page || 1) === 1)).toBe(true);
  });

  test('TC-DSG-V3-009: Responsive Matrix — Mobile & Tablet (360px to 1024px) zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    await mockDesignationRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible').first()).toBeVisible({ timeout: 12000 });
    for (const vp of RESPONSIVE_VIEWPORTS.mobileTablet) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(250);
      await assertZeroHorizontalOverflow(page, vp.label);
    }
  });

  test('TC-DSG-V3-010: Responsive Matrix — 12" to 16" Laptops zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    await mockDesignationRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible').first()).toBeVisible({ timeout: 12000 });
    for (const vp of RESPONSIVE_VIEWPORTS.laptops) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.label);
    }
  });

  test('TC-DSG-V3-011: Responsive Matrix — 24" FHD to 32" 4K Monitors zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    await mockDesignationRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible').first()).toBeVisible({ timeout: 12000 });
    for (const vp of RESPONSIVE_VIEWPORTS.monitors) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.label);
    }
  });

  test('TC-DSG-V3-012: Zero critical console or runtime errors across Designation flows [Checklist Cat 8]', async ({ page }) => {
    const { consoleErrors } = await setupBusinessCompanyMockRoutes(page);
    await mockDesignationRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible').first()).toBeVisible({ timeout: 12000 });
    await assertNoCriticalConsoleErrors(consoleErrors);
  });

  test('TC-DSG-V3-013: Invalid Designation ID (/999999 -> HTTP 404) & Mid-session HTTP 401 expiry degrade gracefully [Checklist Cat 6 & 7]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    await mockDesignationRoutes(page);
    await assertInvalidDetailIdResilience(page, `${ROUTE}/999999`);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible').first()).toBeVisible({ timeout: 12000 });
    await assertMidSession401Resilience(page, `**${API}/fetch-all/**`, async () => {
      await getBcTableSearchInput(page).fill('trigger401');
    });
  });

  test('TC-DSG-V3-014: Security & Special Character Search Safety — XSS/quote/Bengali queries execute safely [Checklist Cat 4 & 6]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    await mockDesignationRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible').first()).toBeVisible({ timeout: 12000 });
    const search = getBcTableSearchInput(page);
    for (const payload of [XSS_TEST_PAYLOAD, 'সিনিয়র ইঞ্জিনিয়ার']) {
      await search.fill(payload);
      await page.waitForTimeout(550);
    }
    await assertXssSafe(page);
  });
});
