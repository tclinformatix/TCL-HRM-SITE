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

  // 2. Standard CRUD API Contract Test
  testCrudApi(leaveManagementApi, {
    basePath: EMPLOYEE_LEAVE_MANAGEMENT_CONFIG.apiBasePath,
    methods: ['get', 'getById', 'create', 'update', 'delete'],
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

  // 4. Specialized Workflow Endpoints
  describe('Specialized Workflow Endpoints', () => {
    it('approves leave request via POST /{id}/approve/', async () => {
      const postSpy = vi.spyOn(http, 'post').mockResolvedValue({ success: true });
      const res = await leaveManagementApi.approve(99, 'Approved by Manager');
      expect(postSpy).toHaveBeenCalledWith(
        `${EMPLOYEE_LEAVE_MANAGEMENT_CONFIG.apiBasePath}/99/approve/`,
        { comments: 'Approved by Manager', comment: 'Approved by Manager', remarks: 'Approved by Manager' }
      );
      expect(res).toEqual({ success: true });
    });

    it('rejects leave request via POST /{id}/reject/', async () => {
      const postSpy = vi.spyOn(http, 'post').mockResolvedValue({ success: true });
      const res = await leaveManagementApi.reject(99, 'Not enough balance');
      expect(postSpy).toHaveBeenCalledWith(
        `${EMPLOYEE_LEAVE_MANAGEMENT_CONFIG.apiBasePath}/99/reject/`,
        { comments: 'Not enough balance', comment: 'Not enough balance', remarks: 'Not enough balance' }
      );
      expect(res).toEqual({ success: true });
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
      const columns = buildLeaveManagementColumns({ basePath: '/leave' });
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

  // 6. Detail Configuration
  describe('Detail Configuration', () => {
    it('matches detailsActions with module.config.js single source of truth', () => {
      expect(leaveManagementDetailConfig.actions).toBe(
        EMPLOYEE_LEAVE_MANAGEMENT_CONFIG.detailsActions
      );
    });

    it('defines stats and sections', () => {
      expect(Array.isArray(leaveManagementDetailConfig.stats)).toBe(true);
      expect(Array.isArray(leaveManagementDetailConfig.sections)).toBe(true);
      expect(leaveManagementDetailConfig.sections.length).toBe(2);
    });
  });
});
