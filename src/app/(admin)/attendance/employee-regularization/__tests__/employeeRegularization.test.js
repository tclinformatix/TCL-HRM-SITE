import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import React from 'react';
import { http } from '@/utils/httpClient';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';

import { EMPLOYEE_REGULARIZATION_CONFIG } from '../config/module.config';
import {
  employeeRegularizationDetailConfig,
  EMPLOYEE_REGULARIZATION_DETAILS_ACTIONS,
} from '../config/detail.config';
import {
  reviewRegularizationSchema,
  buildReviewRegularizationPayload,
  extractTimeValue,
} from '../config/form.config';
import { employeeRegularizationApi } from '../utils/employeeRegularizationApi';
import { useEmployeeRegularizationTableConfig } from '../hooks/useEmployeeRegularizationTableConfig';
import EditEmployeeRegularizationModal from '../modals/EditEmployeeRegularizationModal';
import EmployeeRegularizationPage from '../page';
import EmployeeRegularizationDetailsPage from '../[id]/page';

describe('Employee Regularization Module Contracts (Archetype A)', () => {
  // 1. Validate Module Config
  testModuleConfig(EMPLOYEE_REGULARIZATION_CONFIG);

  it('registers manager regularization metadata, filters, and guidance config cleanly', () => {
    expect(EMPLOYEE_REGULARIZATION_CONFIG.featureName).toBe('attendance-regularization');
    expect(EMPLOYEE_REGULARIZATION_CONFIG.apiBasePath).toBe(
      '/api/service_attendance/employee-regularization'
    );
    expect(EMPLOYEE_REGULARIZATION_CONFIG.filterKeys).toEqual([
      'requested_status',
      'status',
      'start_date',
      'end_date',
    ]);
    expect(EMPLOYEE_REGULARIZATION_CONFIG.guideId).toBe('attendance-regularization');
    expect(EMPLOYEE_REGULARIZATION_CONFIG.headerActions).toEqual(['modelHistory']);
    expect(EMPLOYEE_REGULARIZATION_CONFIG.listActions).toEqual(['view', 'history']);
    expect(EMPLOYEE_REGULARIZATION_CONFIG.detailsActions).toEqual(['edit', 'history']);
  });

  // 2. Validate Standard CRUD API Contract
  testCrudApi(employeeRegularizationApi, {
    basePath: EMPLOYEE_REGULARIZATION_CONFIG.apiBasePath,
    methods: ['get', 'getById', 'update'],
  });

  describe('Employee Regularization Domain API Endpoints', () => {
    beforeEach(() => {
      vi.restoreAllMocks();
    });

    it('calls /utils/ and normalizes choice maps cleanly', async () => {
      const spy = vi.spyOn(http, 'get').mockResolvedValueOnce({
        companies: [{ id: 1, name: 'TCL' }],
        attendance_choices: { present: 'Present', on_leave: 'On Leave' },
        status: { pending: 'Pending', approved: 'Approved' },
      });
      const res = await employeeRegularizationApi.getUtils({ companyId: 1, static: 'true' });
      expect(spy).toHaveBeenCalledWith(
        '/api/service_attendance/employee-regularization/utils/',
        { params: { company_id: 1, static: 'true' } }
      );
      expect(res.attendance_choices).toEqual([
        { value: 'present', label: 'Present' },
        { value: 'on_leave', label: 'On Leave' },
      ]);
      expect(res.status).toEqual([
        { value: 'pending', label: 'Pending' },
        { value: 'approved', label: 'Approved' },
      ]);
    });

    it('calls /fetch-all/ with search and normalized params', async () => {
      const spy = vi.spyOn(http, 'get').mockResolvedValueOnce({ results: [], count: 0 });
      await employeeRegularizationApi.get({
        companyId: 2,
        page: 1,
        pageSize: 10,
        search: 'EMP-001',
        status: 'pending',
      });
      expect(spy).toHaveBeenCalledWith(
        '/api/service_attendance/employee-regularization/fetch-all/',
        {
          params: {
            company_id: 2,
            page: 1,
            page_size: 10,
            search: 'EMP-001',
            status: 'pending',
          },
        }
      );
    });

    it('normalizes status and promotes can_hr_edit into can_edit on getById', async () => {
      vi.spyOn(http, 'get').mockResolvedValueOnce({
        id: 27,
        can_edit: false,
        can_hr_edit: true,
        regularization_details: { status: 'pending', date: '2026-10-02' },
      });
      const detail = await employeeRegularizationApi.getById(27);
      expect(detail.status).toBe('pending');
      expect(detail.can_edit).toBe(true);
      expect(detail.can_hr_edit).toBe(true);
    });

    it('calls /delete/ with DELETE and /history/ + /model-history/ with GET', async () => {
      const deleteSpy = vi.spyOn(http, 'delete').mockResolvedValueOnce(null);
      const getSpy = vi.spyOn(http, 'get').mockResolvedValue([]);

      await employeeRegularizationApi.delete(27);
      expect(deleteSpy).toHaveBeenCalledWith(
        '/api/service_attendance/employee-regularization/27/delete/'
      );

      await employeeRegularizationApi.getHistory(27);
      expect(getSpy).toHaveBeenCalledWith(
        '/api/service_attendance/employee-regularization/27/history/'
      );

      await employeeRegularizationApi.getModelHistory();
      expect(getSpy).toHaveBeenCalledWith(
        '/api/service_attendance/employee-regularization/model-history/',
        { params: {} }
      );
    });
  });

  // 3. Validate Review Zod Schema & Payload Builder
  testZodSchema(reviewRegularizationSchema, {
    validPayload: {
      approved_status: 'present',
      check_in_time: '09:05',
      check_out_time: '18:00',
      reviewer_comments: 'Verified with security log',
    },
    invalidCases: [
      {
        description: 'missing approved_status',
        payload: {
          approved_status: '',
          check_in_time: '09:00',
        },
        expectedPath: 'approved_status',
      },
      {
        description: 'missing leave_type when approving on_leave',
        payload: {
          approved_status: 'on_leave',
          leave_type: '',
        },
        expectedPath: 'leave_type',
      },
      {
        description: 'missing both times when approving non-leave status',
        payload: {
          approved_status: 'present',
          check_in_time: '',
          check_out_time: '',
        },
        expectedPath: 'check_in_time',
      },
    ],
  });

  it('builds exact review update payloads for present and on_leave decisions', () => {
    expect(extractTimeValue('2026-10-02 09:05:00')).toBe('09:05');
    expect(extractTimeValue('2026-10-02T09:05:00+06:00')).toBe('09:05');
    expect(extractTimeValue('2026-10-02T03:05:00Z')).toBe('09:05');
    expect(extractTimeValue('2026-10-02T18:00:00Z')).toBe('00:00');
    expect(extractTimeValue(null, '')).toBe('');

    const presentPayload = buildReviewRegularizationPayload(
      {
        approved_status: 'present',
        check_in_time: '09:05',
        check_out_time: '18:00',
        reviewer_comments: 'Approved after check',
      },
      '2026-10-02'
    );
    expect(presentPayload).toEqual({
      approved_status: 'present',
      leave_type: null,
      approved_check_in_time: '2026-10-02 09:05:00',
      approved_check_out_time: '2026-10-02 18:00:00',
      reviewer_comments: 'Approved after check',
    });

    const leavePayload = buildReviewRegularizationPayload(
      {
        approved_status: 'on_leave',
        leave_type: '2',
        reviewer_comments: 'Converted to sick leave',
      },
      '2026-10-02'
    );
    expect(leavePayload).toEqual({
      approved_status: 'on_leave',
      leave_type: '2',
      approved_check_in_time: null,
      approved_check_out_time: null,
      reviewer_comments: 'Converted to sick leave',
    });

    // Night-shift review times remain allowed per approver detail guidance
    const nightShift = reviewRegularizationSchema.safeParse({
      approved_status: 'present',
      check_in_time: '22:00',
      check_out_time: '06:00',
      reviewer_comments: 'Night shift verified',
    });
    expect(nightShift.success).toBe(true);
  });

  // 4. Detail Config & Table Hook Contracts
  it('shares detailsActions SSOT and preserves review guideId + section anchors', () => {
    expect(EMPLOYEE_REGULARIZATION_DETAILS_ACTIONS).toBe(
      EMPLOYEE_REGULARIZATION_CONFIG.detailsActions
    );
    expect(employeeRegularizationDetailConfig.actions).toBe(
      EMPLOYEE_REGULARIZATION_CONFIG.detailsActions
    );
    expect(employeeRegularizationDetailConfig.guideId).toBe(
      'attendance-regularization/detail'
    );
    expect(employeeRegularizationDetailConfig.editGuideId).toBe(
      'attendance-regularization/detail.review'
    );
    expect(employeeRegularizationDetailConfig.sections.map((s) => s.guideAnchor)).toEqual([
      'attendance-regularization/detail.employee_attendance',
      'attendance-regularization/detail.requested_changes',
      'attendance-regularization/detail.approval',
    ]);

    const approvalSection = employeeRegularizationDetailConfig.sections[2];
    const leaveField = approvalSection.fields.find((f) => f.label === 'Approved Leave Type');
    expect(leaveField).toBeDefined();
    expect(leaveField.hidden({ approval_details: { approved_requested_status: 'on_leave' } })).toBe(false);
    expect(leaveField.hidden({ approval_details: { approved_requested_status: 'present' } })).toBe(true);
    expect(
      leaveField.render(null, {
        approval_details: { leave_type: { leave_type: 'Casual Leave' } },
      })
    ).toBe('Casual Leave');
  });

  it('returns only { columns } from table config hook and preserves company_id + dark-mode tokens', () => {
    let result;
    function Harness() {
      result = useEmployeeRegularizationTableConfig({
        basePath: EMPLOYEE_REGULARIZATION_CONFIG.basePath,
        companyId: '7',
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
      id: 88,
      employee_details: { employee_full_name: 'John Smith', employee_id: 'TCL088' },
      attendance_details: { status: 'late' },
      regularization_details: {
        date: '2026-10-02',
        requested_status: 'present',
        requested_check_in_time: '2026-10-02 09:00:00',
        requested_check_out_time: '2026-10-02 18:00:00',
        status: 'pending',
      },
    };
    const empHtml = renderToStaticMarkup(result.columns[0].render(null, sampleRow));
    expect(empHtml).toContain('/attendance/employee-regularization/88?company_id=7');
    expect(empHtml).toContain('text-body');
    expect(empHtml).not.toContain('text-dark');
  });

  // 5. Component Exports Contract
  it('exports valid React page and modal components', () => {
    expect(typeof EmployeeRegularizationPage).toBe('function');
    expect(typeof EmployeeRegularizationDetailsPage).toBe('function');
    expect(typeof EditEmployeeRegularizationModal).toBe('function');
  });
});
