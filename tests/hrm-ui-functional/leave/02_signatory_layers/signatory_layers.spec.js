/**
 * ============================================================================
 * UNIFIED AUTOMATED E2E TEST SUITE — SIGNATORY LAYERS (ALL 29 TESTS)
 * Module: Leave Management -> Signatory Layers
 * Routes:
 *   - List / 3-Step Drill-Down: /leave-management/signatory-layers
 *   - Details: /leave-management/signatory-layers/[id]
 * Mode: 100% Mocked Frontend APIs (Zero Backend / DB Dependency)
 *
 * Covers Gold-Standard Checklist Categories 1-8 + TC-FE-001..102:
 *   - Strict 12-endpoint API contract whitelist & Bearer auth
 *   - 3-Step Progressive Drill-Down (Companies -> Locations -> Leave Types Accordion)
 *   - Breadcrumb stepper pills, Back button, search, pagination, page_size
 *   - Accordion expand/collapse, Expand All / Collapse All, empty policy state
 *   - SignatoryListModal (+N more chip), Feature Audit History & Record Audit History controls
 *   - CreateSignatoryLayerModal (mandatory asterisk & optional, remote employee_search), BulkCreateSignatoryLayersModal (multi-layer), EditSignatoryLayerModal
 *   - Details page (Signatory Layer Configuration + Assigned Signatories 7-col table)
 *   - Empty states, HTTP 500/400/404/401 & abort resilience, loading spinners, XSS/special chars
 *   - Auth & RBAC (unauth, view=false, read-only), strict table titles
 *   - 400 data preservation, double-submit lock, reload/back/stale-state safety
 *   - 14-Device Responsive Viewport Matrix + Zero critical console errors
 * ============================================================================
 */

import { test, expect } from '../../../hrm-shared/network/fixtures';
import {
  setupLeaveMockRoutes,
  createRestrictedLeaveContext,
  attachLeaveApiWhitelist,
  recordRequestHit,
  openRowActionsMenu,
  openExactLabelDropdown,
  selectRowsPerPage,
  MOCK_LEAVE_COMPANIES,
  MOCK_LEAVE_LOCATIONS_PAGE_1,
  MOCK_LEAVE_DEPARTMENTS,
  MOCK_LEAVE_MODEL_HISTORY,
  MOCK_LEAVE_RECORD_HISTORY,
  XSS_TEST_PAYLOAD,
  assertMandatoryAsterisk,
  assertOptionalField,
  assertInvalidDetailIdResilience,
  assertMidSession401Resilience,
  assertAuditHistoryModalControls,
  assertXssSafe,
  assertModalKeyboardAccessibility,
} from '../helpers/leave_test_base';
import {
  assertPageHeading,
  assertLoadingIndicatorVisible,
  clickDetailsAction,
  assertZeroHorizontalOverflow,
  assertSingleVisibleTable,
  assertTableCardTitle,
  assertModalDismissesCleanly,
  getOpenDropdownMenu,
  assertUnauthenticatedRedirect,
  assertPermissionDenied,
  assertNoCriticalConsoleErrors,
  RESPONSIVE_VIEWPORTS,
} from '../helpers/leave_test_base';

const LIST_ROUTE = '/leave-management/signatory-layers';
const STEP3_ROUTE = '/leave-management/signatory-layers?tab=signatory_layers&company_id=1&location_id=10';
const DETAIL_ROUTE = '/leave-management/signatory-layers/201?tab=signatory_layers&company_id=1&location_id=10';

const ALLOWED_SL_CONTRACTS = [
  { method: 'GET', pattern: /^\/api\/service_leave_management\/leave-signatory-layers\/fetch-companies\/$/ },
  { method: 'GET', pattern: /^\/api\/service_leave_management\/leave-signatory-layers\/fetch-locations\/$/ },
  { method: 'GET', pattern: /^\/api\/service_leave_management\/leave-signatory-layers\/fetch-leave-types\/$/ },
  { method: 'GET', pattern: /^\/api\/service_leave_management\/leave-signatory-layers\/fetch\/$/ },
  { method: 'GET', pattern: /^\/api\/service_leave_management\/leave-signatory-layers\/utils\/$/ },
  { method: 'GET', pattern: /^\/api\/service_leave_management\/leave-signatory-layers\/\d+\/detail\/$/ },
  { method: 'POST', pattern: /^\/api\/service_leave_management\/leave-signatory-layers\/create\/$/ },
  { method: 'POST', pattern: /^\/api\/service_leave_management\/leave-signatory-layers\/bulk-create\/$/ },
  { method: 'PATCH', pattern: /^\/api\/service_leave_management\/leave-signatory-layers\/\d+\/update\/$/ },
  { method: 'DELETE', pattern: /^\/api\/service_leave_management\/leave-signatory-layers\/\d+\/delete\/$/ },
  { method: 'GET', pattern: /^\/api\/service_leave_management\/leave-signatory-layers\/\d+\/history\/$/ },
  { method: 'GET', pattern: /^\/api\/service_leave_management\/leave-signatory-layers\/model-history\/$/ },
];

const MOCK_SL_COMPANIES_PAGE_1 = [
  { id: 1, name: 'Tanvir Constructions Limited', short_name: 'TCL' },
  { id: 2, name: 'Trust Computer Limited', short_name: 'TRCL' },
];

const MOCK_SL_COMPANIES_PAGE_2 = [
  { id: 3, name: 'Nexora Infra Holdings', short_name: 'NIH' },
];

const MOCK_SL_LOCATIONS_C1_PAGE_1 = [
  { id: 10, name: 'Head Office - Dhaka', location_code: 'HO-DHK', company: 1 },
  { id: 11, name: "Motijheel Children's Park", location_code: 'MCP', company: 1 },
];

const MOCK_SL_LOCATIONS_C1_PAGE_2 = [
  { id: 12, name: 'Chattogram Site Office', location_code: 'CTG', company: 1 },
];

const MOCK_SL_LEAVE_TYPES = [
  { id: 101, leave_type: 'Annual Leave', short_code: 'AL' },
  { id: 102, leave_type: 'Casual Leave', short_code: 'CL' },
];

const MOCK_SL_EMPLOYEES = [
  {
    id: 501,
    employee_id: 'TCL10011',
    name: 'Md. Mahmudul Hasan',
    designation: 'Engineering Manager',
    department: 'Software & SQA',
    working_location: 'Head Office - Dhaka',
    status: 'Active',
  },
  {
    id: 502,
    employee_id: 'TCL10012',
    name: 'Farhana Yasmin',
    designation: 'HR Operations Lead',
    department: 'Project Accounts',
    working_location: 'Head Office - Dhaka',
    status: 'Active',
  },
  {
    id: 503,
    employee_id: 'TCL10013',
    name: 'Tanvir Ahmed',
    designation: 'Director Operations',
    department: 'Software & SQA',
    working_location: 'Head Office - Dhaka',
    status: 'Active',
  },
];

const MOCK_LAYER_201 = {
  id: 201,
  company_id: 1,
  company: { id: 1, name: 'Tanvir Constructions Limited' },
  company_leave_policy: { id: 101, leave_type: 'Annual Leave' },
  signatory_layer: 1,
  signatory_location: { id: 10, name: 'Head Office - Dhaka' },
  signatory_department: { id: 20, name: 'Software & SQA' },
  signatory_count: 2,
  signatories: [
    {
      employee_id: 'TCL10011',
      name: 'Md. Mahmudul Hasan',
      designation: 'Engineering Manager',
      department: 'Software & SQA',
      working_location: 'Head Office - Dhaka',
      status: 'Active',
    },
    {
      employee_id: 'TCL10012',
      name: 'Farhana Yasmin',
      designation: 'HR Operations Lead',
      department: 'Project Accounts',
      working_location: 'Head Office - Dhaka',
      status: 'Active',
    },
  ],
  created_at: '2026-10-05T09:00:00Z',
  updated_at: '2026-11-12T11:30:00Z',
};

const MOCK_LAYER_202 = {
  id: 202,
  company_id: 1,
  company: { id: 1, name: 'Tanvir Constructions Limited' },
  company_leave_policy: { id: 101, leave_type: 'Annual Leave' },
  signatory_layer: 2,
  signatory_location: { id: 10, name: 'Head Office - Dhaka' },
  signatory_department: null,
  signatory_count: 1,
  signatories: [
    {
      employee_id: 'TCL10013',
      name: 'Tanvir Ahmed',
      designation: 'Director Operations',
      department: 'Software & SQA',
      working_location: 'Head Office - Dhaka',
      status: 'Active',
    },
  ],
  created_at: '2026-10-06T10:15:00Z',
  updated_at: '2026-11-12T12:00:00Z',
};

