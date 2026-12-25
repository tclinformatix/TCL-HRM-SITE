import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import React from 'react';
import { http } from '@/utils/httpClient';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';

import { OVERTIME_RECORD_CONFIG } from '../config/module.config';
import {
  overtimeRecordDetailConfig,
  OVERTIME_RECORD_DETAILS_ACTIONS,
} from '../config/detail.config';
import {
  createOvertimeRecordSchema,
  editOvertimeRecordSchema,
  buildOvertimeRecordPayload,
  overtimeApprovalSchema,
} from '../config/form.config';
import { overtimeRecordApi } from '../utils/overtimeRecordApi';
import { useOvertimeRecordTableConfig } from '../hooks/useOvertimeRecordTableConfig';
import CreateEditOvertimeRecordModal from '../modals/CreateEditOvertimeRecordModal';
import OvertimeApprovalModal from '../modals/OvertimeApprovalModal';
import OvertimeRecordTab from '../OvertimeRecordTab';
import OvertimeRecordDetailsPage from '../[id]/page';

describe('Overtime Record Module Contracts (Archetype A Tab + Details)', () => {
  // 1. Validate Module Config
  testModuleConfig(OVERTIME_RECORD_CONFIG);

  it('registers overtime-record metadata, filters, fallbackUrl, and conditional list actions', () => {
    expect(OVERTIME_RECORD_CONFIG.featureName).toBe('overtime-record');
    expect(OVERTIME_RECORD_CONFIG.basePath).toBe('/attendance/overtime-record');
    expect(OVERTIME_RECORD_CONFIG.detailsFallbackUrl).toBe(
      '/attendance/overtime?tab=overtime-record'
    );
    expect(OVERTIME_RECORD_CONFIG.apiBasePath).toBe('/api/service_attendance/overtime-record');
    expect(OVERTIME_RECORD_CONFIG.filterKeys).toEqual([
      'overtime_type',
      'employee',
      'overtime_status',
    ]);
    expect(OVERTIME_RECORD_CONFIG.guideId).toBe('overtime.record');
    expect(OVERTIME_RECORD_CONFIG.formGuideId).toBe('overtime.record.form');
    expect(OVERTIME_RECORD_CONFIG.hasDetailsPage).toBe(true);

    const editAction = OVERTIME_RECORD_CONFIG.listActions.find(
      (a) => typeof a === 'object' && a.key === 'edit'
    );
    const deleteAction = OVERTIME_RECORD_CONFIG.listActions.find(
      (a) => typeof a === 'object' && a.key === 'delete'
    );
    expect(editAction.visibleWhen({ status: 'PENDING', can_update: true })).toBe(true);
    expect(editAction.visibleWhen({ status: 'PAID', can_update: false })).toBe(false);
    expect(editAction.visibleWhen({ status: 'PAID' })).toBe(false);
    expect(deleteAction.visibleWhen({ status: 'PENDING' })).toBe(true);
    expect(deleteAction.visibleWhen({ status: 'APPROVED' })).toBe(false);
  });

  // 2. Validate Standard CRUD API Contract
  testCrudApi(overtimeRecordApi, {
    basePath: OVERTIME_RECORD_CONFIG.apiBasePath,
    methods: ['get', 'getById', 'create', 'update'],
  });

  describe('Overtime Record Domain API Endpoints', () => {
    beforeEach(() => {
      vi.restoreAllMocks();
    });

    it('calls /utils/ with normalized company_id param', async () => {
      const spy = vi.spyOn(http, 'get').mockResolvedValueOnce({ companies: [] });
      await overtimeRecordApi.getUtils({ companyId: 7, overtime_type: 'true' });
      expect(spy).toHaveBeenCalledWith(
        '/api/service_attendance/overtime-record/utils/',
        { params: { company_id: 7, overtime_type: 'true' } }
      );
    });

    it('calls /fetch-all/ with filter query params', async () => {
      const spy = vi.spyOn(http, 'get').mockResolvedValueOnce({ results: [], count: 0 });
      await overtimeRecordApi.get({
        companyId: 7,
        overtime_type_id: 3,
        employee_id: 42,
        status: 'PENDING',
        page: 1,
        pageSize: 20,
      });
      expect(spy).toHaveBeenCalledWith(
        '/api/service_attendance/overtime-record/fetch-all/',
        {
          params: {
            company_id: 7,
            overtime_type_id: 3,
            employee_id: 42,
            status: 'PENDING',
            page: 1,
            page_size: 20,
          },
        }
      );
    });

    it('calls singular /detail/ endpoint and normalizes can_update to can_edit', async () => {
      const spy = vi.spyOn(http, 'get').mockResolvedValueOnce({
        id: 19,
        status: 'PENDING',
        can_update: true,
        can_delete: true,
        can_approve: true,
      });
      const res = await overtimeRecordApi.getById(19);
      expect(spy).toHaveBeenCalledWith(
        '/api/service_attendance/overtime-record/19/detail/',
        { params: {} }
      );
      expect(res.can_edit).toBe(true);
      expect(res.can_delete).toBe(true);

      // Falls back consistently with listActions when backend omits explicit capability flags
      vi.spyOn(http, 'get').mockResolvedValueOnce({ id: 20, status: 'PENDING' });
      const pendingFallback = await overtimeRecordApi.getById(20);
      expect(pendingFallback.can_edit).toBe(true);
      expect(pendingFallback.can_delete).toBe(true);

      vi.spyOn(http, 'get').mockResolvedValueOnce({ id: 21, status: 'PAID' });
      const paidFallback = await overtimeRecordApi.getById(21);
      expect(paidFallback.can_edit).toBe(false);
      expect(paidFallback.can_delete).toBe(false);
    });

    it('calls /delete/ with DELETE and /history/ + /model-history/ for audit trails', async () => {
      const delSpy = vi.spyOn(http, 'delete').mockResolvedValueOnce(null);
      await overtimeRecordApi.delete(19);
      expect(delSpy).toHaveBeenCalledWith('/api/service_attendance/overtime-record/19/delete/');

      const getSpy = vi.spyOn(http, 'get').mockResolvedValue([]);
      await overtimeRecordApi.getHistory(19);
      expect(getSpy).toHaveBeenCalledWith('/api/service_attendance/overtime-record/19/history/');
      await overtimeRecordApi.getHistory();
      expect(getSpy).toHaveBeenCalledWith('/api/service_attendance/overtime-record/model-history/');
      await overtimeRecordApi.getModelHistory();
      expect(getSpy).toHaveBeenCalledWith('/api/service_attendance/overtime-record/model-history/');
    });

    it('calls PATCH /:id/approve/ with status and remarks for Approve / Reject', async () => {
      const spy = vi.spyOn(http, 'patch').mockResolvedValueOnce({ status: 'REJECTED' });
      await overtimeRecordApi.approveReject(19, 'REJECTED', 'Duplicate claim');
      expect(spy).toHaveBeenCalledWith(
        '/api/service_attendance/overtime-record/19/approve/',
        { status: 'REJECTED', remarks: 'Duplicate claim' }
      );
    });
  });

  // 3. Validate Zod Schemas & Payload Builder
  testZodSchema(createOvertimeRecordSchema, {
    validPayload: {
      company: '1',
      employee: '42',
      overtime_type: '3',
      pay_period: '12',
      overtime_date: '2026-10-15',
      hours_worked: 2.5,
      hourly_rate: 500,
    },
    invalidCases: [
      {
        description: 'missing employee',
        payload: {
          employee: '',
          overtime_type: '3',
          pay_period: '12',
          overtime_date: '2026-10-15',
          hours_worked: 2.5,
          hourly_rate: 500,
        },
        expectedPath: 'employee',
      },
      {
        description: 'hours worked above 24',
        payload: {
          employee: '42',
          overtime_type: '3',
          pay_period: '12',
          overtime_date: '2026-10-15',
          hours_worked: 25,
          hourly_rate: 500,
        },
        expectedPath: 'hours_worked',
      },
      {
        description: 'negative hourly rate',
        payload: {
          employee: '42',
          overtime_type: '3',
          pay_period: '12',
          overtime_date: '2026-10-15',
          hours_worked: 2,
          hourly_rate: -10,
        },
        expectedPath: 'hourly_rate',
      },
      {
        description: 'missing pay period',
        payload: {
          employee: '42',
          overtime_type: '3',
          pay_period: '',
          overtime_date: '2026-10-15',
          hours_worked: 2,
          hourly_rate: 0,
        },
        expectedPath: 'pay_period',
      },
      {
        description: 'blank hourly rate string (must not coerce to 0)',
        payload: {
          employee: '42',
          overtime_type: '3',
          pay_period: '12',
          overtime_date: '2026-10-15',
          hours_worked: 2,
          hourly_rate: '',
        },
        expectedPath: 'hourly_rate',
      },
      {
        description: 'blank hours worked string',
        payload: {
          employee: '42',
          overtime_type: '3',
          pay_period: '12',
          overtime_date: '2026-10-15',
          hours_worked: '',
          hourly_rate: 100,
        },
        expectedPath: 'hours_worked',
      },
    ],
  });

  it('rejects blank hourly_rate with clear Zod v4 message while still allowing explicit 0', () => {
    const blankRate = createOvertimeRecordSchema.safeParse({
      employee: '42',
      overtime_type: '3',
      pay_period: '12',
      overtime_date: '2026-10-15',
      hours_worked: '2',
      hourly_rate: '',
    });
    expect(blankRate.success).toBe(false);
    expect(blankRate.error.issues[0].message).toBe('Hourly rate is required');

    const zeroRate = createOvertimeRecordSchema.safeParse({
      employee: '42',
      overtime_type: '3',
      pay_period: '12',
      overtime_date: '2026-10-15',
      hours_worked: '2',
      hourly_rate: '0',
    });
    expect(zeroRate.success).toBe(true);
    expect(zeroRate.data.hourly_rate).toBe(0);
  });

  it('allows zero hourly rate and enforces mandatory remarks on REJECTED approval only', () => {
    const parsedEdit = editOvertimeRecordSchema.parse({
      employee: '42',
      overtime_type: '3',
      pay_period: '12',
      overtime_date: '2026-10-15',
      hours_worked: '3.5',
      hourly_rate: '0',
    });
    expect(buildOvertimeRecordPayload(parsedEdit)).toEqual({
      employee: '42',
      overtime_type: 3,
      pay_period: 12,
      overtime_date: '2026-10-15',
      hours_worked: 3.5,
      hourly_rate: 0,
    });

    expect(
      overtimeApprovalSchema.safeParse({ status: 'APPROVED', remarks: '' }).success
    ).toBe(true);
    const rejectedWithoutRemarks = overtimeApprovalSchema.safeParse({
      status: 'REJECTED',
      remarks: '   ',
    });
    expect(rejectedWithoutRemarks.success).toBe(false);
    expect(rejectedWithoutRemarks.error.issues[0].path).toEqual(['remarks']);
    expect(
      overtimeApprovalSchema.safeParse({ status: 'REJECTED', remarks: 'Hours mismatch' }).success
    ).toBe(true);
  });

  // 4. Detail Config SSOT & Table Hook Contract
  it('shares detailsActions SSOT and preserves detail guide anchors + tab fallbackUrl', () => {
    expect(OVERTIME_RECORD_DETAILS_ACTIONS).toBe(OVERTIME_RECORD_CONFIG.detailsActions);
    expect(overtimeRecordDetailConfig.actions).toBe(OVERTIME_RECORD_CONFIG.detailsActions);
    expect(overtimeRecordDetailConfig.guideId).toBe('overtime/detail');
    expect(overtimeRecordDetailConfig.editGuideId).toBe('overtime.record.form');
    expect(overtimeRecordDetailConfig.fallbackUrl).toBe(
      '/attendance/overtime?tab=overtime-record'
    );
    expect(overtimeRecordDetailConfig.sections.map((s) => s.guideAnchor)).toEqual([
      'overtime/detail.employee',
      'overtime/detail.overtime_details',
      'overtime/detail.action_log',
    ]);
  });

  it('returns only { columns } from useOvertimeRecordTableConfig and preserves company_id + dark-mode tokens', () => {
    let result;
    function Harness() {
      result = useOvertimeRecordTableConfig({
        basePath: OVERTIME_RECORD_CONFIG.basePath,
        companyId: '9',
      });
      return null;
    }
    renderToStaticMarkup(<Harness />);

    expect(Object.keys(result)).toEqual(['columns']);
    expect(result.columns.map((c) => c.key)).toEqual([
      'employee_name',
      'overtime_type_name',
      'pay_period_name',
      'overtime_date',
      'hours_worked',
      'total_amount',
      'status',
    ]);

    const empHtml = renderToStaticMarkup(
      result.columns[0].render(null, {
        id: 77,
        employee_name: 'Alice Rahman',
        employee_id_display: 'TCL077',
      })
    );
    expect(empHtml).toContain('/attendance/overtime-record/77?company_id=9');
    expect(empHtml).toContain('text-body');
    expect(empHtml).not.toContain('text-dark');
  });

  // 5. Component Exports Contract
  it('exports valid React tab, details page, and modal components', () => {
    expect(typeof OvertimeRecordTab).toBe('function');
    expect(typeof OvertimeRecordDetailsPage).toBe('function');
    expect(typeof CreateEditOvertimeRecordModal).toBe('function');
    expect(typeof OvertimeApprovalModal).toBe('function');
  });
});
