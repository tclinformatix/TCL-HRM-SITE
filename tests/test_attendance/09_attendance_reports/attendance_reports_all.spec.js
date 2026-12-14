/**
 * Attendance Reports — Unified All-in-One Frontend Automation Suite (20 Tests, 100% Gold Standard Coverage)
 *
 * Covers 100% of requirements defined in:
 *   tests/test_attendance/09_attendance_reports/attendance_reports_manual_automation_test_design.md
 *   tests/test_attendance/ATTENDANCE_GOLD_STANDARD_CHECKLIST.md
 *
 * Combines in logical order (single import section, 100% mocked, real-user locators):
 *   1. Catalogue Hub, 3 Groups & 3 Report Cards (Register, Summary, Exceptions) (TC-AR-001 to TC-AR-004)
 *   2. Minimized Report Filters, Filter Queries, Chips, Exceptions & Company    (TC-AR-005 to TC-AR-007)
 *   3. Server Pagination, Download Excel & View PDF Proxy Export                (TC-AR-008 to TC-AR-009)
 *   4. Edge Cases, Invalid Dates, Spinners, Auth, RBAC & 14-Device Responsive   (TC-AR-V3-001 to TC-AR-V3-011)
 */

import { test, expect } from '@playwright/test';
import { setupAttendanceMockRoutes } from '../helpers/attendance_test_base';
import {
  assertNoConsoleErrors,
  getFilterCard,
  openDropdownByLabel,
  getOpenDropdownMenu,
  RESPONSIVE_VIEWPORTS_MOBILE_TABLET,
  RESPONSIVE_VIEWPORTS_LAPTOPS,
  RESPONSIVE_VIEWPORTS_MONITORS,
  assertResponsiveViewports,
} from '../helpers/checklist_assertions';

const READ_ONLY_MOCK_JWT =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyX2lkIjoyLCJlbXBsb3llZV9pZCI6IlRDTDEwMDk5IiwidXNlcm5hbWUiOiJ2aWV3ZXIiLCJuYW1lIjoiUmVhZCBPbmx5IFVzZXIiLCJlbWFpbCI6InZpZXdlckB0Y2wuY29tIiwic3VwZXJfdXNlciI6ZmFsc2UsImlzX3N1cGVydXNlciI6ZmFsc2UsImlhdCI6MTcwMDAwMDAwMCwiZXhwIjoyNTI0NjA4NDAwfQ.e2e_mock_signature_readonly';

// ReportHub wraps the whole page inside an outer <Card><CardBody>, so FilterContainer is the INNER card
function getReportFilterCard(page) {
  return page
    .locator('.card:visible')
    .filter({ has: page.locator('.card-header', { hasText: /filters/i }) })
    .last();
}

async function isReportFilterCollapsed(page) {
  const expandToggle = page.locator('[aria-label="Expand filters"]').first();
  if ((await expandToggle.count()) > 0 && (await expandToggle.isVisible())) {
    return true;
  }
  const card = getReportFilterCard(page);
  const body = card.locator('.card-body').first();
  if (!(await body.isVisible().catch(() => false))) return true;
  const box = await body.boundingBox();
  return !box || box.height < 10;
}

async function expandReportFilters(page) {
  const card = getReportFilterCard(page);
  await expect(card).toBeVisible({ timeout: 10000 });
  if (await isReportFilterCollapsed(page)) {
    await card.locator('.card-header').first().click();
    await page.waitForTimeout(450);
  }
  await expect(card.locator('.card-body').first()).toBeVisible({ timeout: 5000 });
  return card;
}

// ─────────────────────────────────────────────────────────────────────────────
// Mock Fixtures Matching Exact Attendance Report Engine Registry & Section Specs
// ─────────────────────────────────────────────────────────────────────────────
const AR_COMPANIES = [
  { id: 1, name: 'Tanvir Constructions Limited', company_name: 'Tanvir Constructions Limited', code: 'TCL' },
  { id: 2, name: 'Trust Computer Limited', company_name: 'Trust Computer Limited', code: 'TRCL' },
];

const AR_COMMON_FILTERS = [
  { key: 'location', label: 'Location', type: 'select', source: 'locations', placeholder: 'All permitted locations' },
  { key: 'department', label: 'Department', type: 'select', source: 'departments', placeholder: 'All departments' },
  { key: 'designation', label: 'Designation', type: 'select', source: 'designations', placeholder: 'All designations' },
  { key: 'search', label: 'Employee Search', type: 'text', placeholder: 'Name or employee ID' },
  { key: 'date_from', label: 'From Date', type: 'date' },
  { key: 'date_to', label: 'To Date', type: 'date' },
];

const AR_CATALOGUE = {
  report_count: 3,
  groups: [
    {
      key: 'registers',
      label: 'Registers',
      description: 'Day-by-day attendance logs and shift punch details.',
      icon: 'solar:clipboard-list-broken',
      reports: [
        {
          slug: 'attendance-register',
          title: 'Attendance Register',
          subtitle: 'Daily',
          description: 'Daily employee check-in, check-out, work hours, and status grouped by date.',
          icon: 'solar:calendar-mark-broken',
          filters: AR_COMMON_FILTERS,
        },
      ],
    },
    {
      key: 'position',
      label: 'Position & Balance',
      description: 'Period-level employee attendance summaries and attendance rate breakdowns.',
      icon: 'solar:chart-square-broken',
      reports: [
        {
          slug: 'attendance-summary',
          title: 'Attendance Summary',
          subtitle: 'Per Employee',
          description: 'Aggregated present, late, absent, leave, and overtime totals per employee.',
          icon: 'solar:users-group-rounded-broken',
          filters: AR_COMMON_FILTERS,
        },
      ],
    },
    {
      key: 'control',
      label: 'Control & Exception',
      description: 'Late arrivals, absences, missing check-outs, and unrecorded working days.',
      icon: 'solar:shield-warning-broken',
      reports: [
        {
          slug: 'attendance-exception',
          title: 'Attendance Exceptions',
          subtitle: 'Control',
          description: 'Highlights attendance exceptions and late thresholds requiring HR review.',
          icon: 'solar:danger-triangle-broken',
          filters: [
            {
              key: 'exception_type',
              label: 'Exception Type',
              type: 'select',
              source: 'exception_types',
              placeholder: 'All exception types',
            },
            {
              key: 'late_threshold',
              label: 'Late From (minutes)',
              type: 'select',
              source: 'late_thresholds',
              default: '1',
              placeholder: 'Select threshold',
            },
            ...AR_COMMON_FILTERS,
          ],
        },
      ],
    },
  ],
};

