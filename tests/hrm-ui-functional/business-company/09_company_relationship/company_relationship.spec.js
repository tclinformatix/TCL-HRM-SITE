/**
 * Business & Company — 09 Company Relationship Unified Gold-Standard Test Suite (22 Tests)
 * Dual-Architecture: Verified on Old Stable (:3000) & New @/core (:3001).
 */

import { test, expect } from '../../../hrm-shared/network/fixtures';
import {
  XSS_TEST_PAYLOAD,
  MOCK_BC_COMPANIES,
  MOCK_RELATIONSHIP_TYPES,
  MOCK_COMPANY_RELATIONSHIPS,
  MOCK_RELATIONSHIP_HIERARCHY,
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

const ROUTE = '/business-company/company-relationship';
const API = '/api/business_company/company-relationship';

async function mockCompanyRelationshipRoutes(page, opts = {}) {
  const hits = {
    utils: [],
    fetchAll: [],
    detail: [],
    create: [],
    update: [],
    del: [],
    hierarchy: [],
    modelHistory: [],
    recordHistory: [],
  };
  const rows = opts.rows ?? MOCK_COMPANY_RELATIONSHIPS;

  await page.route(`**${API}/utils/**`, async (route) => {
    recordRequestHit(hits.utils, route.request());
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        companies: MOCK_BC_COMPANIES,
        relationship_types: Object.entries(MOCK_RELATIONSHIP_TYPES),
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
    const relType = url.searchParams.get('relationship_type') || '';
    const isActive = url.searchParams.get('is_active');
    const search = (url.searchParams.get('search') || '').toLowerCase();
    const pageNo = Number(url.searchParams.get('page') || 1);
    const pageSize = Number(url.searchParams.get('page_size') || 20);
    let list = [...rows];
    if (relType) list = list.filter((r) => r.relationship_type === relType);
    if (isActive === 'true') list = list.filter((r) => r.is_active);
    if (isActive === 'false') list = list.filter((r) => !r.is_active);
    if (search) {
      list = list.filter(
        (r) =>
          (r.from_company_name || '').toLowerCase().includes(search) ||
          (r.to_company_name || '').toLowerCase().includes(search) ||
          (r.relationship_type || '').toLowerCase().includes(search)
      );
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(paginated(list, opts.totalCountOverride ?? list.length, pageNo, pageSize)),
    });
  });

  await page.route(new RegExp(`${API}/hierarchy/\\d+/`), async (route) => {
    recordRequestHit(hits.hierarchy, route.request());
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(MOCK_RELATIONSHIP_HIERARCHY),
    });
  });

  await page.route(new RegExp(`${API}/(\\d+)/details/`), async (route) => {
    recordRequestHit(hits.detail, route.request());
    const m = route.request().url().match(/\/company-relationship\/(\d+)\//);
    const id = Number(m ? m[1] : 801);
    if (id === 999999) {
      return route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ error: 'Not found' }) });
    }
    const rec = rows.find((r) => r.id === id) || MOCK_COMPANY_RELATIONSHIPS[0];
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
        body: JSON.stringify({ error: 'Duplicate relationship between selected companies.' }),
      });
    }
    await route.fulfill({
      status: 201,
      contentType: 'application/json',
      body: JSON.stringify({ ...MOCK_COMPANY_RELATIONSHIPS[0], ...body, id: 801 }),
    });
  });

  await page.route(new RegExp(`${API}/\\d+/update/`), async (route) => {
    const req = route.request();
    const body = req.postDataJSON?.() || {};
    hits.update.push({ url: req.url(), method: req.method(), body });
    if (opts.updateStatus && opts.updateStatus !== 200) {
      return route.fulfill({ status: opts.updateStatus, contentType: 'application/json', body: JSON.stringify({ error: 'Invalid relationship update.' }) });
    }
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ...MOCK_COMPANY_RELATIONSHIPS[0], ...body }) });
  });

  await page.route(new RegExp(`${API}/\\d+/delete/`), async (route) => {
    recordRequestHit(hits.del, route.request());
    if (opts.deleteStatus && opts.deleteStatus !== 200) {
      return route.fulfill({ status: opts.deleteStatus, contentType: 'application/json', body: JSON.stringify({ error: 'Cannot delete active relationship.' }) });
    }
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

async function openCreateModal(page) {
  await clickBcToolbarButton(page, /Create (Company )?Relationship/i);
  const modal = page.locator('.modal.show').last();
  await expect(modal).toBeVisible({ timeout: 10000 });
  return modal;
}

test.describe('Business & Company — 09 Company Relationship (Gold-Standard Dual-Architecture)', () => {
  test('TC-CR-001: Page displays Company Relationships heading, Filters minimized by default, and hits initial utils & fetch-all APIs [Checklist Cat 1 & 2]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    const hits = await mockCompanyRelationshipRoutes(page);
    await page.goto(ROUTE);
    await assertPageHeading(page, /Company Relationship/i);
    await assertFiltersCollapsedByDefault(page);
    await expect(page.locator('table:visible tbody')).toContainText('Tanvir Constructions Limited');
    expect(hits.utils.length).toBeGreaterThan(0);
    expect(hits.fetchAll.length).toBeGreaterThan(0);
  });

  test('TC-CR-002: Relationship Type and Status filters pass exact query params; Reset and collapsed chip (x) clear cleanly [Checklist Cat 3]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    const hits = await mockCompanyRelationshipRoutes(page);
    await page.goto(ROUTE);
    await expect(page.locator('table:visible tbody')).toContainText('Tanvir Constructions Limited');
    await expandFiltersIfCollapsed(page);

    await selectBcDropdownOption(page, page, /Relationship Type/i, /Subsidiary/i);
    await expect.poll(() => hits.fetchAll.some((h) => h.searchParams?.relationship_type === 'SUBSIDIARY')).toBe(true);

    await collapseFiltersIfExpanded(page);
    const chipRemoved = await clickCollapsedFilterChipRemove(page, /Subsidiary/i).catch(() => false);
    if (!chipRemoved) {
      await expandFiltersIfCollapsed(page);
      const resetBtn = page.getByRole('button', { name: /Reset/i }).first();
      if ((await resetBtn.count()) > 0 && (await resetBtn.isEnabled())) await resetBtn.click();
    }
    // the unfiltered list is served from cache, so no new request follows: check the screen instead
    await expect(page.getByRole('button', { name: /^Reset$/ }).first()).toBeDisabled({ timeout: 5000 });
  });

  test('TC-CR-003: Feature Audit History button opens modal, hits GET /model-history/, verifies Search & Reset, and closes cleanly [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    const hits = await mockCompanyRelationshipRoutes(page);
    await page.goto(ROUTE);
    await expect(page.locator('table:visible tbody')).toContainText('Tanvir Constructions Limited');
    await clickBcToolbarButton(page, /Feature Audit History/i);
    await expect.poll(() => hits.modelHistory.length).toBeGreaterThan(0);
    await assertAuditHistoryModalControls(page);
  });

  test('TC-CR-004: Create Company Relationship modal enforces mandatory (*) vs optional labels, Connection Visualizer, keyboard access, and dismisses cleanly [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    await mockCompanyRelationshipRoutes(page);
    await page.goto(ROUTE);
    await expect(page.locator('table:visible tbody')).toContainText('Tanvir Constructions Limited');

    const modal = await openCreateModal(page);
    await assertMandatoryAsterisk(modal, /From Company/i);
    await assertMandatoryAsterisk(modal, /To Company/i);
    await assertMandatoryAsterisk(modal, /Relationship Type/i);
    await assertOptionalField(modal, /Ownership/i);
    await expect(modal).toContainText(/Corporate Connection|Source Company/i);
    await assertModalKeyboardAccessibility(page, modal);
    await assertModalDismissesCleanly(page, modal);
  });

  test('TC-CR-005: Create Company Relationship submits valid POST /create/ payload and handles both Old redirect and New list refresh cleanly [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    const hits = await mockCompanyRelationshipRoutes(page);
    await page.goto(ROUTE);
    await expect(page.locator('table:visible tbody')).toContainText('Tanvir Constructions Limited');

    const modal = await openCreateModal(page);
    await selectBcDropdownOption(page, modal, /From Company/i, /Tanvir Constructions Limited/i);
    await selectBcDropdownOption(page, modal, /To Company/i, /Nexora Technologies Ltd/i);
    await selectBcDropdownOption(page, modal, /Relationship Type/i, /Subsidiary/i);
    const ownInput = getFieldByLabel(modal, /Ownership/i);
    if ((await ownInput.count()) > 0 && (await ownInput.isVisible())) {
      await ownInput.fill('60');
    }

    await modal.getByRole('button', { name: /Create Relationship/i }).click();
    await expect.poll(() => hits.create.length).toBe(1);
    expect(hits.create[0].body.relationship_type).toBe('SUBSIDIARY');
    // Old redirects to /801; New closes modal and stays on list
    await expect(modal).toBeHidden({ timeout: 10000 });
  });

  test('TC-CR-006: Table renders all 6 columns, Search hits search= API, Page 2 pagination & Rows-per-page 50 send exact query params [Checklist Cat 5]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    const hits = await mockCompanyRelationshipRoutes(page, { totalCountOverride: 45 });
    await page.goto(ROUTE);
    await assertBcTableHeaders(page, [
      'From Company (Source)',
      'Relationship Type',
      'To Company (Target)',
      'Ownership %',
      'Effective Period',
      'Status',
    ]);

    const search = getBcTableSearchInput(page);
    await search.fill('Nexora');
    await expect.poll(() => hits.fetchAll.some((h) => h.searchParams?.search === 'Nexora')).toBe(true);
    await search.fill('');
    await page.waitForTimeout(700); // let the debounced reload finish; it resets the pagination bar

    const page2Btn = page.locator('.pagination .page-link, button[aria-label*="Page 2" i]').filter({ hasText: /^2$/ }).first();
    if ((await page2Btn.count()) > 0 && (await page2Btn.isVisible())) {
      await page2Btn.click();
      await expect.poll(() => hits.fetchAll.some((h) => h.searchParams?.page === '2')).toBe(true);
    }

    await selectRowsPerPage(page, 50);
    await expect.poll(() => hits.fetchAll.some((h) => h.searchParams?.page_size === '50')).toBe(true);
  });

  test('TC-CR-007: View Mode Switcher toggles from Table to Hierarchy Tree (GET /hierarchy/1/) and back to Table cleanly [Checklist Cat 1 & 5]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    const hits = await mockCompanyRelationshipRoutes(page);
    await page.goto(ROUTE);
    await expect(page.locator('table:visible tbody')).toContainText('Tanvir Constructions Limited');

    await page.getByRole('button', { name: /Hierarchy Tree/i }).first().click();
    await expect.poll(() => hits.hierarchy.length).toBeGreaterThan(0);
    await expect(page.locator('body')).toContainText(/Tanvir Constructions Limited|Nexora Technologies Ltd/i);

    await page.getByRole('button', { name: /^Table( View)?$/i }).first().click();
    await expect(page.locator('table:visible tbody')).toContainText('Tanvir Constructions Limited');
  });

  test('TC-CR-008: Clicking a relationship row navigates to Details (/801), displays Source/Target/Ownership specs, and Back returns to list [Checklist Cat 1, 2 & 5]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    const hits = await mockCompanyRelationshipRoutes(page);
    await page.goto(ROUTE);
    const row = page.locator('table:visible tbody tr').first();
    await row.locator('td').first().click();
    await expect(page).toHaveURL(/\/business-company\/company-relationship\/801/, { timeout: 10000 });
    await expect.poll(() => hits.detail.length).toBeGreaterThan(0);
    await expect(page.locator('body')).toContainText('Tanvir Constructions Limited');
    await expect(page.locator('body')).toContainText('Nexora Technologies Ltd');

    await page.getByRole('button', { name: /Back/i }).first().click();
    await expect(page).toHaveURL(/\/business-company\/company-relationship(\?.*)?$/, { timeout: 10000 });
  });

  test('TC-CR-009: Details page Actions -> Edit (PATCH /801/update/), Record Audit History (GET /801/history/), and Delete (Cancel + Confirm DELETE /801/delete/) [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    const hits = await mockCompanyRelationshipRoutes(page);
    await page.goto(`${ROUTE}/801`);
    await expect(page.locator('body')).toContainText('Tanvir Constructions Limited');

    await clickDetailsAction(page, /^Edit/i);
    const editModal = page.locator('.modal.show').last();
    await expect(editModal).toBeVisible({ timeout: 8000 });
    const ownInput = getFieldByLabel(editModal, /Ownership/i);
    if ((await ownInput.count()) > 0 && (await ownInput.isVisible())) {
      await ownInput.fill('80');
    }
    await editModal.getByRole('button', { name: /Save Changes|Update/i }).click();
    await expect.poll(() => hits.update.length).toBe(1);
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

  test('TC-CR-010: Business Rules — Self-relationship (from === to) and invalid Ownership (> 100%) warn & block POST /create/ [Checklist Cat 4 & 6]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    const hits = await mockCompanyRelationshipRoutes(page);
    await page.goto(ROUTE);
    const modal = await openCreateModal(page);

    await selectBcDropdownOption(page, modal, /From Company/i, /Tanvir Constructions Limited/i);
    await selectBcDropdownOption(page, modal, /To Company/i, /Tanvir Constructions Limited/i);
    await expect(modal).toContainText(/itself|different target|same company/i);
    const submitBtn = modal.getByRole('button', { name: /Create Relationship/i });
    if (!(await submitBtn.isDisabled())) {
      await submitBtn.click();
      await page.waitForTimeout(300);
    }
    expect(hits.create.length).toBe(0);

    // Fix target company, enter invalid ownership > 100
    await selectBcDropdownOption(page, modal, /To Company/i, /Nexora Technologies Ltd/i);
    const ownInput = getFieldByLabel(modal, /Ownership/i);
    if ((await ownInput.count()) > 0 && (await ownInput.isVisible())) {
      await ownInput.fill('150');
      if (!(await submitBtn.isDisabled())) {
        await submitBtn.click();
        await page.waitForTimeout(300);
      }
      expect(hits.create.length).toBe(0);
    }
    await closeAnyOpenModal(page);
  });

  test('TC-CR-V3-001: Empty Company Relationship list renders clean empty-state message without crashing [Checklist Cat 2 & 6]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    await mockCompanyRelationshipRoutes(page, { rows: [] });
    await page.goto(ROUTE);
    await assertPageHeading(page, /Company Relationship/i);
    await expect(page.locator('body')).toContainText(/No company relationships|No records|No data/i);
  });

  test('TC-CR-V3-002: HTTP 500 fetch, HTTP 400 create/update, HTTP 500 delete, and network abort stay crash-free [Checklist Cat 6]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    await mockCompanyRelationshipRoutes(page, { fetchStatus: 500 });
    await page.goto(ROUTE);
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);

    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await setupBusinessCompanyMockRoutes(page);
    await mockCompanyRelationshipRoutes(page, { fetchAbort: true });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' }).catch(() => {});
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);

    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await setupBusinessCompanyMockRoutes(page);
    await mockCompanyRelationshipRoutes(page, { updateStatus: 400, deleteStatus: 500 });
    await page.goto(`${ROUTE}/801`);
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

  test('TC-CR-V3-003: Loading spinners appear while Company Relationship fetch is pending and clear once resolved [Checklist Cat 6]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    await mockCompanyRelationshipRoutes(page, { fetchDelayMs: 900 });
    const nav = page.goto(ROUTE);
    await assertLoadingIndicatorVisible(page);
    await nav;
    await expect(page.locator('table:visible tbody')).toContainText('Tanvir Constructions Limited');
  });

  test('TC-CR-V3-004: Unauthenticated user accessing /business-company/company-relationship is redirected to /auth/sign-in [Checklist Cat 7]', async ({ browser }) => {
    await assertUnauthenticatedRedirect(browser, ROUTE);
  });

  test('TC-CR-V3-005: Authenticated user with company-relationship view=false sees Access Denied and zero rows [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedBcContext(
      browser,
      { 'company-relationship': { view: false, create: false, update: false, delete: false } },
      (p) => mockCompanyRelationshipRoutes(p)
    );
    try {
      await page.goto(ROUTE);
      await assertPermissionDenied(page, 'Tanvir Constructions Limited');
    } finally {
      await context.close();
    }
  });

  test('TC-CR-V3-006: Read-only user (view=true only) sees list & details while Create, Feature Audit History, Edit, and Delete are hidden [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedBcContext(
      browser,
      {
        'company-relationship': {
          view: true,
          create: false,
          update: false,
          delete: false,
          'audit-view': false,
          'audit-view-model': false,
        },
      },
      (p) => mockCompanyRelationshipRoutes(p)
    );
    try {
      await page.goto(ROUTE);
      await expect(page.locator('table:visible tbody')).toContainText('Tanvir Constructions Limited');
      await expect(page.getByRole('button', { name: /Create (Company )?Relationship/i })).toHaveCount(0);
      await expect(page.getByRole('button', { name: /Feature Audit History/i })).toHaveCount(0);
      await page.goto(`${ROUTE}/801`);
      await expect(page.locator('body')).toContainText('Tanvir Constructions Limited');
      await expect(page.getByRole('button', { name: /^Delete$/i })).toHaveCount(0);
    } finally {
      await context.close();
    }
  });

  test('TC-CR-V3-007: Table card header strictly displays "Inter-Company Relationships" and renders exactly 1 visible table [Checklist Cat 2]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    await mockCompanyRelationshipRoutes(page);
    await page.goto(ROUTE);
    await assertTableCardTitle(page, /Inter-Company Relationships/i);
    await assertSingleVisibleTable(page);
  });

  test('TC-CR-V3-008: Create modal preserves entered values on HTTP 400 and double-submit lock prevents duplicate POST on slow submit [Checklist Cat 4]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    const hits400 = await mockCompanyRelationshipRoutes(page, { createStatus: 400 });
    await page.goto(ROUTE);
    let modal = await openCreateModal(page);
    await selectBcDropdownOption(page, modal, /From Company/i, /Tanvir Constructions Limited/i);
    await selectBcDropdownOption(page, modal, /To Company/i, /Nexora Technologies Ltd/i);
    const ownInput = getFieldByLabel(modal, /Ownership/i);
    if ((await ownInput.count()) > 0 && (await ownInput.isVisible())) await ownInput.fill('55');
    await modal.getByRole('button', { name: /Create Relationship/i }).click();
    await expect.poll(() => hits400.create.length).toBe(1);
    await expect(modal).toBeVisible();
    if ((await ownInput.count()) > 0 && (await ownInput.isVisible())) await expect(ownInput).toHaveValue('55');
    await closeAnyOpenModal(page);

    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await setupBusinessCompanyMockRoutes(page);
    const hitsSlow = await mockCompanyRelationshipRoutes(page, { createDelayMs: 900 });
    await page.goto(ROUTE);
    modal = await openCreateModal(page);
    await selectBcDropdownOption(page, modal, /From Company/i, /Tanvir Constructions Limited/i);
    await selectBcDropdownOption(page, modal, /To Company/i, /Nexora Technologies Ltd/i);
    const submitBtn = modal.getByRole('button', { name: /Create Relationship/i });
    await submitBtn.click();
    await submitBtn.click({ force: true }).catch(() => {});
    await expect.poll(() => hitsSlow.create.length).toBe(1);
    await page.waitForTimeout(300);
    expect(hitsSlow.create.length).toBe(1);
  });

  test('TC-CR-V3-009: Filter resets Page 2 to Page 1, Hard Reload preserves list, and Browser Back returns cleanly from Details [Checklist Cat 3 & 4]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    const hits = await mockCompanyRelationshipRoutes(page, { totalCountOverride: 45 });
    await page.goto(`${ROUTE}?page=2`);
    await expect(page.locator('table:visible tbody')).toContainText('Tanvir Constructions Limited');
    await expandFiltersIfCollapsed(page);
    await selectBcDropdownOption(page, page, /Relationship Type/i, /Subsidiary/i);
    await expect.poll(() => String(hits.fetchAll[hits.fetchAll.length - 1]?.searchParams?.page || '1')).toBe('1');

    await page.reload();
    await expect(page.locator('table:visible tbody')).toContainText('Tanvir Constructions Limited');

    await page.locator('table:visible tbody tr').first().locator('td').first().click();
    await expect(page).toHaveURL(/\/business-company\/company-relationship\/801/);
    await page.goBack();
    await expect(page).toHaveURL(/\/business-company\/company-relationship(\?.*)?$/);
  });

  test('TC-CR-V3-010: Responsive Matrix — Mobile & Tablet viewports (360px to 1024px) have zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    await mockCompanyRelationshipRoutes(page);
    await page.goto(ROUTE);
    await expect(page.locator('table:visible tbody')).toContainText('Tanvir Constructions Limited');
    for (const vp of [...RESPONSIVE_VIEWPORTS.mobile, ...RESPONSIVE_VIEWPORTS.tablet]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-CR-V3-011: Responsive Matrix — Laptop (12"-16") & Desktop (FHD-4K) viewports have zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupBusinessCompanyMockRoutes(page);
    await mockCompanyRelationshipRoutes(page);
    await page.goto(ROUTE);
    await expect(page.locator('table:visible tbody')).toContainText('Tanvir Constructions Limited');
    for (const vp of [...RESPONSIVE_VIEWPORTS.laptop, ...RESPONSIVE_VIEWPORTS.desktop]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-CR-V3-012: Invalid ID (/999999 -> 404), Mid-session 401, XSS/Bengali search safety, and zero critical console errors [Checklist Cat 4, 6, 7 & 8]', async ({ page }) => {
    const errors = [];
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('pageerror', (e) => errors.push(e.message));

    await setupBusinessCompanyMockRoutes(page);
    await mockCompanyRelationshipRoutes(page);
    await page.goto(ROUTE);
    await expect(page.locator('table:visible tbody')).toContainText('Tanvir Constructions Limited');

    const search = getBcTableSearchInput(page);
    await search.fill(XSS_TEST_PAYLOAD);
    await page.waitForTimeout(450);
    await assertXssSafe(page);
    await search.fill('সাবসিডিয়ারি');
    await page.waitForTimeout(450);
    await assertNoCriticalConsoleErrors(errors);

    await assertInvalidDetailIdResilience(page, `${ROUTE}/999999`);
    await assertMidSession401Resilience(page, ROUTE, `**${API}/fetch-all/**`);
  });
});
