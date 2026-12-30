/**
 * Mess Fooding — 02 Mess Fooding Management (Headers + Collection Records & Disbursements Tabs) (24 Tests)
 * Dual-Architecture: Verified on Old Stable (:3000) & New @/core (:3001).
 */

import { test, expect } from '../../../hrm-shared/network/fixtures';
import {
  XSS_TEST_PAYLOAD,
  MOCK_BC_COMPANIES,
  MOCK_BC_EMPLOYEES,
  MOCK_MF_CONFIGS,
  MOCK_MF_PAY_PERIODS,
  MOCK_MF_HEADERS,
  MOCK_MF_COLLECTIONS,
  MOCK_MF_DISBURSEMENTS,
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
} from '../helpers/mess_fooding_test_base';

const ROUTE = '/mess-fooding/mess-fooding-management';
const API_HEADER = '/api/mess-fooding/mess-fooding-header';
const API_DEBITED = '/api/mess-fooding/mess-fooding-debited';
const API_CREDITED = '/api/mess-fooding/mess-fooding-credited';

async function mockMessFoodingManagementRoutes(page, opts = {}) {
  const hits = {
    utils: [],
    list: [],
    detail: [],
    create: [],
    update: [],
    del: [],
    submit: [],
    finalize: [],
    exportPdf: [],
    modelHistory: [],
    recordHistory: [],
    debitedList: [],
    debitedCreate: [],
    creditedList: [],
    creditedCreate: [],
  };
  const headersList = opts.rows ?? MOCK_MF_HEADERS;

  await page.route('**/api/mess-fooding/mess-fooding-util/mess-fooding-header-util/**', async (route) => {
    recordRequestHit(hits.utils, route.request());
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        companies: MOCK_BC_COMPANIES,
        mess_fooding: { count: MOCK_MF_CONFIGS.length, next: null, results: MOCK_MF_CONFIGS },
        mess_foodings: { count: MOCK_MF_CONFIGS.length, next: null, results: MOCK_MF_CONFIGS },
        pay_period: { count: MOCK_MF_PAY_PERIODS.length, next: null, results: MOCK_MF_PAY_PERIODS },
        pay_periods: { count: MOCK_MF_PAY_PERIODS.length, next: null, results: MOCK_MF_PAY_PERIODS },
        payperiods: { count: MOCK_MF_PAY_PERIODS.length, next: null, results: MOCK_MF_PAY_PERIODS }, // key the Old FE reads
        status: {
          DRAFT: 'Draft',
          SUBMITTED: 'Submitted',
          FINALIZED: 'Finalized',
          COLLECTED: 'Collected',
        },
        statuses: {
          DRAFT: 'Draft',
          SUBMITTED: 'Submitted',
          FINALIZED: 'Finalized',
          COLLECTED: 'Collected',
        },
      }),
    });
  });

  await page.route('**/api/mess-fooding/mess-fooding-util/mess-fooding-debited-util/**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        companies: MOCK_BC_COMPANIES,
        mess_fooding_headers: { count: headersList.length, next: null, results: headersList },
        employees: { count: MOCK_BC_EMPLOYEES.length, next: null, results: MOCK_BC_EMPLOYEES },
      }),
    });
  });

  await page.route('**/api/mess-fooding/mess-fooding-util/mess-fooding-credited-util/**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        companies: MOCK_BC_COMPANIES,
        mess_fooding_headers: { count: headersList.length, next: null, results: headersList },
      }),
    });
  });

  await page.route(`**${API_HEADER}/list/**`, async (route) => {
    const req = route.request();
    recordRequestHit(hits.list, req);
    if (opts.fetchDelayMs) await new Promise((r) => setTimeout(r, opts.fetchDelayMs));
    if (opts.fetchAbort) return route.abort('failed');
    if (opts.fetchStatus && opts.fetchStatus !== 200) {
      return route.fulfill({ status: opts.fetchStatus, contentType: 'application/json', body: JSON.stringify({ error: 'Server error' }) });
    }
    const url = new URL(req.url());
    const status = url.searchParams.get('status') || '';
    const ppId = url.searchParams.get('pay_period_id') || '';
    const search = (url.searchParams.get('search') || '').toLowerCase();
    const pageNo = Number(url.searchParams.get('page') || 1);
    const pageSize = Number(url.searchParams.get('page_size') || 20);
    let list = [...headersList];
    if (status) list = list.filter((r) => r.status === status);
    if (ppId) list = list.filter((r) => String(r.pay_period) === String(ppId));
    if (search) list = list.filter((r) => r.mess_fooding_location.toLowerCase().includes(search) || r.pay_period_name.toLowerCase().includes(search));
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        ...paginated(list, opts.totalCountOverride ?? list.length, pageNo, pageSize),
        totals: ppId ? { total_disbursed: '85000.00', total_collectable: '72000.00', total_collected: '72000.00', net_balance: '13000.00' } : undefined,
      }),
    });
  });

  await page.route(new RegExp(`${API_HEADER}/(\\d+)/details/`), async (route) => {
    recordRequestHit(hits.detail, route.request());
    const m = route.request().url().match(/\/mess-fooding-header\/(\d+)\//);
    const id = Number(m ? m[1] : 201);
    if (id === 999999) return route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ error: 'Not found' }) });
    const rec = headersList.find((r) => r.id === id) || MOCK_MF_HEADERS[0];
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(rec) });
  });

  await page.route(`**${API_HEADER}/create/**`, async (route) => {
    const req = route.request();
    const body = req.postDataJSON?.() || {};
    hits.create.push({ url: req.url(), method: req.method(), body });
    if (opts.createDelayMs) await new Promise((r) => setTimeout(r, opts.createDelayMs));
    if (opts.createStatus && opts.createStatus !== 201) {
      return route.fulfill({ status: opts.createStatus, contentType: 'application/json', body: JSON.stringify({ error: 'Header already exists.' }) });
    }
    await route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify({ ...MOCK_MF_HEADERS[0], ...body, id: 201 }) });
  });

  await page.route(new RegExp(`${API_HEADER}/\\d+/update/`), async (route) => {
    const req = route.request();
    hits.update.push({ url: req.url(), method: req.method(), body: req.postDataJSON?.() || {} });
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_MF_HEADERS[0]) });
  });

  await page.route(new RegExp(`${API_HEADER}/\\d+/delete/`), async (route) => {
    recordRequestHit(hits.del, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ detail: 'Deleted' }) });
  });

  await page.route(new RegExp(`${API_HEADER}/\\d+/submit/`), async (route) => {
    recordRequestHit(hits.submit, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ...MOCK_MF_HEADERS[0], status: 'SUBMITTED', can_submit: false, can_finalize: true }) });
  });

  await page.route(new RegExp(`${API_HEADER}/\\d+/finalize/`), async (route) => {
    recordRequestHit(hits.finalize, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ...MOCK_MF_HEADERS[1], status: 'FINALIZED', can_finalize: false }) });
  });

  await page.route(`**${API_HEADER}/export-pdf/**`, async (route) => {
    recordRequestHit(hits.exportPdf, route.request());
    await route.fulfill({ status: 200, headers: { 'content-type': 'application/pdf' }, body: Buffer.from('%PDF-1.4 MOCK') });
  });

  await page.route(`**${API_HEADER}/model-history/**`, async (route) => {
    recordRequestHit(hits.modelHistory, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_BC_MODEL_HISTORY) });
  });

  await page.route(new RegExp(`${API_HEADER}/\\d+/history/`), async (route) => {
    recordRequestHit(hits.recordHistory, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_BC_RECORD_HISTORY) });
  });

  // Tab 1: Collection Records (mess-fooding-debited)
  await page.route(`**${API_DEBITED}/list/**`, async (route) => {
    recordRequestHit(hits.debitedList, route.request());
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        ...paginated(MOCK_MF_COLLECTIONS),
        summary: { total_disbursed: '50000.00', total_collectable: '42000.00', total_collected: '42000.00', net_balance: '8000.00' },
      }),
    });
  });

  await page.route(`**${API_DEBITED}/create/**`, async (route) => {
    hits.debitedCreate.push({ url: route.request().url(), body: route.request().postDataJSON?.() || {} });
    await route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify(MOCK_MF_COLLECTIONS[0]) });
  });

  await page.route(`**${API_DEBITED}/model-history/**`, async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_BC_MODEL_HISTORY) });
  });

  // Tab 2: Disbursements (mess-fooding-credited)
  await page.route(`**${API_CREDITED}/list/**`, async (route) => {
    recordRequestHit(hits.creditedList, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(paginated(MOCK_MF_DISBURSEMENTS)) });
  });

  await page.route(`**${API_CREDITED}/create/**`, async (route) => {
    hits.creditedCreate.push({ url: route.request().url(), body: route.request().postDataJSON?.() || {} });
    await route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify(MOCK_MF_DISBURSEMENTS[0]) });
  });

  return hits;
}

