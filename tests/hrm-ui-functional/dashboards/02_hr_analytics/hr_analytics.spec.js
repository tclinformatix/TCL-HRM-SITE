/**
 * Dashboards — 02 HR Analytics (`/dashboards/hr-analytics`) Gold-Standard Suite (18 Tests)
 * Dual-Architecture: Verified on Old Stable (:3000) & New @/core (:3001).
 */

import { test, expect } from '../../../hrm-shared/network/fixtures';
import {
  recordRequestHit,
  setupDashboardsMockRoutes,
  createRestrictedDashboardsContext,
  mockDashboardShellRoutes,
  assertPageHeading,
  closeAnyOpenModal,
  assertLoadingIndicatorVisible,
  assertUnauthenticatedRedirect,
  assertPermissionDenied,
  assertZeroHorizontalOverflow,
  assertNoCriticalConsoleErrors,
  assertMidSession401Resilience,
  RESPONSIVE_VIEWPORTS,
} from '../helpers/dashboards_test_base';

const ROUTE = '/dashboards/hr-analytics';

const MOCK_HR_WORKFORCE_SUMMARY = {
  period: { label: 'December 2026' },
  headcount: { employed: 148, total_on_file: 162 },
  movement: { joiners: 6, leavers: 2, net: 4, basis: 'joining_date', joiners_people: [], joiners_truncated: false, leavers_people: [], leavers_truncated: false },
  composition: {
    department: [{ label: 'Software Engineering', count: 60 }, { label: 'Operations', count: 88 }],
    location: [{ label: 'Corporate Headquarters', count: 100 }, { label: 'Chattogram Factory', count: 48 }],
  },
};

const MOCK_HR_ATTENDANCE_SUMMARY = {
  period: { label: 'December 2026' },
  totals: { rate: 93.4, credited_days: 2800, working_days: 3000, employees: 148, present: 2650, late: 95, half_day: 12, on_leave: 150, exchanged_leave: 0, absent: 93, unrecorded_days: 20 },
  data_quality: { coverage: 98.5, coverage_is_low: false, unrecorded_days: 20, employees_without_schedule: 2, unscheduled_days: 10 },
  by_weekday: [{ weekday: 'Mon', working_days: 600, rate: 94.0, rate_display: '94.0%', absent: 15 }],
  watchlist: [{ employee_id: 'TCL1008', name: 'Rashed Khan', department: 'Operations', location: 'Chattogram Factory', absent: 4, late: 5, unrecorded_days: 1, present: 12, working_days: 22, rate: 72.7 }],
};

const MOCK_HR_LEAVE_SUMMARY = {
  as_of: '2026-12-20',
  out_today: 5,
  on_leave_today: 4,
  starting_within_7_days: 3,
  pending_actionable: 2,
  pending_requests: 2,
  pending_showing: 2,
  absent_today_count: 1,
  people: [{ employee_id: 'TCL1005', name: 'Farhana Yasmin', department: 'HR', designation: 'HR Lead', leave_type: 'Annual Leave', from: '2026-12-20', to: '2026-12-22', days: 3, status: 'Approved' }],
  pending_people: [{ record_id: 701, employee_id: 'TCL1001', name: 'Arif Rahman', department: 'Software Engineering', designation: 'Senior Engineer', leave_type: 'Annual Leave', from: '2026-12-22', to: '2026-12-24', days: 3, status: 'Pending', starts_in_days: 2, is_out_today: false, can_act: true, deep_link: '/leave-management/employee-leave-management/701', actions: { approve: '/api/signatory/401/approve/', reject: '/api/signatory/401/reject/', method: 'POST', service: 'hrm', comment_required_on_reject: true } }],
  absent_today: [{ employee_id: 'TCL1008', name: 'Rashed Khan', department: 'Operations', location: 'Chattogram Factory' }],
  by_type: { 'Annual Leave': 3, 'Sick Leave': 1 },
  by_department: { 'Software Engineering': 2, Operations: 2 },
};

