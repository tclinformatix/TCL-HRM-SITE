import { describe, it, expect, vi, beforeEach } from 'vitest';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { http } from '@/utils/httpClient';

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
import { buildMyLeaveRequestColumns } from '../hooks/useMyLeaveRequestTableConfig';

describe('My Leave Requests Module Contracts', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  // 1. Validate Module Config
  testModuleConfig(MY_LEAVE_REQUESTS_CONFIG);

  // 2. Validate API Contract (backend uses cancel, not delete)
  testCrudApi(myLeaveRequestApi, {
    basePath: MY_LEAVE_REQUESTS_CONFIG.apiBasePath,
    methods: ['get', 'getById', 'create', 'update'],
  });

  it('does not expose a dead delete method and wires cancel, history, model-history, and breakdown', async () => {
    expect(myLeaveRequestApi.delete).toBeUndefined();

    const patchSpy = vi.spyOn(http, 'patch').mockResolvedValueOnce({ success: true });
    await myLeaveRequestApi.cancel(42);
    expect(patchSpy).toHaveBeenCalledWith(expect.stringContaining('/42/cancel/'));

    const getSpy = vi.spyOn(http, 'get').mockResolvedValue({ ok: true });
    await myLeaveRequestApi.getHistory(42);
    expect(getSpy).toHaveBeenCalledWith(expect.stringContaining('/42/history/'));

    await myLeaveRequestApi.getModelHistory();
    expect(getSpy).toHaveBeenCalledWith(
      expect.stringContaining('/model-history/'),
      { params: {} }
    );

    await myLeaveRequestApi.getLeavePolicyBreakdown({ leave_policy_id: 3, year: 2026 });
    expect(getSpy).toHaveBeenCalledWith(
      expect.stringContaining('/leave-policy-breakdown/'),
      { params: { leave_policy_id: 3, leave_policy: 3, year: 2026 } }
    );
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

    it('validates editLeaveRequestSchema and rejects whitespace-only reasons', () => {
      const res = editLeaveRequestSchema.safeParse({
        leave_policy: 2,
        leave_start_date: '2026-11-01',
        leave_end_date: '2026-11-03',
        leave_reason: 'Adjusted dates for vacation',
      });
      expect(res.success).toBe(true);

      const blankRes = editLeaveRequestSchema.safeParse({
        leave_policy: 2,
        leave_start_date: '2026-11-01',
        leave_end_date: '2026-11-03',
        leave_reason: '       ',
      });
      expect(blankRes.success).toBe(false);
    });
  });

  // 4. Validate Detail Config Contracts
  describe('Detail Config Contracts', () => {
    it('derives details actions from module config, maps edit to can_update, and includes export', () => {
      const actionKeys = myLeaveRequestDetailConfig.actions.map((a) =>
        typeof a === 'string' ? a : a.key
      );
      expect(actionKeys).toEqual(MY_LEAVE_REQUESTS_DETAILS_ACTIONS);
      expect(actionKeys).toEqual(MY_LEAVE_REQUESTS_CONFIG.detailsActions);
      expect(actionKeys).toContain('export');

      const editAction = myLeaveRequestDetailConfig.actions.find(
        (a) => typeof a === 'object' && a.key === 'edit'
      );
      expect(editAction).toEqual({ key: 'edit', recordKey: 'can_update' });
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

    it('defines expected KPI stats tiles, full-width Reason textBlock, and hidden Terms section', () => {
      expect(Array.isArray(myLeaveRequestDetailConfig.stats)).toBe(true);
      expect(myLeaveRequestDetailConfig.stats.length).toBe(4);
      expect(Array.isArray(myLeaveRequestDetailConfig.sections)).toBe(true);

      const reasonSection = myLeaveRequestDetailConfig.sections.find(
        (s) => s.title === 'Reason for Leave'
      );
      expect(reasonSection.fields[0].col).toBe(12);
      expect(reasonSection.fields[0].type).toBe('textBlock');

      const termsSection = myLeaveRequestDetailConfig.sections.find(
        (s) => s.title === 'Policy Terms & Guidelines'
      );
      expect(termsSection.hidden({ leave_policy: {} })).toBe(true);
      expect(termsSection.hidden({ leave_policy: { terms_and_conditions: 'Rule' } })).toBe(false);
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

  it('coerces string IDs cleanly and gives friendly message on null selections', () => {
    const coerced = myLeaveRequestSchema.safeParse({
      company: '1',
      leave_policy: '3',
      leave_start_date: '2026-11-01',
      leave_end_date: '2026-11-02',
      leave_reason: 'Personal errand leave',
    });
    expect(coerced.success).toBe(true);
    expect(coerced.data.company).toBe(1);
    expect(coerced.data.leave_policy).toBe(3);

    const nullPolicy = myLeaveRequestSchema.safeParse({
      company: 1,
      leave_policy: null,
      leave_start_date: '2026-11-01',
      leave_end_date: '2026-11-02',
      leave_reason: 'Personal errand leave',
    });
    expect(nullPolicy.success).toBe(false);
    expect(nullPolicy.error?.issues[0]?.message).toBe('Leave policy is required.');
  });
});