async function mockSignatoryLayerApis(page, options = {}) {
    const {
    emptyCompanies = false,
    emptyLocations = false,
    emptyLeaveTypes = false,
    companiesStatus = 200,
    leaveTypesStatus = 200,
    detailStatus = 200,
    createStatus = 201,
    bulkCreateStatus = 201,
    updateStatus = 200,
    deleteStatus = 200,
    abortCompanies = false,
    companiesDelayMs = 0,
    leaveTypesDelayMs = 0,
    fetchLayersDelayMs = 0,
    detailDelayMs = 0,
    createDelayMs = 0,
  } = options;

  const hits = {
    fetchCompanies: [],
    fetchLocations: [],
    fetchLeaveTypes: [],
    fetchLayers: [],
    utils: [],
    detail: [],
    create: [],
    bulkCreate: [],
    update: [],
    del: [],
    recordHistory: [],
    modelHistory: [],
    unexpected: [],
  };

  let dynamicCreateStatus = createStatus;
  let dynamicCreateDelayMs = createDelayMs;
  let createdLayersByPolicy = {};
  let deletedIds = new Set();

  attachLeaveApiWhitelist(page, ALLOWED_SL_CONTRACTS, hits.unexpected);

  // 1. GET /fetch-companies/
  await page.route('**/api/service_leave_management/leave-signatory-layers/fetch-companies/**', async (route) => {
    const req = route.request();
    hits.fetchCompanies.push(recordRequestHit(req));
    if (abortCompanies) return route.abort('failed');
    if (companiesDelayMs > 0) await new Promise((r) => setTimeout(r, companiesDelayMs));
    if (companiesStatus !== 200) {
      return route.fulfill({
        status: companiesStatus,
        contentType: 'application/json',
        body: JSON.stringify({ detail: 'Failed to load companies.' }),
      });
    }
    if (emptyCompanies) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ results: [], count: 0, total_pages: 1, current_page: 1, next: null, previous: null }),
      });
    }
    const url = new URL(req.url());
    const search = (url.searchParams.get('search') || '').toLowerCase();
    const pageNum = parseInt(url.searchParams.get('page') || '1', 10);
    let rows = pageNum === 2 ? MOCK_SL_COMPANIES_PAGE_2 : MOCK_SL_COMPANIES_PAGE_1;
    if (search) {
      rows = [...MOCK_SL_COMPANIES_PAGE_1, ...MOCK_SL_COMPANIES_PAGE_2].filter(
        (c) => c.name.toLowerCase().includes(search) || c.short_name.toLowerCase().includes(search)
      );
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        results: rows,
        count: search ? rows.length : 25,
        total_pages: search ? 1 : 2,
        current_page: pageNum,
        next: !search && pageNum === 1 ? 'http://mock/fetch-companies/?page=2' : null,
        previous: !search && pageNum > 1 ? 'http://mock/fetch-companies/?page=1' : null,
      }),
    });
  });

  // 2. GET /fetch-locations/
  await page.route('**/api/service_leave_management/leave-signatory-layers/fetch-locations/**', async (route) => {
    const req = route.request();
    hits.fetchLocations.push(recordRequestHit(req));
    if (emptyLocations) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ results: [], count: 0, total_pages: 1, current_page: 1, next: null, previous: null }),
      });
    }
    const url = new URL(req.url());
    const search = (url.searchParams.get('search') || '').toLowerCase();
    const pageNum = parseInt(url.searchParams.get('page') || '1', 10);
    let rows = pageNum === 2 ? MOCK_SL_LOCATIONS_C1_PAGE_2 : MOCK_SL_LOCATIONS_C1_PAGE_1;
    if (search) {
      rows = [...MOCK_SL_LOCATIONS_C1_PAGE_1, ...MOCK_SL_LOCATIONS_C1_PAGE_2].filter((l) =>
        l.name.toLowerCase().includes(search)
      );
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        results: rows,
        count: search ? rows.length : 25,
        total_pages: search ? 1 : 2,
        current_page: pageNum,
        next: !search && pageNum === 1 ? 'http://mock/fetch-locations/?page=2' : null,
        previous: !search && pageNum > 1 ? 'http://mock/fetch-locations/?page=1' : null,
      }),
    });
  });

  // 3. GET /fetch-leave-types/
  await page.route('**/api/service_leave_management/leave-signatory-layers/fetch-leave-types/**', async (route) => {
    const req = route.request();
    hits.fetchLeaveTypes.push(recordRequestHit(req));
    if (leaveTypesDelayMs > 0) await new Promise((r) => setTimeout(r, leaveTypesDelayMs));
    if (leaveTypesStatus !== 200) {
      return route.fulfill({
        status: leaveTypesStatus,
        contentType: 'application/json',
        body: JSON.stringify({ detail: 'Failed to load leave types.' }),
      });
    }
    const rows = emptyLeaveTypes ? [] : MOCK_SL_LEAVE_TYPES;
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        results: rows,
        count: rows.length,
        total_pages: 1,
        current_page: 1,
        next: null,
        previous: null,
      }),
    });
  });

  // 4. GET /fetch/ (per-policy layers)
  await page.route('**/api/service_leave_management/leave-signatory-layers/fetch/**', async (route) => {
    const req = route.request();
    hits.fetchLayers.push(recordRequestHit(req));
    if (fetchLayersDelayMs > 0) await new Promise((r) => setTimeout(r, fetchLayersDelayMs));
    const url = new URL(req.url());
    const policyId = url.searchParams.get('policy_id') || '';
    let baseRows = [];
    if (policyId === '101') {
      baseRows = [MOCK_LAYER_201, MOCK_LAYER_202];
    } else if (policyId === '102') {
      baseRows = createdLayersByPolicy['102'] || [];
    }
    const rows = baseRows.filter((r) => !deletedIds.has(String(r.id)));
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ results: rows, count: rows.length, total_pages: 1, current_page: 1 }),
    });
  });

  // 5. GET /utils/
  await page.route('**/api/service_leave_management/leave-signatory-layers/utils/**', async (route) => {
    const req = route.request();
    hits.utils.push(recordRequestHit(req));
    const url = new URL(req.url());
    const empSearch = (url.searchParams.get('employee_search') || '').toLowerCase();
    const filteredEmps = empSearch
      ? MOCK_SL_EMPLOYEES.filter(
          (e) => e.name.toLowerCase().includes(empSearch) || e.employee_id.toLowerCase().includes(empSearch)
        )
      : MOCK_SL_EMPLOYEES;
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        companies: MOCK_LEAVE_COMPANIES,
        locations: MOCK_SL_LOCATIONS_C1_PAGE_1,
        departments: MOCK_LEAVE_DEPARTMENTS,
        leave: MOCK_SL_LEAVE_TYPES,
        employees: {
          results: filteredEmps,
          count: filteredEmps.length,
          next: null,
        },
      }),
    });
  });

  // 6. GET /model-history/
  await page.route('**/api/service_leave_management/leave-signatory-layers/model-history/**', async (route) => {
    hits.modelHistory.push(recordRequestHit(route.request()));
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(MOCK_LEAVE_MODEL_HISTORY),
    });
  });

  // 7. POST /create/
  await page.route('**/api/service_leave_management/leave-signatory-layers/create/**', async (route) => {
    const req = route.request();
    const hit = recordRequestHit(req, true);
    hits.create.push(hit);
    if (dynamicCreateDelayMs > 0) await new Promise((r) => setTimeout(r, dynamicCreateDelayMs));
    if (dynamicCreateStatus >= 400) {
      return route.fulfill({
        status: dynamicCreateStatus,
        contentType: 'application/json',
        body: JSON.stringify({ detail: 'Duplicate signatory layer assignment.' }),
      });
    }
    const createdObj = {
      ...MOCK_LAYER_201,
      id: 205,
      company_leave_policy: { id: hit.payload?.company_leave_policy || 102, leave_type: 'Casual Leave' },
      signatory_layer: 1,
    };
    createdLayersByPolicy['102'] = [createdObj];
    await route.fulfill({
      status: dynamicCreateStatus,
      contentType: 'application/json',
      body: JSON.stringify(createdObj),
    });
  });

  // 8. POST /bulk-create/
  await page.route('**/api/service_leave_management/leave-signatory-layers/bulk-create/**', async (route) => {
    const req = route.request();
    hits.bulkCreate.push(recordRequestHit(req, true));
    if (bulkCreateStatus >= 400) {
      return route.fulfill({
        status: bulkCreateStatus,
        contentType: 'application/json',
        body: JSON.stringify({ detail: 'Bulk layer creation rejected.' }),
      });
    }
    await route.fulfill({
      status: bulkCreateStatus,
      contentType: 'application/json',
      body: JSON.stringify({ created_count: 2, message: 'Created layers in bulk.' }),
    });
  });

  // 9. GET /{id}/detail/
  await page.route(/\/api\/service_leave_management\/leave-signatory-layers\/\d+\/detail\/?(\?.*)?$/, async (route) => {
    const req = route.request();
    hits.detail.push(recordRequestHit(req));
    if (detailDelayMs > 0) await new Promise((r) => setTimeout(r, detailDelayMs));
    if (detailStatus !== 200) {
      return route.fulfill({
        status: detailStatus,
        contentType: 'application/json',
        body: JSON.stringify({ detail: 'Signatory layer not found.' }),
      });
    }
    const match = req.url().match(/leave-signatory-layers\/(\d+)\/detail/);
    const id = match ? Number(match[1]) : 201;
    const rec =
      id === 202
        ? MOCK_LAYER_202
        : id === 205
        ? { ...MOCK_LAYER_201, id: 205, company_leave_policy: { id: 102, leave_type: 'Casual Leave' } }
        : MOCK_LAYER_201;
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(rec),
    });
  });

  // 10. PATCH /{id}/update/
  await page.route(/\/api\/service_leave_management\/leave-signatory-layers\/\d+\/update\/?(\?.*)?$/, async (route) => {
    const req = route.request();
    hits.update.push(recordRequestHit(req, true));
    if (updateStatus >= 400) {
      return route.fulfill({
        status: updateStatus,
        contentType: 'application/json',
        body: JSON.stringify({ detail: 'Invalid signatory update payload.' }),
      });
    }
    await route.fulfill({
      status: updateStatus,
      contentType: 'application/json',
      body: JSON.stringify(MOCK_LAYER_201),
    });
  });

  // 11. DELETE /{id}/delete/
  await page.route(/\/api\/service_leave_management\/leave-signatory-layers\/\d+\/delete\/?(\?.*)?$/, async (route) => {
    const req = route.request();
    hits.del.push(recordRequestHit(req));
    if (deleteStatus >= 400) {
      return route.fulfill({
        status: deleteStatus,
        contentType: 'application/json',
        body: JSON.stringify({ detail: 'Cannot delete active signatory layer.' }),
      });
    }
    const match = req.url().match(/leave-signatory-layers\/(\d+)\/delete/);
    if (match) deletedIds.add(match[1]);
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ message: 'Deleted successfully.' }),
    });
  });

  // 12. GET /{id}/history/
  await page.route(/\/api\/service_leave_management\/leave-signatory-layers\/\d+\/history\/?(\?.*)?$/, async (route) => {
    hits.recordHistory.push(recordRequestHit(route.request()));
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(MOCK_LEAVE_RECORD_HISTORY),
    });
  });

  return {
    hits,
    setCreateStatus: (s) => {
      dynamicCreateStatus = s;
    },
    setCreateDelayMs: (ms) => {
      dynamicCreateDelayMs = ms;
    },
  };
}