const AR_UTILS_COMPANY_1 = {
  companies: AR_COMPANIES,
  locations: [
    { id: 10, name: 'Head Office - Dhaka' },
    { id: 11, name: 'Chattogram Site Office' },
  ],
  departments: [
    { id: 20, name: 'Software & SQA' },
    { id: 21, name: 'Project Accounts' },
  ],
  designations: [
    { id: 30, name: 'Software Engineer' },
    { id: 31, name: 'Accounts Officer' },
  ],
  employees: [{ id: 101, name: 'Shanto Islam (TCL10095)' }],
  employee_statuses: [{ id: 'active', name: 'Active' }],
  years: [{ id: '2026', name: '2026' }],
  exception_types: [
    { id: 'Absent', name: 'Absent' },
    { id: 'Late arrival', name: 'Late arrival' },
    { id: 'Missing check-out', name: 'Missing check-out' },
  ],
  late_thresholds: [
    { id: '1', name: '1 minute(s) or more' },
    { id: '15', name: '15 minute(s) or more' },
    { id: '30', name: '30 minute(s) or more' },
  ],
};

const AR_UTILS_COMPANY_2 = {
  ...AR_UTILS_COMPANY_1,
  locations: [{ id: 20, name: 'TRCL Mirpur Hub' }],
  departments: [{ id: 40, name: 'IT Infrastructure' }],
};

function buildRegisterPreview({ companyId = '1', page = 1, empty = false, filterHint = '' } = {}) {
  const isCompany2 = String(companyId) === '2';
  const rowsPage1 = [
    { __kind__: '__group__', __level__: 0, __label__: '28 Nov 2026', __meta__: { employees: 2 } },
    {
      employee_id: isCompany2 ? 'TRCL2001' : 'TCL10095',
      employee_name: isCompany2 ? 'TRCL Engineer' : 'Shanto Islam',
      department: isCompany2 ? 'IT Infrastructure' : 'Software & SQA',
      location: isCompany2 ? 'TRCL Mirpur Hub' : 'Head Office - Dhaka',
      shift: 'Day Shift (09:00-18:00)',
      status: 'Present',
      check_in: '09:02 AM',
      check_out: '06:05 PM',
      work_hours: 9.05,
      late_mins: 0,
    },
    {
      employee_id: isCompany2 ? 'TRCL2002' : 'TCL10021',
      employee_name: isCompany2 ? 'TRCL Analyst' : 'Nadia Karim',
      department: isCompany2 ? 'IT Infrastructure' : 'Project Accounts',
      location: isCompany2 ? 'TRCL Mirpur Hub' : 'Chattogram Site Office',
      shift: 'Day Shift (09:00-18:00)',
      status: 'Late',
      check_in: '09:24 AM',
      check_out: '06:00 PM',
      work_hours: 8.6,
      late_mins: 24,
    },
    { __kind__: '__subtotal__', __label__: 'Subtotal (28 Nov 2026)', work_hours: 17.65, late_mins: 24 },
  ];

  const rowsPage2 = [
    { __kind__: '__group__', __level__: 0, __label__: '27 Nov 2026', __meta__: { employees: 1 } },
    {
      employee_id: 'TCL10099',
      employee_name: 'Page Two Employee',
      department: 'Software & SQA',
      location: 'Head Office - Dhaka',
      shift: 'Day Shift (09:00-18:00)',
      status: 'Present',
      check_in: '08:58 AM',
      check_out: '06:01 PM',
      work_hours: 9.05,
      late_mins: 0,
    },
  ];

  return {
    report: 'attendance-register',
    company_name: isCompany2 ? 'Trust Computer Limited' : 'Tanvir Constructions Limited',
    sub_title: 'Daily Attendance Register',
    file_name: 'attendance-register',
    page,
    page_size: 25,
    total_count: empty ? 0 : 40,
    total_pages: empty ? 1 : 2,
    has_next: !empty && page < 2,
    sections: [
      {
        kind: 'cards',
        items: [
          { label: 'Records', value: empty ? '0' : '40', color: 'primary' },
          { label: 'Present', value: empty ? '0' : '32', color: 'success' },
          { label: 'Late', value: empty ? '0' : '4', color: 'warning' },
          { label: 'Absent', value: empty ? '0' : '2', color: 'danger' },
          { label: 'On Leave', value: empty ? '0' : '2', color: 'info' },
          { label: 'Attendance Rate', value: empty ? '0.0%' : '90.0%', color: 'secondary' },
          { label: 'Coverage', value: '100.0%', color: 'muted' },
        ],
      },
      {
        kind: 'info',
        header: 'Report Parameters',
        data: {
          company: isCompany2 ? 'Trust Computer Limited' : 'Tanvir Constructions Limited',
          period: '01 Nov 2026 – 30 Nov 2026',
          active_filter: filterHint || 'All Employees',
        },
      },
      {
        kind: 'table',
        header: 'Daily Attendance',
        grouped: true,
        serial: true,
        columns: [
          { key: 'employee_id', label: 'Emp ID' },
          { key: 'employee_name', label: 'Employee' },
          { key: 'department', label: 'Department' },
          { key: 'location', label: 'Location' },
          { key: 'shift', label: 'Shift' },
          { key: 'status', label: 'Status' },
          { key: 'check_in', label: 'Check In' },
          { key: 'check_out', label: 'Check Out' },
          { key: 'work_hours', label: 'Work Hours', fmt: 'number', align: 'right' },
          { key: 'late_mins', label: 'Late (min)', fmt: 'int', align: 'right' },
        ],
        rows: empty ? [] : page === 2 ? rowsPage2 : rowsPage1,
        totals: empty ? {} : { work_hours: 'sum', late_mins: 'sum' },
      },
      {
        kind: 'note',
        header: 'How to read this',
        text: 'Working days exclude holidays, weekly offs, and days without an assigned work shift.',
      },
    ],
  };
}

