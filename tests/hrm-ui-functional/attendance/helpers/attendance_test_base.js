/**
 * Attendance Test Base Helper (100% Mocked — Zero Backend / DB Dependency)
 * Provides comprehensive mock API contracts for all 9 Attendance submodules:
 * 1. Attendance Settings
 * 2. Workshifts
 * 3. Attendance Records
 * 4. Manual Attendance
 * 5. Employee Regularization
 * 6. My Regularization Request
 * 7. Overtime
 * 8. Holiday
 * 9. Attendance Reports
 */

export const VALID_MOCK_JWT =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyX2lkIjoxLCJlbXBsb3llZV9pZCI6IlRDTDEwMDAxIiwidXNlcm5hbWUiOiJhZG1pbiIsIm5hbWUiOiJTdXBlciBBZG1pbiIsImVtYWlsIjoiYWRtaW5AdGNsLmNvbSIsInN1cGVyX3VzZXIiOnRydWUsImlzX3N1cGVydXNlciI6dHJ1ZSwiaWF0IjoxNzAwMDAwMDAwLCJleHAiOjI1MjQ2MDg0MDB9.e2e_mock_signature_for_playwright';

export const MOCK_COMPANIES = [
  { id: 1, name: 'Trust Computer Limited', code: 'TCL' },
  { id: 2, name: 'TCL Smart Logistics', code: 'TSL' },
];

export const MOCK_LOCATIONS = [
  { id: 1, name: 'Head Office - Dhaka', company: 1 },
  { id: 2, name: 'Chittagong Hub', company: 1 },
];

export const MOCK_DEPARTMENTS = [
  { id: 1, name: 'Software & SQA', company: 1 },
  { id: 2, name: 'Human Resources', company: 1 },
];

export const MOCK_WORKSHIFTS = [
  {
    id: 101,
    name: 'General Day Shift',
    company: [{ id: 1, name: 'Trust Computer Limited' }],
    company_name: 'Trust Computer Limited',
    location: [{ id: 1, name: 'Head Office - Dhaka' }],
    location_name: 'Head Office - Dhaka',
    department: [{ id: 1, name: 'Software & SQA' }],
    department_name: 'Software & SQA',
    start_time: '09:00:00',
    end_time: '18:00:00',
    break_duration_minutes: 60,
    grace_period_minutes: 15,
    flexible_hours: false,
    is_night_shift: false,
    repeat_late_schedule: 0,
    created_at: '2026-11-01T09:00:00Z',
  },
  {
    id: 102,
    name: 'Night Support Shift',
    company: [{ id: 1, name: 'Trust Computer Limited' }],
    company_name: 'Trust Computer Limited',
    location: [{ id: 1, name: 'Head Office - Dhaka' }],
    location_name: 'Head Office - Dhaka',
    department: [{ id: 1, name: 'Software & SQA' }],
    department_name: 'Software & SQA',
    start_time: '20:00:00',
    end_time: '05:00:00',
    break_duration_minutes: 45,
    grace_period_minutes: 10,
    flexible_hours: false,
    is_night_shift: true,
    repeat_late_schedule: 0,
    created_at: '2026-11-02T09:00:00Z',
  },
];

export const MOCK_HOLIDAYS = [
  {
    id: 201,
    name: 'Victory Day',
    company: 1,
    company_name: 'Trust Computer Limited',
    location: 1,
    location_name: 'Head Office - Dhaka',
    date: '2026-12-16',
    end_date: '2026-12-16',
    description: 'National Victory Day',
    is_recurring_weekly: false,
    is_recurring_monthly: false,
    is_recurring_yearly: true,
  },
];

export const MOCK_REGULARIZATION_REQUESTS = [
  {
    id: 301,
    employee_id: 'TCL10095',
    employee_name: 'Shanto Islam',
    date: '2026-11-28',
    check_in_time: '09:12:00',
    check_out_time: '18:30:00',
    status: 'pending',
    reason: 'Client meeting in morning, biometric punch missed.',
    created_at: '2026-11-28T19:00:00Z',
  },
];

