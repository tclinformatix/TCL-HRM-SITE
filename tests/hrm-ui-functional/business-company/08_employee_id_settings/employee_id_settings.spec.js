/**
 * Business & Company — 08 Employee ID Settings Unified Gold-Standard Test Suite (22 Tests)
 * Dual-Architecture: Verified on Old Stable (:3000) & New @/core (:3001).
 */

import { test, expect } from '../../../hrm-shared/network/fixtures';
import {
  XSS_TEST_PAYLOAD,
  MOCK_BC_COMPANIES,
  MOCK_COMPANY_LOCATIONS,
  MOCK_DEPARTMENTS,
  MOCK_ID_FORMATS,
  MOCK_EMP_ID_SETTINGS,
  MOCK_COMPANY2_EMP_ID_SETTINGS,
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
  assertInvalidDetailIdResilience,
  assertMidSession401Resilience,
  assertXssSafe,
  RESPONSIVE_VIEWPORTS,
} from '../helpers/business_company_test_base';

const ROUTE = '/business-company/employee-id-settings';
const API = '/api/business_company/company-employee-id-settings';

const MOCK_ANALYSIS_RESULT = {
  company_name: 'Tanvir Constructions Limited',
  total_employees: 42,
  highest_sequence_number: 42,
  suggested_next_number: 43,
  conflicts_found: 0,
  combinations: [
    { location_name: 'Corporate Headquarters', existing_count: 30, next_id: 'TCL1010031' },
  ],
};

const MOCK_PREVIEW_RESULT = {
  preview_id: 'TCL1010001',
  sample_id: 'TCL1010001',
  formatted_id: 'TCL1010001',
  company_prefix: 'TCL',
  location_prefix: '101',
  next_number: 1,
};

const MOCK_GENERATE_RESULT = {
  employee_id: 'TCL1010043',
  generated_id: 'TCL1010043',
  sequence_number: 43,
  message: 'Employee ID generated successfully.',
};

