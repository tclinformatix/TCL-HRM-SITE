/**
 * Dashboards (HRM Scope) Test Base Helper (100% Mocked — Zero Backend / DB Dependency)
 *
 * Dual-architecture (Old Stable :3000 + New @/core :3001) shared fixtures,
 * manifest & Approval Center mocks, RBAC contexts, and assertions for all 4 HRM Dashboards:
 *   01. Employee Workspace (`/dashboards/analytics`)
 *   02. HR Analytics (`/dashboards/hr-analytics`)
 *   03. Payroll Analytics (`/dashboards/payroll-analytics`)
 *   04. Approval Reports (`/dashboards/approval-reports`)
 */

import { expect } from '@playwright/test';
import {
  XSS_TEST_PAYLOAD,
  VALID_MOCK_JWT,
  READ_ONLY_MOCK_JWT,
  recordRequestHit,
  setupBusinessCompanyMockRoutes,
  createRestrictedBcContext,
  assertPageHeading,
  selectBcDropdownOption,
  closeAnyOpenModal,
  assertLoadingIndicatorVisible,
  assertUnauthenticatedRedirect,
  assertPermissionDenied,
  assertZeroHorizontalOverflow,
  assertNoCriticalConsoleErrors,
  assertMidSession401Resilience,
  assertXssSafe,
  RESPONSIVE_VIEWPORTS,
} from '../../business-company/helpers/business_company_test_base';

export {
  XSS_TEST_PAYLOAD,
  VALID_MOCK_JWT,
  READ_ONLY_MOCK_JWT,
  recordRequestHit,
  assertPageHeading,
  selectBcDropdownOption,
  closeAnyOpenModal,
  assertLoadingIndicatorVisible,
  assertUnauthenticatedRedirect,
  assertPermissionDenied,
  assertZeroHorizontalOverflow,
  assertNoCriticalConsoleErrors,
  assertMidSession401Resilience,
  assertXssSafe,
  RESPONSIVE_VIEWPORTS,
};

export const setupDashboardsMockRoutes = setupBusinessCompanyMockRoutes;
export const createRestrictedDashboardsContext = createRestrictedBcContext;

// ===========================================================================
// 1. Canonical Dashboard Manifest & Approval Center Mocks
// ===========================================================================