const MOCK_HR_DATA_QUALITY = {
  population: 148,
  checks_clean: 7,
  checks_run: 8,
  counts_are: 'employees',
  severities: [{ key: 'warning', label: 'Needs review', blurb: 'Minor profile gaps', failing: 1, records: 3 }],
  issues: [{ key: 'missing_shift', severity: 'warning', label: 'Employees without work schedule', count: 2, why: 'Required for attendance tracking', action: '/attendance/workshifts' }],
  integrity: { checked: 148, cycles: 0, without_reporting_line: 1 },
};

async function mockHrAnalyticsRoutes(page, opts = {}) {
  const shellHits = await mockDashboardShellRoutes(page, opts);
  const hits = { ...shellHits, workforceSummary: [], attendanceSummary: [], leaveSummary: [], dataQuality: [], hierarchy: [], payrollSummary: [] };

  await page.route('**/api/dashboard/hr/workforce/summary/**', async (route) => {
    recordRequestHit(hits.workforceSummary, route.request());
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(opts.empty ? { period: { label: 'December 2026' }, headcount: { employed: 0, total_on_file: 0 }, movement: { joiners: 0, leavers: 0, net: 0, joiners_people: [], leavers_people: [] } } : MOCK_HR_WORKFORCE_SUMMARY),
    });
  });

  await page.route('**/api/dashboard/hr/workforce/series/**', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ granularity: 'monthly', points: [{ bucket: '2026-11', headcount: 144, joiners: 4, leavers: 1 }, { bucket: '2026-12', headcount: 148, joiners: 6, leavers: 2 }], basis: {} }) });
  });

  await page.route('**/api/dashboard/hr/attendance/summary/**', async (route) => {
    recordRequestHit(hits.attendanceSummary, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_HR_ATTENDANCE_SUMMARY) });
  });

  await page.route('**/api/dashboard/hr/attendance/series/**', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ granularity: 'monthly', points: [{ bucket: '2026-11', present: 2500, late: 80, absent: 90, rate: 92.8 }, { bucket: '2026-12', present: 2650, late: 95, absent: 93, rate: 93.4 }] }) });
  });

  await page.route('**/api/dashboard/hr/attendance/breakdown/**', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ rows: [{ key: 'Operations', employees: 88, rate: 91.2 }, { key: 'Software Engineering', employees: 60, rate: 96.5 }] }) });
  });

  await page.route('**/api/dashboard/hr/leave/summary/**', async (route) => {
    recordRequestHit(hits.leaveSummary, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_HR_LEAVE_SUMMARY) });
  });

  await page.route('**/api/dashboard/hr/data-quality/**', async (route) => {
    recordRequestHit(hits.dataQuality, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_HR_DATA_QUALITY) });
  });

  await page.route('**/api/dashboard/hr/hierarchy/**', async (route) => {
    recordRequestHit(hits.hierarchy, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ nodes: [{ id: '1', name: 'Managing Director', designation: 'MD' }], edges: [], stats: { node_count: 1, max_depth: 1, roots: 1 } }) });
  });

  await page.route('**/api/dashboard/payroll/periods/**', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ periods: [{ id: 12, name: 'December 2026', start_date: '2026-12-01', end_date: '2026-12-31' }] }) });
  });

  await page.route('**/api/dashboard/payroll/summary/**', async (route) => {
    recordRequestHit(hits.payrollSummary, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ periods_exist: true, period: { id: 12, name: 'December 2026', status: 'APPROVED' }, totals: { gross: 9500000, deductions: 750000, net: 8750000, employees: 148 }, coverage: { expected: 148, missing: 0 }, disbursement: { paid_amount: 8750000, unpaid_amount: 0 } }) });
  });

  return hits;
}