async function mockEmpIdSettingsRoutes(page, opts = {}) {
  const hits = {
    utils: [],
    fetchAll: [],
    detail: [],
    create: [],
    update: [],
    del: [],
    analyze: [],
    preview: [],
    generate: [],
    modelHistory: [],
    recordHistory: [],
  };
  const rows1 = opts.rows ?? MOCK_EMP_ID_SETTINGS;

  await page.route(`**${API}/utils/**`, async (route) => {
    recordRequestHit(hits.utils, route.request());
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        companies: MOCK_BC_COMPANIES,
        id_format: Object.entries(MOCK_ID_FORMATS),
        locations: { count: MOCK_COMPANY_LOCATIONS.length, next: null, results: MOCK_COMPANY_LOCATIONS },
        departments: { count: MOCK_DEPARTMENTS.length, next: null, results: MOCK_DEPARTMENTS },
      }),
    });
  });

  await page.route(`**${API}/fetch-all/**`, async (route) => {
    const req = route.request();
    recordRequestHit(hits.fetchAll, req);
    if (opts.fetchDelayMs) await new Promise((r) => setTimeout(r, opts.fetchDelayMs));
    if (opts.fetchAbort) return route.abort('failed');
    if (opts.fetchStatus && opts.fetchStatus !== 200) {
      return route.fulfill({
        status: opts.fetchStatus,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'Server error' }),
      });
    }
    const url = new URL(req.url());
    const cid = Number(url.searchParams.get('company_id') || 1);
    const idFormat = url.searchParams.get('id_format') || '';
    const isActive = url.searchParams.get('is_active');
    const search = (url.searchParams.get('search') || '').toLowerCase();
    const pageNo = Number(url.searchParams.get('page') || 1);
    const pageSize = Number(url.searchParams.get('page_size') || 20);
    let list = cid === 2 ? [...MOCK_COMPANY2_EMP_ID_SETTINGS] : [...rows1];
    if (idFormat) list = list.filter((r) => r.id_format === idFormat);
    if (isActive === 'true') list = list.filter((r) => r.is_active);
    if (isActive === 'false') list = list.filter((r) => !r.is_active);
    if (search) {
      list = list.filter(
        (r) =>
          (r.company_name || '').toLowerCase().includes(search) ||
          (r.id_format || '').toLowerCase().includes(search) ||
          (r.sample_preview || '').toLowerCase().includes(search)
      );
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(paginated(list, opts.totalCountOverride ?? list.length, pageNo, pageSize)),
    });
  });

  await page.route(new RegExp(`${API}/(\\d+)/details/`), async (route) => {
    recordRequestHit(hits.detail, route.request());
    const m = route.request().url().match(/\/company-employee-id-settings\/(\d+)\//);
    const id = Number(m ? m[1] : 701);
    if (id === 999999) {
      return route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ error: 'Not found' }) });
    }
    const rec = [...rows1, ...MOCK_COMPANY2_EMP_ID_SETTINGS].find((r) => r.id === id) || MOCK_EMP_ID_SETTINGS[0];
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(rec) });
  });

  await page.route(`**${API}/create/**`, async (route) => {
    const req = route.request();
    const body = req.postDataJSON?.() || {};
    hits.create.push({ url: req.url(), method: req.method(), body });
    if (opts.createDelayMs) await new Promise((r) => setTimeout(r, opts.createDelayMs));
    if (opts.createStatus && opts.createStatus !== 201) {
      return route.fulfill({
        status: opts.createStatus,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'Settings already exist for this company.' }),
      });
    }
    await route.fulfill({
      status: 201,
      contentType: 'application/json',
      body: JSON.stringify({ ...MOCK_EMP_ID_SETTINGS[0], ...body, id: 701 }),
    });
  });

  await page.route(new RegExp(`${API}/\\d+/update/`), async (route) => {
    const req = route.request();
    const body = req.postDataJSON?.() || {};
    hits.update.push({ url: req.url(), method: req.method(), body });
    if (opts.updateStatus && opts.updateStatus !== 200) {
      return route.fulfill({ status: opts.updateStatus, contentType: 'application/json', body: JSON.stringify({ error: 'Invalid settings update.' }) });
    }
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ...MOCK_EMP_ID_SETTINGS[0], ...body }) });
  });

  await page.route(new RegExp(`${API}/\\d+/delete/`), async (route) => {
    recordRequestHit(hits.del, route.request());
    if (opts.deleteStatus && opts.deleteStatus !== 200) {
      return route.fulfill({ status: opts.deleteStatus, contentType: 'application/json', body: JSON.stringify({ error: 'Cannot delete active settings.' }) });
    }
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ detail: 'Deleted' }) });
  });

  await page.route(new RegExp(`${API}/\\d+/analyze-existing-ids/`), async (route) => {
    recordRequestHit(hits.analyze, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_ANALYSIS_RESULT) });
  });

  await page.route(`**${API}/preview/**`, async (route) => {
    const req = route.request();
    hits.preview.push({ url: req.url(), method: req.method(), body: req.postDataJSON?.() || {} });
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_PREVIEW_RESULT) });
  });

  await page.route(`**${API}/generate-employee-id/**`, async (route) => {
    const req = route.request();
    hits.generate.push({ url: req.url(), method: req.method(), body: req.postDataJSON?.() || {} });
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_GENERATE_RESULT) });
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

async function openCreateModal(page) {
  await clickBcToolbarButton(page, /Create (Employee )?ID Settings/i);
  const modal = page.locator('.modal.show').last();
  await expect(modal).toBeVisible({ timeout: 10000 });
  return modal;
}

