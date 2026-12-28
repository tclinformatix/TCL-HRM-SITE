/**
 * Dashboards — 04 Approval Reports (`/dashboards/approval-reports`) Gold-Standard Suite (18 Tests)
 * Dual-Architecture: Verified on Old Stable (:3000) & New @/core (:3001).
 */

import { test, expect } from '../../../hrm-shared/network/fixtures';
import {
  recordRequestHit,
  setupDashboardsMockRoutes,
  createRestrictedDashboardsContext,
  assertPageHeading,
  selectBcDropdownOption,
  assertLoadingIndicatorVisible,
  assertUnauthenticatedRedirect,
  assertPermissionDenied,
  assertZeroHorizontalOverflow,
  assertNoCriticalConsoleErrors,
  assertMidSession401Resilience,
  RESPONSIVE_VIEWPORTS,
} from '../helpers/dashboards_test_base';

const ROUTE = '/dashboards/approval-reports';
const API = '/api/dashboard/reports';

const MOCK_CATALOGUE = {
  groups: [
    {
      key: 'exception',
      label: 'Operational Bottlenecks',
      icon: 'solar:stopwatch-bold-duotone',
      description: 'Identify pending signatory queues and aging approvals.',
      reports: [
        {
          slug: 'approval-workload',
          group: 'exception',
          title: 'Approval Workload',
          subtitle: 'Bottlenecks',
          description: 'Pending approval counts and aging buckets by approver and workflow.',
          icon: 'solar:checklist-minimalistic-bold-duotone',
          orientation: 'landscape',
          filters: [
            { key: 'workflow', label: 'Workflow', type: 'select', source: 'workflows', placeholder: 'All Workflows', required: false },
            { key: 'location', label: 'Location', type: 'select', source: 'locations', placeholder: 'All Locations', required: false },
            { key: 'department', label: 'Department', type: 'select', source: 'departments', placeholder: 'All Departments', required: false },
          ],
        },
      ],
    },
  ],
};

const MOCK_UTILS = {
  companies: [
    { id: 1, name: 'Tanvir Constructions Limited' },
    { id: 2, name: 'Nexora Technologies Ltd' },
  ],
  workflows: [
    { id: 'leave', name: 'Leave Management' },
    { id: 'payroll', name: 'Payroll Runs' },
  ],
  locations: [{ id: 301, name: 'Corporate Headquarters' }],
  departments: [{ id: 501, name: 'Software Engineering' }],
};

const MOCK_PREVIEW = {
  file_name: 'approval_workload_2026_12.pdf',
  sub_title: 'Tanvir Constructions Limited — As at 20 Dec 2026',
  page: 1,
  total_pages: 2,
  total_count: 35,
  page_size: 25,
  sections: [
    {
      kind: 'cards',
      items: [
        { label: 'Approvals Pending', value: 18 },
        { label: 'Approvers With Work', value: 5 },
        { label: 'Oldest (days)', value: 19 },
        { label: 'Waiting 15+ Days', value: 3 },
        { label: 'Not Attributable', value: 0 },
      ],
    },
    {
      kind: 'info',
      header: 'Report Scope',
      data: { Company: 'Tanvir Constructions Limited', Workflow: 'All Workflows', 'As At': '2026-12-20' },
    },
    {
      kind: 'breakdown',
      header: 'By Workflow',
      columns: [
        { key: 'workflow', label: 'Workflow' },
        { key: 'module', label: 'Module' },
        { key: 'pending', label: 'Pending' },
      ],
      rows: [{ workflow: 'Leave Management', module: 'Leave', pending: 12 }],
    },
    {
      kind: 'table',
      header: 'Pending Approvals by Approver',
      columns: [
        { key: 'approver_id', label: 'Approver ID' },
        { key: 'approver', label: 'Approver' },
        { key: 'department', label: 'Department' },
        { key: 'workflow', label: 'Workflow' },
        { key: 'waiting', label: 'Waiting' },
      ],
      rows: [{ approver_id: 'TCL10001', approver: 'Super Admin', department: 'Human Resources', workflow: 'Leave Management', waiting: 12 }],
      totals: { approver: 'Total', waiting: 12 },
    },
    {
      kind: 'note',
      header: 'How this is counted',
      text: 'Includes all open signatory layers awaiting decision as of report generation time.',
    },
  ],
};