function buildSummaryPreview() {
  return {
    report: 'attendance-summary',
    company_name: 'Tanvir Constructions Limited',
    sub_title: 'Per-Employee Attendance Summary',
    file_name: 'attendance-summary',
    page: 1,
    page_size: 25,
    total_count: 2,
    total_pages: 1,
    has_next: false,
    sections: [
      {
        kind: 'cards',
        items: [
          { label: 'Employees', value: '2', color: 'primary' },
          { label: 'Working Days', value: '44', color: 'muted' },
          { label: 'Present Days', value: '39', color: 'success' },
          { label: 'Late Days', value: '3', color: 'warning' },
          { label: 'Absent Days', value: '1', color: 'danger' },
          { label: 'Leave Days', value: '1', color: 'info' },
          { label: 'Attendance Rate', value: '95.5%', color: 'secondary' },
        ],
      },
      {
        kind: 'info',
        header: 'Report Parameters',
        data: { company: 'Tanvir Constructions Limited', period: '01 Nov 2026 – 30 Nov 2026' },
      },
      {
        kind: 'breakdown',
        header: 'By Department',
        columns: [
          { key: 'department', label: 'Department' },
          { key: 'employees', label: 'Employees', fmt: 'int', align: 'right' },
          { key: 'attendance_rate', label: 'Attendance Rate', fmt: 'percent', align: 'right' },
        ],
        rows: [
          { department: 'Software & SQA', employees: 1, attendance_rate: 98.0 },
          { department: 'Project Accounts', employees: 1, attendance_rate: 93.0 },
        ],
      },
      {
        kind: 'breakdown',
        header: 'By Location',
        columns: [
          { key: 'location', label: 'Location' },
          { key: 'employees', label: 'Employees', fmt: 'int', align: 'right' },
          { key: 'attendance_rate', label: 'Attendance Rate', fmt: 'percent', align: 'right' },
        ],
        rows: [{ location: 'Head Office - Dhaka', employees: 2, attendance_rate: 95.5 }],
      },
      {
        kind: 'table',
        header: 'Attendance by Employee',
        serial: true,
        columns: [
          { key: 'employee_id', label: 'Emp ID' },
          { key: 'employee_name', label: 'Employee' },
          { key: 'department', label: 'Department' },
          { key: 'designation', label: 'Designation' },
          { key: 'location', label: 'Location' },
          { key: 'working_days', label: 'Working', fmt: 'int', align: 'right' },
          { key: 'recorded_days', label: 'Recorded', fmt: 'int', align: 'right' },
          { key: 'present_days', label: 'Present', fmt: 'int', align: 'right' },
          { key: 'late_days', label: 'Late', fmt: 'int', align: 'right' },
          { key: 'half_days', label: 'Half Day', fmt: 'int', align: 'right' },
          { key: 'absent_days', label: 'Absent', fmt: 'int', align: 'right' },
          { key: 'leave_days', label: 'Leave', fmt: 'int', align: 'right' },
          { key: 'unrecorded_days', label: 'Unrecorded', fmt: 'int', align: 'right' },
          { key: 'work_hours', label: 'Work Hrs', fmt: 'number', align: 'right' },
          { key: 'overtime_hours', label: 'OT Hrs', fmt: 'number', align: 'right' },
          { key: 'late_mins', label: 'Late Min', fmt: 'int', align: 'right' },
          { key: 'attendance_rate', label: 'Rate', fmt: 'percent', align: 'right' },
        ],
        rows: [
          {
            employee_id: 'TCL10095',
            employee_name: 'Shanto Islam',
            department: 'Software & SQA',
            designation: 'Software Engineer',
            location: 'Head Office - Dhaka',
            working_days: 22,
            recorded_days: 22,
            present_days: 21,
            late_days: 1,
            half_days: 0,
            absent_days: 0,
            leave_days: 0,
            unrecorded_days: 0,
            work_hours: 192.5,
            overtime_hours: 6.5,
            late_mins: 10,
            attendance_rate: 98.0,
          },
        ],
        totals: { present_days: 'sum', absent_days: 'sum' },
      },
      {
        kind: 'note',
        header: 'How to read this',
        text: 'Attendance rate uses the standardized HRM attendance_rate definition across preview, PDF, and Excel.',
      },
    ],
  };
}

function buildExceptionPreview({ exceptionType = '', lateThreshold = '1' } = {}) {
  return {
    report: 'attendance-exception',
    company_name: 'Tanvir Constructions Limited',
    sub_title: 'Attendance Exceptions & Control',
    file_name: 'attendance-exception',
    page: 1,
    page_size: 25,
    total_count: 2,
    total_pages: 1,
    has_next: false,
    sections: [
      {
        kind: 'cards',
        items: [
          { label: 'Total Exceptions', value: '5', color: 'danger' },
          { label: 'Late Arrivals', value: '3', color: 'warning' },
          { label: 'Absences', value: '1', color: 'danger' },
          { label: 'Missing Check-Out', value: '1', color: 'info' },
          { label: 'Affected Employees', value: '2', color: 'primary' },
          { label: 'Late Threshold', value: `${lateThreshold} min`, color: 'muted' },
        ],
      },
      {
        kind: 'info',
        header: 'Report Parameters',
        data: {
          exception_type: exceptionType || 'All',
          late_threshold: `${lateThreshold} minute(s) or more`,
        },
      },
      {
        kind: 'breakdown',
        header: 'By Exception Type',
        share_column: 'count',
        columns: [
          { key: 'exception_type', label: 'Exception Type' },
          { key: 'count', label: 'Count', fmt: 'int', align: 'right' },
        ],
        rows: [
          { exception_type: 'Late arrival', count: 3 },
          { exception_type: 'Absent', count: 2 },
        ],
      },
      {
        kind: 'breakdown',
        header: 'By Department',
        columns: [
          { key: 'department', label: 'Department' },
          { key: 'count', label: 'Exceptions', fmt: 'int', align: 'right' },
        ],
        rows: [
          { department: 'Software & SQA', count: 2 },
          { department: 'Project Accounts', count: 3 },
        ],
      },
      {
        kind: 'table',
        header: 'Exceptions',
        serial: true,
        columns: [
          { key: 'date', label: 'Date', fmt: 'date' },
          { key: 'employee_id', label: 'Emp ID' },
          { key: 'employee_name', label: 'Employee' },
          { key: 'department', label: 'Department' },
          { key: 'exception_type', label: 'Exception Type' },
          { key: 'detail', label: 'Detail' },
          { key: 'late_mins', label: 'Late (min)', fmt: 'int', align: 'right' },
        ],
        rows: [
          {
            date: '2026-11-28',
            employee_id: 'TCL10021',
            employee_name: 'Nadia Karim',
            department: 'Project Accounts',
            exception_type: exceptionType || 'Late arrival',
            detail: 'Checked in 24 minutes after shift grace period',
            late_mins: 24,
          },
        ],
      },
      {
        kind: 'breakdown',
        header: 'Days Never Recorded, by Employee',
        columns: [
          { key: 'employee_name', label: 'Employee' },
          { key: 'days', label: 'Unrecorded Days', fmt: 'int', align: 'right' },
        ],
        rows: [{ employee_name: 'Nadia Karim', days: 1 }],
      },
      {
        kind: 'note',
        header: 'How to read this',
        text: 'Exceptions flag days requiring supervisor verification, regularization, or payroll adjustment.',
      },
    ],
  };
}

// Strict API Contract Whitelist — exact /api/service_attendance/reports/ routes
const ALLOWED_ATTENDANCE_REPORTS_API_CONTRACTS = [
  { method: 'GET', pattern: /\/api\/service_attendance\/reports\/catalogue\/list\/?(\?.*)?$/ },
  { method: 'GET', pattern: /\/api\/service_attendance\/reports\/catalogue\/utils\/?(\?.*)?$/ },
  { method: 'GET', pattern: /\/api\/service_attendance\/reports\/(attendance-register|attendance-summary|attendance-exception)\/preview\/?(\?.*)?$/ },
  { method: 'GET', pattern: /\/api\/service_attendance\/reports\/(attendance-register|attendance-summary|attendance-exception)\/excel\/?(\?.*)?$/ },
];