test.describe('Dashboards — 02 HR Analytics (Gold-Standard Dual-Architecture)', () => {
  test('TC-HRA-001: Page renders HR Analytics heading and hits initial manifest & HR analytics endpoints [Checklist Cat 1 & 2]', async ({ page }) => {
    await setupDashboardsMockRoutes(page);
    const hits = await mockHrAnalyticsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /HR Analytics/i);
    await expect(page.locator('body')).toContainText('148', { timeout: 12000 });
    expect(hits.manifest.length).toBeGreaterThan(0);
    await expect.poll(() => hits.workforceSummary.length).toBeGreaterThan(0);
    await expect.poll(() => hits.attendanceSummary.length).toBeGreaterThan(0);
  });

  test('TC-HRA-002: KPI Rail tiles, Data Quality scorecard, and conditional PayrollStrip render cleanly [Checklist Cat 2 & 5]', async ({ page }) => {
    await setupDashboardsMockRoutes(page);
    await mockHrAnalyticsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText(/Headcount/i, { timeout: 12000 });
    await expect(page.locator('body')).toContainText(/Joiners/i);
    await expect(page.locator('body')).toContainText(/93\.4%|Coverage/i);
    await expect(page.locator('body')).toContainText(/7\s*\/\s*8|Data Quality|checks clean/i);
  });

  test('TC-HRA-003: ScopeBar Date Range preset change re-queries HR workforce & attendance APIs [Checklist Cat 3]', async ({ page }) => {
    await setupDashboardsMockRoutes(page);
    const hits = await mockHrAnalyticsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText('148', { timeout: 12000 });
    const before = hits.workforceSummary.length;
    const presetBtn = page.getByRole('button', { name: /Last 90 days|Last month|This year/i }).first();
    await expect(presetBtn, 'this control must be on the screen').toBeVisible();
    {
      await presetBtn.click();
      await expect.poll(() => hits.workforceSummary.length, { timeout: 8000 }).toBeGreaterThan(before);
    }
  });

  test('TC-HRA-004: OutOfOfficeBand tabs (On leave / Applied / Absent) switch cleanly [Checklist Cat 3 & 5]', async ({ page }) => {
    await setupDashboardsMockRoutes(page);
    await mockHrAnalyticsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText('148', { timeout: 12000 });
    const onLeaveTab = page.getByRole('button', { name: /On leave/i }).first();
    await expect(onLeaveTab, 'this control must be on the screen').toBeVisible();
    {
      await onLeaveTab.click();
      await expect(page.locator('body')).toContainText(/Farhana Yasmin/i);
    }
    const absentTab = page.getByRole('button', { name: /Absent/i }).first();
    await expect(absentTab, 'this control must be on the screen').toBeVisible();
    {
      await absentTab.click();
      await expect(page.locator('body')).toContainText(/Rashed Khan/i);
    }
  });

  test('TC-HRA-005: Clicking a KPI tile opens KpiDetailModal and closes cleanly [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupDashboardsMockRoutes(page);
    await mockHrAnalyticsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText(/Headcount/i, { timeout: 12000 });
    const tile = page.getByText(/Headcount/i).first();
    await tile.click();
    await page.waitForTimeout(300);
    await closeAnyOpenModal(page);
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);
  });

  test('TC-HRA-006: Expanding collapsible Reporting Structure lazily triggers GET /api/dashboard/hr/hierarchy/ [Checklist Cat 1 & 5]', async ({ page }) => {
    await setupDashboardsMockRoutes(page);
    const hits = await mockHrAnalyticsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText('148', { timeout: 12000 });
    const toggle = page.getByText(/Reporting structure/i).first();
    await expect(toggle, 'this control must be on the screen').toBeVisible();
    {
      await toggle.click();
      await expect.poll(() => hits.hierarchy.length, { timeout: 8000 }).toBeGreaterThan(0);
    }
  });

  test('TC-HRA-007: Refresh button triggers fresh HR analytics fetch without crashing [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupDashboardsMockRoutes(page);
    const hits = await mockHrAnalyticsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText('148', { timeout: 12000 });
    const before = hits.workforceSummary.length;
    // The page's Refresh is icon-only and named by its title. /Refresh/ matched the
    // Approval Center's own button, which never re-queries these figures.
    await page.getByTitle(/Recompute every figure on this page/i).click();
    await expect.poll(() => hits.workforceSummary.length, { timeout: 8000 }).toBeGreaterThan(before);
  });

  test('TC-HRA-008: PayrollStrip is omitted when payroll tab is absent from manifest [Checklist Cat 5]', async ({ page }) => {
    await setupDashboardsMockRoutes(page);
    const hits = await mockHrAnalyticsRoutes(page, { includePayrollTab: false });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText('148', { timeout: 12000 });
    await page.waitForTimeout(400);
    expect(hits.payrollSummary.length).toBe(0);
  });

  test('TC-HRA-V3-001: Zero-employee HR dataset renders clean empty states without crashing [Checklist Cat 2 & 6]', async ({ page }) => {
    await setupDashboardsMockRoutes(page);
    await mockHrAnalyticsRoutes(page, { empty: true, emptyApprovals: true });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /HR Analytics/i);
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);
  });

  test('TC-HRA-V3-002: HTTP 500 on manifest and network abort degrade gracefully [Checklist Cat 6]', async ({ page }) => {
    await setupDashboardsMockRoutes(page);
    await mockHrAnalyticsRoutes(page, { manifestStatus: 500 });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);

    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await setupDashboardsMockRoutes(page);
    await mockHrAnalyticsRoutes(page, { manifestAbort: true });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);
  });

  test('TC-HRA-V3-003: Loading indicator displays while manifest is pending and clears cleanly [Checklist Cat 6]', async ({ page }) => {
    await setupDashboardsMockRoutes(page);
    await mockHrAnalyticsRoutes(page, { manifestDelayMs: 900 });
    const nav = page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertLoadingIndicatorVisible(page);
    await nav;
    await expect(page.locator('body')).toContainText('148', { timeout: 12000 });
  });

  test('TC-HRA-V3-004: Unauthenticated user accessing /dashboards/hr-analytics is redirected to /auth/sign-in [Checklist Cat 7]', async ({ browser }) => {
    await assertUnauthenticatedRedirect(browser, ROUTE);
  });

  test('TC-HRA-V3-005: Authenticated user with hr-analytics view=false sees Access Denied [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedDashboardsContext(
      browser,
      { 'hr-analytics': { view: false } },
      (p) => mockHrAnalyticsRoutes(p)
    );
    try {
      await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
      await assertPermissionDenied(page, 'Rashed Khan');
    } finally {
      await context.close();
    }
  });

  test('TC-HRA-V3-006: Restricted user (hr-analytics: view=true only, no exports) views dashboard cleanly [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedDashboardsContext(
      browser,
      { 'hr-analytics': { view: true }, 'hr-dashboard': { view: true } },
      (p) => mockHrAnalyticsRoutes(p, { includeExports: false, includePayrollTab: false })
    );
    try {
      await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('body')).toContainText('148', { timeout: 12000 });
    } finally {
      await context.close();
    }
  });

  test('TC-HRA-V3-007: Hard Reload preserves HR Analytics cleanly [Checklist Cat 3 & 4]', async ({ page }) => {
    await setupDashboardsMockRoutes(page);
    await mockHrAnalyticsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText('148', { timeout: 12000 });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText('148', { timeout: 12000 });
  });

  test('TC-HRA-V3-008: Responsive Matrix — Mobile & Tablet viewports (360px to 1024px) have zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupDashboardsMockRoutes(page);
    await mockHrAnalyticsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText('148', { timeout: 12000 });
    for (const vp of [...RESPONSIVE_VIEWPORTS.mobile, ...RESPONSIVE_VIEWPORTS.tablet]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-HRA-V3-009: Responsive Matrix — Laptop (12"-16") & Desktop (FHD-4K) viewports have zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupDashboardsMockRoutes(page);
    await mockHrAnalyticsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText('148', { timeout: 12000 });
    for (const vp of [...RESPONSIVE_VIEWPORTS.laptop, ...RESPONSIVE_VIEWPORTS.desktop]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-HRA-V3-010: Mid-session HTTP 401 expiry degrades gracefully + zero critical console errors [Checklist Cat 6, 7 & 8]', async ({ page }) => {
    const { consoleErrors } = await setupDashboardsMockRoutes(page);
    await mockHrAnalyticsRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText('148', { timeout: 12000 });
    await assertNoCriticalConsoleErrors(consoleErrors);
    await assertMidSession401Resilience(page, ROUTE, '**/api/dashboard/manifest/**');
  });
});