export function buildMockDashboardManifest(opts = {}) {
  const includePayrollTab = opts.includePayrollTab !== false;
  const includeDisbursement = opts.includeDisbursement !== false;
  const includeExports = opts.includeExports !== false;

  const tabs = [
    {
      key: 'workspace',
      label: 'Employee Workspace',
      icon: 'solar:user-id-bold-duotone',
      service: 'hrm',
      description: 'Personal attendance, pay forecast, leave, and pending requests.',
      filters: [],
      widgets: [
        { key: 'me.summary', label: 'Summary', kind: 'summary', service: 'hrm', endpoint: '/api/dashboard/me/summary/' },
        { key: 'me.calendar', label: 'Calendar', kind: 'calendar', service: 'hrm', endpoint: '/api/dashboard/me/calendar/' },
        { key: 'me.attendance', label: 'Attendance', kind: 'attendance', service: 'hrm', endpoint: '/api/dashboard/me/attendance/' },
        { key: 'me.requests', label: 'Requests', kind: 'requests', service: 'hrm', endpoint: '/api/dashboard/me/requests/' },
        { key: 'me.pay_forecast', label: 'Pay Forecast', kind: 'pay', service: 'hrm', endpoint: '/api/dashboard/me/pay-forecast/' },
        { key: 'me.payroll_export', label: 'Payslips', kind: 'payslips', service: 'hrm', endpoint: '/api/dashboard/me/payslips/' },
        { key: 'me.org_graph', label: 'Reporting Line', kind: 'org', service: 'hrm', endpoint: '/api/dashboard/me/org-graph/' },
      ],
    },
    {
      key: 'hr',
      label: 'HR Analytics',
      icon: 'solar:users-group-two-rounded-bold-duotone',
      service: 'hrm',
      description: 'Workforce headcount, attendance, leave, and data quality analytics.',
      filters: ['company', 'location', 'department', 'granularity', 'date_range'],
      widgets: [
        {
          key: 'hr.workforce_summary',
          label: 'Workforce Summary',
          kind: 'workforce',
          service: 'hrm',
          endpoint: '/api/dashboard/hr/workforce/summary/',
          actions: includeExports
            ? { exports: [{ label: 'Employee Master', service: 'hrm', path: '/api/employee/reports/employee-master/', formats: ['pdf', 'excel'] }] }
            : {},
        },
        { key: 'hr.headcount_series', label: 'Headcount Series', kind: 'series', service: 'hrm', endpoint: '/api/dashboard/hr/workforce/series/' },
        { key: 'hr.workforce_breakdown', label: 'Workforce Breakdown', kind: 'breakdown', service: 'hrm', endpoint: '/api/dashboard/hr/workforce/breakdown/' },
        { key: 'hr.attendance_summary', label: 'Attendance Summary', kind: 'attendance', service: 'hrm', endpoint: '/api/dashboard/hr/attendance/summary/' },
        { key: 'hr.attendance_series', label: 'Attendance Series', kind: 'series', service: 'hrm', endpoint: '/api/dashboard/hr/attendance/series/' },
        { key: 'hr.attendance_breakdown', label: 'Attendance Breakdown', kind: 'breakdown', service: 'hrm', endpoint: '/api/dashboard/hr/attendance/breakdown/' },
        { key: 'hr.leave_summary', label: 'Leave Summary', kind: 'leave', service: 'hrm', endpoint: '/api/dashboard/hr/leave/summary/' },
        { key: 'hr.data_quality', label: 'Data Quality', kind: 'quality', service: 'hrm', endpoint: '/api/dashboard/hr/data-quality/' },
        { key: 'hr.hierarchy', label: 'Hierarchy', kind: 'hierarchy', service: 'hrm', endpoint: '/api/dashboard/hr/hierarchy/' },
      ],
    },
  ];

  if (includePayrollTab) {
    const payrollWidgets = [
      { key: 'payroll.summary', label: 'Summary', kind: 'summary', service: 'hrm', endpoint: '/api/dashboard/payroll/summary/' },
      { key: 'payroll.periods', label: 'Periods', kind: 'periods', service: 'hrm', endpoint: '/api/dashboard/payroll/periods/' },
      {
        key: 'payroll.deductions',
        label: 'Deductions',
        kind: 'deductions',
        service: 'hrm',
        endpoint: '/api/dashboard/payroll/deductions/',
        actions: includeExports
          ? { exports: [{ label: 'Deduction Summary', service: 'hrm', path: '/api/service_payroll/payroll/reports/payroll-deduction-summary/', formats: ['pdf', 'excel'] }] }
          : {},
      },
      { key: 'payroll.exceptions', label: 'Exceptions', kind: 'exceptions', service: 'hrm', endpoint: '/api/dashboard/payroll/exceptions/' },
      { key: 'payroll.forecast', label: 'Forecast', kind: 'forecast', service: 'hrm', endpoint: '/api/dashboard/payroll/forecast/' },
      { key: 'payroll.comparison', label: 'Comparison', kind: 'comparison', service: 'hrm', endpoint: '/api/dashboard/payroll/comparison/' },
    ];
    if (includeDisbursement) {
      payrollWidgets.push({
        key: 'payroll.disbursement',
        label: 'Disbursement',
        kind: 'disbursement',
        service: 'hrm',
        endpoint: '/api/dashboard/payroll/disbursement/',
      });
    }
    tabs.push({
      key: 'payroll',
      label: 'Payroll Analytics',
      icon: 'solar:wallet-money-bold-duotone',
      service: 'hrm',
      description: 'Payroll cost, deductions, disbursement, comparison, and forecast.',
      filters: ['company', 'location', 'department'],
      widgets: payrollWidgets,
    });
  }

  return {
    tabs,
    approvals: {
      refresh_seconds: 120,
      sources: [
        { service: 'hrm', base_url: '', summary: '/api/dashboard/approvals/summary/' },
      ],
    },
    scope: {
      companies: [
        { id: 1, name: 'Tanvir Constructions Limited' },
        { id: 2, name: 'Nexora Technologies Ltd' },
      ],
      locations: [
        { id: 301, company_id: 1, name: 'Corporate Headquarters' },
        { id: 302, company_id: 1, name: 'Chattogram Factory' },
        { id: 303, company_id: 2, name: 'Nexora Banani Hub' },
      ],
      departments: [
        { id: 501, company_id: 1, location_id: 301, name: 'Software Engineering' },
        { id: 502, company_id: 1, location_id: 301, name: 'Human Resources' },
      ],
    },
    preferences: { default_tab: 'workspace' },
    default_tab: 'workspace',
    user: {
      username: 'TCL10001',
      employee: {
        id: 1,
        employee_id: 'TCL10001',
        name: 'Super Admin',
        designation: 'Chief HR Officer',
        department: 'Human Resources',
        location: 'Corporate Headquarters',
        company: 'Tanvir Constructions Limited',
      },
    },
  };
}