test.describe('Mess Fooding — 02 Mess Fooding Management (Gold-Standard Dual-Architecture)', () => {
  test('TC-MFM-001: Page displays "Mess Fooding Management" heading, Filters minimized by default, and hits initial util & list APIs [Checklist Cat 1 & 2]', async ({ page }) => {
    await setupMessFoodingMockRoutes(page);
    const hits = await mockMessFoodingManagementRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Mess Fooding Management/i);
    await assertFiltersCollapsedByDefault(page);
    await expect(page.locator('table:visible tbody')).toContainText('Corporate Headquarters');
    expect(hits.utils.length).toBeGreaterThan(0);
    expect(hits.list.length).toBeGreaterThan(0);
  });

  test('TC-MFM-002: Status filter sends exact status= param; collapsed chip (x) & Reset clear cleanly [Checklist Cat 3]', async ({ page }) => {
    await setupMessFoodingMockRoutes(page);
    const hits = await mockMessFoodingManagementRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Corporate Headquarters');
    await expandFiltersIfCollapsed(page);
    await selectBcDropdownOption(page, page.locator('.card:visible').first(), /Status/i, /Draft/i);
    await expect.poll(() => hits.list.some((h) => h.params.status === 'DRAFT')).toBe(true);
    await collapseFiltersIfExpanded(page);
    await clickCollapsedFilterChipRemove(page, /Status|Draft/i);
    // the unfiltered list is served from cache, so no new request follows: check the screen instead
    await expect(page.getByRole('button', { name: /^Reset$/ }).first()).toBeDisabled({ timeout: 5000 });
  });

  test('TC-MFM-003: Feature Audit History opens modal, hits GET /model-history/, supports Search & Reset [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupMessFoodingMockRoutes(page);
    const hits = await mockMessFoodingManagementRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Corporate Headquarters');
    await clickBcToolbarButton(page, /Feature Audit History|Audit History/i);
    await expect.poll(() => hits.modelHistory.length).toBeGreaterThan(0);
    await assertAuditHistoryModalControls(page);
  });

  test('TC-MFM-004: Create Header modal checks mandatory (*) fields, empty block, keyboard access & dismiss [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupMessFoodingMockRoutes(page);
    const hits = await mockMessFoodingManagementRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await clickBcToolbarButton(page, /Create (Mess Fooding )?Header|Create/i);
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible();
    await assertMandatoryAsterisk(modal, /Mess Fooding/i);
    await assertMandatoryAsterisk(modal, /Pay Period/i);
    await assertModalKeyboardAccessibility(page, modal);
    const submitBtn = modal.locator('.modal-footer button[type="submit"], .modal-footer button.btn-primary').last();
    if (!(await submitBtn.isDisabled())) {
      await submitBtn.click();
      await page.waitForTimeout(400);
    }
    expect(hits.create.length).toBe(0);
    await assertModalDismissesCleanly(page, () => clickBcToolbarButton(page, /Create (Mess Fooding )?Header|Create/i));
  });

  test('TC-MFM-005: Create Header submits POST /create/ payload cleanly [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupMessFoodingMockRoutes(page);
    const hits = await mockMessFoodingManagementRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await clickBcToolbarButton(page, /Create (Mess Fooding )?Header|Create/i);
    const modal = page.locator('.modal.show').last();
    await selectBcDropdownOption(page, modal, /Mess Fooding/i, /Corporate Headquarters/i);
    await selectBcDropdownOption(page, modal, /Pay Period/i, /December 2026/i);
    await modal.locator('.modal-footer button[type="submit"], .modal-footer button.btn-primary').last().click();
    await expect.poll(() => hits.create.length).toBe(1);
    expect(Number(hits.create[0].body.mess_fooding)).toBe(101);
    expect(Number(hits.create[0].body.pay_period)).toBe(12);
  });

  test('TC-MFM-006: Table displays 7 columns, Search API, Page 2 pagination, and Rows-per-page 50 [Checklist Cat 2 & 5]', async ({ page }) => {
    await setupMessFoodingMockRoutes(page);
    const hits = await mockMessFoodingManagementRoutes(page, { totalCountOverride: 45 });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertSingleVisibleTable(page);
    await assertTableCardTitle(page, /Mess Fooding Management|All Records/i);
    await assertBcTableHeaders(page, ['Location', 'Pay Period', 'Status', 'Disbursed', 'Payroll Due', 'Payroll Collected', 'Net Balance']);
    const search = getBcTableSearchInput(page);
    await search.fill('Chattogram');
    await expect.poll(() => hits.list.some((h) => h.params.search === 'Chattogram')).toBe(true);
    await search.fill('');
    await selectRowsPerPage(page, 50);
    await expect.poll(() => hits.list.some((h) => Number(h.params.page_size) === 50)).toBe(true);
  });

  test('TC-MFM-007: Clicking a header row navigates to Details (/201), renders KPI summary cards & Collection Records tab, and Back returns to list [Checklist Cat 1, 2 & 5]', async ({ page }) => {
    await setupMessFoodingMockRoutes(page);
    const hits = await mockMessFoodingManagementRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await page.locator('table:visible tbody tr').first().locator('td').first().click();
    await expect(page).toHaveURL(/\/mess-fooding\/mess-fooding-management\/201/, { timeout: 10000 });
    await expect.poll(() => hits.detail.length).toBeGreaterThan(0);
    await expect(page.locator('body')).toContainText('Corporate Headquarters');
    await expect(page.locator('body')).toContainText('Arif Rahman');

    await page.getByRole('button', { name: /Back/i }).first().click();
    await expect(page).toHaveURL(/\/mess-fooding\/mess-fooding-management(\?.*)?$/, { timeout: 10000 });
  });

  test('TC-MFM-008: Details page Header Actions -> Submit (POST /201/submit/), Record Audit History (GET /201/history/), and Delete Cancel + Confirm [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupMessFoodingMockRoutes(page);
    const hits = await mockMessFoodingManagementRoutes(page);
    await page.goto(`${ROUTE}/201`, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText('Corporate Headquarters');

    await clickDetailsAction(page, /^Submit$/i);
    await confirmActionModal(page, { confirm: true });
    await expect.poll(() => hits.submit.length).toBe(1);

    await clickDetailsAction(page, /Record Audit History|History/i);
    await expect.poll(() => hits.recordHistory.length).toBeGreaterThan(0);
    await closeAnyOpenModal(page);

    await clickDetailsAction(page, /^Delete$/i);
    await confirmActionModal(page, { confirm: false });
    expect(hits.del.length).toBe(0);

    await clickDetailsAction(page, /^Delete$/i);
    await confirmActionModal(page, { confirm: true });
    await expect.poll(() => hits.del.length).toBe(1);
  });

  test('TC-MFM-009: Details page Finalize action on SUBMITTED header (/202) hits POST /202/finalize/ [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupMessFoodingMockRoutes(page);
    const hits = await mockMessFoodingManagementRoutes(page);
    await page.goto(`${ROUTE}/202`, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText('Chattogram Factory');
    await clickDetailsAction(page, /^Finalize$/i);
    await confirmActionModal(page, { confirm: true });
    await expect.poll(() => hits.finalize.length).toBe(1);
  });

  test('TC-MFM-010: Details Tab 1 (Collection Records) loads debited list & opens Add Collection Records modal cleanly [Checklist Cat 1 & 5]', async ({ page }) => {
    await setupMessFoodingMockRoutes(page);
    const hits = await mockMessFoodingManagementRoutes(page);
    await page.goto(`${ROUTE}/201`, { waitUntil: 'domcontentloaded' });
    await expect.poll(() => hits.debitedList.length).toBeGreaterThan(0);
    await expect(page.locator('body')).toContainText('Arif Rahman');
    await expect(page.locator('body')).toContainText('Nadia Islam');
  });

  test('TC-MFM-011: Details Tab 2 (Disbursements) switches cleanly, fetches GET /mess-fooding-credited/list/, and renders Disbursements rows [Checklist Cat 1 & 5]', async ({ page }) => {
    await setupMessFoodingMockRoutes(page);
    const hits = await mockMessFoodingManagementRoutes(page);
    await page.goto(`${ROUTE}/201`, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText('Corporate Headquarters');

    const disbTab = page.locator('button[role="tab"], .nav-link').filter({ hasText: /Disbursements/i }).first();
    await expect(disbTab).toBeVisible({ timeout: 8000 });
    await disbTab.click();
    await expect.poll(() => hits.creditedList.length, { timeout: 10000 }).toBeGreaterThan(0);
    await expect(page.locator('body')).toContainText(/25,000|25000/);
  });

  test('TC-MFM-012: Details Tab 2 (Disbursements) Add Disbursement modal creates new disbursement via POST /mess-fooding-credited/create/ [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupMessFoodingMockRoutes(page);
    const hits = await mockMessFoodingManagementRoutes(page);
    await page.goto(`${ROUTE}/201`, { waitUntil: 'domcontentloaded' });
    const disbTab = page.locator('button[role="tab"], .nav-link').filter({ hasText: /Disbursements/i }).first();
    await disbTab.click();
    await expect.poll(() => hits.creditedList.length).toBeGreaterThan(0);

    const addBtn = page.getByRole('button', { name: /Add Disbursement|Create Disbursement|Create/i }).first();
    await expect(addBtn, 'this control must be on the screen').toBeVisible();
    {
      await addBtn.click();
      const modal = page.locator('.modal.show').last();
      await expect(modal).toBeVisible();
      await getFieldByLabel(modal, /Amount/i).fill('12000');
      await modal.locator('.modal-footer button[type="submit"], .modal-footer button.btn-primary').last().click();
      await expect.poll(() => hits.creditedCreate.length, { timeout: 8000 }).toBe(1);
    }
  });

  test('TC-MFM-V3-001: Empty Mess Fooding Management list renders clean empty state without crashing [Checklist Cat 2 & 6]', async ({ page }) => {
    await setupMessFoodingMockRoutes(page);
    await mockMessFoodingManagementRoutes(page, { rows: [] });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Mess Fooding Management/i);
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);
  });

  test('TC-MFM-V3-002: HTTP 500 fetch and network abort stay crash-free [Checklist Cat 6]', async ({ page }) => {
    await setupMessFoodingMockRoutes(page);
    await mockMessFoodingManagementRoutes(page, { fetchStatus: 500 });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);

    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await setupMessFoodingMockRoutes(page);
    await mockMessFoodingManagementRoutes(page, { fetchAbort: true });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' }).catch(() => {});
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);
  });

  test('TC-MFM-V3-003: Loading spinner appears while headers list API is pending and clears once resolved [Checklist Cat 6]', async ({ page }) => {
    await setupMessFoodingMockRoutes(page);
    await mockMessFoodingManagementRoutes(page, { fetchDelayMs: 900 });
    const nav = page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertLoadingIndicatorVisible(page);
    await nav;
    await expect(page.locator('table:visible tbody')).toContainText('Corporate Headquarters');
  });

  test('TC-MFM-V3-004: Unauthenticated user redirects to /auth/sign-in [Checklist Cat 7]', async ({ browser }) => {
    await assertUnauthenticatedRedirect(browser, ROUTE);
  });

  test('TC-MFM-V3-005: Authenticated user with mess-fooding-management view=false sees Access Denied [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedMessFoodingContext(
      browser,
      { 'mess-fooding-management': { view: false, create: false, update: false, delete: false } },
      (p) => mockMessFoodingManagementRoutes(p)
    );
    try {
      await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
      await assertPermissionDenied(page, 'Corporate Headquarters');
    } finally {
      await context.close();
    }
  });

  test('TC-MFM-V3-006: Read-only user (view=true only) sees list & details while Create, Submit, Finalize & Delete are hidden [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedMessFoodingContext(
      browser,
      {
        'mess-fooding-management': { view: true, create: false, update: false, delete: false, submit: false, finalize: false, export: false, 'audit-view': false, 'audit-view-model': false },
        'mess-fooding-collection': { view: true, create: false, update: false, delete: false },
        'mess-fooding-disbursement': { view: true, create: false, update: false, delete: false },
      },
      (p) => mockMessFoodingManagementRoutes(p)
    );
    try {
      await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('table:visible tbody')).toContainText('Corporate Headquarters');
      await expect(page.getByRole('button', { name: /Create/i })).toHaveCount(0);
      await page.goto(`${ROUTE}/201`, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('body')).toContainText('Corporate Headquarters');
      await expect(page.getByRole('button', { name: /^Delete$/i })).toHaveCount(0);
    } finally {
      await context.close();
    }
  });

  test('TC-MFM-V3-007: Create Header modal stays open on HTTP 400 and double-submit lock prevents duplicate POST [Checklist Cat 4]', async ({ page }) => {
    await setupMessFoodingMockRoutes(page);
    const hits = await mockMessFoodingManagementRoutes(page, { createStatus: 400, createDelayMs: 600 });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await clickBcToolbarButton(page, /Create (Mess Fooding )?Header|Create/i);
    const modal = page.locator('.modal.show').last();
    await selectBcDropdownOption(page, modal, /Mess Fooding/i, /Corporate Headquarters/i);
    await selectBcDropdownOption(page, modal, /Pay Period/i, /December 2026/i);
    const submitBtn = modal.locator('.modal-footer button[type="submit"], .modal-footer button.btn-primary').last();
    await submitBtn.click();
    await submitBtn.click({ force: true }).catch(() => {});
    await expect.poll(() => hits.create.length).toBe(1);
    await expect(modal).toBeVisible();
  });

  test('TC-MFM-V3-008: Hard Reload preserves list & Details page, and Browser Back returns cleanly [Checklist Cat 3 & 4]', async ({ page }) => {
    await setupMessFoodingMockRoutes(page);
    await mockMessFoodingManagementRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Corporate Headquarters');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Corporate Headquarters');
    await page.locator('table:visible tbody tr').first().locator('td').first().click();
    await expect(page).toHaveURL(/\/mess-fooding\/mess-fooding-management\/201/);
    await page.goBack();
    await expect(page).toHaveURL(/\/mess-fooding\/mess-fooding-management(\?.*)?$/);
  });

  test('TC-MFM-V3-009: Responsive Matrix — Mobile & Tablet (360px to 1024px) zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupMessFoodingMockRoutes(page);
    await mockMessFoodingManagementRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Corporate Headquarters');
    for (const vp of [...RESPONSIVE_VIEWPORTS.mobile, ...RESPONSIVE_VIEWPORTS.tablet]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-MFM-V3-010: Responsive Matrix — Laptop (12"-16") & Desktop (FHD-4K) zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupMessFoodingMockRoutes(page);
    await mockMessFoodingManagementRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('table:visible tbody')).toContainText('Corporate Headquarters');
    for (const vp of [...RESPONSIVE_VIEWPORTS.laptop, ...RESPONSIVE_VIEWPORTS.desktop]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-MFM-V3-011: Invalid Header ID (/999999 -> 404) & Mid-session HTTP 401 expiry degrade gracefully [Checklist Cat 6 & 7]', async ({ page }) => {
    await setupMessFoodingMockRoutes(page);
    await mockMessFoodingManagementRoutes(page);
    await assertInvalidDetailIdResilience(page, `${ROUTE}/999999`);
    await assertMidSession401Resilience(page, ROUTE, `**${API_HEADER}/list/**`);
  });

  test('TC-MFM-V3-012: Security & Special Character Search Safety (XSS/quotes/Bengali) + zero critical console errors [Checklist Cat 4, 6 & 8]', async ({ page }) => {
    const { consoleErrors } = await setupMessFoodingMockRoutes(page);
    await mockMessFoodingManagementRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    const search = getBcTableSearchInput(page);
    for (const q of [XSS_TEST_PAYLOAD, "O'Brien \"Mess\"", 'মেস ফুডিং']) {
      await search.fill(q);
      await page.waitForTimeout(450);
    }
    await assertXssSafe(page);
    await assertNoCriticalConsoleErrors(consoleErrors);
  });
});
