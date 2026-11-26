import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import React from 'react';
import { http } from '@/utils/httpClient';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';

import { MANUAL_ATTENDANCE_CONFIG } from '../config/module.config';
import {
  manualAttendanceDetailConfig,
  MANUAL_ATTENDANCE_DETAILS_ACTIONS,
} from '../config/detail.config';
import {
  bulkManualAttendanceSchema,
  buildBulkManualAttendancePayload,
  buildInlineCreatePayload,
  buildInlineUpdatePayload,
  bumpCheckOutIfSameAsCheckIn,
  formatTimeForApi,
  parseTimeHHmm,
  isInlineEditDirty,
} from '../config/form.config';
import {
  manualAttendanceApi,
  manualAttendanceBulkApi,
  mapManualAttendanceResponse,
  formatManualAttendanceError,
} from '../utils/manualAttendanceApi';
import { useManualAttendanceTableConfig } from '../hooks/useManualAttendanceTableConfig';
import CreateManualAttendanceModal from '../modals/CreateManualAttendanceModal';
import BulkAttendanceResultModal from '../modals/BulkAttendanceResultModal';
import ManualAttendancePage from '../page';

describe('Manual Attendance Module Contracts (Archetype A)', () => {
  // 1. Validate Module Config
  testModuleConfig(MANUAL_ATTENDANCE_CONFIG);

  it('registers manual-attendance metadata, filters, and guidance config cleanly', () => {
    expect(MANUAL_ATTENDANCE_CONFIG.featureName).toBe('manual-attendance');
    expect(MANUAL_ATTENDANCE_CONFIG.apiBasePath).toBe('/api/service_attendance/manual-attendance');
    expect(MANUAL_ATTENDANCE_CONFIG.filterKeys).toEqual([
      'attendance_date',
      'location',
      'department',
      'employee',
      'status',
    ]);
    expect(MANUAL_ATTENDANCE_CONFIG.guideId).toBe('manual-attendance');
    expect(MANUAL_ATTENDANCE_CONFIG.hasDetailsPage).toBe(false);
    expect(MANUAL_ATTENDANCE_CONFIG.alwaysDrawer).toBe(true);
    expect(MANUAL_ATTENDANCE_CONFIG.bulkUpload).toBe('bulk-upload');
    expect(MANUAL_ATTENDANCE_CONFIG.listPermissions).toEqual(
      expect.arrayContaining([
        'view',
        'create',
        'update',
        'audit-view',
        'audit-view-model',
        'bulk-upload',
      ])
    );
    expect(MANUAL_ATTENDANCE_CONFIG.listPermissions).not.toContain('bulk-upload-excel');
  });

  // 2. Validate Standard CRUD API Contract (update uses body-keyed PATCH /update/, tested below)
  testCrudApi(manualAttendanceApi, {
    basePath: MANUAL_ATTENDANCE_CONFIG.apiBasePath,
    methods: ['create'],
  });

  describe('Manual Attendance Domain API Endpoints & Mappers', () => {
    beforeEach(() => {
      vi.restoreAllMocks();
    });

    it('calls /utils/ with normalized query params', async () => {
      const spy = vi.spyOn(http, 'get').mockResolvedValueOnce({ companies: [] });
      await manualAttendanceApi.getUtils({ companyId: 2, workshift: 'true' });
      expect(spy).toHaveBeenCalledWith('/api/service_attendance/manual-attendance/utils/', {
        params: { company_id: 2, workshift: 'true' },
      });
    });

    it('calls /list-employees/ and maps nested paginated_data into DRF list shape', async () => {
      const spy = vi.spyOn(http, 'get').mockResolvedValueOnce({
        company: { name: 'TCL' },
        location: { name: 'HQ' },
        paginated_data: {
          count: 1,
          total_pages: 1,
          current_page: 1,
          previous: null,
          next: null,
          results: [
            {
              employee_id: 'EMP-001',
              full_name: 'Alice Rahman',
              designation: { title: 'Engineer' },
              department: { name: 'Engineering' },
              location: { name: 'Dhaka' },
              is_holiday: false,
              attendance_record: {
                id: 77,
                status: 'present',
                check_in_time: '09:00:00',
                check_out_time: '18:00:00',
                check_in_location: 'HQ',
                check_out_location: 'HQ',
                workhours: 9,
                overtime_hours: 1,
                manually_attendance_notes: 'Field visit',
                is_locked: false,
              },
            },
          ],
        },
      });

      const res = await manualAttendanceApi.get({
        company_id: 2,
        date: '2026-10-05',
        page: 1,
        page_size: 20,
        search: 'ignored-client-side',
      });

      expect(spy).toHaveBeenCalledWith(
        '/api/service_attendance/manual-attendance/list-employees/',
        {
          params: { company_id: 2, date: '2026-10-05', page: 1, page_size: 20 },
        }
      );
      expect(res.count).toBe(1);
      expect(res.results[0]).toMatchObject({
        id: 77,
        date: '2026-10-05',
        employee_id: 'EMP-001',
        employee_name: 'Alice Rahman',
        status: 'present',
        check_in_time: '09:00',
        check_out_time: '18:00',
        existing_record: true,
        is_locked: false,
      });
    });

    it('defaults missing attendance record to holiday or absent cleanly', () => {
      const mapped = mapManualAttendanceResponse(
        {
          paginated_data: {
            count: 2,
            results: [
              { employee_id: 'E1', full_name: 'One', is_holiday: true, attendance_record: null },
              { employee_id: 'E2', full_name: 'Two', is_holiday: false, attendance_record: null },
            ],
          },
        },
        '2026-10-05'
      );
      expect(mapped.results[0].status).toBe('holiday');
      expect(mapped.results[0].existing_record).toBe(false);
      expect(mapped.results[1].status).toBe('absent');
    });

    it('calls /update/ and /bulk-update/ with PATCH, /history/ + /model-history/ with GET, and exports bulk upload API', async () => {
      const patchSpy = vi.spyOn(http, 'patch').mockResolvedValue({ summary: {} });
      const getSpy = vi.spyOn(http, 'get').mockResolvedValue([]);

      await manualAttendanceApi.update({ employee_id: 'E1', date: '2026-10-05', status: 'present' });
      expect(patchSpy).toHaveBeenCalledWith(
        '/api/service_attendance/manual-attendance/update/',
        { employee_id: 'E1', date: '2026-10-05', status: 'present' }
      );

      await manualAttendanceApi.bulkUpdate({ employee_ids: ['E1'], status: 'present' });
      expect(patchSpy).toHaveBeenCalledWith(
        '/api/service_attendance/manual-attendance/bulk-update/',
        { employee_ids: ['E1'], status: 'present' }
      );

      await manualAttendanceApi.getHistory(77);
      expect(getSpy).toHaveBeenCalledWith('/api/service_attendance/manual-attendance/77/history/');

      await manualAttendanceApi.getModelHistory();
      expect(getSpy).toHaveBeenCalledWith(
        '/api/service_attendance/manual-attendance/model-history/'
      );

      expect(typeof manualAttendanceBulkApi.upload).toBe('function');
    });

    it('unwraps DRF non_field_errors ErrorDetail strings cleanly', () => {
      const msg = formatManualAttendanceError({
        message: "{'non_field_errors': [ErrorDetail(string='Attendance is Locked.', code='invalid')]}",
      });
      expect(msg).toBe('Attendance is Locked.');
    });
  });

  // 3. Validate Zod Schema & Payload Builders
  testZodSchema(bulkManualAttendanceSchema, {
    validPayload: {
      company: '1',
      start_date: '2026-10-01',
      end_date: '2026-10-05',
      employee_ids: ['EMP-001'],
      status: 'present',
      check_in_time: '09:00',
      check_out_time: '18:00',
      check_in_location: 'Manual Entry',
      check_out_location: 'Manual Entry',
      manually_attendance_notes: 'Device offline',
    },
    invalidCases: [
      {
        description: 'no employees selected',
        payload: {
          company: '1',
          start_date: '2026-10-01',
          end_date: '2026-10-05',
          employee_ids: [],
          status: 'present',
          check_in_time: '09:00',
          check_out_time: '18:00',
        },
        expectedPath: 'employee_ids',
      },
      {
        description: 'end_date before start_date',
        payload: {
          company: '1',
          start_date: '2026-10-10',
          end_date: '2026-10-05',
          employee_ids: ['EMP-001'],
          status: 'absent',
        },
        expectedPath: 'end_date',
      },
      {
        description: 'missing leave_id when status is on_leave',
        payload: {
          company: '1',
          start_date: '2026-10-01',
          end_date: '2026-10-01',
          employee_ids: ['EMP-001'],
          status: 'on_leave',
          leave_id: '',
        },
        expectedPath: 'leave_id',
      },
      {
        description: 'missing check_in_time when status is present',
        payload: {
          company: '1',
          start_date: '2026-10-01',
          end_date: '2026-10-01',
          employee_ids: ['EMP-001'],
          status: 'present',
          check_in_time: '',
          check_out_time: '18:00',
        },
        expectedPath: 'check_in_time',
      },
      {
        description: 'check_out_time earlier than or equal to check_in_time',
        payload: {
          company: '1',
          start_date: '2026-10-01',
          end_date: '2026-10-01',
          employee_ids: ['EMP-001'],
          status: 'present',
          check_in_time: '18:00',
          check_out_time: '09:00',
        },
        expectedPath: 'check_out_time',
      },
      {
        description: 'future start_date rejected',
        payload: {
          company: '1',
          start_date: '2099-12-31',
          end_date: '2099-12-31',
          employee_ids: ['EMP-001'],
          status: 'absent',
        },
        expectedPath: 'start_date',
      },
    ],
  });

  it('bumps identical check-in/out by 1 min (except 23:59) and builds exact API payloads', () => {
    expect(bumpCheckOutIfSameAsCheckIn('09:00', '09:00')).toBe('09:01');
    expect(bumpCheckOutIfSameAsCheckIn('23:59', '23:59')).toBe('23:59');
    expect(bumpCheckOutIfSameAsCheckIn('09:00', '18:00')).toBe('18:00');
    expect(formatTimeForApi('09:00')).toBe('09:00:00');
    expect(parseTimeHHmm('9:5:00')).toBe('09:05');

    const bulkPayload = buildBulkManualAttendancePayload({
      employee_ids: ['EMP-1'],
      start_date: '2026-10-01',
      end_date: '2026-10-02',
      status: 'on_leave',
      leave_id: '3',
      check_in_time: '09:00',
      check_out_time: '18:00',
      manually_attendance_notes: 'Annual leave',
    });
    expect(bulkPayload).toEqual({
      employee_ids: ['EMP-1'],
      start_date: '2026-10-01',
      end_date: '2026-10-02',
      status: 'on_leave',
      check_in_time: null,
      check_out_time: null,
      check_in_location: null,
      check_out_location: null,
      remarks: 'Annual leave',
      leave_id: 3,
    });

    const createPayload = buildInlineCreatePayload(
      {
        status: 'present',
        check_in_time: '09:00',
        check_out_time: '18:00',
        check_in_location: 'HQ',
        check_out_location: 'HQ',
        manually_attendance_notes: 'Forgot punch',
      },
      { employee_id: 'EMP-1', date: '2026-10-05' },
      '4'
    );
    expect(createPayload.company_id).toBe(4);
    expect(createPayload.check_in_time).toBe('09:00:00');

    const updatePayload = buildInlineUpdatePayload(
      {
        status: 'present',
        check_in_time: '09:00',
        check_out_time: '18:00',
        manually_attendance_notes: 'Switched from leave',
      },
      { employee_id: 'EMP-1', date: '2026-10-05', status: 'on_leave', original_leave_id: 8 }
    );
    expect(updatePayload.old_leave_id).toBe(8);
    expect(updatePayload.new_leave_id).toBeUndefined();

    expect(
      isInlineEditDirty(
        { status: 'present', check_in_time: '09:00', check_out_time: '18:00', check_in_location: '', check_out_location: '', manually_attendance_notes: 'ok', leave_id: '' },
        { existing_record: true, status: 'present', check_in_time: '09:00', check_out_time: '18:00', check_in_location: '', check_out_location: '', manually_attendance_notes: 'ok', leave_id: '' }
      )
    ).toBe(false);
  });

  // 4. Detail Config & Table Hook Contracts
  it('shares detailsActions SSOT and returns only { columns } from table config hook', () => {
    expect(MANUAL_ATTENDANCE_DETAILS_ACTIONS).toBe(MANUAL_ATTENDANCE_CONFIG.detailsActions);
    expect(manualAttendanceDetailConfig.actions).toBe(MANUAL_ATTENDANCE_CONFIG.detailsActions);

    let result;
    function Harness() {
      result = useManualAttendanceTableConfig({ companyId: '1' });
      return null;
    }
    renderToStaticMarkup(<Harness />);

    expect(Object.keys(result)).toEqual(['columns']);
    expect(result.columns.map((c) => c.key)).toEqual([
      'employee',
      'designation_department',
      'status',
      'leave_type',
      'check_in_out',
      'location_in_out',
      'hours_overtime',
      'manually_attendance_notes',
    ]);

    const empCol = result.columns.find((c) => c.key === 'employee');
    const statusCol = result.columns.find((c) => c.key === 'status');
    const empHtml = renderToStaticMarkup(
      empCol.render(null, { employee_id: 'TCL100', employee_name: 'Jane Doe' })
    );
    expect(empHtml).toContain('text-body');
    expect(empHtml).not.toContain('text-dark');

    const unsafeLinkHtml = renderToStaticMarkup(
      statusCol.render(null, {
        id: 1,
        status: 'on_leave',
        applied_for_leave: true,
        leave_link: 'javascript:alert(1)',
      })
    );
    expect(unsafeLinkHtml).not.toContain('javascript:');
  });

  // 5. Component Exports Contract
  it('exports valid React page and modal components', () => {
    expect(typeof ManualAttendancePage).toBe('function');
    expect(typeof CreateManualAttendanceModal).toBe('function');
    expect(typeof BulkAttendanceResultModal).toBe('function');
  });
});