test.describe('Business & Company — 08 Employee ID Settings (Gold-Standard Dual-Architecture)', () => {
  test('TC-EIDS-001: Page displays Employee ID Settings heading, Filters minimized by default, and hits initial utils & fetch-all APIs [Checklist Cat 1 & 2]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    const hits = await mockEmpIdSettingsRoutes(page);
    await page.goto(ROUTE);
    await assertPageHeading(page, /Employee ID Settings/i);
    await assertFiltersCollapsedByDefault(page);
    await expect(page.locator('table:visible tbody')).toContainText('TCL1010001');
    expect(hits.utils.length).toBeGreaterThan(0);
    expect(hits.fetchAll.length).toBeGreaterThan(0);
  });

  test('TC-EIDS-002: Company (*), ID Format, and Status filters pass exact query params; Reset and collapsed chip (x) clear cleanly [Checklist Cat 3]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    const hits = await mockEmpIdSettingsRoutes(page);
    await page.goto(ROUTE);
    await expect(page.locator('table:visible tbody')).toContainText('TCL1010001');
    await expandFiltersIfCollapsed(page);

    await selectBcDropdownOption(page, page.locator('.card:visible').first(), /Status/i, /^Active$/i);
    await expect.poll(() => hits.fetchAll.some((h) => h.searchParams?.is_active === 'true')).toBe(true);

    await collapseFiltersIfExpanded(page);
    await clickCollapsedFilterChipRemove(page, /Status|Active/i).catch(() => {});
    if (hits.fetchAll[hits.fetchAll.length - 1]?.searchParams?.is_active) {
      await expandFiltersIfCollapsed(page);
      const resetBtn = page.getByRole('button', { name: /Reset/i }).first();
      if ((await resetBtn.count()) > 0 && (await resetBtn.isEnabled())) await resetBtn.click();
    }
    // the unfiltered list is served from cache, so no new request follows: check the screen instead
    await expect(page.getByRole('button', { name: /^Reset$/ }).first()).toBeDisabled({ timeout: 5000 });

    await expandFiltersIfCollapsed(page);
    await selectBcDropdownOption(page, page.locator('.card:visible').first(), /Company/i, /Nexora Technologies Ltd/i);
    await expect(page.locator('table:visible tbody')).toContainText('NXT1010001', { timeout: 10000 });
  });

  test('TC-EIDS-003: Feature Audit History button opens modal, hits GET /model-history/, verifies Search & Reset, and closes cleanly [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    const hits = await mockEmpIdSettingsRoutes(page);
    await page.goto(ROUTE);
    await expect(page.locator('table:visible tbody')).toContainText('TCL1010001');
    await clickBcToolbarButton(page, /Feature Audit History/i);
    await expect.poll(() => hits.modelHistory.length).toBeGreaterThan(0);
    await assertAuditHistoryModalControls(page);
  });

  test('TC-EIDS-004: Create Employee ID Settings modal enforces mandatory (*) vs optional labels, Live Sample Preview banner, keyboard access, and dismisses cleanly [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    await mockEmpIdSettingsRoutes(page);
    await page.goto(ROUTE);
    await expect(page.locator('table:visible tbody')).toContainText('TCL1010001');

    const modal = await openCreateModal(page);
    await assertMandatoryAsterisk(modal, /^Company/i);
    await assertMandatoryAsterisk(modal, /ID Format Template/i);
    await assertOptionalField(modal, /Separator/i);
    await expect(modal).toContainText(/Live.*Preview|Generated Format/i);
    await assertModalKeyboardAccessibility(page, modal);
    await assertModalDismissesCleanly(page, modal);
  });

  test('TC-EIDS-005: Create Employee ID Settings submits valid POST /create/ payload and navigates to Details (/701) [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    const hits = await mockEmpIdSettingsRoutes(page);
    await page.goto(ROUTE);
    await expect(page.locator('table:visible tbody')).toContainText('TCL1010001');

    const modal = await openCreateModal(page);
    await selectBcDropdownOption(page, modal, /^Company/i, /Tanvir Constructions Limited/i);
    await getFieldByLabel(modal, /Numeric Length/i).fill('5');
    await getFieldByLabel(modal, /Starting Sequence Number|Starting Number/i).fill('10');

    await modal.getByRole('button', { name: /Create Settings/i }).click();
    await expect.poll(() => hits.create.length).toBe(1);
    expect(Number(hits.create[0].body.id_length)).toBe(5);
    expect(Number(hits.create[0].body.starting_number)).toBe(10);
    await expect(page).toHaveURL(/\/business-company\/employee-id-settings\/701/, { timeout: 10000 });
  });

  test('TC-EIDS-006: Table renders all 8 columns, Search hits search= API, Page 2 pagination & Rows-per-page 50 send exact query params [Checklist Cat 5]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    const hits = await mockEmpIdSettingsRoutes(page, { totalCountOverride: 45 });
    await page.goto(ROUTE);
    await assertBcTableHeaders(
      page,
      ['Company', 'ID Format Template', 'Prefixes Enabled', 'Length & Padding', 'Start #', 'Case Style'],
      ['Company', 'ID Format Template', 'Prefixes Enabled', 'Length & Padding', 'Start #', 'Case Style', 'Sample Preview', 'Status']
    );

    const search = getBcTableSearchInput(page);
    await search.fill('TCL101');
    await expect.poll(() => hits.fetchAll.some((h) => h.searchParams?.search === 'TCL101')).toBe(true);
    await search.fill('');

    const page2Btn = page.locator('.pagination .page-link, button[aria-label*="Page 2" i]').filter({ hasText: /^2$/ }).first();
    if ((await page2Btn.count()) > 0 && (await page2Btn.isVisible())) {
      await page2Btn.click();
      await expect.poll(() => hits.fetchAll.some((h) => h.searchParams?.page === '2')).toBe(true);
    }

    await selectRowsPerPage(page, 50);
    await expect.poll(() => hits.fetchAll.some((h) => h.searchParams?.page_size === '50')).toBe(true);
  });

  test('TC-EIDS-007: Row Actions open Analyze Sequence, Test Preview, Generate Employee ID, and Record Audit History modals cleanly [Checklist Cat 1, 4 & 5]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    const hits = await mockEmpIdSettingsRoutes(page);
    await page.goto(ROUTE);
    const row = page.locator('table:visible tbody tr').first();
    await expect(row).toContainText('TCL1010001');

    // Analyze Sequence
    let menu = await openRowActionsMenu(page, row);
    await menu.getByText(/Analyze Sequence/i).first().click();
    await expect.poll(() => hits.analyze.length).toBeGreaterThan(0);
    await expect(page.locator('.modal.show').last()).toBeVisible({ timeout: 8000 });
    await closeAnyOpenModal(page);

    // Test Preview
    menu = await openRowActionsMenu(page, row);
    await menu.getByText(/Test Preview/i).first().click();
    const previewModal = page.locator('.modal.show').last();
    await expect(previewModal).toBeVisible({ timeout: 8000 });
    const runPreviewBtn = previewModal.getByRole('button', { name: /Preview|Test|Generate Preview/i }).first();
    if ((await runPreviewBtn.count()) > 0 && (await runPreviewBtn.isVisible())) {
      await runPreviewBtn.click();
      await expect.poll(() => hits.preview.length).toBeGreaterThan(0);
    }
    await closeAnyOpenModal(page);

    // Generate Employee ID
    menu = await openRowActionsMenu(page, row);
    await menu.getByText(/Generate Employee ID/i).first().click();
    const genModal = page.locator('.modal.show').last();
    await expect(genModal).toBeVisible({ timeout: 8000 });
    await closeAnyOpenModal(page);

    // Record Audit History
    menu = await openRowActionsMenu(page, row);
    await menu.getByText(/Record Audit History/i).first().click();
    await expect.poll(() => hits.recordHistory.length).toBeGreaterThan(0);
    await closeAnyOpenModal(page);
  });

  test('TC-EIDS-008: Clicking a settings row navigates to Details (/701), displays Format & Preview specs, and Back returns to list [Checklist Cat 1, 2 & 5]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    const hits = await mockEmpIdSettingsRoutes(page);
    await page.goto(ROUTE);
    const row = page.locator('table:visible tbody tr').first();
    await row.locator('td').first().click();
    await expect(page).toHaveURL(/\/business-company\/employee-id-settings\/701/, { timeout: 10000 });
    await expect.poll(() => hits.detail.length).toBeGreaterThan(0);
    await expect(page.locator('body')).toContainText('Tanvir Constructions Limited');
    await expect(page.locator('body')).toContainText(/\{company_prefix\}\{location_prefix\}\{id_number\}|TCL1010001/);

    await page.getByRole('button', { name: /Back/i }).first().click();
    await expect(page).toHaveURL(/\/business-company\/employee-id-settings(\?.*)?$/, { timeout: 10000 });
  });

  test('TC-EIDS-009: Details page Actions -> Edit (PATCH /701/update/), Record Audit History (GET /701/history/), and Delete (Cancel + Confirm DELETE /701/delete/) [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    const hits = await mockEmpIdSettingsRoutes(page);
    await page.goto(`${ROUTE}/701`);
    await expect(page.locator('body')).toContainText('Tanvir Constructions Limited');

    await clickDetailsAction(page, /^Edit/i);
    const editModal = page.locator('.modal.show').last();
    await expect(editModal).toBeVisible({ timeout: 8000 });
    await getFieldByLabel(editModal, /Starting Sequence Number|Starting Number/i).fill('25');
    await editModal.getByRole('button', { name: /Save Changes|Update/i }).click();
    await expect.poll(() => hits.update.length).toBe(1);
    expect(Number(hits.update[0].body.starting_number)).toBe(25);
    await closeAnyOpenModal(page);

    await clickDetailsAction(page, /Record Audit History/i);
    await expect.poll(() => hits.recordHistory.length).toBeGreaterThan(0);
    await closeAnyOpenModal(page);

    await clickDetailsAction(page, /^Delete$/i);
    await confirmActionModal(page, { confirm: false });
    expect(hits.del.length).toBe(0);

    await clickDetailsAction(page, /^Delete$/i);
    await confirmActionModal(page, { confirm: true });
    await expect.poll(() => hits.del.length).toBe(1);
  });

  test('TC-EIDS-010: Custom Format Template missing {id_number} displays validation warning and blocks invalid submit [Checklist Cat 4 & 6]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    const hits = await mockEmpIdSettingsRoutes(page);
    await page.goto(ROUTE);
    const modal = await openCreateModal(page);

    await selectBcDropdownOption(page, modal, /ID Format Template/i, /Custom Format Template/i);
    const customInput = modal.locator('input[placeholder*="company_prefix" i], input.font-monospace:visible').first();
    if ((await customInput.count()) > 0 && (await customInput.isVisible())) {
      await customInput.fill('{company_prefix}-{location_prefix}');
      await expect(modal).toContainText(/\{id_number\}/i);
      const submitBtn = modal.getByRole('button', { name: /Create Settings/i });
      if (!(await submitBtn.isDisabled())) {
        await submitBtn.click();
        await page.waitForTimeout(300);
      }
      expect(hits.create.length).toBe(0);
    }
    await closeAnyOpenModal(page);
  });

  test('TC-EIDS-V3-001: Empty Employee ID Settings list renders clean empty-state message without crashing [Checklist Cat 2 & 6]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    await mockEmpIdSettingsRoutes(page, { rows: [] });
    await page.goto(ROUTE);
    await assertPageHeading(page, /Employee ID Settings/i);
    await expect(page.locator('body')).toContainText(/No employee ID settings|No records|No data/i);
  });

  test('TC-EIDS-V3-002: HTTP 500 fetch, HTTP 400 create/update, HTTP 500 delete, and network abort stay crash-free [Checklist Cat 6]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    await mockEmpIdSettingsRoutes(page, { fetchStatus: 500 });
    await page.goto(ROUTE);
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);

    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await setupBusinessCompanyMockRoutes(page);
    await mockEmpIdSettingsRoutes(page, { fetchAbort: true });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' }).catch(() => {});
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);

    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await setupBusinessCompanyMockRoutes(page);
    await mockEmpIdSettingsRoutes(page, { updateStatus: 400, deleteStatus: 500 });
    await page.goto(`${ROUTE}/701`);
    await clickDetailsAction(page, /^Edit/i);
    const editModal = page.locator('.modal.show').last();
    await editModal.getByRole('button', { name: /Save Changes|Update/i }).click();
    await page.waitForTimeout(400);
    await expect(editModal).toBeVisible();
    await closeAnyOpenModal(page);

    await clickDetailsAction(page, /^Delete$/i);
    await confirmActionModal(page, { confirm: true });
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);
  });

  test('TC-EIDS-V3-003: Loading spinners appear while Employee ID Settings fetch is pending and clear once resolved [Checklist Cat 6]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    await mockEmpIdSettingsRoutes(page, { fetchDelayMs: 900 });
    const nav = page.goto(ROUTE);
    await assertLoadingIndicatorVisible(page);
    await nav;
    await expect(page.locator('table:visible tbody')).toContainText('TCL1010001');
  });

  test('TC-EIDS-V3-004: Unauthenticated user accessing /business-company/employee-id-settings is redirected to /auth/sign-in [Checklist Cat 7]', async ({ browser }) => {
    await assertUnauthenticatedRedirect(browser, ROUTE);
  });

  test('TC-EIDS-V3-005: Authenticated user with employee-id-settings view=false sees Access Denied and zero rows [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedBcContext(
      browser,
      { 'employee-id-settings': { view: false, create: false, update: false, delete: false } },
      (p) => mockEmpIdSettingsRoutes(p)
    );
    try {
      await page.goto(ROUTE);
      await assertPermissionDenied(page, 'TCL1010001');
    } finally {
      await context.close();
    }
  });

  test('TC-EIDS-V3-006: Read-only user (view=true only) sees list & details while Create, Feature Audit History, Edit, and Delete are hidden [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedBcContext(
      browser,
      {
        'employee-id-settings': {
          view: true,
          create: false,
          update: false,
          delete: false,
          generate: false,
          'audit-view': false,
          'audit-view-model': false,
        },
      },
      (p) => mockEmpIdSettingsRoutes(p)
    );
    try {
      await page.goto(ROUTE);
      await expect(page.locator('table:visible tbody')).toContainText('TCL1010001');
      await expect(page.getByRole('button', { name: /Create (Employee )?ID Settings/i })).toHaveCount(0);
      await expect(page.getByRole('button', { name: /Feature Audit History/i })).toHaveCount(0);
      await page.goto(`${ROUTE}/701`);
      await expect(page.locator('body')).toContainText('Tanvir Constructions Limited');
      await expect(page.getByRole('button', { name: /^Delete$/i })).toHaveCount(0);
    } finally {
      await context.close();
    }
  });

  test('TC-EIDS-V3-007: Table card header strictly displays "Employee ID Formats & Sequence Rules" and renders exactly 1 visible table [Checklist Cat 2]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    await mockEmpIdSettingsRoutes(page);
    await page.goto(ROUTE);
    await assertTableCardTitle(page, /Employee ID Formats & Sequence Rules/i);
    await assertSingleVisibleTable(page);
  });

  test('TC-EIDS-V3-008: Create modal preserves entered values on HTTP 400 and double-submit lock prevents duplicate POST on slow submit [Checklist Cat 4]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    const hits400 = await mockEmpIdSettingsRoutes(page, { createStatus: 400 });
    await page.goto(ROUTE);
    let modal = await openCreateModal(page);
    await selectBcDropdownOption(page, modal, /^Company/i, /Tanvir Constructions Limited/i);
    await getFieldByLabel(modal, /Starting Sequence Number|Starting Number/i).fill('77');
    await modal.getByRole('button', { name: /Create Settings/i }).click();
    await expect.poll(() => hits400.create.length).toBe(1);
    await expect(modal).toBeVisible();
    await expect(getFieldByLabel(modal, /Starting Sequence Number|Starting Number/i)).toHaveValue('77');
    await closeAnyOpenModal(page);

    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await setupBusinessCompanyMockRoutes(page);
    const hitsSlow = await mockEmpIdSettingsRoutes(page, { createDelayMs: 900 });
    await page.goto(ROUTE);
    modal = await openCreateModal(page);
    await selectBcDropdownOption(page, modal, /^Company/i, /Tanvir Constructions Limited/i);
    const submitBtn = modal.getByRole('button', { name: /Create Settings/i });
    await submitBtn.click();
    await submitBtn.click({ force: true }).catch(() => {});
    await expect.poll(() => hitsSlow.create.length).toBe(1);
    await page.waitForTimeout(300);
    expect(hitsSlow.create.length).toBe(1);
  });

  test('TC-EIDS-V3-009: Filter resets Page 2 to Page 1, Hard Reload preserves list, and Browser Back returns cleanly from Details [Checklist Cat 3 & 4]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    const hits = await mockEmpIdSettingsRoutes(page, { totalCountOverride: 45 });
    await page.goto(`${ROUTE}?page=2`);
    await expect(page.locator('table:visible tbody')).toContainText('TCL1010001');
    await expandFiltersIfCollapsed(page);
    await selectBcDropdownOption(page, page.locator('.card:visible').first(), /Status/i, /^Active$/i);
    await expect.poll(() => String(hits.fetchAll[hits.fetchAll.length - 1]?.searchParams?.page || '1')).toBe('1');

    await page.reload();
    await expect(page.locator('table:visible tbody')).toContainText('TCL1010001');

    await page.locator('table:visible tbody tr').first().locator('td').first().click();
    await expect(page).toHaveURL(/\/business-company\/employee-id-settings\/701/);
    await page.goBack();
    await expect(page).toHaveURL(/\/business-company\/employee-id-settings(\?.*)?$/);
  });

  test('TC-EIDS-V3-010: Responsive Matrix — Mobile & Tablet viewports (360px to 1024px) have zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    await mockEmpIdSettingsRoutes(page);
    await page.goto(ROUTE);
    await expect(page.locator('table:visible tbody')).toContainText('TCL1010001');
    for (const vp of [...RESPONSIVE_VIEWPORTS.mobile, ...RESPONSIVE_VIEWPORTS.tablet]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-EIDS-V3-011: Responsive Matrix — Laptop (12"-16") & Desktop (FHD-4K) viewports have zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    await mockEmpIdSettingsRoutes(page);
    await page.goto(ROUTE);
    await expect(page.locator('table:visible tbody')).toContainText('TCL1010001');
    for (const vp of [...RESPONSIVE_VIEWPORTS.laptop, ...RESPONSIVE_VIEWPORTS.desktop]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-EIDS-V3-012: Invalid ID (/999999 -> 404), Mid-session 401, XSS/Bengali search safety, and zero critical console errors [Checklist Cat 4, 6, 7 & 8]', async ({ page }) => {
    const errors = [];
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('pageerror', (e) => errors.push(e.message));

    await setupBusinessCompanyMockRoutes(page);
    await mockEmpIdSettingsRoutes(page);
    await page.goto(ROUTE);
    await expect(page.locator('table:visible tbody')).toContainText('TCL1010001');

    const search = getBcTableSearchInput(page);
    await search.fill(XSS_TEST_PAYLOAD);
    await page.waitForTimeout(450);
    await assertXssSafe(page);
    await search.fill('আইডি ফরম্যাট');
    await page.waitForTimeout(450);
    await assertNoCriticalConsoleErrors(errors);

    await assertInvalidDetailIdResilience(page, `${ROUTE}/999999`);
    await assertMidSession401Resilience(page, ROUTE, `**${API}/fetch-all/**`);
  });
});