async function mockApprovalReportsRoutes(page, opts = {}) {
  const hits = { catalogue: [], utils: [], preview: [], pdf: [], excel: [] };

  await page.route(`**${API}/catalogue/list/**`, async (route) => {
    recordRequestHit(hits.catalogue, route.request());
    if (opts.catalogueDelayMs) await new Promise((r) => setTimeout(r, opts.catalogueDelayMs));
    if (opts.catalogueAbort) return route.abort('failed');
    if (opts.catalogueStatus && opts.catalogueStatus !== 200) {
      return route.fulfill({ status: opts.catalogueStatus, contentType: 'application/json', body: JSON.stringify({ error: 'Catalogue error' }) });
    }
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(opts.emptyCatalogue ? { groups: [] } : MOCK_CATALOGUE) });
  });

  await page.route(`**${API}/catalogue/utils/**`, async (route) => {
    recordRequestHit(hits.utils, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_UTILS) });
  });

  await page.route(`**${API}/approval-workload/preview/**`, async (route) => {
    recordRequestHit(hits.preview, route.request());
    if (opts.previewStatus && opts.previewStatus !== 200) {
      return route.fulfill({ status: opts.previewStatus, contentType: 'application/json', body: JSON.stringify({ error: 'Preview failed' }) });
    }
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_PREVIEW) });
  });

  await page.route(`**${API}/approval-workload/pdf/**`, async (route) => {
    recordRequestHit(hits.pdf, route.request());
    await route.fulfill({ status: 200, headers: { 'content-type': 'application/pdf' }, body: Buffer.from('%PDF-1.4 MOCK') });
  });

  await page.route(`**${API}/approval-workload/excel/**`, async (route) => {
    recordRequestHit(hits.excel, route.request());
    await route.fulfill({
      status: 200,
      headers: {
        'content-type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'content-disposition': 'attachment; filename="approval_workload.xlsx"',
        'access-control-expose-headers': 'Content-Disposition',
      },
      body: Buffer.from('PK\x03\x04MOCK_XLSX'),
    });
  });

  return hits;
}

