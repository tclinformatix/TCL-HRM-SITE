import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import React from 'react';
import { http } from '@/utils/httpClient';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';

import { MY_REGULARIZATION_REQUEST_CONFIG } from '../config/module.config';
import {
  myRegularizationRequestDetailConfig,
  MY_REGULARIZATION_REQUEST_DETAILS_ACTIONS,
} from '../config/detail.config';
import {
  createRegularizationRequestSchema,
  editRegularizationRequestSchema,
  buildCreateRegularizationPayload,
  buildEditRegularizationPayload,
  extractTimeValue,
} from '../config/form.config';
import { myRegularizationRequestApi } from '../utils/myRegularizationRequestApi';
import { useMyRegularizationRequestTableConfig } from '../hooks/useMyRegularizationRequestTableConfig';
import CreateMyRegularizationRequestModal from '../modals/CreateMyRegularizationRequestModal';
import EditMyRegularizationRequestModal from '../modals/EditMyRegularizationRequestModal';
import MyRegularizationRequestPage from '../page';
import MyRegularizationRequestDetailsPage from '../[id]/page';

describe('My Regularization Request Module Contracts (Archetype A)', () => {
  // 1. Validate Module Config
  testModuleConfig(MY_REGULARIZATION_REQUEST_CONFIG);

  it('registers self-service regularization metadata, filters, and guidance config cleanly', () => {
    expect(MY_REGULARIZATION_REQUEST_CONFIG.featureName).toBe(
      'attendance-regularization-request'
    );
    expect(MY_REGULARIZATION_REQUEST_CONFIG.apiBasePath).toBe(
      '/api/service_attendance/my-regularization-request'
    );
    expect(MY_REGULARIZATION_REQUEST_CONFIG.filterKeys).toEqual([
      'requested_status',
      'status',
      'start_date',
      'end_date',
    ]);
    expect(MY_REGULARIZATION_REQUEST_CONFIG.guideId).toBe(
      'attendance-regularization-request'
    );
    expect(MY_REGULARIZATION_REQUEST_CONFIG.hasDetailsPage).toBe(true);
    const deleteAction = MY_REGULARIZATION_REQUEST_CONFIG.listActions.find(
      (a) => typeof a === 'object' && a.key === 'delete'
    );
    expect(deleteAction).toBeDefined();
    expect(deleteAction.visibleWhen({ can_delete: true })).toBe(true);
    expect(deleteAction.visibleWhen({ can_delete: false })).toBe(false);
  });

  // 2. Validate Standard CRUD API Contract
  testCrudApi(myRegularizationRequestApi, {
    basePath: MY_REGULARIZATION_REQUEST_CONFIG.apiBasePath,
    methods: ['get', 'getById', 'create', 'update'],
  });

  describe('My Regularization Request Domain API Endpoints', () => {
    beforeEach(() => {
      vi.restoreAllMocks();
    });

    it('calls /utils/ and normalizes choice dictionaries into option arrays', async () => {
      const spy = vi.spyOn(http, 'get').mockResolvedValueOnce({
        companies: [{ id: 1, name: 'TCL' }],
        attendance_choices: { present: 'Present', late: 'Late' },
        status: { draft: 'Draft', pending: 'Pending' },
      });
      const res = await myRegularizationRequestApi.getUtils({ companyId: 1, static: 'true' });
      expect(spy).toHaveBeenCalledWith(
        '/api/service_attendance/my-regularization-request/utils/',
        { params: { company_id: 1, static: 'true' } }
      );
      expect(res.attendance_choices).toEqual([
        { value: 'present', label: 'Present' },
        { value: 'late', label: 'Late' },
      ]);
      expect(res.status).toEqual([
        { value: 'draft', label: 'Draft' },
        { value: 'pending', label: 'Pending' },
      ]);
    });

    it('calls /fetch-all/ for list queries with normalized params', async () => {
      const spy = vi.spyOn(http, 'get').mockResolvedValueOnce({ results: [], count: 0 });
      await myRegularizationRequestApi.get({
        companyId: 3,
        page: 1,
        pageSize: 10,
        requested_status: 'present',
        status: 'draft',
      });
      expect(spy).toHaveBeenCalledWith(
        '/api/service_attendance/my-regularization-request/fetch-all/',
        {
          params: {
            company_id: 3,
            page: 1,
            page_size: 10,
            requested_status: 'present',
            status: 'draft',
          },
        }
      );
    });

    it('normalizes nested regularization_details.status onto top-level detail record', async () => {
      vi.spyOn(http, 'get').mockResolvedValueOnce({
        id: 19,
        can_edit: true,
        can_delete: true,
        regularization_details: { status: 'draft', date: '2026-10-01' },
      });
      const detail = await myRegularizationRequestApi.getById(19);
      expect(detail.status).toBe('draft');
      expect(detail.can_edit).toBe(true);
    });

    it('calls /submit/ with PATCH and /delete/ with DELETE', async () => {
      const patchSpy = vi.spyOn(http, 'patch').mockResolvedValueOnce({ detail: 'Submitted' });
      const deleteSpy = vi.spyOn(http, 'delete').mockResolvedValueOnce(null);

      await myRegularizationRequestApi.submit(19);
      expect(patchSpy).toHaveBeenCalledWith(
        '/api/service_attendance/my-regularization-request/19/submit/'
      );

      await myRegularizationRequestApi.delete(19);
      expect(deleteSpy).toHaveBeenCalledWith(
        '/api/service_attendance/my-regularization-request/19/delete/'
      );
    });

    it('calls /fetch-attendance/ with company_id and date and guards missing args', async () => {
      await expect(myRegularizationRequestApi.fetchAttendance('', '2026-10-01')).rejects.toThrow(
        'company_id and date are required'
      );

      const spy = vi.spyOn(http, 'get').mockResolvedValueOnce({ id: 99, status: 'absent' });
      await myRegularizationRequestApi.fetchAttendance(5, '2026-10-01');
      expect(spy).toHaveBeenCalledWith(
        '/api/service_attendance/my-regularization-request/fetch-attendance/',
        { params: { company_id: 5, date: '2026-10-01' } }
      );
    });

    it('calls /history/ and /model-history/ for audit trails', async () => {
      const spy = vi.spyOn(http, 'get').mockResolvedValue([]);
      await myRegularizationRequestApi.getHistory(19);
      expect(spy).toHaveBeenCalledWith(
        '/api/service_attendance/my-regularization-request/19/history/'
      );
      await myRegularizationRequestApi.getHistory();
      expect(spy).toHaveBeenCalledWith(
        '/api/service_attendance/my-regularization-request/model-history/'
      );
      await myRegularizationRequestApi.getModelHistory();
      expect(spy).toHaveBeenCalledWith(
        '/api/service_attendance/my-regularization-request/model-history/'
      );
    });
  });

  // 3. Validate Zod Schema & Payload Builders
  testZodSchema(createRegularizationRequestSchema, {
    validPayload: {
      company: '1',
      date: '2026-10-01',
      requested_status: 'present',
      check_in_time: '09:00',
      check_out_time: '18:00',
      reason: 'Biometric device was offline',
    },
    invalidCases: [
      {
        description: 'missing reason',
        payload: {
          company: '1',
          date: '2026-10-01',
          requested_status: 'present',
          check_in_time: '09:00',
          reason: '   ',
        },
        expectedPath: 'reason',
      },
      {
        description: 'missing both check-in and check-out for non-leave status',
        payload: {
          company: '1',
          date: '2026-10-01',
          requested_status: 'present',
          check_in_time: '',
          check_out_time: '',
          reason: 'Missed punches',
        },
        expectedPath: 'check_in_time',
      },
      {
        description: 'missing leave_type when requested_status is on_leave',
        payload: {
          company: '1',
          date: '2026-10-01',
          requested_status: 'on_leave',
          leave_type: '',
          reason: 'Medical leave',
        },
        expectedPath: 'leave_type',
      },
      {
        description: 'check-out time earlier than or equal to check-in time',
        payload: {
          company: '1',
          date: '2026-10-01',
          requested_status: 'present',
          check_in_time: '18:00',
          check_out_time: '09:00',
          reason: 'Reversed times',
        },
        expectedPath: 'check_out_time',
      },
      {
        description: 'future attendance date',
        payload: {
          company: '1',
          date: '2099-01-01',
          requested_status: 'present',
          check_in_time: '09:00',
          check_out_time: '18:00',
          reason: 'Future day request',
        },
        expectedPath: 'date',
      },
    ],
  });

  it('extracts HH:mm times and builds exact create and edit backend payloads', () => {
    expect(extractTimeValue('2026-10-01 09:15:00')).toBe('09:15');
    expect(extractTimeValue('2026-10-01T18:30:00')).toBe('18:30');
    expect(extractTimeValue('2026-10-01T09:00:00+06:00')).toBe('09:00');
    expect(extractTimeValue('2026-10-01T03:00:00Z')).toBe('09:00');
    expect(extractTimeValue('2026-10-01T18:00:00Z')).toBe('00:00');
    expect(extractTimeValue('2026-10-01 09:30:00+06:00')).toBe('09:30');
    expect(extractTimeValue('08:45:00')).toBe('08:45');
    expect(extractTimeValue('', '09:00')).toBe('09:00');
    expect(extractTimeValue(null, '')).toBe('');

    const createPayload = buildCreateRegularizationPayload(
      {
        date: '2026-10-01',
        requested_status: 'present',
        check_in_time: '09:00',
        check_out_time: '18:00',
        reason: '  Forgot to punch  ',
      },
      55
    );
    expect(createPayload).toEqual({
      attendance_record_id: 55,
      date: '2026-10-01',
      reason: 'Forgot to punch',
      requested_status: 'present',
      requested_check_in_time: '2026-10-01 09:00:00',
      requested_check_out_time: '2026-10-01 18:00:00',
    });

    const editParsed = editRegularizationRequestSchema.parse({
      requested_status: 'on_leave',
      leave_type: '4',
      reason: 'Converted to casual leave',
    });
    expect(buildEditRegularizationPayload(editParsed, '2026-10-01')).toEqual({
      reason: 'Converted to casual leave',
      requested_status: 'on_leave',
      leave_type: '4',
      requested_check_in_time: null,
      requested_check_out_time: null,
    });

    const invalidEdit = editRegularizationRequestSchema.safeParse({
      requested_status: 'present',
      check_in_time: '10:00',
      check_out_time: '10:00',
      reason: 'Same time',
    });
    expect(invalidEdit.success).toBe(false);
    expect(invalidEdit.error.issues[0].path).toContain('check_out_time');
  });

  // 4. Detail Config & Table Hook Contracts
  it('shares detailsActions SSOT with module config and preserves all detail guide anchors', () => {
    expect(MY_REGULARIZATION_REQUEST_DETAILS_ACTIONS).toBe(
      MY_REGULARIZATION_REQUEST_CONFIG.detailsActions
    );
    expect(myRegularizationRequestDetailConfig.actions).toBe(
      MY_REGULARIZATION_REQUEST_CONFIG.detailsActions
    );
    expect(myRegularizationRequestDetailConfig.guideId).toBe(
      'attendance-regularization-request/detail'
    );
    expect(myRegularizationRequestDetailConfig.sections.map((s) => s.guideAnchor)).toEqual([
      'attendance-regularization-request/detail.employee_attendance',
      'attendance-regularization-request/detail.requested_changes',
      'attendance-regularization-request/detail.approval',
    ]);

    const approvalSection = myRegularizationRequestDetailConfig.sections[2];
    const leaveField = approvalSection.fields.find((f) => f.label === 'Approved Leave Type');
    expect(leaveField).toBeDefined();
    expect(leaveField.hidden({ approval_details: { approved_requested_status: 'on_leave' } })).toBe(false);
    expect(leaveField.hidden({ approval_details: { approved_requested_status: 'present' } })).toBe(true);
    expect(
      leaveField.render(null, {
        approval_details: { approved_leave_type: { leave_type: 'Sick Leave' } },
      })
    ).toBe('Sick Leave');
  });

  it('returns only { columns } from table config hook and preserves company_id + dark-mode tokens', () => {
    let result;
    function Harness() {
      result = useMyRegularizationRequestTableConfig({
        basePath: MY_REGULARIZATION_REQUEST_CONFIG.basePath,
        companyId: '5',
      });
      return null;
    }
    renderToStaticMarkup(<Harness />);

    expect(Object.keys(result)).toEqual(['columns']);
    expect(result.columns.map((c) => c.key)).toEqual([
      'employee',
      'date',
      'current_attendance',
      'requested_attendance',
      'created_at',
      'status',
    ]);

    const sampleRow = {
      id: 42,
      employee_details: { employee_full_name: 'Jane Doe', employee_id: 'TCL042' },
      attendance_details: { status: 'absent' },
      regularization_details: {
        date: '2026-10-01',
        requested_status: 'present',
        requested_check_in_time: '2026-10-01 09:00:00',
        requested_check_out_time: '2026-10-01 18:00:00',
        status: 'draft',
      },
    };
    const empHtml = renderToStaticMarkup(result.columns[0].render(null, sampleRow));
    expect(empHtml).toContain('/attendance/my-regularization-request/42?company_id=5');
    expect(empHtml).toContain('text-body');
    expect(empHtml).not.toContain('text-dark');
  });

  // 5. Component Exports Contract
  it('exports valid React page and modal components', () => {
    expect(typeof MyRegularizationRequestPage).toBe('function');
    expect(typeof MyRegularizationRequestDetailsPage).toBe('function');
    expect(typeof CreateMyRegularizationRequestModal).toBe('function');
    expect(typeof EditMyRegularizationRequestModal).toBe('function');
  });
});
