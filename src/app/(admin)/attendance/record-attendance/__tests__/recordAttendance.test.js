import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import React from 'react';
import { http } from '@/utils/httpClient';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';

import { RECORD_ATTENDANCE_CONFIG } from '../config/module.config';
import {
  recordAttendanceDetailConfig,
  RECORD_ATTENDANCE_DETAILS_ACTIONS,
} from '../config/detail.config';
import {
  normalizeAttendanceDate,
  clampAttendanceDate,
  safeHref,
  parseLocalDate,
  normalizeAttendanceRecord,
  capitalizeStatus,
  formatAttendanceTime,
  syncBioTimeSchema,
  lockAttendanceSchema,
  customRangeExportSchema,
  buildSyncPayload,
  buildLockPayload,
} from '../config/form.config';
import { todayDhaka } from '@/utils/dhakaDate';
import { links as analyticsLinks } from '../components/analytics/attendanceAnalyticsConfig';
import { attendanceRecordApi } from '../utils/attendanceRecordApi';
import { useAttendanceRecordTableConfig } from '../hooks/useAttendanceRecordTableConfig';
import { useDetailedAttendanceTableConfig } from '../hooks/useDetailedAttendanceTableConfig';
import { computeRemainingLeaveBalances } from '../hooks/useEditableDetailedAttendanceColumns';
import { usePunchTimesTableConfig } from '../hooks/usePunchTimesTableConfig';
import AttendanceRecordPage from '../page';
import IngestHealthBanner from '../components/IngestHealthBanner';
import SyncModal from '../modals/SyncModal';
import LockModal from '../modals/LockModal';
import NotesModal, {
  parseBioTimeNotes,
  buildPunchView,
  resolvePunchDirection,
} from '../modals/NotesModal';
import ReportSelectionModal from '../modals/ReportSelectionModal';
import EmployeeReportModal from '../modals/EmployeeReportModal';
import CompanyReportSelectionModal from '../modals/CompanyReportSelectionModal';
import CompanyExportModal from '../modals/CompanyExportModal';
import CustomRangeExportModal from '../modals/CustomRangeExportModal';

