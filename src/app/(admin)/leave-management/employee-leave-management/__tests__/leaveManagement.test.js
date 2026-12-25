import { describe, it, expect, vi, beforeEach } from 'vitest';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { http } from '@/utils/httpClient';

import { EMPLOYEE_LEAVE_MANAGEMENT_CONFIG } from '../config/module.config';
import { leaveManagementApi } from '../utils/leaveManagementApi';
import { leaveRequestSchema, editLeaveRequestSchema } from '../config/form.config';
import { buildLeaveManagementColumns } from '../hooks/useLeaveManagementTableConfig';
import { leaveManagementDetailConfig } from '../config/detail.config';

describe('Employee Leave Management Module (Refactored)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  // 1. Module Config Contract Test
  testModuleConfig(EMPLOYEE_LEAVE_MANAGEMENT_CONFIG);

  // 2. Standard CRUD API Contract Test (backend has no delete endpoint; uses cancel)
  testCrudApi(leaveManagementApi, {
    basePath: EMPLOYEE_LEAVE_MANAGEMENT_CONFIG.apiBasePath,
    methods: ['get', 'getById', 'create', 'update'],
  });

  it('does not expose a dead delete method', () => {
    expect(leaveManagementApi.delete).toBeUndefined();
  });

  // 3. Zod Validation Contract Test
  testZodSchema(leaveRequestSchema, {
    validPayload: {
      employee: 'EMP-001',
      leave_policy: 1,
      leave_start_date: '2026-11-01',
      leave_end_date: '2026-11-05',
      leave_reason: 'Annual family vacation',
    },
    invalidCases: [
      {
        description: 'missing employee',
        payload: {
          employee: '',
          leave_policy: 1,
          leave_start_date: '2026-11-01',
          leave_end_date: '2026-11-05',
          leave_reason: 'Vacation',
        },
        expectedPath: 'employee',
      },
      {
        description: 'missing leave policy',
        payload: {
          employee: 'EMP-001',
          leave_policy: '',
          leave_start_date: '2026-11-01',
          leave_end_date: '2026-11-05',
          leave_reason: 'Vacation',
        },
        expectedPath: 'leave_policy',
      },
      {
        description: 'missing start date',
        payload: {
          employee: 'EMP-001',
          leave_policy: 1,
          leave_start_date: '',
          leave_end_date: '2026-11-05',
          leave_reason: 'Vacation',
        },
        expectedPath: 'leave_start_date',
      },
      {
        description: 'missing reason',
        payload: {
          employee: 'EMP-001',
          leave_policy: 1,
          leave_start_date: '2026-11-01',
          leave_end_date: '2026-11-05',
          leave_reason: '',
        },
        expectedPath: 'leave_reason',
      },
    ],
  });

  // 4. Specialized Workflow Endpoints & Validation Regressions
  describe('Specialized Workflow Endpoints', () => {
    it('rejects end date earlier than start date and whitespace-only reasons', () => {
      const badDates = leaveRequestSchema.safeParse({
        employee: 'EMP-001',
        leave_policy: 1,
        leave_start_date: '2026-11-10',
        leave_end_date: '2026-11-05',
        leave_reason: 'Valid reason',
      });
      expect(badDates.success).toBe(false);
      expect(badDates.error?.issues[0]?.path).toContain('leave_end_date');

      const blankReason = editLeaveRequestSchema.safeParse({
        leave_policy: 1,
        leave_start_date: '2026-11-01',
        leave_end_date: '2026-11-05',
        leave_reason: '   ',
      });
      expect(blankReason.success).toBe(false);
    });

    it('normalizes location_id to location_ids without leaking location_id in get()', async () => {
      const getSpy = vi.spyOn(http, 'get').mockResolvedValue({ results: [] });
      await leaveManagementApi.get({ company_id: 1, location_id: 7 });
      const calledParams = getSpy.mock.calls[0][1].params;
      expect(calledParams.location_ids).toBe(7);
      expect(calledParams.location_id).toBeUndefined();
    });

    it('approves leave request via POST /{id}/approve/', async () => {
      const postSpy = vi.spyOn(http, 'post').mockResolvedValue({ success: true });
      const res = await leaveManagementApi.approve(99, 'Approved by Manager');
      expect(postSpy).toHaveBeenCalledWith(
        `${EMPLOYEE_LEAVE_MANAGEMENT_CONFIG.apiBasePath}/99/approve/`,
        { comments: 'Approved by Manager' }
      );
      expect(res).toEqual({ success: true });
    });

    it('rejects leave request via POST /{id}/reject/', async () => {
      const postSpy = vi.spyOn(http, 'post').mockResolvedValue({ success: true });
      const res = await leaveManagementApi.reject(99, 'Not enough balance');
      expect(postSpy).toHaveBeenCalledWith(
        `${EMPLOYEE_LEAVE_MANAGEMENT_CONFIG.apiBasePath}/99/reject/`,
        { comments: 'Not enough balance' }
      );
      expect(res).toEqual({ success: true });
    });

    it('cancels leave request via PATCH /{id}/cancel/ and fetches model-history', async () => {
      const patchSpy = vi.spyOn(http, 'patch').mockResolvedValue({ success: true });
      await leaveManagementApi.cancel(99);
      expect(patchSpy).toHaveBeenCalledWith(
        `${EMPLOYEE_LEAVE_MANAGEMENT_CONFIG.apiBasePath}/99/cancel/`
      );

      const getSpy = vi.spyOn(http, 'get').mockResolvedValue({ history: [] });
      await leaveManagementApi.getModelHistory();
      expect(getSpy).toHaveBeenCalledWith(
        `${EMPLOYEE_LEAVE_MANAGEMENT_CONFIG.apiBasePath}/model-history/`,
        { params: {} }
      );
    });

    it('dispatches bulk action via POST /bulk-action/', async () => {
      const postSpy = vi.spyOn(http, 'post').mockResolvedValue({ processed: 2 });
      const res = await leaveManagementApi.bulkAction({
        action: 'approve',
        leave_request_ids: [10, 20],
        comments: 'Bulk approval',
      });
      expect(postSpy).toHaveBeenCalledWith(
        `${EMPLOYEE_LEAVE_MANAGEMENT_CONFIG.apiBasePath}/bulk-action/`,
        {
          action: 'approve',
          leave_request_ids: [10, 20],
          comments: 'Bulk approval',
        }
      );
      expect(res).toEqual({ processed: 2 });
    });

    it('fetches leave availability via GET /{id}/leave-availability/', async () => {
      const getSpy = vi.spyOn(http, 'get').mockResolvedValue({ availability: [] });
      const res = await leaveManagementApi.getLeaveAvailability(55);
      expect(getSpy).toHaveBeenCalledWith(
        `${EMPLOYEE_LEAVE_MANAGEMENT_CONFIG.apiBasePath}/55/leave-availability/`
      );
      expect(res).toEqual({ availability: [] });
    });
  });

  // 5. Table Configuration Hook
  describe('Table Configuration', () => {
    it('builds columns cleanly and without actions leakage', () => {
      const columns = buildLeaveManagementColumns({ basePath: '/leave', companyId: 3 });
      expect(Array.isArray(columns)).toBe(true);
      expect(columns.length).toBeGreaterThanOrEqual(5);
      const keys = columns.map((c) => c.key);
      expect(keys).toContain('employee');
      expect(keys).toContain('leave_policy');
      expect(keys).toContain('duration');
      expect(keys).toContain('leave_days');
      expect(keys).toContain('status');
    });
  });

  // 6. Detail & RBAC Configuration
  describe('Detail Configuration', () => {
    it('includes bulk/approve/reject/export in listPermissions and export in detailsPermissions', () => {
      expect(EMPLOYEE_LEAVE_MANAGEMENT_CONFIG.listPermissions).toEqual(
        expect.arrayContaining(['view', 'create', 'export', 'bulk', 'approve', 'reject', 'audit-view-model'])
      );
      expect(EMPLOYEE_LEAVE_MANAGEMENT_CONFIG.detailsPermissions).toContain('export');
    });

    it('derives detailsActions from module config and maps edit to recordKey can_update', () => {
      const actionKeys = leaveManagementDetailConfig.actions.map((a) =>
        typeof a === 'string' ? a : a.key
      );
      expect(actionKeys).toEqual(EMPLOYEE_LEAVE_MANAGEMENT_CONFIG.detailsActions);

      const editAction = leaveManagementDetailConfig.actions.find(
        (a) => typeof a === 'object' && a.key === 'edit'
      );
      expect(editAction).toEqual({ key: 'edit', recordKey: 'can_update' });
      expect(leaveManagementDetailConfig.guideId).toBe('employee-leave-management/detail');
    });

    it('defines stats and sections', () => {
      expect(Array.isArray(leaveManagementDetailConfig.stats)).toBe(true);
      expect(Array.isArray(leaveManagementDetailConfig.sections)).toBe(true);
      expect(leaveManagementDetailConfig.sections.length).toBe(2);
    });

    it('coerces numeric IDs cleanly and rejects nullish employee with friendly message', () => {
      const coerced = leaveRequestSchema.safeParse({
        company: 1,
        employee: 42,
        leave_policy: 3,
        leave_start_date: '2026-11-01',
        leave_end_date: '2026-11-02',
        leave_reason: 'Annual leave request',
      });
      expect(coerced.success).toBe(true);
      expect(coerced.data.company).toBe('1');
      expect(coerced.data.employee).toBe('42');
      expect(coerced.data.leave_policy).toBe('3');

      const missingEmp = leaveRequestSchema.safeParse({
        employee: null,
        leave_policy: 1,
        leave_start_date: '2026-11-01',
        leave_end_date: '2026-11-02',
        leave_reason: 'Annual leave request',
      });
      expect(missingEmp.success).toBe(false);
      expect(missingEmp.error?.issues[0]?.message).toBe('Employee is required.');
    });
  });
});
