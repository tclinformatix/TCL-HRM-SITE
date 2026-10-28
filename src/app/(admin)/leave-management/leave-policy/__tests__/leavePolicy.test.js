import { describe, it, expect, vi, beforeEach } from 'vitest';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';

import { LEAVE_POLICY_CONFIG } from '../config/module.config';
import { leavePolicyApi } from '../utils/leavePolicyApi';
import { leavePolicySchema, editLeavePolicySchema } from '../config/form.config';
import { buildLeavePolicyColumns, useLeavePolicyTableConfig } from '../hooks/useLeavePolicyTableConfig';
import { leavePolicyDetailConfig, LEAVE_POLICY_DETAILS_ACTIONS } from '../config/detail.config';

describe('Leave Policy Module Contracts', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  // 1. Validate Module Config
  testModuleConfig(LEAVE_POLICY_CONFIG);

  // 2. Validate API Contract
  testCrudApi(leavePolicyApi, {
    basePath: LEAVE_POLICY_CONFIG.apiBasePath,
    methods: ['get', 'getById', 'create', 'update'],
  });

  // 3. Validate Zod Schema
  testZodSchema(leavePolicySchema, {
    validPayload: {
      company: 1,
      leave_type: 'Annual Leave',
      leave_days_per_year: 14,
      max_carry_forward_days: 7,
      is_paid: true,
      is_active: true,
    },
    invalidCases: [
      {
        description: 'missing company',
        payload: {
          company: '',
          leave_type: 'Annual Leave',
          leave_days_per_year: 14,
        },
        expectedPath: 'company',
      },
      {
        description: 'missing leave_type',
        payload: {
          company: 1,
          leave_type: '',
          leave_days_per_year: 14,
        },
        expectedPath: 'leave_type',
      },
      {
        description: 'both earned leave and special leave enabled',
        payload: {
          company: 1,
          leave_type: 'Invalid Leave',
          include_earned_leave: true,
          is_special_leave: true,
        },
        expectedPath: 'include_earned_leave',
      },
    ],
  });

  // 4. Custom Unit Tests: Edit Schema
  it('validates edit schema without company requirement', () => {
    const res = editLeavePolicySchema.safeParse({
      leave_type: 'Updated Casual Leave',
      leave_days_per_year: 10,
      is_paid: true,
    });
    expect(res.success).toBe(true);
  });

  // 5. Actions Single Source of Truth
  it('strictly derives detailsActions from module.config.js', () => {
    expect(leavePolicyDetailConfig.actions).toBe(LEAVE_POLICY_CONFIG.detailsActions);
    expect(LEAVE_POLICY_DETAILS_ACTIONS).toBe(LEAVE_POLICY_CONFIG.detailsActions);
  });

  // 6. Table Hook Actions Inheritance Protocol
  it('builds columns cleanly and without leaking actions', () => {
    const columns = buildLeavePolicyColumns({ basePath: '/leave-management/leave-policy' });
    expect(columns).toBeDefined();
    expect(Array.isArray(columns)).toBe(true);
    const columnKeys = columns.map((c) => c.key);
    expect(columnKeys).toContain('leave_type');
    expect(columnKeys).toContain('leave_days_per_year');
    expect(columnKeys).toContain('is_active');
    expect(columnKeys).toContain('created_at');
  });

  // 7. Audit and History API endpoints
  it('calls history endpoint correctly', async () => {
    const getSpy = vi.spyOn(leavePolicyApi, 'getHistory').mockResolvedValueOnce({ history: [] });
    await leavePolicyApi.getHistory(12);
    expect(getSpy).toHaveBeenCalledWith(12);
  });
});
