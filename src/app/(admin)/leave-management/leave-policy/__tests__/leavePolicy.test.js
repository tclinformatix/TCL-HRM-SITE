import { describe, it, expect, vi, beforeEach } from 'vitest';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { http } from '@/utils/httpClient';

import { LEAVE_POLICY_CONFIG } from '../config/module.config';
import { leavePolicyApi } from '../utils/leavePolicyApi';
import { leavePolicySchema, editLeavePolicySchema } from '../config/form.config';
import { buildLeavePolicyColumns } from '../hooks/useLeavePolicyTableConfig';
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
      max_carry_forward_percentage: 50,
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
        description: 'carry forward percentage above 100',
        payload: {
          company: 1,
          leave_type: 'Annual Leave',
          leave_days_per_year: 14,
          max_carry_forward_percentage: 120,
        },
        expectedPath: 'max_carry_forward_percentage',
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
    expect(columnKeys).not.toContain('actions');
    expect(columnKeys).not.toContain('action');
  });

  // 7. Regression tests for form coercion & detail configuration
  it('preserves blank optional numeric fields instead of coercing to 0 and validates encashment_policy percentage', () => {
    const validBlankFixture = {
      company: 1,
      leave_type: 'Annual Leave',
      leave_days_per_year: 14,
      employee_eligibilty: '',
      encashment_requests_per_year: '',
      encashment_policy: '50',
    };
    const blankRes = leavePolicySchema.safeParse(validBlankFixture);
    expect(blankRes.success).toBe(true);
    expect(blankRes.data.employee_eligibilty).toBe('');
    expect(blankRes.data.encashment_requests_per_year).toBe('');

    const outOfRange = leavePolicySchema.safeParse({
      ...validBlankFixture,
      encashment_policy: '150',
    });
    expect(outOfRange.success).toBe(false);
    expect(
      outOfRange.error?.issues.some((issue) => issue.path.includes('encashment_policy'))
    ).toBe(true);
  });

  it('uses hidden predicates on conditional detail sections and resolves Accrual Ratio from record', () => {
    const termsSection = leavePolicyDetailConfig.sections.find(
      (s) => s.title === 'Terms and Conditions'
    );
    const earnedSection = leavePolicyDetailConfig.sections.find(
      (s) => s.title === 'Earned Leave & Encashment Settings'
    );

    expect(typeof termsSection.hidden).toBe('function');
    expect(termsSection.hidden({ terms_and_conditions: '' })).toBe(true);
    expect(termsSection.hidden({ terms_and_conditions: 'Valid terms' })).toBe(false);

    expect(typeof earnedSection.hidden).toBe('function');
    expect(earnedSection.hidden({ include_earned_leave: false })).toBe(true);
    expect(earnedSection.hidden({ include_earned_leave: true })).toBe(false);

    const accrualField = earnedSection.fields.find((f) => f.label === 'Accrual Ratio');
    const mockRecord = { earned_leave_ratio: 1, earned_leave_working_days: 18 };
    const resolvedValue = accrualField.value(mockRecord);
    const rendered = accrualField.render(resolvedValue, accrualField);
    expect(JSON.stringify(rendered)).toContain('18');
  });

  // 8. Audit and History API endpoints
  it('calls history and model-history endpoints via http.get', async () => {
    const getSpy = vi.spyOn(http, 'get').mockResolvedValue({ history: [] });
    await leavePolicyApi.getHistory(12);
    expect(getSpy).toHaveBeenCalledWith(expect.stringContaining('/12/history/'));

    await leavePolicyApi.getModelHistory();
    expect(getSpy).toHaveBeenCalledWith(
      expect.stringContaining('/model-history/'),
      { params: {} }
    );
  });

  it('declares detail guideId and validates non-numeric encashment_policy via Zod v4 helper', () => {
    expect(leavePolicyDetailConfig.guideId).toBe('leave-policy/detail');
    expect(leavePolicyDetailConfig.statsGuideAnchor).toBe('leave-policy/detail.stats');

    const invalidPct = leavePolicySchema.safeParse({
      company: '1',
      leave_type: 'Earned Leave',
      encashment_policy: 'bad-input',
    });
    expect(invalidPct.success).toBe(false);
    expect(invalidPct.error?.issues[0]?.message).toBe(
      'Encashment policy must be a number between 0 and 100.'
    );
  });
});