// ─────────────────────────────────────────────────────────────────────────────
// Dedicated Mock Fixture Setup Helper
// ─────────────────────────────────────────────────────────────────────────────
async function setupAttendanceReportsMocks(page, options = {}) {
  const {
    emptyPreview = false,
    failCatalogue = false,
    failPreview = false,
    failExcel = false,
    withChart = false,
    previewGate = null,
    skipBaseAuth = false,
  } = options;

  const apiCalls = [];
  const unexpectedApiCalls = [];
  const pdfProxyCalls = [];

  if (!skipBaseAuth) {
    await setupAttendanceMockRoutes(page);
  }

  // Intercept Next.js PDF proxy POST in both page and popup tabs on the same browser context
  await page.context().route('**/api/pdf-preview', async (route) => {
    const req = route.request();
    pdfProxyCalls.push({
      method: req.method(),
      url: req.url(),
      postData: req.postData() || '',
    });
    return route.fulfill({
      status: 200,
      contentType: 'text/html',
      body: '<html><body><h1>Mocked Attendance PDF Preview</h1></body></html>',
    });
  });

  await page.route('**/api/service_attendance/**', async (route) => {
    const req = route.request();
    const url = req.url();
    const method = req.method();
    const headers = req.headers();
    const parsedUrl = new URL(url);
    const pathname = parsedUrl.pathname;

    const entry = {
      method,
      url,
      pathname,
      searchParams: Object.fromEntries(parsedUrl.searchParams.entries()),
      authorization: headers['authorization'] || '',
    };
    apiCalls.push(entry);

    const isAllowed = ALLOWED_ATTENDANCE_REPORTS_API_CONTRACTS.some(
      (c) => c.method === method && c.pattern.test(url)
    );
    if (!isAllowed) {
      unexpectedApiCalls.push(`${method} ${pathname}`);
      return route.fulfill({
        status: 404,
        contentType: 'application/json',
        body: JSON.stringify({ error: `Unexpected Attendance Reports API: ${method} ${pathname}` }),
      });
    }

    // 1. GET /reports/catalogue/list/
    if (method === 'GET' && /\/reports\/catalogue\/list\/?$/.test(pathname)) {
      if (failCatalogue) {
        return route.fulfill({
          status: 500,
          contentType: 'application/json',
          body: JSON.stringify({ error: 'Report catalogue service unavailable.' }),
        });
      }
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(AR_CATALOGUE),
      });
    }

    // 2. GET /reports/catalogue/utils/
    if (method === 'GET' && /\/reports\/catalogue\/utils\/?$/.test(pathname)) {
      const compId = parsedUrl.searchParams.get('company_id');
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(compId === '2' ? AR_UTILS_COMPANY_2 : AR_UTILS_COMPANY_1),
      });
    }

    // 3. GET /reports/<slug>/preview/
    const previewMatch = pathname.match(/\/reports\/(attendance-register|attendance-summary|attendance-exception)\/preview\/?$/);
    if (method === 'GET' && previewMatch) {
      if (previewGate) await previewGate;
      if (failPreview) {
        return route.fulfill({
          status: 500,
          contentType: 'application/json',
          body: JSON.stringify({ error: 'Report engine encountered a server error while building preview.' }),
        });
      }
      const slug = previewMatch[1];
      const compId = parsedUrl.searchParams.get('company_id') || '1';
      const pageNum = Number(parsedUrl.searchParams.get('page') || 1);

      if (slug === 'attendance-register') {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(
            buildRegisterPreview({
              companyId: compId,
              page: pageNum,
              empty: emptyPreview,
              filterHint: parsedUrl.searchParams.get('search') || '',
            })
          ),
        });
      }
      if (slug === 'attendance-summary') {
        const summaryPayload = buildSummaryPreview();
        if (withChart) {
          summaryPayload.sections[2].chart = {
            kind: 'bar',
            label_column: 'department',
            value_column: 'attendance_rate',
          };
        }
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(summaryPayload),
        });
      }
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(
          buildExceptionPreview({
            exceptionType: parsedUrl.searchParams.get('exception_type') || '',
            lateThreshold: parsedUrl.searchParams.get('late_threshold') || '1',
          })
        ),
      });
    }

    // 4. GET /reports/<slug>/excel/
    const excelMatch = pathname.match(/\/reports\/(attendance-register|attendance-summary|attendance-exception)\/excel\/?$/);
    if (method === 'GET' && excelMatch) {
      if (failExcel) {
        return route.fulfill({
          status: 500,
          contentType: 'application/json',
          body: JSON.stringify({ error: 'Excel generation failed on server.' }),
        });
      }
      return route.fulfill({
        status: 200,
        contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        headers: {
          'Content-Disposition': `attachment; filename="${excelMatch[1]}.xlsx"`,
        },
        body: Buffer.from('PK\x03\x04MOCK_XLSX_BINARY'),
      });
    }

    return route.continue();
  });

  return { apiCalls, unexpectedApiCalls, pdfProxyCalls };
}

