import { describe, it, expect, vi, beforeEach } from 'vitest';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { http } from '@/utils/httpClient';

import { MY_ADVANCES_CONFIG } from '../config/module.config';
import { myAdvanceApi } from '../utils/myAdvanceApi';
import { myAdvanceSchema, editMyAdvanceSchema } from '../schemas/myAdvanceSchema';
import { buildMyAdvanceDetailsSections } from '../hooks/useMyAdvanceDetailsConfig';

describe('My Advances Module (Refactored)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  // 1. Generalized Config Contract Test
  testModuleConfig(MY_ADVANCES_CONFIG);

  // 2. Generalized API Contract Test
  testCrudApi(myAdvanceApi, {
    basePath: MY_ADVANCES_CONFIG.apiBasePath,
    methods: ['get', 'getById', 'create', 'update', 'delete'],
  });

  // 3. Specialized Employee Advance API Tests
  describe('Specialized Employee Advance API Endpoints', () => {
    it('fetches employee portfolio via GET /my-portfolio/', async () => {
      const getSpy = vi.spyOn(http, 'get').mockResolvedValue({ active: [], pending: [], history: [] });
      const res = await myAdvanceApi.getPortfolio();
      expect(getSpy).toHaveBeenCalledWith(
        `${MY_ADVANCES_CONFIG.apiBasePath}/my-portfolio/`
      );
      expect(res).toEqual({ active: [], pending: [], history: [] });
    });

    it('fetches employee utils via GET /fetch-employee-utils/ with companyId resolved', async () => {
      const getSpy = vi.spyOn(http, 'get').mockResolvedValue({ payperiods: [] });
      const res = await myAdvanceApi.getUtils({ companyId: '5' });
      expect(getSpy).toHaveBeenCalledWith(
        `${MY_ADVANCES_CONFIG.apiBasePath}/fetch-employee-utils/`,
        expect.objectContaining({
          params: expect.objectContaining({ company_id: '5' }),
        })
      );
      expect(res).toEqual({ payperiods: [] });
    });

    it('submits advance request for approval via POST /:id/submit/', async () => {
      const postSpy = vi.spyOn(http, 'post').mockResolvedValue({ status: 'Submitted' });
      const res = await myAdvanceApi.submit(42);
      expect(postSpy).toHaveBeenCalledWith(
        `${MY_ADVANCES_CONFIG.apiBasePath}/42/submit/`
      );
      expect(res).toEqual({ status: 'Submitted' });
    });

    it('fetches self-service advance headroom caps via GET /advance-headroom/', async () => {
      const getSpy = vi.spyOn(http, 'get').mockResolvedValue({ headroom: { max_requestable: 25000 } });
      const res = await myAdvanceApi.getAdvanceHeadroom({
        recoveryStartPeriod: '9',
        excludeAdvance: 42,
      });
      expect(getSpy).toHaveBeenCalledWith(
        `${MY_ADVANCES_CONFIG.apiBasePath}/advance-headroom/`,
        {
          params: {
            recovery_start_period: '9',
            exclude_advance: 42,
          },
        }
      );
      expect(res).toEqual({ headroom: { max_requestable: 25000 } });
    });
  });

  // 4. Schema Validations
  describe('Zod Schema Validation (myAdvanceSchema)', () => {
    const validData = {
      advance_amount: 15000,
      advance_date: '2026-01-15',
      recovery_start_period: '12',
      recovery_installments: 3,
      reason: 'Urgent family medical expense',
      remarks: 'Will settle early if bonus arrives',
    };

    testZodSchema(myAdvanceSchema, {
      validPayload: validData,
      invalidCases: [
        {
          description: 'missing advance_amount',
          payload: { ...validData, advance_amount: undefined },
          expectedPath: 'advance_amount',
        },
        {
          description: 'zero advance_amount',
          payload: { ...validData, advance_amount: 0 },
          expectedPath: 'advance_amount',
        },
        {
          description: 'negative advance_amount',
          payload: { ...validData, advance_amount: -500 },
          expectedPath: 'advance_amount',
        },
        {
          description: 'missing advance_date',
          payload: { ...validData, advance_date: '' },
          expectedPath: 'advance_date',
        },
        {
          description: 'missing recovery_start_period',
          payload: { ...validData, recovery_start_period: '' },
          expectedPath: 'recovery_start_period',
        },
        {
          description: 'zero installments',
          payload: { ...validData, recovery_installments: 0 },
          expectedPath: 'recovery_installments',
        },
        {
          description: 'missing reason',
          payload: { ...validData, reason: '' },
          expectedPath: 'reason',
        },
      ],
    });

    it('rejects advance date in the future', () => {
      const futureDate = '2099-12-31';
      const result = myAdvanceSchema.safeParse({
        ...validData,
        advance_date: futureDate,
      });
      expect(result.success).toBe(false);
      expect(result.error?.issues[0]?.message).toMatch(/cannot be in the future/i);
    });

    it('validates editMyAdvanceSchema with the same rules', () => {
      const result = editMyAdvanceSchema.safeParse(validData);
      expect(result.success).toBe(true);
    });
  });

  // 5. Pure Details Builder Tests
  describe('buildMyAdvanceDetailsSections', () => {
    it('constructs standard details sections from record', () => {
      const details = {
        id: 10,
        advance_amount: '20000.00',
        advance_date: '2026-02-01',
        recovery_installments: 4,
        installment_amount: '5000.00',
        purpose_display: 'Home Emergency',
        status: 'approved',
        status_display: 'Approved',
        recovery_period_name: 'February 2026',
        total_recovered: '10000.00',
        remaining_balance: '10000.00',
        approved_by_name: 'Jane Manager',
        approved_at: '2026-02-05',
        created_at: '2026-02-01',
        reason: 'Roof repair after heavy storm',
        remarks: 'Please process soon',
      };

      const sections = buildMyAdvanceDetailsSections(details);
      expect(sections).toHaveLength(4);

      // Section 1: Advance Details
      expect(sections[0].title).toBe('Advance Details');
      const amountField = sections[0].fields.find((f) => f.label === 'Advance Amount');
      expect(amountField?.value).toBe('20000.00');
      expect(amountField?.type).toBe('currency');

      // Section 2: Recovery Information
      expect(sections[1].title).toBe('Recovery Information');
      const progressField = sections[1].fields.find((f) => f.label === 'Recovery Progress');
      expect(progressField?.value).toBe('50.0%');

      // Section 3: Approval Status
      expect(sections[2].title).toBe('Approval Status');
      const approverField = sections[2].fields.find((f) => f.label === 'Approved By');
      expect(approverField?.value).toBe('Jane Manager');

      // Section 4: Additional Information
      expect(sections[3].title).toBe('Additional Information');
      const reasonField = sections[3].fields.find((f) => f.label === 'Reason');
      expect(reasonField?.value).toBe('Roof repair after heavy storm');
    });

    it('handles portfolio entry overrides correctly', () => {
      const details = {
        id: 10,
        advance_amount: '10000.00',
      };
      const portfolioEntry = {
        id: 10,
        advance_amount: '10000.00',
        recovered_amount: '2500.00',
        recovery_period_name: 'March 2026',
      };

      const sections = buildMyAdvanceDetailsSections(details, portfolioEntry);
      expect(sections[1].fields.find((f) => f.label === 'Total Recovered')?.value).toBe(2500);
      expect(sections[1].fields.find((f) => f.label === 'Recovery Progress')?.value).toBe('25.0%');
    });

    it('omits Additional Information section when reason and remarks are missing', () => {
      const details = {
        id: 11,
        advance_amount: '5000.00',
      };
      const sections = buildMyAdvanceDetailsSections(details);
      expect(sections).toHaveLength(3);
      expect(sections[0].fields.find((f) => f.label === 'Status')?.type).toBe('status');
    });

    it('defaults recovery_installments to 1 for single-period requests and binds guideId', () => {
      const parsed = myAdvanceSchema.parse({
        advance_amount: 12000,
        advance_date: '2026-01-15',
        recovery_start_period: '12',
        reason: 'Personal urgent need',
      });
      expect(parsed.recovery_installments).toBe(1);
      expect(MY_ADVANCES_CONFIG.guideId).toBe('my-advances');
    });
  });
});