describe('Attendance Records Module Contracts (Archetype A)', () => {
  // 1. Validate Module Config
  testModuleConfig(RECORD_ATTENDANCE_CONFIG);

  it('registers record-attendance metadata, filters, drawer mode, and guidance aliases cleanly', () => {
    expect(RECORD_ATTENDANCE_CONFIG.featureName).toBe('record-attendance');
    expect(RECORD_ATTENDANCE_CONFIG.apiBasePath).toBe('/api/service_attendance/attendance-records');
    expect(RECORD_ATTENDANCE_CONFIG.filterKeys).toEqual([
      'attendance_date',
      'location',
      'department',
      'status',
    ]);
    expect(RECORD_ATTENDANCE_CONFIG.guideId).toBe('record-attendance');
    expect(RECORD_ATTENDANCE_CONFIG.guideFilterAliases).toEqual({
      company: 'record-attendance.filter.company',
      attendance_date: 'record-attendance.filter.date',
      location: 'record-attendance.filter.location',
      department: 'record-attendance.filter.department',
      status: 'record-attendance.filter.status',
    });
    expect(RECORD_ATTENDANCE_CONFIG.alwaysDrawer).toBe(true);
    expect(RECORD_ATTENDANCE_CONFIG.hasDetailsPage).toBe(false);
    expect(RECORD_ATTENDANCE_CONFIG.isNavigation).toBe(false);
  });

  // 2. Validate Standard CRUD API Contract (list requires company_id, tested in Domain API suite below)
  testCrudApi(attendanceRecordApi, {
    basePath: RECORD_ATTENDANCE_CONFIG.apiBasePath,
    methods: ['getById'],
  });

  describe('Attendance Records Domain API Endpoints', () => {
    beforeEach(() => {
      vi.restoreAllMocks();
    });

    it('returns empty paginated result without hitting API when company_id is omitted', async () => {
      const spy = vi.spyOn(http, 'get');
      const res = await attendanceRecordApi.get({ page: 1 });
      expect(spy).not.toHaveBeenCalled();
      expect(res.results).toEqual([]);
      expect(res.count).toBe(0);
    });

    it('calls /utils/ preserving location/department flags while normalizing camelCase ids', async () => {
      const spy = vi.spyOn(http, 'get').mockResolvedValueOnce({ locations: [] });
      await attendanceRecordApi.getUtils({ companyId: 3, location: 'true', department: 'true', locationId: 7 });
      expect(spy).toHaveBeenCalledWith(
        '/api/service_attendance/attendance-records/utils/',
        { params: { company_id: 3, location: 'true', department: 'true', location_id: 7 } }
      );
    });

    it('normalizes paginated_data response into standard results/count/total_pages for useCrudList', async () => {
      const spy = vi.spyOn(http, 'get').mockResolvedValueOnce({
        is_locked: true,
        paginated_data: {
          results: [{ id: 1, employee: 'E-10', designation: 'Engineer' }],
          count: 42,
          total_pages: 3,
        },
      });

      const res = await attendanceRecordApi.get({
        companyId: 2,
        date: '15-10-2026',
        location: 5,
        department: 8,
        status: 'present',
        page: 1,
        pageSize: 20,
      });

      expect(spy).toHaveBeenCalledWith(
        '/api/service_attendance/attendance-records/list-attendance-records/',
        {
          params: {
            company_id: 2,
            date: '2026-10-15',
            location_id: 5,
            department_id: 8,
            status: 'present',
            page: 1,
            page_size: 20,
          },
        }
      );
      expect(res.is_locked).toBe(true);
      expect(res.count).toBe(42);
      expect(res.total_pages).toBe(3);
      expect(res.results[0]).toMatchObject({
        id: 1,
        employee_name: 'Unknown Employee',
        employee_designation: 'Engineer',
        employee_department: 'Not Assigned',
      });
    });

    it('calls /analytics/ without status filter and /ingest-health/ for sync monitoring', async () => {
      const spy = vi.spyOn(http, 'get').mockResolvedValueOnce({ headcount: { scheduled: 10 } });
      await attendanceRecordApi.getAnalytics({
        companyId: 2,
        date: '2026-10-15',
        locationId: 4,
        departmentId: 6,
      });
      expect(spy).toHaveBeenCalledWith(
        '/api/service_attendance/attendance-records/analytics/',
        {
          params: {
            company_id: 2,
            date: '2026-10-15',
            location_id: 4,
            department_id: 6,
          },
        }
      );

      spy.mockClear();
      spy.mockResolvedValueOnce({ healthy: true });
      await attendanceRecordApi.getIngestHealth();
      expect(spy).toHaveBeenCalledTimes(1);
      expect(spy).toHaveBeenCalledWith(
        '/api/service_attendance/attendance-records/ingest-health/'
      );
    });

    it('calls PATCH lock/unlock and POST sync-biotime with exact payloads', async () => {
      const patchSpy = vi.spyOn(http, 'patch').mockResolvedValue({ success: 12 });
      await attendanceRecordApi.lock({
        companyId: 2,
        startDate: '2026-10-01',
        endDate: '2026-10-15',
      });
      expect(patchSpy).toHaveBeenCalledWith(
        '/api/service_attendance/attendance-records/lock-attendance/',
        { company_id: 2, start_date: '2026-10-01', end_date: '2026-10-15' }
      );

      patchSpy.mockClear();
      await attendanceRecordApi.unlock({
        companyId: 2,
        startDate: '2026-10-01',
        endDate: '2026-10-15',
      });
      expect(patchSpy).toHaveBeenCalledTimes(1);
      expect(patchSpy).toHaveBeenCalledWith(
        '/api/service_attendance/attendance-records/unlock-attendance/',
        { company_id: 2, start_date: '2026-10-01', end_date: '2026-10-15' }
      );

      const postSpy = vi.spyOn(http, 'post').mockResolvedValueOnce({ success: 'Synced' });
      await attendanceRecordApi.sync({
        companyId: 2,
        startDate: '2026-10-10',
        endDate: '2026-10-12',
        locationId: 5,
      });
      expect(postSpy).toHaveBeenCalledWith(
        '/api/service_attendance/attendance-records/sync-biotime/',
        {
          company_id: 2,
          start_date: '2026-10-10',
          end_date: '2026-10-12',
          location_id: 5,
        }
      );
    });

    it('calls employee JSON reports, queued monthly calendar Excel, and audit history endpoints', async () => {
      const spy = vi.spyOn(http, 'get').mockResolvedValue({ detail: 'Queued' });

      await attendanceRecordApi.employeeDailyReport({
        employeeId: 'E1',
        date: '2026-10-15',
        companyId: 2,
      });
      expect(spy).toHaveBeenCalledWith(
        '/api/service_attendance/attendance-records/employee-daily-report/',
        { params: { employee_id: 'E1', date: '2026-10-15', company_id: 2 } }
      );

      spy.mockClear();
      const queued = await attendanceRecordApi.companyMonthlyCalendarExcel({
        date: '2026-10-15',
        companyId: 2,
      });
      expect(queued).toEqual({ queued: true, detail: 'Queued' });

      spy.mockClear();
      await attendanceRecordApi.getHistory(99);
      expect(spy).toHaveBeenCalledTimes(1);
      expect(spy).toHaveBeenCalledWith(
        '/api/service_attendance/attendance-records/99/history/'
      );

      spy.mockClear();
      await attendanceRecordApi.getModelHistory();
      expect(spy).toHaveBeenCalledTimes(1);
      expect(spy).toHaveBeenCalledWith(
        '/api/service_attendance/attendance-records/model-history/'
      );
    });
  });

  // 3. Validate Zod Schemas & Helpers
  testZodSchema(syncBioTimeSchema, {
    validPayload: {
      startDate: '2026-10-01',
      endDate: '2026-10-05',
      locationId: '3',
    },
    invalidCases: [
      {
        description: 'missing startDate',
        payload: { startDate: '', endDate: '2026-10-05' },
        expectedPath: 'startDate',
      },
      {
        description: 'endDate earlier than startDate',
        payload: { startDate: '2026-10-10', endDate: '2026-10-05' },
        expectedPath: 'endDate',
      },
      {
        description: 'future endDate',
        payload: { startDate: '2026-10-01', endDate: '2099-01-01' },
        expectedPath: 'endDate',
      },
    ],
  });

  testZodSchema(lockAttendanceSchema, {
    validPayload: {
      startDate: '2026-10-01',
      endDate: '2026-10-15',
      action: 'lock',
    },
    invalidCases: [
      {
        description: 'missing endDate',
        payload: { startDate: '2026-10-01', endDate: '', action: 'unlock' },
        expectedPath: 'endDate',
      },
      {
        description: 'reversed date range',
        payload: { startDate: '2026-10-20', endDate: '2026-10-10', action: 'lock' },
        expectedPath: 'endDate',
      },
    ],
  });

  it('validates customRangeExportSchema, formatters, and payload builders', () => {
    expect(
      customRangeExportSchema.safeParse({ startDate: '2026-10-01', endDate: '2026-10-07' })
        .success
    ).toBe(true);
    expect(normalizeAttendanceDate('05-10-2026')).toBe('2026-10-05');
    expect(normalizeAttendanceDate('2026-10-05')).toBe('2026-10-05');
    expect(capitalizeStatus('half_day')).toBe('Half Day');
    expect(formatAttendanceTime('--:--:--')).toBe('--:--');
    expect(normalizeAttendanceRecord({ id: 1 }).employee_name).toBe('Unknown Employee');
    expect(buildSyncPayload({ startDate: '2026-10-01', endDate: '2026-10-02', locationId: '' })).toEqual({
      startDate: '2026-10-01',
      endDate: '2026-10-02',
      locationId: null,
    });
    expect(buildLockPayload({ startDate: '2026-10-01', endDate: '2026-10-02' }, 'unlock')).toEqual({
      startDate: '2026-10-01',
      endDate: '2026-10-02',
      action: 'unlock',
    });

    // Future date clamping, safeHref protocol guard, local date parsing, and analytics deep-links
    expect(clampAttendanceDate('2099-01-01')).toBe(todayDhaka());
    expect(clampAttendanceDate('2026-10-05')).toBe('2026-10-05');
    expect(safeHref('/attendance/my-regularization-request/4')).toBe('/attendance/my-regularization-request/4');
    expect(safeHref('https://example.com/report')).toBe('https://example.com/report');
    expect(safeHref('javascript:alert(1)')).toBeNull();
    expect(safeHref('//evil.com/phish')).toBeNull();

    const localDate = parseLocalDate('2026-10-05');
    expect(localDate.getFullYear()).toBe(2026);
    expect(localDate.getMonth()).toBe(9);
    expect(localDate.getDate()).toBe(5);

    expect(analyticsLinks.overtime({ companyId: 7 })).toBe('/attendance/overtime?tab=overtime-record&company_id=7');
    expect(analyticsLinks.regularization({ companyId: 7 })).toBe('/attendance/employee-regularization?company_id=7');
  });

  // 4. Detail Config SSOT & Table Hooks Contracts
  it('shares detailsActions SSOT with module config', () => {
    expect(RECORD_ATTENDANCE_DETAILS_ACTIONS).toBe(RECORD_ATTENDANCE_CONFIG.detailsActions);
    expect(recordAttendanceDetailConfig.actions).toBe(RECORD_ATTENDANCE_CONFIG.detailsActions);
  });

  it('returns only { columns } from table config hooks (Actions Inheritance Protocol)', () => {
    let mainResult;
    let detailResult;
    let punchResult;
    function Harness() {
      mainResult = useAttendanceRecordTableConfig();
      detailResult = useDetailedAttendanceTableConfig({});
      punchResult = usePunchTimesTableConfig();
      return null;
    }
    renderToStaticMarkup(<Harness />);

    expect(Object.keys(mainResult)).toEqual(['columns']);
    expect(mainResult.columns.map((c) => c.key)).toEqual([
      'employee_name',
      'employee_department',
      'check_in_time',
      'check_out_time',
      'workhours',
      'overtime_hours',
      'status',
      'display_notes',
    ]);
    expect(Object.keys(detailResult)).toEqual(['columns']);
    expect(Object.keys(punchResult)).toEqual(['columns']);

    // Verify workhours rounding carry (1.999 -> "2 hours", not "1 hour 60 mins"), dark-mode tokens, and safeHref
    const hoursCol = mainResult.columns.find((c) => c.key === 'workhours');
    const hoursHtml = renderToStaticMarkup(hoursCol.render(1.999));
    expect(hoursHtml).toContain('2 hours');
    expect(hoursHtml).not.toContain('60 mins');

    const empCol = mainResult.columns.find((c) => c.key === 'employee_name');
    const empHtml = renderToStaticMarkup(empCol.render(null, { employee_name: 'Bob', employee: 'E-1' }));
    expect(empHtml).toContain('text-body');
    expect(empHtml).not.toContain('text-dark');

    const statusCol = mainResult.columns.find((c) => c.key === 'status');
    const statusHtml = renderToStaticMarkup(
      statusCol.render('present', {
        leave_details: { applied_for_leave: true, link: 'javascript:alert(1)' },
        regularization_details: { applied_for_regularization: true, link: '/attendance/employee-regularization/5' },
      })
    );
    expect(statusHtml).not.toContain('javascript:');
    expect(statusHtml).toContain('/attendance/employee-regularization/5');

    const punchTimeHtml = renderToStaticMarkup(punchResult.columns[0].render('09:00 AM'));
    expect(punchTimeHtml).toContain('text-body');
    expect(punchTimeHtml).not.toContain('text-dark');

    const detailHoursCol = detailResult.columns.find((c) => c.key === 'total_worked_hours');
    const detailHoursHtml = renderToStaticMarkup(detailHoursCol.render(null, { total_worked_hours: 0.5 }));
    expect(detailHoursHtml).toContain('30m');
    expect(detailHoursHtml).toContain('text-body');
    expect(detailHoursHtml).not.toContain('text-dark');
  });

  // 5. Punch Parsing, Direction Resolution, and Accessible Modal Controls
  it('parses BioTime notes without fabricating IN/OUT from untyped punch order', () => {
    const duplicateIns = parseBioTimeNotes(
      '2 punch(es) (2 in, 0 out). All punches: 09 Mar 09:00:00 AM, 09 Mar 09:05:00 AM'
    );
    expect(duplicateIns.isBioTime).toBe(true);
    expect(duplicateIns.totalPunches).toBe(2);
    expect(duplicateIns.firstCheckIn).toBeNull();
    expect(duplicateIns.lastCheckOut).toBeNull();
    expect(duplicateIns.punches).toEqual(['09 Mar 09:00:00 AM', '09 Mar 09:05:00 AM']);

    const explicitInOnly = parseBioTimeNotes(
      "Total punches: 2, IN: 09:00:00 AM, All punches: ['09:00:00 AM', '09:05:00 AM']"
    );
    expect(explicitInOnly.firstCheckIn).toBe('09:00:00 AM');
    expect(explicitInOnly.lastCheckOut).toBeNull();

    const explicitBoth = parseBioTimeNotes(
      "Total punches: 2, IN: 09:00:00 AM, OUT: 06:00:00 PM, All punches: ['09:00:00 AM', '06:00:00 PM']"
    );
    expect(explicitBoth.firstCheckIn).toBe('09:00:00 AM');
    expect(explicitBoth.lastCheckOut).toBe('06:00:00 PM');

    expect(resolvePunchDirection('Check In')).toBe('IN');
    expect(resolvePunchDirection('IN')).toBe('IN');
    expect(resolvePunchDirection('check_in')).toBe('IN');
    expect(resolvePunchDirection('Check Out')).toBe('OUT');
    expect(resolvePunchDirection('OUT')).toBe('OUT');
    expect(resolvePunchDirection('check-out')).toBe('OUT');
    expect(resolvePunchDirection('')).toBeNull();
    expect(resolvePunchDirection(null)).toBeNull();
    expect(resolvePunchDirection('Unknown')).toBeNull();

    const structuredView = buildPunchView(
      {
        first_check_in: '09:00:00 AM',
        last_check_out: null,
        punches: [
          { sequence: 1, time: '09:00:00 AM', punch_state: 'Check In' },
          { sequence: 2, time: '09:05:00 AM', punch_state: 'Check In' },
        ],
      },
      ''
    );
    expect(structuredView.punches.map((p) => resolvePunchDirection(p.state))).toEqual([
      'IN',
      'IN',
    ]);
    expect(structuredView.lastCheckOut).toBeNull();
  });

  it('renders native accessible button options in ReportSelectionModal and CompanyReportSelectionModal', () => {
    const prevActEnv = globalThis.IS_REACT_ACT_ENVIRONMENT;
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    const container1 = document.createElement('div');
    const container2 = document.createElement('div');
    const root1 = createRoot(container1);
    const root2 = createRoot(container2);
    try {
      const onSelectEmp = vi.fn();
      document.body.appendChild(container1);
      act(() => {
        root1.render(
          <ReportSelectionModal
            show={true}
            onHide={() => {}}
            selectedEmployeeForReport="EMP-1"
            employeeData={[{ employee: 'EMP-1', employee_name: 'Alice' }]}
            selectedDate="2026-10-15"
            onSelectReportType={onSelectEmp}
          />
        );
      });
      const empButtons = Array.from(document.body.querySelectorAll('button.card[type="button"]'));
      expect(empButtons).toHaveLength(4);
      expect(empButtons.map((b) => b.textContent)).toEqual(
        expect.arrayContaining([
          expect.stringContaining('Daily Report'),
          expect.stringContaining('Weekly Report'),
          expect.stringContaining('Monthly Report'),
          expect.stringContaining('Custom Range'),
        ])
      );
      act(() => {
        empButtons[0].click();
      });
      expect(onSelectEmp).toHaveBeenCalledWith('daily', '2026-10-15');
      act(() => {
        root1.unmount();
      });
      container1.remove();

      const onSelectCompany = vi.fn();
      document.body.appendChild(container2);
      act(() => {
        root2.render(
          <CompanyReportSelectionModal
            show={true}
            onHide={() => {}}
            selectedCompany="2"
            companies={[{ id: 2, name: 'TCL' }]}
            selectedDate="2026-10-15"
            onSelectReportType={onSelectCompany}
          />
        );
      });
      const companyButtons = Array.from(document.body.querySelectorAll('button.card[type="button"]'));
      expect(companyButtons).toHaveLength(4);
      act(() => {
        companyButtons[1].click();
      });
      expect(onSelectCompany).toHaveBeenCalledWith('summarized', '2026-10-15');
      act(() => {
        root2.unmount();
      });
      container2.remove();
    } finally {
      globalThis.IS_REACT_ACT_ENVIRONMENT = prevActEnv;
      container1.remove();
      container2.remove();
    }
  });

  // 6. Component Exports Contract
  it('exports valid React page, banner, and modal components', () => {
    expect(typeof AttendanceRecordPage).toBe('function');
    expect(typeof IngestHealthBanner).toBe('function');
    expect(typeof SyncModal).toBe('function');
    expect(typeof LockModal).toBe('function');
    expect(typeof NotesModal).toBe('function');
    expect(typeof ReportSelectionModal).toBe('function');
    expect(typeof EmployeeReportModal).toBe('function');
    expect(typeof CompanyReportSelectionModal).toBe('function');
    expect(typeof CompanyExportModal).toBe('function');
    expect(typeof CustomRangeExportModal).toBe('function');
  });

  // 7. Remaining Leave Balance Tracking
  it('computes live remaining leave balances across drafts from employee_eligible_leave_policies', () => {
    const policies = [
      { id: 1, leave_type: 'Casual Leave', available_leave_days: 5 },
      { id: 4, leave_type: 'Earned Leave', available_leave_days: 17 },
      { id: 2, leave_type: 'Medical Leave', available_leave_days: 0 },
    ];
    const records = [
      { date: '2026-12-10', raw_status: 'absent', leave_id: null },
      { date: '2026-12-17', raw_status: 'absent', leave_id: null },
      { date: '2026-12-20', raw_status: 'on_leave', leave_id: 2 },
    ];
    const drafts = {
      '2026-12-10': { status: 'on_leave', leave_id: '1' },
      '2026-12-17': { status: 'on_leave', leave_id: '1' },
      // Changing 2026-12-20 away from Medical Leave frees 1 day
      '2026-12-20': { status: 'present', leave_id: '' },
    };

    const { byKey } = computeRemainingLeaveBalances(records, drafts, policies);
    expect(byKey.get('1').remaining).toBe(3); // 5 - 2
    expect(byKey.get('4').remaining).toBe(17); // untouched
    expect(byKey.get('2').remaining).toBe(1); // 0 + 1 released
  });
});