export const MOCK_MY_REGULARIZATION = [
  {
    id: 401,
    employee: 'TCL10001',
    employee_name: 'Super Admin',
    date: '2026-11-29',
    request_type: 'late_arrival',
    check_in_time: '09:30:00',
    check_out_time: '18:00:00',
    status: 'pending',
    reason: 'Traffic congestion on bridge',
    created_at: '2026-11-29T10:00:00Z',
  },
];

export const MOCK_MANUAL_EMPLOYEES = [
  {
    employee_id: 'TCL10001',
    employee_name: 'Farhan Rahman',
    department: 'Software & SQA',
    designation: 'Senior SQA Engineer',
    status: 'present',
    in_time: '09:05:00',
    out_time: '18:15:00',
    is_manual: false,
  },
  {
    employee_id: 'TCL10002',
    employee_name: 'Tanvir Hossain',
    department: 'Software & SQA',
    designation: 'Frontend Engineer',
    status: 'absent',
    in_time: null,
    out_time: null,
    is_manual: false,
  },
];

/**
 * Setup complete mock routes and inject verified session into the browser page.
 */
export async function setupAttendanceMockRoutes(page) {
  const capturedRequests = [];
  const consoleErrors = [];

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text());
    }
  });

  page.on('pageerror', (err) => {
    consoleErrors.push(err.message || String(err));
  });

  // Inject session directly before any scripts run on document
  await page.addInitScript(({ token }) => {
    try {
      sessionStorage.setItem('sec_access_token', token);
      localStorage.setItem('sec_access_token', token);
      localStorage.setItem('auth_session', '1');
      localStorage.setItem('user_data', JSON.stringify({
        id: 1,
        employee_id: 'TCL10001',
        name: 'Super Admin',
        email: 'admin@tcl.com',
        super_user: true,
        is_superuser: true,
      }));
    } catch (e) {}
  }, { token: VALID_MOCK_JWT });

  // 1. Auth & Refresh endpoints
  await page.route('**/api/auth/token/refresh/**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ access: VALID_MOCK_JWT }),
    });
  });

  await page.route('**/api/auth/**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        id: 1,
        employee_id: 'TCL10001',
        name: 'Super Admin',
        email: 'admin@tcl.com',
        is_superuser: true,
      }),
    });
  });

  // 2. Permissions endpoints (grant all permissions in test)
  await page.route('**/api/service_permission/**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        has_permission: true,
        permissions: ['*'],
        results: [{ id: 1, name: 'Admin Role', permissions: ['*'] }],
      }),
    });
  });

  // 2b. Background shell endpoints (Branding & Notifications) so mock JWT doesn't trigger 401/403 against local backend
  await page.route('**/api/**/branding/**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ app_name: 'Nexora HRM', logo_url: null }),
    });
  });

  await page.route('**/api/**/notifications/**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ results: [], count: 0, unread_count: 0 }),
    });
  });

  // 3. Dropdowns / Lookups / Utils for company, location, department
  await page.route('**/api/**/utils/**', async (route) => {
    capturedRequests.push({ url: route.request().url(), method: route.request().method() });
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        companies: MOCK_COMPANIES,
        locations: MOCK_LOCATIONS,
        departments: MOCK_DEPARTMENTS,
        status_options: [
          { value: 'present', label: 'Present' },
          { value: 'absent', label: 'Absent' },
          { value: 'late', label: 'Late' },
          { value: 'half_day', label: 'Half Day' },
          { value: 'on_leave', label: 'On Leave' },
          { value: 'holiday', label: 'Holiday' },
        ],
      }),
    });
  });

  await page.route('**/api/**/companies/**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ results: MOCK_COMPANIES, count: MOCK_COMPANIES.length }),
    });
  });

  // 4. WorkShifts endpoints
  await page.route('**/api/service_attendance/workshifts/**', async (route) => {
    const method = route.request().method();
    const url = route.request().url();
    capturedRequests.push({ url, method });

    if (method === 'POST') {
      await route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify({ id: 105, ...route.request().postDataJSON() }),
      });
      return;
    }
    if (method === 'PATCH' || method === 'PUT') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ id: 101, ...route.request().postDataJSON() }),
      });
      return;
    }
    if (method === 'DELETE') {
      await route.fulfill({ status: 204 });
      return;
    }

    if (url.includes('/details/')) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(MOCK_WORKSHIFTS[0]),
      });
      return;
    }

    // Default list
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        results: MOCK_WORKSHIFTS,
        count: MOCK_WORKSHIFTS.length,
        total_pages: 1,
      }),
    });
  });

  // 5. Manual Attendance endpoints
  await page.route('**/api/service_attendance/manual-attendance/**', async (route) => {
    const method = route.request().method();
    const url = route.request().url();
    capturedRequests.push({ url, method });

    if (method === 'POST' || method === 'PATCH') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ message: 'Success' }),
      });
      return;
    }

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        paginated_data: {
          results: MOCK_MANUAL_EMPLOYEES,
          count: MOCK_MANUAL_EMPLOYEES.length,
          total_pages: 1,
        },
      }),
    });
  });

  // 6. Attendance Settings endpoints
  await page.route('**/api/service_attendance/attendance-settings/**', async (route) => {
    const method = route.request().method();
    if (method === 'POST' || method === 'PATCH') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ id: 501, success: true }),
      });
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        id: 501,
        company: 1,
        company_name: 'Trust Computer Limited',
        tracking_methods: ['biometric', 'web'],
        standard_work_hours: 8,
        overtime_enabled: true,
        geolocation_required: false,
        strict_attendance: false,
        auto_lock_enabled: true,
        lock_day_of_month: 5,
      }),
    });
  });

  // 7. Company Holiday endpoints
  await page.route('**/api/service_attendance/holiday-record/**', async (route) => {
    const method = route.request().method();
    if (method === 'POST') {
      await route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify({ id: 205, ...route.request().postDataJSON() }),
      });
      return;
    }
    if (method === 'DELETE') {
      await route.fulfill({ status: 204 });
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        results: MOCK_HOLIDAYS,
        count: MOCK_HOLIDAYS.length,
        total_pages: 1,
      }),
    });
  });

  // 8. Employee Regularization endpoints
  await page.route('**/api/service_attendance/attendance-regularization/**', async (route) => {
    const method = route.request().method();
    if (method === 'PATCH' || method === 'POST') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ status: 'approved' }),
      });
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        results: MOCK_REGULARIZATION_REQUESTS,
        count: MOCK_REGULARIZATION_REQUESTS.length,
        total_pages: 1,
      }),
    });
  });

  // 9. My Regularization Request endpoints
  await page.route('**/api/service_attendance/my-regularization-requests/**', async (route) => {
    const method = route.request().method();
    if (method === 'POST') {
      await route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify({ id: 402, status: 'pending' }),
      });
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        results: MOCK_MY_REGULARIZATION,
        count: MOCK_MY_REGULARIZATION.length,
        total_pages: 1,
      }),
    });
  });

  // 10. Record Attendance endpoints
  await page.route('**/api/service_attendance/attendance-record/**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        summary: {
          total_employees: 150,
          present: 138,
          absent: 8,
          late: 4,
        },
        results: MOCK_MANUAL_EMPLOYEES,
        count: MOCK_MANUAL_EMPLOYEES.length,
      }),
    });
  });

  // 11. Overtime endpoints
  await page.route('**/api/service_attendance/overtime-**', async (route) => {
    const method = route.request().method();
    if (method === 'POST') {
      await route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify({ id: 705, status: 'pending' }),
      });
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        results: [
          {
            id: 701,
            employee_name: 'Imran Khan',
            date: '2026-11-25',
            overtime_hours: 2.5,
            status: 'approved',
          },
        ],
        count: 1,
      }),
    });
  });

  // 12. Attendance Reports endpoints
  await page.route('**/api/service_attendance/attendance-reports/**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        reports: [
          { id: 1, title: 'Monthly Summary Report', type: 'monthly' },
          { id: 2, title: 'Daily Punch Report', type: 'daily' },
        ],
      }),
    });
  });

  return { capturedRequests, consoleErrors };
}