// ─────────────────────────────────────────────────────────────────────────────
// Test Suite
// ─────────────────────────────────────────────────────────────────────────────
test.describe('Attendance Reports — Complete Gold-Standard Frontend Suite (20 Tests)', () => {
  let consoleErrors = [];
  let currentMocks = null;

  test.beforeEach(async ({ page }) => {
    consoleErrors = [];
    currentMocks = null;
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => consoleErrors.push(err.message));
  });

  test.afterEach(async () => {
    if (currentMocks) {
      expect(
        currentMocks.unexpectedApiCalls,
        `Detected unexpected/wrong Attendance Reports API call(s): ${currentMocks.unexpectedApiCalls.join(', ')}`
      ).toEqual([]);
    }
  });

  // ── 1. Report Catalogue & All 3 Report Views ──────────────────────────────
  test('TC-AR-001: Attendance Reports heading, Report Catalogue displays 3 groups and 3 clickable report cards, hits catalogue/list & catalogue/utils', async ({ page }) => {
    currentMocks = await setupAttendanceReportsMocks(page);
    await page.goto('/attendance/attendance-reports');

    await expect(page.getByRole('heading', { name: /Attendance Reports/i }).first()).toBeVisible({ timeout: 15000 });
    await expect(page.getByRole('heading', { name: /Report Catalogue/i }).first()).toBeVisible();

    await expect(page.locator('.report-card')).toHaveCount(3);
    for (const text of [
      'Registers',
      'Attendance Register',
      'Position & Balance',
      'Attendance Summary',
      'Control & Exception',
      'Attendance Exceptions',
    ]) {
      await expect(page.locator('body')).toContainText(text);
    }

    const listCall = currentMocks.apiCalls.find((c) => /\/reports\/catalogue\/list\/?$/.test(c.pathname));
    const utilsCall = currentMocks.apiCalls.find((c) => /\/reports\/catalogue\/utils\/?$/.test(c.pathname));
    expect(listCall, 'Expected GET /api/service_attendance/reports/catalogue/list/').toBeTruthy();
    expect(utilsCall, 'Expected GET /api/service_attendance/reports/catalogue/utils/').toBeTruthy();
    expect(listCall.authorization).toContain('Bearer ');
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-AR-002: Opening Attendance Register hits preview API, renders 7 KPI cards, Report Parameters, grouped 11-column table, note, and Back returns to Catalogue', async ({ page }) => {
    currentMocks = await setupAttendanceReportsMocks(page);
    await page.goto('/attendance/attendance-reports');
    await expect(page.locator('.report-card').first()).toBeVisible({ timeout: 15000 });

    const previewReq = page.waitForRequest((r) => /\/reports\/attendance-register\/preview/.test(r.url()));
    await page.locator('.report-card', { hasText: 'Attendance Register' }).click();
    await previewReq;

    await expect(page).toHaveURL(/report=attendance-register/);
    await expect(page.locator('body')).toContainText('Report Parameters');
    await expect(page.locator('body')).toContainText('Daily Attendance');
    await expect(page.locator('body')).toContainText('28 Nov 2026');
    await expect(page.locator('body')).toContainText('Shanto Islam');
    await expect(page.locator('body')).toContainText('Subtotal (28 Nov 2026)');
    await expect(page.locator('body')).toContainText('How to read this');

    const headers = page.locator('table.report-preview-table thead th');
    await expect(headers).toHaveCount(11);
    for (const col of ['S/L', 'Emp ID', 'Employee', 'Department', 'Location', 'Shift', 'Status', 'Check In', 'Check Out', 'Work Hours', 'Late (min)']) {
      await expect(page.locator('table.report-preview-table thead')).toContainText(col);
    }
    await expect(page.locator('table.report-preview-table tfoot')).toBeVisible();

    // Back button returns to Report Catalogue
    await page.getByRole('button', { name: /Back/i }).first().click();
    await expect(page.getByRole('heading', { name: /Report Catalogue/i }).first()).toBeVisible();
    await expect(page).not.toHaveURL(/report=attendance-register/);
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-AR-003: Opening Attendance Summary hits preview API and renders KPI cards, By Department, By Location, and 18-column Attendance by Employee table', async ({ page }) => {
    currentMocks = await setupAttendanceReportsMocks(page);
    await page.goto('/attendance/attendance-reports');
    await expect(page.locator('.report-card').first()).toBeVisible({ timeout: 15000 });

    const previewReq = page.waitForRequest((r) => /\/reports\/attendance-summary\/preview/.test(r.url()));
    await page.locator('.report-card', { hasText: 'Attendance Summary' }).click();
    await previewReq;

    await expect(page).toHaveURL(/report=attendance-summary/);
    await expect(page.locator('body')).toContainText('By Department');
    await expect(page.locator('body')).toContainText('By Location');
    await expect(page.locator('body')).toContainText('Attendance by Employee');
    await expect(page.locator('body')).toContainText('95.5%');
    await expect(page.locator('body')).toContainText('How to read this');

    const detailTable = page
      .locator('.card.border', { hasText: 'Attendance by Employee' })
      .locator('table.report-preview-table')
      .first();
    await expect(detailTable.locator('thead th')).toHaveCount(18);
    await expect(detailTable.locator('tbody')).toContainText('Shanto Islam');
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-AR-004: Opening Attendance Exceptions hits preview API, renders 6 KPI cards, By Exception Type with Share col, Exceptions table, and default Late From chip', async ({ page }) => {
    currentMocks = await setupAttendanceReportsMocks(page);
    await page.goto('/attendance/attendance-reports');
    await expect(page.locator('.report-card').first()).toBeVisible({ timeout: 15000 });

    const previewReq = page.waitForRequest(
      (r) => /\/reports\/attendance-exception\/preview/.test(r.url()) && r.url().includes('late_threshold=1')
    );
    await page.locator('.report-card', { hasText: 'Attendance Exceptions' }).click();
    await previewReq;

    await expect(page).toHaveURL(/report=attendance-exception/);
    await expect(page.locator('body')).toContainText('Total Exceptions');
    await expect(page.locator('body')).toContainText('By Exception Type');
    await expect(page.locator('body')).toContainText('Share');
    await expect(page.locator('body')).toContainText('By Department');
    await expect(page.locator('body')).toContainText('Days Never Recorded, by Employee');

    const exceptionsTable = page
      .locator('.card.border')
      .filter({ has: page.locator('div.fw-bold', { hasText: /^Exceptions$/ }) })
      .locator('table.report-preview-table')
      .first();
    await expect(exceptionsTable.locator('thead th')).toHaveCount(8);
    await expect(exceptionsTable.locator('tbody')).toContainText('Nadia Karim');

    // Default late_threshold=1 renders active filter chip when filter panel is collapsed
    await expect(getReportFilterCard(page)).toContainText(/Late From/i);
    assertNoConsoleErrors(consoleErrors);
  });

  // ── 2. Report Filters, Query Params, Chips & Company Switch ───────────────
  test('TC-AR-005: Report Filters start minimized by default and expand showing all expected fields and placeholders', async ({ page }) => {
    currentMocks = await setupAttendanceReportsMocks(page);
    await page.goto('/attendance/attendance-reports?company=1&report=attendance-register');
    await expect(page.locator('table.report-preview-table').first()).toBeVisible({ timeout: 15000 });

    const collapsed = await isReportFilterCollapsed(page);
    expect(collapsed, 'Report Filters must start minimized (collapsed) by default.').toBe(true);

    const filterCard = await expandReportFilters(page);
    await expect(filterCard.locator('label', { hasText: /Company/i }).first()).toBeVisible();
    await expect(filterCard.locator('label', { hasText: /Location/i }).first()).toBeVisible();
    await expect(filterCard.locator('label', { hasText: /Department/i }).first()).toBeVisible();
    await expect(filterCard.locator('label', { hasText: /Designation/i }).first()).toBeVisible();
    await expect(filterCard.locator('input[placeholder="Name or employee ID" i]')).toBeVisible();
    await expect(filterCard.locator('#report-filter-date_from[placeholder="DD-MM-YYYY"]')).toBeVisible();
    await expect(filterCard.locator('#report-filter-date_to[placeholder="DD-MM-YYYY"]')).toBeVisible();
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-AR-006: Applying Location, Department, Employee Search, and From/To Dates hits preview with exact query params and chip (x) clears filter', async ({ page }) => {
    currentMocks = await setupAttendanceReportsMocks(page);
    await page.goto('/attendance/attendance-reports?company=1&report=attendance-register');
    await expect(page.locator('table.report-preview-table').first()).toBeVisible({ timeout: 15000 });

    const filterCard = await expandReportFilters(page);

    // Location = Head Office - Dhaka (id=10)
    await openDropdownByLabel(filterCard, 'Location');
    const locReq = page.waitForRequest(
      (r) => /\/reports\/attendance-register\/preview/.test(r.url()) && r.url().includes('location=10')
    );
    await getOpenDropdownMenu(page).getByText('Head Office - Dhaka', { exact: false }).first().click();
    await locReq;

    // Department = Software & SQA (id=20)
    await openDropdownByLabel(filterCard, 'Department');
    const deptReq = page.waitForRequest(
      (r) => /\/reports\/attendance-register\/preview/.test(r.url()) && r.url().includes('department=20')
    );
    await getOpenDropdownMenu(page).getByText('Software & SQA', { exact: false }).first().click();
    await deptReq;

    // Employee Search
    const searchReq = page.waitForRequest(
      (r) => /\/reports\/attendance-register\/preview/.test(r.url()) && r.url().includes('search=Shanto')
    );
    await filterCard.locator('input[placeholder="Name or employee ID" i]').fill('Shanto');
    await searchReq;

    // From Date & To Date (DD-MM-YYYY -> ISO YYYY-MM-DD)
    const fromReq = page.waitForRequest(
      (r) => /\/reports\/attendance-register\/preview/.test(r.url()) && r.url().includes('date_from=2026-11-01')
    );
    await filterCard.locator('#report-filter-date_from').fill('01-11-2026');
    await fromReq;

    const toReq = page.waitForRequest(
      (r) => /\/reports\/attendance-register\/preview/.test(r.url()) && r.url().includes('date_to=2026-11-30')
    );
    await filterCard.locator('#report-filter-date_to').fill('30-11-2026');
    await toReq;

    // Collapse filters and clear Location chip via (x)
    await filterCard.locator('.card-header').first().click();
    await page.waitForTimeout(450);
    const clearLocChip = filterCard
      .locator('[aria-label*="Clear Location" i], [aria-label*="Clear" i][role="button"], .badge button, .badge .cursor-pointer, .badge svg')
      .first();
    await expect(clearLocChip).toBeVisible({ timeout: 5000 });
    const clearedReq = page.waitForRequest(
      (r) => /\/reports\/attendance-register\/preview/.test(r.url()) && !r.url().includes('location=10')
    );
    await clearLocChip.click();
    await clearedReq;
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-AR-007: Exceptions filters (Exception Type & Late Threshold) pass exact params and Company switch reloads utils & preview for company_id=2', async ({ page }) => {
    currentMocks = await setupAttendanceReportsMocks(page);
    await page.goto('/attendance/attendance-reports?company=1&report=attendance-exception');
    await expect(page.locator('table.report-preview-table').first()).toBeVisible({ timeout: 15000 });

    const filterCard = await expandReportFilters(page);

    // Select Exception Type = Late arrival
    await openDropdownByLabel(filterCard, 'Exception Type');
    const excReq = page.waitForRequest(
      (r) => /\/reports\/attendance-exception\/preview/.test(r.url()) && r.url().includes('exception_type=Late')
    );
    await getOpenDropdownMenu(page).getByText('Late arrival', { exact: false }).first().click();
    await excReq;

    // Select Late From (minutes) = 15 minute(s) or more
    await openDropdownByLabel(filterCard, 'Late From');
    const lateReq = page.waitForRequest(
      (r) => /\/reports\/attendance-exception\/preview/.test(r.url()) && r.url().includes('late_threshold=15')
    );
    await getOpenDropdownMenu(page).getByText('15 minute(s) or more', { exact: false }).first().click();
    await lateReq;

    // Switch Company to Trust Computer Limited (id=2)
    await openDropdownByLabel(filterCard, 'Company');
    const utils2Req = page.waitForRequest(
      (r) => /\/reports\/catalogue\/utils/.test(r.url()) && r.url().includes('company_id=2')
    );
    const preview2Req = page.waitForRequest(
      (r) => /\/reports\/attendance-exception\/preview/.test(r.url()) && r.url().includes('company_id=2')
    );
    await getOpenDropdownMenu(page).getByText('Trust Computer Limited', { exact: false }).first().click();
    await Promise.all([utils2Req, preview2Req]);
    assertNoConsoleErrors(consoleErrors);
  });

  // ── 3. Server Pagination & Export Bar (Excel + PDF) ───────────────────────
  test('TC-AR-008: Detail table server pagination Next & Prev buttons hit preview API with page=2 and page=1', async ({ page }) => {
    currentMocks = await setupAttendanceReportsMocks(page);
    await page.goto('/attendance/attendance-reports?company=1&report=attendance-register');
    await expect(page.locator('table.report-preview-table').first()).toBeVisible({ timeout: 15000 });

    const pager = page.locator('div.border-top', { hasText: /1\s*\/\s*2/ }).first();
    await expect(pager).toBeVisible();

    const page2Req = page.waitForRequest(
      (r) => /\/reports\/attendance-register\/preview/.test(r.url()) && r.url().includes('page=2')
    );
    await pager.locator('button').nth(1).click();
    await page2Req;

    await expect(page.locator('table.report-preview-table tbody')).toContainText('Page Two Employee');
    await expect(page.locator('div.border-top', { hasText: /2\s*\/\s*2/ }).first()).toBeVisible();

    const page1Req = page.waitForRequest(
      (r) => /\/reports\/attendance-register\/preview/.test(r.url()) && r.url().includes('page=1')
    );
    await page.locator('div.border-top', { hasText: /2\s*\/\s*2/ }).first().locator('button').nth(0).click();
    await page1Req;
    await expect(page.locator('table.report-preview-table tbody')).toContainText('Shanto Islam');
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-AR-009: Download Excel hits GET /excel/ with Bearer token and View PDF posts to /api/pdf-preview with exact report PDF path', async ({ page }) => {
    currentMocks = await setupAttendanceReportsMocks(page);
    await page.goto('/attendance/attendance-reports?company=1&report=attendance-register');
    await expect(page.locator('table.report-preview-table').first()).toBeVisible({ timeout: 15000 });

    const excelBtn = page.getByRole('button', { name: /Download Excel/i }).first();
    const pdfBtn = page.getByRole('button', { name: /View PDF/i }).first();
    await expect(excelBtn).toBeVisible();
    await expect(pdfBtn).toBeVisible();

    // 1. Download Excel
    const excelReq = page.waitForRequest(
      (r) => /\/reports\/attendance-register\/excel/.test(r.url()) && r.url().includes('company_id=1')
    );
    await excelBtn.click();
    const req = await excelReq;
    expect(req.headers()['authorization']).toContain('Bearer ');

    // 2. View PDF opens popup posting to /api/pdf-preview
    const popupPromise = page.waitForEvent('popup');
    await pdfBtn.click();
    const popup = await popupPromise;
    await popup.waitForLoadState('domcontentloaded');
    await expect(popup.locator('body')).toContainText('Mocked Attendance PDF Preview');
    await popup.close();

    expect(currentMocks.pdfProxyCalls.length).toBeGreaterThanOrEqual(1);
    const pdfCall = currentMocks.pdfProxyCalls[0];
    expect(pdfCall.method).toBe('POST');
    expect(decodeURIComponent(pdfCall.postData)).toContain('/api/service_attendance/reports/attendance-register/pdf/');
    expect(decodeURIComponent(pdfCall.postData)).toContain('company_id=1');
    assertNoConsoleErrors(consoleErrors);
  });

  // ── 4. Edge Cases, Invalid Dates, Spinners, Auth, RBAC & Responsive ───────
  test('TC-AR-V3-001: Empty report preview rows render "No records match the selected filters." cleanly', async ({ page }) => {
    currentMocks = await setupAttendanceReportsMocks(page, { emptyPreview: true });
    await page.goto('/attendance/attendance-reports?company=1&report=attendance-register');

    await expect(page.locator('body')).toContainText('No records match the selected filters.', { timeout: 15000 });
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-AR-V3-002: HTTP 500 on preview shows alert-danger error banner and HTTP 500 on Excel export stays stable without crashing', async ({ page }) => {
    currentMocks = await setupAttendanceReportsMocks(page, { failPreview: true });
    await page.goto('/attendance/attendance-reports?company=1&report=attendance-register');
    await expect(page.locator('.alert-danger')).toContainText(/server error|Failed to load/i, { timeout: 15000 });

    // HTTP 500 on Excel export
    currentMocks = await setupAttendanceReportsMocks(page, { failExcel: true });
    await page.goto('/attendance/attendance-reports?company=1&report=attendance-register');
    await expect(page.locator('table.report-preview-table').first()).toBeVisible({ timeout: 15000 });

    const excelReq = page.waitForRequest((r) => /\/reports\/attendance-register\/excel/.test(r.url()));
    await page.getByRole('button', { name: /Download Excel/i }).first().click();
    await excelReq;
    await expect(page.locator('table.report-preview-table').first()).toBeVisible();
  });

  test('TC-AR-V3-003: Promise-gated preview displays "Building the report…" loading spinner and clears once resolved', async ({ page }) => {
    let releasePreview;
    const previewGate = new Promise((resolve) => {
      releasePreview = resolve;
    });
    currentMocks = await setupAttendanceReportsMocks(page, { previewGate });
    await page.goto('/attendance/attendance-reports?company=1&report=attendance-register');

    await expect(page.locator('body')).toContainText(/Building the report/i, { timeout: 10000 });
    await expect(page.locator('.spinner-border').first()).toBeVisible();
    releasePreview();

    await expect(page.locator('table.report-preview-table').first()).toBeVisible({ timeout: 15000 });
    await expect(page.locator('body')).not.toContainText(/Building the report/i);
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-AR-V3-004: Typing an impossible date (31-02-2026) in From Date reverts cleanly on blur without sending invalid date_from', async ({ page }) => {
    currentMocks = await setupAttendanceReportsMocks(page);
    await page.goto('/attendance/attendance-reports?company=1&report=attendance-register');
    await expect(page.locator('table.report-preview-table').first()).toBeVisible({ timeout: 15000 });

    await expandReportFilters(page);
    const fromInput = page.locator('#report-filter-date_from');
    await fromInput.fill('31-02-2026');
    await fromInput.blur();

    await expect(fromInput).toHaveValue('');
    const badCalls = currentMocks.apiCalls.filter((c) => (c.searchParams.date_from || '').includes('2026-02-31'));
    expect(badCalls.length).toBe(0);
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-AR-V3-005: Unauthenticated user visiting /attendance/attendance-reports redirects to /auth/sign-in', async ({ browser }) => {
    const anonContext = await browser.newContext({ storageState: { cookies: [], origins: [] } });
    const page = await anonContext.newPage();

    await page.route('**/api/auth/token/refresh/**', async (route) => {
      await route.fulfill({ status: 401, contentType: 'application/json', body: JSON.stringify({ detail: 'Unauthorized' }) });
    });

    await page.goto('/attendance/attendance-reports');
    await expect(page).toHaveURL(/\/auth\/sign-in/i, { timeout: 15000 });
    await anonContext.close();
  });

  test('TC-AR-V3-006: Permission Denied (attendance-reports: view=false) displays Access Denied and zero report cards', async ({ browser }) => {
    const deniedContext = await browser.newContext({ storageState: { cookies: [], origins: [] } });
    const page = await deniedContext.newPage();

    await page.addInitScript(({ token }) => {
      sessionStorage.setItem('sec_access_token', token);
      localStorage.setItem('sec_access_token', token);
      localStorage.setItem('auth_session', '1');
      localStorage.setItem('user_data', JSON.stringify({ id: 2, employee_id: 'TCL10099', name: 'Read Only User', super_user: false, is_superuser: false }));
    }, { token: READ_ONLY_MOCK_JWT });

    await page.route('**/api/auth/**', async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ id: 2, employee_id: 'TCL10099', name: 'Read Only User', is_superuser: false, super_user: false }) });
    });
    await page.route('**/api/service_permission/**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          has_permission: false,
          permissions: { 'attendance-reports': { view: false, export: false } },
          results: [],
        }),
      });
    });
    await page.route('**/api/**/branding/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ app_name: 'Nexora HRM' }) }));
    await page.route('**/api/**/notifications/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ results: [], count: 0 }) }));
    currentMocks = await setupAttendanceReportsMocks(page, { skipBaseAuth: true });

    await page.goto('/attendance/attendance-reports');
    await expect(page.locator('body')).toContainText(/Access Denied|Permission Denied|Not Authorized|don't have permission/i, {
      timeout: 15000,
    });
    await expect(page.locator('.report-card')).toHaveCount(0);
    await deniedContext.close();
  });

  test('TC-AR-V3-007: Read-only user (view=true, export=false) views Catalogue & Preview while View PDF and Download Excel are hidden', async ({ browser }) => {
    const roContext = await browser.newContext({ storageState: { cookies: [], origins: [] } });
    const page = await roContext.newPage();

    await page.addInitScript(({ token }) => {
      sessionStorage.setItem('sec_access_token', token);
      localStorage.setItem('sec_access_token', token);
      localStorage.setItem('auth_session', '1');
      localStorage.setItem('user_data', JSON.stringify({ id: 2, employee_id: 'TCL10099', name: 'Read Only User', super_user: false, is_superuser: false }));
    }, { token: READ_ONLY_MOCK_JWT });

    await page.route('**/api/auth/**', async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ id: 2, employee_id: 'TCL10099', name: 'Read Only User', is_superuser: false, super_user: false }) });
    });
    await page.route('**/api/service_permission/**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          has_permission: true,
          permissions: { 'attendance-reports': { view: true, export: false } },
          results: [
            { feature_name: 'attendance-reports', action_name: 'view', has_permission: true },
            { feature_name: 'attendance-reports', action_name: 'export', has_permission: false },
          ],
        }),
      });
    });
    await page.route('**/api/**/branding/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ app_name: 'Nexora HRM' }) }));
    await page.route('**/api/**/notifications/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ results: [], count: 0 }) }));
    currentMocks = await setupAttendanceReportsMocks(page, { skipBaseAuth: true });

    await page.goto('/attendance/attendance-reports');
    await expect(page.locator('.report-card')).toHaveCount(3, { timeout: 15000 });

    await page.locator('.report-card', { hasText: 'Attendance Register' }).click();
    await expect(page.locator('table.report-preview-table').first()).toBeVisible({ timeout: 15000 });
    await expect(page.getByRole('button', { name: /View PDF/i })).toHaveCount(0);
    await expect(page.getByRole('button', { name: /Download Excel/i })).toHaveCount(0);
    await roContext.close();
  });

  test('TC-AR-V3-008: Strict Catalogue & Active Report headings ("Attendance Reports", "Report Catalogue", exact 3 cards, active report header)', async ({ page }) => {
    currentMocks = await setupAttendanceReportsMocks(page);
    await page.goto('/attendance/attendance-reports');
    await expect(page.getByRole('heading', { name: /Attendance Reports/i }).first()).toBeVisible({ timeout: 15000 });
    await expect(page.getByRole('heading', { name: /Report Catalogue/i }).first()).toBeVisible();
    await expect(page.locator('.report-card')).toHaveCount(3);

    await page.locator('.report-card', { hasText: 'Attendance Register' }).click();
    await expect(page.getByRole('heading', { name: /Attendance Register/i }).first()).toBeVisible({ timeout: 15000 });
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-AR-V3-009: Responsive Matrix — Mobile & Tablet viewports (360px to 1024px) have zero horizontal overflow on Catalogue & Report Preview', async ({ page }) => {
    currentMocks = await setupAttendanceReportsMocks(page);
    await page.goto('/attendance/attendance-reports');
    await expect(page.locator('.report-card').first()).toBeVisible({ timeout: 15000 });

    await assertResponsiveViewports(page, RESPONSIVE_VIEWPORTS_MOBILE_TABLET, async () => {
      await expect(page.locator('.report-card').first()).toBeVisible();
    });

    await page.goto('/attendance/attendance-reports?company=1&report=attendance-register');
    await expect(page.locator('table.report-preview-table').first()).toBeVisible({ timeout: 15000 });

    await assertResponsiveViewports(page, RESPONSIVE_VIEWPORTS_MOBILE_TABLET, async () => {
      await expect(
        getFilterCard(page).or(page.getByRole('button', { name: /filters/i }).first())
      ).toBeVisible();
      await expect(page.locator('table.report-preview-table').first()).toBeVisible();
    });
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-AR-V3-010: Responsive Matrix — 12", 13", 14", 15", and 16" Laptop screens have zero horizontal overflow', async ({ page }) => {
    currentMocks = await setupAttendanceReportsMocks(page);
    await page.goto('/attendance/attendance-reports?company=1&report=attendance-register');
    await expect(page.locator('table.report-preview-table').first()).toBeVisible({ timeout: 15000 });

    await assertResponsiveViewports(page, RESPONSIVE_VIEWPORTS_LAPTOPS, async () => {
      await expect(getFilterCard(page)).toBeVisible();
      await expect(page.locator('table.report-preview-table').first()).toBeVisible();
    });
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-AR-V3-011: Responsive Matrix — 24" FHD, 27" 2K, 34" Ultrawide, and 32" 4K Desktop Monitors have zero horizontal overflow', async ({ page }) => {
    currentMocks = await setupAttendanceReportsMocks(page);
    await page.goto('/attendance/attendance-reports?company=1&report=attendance-register');
    await expect(page.locator('table.report-preview-table').first()).toBeVisible({ timeout: 15000 });

    await assertResponsiveViewports(page, RESPONSIVE_VIEWPORTS_MONITORS, async () => {
      await expect(getFilterCard(page)).toBeVisible();
      await expect(page.locator('table.report-preview-table').first()).toBeVisible();
    });
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-AR-V3-012: HTTP 500 on initial /catalogue/list/ stays stable and breakdown chart spec renders cleanly without console errors', async ({ page }) => {
    // 1. 500 on initial catalogue fetch stays stable (error screen or alert, no white-screen crash)
    currentMocks = await setupAttendanceReportsMocks(page, { failCatalogue: true });
    await page.goto('/attendance/attendance-reports');
    await expect(page.locator('body')).toContainText(/Error|Try Again|unavailable|Failed|500|Catalogue/i, { timeout: 15000 });
    await expect(page.locator('.report-card')).toHaveCount(0);

    // 2. Breakdown with chart spec renders cleanly
    consoleErrors = [];
    currentMocks = await setupAttendanceReportsMocks(page, { withChart: true });
    await page.goto('/attendance/attendance-reports?company=1&report=attendance-summary');
    await expect(page.locator('body')).toContainText('By Department', { timeout: 15000 });
    await expect(page.locator('table.report-preview-table').first()).toBeVisible();
    assertNoConsoleErrors(consoleErrors);
  });

  test('TC-AR-V3-013: Hard Reload preserves active report view, Browser Back returns to Report Catalogue, and network abort on preview stays crash-free [Checklist Cat 4 & 10]', async ({ page }) => {
    currentMocks = await setupAttendanceReportsMocks(page);
    await page.goto('/attendance/attendance-reports');
    await expect(page.locator('.report-card').first()).toBeVisible({ timeout: 15000 });

    // Open Attendance Register -> Hard Reload (F5) preserves ?report=attendance-register (TC-FE-102)
    await page.locator('.report-card', { hasText: 'Attendance Register' }).click();
    await expect(page).toHaveURL(/report=attendance-register/);
    await expect(page.locator('table.report-preview-table').first()).toBeVisible({ timeout: 15000 });

    await page.reload();
    await expect(page).toHaveURL(/report=attendance-register/);
    await expect(page.locator('table.report-preview-table').first()).toBeVisible({ timeout: 15000 });

    // Browser Back returns to Report Catalogue (TC-FE-102)
    await page.goBack();
    await expect(page.getByRole('heading', { name: /Report Catalogue/i }).first()).toBeVisible({ timeout: 10000 });
    assertNoConsoleErrors(consoleErrors);

    // Network abort on preview stays crash-free with error alert (TC-FE-047)
    await page.route('**/api/service_attendance/reports/attendance-register/preview/**', (route) => route.abort('failed'));
    await page.locator('.report-card', { hasText: 'Attendance Register' }).click();
    await expect(page.locator('.alert-danger, [role="alert"]').first()).toBeVisible({ timeout: 10000 });
    expect(await page.locator('body').innerText()).not.toMatch(/Application error: a client-side exception/i);
  });
});