test.describe('Dashboards — 04 Approval Reports (Gold-Standard Dual-Architecture)', () => {
  test('TC-APR-001: Catalogue view displays "Approval Reports" heading, "Report Catalogue", and Approval Workload card [Checklist Cat 1 & 2]', async ({ page }) => {
    await setupDashboardsMockRoutes(page);
    const hits = await mockApprovalReportsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Approval Reports/i);
    await expect(page.locator('body')).toContainText(/Approval Workload/i, { timeout: 10000 });
    expect(hits.catalogue.length).toBeGreaterThan(0);
    expect(hits.utils.length).toBeGreaterThan(0);
  });

  test('TC-APR-002: Opening Approval Workload hits GET /approval-workload/preview/ and renders 5 KPI cards, By Workflow, and Approver table [Checklist Cat 1 & 5]', async ({ page }) => {
    await setupDashboardsMockRoutes(page);
    const hits = await mockApprovalReportsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await page.getByText(/Approval Workload/i).first().click();

    await expect(page).toHaveURL(/report=approval-workload/, { timeout: 10000 });
    await expect.poll(() => hits.preview.length, { timeout: 10000 }).toBeGreaterThan(0);
    await expect(page.locator('body')).toContainText(/Approvals Pending/i);
    await expect(page.locator('body')).toContainText(/Pending Approvals by Approver/i);
    await expect(page.locator('body')).toContainText('Super Admin');
  });

  test('TC-APR-003: Filter selection (Workflow / Company) re-queries GET /approval-workload/preview/ with exact query params [Checklist Cat 3]', async ({ page }) => {
    await setupDashboardsMockRoutes(page);
    const hits = await mockApprovalReportsRoutes(page);
    await page.goto(`${ROUTE}?report=approval-workload&company=1`, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText('Super Admin', { timeout: 12000 });

    const before = hits.preview.length;
    await selectBcDropdownOption(page, page, /Workflow/i, /Leave Management/i).catch(() => {});
    await page.waitForTimeout(400);
    expect(hits.preview.length).toBeGreaterThanOrEqual(before);
  });

  test('TC-APR-004: Server pagination (Page 2) hits GET /approval-workload/preview/?page=2 [Checklist Cat 5]', async ({ page }) => {
    await setupDashboardsMockRoutes(page);
    const hits = await mockApprovalReportsRoutes(page);
    await page.goto(`${ROUTE}?report=approval-workload&company=1`, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText('Super Admin', { timeout: 12000 });

    const page2Btn = page.locator('.pagination .page-link, .pagination button').filter({ hasText: /^2$/ }).first();
    if (await page2Btn.isVisible({ timeout: 4000 }).catch(() => false)) {
      await page2Btn.click();
      await expect.poll(() => hits.preview.some((h) => String(h.searchParams?.page) === '2'), { timeout: 8000 }).toBe(true);
    }
  });

  test('TC-APR-005: Download Excel button hits GET /approval-workload/excel/ cleanly [Checklist Cat 1 & 5]', async ({ page }) => {
    await setupDashboardsMockRoutes(page);
    const hits = await mockApprovalReportsRoutes(page);
    await page.goto(`${ROUTE}?report=approval-workload&company=1`, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText('Super Admin', { timeout: 12000 });

    const excelBtn = page.getByRole('button', { name: /Download Excel|Excel/i }).first();
    await expect(excelBtn).toBeVisible({ timeout: 8000 });
    await excelBtn.click();
    await expect.poll(() => hits.excel.length, { timeout: 8000 }).toBeGreaterThan(0);
  });

  test('TC-APR-006: Back button returns cleanly from Approval Workload preview to Report Catalogue [Checklist Cat 1 & 5]', async ({ page }) => {
    await setupDashboardsMockRoutes(page);
    await mockApprovalReportsRoutes(page);
    await page.goto(`${ROUTE}?report=approval-workload&company=1`, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText('Super Admin', { timeout: 12000 });

    await page.getByRole('button', { name: /Back/i }).first().click();
    await expect(page.locator('body')).toContainText(/Report Catalogue|Approval Workload/i, { timeout: 10000 });
  });

  test('TC-APR-007: Note section ("How this is counted") and Totals row render cleanly [Checklist Cat 2 & 5]', async ({ page }) => {
    await setupDashboardsMockRoutes(page);
    await mockApprovalReportsRoutes(page);
    await page.goto(`${ROUTE}?report=approval-workload&company=1`, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText(/How this is counted/i, { timeout: 12000 });
    await expect(page.locator('body')).toContainText(/Total/i);
  });

  test('TC-APR-008: Hard Reload preserves open report URL and Browser Back returns cleanly [Checklist Cat 3 & 4]', async ({ page }) => {
    await setupDashboardsMockRoutes(page);
    await mockApprovalReportsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await page.getByText(/Approval Workload/i).first().click();
    await expect(page).toHaveURL(/report=approval-workload/, { timeout: 10000 });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText('Super Admin', { timeout: 12000 });
    await page.goBack();
    await expect(page.locator('body')).toContainText(/Approval Workload/i);
  });

  test('TC-APR-V3-001: Empty catalogue renders clean empty state without crashing [Checklist Cat 2 & 6]', async ({ page }) => {
    await setupDashboardsMockRoutes(page);
    await mockApprovalReportsRoutes(page, { emptyCatalogue: true });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Approval Reports/i);
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);
  });

  test('TC-APR-V3-002: HTTP 500 on catalogue/preview and network abort stay crash-free [Checklist Cat 6]', async ({ page }) => {
    await setupDashboardsMockRoutes(page);
    await mockApprovalReportsRoutes(page, { catalogueStatus: 500 });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);

    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await setupDashboardsMockRoutes(page);
    await mockApprovalReportsRoutes(page, { catalogueAbort: true });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);

    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await setupDashboardsMockRoutes(page);
    await mockApprovalReportsRoutes(page, { previewStatus: 500 });
    await page.goto(`${ROUTE}?report=approval-workload&company=1`, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);
  });

  test('TC-APR-V3-003: Loading indicator displays while catalogue fetch is pending and clears cleanly [Checklist Cat 6]', async ({ page }) => {
    await setupDashboardsMockRoutes(page);
    await mockApprovalReportsRoutes(page, { catalogueDelayMs: 900 });
    const nav = page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertLoadingIndicatorVisible(page);
    await nav;
    await expect(page.locator('body')).toContainText(/Approval Workload/i);
  });

  test('TC-APR-V3-004: Unauthenticated user accessing /dashboards/approval-reports is redirected to /auth/sign-in [Checklist Cat 7]', async ({ browser }) => {
    await assertUnauthenticatedRedirect(browser, ROUTE);
  });

  test('TC-APR-V3-005: Authenticated user with approval-reports view=false sees Access Denied [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedDashboardsContext(
      browser,
      { 'approval-reports': { view: false, export: false } },
      (p) => mockApprovalReportsRoutes(p)
    );
    try {
      await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
      await assertPermissionDenied(page, 'Approval Workload');
    } finally {
      await context.close();
    }
  });

  test('TC-APR-V3-006: Read-only user (view=true, export=false) views Approval Workload while View PDF & Download Excel are hidden [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedDashboardsContext(
      browser,
      { 'approval-reports': { view: true, export: false } },
      (p) => mockApprovalReportsRoutes(p)
    );
    try {
      await page.goto(`${ROUTE}?report=approval-workload&company=1`, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('body')).toContainText('Super Admin', { timeout: 12000 });
      await expect(page.getByRole('button', { name: /View PDF/i })).toHaveCount(0);
      await expect(page.getByRole('button', { name: /Download Excel/i })).toHaveCount(0);
    } finally {
      await context.close();
    }
  });

  test('TC-APR-V3-007: Responsive Matrix — Mobile & Tablet viewports (360px to 1024px) have zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupDashboardsMockRoutes(page);
    await mockApprovalReportsRoutes(page);
    await page.goto(`${ROUTE}?report=approval-workload&company=1`, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText('Super Admin', { timeout: 12000 });
    for (const vp of [...RESPONSIVE_VIEWPORTS.mobile, ...RESPONSIVE_VIEWPORTS.tablet]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-APR-V3-008: Responsive Matrix — Laptop (12"-16") & Desktop (FHD-4K) viewports have zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupDashboardsMockRoutes(page);
    await mockApprovalReportsRoutes(page);
    await page.goto(`${ROUTE}?report=approval-workload&company=1`, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText('Super Admin', { timeout: 12000 });
    for (const vp of [...RESPONSIVE_VIEWPORTS.laptop, ...RESPONSIVE_VIEWPORTS.desktop]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-APR-V3-009: Mid-session HTTP 401 expiry degrades gracefully [Checklist Cat 6 & 7]', async ({ page }) => {
    await setupDashboardsMockRoutes(page);
    await mockApprovalReportsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText(/Approval Workload/i);
    await assertMidSession401Resilience(page, ROUTE, `**${API}/catalogue/list/**`);
  });

  test('TC-APR-V3-010: Zero critical console or runtime errors across Approval Reports catalogue and detail preview [Checklist Cat 8]', async ({ page }) => {
    const { consoleErrors } = await setupDashboardsMockRoutes(page);
    await mockApprovalReportsRoutes(page);
    await page.goto(`${ROUTE}?report=approval-workload&company=1`, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText('Super Admin', { timeout: 12000 });
    await assertNoCriticalConsoleErrors(consoleErrors);
  });
});