export const MOCK_APPROVALS_SUMMARY = {
  groups: [
    {
      key: 'leave_requests',
      label: 'Leave Requests',
      module: 'HR',
      count: 2,
      oldest_days: 4,
      aging: { '0_3': 1, '4_7': 1, '8_14': 0, '15_plus': 0 },
      queue_url: '/api/dashboard/approvals/queue/leave_requests/',
    },
    {
      key: 'salary_appraisal',
      label: 'Salary Appraisal',
      module: 'Salary Appraisal',
      count: 1,
      oldest_days: 2,
      aging: { '0_3': 1, '4_7': 0, '8_14': 0, '15_plus': 0 },
      queue_url: '/api/dashboard/approvals/queue/salary_appraisal/',
    },
  ],
};

export const MOCK_APPROVALS_QUEUE = {
  total: 2,
  rows: [
    {
      source: 'hrm',
      approval_id: 401,
      title: 'Annual Leave — 3 days',
      label: 'Arif Rahman (TCL1001)',
      requested_by: 'Arif Rahman',
      subtitle: 'Software Engineering · 2026-12-22 to 2026-12-24',
      age_days: 4,
      requested_at: '2026-12-16T09:00:00Z',
      deep_link: '/leave-management/employee-leave-management/701',
      actions: {
        approve: '/api/signatory/401/approve/',
        reject: '/api/signatory/401/reject/',
        method: 'POST',
        service: 'hrm',
        comment_required_on_reject: true,
        requires_form: false,
      },
    },
    {
      source: 'hrm',
      approval_id: 402,
      title: 'Casual Leave — 1 day',
      label: 'Nadia Islam (TCL1002)',
      requested_by: 'Nadia Islam',
      subtitle: 'Human Resources · 2026-12-28',
      age_days: 1,
      requested_at: '2026-12-19T11:00:00Z',
      deep_link: '/leave-management/employee-leave-management/702',
      actions: {
        approve: '/api/signatory/402/approve/',
        reject: '/api/signatory/402/reject/',
        method: 'POST',
        service: 'hrm',
        comment_required_on_reject: true,
        requires_form: false,
      },
    },
  ],
};

// ===========================================================================
// 2. Shared Shell Route Helper (Manifest + Approval Center + ERP Scope)
// ===========================================================================

export async function mockDashboardShellRoutes(page, opts = {}) {
  const hits = {
    manifest: [],
    approvalsSummary: [],
    approvalsQueue: [],
    approve: [],
    reject: [],
    exports: [],
  };

  await page.route('**/api/dashboard/manifest/**', async (route) => {
    recordRequestHit(hits.manifest, route.request());
    if (opts.manifestDelayMs) await new Promise((r) => setTimeout(r, opts.manifestDelayMs));
    if (opts.manifestAbort) return route.abort('failed');
    if (opts.manifestStatus && opts.manifestStatus !== 200) {
      return route.fulfill({
        status: opts.manifestStatus,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'Dashboard manifest unavailable.' }),
      });
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(buildMockDashboardManifest(opts)),
    });
  });

  await page.route('**/api/analytics/scope/**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ companies: [], locations: [] }),
    });
  });

  await page.route('**/api/dashboard/approvals/summary/**', async (route) => {
    recordRequestHit(hits.approvalsSummary, route.request());
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(opts.emptyApprovals ? { groups: [] } : MOCK_APPROVALS_SUMMARY),
    });
  });

  await page.route('**/api/dashboard/approvals/queue/**', async (route) => {
    recordRequestHit(hits.approvalsQueue, route.request());
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(opts.emptyApprovals ? { total: 0, rows: [] } : MOCK_APPROVALS_QUEUE),
    });
  });

  await page.route('**/api/signatory/*/approve/**', async (route) => {
    const req = route.request();
    hits.approve.push({ url: req.url(), method: req.method(), body: req.postDataJSON?.() || {} });
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ detail: 'Approved' }) });
  });

  await page.route('**/api/signatory/*/reject/**', async (route) => {
    const req = route.request();
    hits.reject.push({ url: req.url(), method: req.method(), body: req.postDataJSON?.() || {} });
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ detail: 'Rejected' }) });
  });

  return hits;
}