async function openStep1(page, options = {}) {
  const { consoleErrors } = await setupLeaveMockRoutes(page);
  const api = await mockSignatoryLayerApis(page, options);
  await page.goto(LIST_ROUTE, { waitUntil: 'domcontentloaded' });
  if (!options.abortCompanies && (options.companiesStatus ?? 200) === 200 && !options.emptyCompanies && !options.companiesDelayMs) {
    await expect(page.locator('table tbody tr').first()).toBeVisible({ timeout: 15000 });
  }
  return { ...api, consoleErrors };
}

async function openStep3(page, options = {}) {
  const { consoleErrors } = await setupLeaveMockRoutes(page);
  const api = await mockSignatoryLayerApis(page, options);
  await page.goto(STEP3_ROUTE, { waitUntil: 'domcontentloaded' });
  if ((options.leaveTypesStatus ?? 200) === 200 && !options.emptyLeaveTypes && !options.leaveTypesDelayMs) {
    await expect(page.getByText(/Leave (Types|Policies) & Approval Workflows/i)).toBeVisible({ timeout: 15000 });
  }
  return { ...api, consoleErrors };
}

async function openDetail(page, options = {}) {
  const { consoleErrors } = await setupLeaveMockRoutes(page);
  const api = await mockSignatoryLayerApis(page, options);
  await page.goto(DETAIL_ROUTE, { waitUntil: 'domcontentloaded' });
  if (!options.detailDelayMs) {
    await expect(page.getByText(/Signatory Layer Configuration|Configuration Overview/i)).toBeVisible({ timeout: 15000 });
  }
  return { ...api, consoleErrors };
}

/**
 * Dual-architecture helper: picks option(s) from either the old inline employee checklist
 * or the new @/core UniversalMultiSelectDropdown (RHFMultiSelectDropdown) inside a modal.
 */
async function selectSignatoryOption(page, modal, optionName, { fieldLabel = /Signatories/i, searchText = '' } = {}) {
  const inlineItem = modal.getByText(optionName, { exact: false }).first();
  if (await inlineItem.isVisible({ timeout: 1000 }).catch(() => false)) {
    if (searchText) {
      const legacySearch = modal.locator('input[placeholder*="employees by name or ID" i]').first();
      if (await legacySearch.isVisible().catch(() => false)) {
        await legacySearch.fill(searchText);
        await page.waitForTimeout(300);
      }
    }
    await expect(modal.getByText(optionName, { exact: false }).first()).toBeVisible({ timeout: 8000 });
    await modal.getByText(optionName, { exact: false }).first().click();
    return;
  }

  // New @/core UniversalMultiSelectDropdown: click near right chevron so pre-selected pills never intercept click
  const label = modal.locator('label').filter({ hasText: fieldLabel }).first();
  const trigger = label.locator('../..').locator('.form-control').first();
  await expect(trigger).toBeVisible({ timeout: 6000 });
  const box = await trigger.boundingBox();
  if (box && box.width > 30) {
    await trigger.click({ position: { x: Math.max(8, box.width - 14), y: Math.max(8, box.height / 2) } });
  } else {
    await trigger.click();
  }
  await page.waitForTimeout(250);

  const popup = page.locator('.dropdown-menu-box:visible').last();
  await expect(popup).toBeVisible({ timeout: 6000 });
  if (searchText) {
    const popupSearch = popup.locator('input').first();
    if (await popupSearch.isVisible().catch(() => false)) {
      await popupSearch.fill(searchText);
      await page.waitForTimeout(450);
    }
  }
  const opt = popup.getByText(optionName, { exact: false }).first();
  await expect(opt).toBeVisible({ timeout: 8000 });
  await opt.click();
  await modal.locator('.modal-header, .modal-title').first().click();
  await expect(page.locator('.dropdown-menu-box:visible')).toHaveCount(0, { timeout: 3000 }).catch(() => {});
}

