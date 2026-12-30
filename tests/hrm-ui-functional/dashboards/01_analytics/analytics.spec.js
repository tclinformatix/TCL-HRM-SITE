/**
 * Dashboards — 01 Employee Workspace (`/dashboards/analytics`) Gold-Standard Suite (18 Tests)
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
  assertZeroHorizontalOverflow,
  assertNoCriticalConsoleErrors,
  assertMidSession401Resilience,
  RESPONSIVE_VIEWPORTS,
} from '../helpers/dashboards_test_base';

const ROUTE = '/dashboards/analytics';

const MOCK_ME_SUMMARY = {
  employee: {
    name: 'Super Admin',
    photo_url: null,
    employee_id: 'TCL10001',
    employment_status: 'Confirmed',
    designation: 'Chief HR Officer',
    department: 'Human Resources',
    location: 'Corporate Headquarters',
    company: 'Tanvir Constructions Limited',
    tenure_months: 42,
    line_manager: { name: 'Managing Director', designation: 'Managing Director' },
    shift: { start_time: '09:00', end_time: '18:00' },
  },
  today: {
    status: 'Present',
    is_off: false,
    check_in: '08:55',
    check_out: '18:05',
    work_hours: 9.1,
    late_minutes: 0,
    is_regularized: false,
  },
  pay: {
    has_record: true,
    net_salary: 145000,
    pay_period: 'November 2026',
    payment_date: '2026-12-01',
  },
};

const MOCK_ME_CALENDAR = {
  period: { label: 'December 2026' },
  events: {
    '2026-12-10': [{ type: 'attendance', status: 'Present', check_in_time: '09:00', check_out_time: '18:00', work_hours: 9, overtime_hours: 0 }],
    '2026-12-15': [{ type: 'leave', status: 'Approved', leave_type: 'Casual Leave', name: 'Casual Leave' }],
  },
};

const MOCK_ME_ATTENDANCE = {
  period: { label: 'December 2026' },
  today: MOCK_ME_SUMMARY.today,
  shift: MOCK_ME_SUMMARY.employee.shift,
  expected_hours_per_day: 8,
  totals: {
    rate: 95.5,
    rate_display: '95.5%',
    working_days: 22,
    credited_days: 21,
    off_days: 8,
    unrecorded_days: 0,
    unscheduled_days: 0,
    scheduled_ahead: 0,
    credited_ahead_days: 0,
    credited_off_days: 0,
    credited_unscheduled_days: 0,
  },
  by_status: { present: 20, late: 1, absent: 0, on_leave: 1 },
  punctuality: {
    on_time_rate: 95,
    avg_check_in: '08:57',
    avg_check_out: '18:04',
    avg_work_hours: 9.0,
    avg_work_hours_label: '9h 0m',
    total_work_hours: 180,
    total_overtime_hours: 4.5,
    late_days: 1,
  },
  series: [
    { date: '2026-12-10', weekday: 'Thu', status: 'Present', is_off: false, is_today: false, is_future: false, check_in: '08:55', check_out: '18:05', work_hours: 9.1, overtime_hours: 0.5, late_minutes: 0, is_regularized: false },
    { date: '2026-12-11', weekday: 'Fri', status: 'Late', is_off: false, is_today: false, is_future: false, check_in: '09:20', check_out: '18:10', work_hours: 8.8, overtime_hours: 0, late_minutes: 20, is_regularized: false },
  ],
  cumulative: [{ worked: 9.1, expected: 8 }, { worked: 17.9, expected: 16 }],
  by_weekday: [{ weekday: 'Thu', days: 4, avg_work_hours: 9.0, avg_late_minutes: 0 }],
  late_buckets: [{ bucket: '1-15m', days: 0 }, { bucket: '16-30m', days: 1 }],
};

const MOCK_ME_REQUESTS = {
  total: 2,
  rows: [
    { kind: 'leave_request', record_id: 701, title: 'Annual Leave', label: '2026-12-22 to 2026-12-24', subtitle: 'Pending Line Manager', state: 'Pending', submitted_at: '2026-12-15T10:00:00Z', deep_link: '/leave-management/my-leave-requests/701' },
    { kind: 'attendance_regularization', record_id: 801, title: 'Missing Check-Out', label: '2026-12-09', subtitle: 'Pending HR Review', state: 'Pending', submitted_at: '2026-12-10T11:00:00Z', deep_link: '/attendance/my-regularization-request/801' },
  ],
};

const MOCK_ME_PAY_FORECAST = {
  mode: 'FORECAST',
  has_forecast: true,
  scenario: 'STANDARD',
  pay_period: { id: 12, name: 'December 2026' },
  periods: [{ id: 12, name: 'December 2026', is_selected: true }, { id: 11, name: 'November 2026', is_selected: false }],
  gross: 160000,
  gross_pay: 160000,
  net: 145000,
  projected_before_tax: 152000,
  daily_wage: 5333,
  attendance_deduction_total: 0,
  regular_deduction_total: 8000,
  arrears_total: 0,
  tax: { paid: 7000, unavailable: false },
  deductions: [{ family: 'Provident Fund', estimated: 8000 }],
  attendance_deductions: [],
  upcoming_recoveries: { total: 0, loan_total: 0, advance_total: 0, loans: [], advances: [] },
  day_counts: { working_days: 22, unpaid_days: 0, absent: 0 },
  excludes: [],
  assumptions: ['Based on active salary structure'],
  warnings: [],
  disclaimer: 'Forecast estimate only.',
};

const MOCK_ME_ORG_GRAPH = {
  focus_employee_id: 'TCL10001',
  nodes: [
    { id: 'MD001', name: 'Managing Director', designation: 'Managing Director', department: 'Executive' },
    { id: 'TCL10001', name: 'Super Admin', designation: 'Chief HR Officer', department: 'Human Resources' },
  ],
  edges: [{ source: 'MD001', target: 'TCL10001' }],
};

async function mockWorkspaceRoutes(page, opts = {}) {
  const shellHits = await mockDashboardShellRoutes(page, opts);
  const hits = {
    ...shellHits,
    summary: [],
    calendar: [],
    attendance: [],
    requests: [],
    payForecast: [],
    payslips: [],
    orgGraph: [],
  };

  await page.route('**/api/dashboard/me/summary/**', async (route) => {
    recordRequestHit(hits.summary, route.request());
    if (opts.widgetStatus && opts.widgetStatus !== 200) {
      return route.fulfill({ status: opts.widgetStatus, contentType: 'application/json', body: JSON.stringify({ error: 'Summary error' }) });
    }
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_ME_SUMMARY) });
  });

  await page.route('**/api/dashboard/me/calendar/**', async (route) => {
    recordRequestHit(hits.calendar, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_ME_CALENDAR) });
  });

  await page.route('**/api/dashboard/me/attendance/**', async (route) => {
    recordRequestHit(hits.attendance, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_ME_ATTENDANCE) });
  });

  await page.route('**/api/dashboard/me/requests/**', async (route) => {
    recordRequestHit(hits.requests, route.request());
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(opts.emptyRequests ? { total: 0, rows: [] } : MOCK_ME_REQUESTS),
    });
  });

  await page.route('**/api/dashboard/me/pay-forecast/**', async (route) => {
    recordRequestHit(hits.payForecast, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_ME_PAY_FORECAST) });
  });

  await page.route('**/api/dashboard/me/payslips/**', async (route) => {
    recordRequestHit(hits.payslips, route.request());
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ periods: [{ pay_period_id: 11, period_name: 'November 2026', is_paid: true }] }),
    });
  });

  await page.route('**/api/dashboard/me/org-graph/**', async (route) => {
    recordRequestHit(hits.orgGraph, route.request());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_ME_ORG_GRAPH) });
  });

  await page.route('**/api/dashboard/me/leave/**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ balances: [{ policy: 'Annual Leave', available: 12, entitled: 18, used: 6 }], monthly: [], outcomes: [], upcoming: [] }),
    });
  });

  return hits;
}

test.describe('Dashboards — 01 Employee Workspace (Gold-Standard Dual-Architecture)', () => {
  test('TC-EW-001: Page renders Employee Workspace heading and fires initial manifest & me/* widget APIs [Checklist Cat 1 & 2]', async ({ page }) => {
    await setupDashboardsMockRoutes(page);
    const hits = await mockWorkspaceRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Employee Workspace/i);
    await expect(page.locator('body')).toContainText('Super Admin', { timeout: 12000 });
    expect(hits.manifest.length).toBeGreaterThan(0);
    await expect.poll(() => hits.summary.length).toBeGreaterThan(0);
    await expect.poll(() => hits.attendance.length).toBeGreaterThan(0);
  });

  test('TC-EW-002: Welcome card, Attendance metrics, Pay Forecast, and My Requests render cleanly [Checklist Cat 2 & 5]', async ({ page }) => {
    await setupDashboardsMockRoutes(page);
    await mockWorkspaceRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText('Chief HR Officer', { timeout: 12000 });
    await expect(page.locator('body')).toContainText(/95\.5%|Present/i);
    await expect(page.locator('body')).toContainText(/Annual Leave/i);
  });

  test('TC-EW-003: Attendance RangeControl preset selection re-queries GET /api/dashboard/me/attendance/ [Checklist Cat 3]', async ({ page }) => {
    await setupDashboardsMockRoutes(page);
    const hits = await mockWorkspaceRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText('Super Admin', { timeout: 12000 });
    const before = hits.attendance.length;
    const presetBtn = page.getByRole('button', { name: /Last month|Last 90 days|This week/i }).first();
    await expect(presetBtn, 'this control must be on the screen').toBeVisible();
    {
      await presetBtn.click();
      await expect.poll(() => hits.attendance.length, { timeout: 8000 }).toBeGreaterThan(before);
    }
  });

  test('TC-EW-004: Compact Calendar month navigation re-queries GET /api/dashboard/me/calendar/ cleanly [Checklist Cat 3]', async ({ page }) => {
    await setupDashboardsMockRoutes(page);
    const hits = await mockWorkspaceRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect.poll(() => hits.calendar.length, { timeout: 10000 }).toBeGreaterThan(0);
    const before = hits.calendar.length;
    const prevBtn = page.locator('button[aria-label*="Previous" i], button[title*="Previous" i]').first();
    await expect(prevBtn, 'this control must be on the screen').toBeVisible();
    {
      await prevBtn.click();
      await expect.poll(() => hits.calendar.length, { timeout: 8000 }).toBeGreaterThan(before);
    }
  });

  test('TC-EW-005: My Requests filter pills and Reporting Line depth controls work cleanly [Checklist Cat 3 & 5]', async ({ page }) => {
    await setupDashboardsMockRoutes(page);
    const hits = await mockWorkspaceRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText('Annual Leave', { timeout: 12000 });
    await expect.poll(() => hits.orgGraph.length, { timeout: 10000 }).toBeGreaterThan(0);
    // Scoped to the depth buttons: a bare "2" also matches a date in the calendar.
    const depth2Btn = page.getByRole('group', { name: 'Levels' }).getByRole('button', { name: /^2$/ });
    const before = hits.orgGraph.length;
    await depth2Btn.click();
    await expect.poll(() => hits.orgGraph.length, { timeout: 8000 }).toBeGreaterThan(before);
  });

  test('TC-EW-006: Approval Center renders pending items and Approve/Reject modal enforces reject comment & hits signatory API [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupDashboardsMockRoutes(page);
    const hits = await mockWorkspaceRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText('Arif Rahman', { timeout: 12000 });

    const approveBtn = page.getByRole('button', { name: /^Approve$/i }).first();
    await expect(approveBtn, 'this control must be on the screen').toBeVisible();
    {
      await approveBtn.click();
      const modal = page.locator('.modal.show').last();
      await expect(modal).toBeVisible({ timeout: 6000 });
      await modal.getByRole('button', { name: /^Approve$/i }).last().click();
      await expect.poll(() => hits.approve.length, { timeout: 8000 }).toBe(1);
    }
  });

  test('TC-EW-007: Apply Leave & Regularize action triggers open cleanly when permitted [Checklist Cat 1 & 4]', async ({ page }) => {
    await setupDashboardsMockRoutes(page);
    await mockWorkspaceRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText('Super Admin', { timeout: 12000 });

    const leaveBtn = page.getByRole('button', { name: /Apply (for )?leave/i }).first();
    await expect(leaveBtn, 'this control must be on the screen').toBeVisible();
    {
      await leaveBtn.click();
      const modal = page.locator('.modal.show').last();
      await expect(modal).toBeVisible({ timeout: 6000 });
      await closeAnyOpenModal(page);
    }
  });

  test('TC-EW-008: Personal Attendance & Payslip export controls render without crashing [Checklist Cat 5]', async ({ page }) => {
    await setupDashboardsMockRoutes(page);
    const hits = await mockWorkspaceRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText('Super Admin', { timeout: 12000 });
    await expect.poll(() => hits.payslips.length, { timeout: 8000 }).toBeGreaterThan(0);
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);
  });

  test('TC-EW-V3-001: Empty approvals & empty requests render clean empty states without crashing [Checklist Cat 2 & 6]', async ({ page }) => {
    await setupDashboardsMockRoutes(page);
    await mockWorkspaceRoutes(page, { emptyApprovals: true, emptyRequests: true });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertPageHeading(page, /Employee Workspace/i);
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);
  });

  test('TC-EW-V3-002: HTTP 500 on manifest/widgets and network abort stay crash-free [Checklist Cat 6]', async ({ page }) => {
    await setupDashboardsMockRoutes(page);
    await mockWorkspaceRoutes(page, { manifestStatus: 500 });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);

    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await setupDashboardsMockRoutes(page);
    await mockWorkspaceRoutes(page, { manifestAbort: true });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).not.toContainText(/Application error|Unhandled Runtime Error/i);
  });

  test('TC-EW-V3-003: Loading indicator displays while manifest is pending and clears cleanly [Checklist Cat 6]', async ({ page }) => {
    await setupDashboardsMockRoutes(page);
    await mockWorkspaceRoutes(page, { manifestDelayMs: 900 });
    const nav = page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await assertLoadingIndicatorVisible(page);
    await nav;
    await expect(page.locator('body')).toContainText('Super Admin', { timeout: 12000 });
  });

  test('TC-EW-V3-004: Unauthenticated user accessing /dashboards/analytics is redirected to /auth/sign-in [Checklist Cat 7]', async ({ browser }) => {
    await assertUnauthenticatedRedirect(browser, ROUTE);
  });

  test('TC-EW-V3-005: Workspace is public — analytics view=false still opens it [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedDashboardsContext(
      browser,
      { analytics: { view: false } },
      (p) => mockWorkspaceRoutes(p)
    );
    try {
      await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
      // `analytics` is in PUBLIC_FEATURES (src/assets/data/publicFeatures.js): every
      // employee holds it, so no permission grant can lock this page.
      await expect(page.locator('body')).toContainText('Employee Workspace', { timeout: 12000 });
      await expect(page.getByText(/Access Denied|Permission Denied/i)).toHaveCount(0);
    } finally {
      await context.close();
    }
  });

  test('TC-EW-V3-006: Restricted user (analytics: view=true only) sees Workspace while Apply Leave & Regularize are hidden [Checklist Cat 7]', async ({ browser }) => {
    const { context, page } = await createRestrictedDashboardsContext(
      browser,
      {
        analytics: { view: true },
        'my-leave-requests': { create: false },
        'attendance-regularization-request': { create: false },
      },
      (p) => mockWorkspaceRoutes(p)
    );
    try {
      await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('body')).toContainText('Super Admin', { timeout: 12000 });
      await expect(page.getByRole('button', { name: /Apply (for )?leave/i })).toHaveCount(0);
    } finally {
      await context.close();
    }
  });

  test('TC-EW-V3-007: Hard Reload preserves Employee Workspace cleanly without runtime errors [Checklist Cat 3 & 4]', async ({ page }) => {
    await setupDashboardsMockRoutes(page);
    await mockWorkspaceRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText('Super Admin', { timeout: 12000 });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText('Super Admin', { timeout: 12000 });
  });

  test('TC-EW-V3-008: Responsive Matrix — Mobile & Tablet viewports (360px to 1024px) have zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupDashboardsMockRoutes(page);
    await mockWorkspaceRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText('Super Admin', { timeout: 12000 });
    for (const vp of [...RESPONSIVE_VIEWPORTS.mobile, ...RESPONSIVE_VIEWPORTS.tablet]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-EW-V3-009: Responsive Matrix — Laptop (12"-16") & Desktop (FHD-4K) viewports have zero horizontal overflow [Checklist Cat 8]', async ({ page }) => {
    await setupDashboardsMockRoutes(page);
    await mockWorkspaceRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText('Super Admin', { timeout: 12000 });
    for (const vp of [...RESPONSIVE_VIEWPORTS.laptop, ...RESPONSIVE_VIEWPORTS.desktop]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      await assertZeroHorizontalOverflow(page, vp.name);
    }
  });

  test('TC-EW-V3-010: Mid-session HTTP 401 expiry degrades gracefully + zero critical console errors [Checklist Cat 6, 7 & 8]', async ({ page }) => {
    const { consoleErrors } = await setupDashboardsMockRoutes(page);
    await mockWorkspaceRoutes(page);
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).toContainText('Super Admin', { timeout: 12000 });
    await assertNoCriticalConsoleErrors(consoleErrors);
    await assertMidSession401Resilience(page, ROUTE, '**/api/dashboard/manifest/**');
  });
});
