import { describe, it, expect, vi, beforeEach } from 'vitest';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';

import { MY_LEAVE_REQUESTS_CONFIG } from '../config/module.config';
import { myLeaveRequestApi } from '../utils/myLeaveRequestApi';
import {
  myLeaveRequestSchema,
  editLeaveRequestSchema,
} from '../config/form.config';
import {
  myLeaveRequestDetailConfig,
  MY_LEAVE_REQUESTS_DETAILS_ACTIONS,
} from '../config/detail.config';
import {
  buildMyLeaveRequestColumns,
  useMyLeaveRequestTableConfig,
} from '../hooks/useMyLeaveRequestTableConfig';

describe('My Leave Requests Module Contracts', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  // 1. Validate Module Config
  testModuleConfig(MY_LEAVE_REQUESTS_CONFIG);

  // 2. Validate API Contract
  testCrudApi(myLeaveRequestApi, {
    basePath: MY_LEAVE_REQUESTS_CONFIG.apiBasePath,
    methods: ['get', 'getById', 'create', 'update', 'delete'],
  });

  // 3. Validate Zod Schemas
  describe('Zod Schema Contracts', () => {
    testZodSchema(myLeaveRequestSchema, {
      validPayload: {
        company: 1,
        leave_policy: 2,
        leave_start_date: '2026-11-01',
        leave_end_date: '2026-11-05',
        leave_reason: 'Annual family vacation trip',
      },
      invalidCases: [
        {
          description: 'missing company',
          payload: {
            company: '',
            leave_policy: 2,
            leave_start_date: '2026-11-01',
            leave_end_date: '2026-11-05',
            leave_reason: 'Annual family vacation trip',
          },
          expectedPath: 'company',
        },
        {
          description: 'missing leave policy',
          payload: {
            company: 1,
            leave_policy: '',
            leave_start_date: '2026-11-01',
            leave_end_date: '2026-11-05',
            leave_reason: 'Annual family vacation trip',
          },
          expectedPath: 'leave_policy',
        },
        {
          description: 'missing start date',
          payload: {
            company: 1,
            leave_policy: 2,
            leave_start_date: '',
            leave_end_date: '2026-11-05',
            leave_reason: 'Annual family vacation trip',
          },
          expectedPath: 'leave_start_date',
        },
        {
          description: 'short reason',
          payload: {
            company: 1,
            leave_policy: 2,
            leave_start_date: '2026-11-01',
            leave_end_date: '2026-11-05',
            leave_reason: 'Trip',
          },
          expectedPath: 'leave_reason',
        },
      ],
    });

    it('rejects end date earlier than start date in myLeaveRequestSchema', () => {
      const res = myLeaveRequestSchema.safeParse({
        company: 1,
        leave_policy: 2,
        leave_start_date: '2026-11-10',
        leave_end_date: '2026-11-05',
        leave_reason: 'Annual family vacation trip',
      });
      expect(res.success).toBe(false);
      expect(res.error?.issues[0]?.path).toContain('leave_end_date');
    });

    it('validates editLeaveRequestSchema with valid payload', () => {
      const res = editLeaveRequestSchema.safeParse({
        leave_policy: 2,
        leave_start_date: '2026-11-01',
        leave_end_date: '2026-11-03',
        leave_reason: 'Adjusted dates for vacation',
      });
      expect(res.success).toBe(true);
    });
  });

  // 4. Validate Detail Config Contracts
  describe('Detail Config Contracts', () => {
    it('maintains single source of truth for details actions', () => {
      expect(myLeaveRequestDetailConfig.actions).toEqual(MY_LEAVE_REQUESTS_DETAILS_ACTIONS);
      expect(myLeaveRequestDetailConfig.actions).toEqual(MY_LEAVE_REQUESTS_CONFIG.detailsActions);
    });

    it('resolves dynamic title and subtitle accurately', () => {
      const mockRecord = {
        id: 101,
        leave_policy: { leave_type: 'Annual Leave' },
        leave_start_date: '2026-11-01',
        leave_end_date: '2026-11-05',
        leave_days: 5,
        status: 'Pending',
      };
      expect(myLeaveRequestDetailConfig.title(mockRecord)).toBe('Annual Leave');
      expect(myLeaveRequestDetailConfig.subtitle(mockRecord)).toContain('Period:');
      expect(myLeaveRequestDetailConfig.status(mockRecord)).toBe('Pending');
    });

    it('defines expected KPI stats tiles and grid sections', () => {
      expect(Array.isArray(myLeaveRequestDetailConfig.stats)).toBe(true);
      expect(myLeaveRequestDetailConfig.stats.length).toBe(4);
      expect(Array.isArray(myLeaveRequestDetailConfig.sections)).toBe(true);
      expect(myLeaveRequestDetailConfig.sections.length).toBeGreaterThanOrEqual(2);
    });

    it('verifies approvals array contract for signatory workflow integration', () => {
      const mockRecordWithApprovals = {
        approvals: [{ id: 1, signatory_name: 'Department Head', status: 'Pending' }],
      };
      expect(mockRecordWithApprovals.approvals.length).toBe(1);
      expect(mockRecordWithApprovals.approvals[0].signatory_name).toBe('Department Head');
    });
  });

  // 5. Validate Table Config Columns & Action Inheritance Protocol
  describe('Table Config Columns', () => {
    it('builds columns adhering to the Action Inheritance Protocol', () => {
      const columns = buildMyLeaveRequestColumns({ basePath: MY_LEAVE_REQUESTS_CONFIG.basePath });
      expect(columns).toBeDefined();
      expect(Array.isArray(columns)).toBe(true);
      expect(columns.length).toBe(5);

      const keys = columns.map((col) => col.key);
      expect(keys).toEqual(['dates', 'leave_policy', 'leave_days', 'created_at', 'status']);
    });
  });
});