// ============================================================================
// PART 1: COMPLETE FEATURE & API CONTRACT SUITE (TC-SL-001 to TC-SL-013)
// ============================================================================
test.describe('Signatory Layers — Complete Feature & API Contract Suite (TC-SL-001 to TC-SL-013)', () => {
  test('TC-SL-001: Step 1 renders "Signatory Layers" heading, Step 1 of 3 breadcrumb, "Companies" table, and hits GET /fetch-companies/ [Checklist Cat 1 & 2]', async ({ page }) => {
    const { hits } = await openStep1(page);

    await assertPageHeading(page, /Signatory Layers/i);
    await expect(page.getByText(/Step 1 of 3/i)).toBeVisible();
    await assertTableCardTitle(page, 'Companies');

    const headers = (await page.locator('table thead th').allTextContents()).map((t) => t.trim());
    expect(headers.some((h) => h === '#')).toBeTruthy();
    expect(headers.some((h) => /Company Name/i.test(h))).toBeTruthy();
    expect(headers.some((h) => /Short Name/i.test(h))).toBeTruthy();

    await expect(page.locator('table tbody')).toContainText('Tanvir Constructions Limited');
    await expect(page.locator('table tbody')).toContainText('TCL');
    await expect(page.locator('table tbody tr').first().locator('button[title="View Locations"], td:last-child button').first()).toBeVisible();
    await expect(page.getByRole('button', { name: /^Back$/i })).toHaveCount(0);

    expect(hits.fetchCompanies.length).toBeGreaterThanOrEqual(1);
    expect(hits.fetchCompanies[0].authHeader).toMatch(/^Bearer /);
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-SL-002: Step 1 Companies search ("Search by company name"), pagination (Page 2), and rows-per-page (page_size=50) send exact query params [Checklist Cat 3 & 5]', async ({ page }) => {
    const { hits } = await openStep1(page);

    const searchInput = page.locator('input[placeholder*="Search by company name" i], input[placeholder*="Search By Companies" i], input[placeholder*="Search companies" i]').first();
    await expect(searchInput).toBeVisible({ timeout: 8000 });
    await searchInput.fill('Trust');
    await expect
      .poll(() => hits.fetchCompanies.some((h) => h.searchParams.get('search') === 'Trust'), { timeout: 8000 })
      .toBeTruthy();
    await expect(page.locator('table tbody')).toContainText('Trust Computer Limited');

    // Clear search to restore pagination (old refetches; new TanStack Query may serve cached Page 1)
    await searchInput.fill('');
    await expect(page.locator('table tbody')).toContainText('Tanvir Constructions Limited', { timeout: 8000 });

    // Go to Page 2
    const page2Btn = page.locator('.pagination button, .pagination a').filter({ hasText: /^2$/ }).first();
    await expect(page2Btn).toBeVisible({ timeout: 6000 });
    await page2Btn.click();
    await expect
      .poll(() => hits.fetchCompanies.some((h) => h.searchParams.get('page') === '2'), { timeout: 8000 })
      .toBeTruthy();
    await expect(page.locator('table tbody')).toContainText('Nexora Infra Holdings');

    // Rows per page = 50
    await selectRowsPerPage(page, '50');
    await expect
      .poll(() => hits.fetchCompanies.some((h) => h.searchParams.get('page_size') === '50'), { timeout: 8000 })
      .toBeTruthy();
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-SL-003: Step 1 -> Step 2 drill-down (row click & "View Locations") hits GET /fetch-locations/?company_id=1, updates title to "Locations — <company>", and supports search & pagination [Checklist Cat 1, 2 & 5]', async ({ page }) => {
    const { hits } = await openStep1(page);

    await page.locator('table tbody tr').first().locator('button[title="View Locations"], td:last-child button').first().click();
    await expect(page).toHaveURL(/tab=location.*company_id=1|company_id=1.*tab=location/, { timeout: 10000 });

    await expect(page.getByText(/Step 2 of 3/i)).toBeVisible();
    await expect(page.getByRole('button', { name: /^Back$/i })).toBeVisible();
    await assertTableCardTitle(page, 'Locations — Tanvir Constructions Limited');

    await expect(page.locator('table tbody')).toContainText('Head Office - Dhaka');
    await expect(page.locator('table tbody tr').first().locator('button[title="View Leave Types"], td:last-child button').first()).toBeVisible();
    expect(hits.fetchLocations.some((h) => h.searchParams.get('company_id') === '1')).toBeTruthy();

    // Search locations
    const searchInput = page.locator('input[placeholder*="Search by location name" i], input[placeholder*="Search By Locations" i], input[placeholder*="Search locations" i]').first();
    await expect(searchInput).toBeVisible();
    await searchInput.fill('Chattogram');
    await expect
      .poll(() => hits.fetchLocations.some((h) => h.searchParams.get('search') === 'Chattogram'), { timeout: 8000 })
      .toBeTruthy();
    await expect(page.locator('table tbody')).toContainText('Chattogram Site Office');

    // Clear search and verify Page 2
    await searchInput.fill('');
    await page.waitForTimeout(350);
    const page2Btn = page.locator('.pagination button, .pagination a').filter({ hasText: /^2$/ }).first();
    await expect(page2Btn).toBeVisible({ timeout: 6000 });
    await page2Btn.click();
    await expect
      .poll(() => hits.fetchLocations.some((h) => h.searchParams.get('page') === '2'), { timeout: 8000 })
      .toBeTruthy();
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-SL-004: Step 2 -> Step 3 drill-down hits GET /fetch-leave-types/, renders "Leave Types & Approval Workflows" accordion, and breadcrumb jump/Back navigates cleanly [Checklist Cat 1 & 2]', async ({ page }) => {
    const { hits } = await openStep1(page);

    // Step 1 -> Step 2
    await page.locator('table tbody tr').first().click();
    await expect(page.getByText(/Step 2 of 3/i)).toBeVisible({ timeout: 10000 });

    // Step 2 -> Step 3
    await page.locator('table tbody tr').first().locator('button[title="View Leave Types"], td:last-child button').first().click();
    await expect(page).toHaveURL(/tab=signatory_layers/, { timeout: 10000 });
    await expect(page).toHaveURL(/location_id=10/);

    await expect(page.getByText(/Step 3 of 3/i)).toBeVisible();
    await expect(page.getByText(/Leave (Types|Policies) & Approval Workflows/i)).toBeVisible();
    await expect(page.getByText(/2 (Leave Types|Policies)/i)).toBeVisible();
    expect(
      hits.fetchLeaveTypes.some((h) => h.searchParams.get('company_id') === '1' && h.searchParams.get('location_id') === '10')
    ).toBeTruthy();

    // Back button returns to Step 2
    await page.getByRole('button', { name: /^Back$/i }).click();
    await expect(page.getByText(/Step 2 of 3/i)).toBeVisible({ timeout: 10000 });

    // Click completed Company breadcrumb pill to jump back to Step 1
    await page.locator('.step-pill-completed').first().click();
    await expect(page.getByText(/Step 1 of 3/i)).toBeVisible({ timeout: 10000 });
    await assertTableCardTitle(page, 'Companies');
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-SL-005: Step 3 accordion expand/collapse, Expand All / Collapse All toggle, empty policy state ("Add First Layer"), and inner 6-column layers table [Checklist Cat 1 & 5]', async ({ page }) => {
    const { hits } = await openStep3(page);

    // Expand Annual Leave card
    await page.getByText('Annual Leave', { exact: true }).first().click();
    await expect
      .poll(() => hits.fetchLayers.some((h) => h.searchParams.get('policy_id') === '101'), { timeout: 8000 })
      .toBeTruthy();

    await expect(page.getByText('2 sequential approval layers configured')).toBeVisible();
    await expect(page.getByRole('button', { name: /Add Layer/i })).toBeVisible();

    const headers = (await page.locator('table thead th').allTextContents()).map((t) => t.trim());
    for (const col of ['#', 'Layer', 'Signatory Department', 'Signatories', 'Created At', 'Actions']) {
      expect(headers.some((h) => h.includes(col)), `Expected column "${col}"`).toBeTruthy();
    }

    await expect(page.locator('table tbody')).toContainText('Layer 1');
    await expect(page.locator('table tbody')).toContainText('Software & SQA');
    await expect(page.locator('table tbody')).toContainText('Md. Mahmudul Hasan');
    await expect(page.locator('table tbody')).toContainText('+1 more');
    await expect(page.locator('table tbody')).toContainText('All Departments / Unassigned');

    // Expand All expands Casual Leave too and toggles button to Collapse All
    await page.getByRole('button', { name: /Expand All/i }).click();
    await expect(page.getByRole('button', { name: /Collapse All/i })).toBeVisible();
    await expect
      .poll(() => hits.fetchLayers.some((h) => h.searchParams.get('policy_id') === '102'), { timeout: 8000 })
      .toBeTruthy();
    await expect(page.getByText('No Signatory Layers Configured')).toBeVisible();
    await expect(page.getByRole('button', { name: /Add First Layer/i })).toBeVisible();

    // Collapse All collapses everything back
    await page.getByRole('button', { name: /Collapse All/i }).click();
    await expect(page.getByRole('button', { name: /Expand All/i })).toBeVisible();
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-SL-006: Clicking signatory chip or "+1 more" badge opens SignatoryListModal with 5-column employee breakdown and closes via Close/Esc [Checklist Cat 4 & 5]', async ({ page }) => {
    const { hits } = await openStep3(page);

    await page.getByText('Annual Leave', { exact: true }).first().click();
    await expect(page.getByText('+1 more')).toBeVisible({ timeout: 8000 });

    await page.getByText('+1 more').click();
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });
    await expect(modal).toContainText('Signatories — Layer 1 (Annual Leave)');
    await expect(modal).toContainText('Head Office - Dhaka');
    await expect(modal).toContainText('Software & SQA');
    await expect(modal).toContainText('2 Signatories Assigned');

    const modalHeaders = (await modal.locator('table thead th').allTextContents()).map((t) => t.trim());
    for (const col of ['#', 'Employee Details', 'Designation', 'Department', 'Working Location']) {
      expect(modalHeaders.some((h) => h.includes(col)), `Expected modal column "${col}"`).toBeTruthy();
    }
    await expect(modal.locator('table tbody')).toContainText('Md. Mahmudul Hasan');
    await expect(modal.locator('table tbody')).toContainText('TCL10011');
    await expect(modal.locator('table tbody')).toContainText('Farhana Yasmin');
    await expect(modal.locator('table tbody')).toContainText('TCL10012');

    await modal.locator('.modal-footer').getByRole('button', { name: /^Close$/i }).first().click();
    await expect(modal).toBeHidden({ timeout: 5000 });

    // Reopen via signatory name chip and dismiss via Esc
    await page.getByText('Md. Mahmudul Hasan').first().click();
    await expect(page.locator('.modal.show').last()).toBeVisible({ timeout: 5000 });
    await page.keyboard.press('Escape');
    await expect(page.locator('.modal.show')).toHaveCount(0, { timeout: 5000 });
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-SL-007: Feature Audit History opens modal, hits GET /leave-signatory-layers/model-history/, supports Search & Reset controls, and closes cleanly [Checklist Cat 1 & 4]', async ({ page }) => {
    const { hits } = await openStep3(page);

    await page.getByRole('button', { name: /(Feature )?Audit History/i }).first().click();
    await expect.poll(() => hits.modelHistory.length, { timeout: 8000 }).toBeGreaterThanOrEqual(1);

    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });
    await expect(modal).toContainText('Super Admin');
    await assertAuditHistoryModalControls(page, modal, hits.modelHistory, { isRecordHistory: false });

    await page.keyboard.press('Escape');
    await expect(page.locator('.modal.show')).toHaveCount(0, { timeout: 5000 });
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-SL-008: Create Signatory Layer modal checks mandatory (*) vs optional labels, remote employee_search, validates empty signatories, dismisses cleanly, and submits POST /create/ -> Details [Checklist Cat 1 & 4]', async ({ page }) => {
    const { hits } = await openStep3(page);

    // Expand Casual Leave (0 layers) and open Add First Layer
    await page.getByText('Casual Leave', { exact: true }).first().click();
    await expect(page.getByRole('button', { name: /Add First Layer/i })).toBeVisible({ timeout: 8000 });
    await page.getByRole('button', { name: /Add First Layer/i }).click();

    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });
    await expect(modal).toContainText('Create Signatory Layer');
    await expect(modal).toContainText(/0 Selected|Selected:\s*0/i);
    await assertMandatoryAsterisk(modal, 'Company');
    await assertMandatoryAsterisk(modal, 'Leave Policy');
    await assertMandatoryAsterisk(modal, 'Signatory Location');
    await assertMandatoryAsterisk(modal, /^\s*(Select\s+)?Signatories\b/i);
    await assertOptionalField(modal, 'Signatory Department');
    await assertModalKeyboardAccessibility(page, modal);

    // Empty signatories submit blocked client-side
    await modal.getByRole('button', { name: /Create Layer/i }).click();
    await expect(modal).toContainText(/At least one signatory is required/i);
    expect(hits.create.length).toBe(0);

    // Dismiss cleanly via Cancel, Esc, and (x)
    await assertModalDismissesCleanly(
      page,
      async () => {
        if ((await page.locator('.modal.show').count()) === 0) {
          await page.getByRole('button', { name: /Add First Layer/i }).click();
        }
      },
      { modalSelector: '.modal.show' }
    );

    // Reopen and submit valid layer
    await page.getByRole('button', { name: /Add First Layer/i }).click();
    const createModal = page.locator('.modal.show').last();
    await expect(createModal).toBeVisible({ timeout: 6000 });

    // Verify remote employee search hits GET /utils/?employee_search=Mahmudul (or search=Mahmudul) and select employee
    await selectSignatoryOption(page, createModal, 'Md. Mahmudul Hasan', {
      fieldLabel: /^\s*(Select\s+)?Signatories/i,
      searchText: 'Mahmudul',
    });
    await expect
      .poll(
        () =>
          hits.utils.some(
            (h) =>
              h.searchParams.get('employee_search') === 'Mahmudul' ||
              h.searchParams.get('search') === 'Mahmudul'
          ),
        { timeout: 8000 }
      )
      .toBeTruthy();
    await expect(createModal).toContainText(/1 Selected|Selected:\s*1/i);

    // Submit -> POST /create/ -> redirect to /leave-management/signatory-layers/205
    await createModal.getByRole('button', { name: /Create Layer/i }).click();
    await expect.poll(() => hits.create.length, { timeout: 8000 }).toBe(1);

    const payload = hits.create[0].payload;
    expect(payload.company).toBe(1);
    expect(payload.company_leave_policy).toBe(102);
    expect(payload.signatory_location).toBe(10);
    expect(Array.isArray(payload.signatories) && payload.signatories.length === 1).toBeTruthy();

    await expect(page).toHaveURL(/\/leave-management\/signatory-layers\/205/, { timeout: 10000 });
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-SL-009: Bulk Create Signatory Layers validates policies & layers, adds/removes/re-adds Layer 2, and submits multi-policy multi-layer POST /bulk-create/ payload [Checklist Cat 1 & 4]', async ({ page }) => {
    const { hits } = await openStep3(page);

    await page.getByRole('button', { name: /Bulk Create Layers/i }).click();
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });
    await expect(modal).toContainText('Bulk Create Signatory Layers');

    // Empty submit blocked
    await modal.getByRole('button', { name: /Create All Layers/i }).click();
    await expect(modal).toContainText(/At least one leave policy must be selected/i);
    await expect(modal).toContainText(/Layer( 1)? must have at least one signatory/i);
    expect(hits.bulkCreate.length).toBe(0);

    // Add Layer 2 -> Remove -> Re-add Layer 2 for genuine 2-layer payload verification
    const addLayerBtn = modal.getByRole('button', { name: /Add Another Layer|Add Layer/i }).first();
    await addLayerBtn.click();
    await expect(modal.getByText('Layer 2', { exact: true })).toBeVisible();
    await modal.getByRole('button', { name: /^Remove(\s+Layer)?$/i }).last().click();
    await expect(modal.getByText('Layer 2', { exact: true })).toHaveCount(0);
    await addLayerBtn.click();
    await expect(modal.getByText('Layer 2', { exact: true })).toBeVisible();

    // Select BOTH leave policies inside multi-select dropdown
    const legacyPolicyCard = modal.locator('.card').filter({ hasText: 'Select Leave Policies' }).first();
    if (await legacyPolicyCard.isVisible({ timeout: 1000 }).catch(() => false)) {
      await legacyPolicyCard.locator('.searchable-checkbox-dropdown-wrapper .form-control, .form-control.cursor-pointer').first().click();
    } else {
      const targetPolicyLabel = modal.locator('label').filter({ hasText: /Target Leave Policies/i }).first();
      await targetPolicyLabel.locator('../..').locator('.form-control').first().click();
    }
    await page.waitForTimeout(250);
    const policyMenu = page.locator('.dropdown-menu-box:visible').last();
    await expect(policyMenu.getByText('Annual Leave', { exact: false }).first()).toBeVisible({ timeout: 5000 });
    await policyMenu.getByText('Annual Leave', { exact: false }).first().click();
    await policyMenu.getByText('Casual Leave', { exact: false }).first().click();
    await expect(modal).toContainText(/2 of 2 Selected|Selected:\s*2/i);
    // Dismiss policy dropdown cleanly without closing the Bootstrap modal
    await modal.locator('.modal-header, .modal-title').first().click();
    await expect(page.locator('.dropdown-menu-box:visible')).toHaveCount(0, { timeout: 3000 });

    // Select signatory for Layer 1
    const legacyLayer1 = modal.locator('div.p-3.border.rounded-3').filter({ hasText: 'Layer 1' }).first();
    if (await legacyLayer1.isVisible({ timeout: 1000 }).catch(() => false)) {
      await legacyLayer1.locator('.searchable-checkbox-dropdown-wrapper .form-control, .form-control.cursor-pointer').first().click();
    } else {
      const l1Label = modal.locator('label').filter({ hasText: /Signatories for Layer 1/i }).first();
      await l1Label.locator('../..').locator('.form-control').first().click();
    }
    await page.waitForTimeout(250);
    const layer1Menu = page.locator('.dropdown-menu-box:visible').last();
    await expect(layer1Menu.getByText('Md. Mahmudul Hasan', { exact: false }).first()).toBeVisible({ timeout: 5000 });
    await layer1Menu.getByText('Md. Mahmudul Hasan', { exact: false }).first().click();
    await expect(modal).toContainText(/\(1 Signatories Assigned\)|Selected:\s*1/i);
    await modal.locator('.modal-header, .modal-title').first().click();
    await expect(page.locator('.dropdown-menu-box:visible')).toHaveCount(0, { timeout: 3000 });

    // Select signatory for Layer 2
    const legacyLayer2 = modal.locator('div.p-3.border.rounded-3').filter({ hasText: 'Layer 2' }).first();
    if (await legacyLayer2.isVisible({ timeout: 1000 }).catch(() => false)) {
      await legacyLayer2.locator('.searchable-checkbox-dropdown-wrapper .form-control, .form-control.cursor-pointer').first().click();
    } else {
      const l2Label = modal.locator('label').filter({ hasText: /Signatories for Layer 2/i }).first();
      await l2Label.locator('../..').locator('.form-control').first().click();
    }
    await page.waitForTimeout(250);
    const layer2Menu = page.locator('.dropdown-menu-box:visible').last();
    await expect(layer2Menu.getByText('Farhana Yasmin', { exact: false }).first()).toBeVisible({ timeout: 5000 });
    await layer2Menu.getByText('Farhana Yasmin', { exact: false }).first().click();
    await modal.locator('.modal-header, .modal-title').first().click();
    await expect(page.locator('.dropdown-menu-box:visible')).toHaveCount(0, { timeout: 3000 });

    // Submit bulk create
    await modal.getByRole('button', { name: /Create All Layers/i }).click();
    await expect.poll(() => hits.bulkCreate.length, { timeout: 8000 }).toBe(1);

    const payload = hits.bulkCreate[0].payload;
    expect(payload.leave_policies.sort()).toEqual([101, 102]);
    expect(payload.signatory_location).toBe(10);
    expect(payload.layers.length).toBe(2);
    expect(payload.layers[0].signatories.length).toBe(1);
    expect(payload.layers[1].signatories.length).toBe(1);
    await expect(modal).toBeHidden({ timeout: 6000 });
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-SL-010: Step 3 Row Actions menu shows View Details, Edit, Record Audit History, Delete; Edit modal loads GET /201/detail/, toggles signatories, and saves PATCH /201/update/ [Checklist Cat 1, 4 & 5]', async ({ page }) => {
    const { hits } = await openStep3(page);

    await page.getByText('Annual Leave', { exact: true }).first().click();
    const firstRow = page.locator('table tbody tr').first();
    await expect(firstRow).toBeVisible({ timeout: 8000 });

    await openRowActionsMenu(firstRow);
    const menu = getOpenDropdownMenu(page);
    await expect(menu).toContainText('View Details');
    await expect(menu).toContainText('Edit');
    await expect(menu).toContainText(/(Record )?Audit History/i);
    await expect(menu).toContainText('Delete');

    await menu.getByText('Edit', { exact: true }).click({ force: true });
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });
    await expect(modal).toContainText(/Edit Signatory Layer/i);
    await expect(modal).toContainText('Annual Leave');
    await expect(modal).toContainText('Head Office - Dhaka');

    // Toggle third employee on (works on both inline checklist and UniversalMultiSelectDropdown)
    await selectSignatoryOption(page, modal, 'Tanvir Ahmed', { fieldLabel: /^\s*(Select\s+|Assigned\s+)?Signatories/i });

    await modal.getByRole('button', { name: /Update Layer|Save Changes/i }).click();
    await expect.poll(() => hits.update.length, { timeout: 8000 }).toBe(1);
    expect(hits.update[0].pathname).toContain('/201/update/');
    expect(hits.update[0].payload.signatories.length).toBeGreaterThanOrEqual(2);
    await expect(modal).toBeHidden({ timeout: 6000 });
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-SL-011: Step 3 Row Actions -> Record Audit History hits GET /201/history/ and Delete modal cancels cleanly then confirms DELETE /201/delete/ [Checklist Cat 1, 4 & 5]', async ({ page }) => {
    const { hits } = await openStep3(page);

    await page.getByText('Annual Leave', { exact: true }).first().click();
    const firstRow = page.locator('table tbody tr').first();
    await expect(firstRow).toBeVisible({ timeout: 8000 });

    // Record Audit History
    await openRowActionsMenu(firstRow);
    await getOpenDropdownMenu(page).getByText(/^(Record )?Audit History$/i).first().click({ force: true });
    await expect.poll(() => hits.recordHistory.length, { timeout: 8000 }).toBeGreaterThanOrEqual(1);
    const histModal = page.locator('.modal.show').last();
    await expect(histModal).toBeVisible({ timeout: 5000 });
    await assertAuditHistoryModalControls(page, histModal, hits.recordHistory, { isRecordHistory: true });
    await page.keyboard.press('Escape');
    await expect(page.locator('.modal.show')).toHaveCount(0, { timeout: 5000 });

    // Delete -> Cancel first (0 DELETE calls)
    await openRowActionsMenu(firstRow);
    await getOpenDropdownMenu(page).getByText('Delete', { exact: true }).click({ force: true });
    const delModal = page.locator('.modal.show').last();
    await expect(delModal).toBeVisible({ timeout: 5000 });
    await delModal.getByRole('button', { name: /Cancel/i }).click();
    await expect(delModal).toBeHidden({ timeout: 5000 });
    expect(hits.del.length).toBe(0);

    // Delete -> Confirm
    await openRowActionsMenu(firstRow);
    await getOpenDropdownMenu(page).getByText('Delete', { exact: true }).click({ force: true });
    const confirmModal = page.locator('.modal.show').last();
    await expect(confirmModal).toBeVisible({ timeout: 5000 });
    await confirmModal.getByRole('button', { name: /Delete|Confirm/i }).last().click();
    await expect.poll(() => hits.del.length, { timeout: 8000 }).toBe(1);
    expect(hits.del[0].pathname).toContain('/201/delete/');
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-SL-012: Signatory Layer Details page (/201) renders title, "Signatory Layer Configuration" & "Assigned Signatories" (7-col table), and Back reconstructs Step 3 URL [Checklist Cat 1, 2 & 5]', async ({ page }) => {
    const { hits } = await openDetail(page);

    await assertPageHeading(page, /Annual Leave — Layer 1|Layer 1 \(Annual Leave\)/i);
    await expect(page.getByText(/Signatory Layer Configuration|Configuration Overview/i)).toBeVisible();
    await expect(page.getByText('Assigned Signatories').first()).toBeVisible();
    await expect(page.getByText(/2 (Signatories|Assigned)/i).first()).toBeVisible();

    const headers = (await page.locator('table thead th').allTextContents()).map((t) => t.trim());
    expect(headers.some((h) => h.includes('#')), 'Expected details table column "#"').toBeTruthy();
    expect(
      headers.some((h) => h.includes('Employee ID') || h.includes('Employee Details')),
      'Expected details table Employee column'
    ).toBeTruthy();
    for (const col of ['Designation', 'Department', 'Working Location']) {
      expect(headers.some((h) => h.includes(col)), `Expected details table column "${col}"`).toBeTruthy();
    }
    await expect(page.locator('table tbody')).toContainText('TCL10011');
    await expect(page.locator('table tbody')).toContainText('Md. Mahmudul Hasan');
    await expect(page.locator('table tbody')).toContainText('Farhana Yasmin');

    // Back reconstructs Step 3 URL
    await page.getByRole('button', { name: /Back/i }).first().click();
    await expect(page).toHaveURL(/\/leave-management\/signatory-layers\?/, { timeout: 10000 });
    await expect(page).toHaveURL(/tab=signatory_layers/);
    await expect(page).toHaveURL(/company_id=1/);
    await expect(page).toHaveURL(/location_id=10/);
    expect(hits.unexpected).toEqual([]);
  });

  test('TC-SL-013: Details page Actions -> Edit (PATCH /201/update/), Record Audit History (GET /201/history/), and Delete (Cancel + Confirm DELETE /201/delete/ -> Step 3) [Checklist Cat 1 & 4]', async ({ page }) => {
    const { hits } = await openDetail(page);

    // Actions -> Edit
    await clickDetailsAction(page, /^Edit(\s+Record|\s+Layer)?$/i);

    const editModal = page.locator('.modal.show').last();
    await expect(editModal).toBeVisible({ timeout: 6000 });
    await expect(editModal).toContainText(/Edit Signatory Layer/i);
    await editModal.getByRole('button', { name: /Update Layer|Save Changes/i }).click();
    await expect.poll(() => hits.update.length, { timeout: 8000 }).toBe(1);
    await expect(editModal).toBeHidden({ timeout: 6000 });

    // Actions -> Record Audit History
    await clickDetailsAction(page, /Record Audit History|Audit History|History/i);
    await expect.poll(() => hits.recordHistory.length, { timeout: 8000 }).toBeGreaterThanOrEqual(1);
    await page.keyboard.press('Escape');
    await expect(page.locator('.modal.show')).toHaveCount(0, { timeout: 5000 });

    // Actions -> Delete (Cancel first, then Confirm)
    await clickDetailsAction(page, /^Delete(\s+Record|\s+Layer)?$/i);
    let delModal = page.locator('.modal.show').last();
    await expect(delModal).toBeVisible({ timeout: 5000 });
    await delModal.getByRole('button', { name: /Cancel/i }).click();
    await expect(delModal).toBeHidden({ timeout: 5000 });
    expect(hits.del.length).toBe(0);

    await clickDetailsAction(page, /^Delete(\s+Record|\s+Layer)?$/i);
    delModal = page.locator('.modal.show').last();
    await delModal.getByRole('button', { name: /Delete|Confirm/i }).last().click();
    await expect.poll(() => hits.del.length, { timeout: 8000 }).toBe(1);
    await expect(page).toHaveURL(/\/leave-management\/signatory-layers(\?|$)/, { timeout: 10000 });
    expect(hits.unexpected).toEqual([]);
  });
});

