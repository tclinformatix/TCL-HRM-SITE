import { describe, it, expect, vi, beforeEach } from 'vitest';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { http } from '@/utils/httpClient';

import { LEAVE_BALANCE_CONFIG } from '../config/module.config';
import { leaveBalanceApi } from '../utils/leaveBalanceApi';
import {
  leaveBalanceSchema,
  editLeaveBalanceSchema,
  bulkCarryForwardSchema,
} from '../config/form.config';
import { buildLeaveBalanceColumns } from '../hooks/useLeaveBalanceTableConfig';
import {
  leaveBalanceDetailConfig,
  LEAVE_BALANCE_DETAILS_ACTIONS,
} from '../config/detail.config';

describe('Leave Balance Module Contracts', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  // 1. Validate Module Config
  testModuleConfig(LEAVE_BALANCE_CONFIG);

  // 2. Validate API Contract
  testCrudApi(leaveBalanceApi, {
    basePath: LEAVE_BALANCE_CONFIG.apiBasePath,
    methods: ['get', 'getById', 'create', 'update'],
  });

  // 3. Validate Zod Schema
  testZodSchema(leaveBalanceSchema, {
    validPayload: {
      company: 1,
      employee: 'EMP001',
      leave_policy: 2,
      year: 2026,
      total_used_days: 3,
      carry_forward_balance: 5,
    },
    invalidCases: [
      {
        description: 'missing company',
        payload: {
          company: '',
          employee: 'EMP001',
          leave_policy: 2,
          year: 2026,
        },
        expectedPath: 'company',
      },
      {
        description: 'missing employee',
        payload: {
          company: 1,
          employee: '',
          leave_policy: 2,
          year: 2026,
        },
        expectedPath: 'employee',
      },
      {
        description: 'missing leave_policy',
        payload: {
          company: 1,
          employee: 'EMP001',
          leave_policy: '',
          year: 2026,
        },
        expectedPath: 'leave_policy',
      },
    ],
  });

  // 4. Custom Unit Tests: Edit Schema
  it('validates edit schema with valid fields', () => {
    const res = editLeaveBalanceSchema.safeParse({
      total_used_days: 4.5,
      carry_forward_balance: 6,
    });
    expect(res.success).toBe(true);
  });

  // 5. Custom Unit Tests: Bulk Carry Forward Schema
  it('validates bulk carry forward schema and rejects fractional years in both schemas', () => {
    const validRes = bulkCarryForwardSchema.safeParse({
      company_id: 1,
      year: 2026,
    });
    expect(validRes.success).toBe(true);

    const invalidRes = bulkCarryForwardSchema.safeParse({
      company_id: '',
      year: 2026,
    });
    expect(invalidRes.success).toBe(false);

    const fractionalCreate = leaveBalanceSchema.safeParse({
      company: 1,
      employee: 'EMP001',
      leave_policy: 2,
      year: 2026.5,
    });
    expect(fractionalCreate.success).toBe(false);

    const fractionalBulk = bulkCarryForwardSchema.safeParse({
      company_id: 1,
      year: 2026.5,
    });
    expect(fractionalBulk.success).toBe(false);
  });

  // 6. Actions Single Source of Truth
  it('strictly derives detailsActions from module.config.js', () => {
    expect(leaveBalanceDetailConfig.actions).toBe(LEAVE_BALANCE_CONFIG.detailsActions);
    expect(LEAVE_BALANCE_DETAILS_ACTIONS).toBe(LEAVE_BALANCE_CONFIG.detailsActions);
  });

  // 7. Table Hook Actions Inheritance Protocol
  it('builds columns cleanly and without leaking actions', () => {
    const columns = buildLeaveBalanceColumns({ basePath: '/leave-management/leave-balance' });
    expect(columns).toBeDefined();
    expect(Array.isArray(columns)).toBe(true);
    const columnKeys = columns.map((c) => c.key);
    expect(columnKeys).toContain('employee');
    expect(columnKeys).toContain('leave_policy');
    expect(columnKeys).toContain('year');
    expect(columnKeys).toContain('leave_balance');
    expect(columnKeys).toContain('available_balance');
  });

  // 8. Custom Domain API Endpoints
  it('calls individual carry forward endpoint correctly', async () => {
    const postSpy = vi.spyOn(http, 'post').mockResolvedValueOnce({ success: true });
    await leaveBalanceApi.carryForward(99);
    expect(postSpy).toHaveBeenCalledWith(
      expect.stringContaining('/99/carry-forward/')
    );
  });

  it('calls bulk carry forward endpoint correctly', async () => {
    const postSpy = vi.spyOn(http, 'post').mockResolvedValueOnce({ success: true });
    const payload = { company_id: 1, year: 2026 };
    await leaveBalanceApi.bulkCarryForward(payload);
    expect(postSpy).toHaveBeenCalledWith(
      expect.stringContaining('/bulk-carry-forward/'),
      payload
    );
  });

  it('calls history and model-history endpoints correctly', async () => {
    const getSpy = vi.spyOn(http, 'get').mockResolvedValue({ history: [] });
    await leaveBalanceApi.getHistory(55);
    expect(getSpy).toHaveBeenCalledWith(
      expect.stringContaining('/55/history/')
    );

    await leaveBalanceApi.getModelHistory();
    expect(getSpy).toHaveBeenCalledWith(
      expect.stringContaining('/model-history/'),
      { params: {} }
    );
  });

  it('handles missing employee fields and null policy status safely in detail config', () => {
    expect(leaveBalanceDetailConfig.title({ leave_policy: { leave_type: 'Casual' }, year: 2026 }))
      .toBe('Leave Balance — Casual (2026)');
    expect(leaveBalanceDetailConfig.title({ leave_policy: { leave_type: 'Casual' } }))
      .not.toContain('()');

    const overviewSection = leaveBalanceDetailConfig.sections.find(
      (s) => s.title === 'Employee & Policy Overview'
    );
    const statusField = overviewSection.fields.find((f) => f.key === 'leave_policy.is_active');
    expect(statusField.render(null)).toBe('—');
    expect(statusField.render(undefined)).toBe('—');
  });

  it('coerces string IDs/years cleanly and rejects non-numeric years via core Zod helpers', () => {
    const coerced = leaveBalanceSchema.safeParse({
      company: '1',
      employee: 105,
      leave_policy: '2',
      year: '2026',
      total_used_days: '2.5',
      carry_forward_balance: '3',
    });
    expect(coerced.success).toBe(true);
    expect(coerced.data.company).toBe(1);
    expect(coerced.data.employee).toBe('105');
    expect(coerced.data.leave_policy).toBe(2);
    expect(coerced.data.year).toBe(2026);
    expect(coerced.data.total_used_days).toBe(2.5);

    const invalidYear = bulkCarryForwardSchema.safeParse({
      company_id: '1',
      year: 'abc',
    });
    expect(invalidYear.success).toBe(false);
    expect(invalidYear.error?.issues[0]?.message).toBe('Valid year is required.');
  });
});