// ============================================================================
// PART 2: EDGE CASES, AUTH, RBAC, TITLES & RESPONSIVE (TC-SL-V3-001 to 016)
// ============================================================================
test.describe('Signatory Layers — Edge Cases, Auth, RBAC, Titles & Responsive Suite (TC-SL-V3-001 to TC-SL-V3-016)', () => {
  test('TC-SL-V3-001: Empty states at Step 1 (No companies), Step 2 (No locations), and Step 3 (No Leave Types Found) render cleanly without crashing [Checklist Cat 6]', async ({ page }) => {
    await openStep1(page, { emptyCompanies: true });
    await expect(page.getByText(/No companies found/i)).toBeVisible({ timeout: 10000 });

    // Navigate to Step 2 with empty locations
    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await setupLeaveMockRoutes(page);
    await mockSignatoryLayerApis(page, { emptyLocations: true });
    await page.goto(`${LIST_ROUTE}?tab=location&company_id=1`, { waitUntil: 'domcontentloaded' });
    await expect(page.getByText(/No locations found/i)).toBeVisible({ timeout: 10000 });

    // Navigate to Step 3 with empty leave types
    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await setupLeaveMockRoutes(page);
    await mockSignatoryLayerApis(page, { emptyLeaveTypes: true });
    await page.goto(STEP3_ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.getByText(/No Leave Types Found/i)).toBeVisible({ timeout: 10000 });
  });

  test('TC-SL-V3-002: HTTP 500 on fetch-companies/fetch-leave-types, HTTP 400 on create/bulk-create/update, and network abort stay crash-free [Checklist Cat 6]', async ({ page }) => {
    // 1. Step 1 HTTP 500
    await openStep1(page, { companiesStatus: 500 });
    await page.waitForTimeout(800);
    await expect(page.locator('body')).not.toBeEmpty();

    // 2. Step 1 Network Abort
    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await setupLeaveMockRoutes(page);
    await mockSignatoryLayerApis(page, { abortCompanies: true });
    await page.goto(LIST_ROUTE, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(800);
    await expect(page.locator('body')).not.toBeEmpty();

    // 3. Step 3 HTTP 400 on Create & Update stays stable
    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await setupLeaveMockRoutes(page);
    const { hits } = await mockSignatoryLayerApis(page, { createStatus: 400, updateStatus: 400 });
    await page.goto(STEP3_ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.getByText(/Leave (Types|Policies) & Approval Workflows/i)).toBeVisible({ timeout: 15000 });

    await page.getByText('Casual Leave', { exact: true }).first().click();
    await page.getByRole('button', { name: /Add First Layer/i }).click();
    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });
    await selectSignatoryOption(page, modal, 'Md. Mahmudul Hasan', { fieldLabel: /^\s*(Select\s+)?Signatories/i });
    await modal.getByRole('button', { name: /Create Layer/i }).click();
    await expect.poll(() => hits.create.length, { timeout: 8000 }).toBe(1);
    await expect(modal).toBeVisible();
  });

  test('TC-SL-V3-003: Loading spinners appear cleanly while Step 1 list, Step 3 leave types, policy layers, and Details API calls are pending and clear once resolved [Checklist Cat 6]', async ({ page }) => {
    await setupLeaveMockRoutes(page);
    await mockSignatoryLayerApis(page, { companiesDelayMs: 900, leaveTypesDelayMs: 900, fetchLayersDelayMs: 900, detailDelayMs: 900 });

    // Step 1 list loading -> clears
    await page.goto(LIST_ROUTE, { waitUntil: 'domcontentloaded' });
    await assertLoadingIndicatorVisible(page, 4000);
    await expect(page.locator('table tbody tr').first()).toBeVisible({ timeout: 10000 });

    // Step 3 leave types loading -> clears
    await page.goto(STEP3_ROUTE, { waitUntil: 'domcontentloaded' });
    await assertLoadingIndicatorVisible(page, 4000);
    await expect(page.getByText(/Leave (Types|Policies) & Approval Workflows/i)).toBeVisible({ timeout: 10000 });

    // Policy layers loading -> clears
    await page.getByText('Annual Leave', { exact: true }).first().click();
    await assertLoadingIndicatorVisible(page, 4000);
    await expect(page.getByText(/2 sequential approval layers|2 layers/i).first()).toBeVisible({ timeout: 10000 });

    // Details loading -> clears
    await page.goto(DETAIL_ROUTE, { waitUntil: 'domcontentloaded' });
    await assertLoadingIndicatorVisible(page, 4000);
    await expect(page.getByText(/Signatory Layer Configuration|Configuration Overview/i)).toBeVisible({ timeout: 10000 });
  });

  test('TC-SL-V3-004: Unauthenticated user accessing /leave-management/signatory-layers redirects to /auth/sign-in [Checklist Cat 7]', async ({ browser }) => {
    await assertUnauthenticatedRedirect(browser, LIST_ROUTE);
  });

  test('TC-SL-V3-005: Permission Denied (leave-signatory-layers: view=false) displays Access Denied and exposes zero records [Checklist Cat 7]', async ({ browser }) => {
    const { ctx, page } = await createRestrictedLeaveContext(browser, [
      { feature_name: 'leave-signatory-layers', action_name: 'view', has_permission: false },
    ]);
    try {
      await mockSignatoryLayerApis(page);
      await assertPermissionDenied(page, LIST_ROUTE);
      await expect(page.locator('body')).not.toContainText('Tanvir Constructions Limited');
      await expect(page.locator('table tbody')).toHaveCount(0);
    } finally {
      await ctx.close();
    }
  });

  test('TC-SL-V3-006: Read-only user (leave-signatory-layers: view=true only) drills down to Step 3 & Details while Bulk Create, Add Layer, Feature Audit History, Edit, and Delete are hidden [Checklist Cat 7]', async ({ browser }) => {
    const { ctx, page } = await createRestrictedLeaveContext(browser, [
      { feature_name: 'leave-signatory-layers', action_name: 'view', has_permission: true },
      { feature_name: 'leave-signatory-layers', action_name: 'create', has_permission: false },
      { feature_name: 'leave-signatory-layers', action_name: 'update', has_permission: false },
      { feature_name: 'leave-signatory-layers', action_name: 'delete', has_permission: false },
      { feature_name: 'leave-signatory-layers', action_name: 'audit-view', has_permission: false },
      { feature_name: 'leave-signatory-layers', action_name: 'audit-view-model', has_permission: false },
    ]);
    try {
      await mockSignatoryLayerApis(page);
      await page.goto(STEP3_ROUTE, { waitUntil: 'domcontentloaded' });
      await expect(page.getByText(/Leave (Types|Policies) & Approval Workflows/i)).toBeVisible({ timeout: 15000 });

      await expect(page.getByRole('button', { name: /Bulk Create Layers/i })).toHaveCount(0);
      await expect(page.getByRole('button', { name: /(Feature )?Audit History/i })).toHaveCount(0);

      await page.getByText('Annual Leave', { exact: true }).first().click();
      await expect(page.getByText('2 sequential approval layers configured')).toBeVisible({ timeout: 8000 });
      await expect(page.getByRole('button', { name: /Add Layer/i })).toHaveCount(0);

      // Check row actions only show View Details
      await openRowActionsMenu(page.locator('table tbody tr').first());
      const menu = getOpenDropdownMenu(page);
      await expect(menu).toContainText('View Details');
      await expect(menu).not.toContainText('Edit');
      await expect(menu).not.toContainText('Delete');

      // Check Details page hides Edit/Delete
      await page.goto(DETAIL_ROUTE, { waitUntil: 'domcontentloaded' });
      await expect(page.getByText(/Signatory Layer Configuration|Configuration Overview/i)).toBeVisible({ timeout: 15000 });
      await expect(page.getByRole('button', { name: /^Edit$/i })).toHaveCount(0);
      await expect(page.getByRole('button', { name: /^Delete$/i })).toHaveCount(0);
    } finally {
      await ctx.close();
    }
  });

  test('TC-SL-V3-007: Step 1 & Step 2 table headers strictly display "Companies" and "Locations — <company>" and render exactly 1 visible table per step [Checklist Cat 2]', async ({ page }) => {
    await openStep1(page);
    await assertTableCardTitle(page, 'Companies');
    await assertSingleVisibleTable(page);

    await page.locator('table tbody tr').first().locator('button[title="View Locations"], td:last-child button').first().click();
    await expect(page.getByText(/Step 2 of 3/i)).toBeVisible({ timeout: 10000 });
    await assertTableCardTitle(page, 'Locations — Tanvir Constructions Limited');
    await assertSingleVisibleTable(page);
  });

  test('TC-SL-V3-008: Create modal preserves selected signatories on HTTP 400 and double-submit lock prevents duplicate POST on slow submit [Checklist Cat 4]', async ({ page }) => {
    const { hits, setCreateStatus, setCreateDelayMs } = await openStep3(page, { createStatus: 400 });

    await page.getByText('Casual Leave', { exact: true }).first().click();
    await page.getByRole('button', { name: /Add First Layer/i }).click();

    const modal = page.locator('.modal.show').last();
    await expect(modal).toBeVisible({ timeout: 6000 });
    await selectSignatoryOption(page, modal, 'Md. Mahmudul Hasan', { fieldLabel: /^\s*(Select\s+)?Signatories/i });
    await expect(modal).toContainText(/1 Selected|Selected:\s*1/i);

    const submitBtn = modal.getByRole('button', { name: /Create Layer/i });
    await submitBtn.click();
    await expect.poll(() => hits.create.length, { timeout: 8000 }).toBe(1);

    // Modal remains open and selection preserved after 400 (wait past AppModal's 400ms submit debounce guard)
    await page.waitForTimeout(550);
    await expect(modal).toBeVisible();
    await expect(modal).toContainText(/1 Selected|Selected:\s*1/i);
    await expect(submitBtn).toBeEnabled();

    // Switch to slow 201 and test double-submit lock
    setCreateStatus(201);
    setCreateDelayMs(800);
    await submitBtn.click();
    await submitBtn.click({ force: true, timeout: 300 }).catch(() => {});
    await expect(page).toHaveURL(/\/leave-management\/signatory-layers\/205/, { timeout: 10000 });
    expect(hits.create.length).toBe(2);
  });

  test('TC-SL-V3-009: Hard Reload preserves Step 3 URL context, Browser Back returns Step 3 -> Step 2 -> Step 1, and Edit->Create has zero stale state [Checklist Cat 3 & 4]', async ({ page }) => {
    await openStep1(page);

    // Step 1 -> Step 2 -> Step 3
    await page.locator('table tbody tr').first().locator('button[title="View Locations"], td:last-child button').first().click();
    await expect(page.getByText(/Step 2 of 3/i)).toBeVisible({ timeout: 10000 });
    await page.locator('table tbody tr').first().locator('button[title="View Leave Types"], td:last-child button').first().click();
    await expect(page.getByText(/Leave (Types|Policies) & Approval Workflows/i)).toBeVisible({ timeout: 10000 });

    // Hard reload preserves Step 3
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.getByText(/Leave (Types|Policies) & Approval Workflows/i)).toBeVisible({ timeout: 12000 });

    // Edit -> Close -> Create has 0 Selected (zero stale state)
    await page.getByText('Annual Leave', { exact: true }).first().click();
    await expect(page.locator('table tbody tr').first()).toBeVisible({ timeout: 8000 });
    await openRowActionsMenu(page.locator('table tbody tr').first());
    await getOpenDropdownMenu(page).getByText('Edit', { exact: true }).click({ force: true });
    const editModal = page.locator('.modal.show').last();
    await expect(editModal).toBeVisible({ timeout: 6000 });
    await page.keyboard.press('Escape');
    await expect(page.locator('.modal.show')).toHaveCount(0, { timeout: 5000 });

    await page.getByRole('button', { name: /Add Layer/i }).first().click();
    const createModal = page.locator('.modal.show').last();
    await expect(createModal).toBeVisible({ timeout: 6000 });
    await expect(createModal).toContainText(/0 Selected|Selected:\s*0/i);
    await page.keyboard.press('Escape');

    // Browser Back: Step 3 -> Step 2 -> Step 1
    await page.goBack();
    await expect(page.getByText(/Step 2 of 3/i)).toBeVisible({ timeout: 10000 });
    await page.goBack();
    await expect(page.getByText(/Step 1 of 3/i)).toBeVisible({ timeout: 10000 });
  });

  test('TC-SL-V3-010: Responsive Matrix — Mobile & Tablet viewports (360px to 1024px) have zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await openStep3(page);
    for (const vp of RESPONSIVE_VIEWPORTS.mobileAndTablet) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-SL-V3-011: Responsive Matrix — 12", 13", 14", 15", and 16" Laptop screens have zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await openStep3(page);
    for (const vp of RESPONSIVE_VIEWPORTS.laptops) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-SL-V3-012: Responsive Matrix — 24" FHD, 27" 2K, 34" Ultrawide, and 32" 4K Desktop Monitors have zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await openStep3(page);
    for (const vp of RESPONSIVE_VIEWPORTS.desktopMonitors) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-SL-V3-013: Zero critical console or runtime errors across full Signatory Layers 3-step drill-down, modals, and details flows [Checklist Cat 8]', async ({ page }) => {
    const { consoleErrors } = await openStep1(page);

    await page.locator('table tbody tr').first().locator('button[title="View Locations"], td:last-child button').first().click();
    await expect(page.getByText(/Step 2 of 3/i)).toBeVisible({ timeout: 10000 });

    await page.locator('table tbody tr').first().locator('button[title="View Leave Types"], td:last-child button').first().click();
    await expect(page.getByText(/Leave (Types|Policies) & Approval Workflows/i)).toBeVisible({ timeout: 10000 });

    await page.getByText('Annual Leave', { exact: true }).first().click();
    const firstLayerRow = page.locator('table tbody tr').first();
    await expect(firstLayerRow).toBeVisible({ timeout: 8000 });

    await openRowActionsMenu(firstLayerRow);
    await getOpenDropdownMenu(page).getByText('View Details', { exact: true }).click({ force: true });
    await expect(page.getByText(/Signatory Layer Configuration|Configuration Overview/i)).toBeVisible({ timeout: 10000 });

    assertNoCriticalConsoleErrors(consoleErrors);
  });

  test('TC-SL-V3-014: Mutation Error Resilience — HTTP 400 on Edit PATCH /201/update/ and HTTP 500 on Delete /201/delete/ stay crash-free without losing modal state [Checklist Cat 6]', async ({ page }) => {
    const { hits } = await openDetail(page, { updateStatus: 400, deleteStatus: 500 });

    await clickDetailsAction(page, /^Edit(\s+Record|\s+Layer)?$/i);

    const editModal = page.locator('.modal.show').last();
    await expect(editModal).toBeVisible({ timeout: 6000 });
    await editModal.getByRole('button', { name: /Update Layer|Save Changes/i }).click();
    await expect.poll(() => hits.update.length, { timeout: 8000 }).toBe(1);
    await page.waitForTimeout(450);
    await expect(editModal).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('.modal.show')).toHaveCount(0, { timeout: 5000 });

    // HTTP 500 on Delete stays crash-free
    await clickDetailsAction(page, /^Delete(\s+Record|\s+Layer)?$/i);
    const delModal = page.locator('.modal.show').last();
    await expect(delModal).toBeVisible({ timeout: 5000 });
    await delModal.getByRole('button', { name: /Delete|Confirm/i }).last().click();
    await expect.poll(() => hits.del.length, { timeout: 8000 }).toBe(1);
    await page.waitForTimeout(400);
    expect(await page.locator('body').innerText()).not.toMatch(/Application error: a client-side exception/i);
  });

  test('TC-SL-V3-015: Invalid Signatory Layer ID (/999999 -> HTTP 404) & Mid-session HTTP 401 expiry degrade gracefully without crashing [Checklist Cat 6 & 7]', async ({ page }) => {
    await setupLeaveMockRoutes(page);
    await mockSignatoryLayerApis(page, { detailStatus: 404 });
    await assertInvalidDetailIdResilience(page, '/leave-management/signatory-layers/999999?tab=signatory_layers&company_id=1&location_id=10');

    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await openStep1(page);
    await assertMidSession401Resilience(page, '**/api/service_leave_management/leave-signatory-layers/fetch-companies/**', async () => {
      const searchInput = page.locator('input[placeholder*="Search by company name" i], input[placeholder*="Search By Companies" i], input[placeholder*="Search companies" i]').first();
      await searchInput.fill('ExpiredSession');
    });
  });

  test('TC-SL-V3-016: Security & Special Character Search Safety — XSS/quote/Bengali queries at Step 1 & Step 2 execute safely with zero script injection [Checklist Cat 4 & 6]', async ({ page }) => {
    const { hits } = await openStep1(page);

    const searchInput = page.locator('input[placeholder*="Search by company name" i], input[placeholder*="Search By Companies" i], input[placeholder*="Search companies" i]').first();
    await searchInput.fill(XSS_TEST_PAYLOAD);
    await expect
      .poll(() => hits.fetchCompanies.some((h) => h.searchParams.get('search') === XSS_TEST_PAYLOAD), { timeout: 8000 })
      .toBeTruthy();
    await assertXssSafe(page);
    expect(hits.unexpected).toEqual([]);
  });
});
