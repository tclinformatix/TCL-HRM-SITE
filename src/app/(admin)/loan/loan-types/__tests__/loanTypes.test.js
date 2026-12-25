import { describe, it, expect, vi, beforeEach } from 'vitest';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { http } from '@/utils/httpClient';

import { LOAN_TYPES_CONFIG } from '../config/module.config';
import { buildLoanTypeDetailsSections, LOAN_TYPES_DETAIL_CONFIG } from '../config/detail.config';
import { loanTypeApi } from '../utils/loanTypeApi';
import {
  loanTypeSchema,
  editLoanTypeSchema,
  buildLoanTypePayload,
} from '../schemas/loanTypeSchema';
import { buildLoanTypeColumns } from '../hooks/useLoanTypeTableConfig';

describe('Loan Types Module (Refactored)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  // 1. Generalized Config Contract Test
  testModuleConfig(LOAN_TYPES_CONFIG);

  // 2. Generalized API Contract Test
  testCrudApi(loanTypeApi, {
    basePath: LOAN_TYPES_CONFIG.apiBasePath,
    methods: ['get', 'getById', 'create', 'update'],
  });

  // 3. Additional API Endpoints
  describe('Loan Types Extended API Endpoints', () => {
    it('deletes a loan type via DELETE /{id}/delete/', async () => {
      const delSpy = vi.spyOn(http, 'delete').mockResolvedValueOnce({ success: true });
      await loanTypeApi.delete(15);
      expect(delSpy).toHaveBeenCalledWith(`${LOAN_TYPES_CONFIG.apiBasePath}/15/delete/`);
    });

    it('fetches utils via GET /utils/', async () => {
      const getSpy = vi.spyOn(http, 'get').mockResolvedValueOnce({ companies: [] });
      await loanTypeApi.getUtils({ static: 'true' });
      expect(getSpy).toHaveBeenCalledWith(`${LOAN_TYPES_CONFIG.apiBasePath}/utils/`, {
        params: { static: 'true' },
      });
    });

    it('fetches record history and model history', async () => {
      const getSpy = vi.spyOn(http, 'get').mockResolvedValue([]);
      await loanTypeApi.getHistory(7);
      expect(getSpy).toHaveBeenCalledWith(`${LOAN_TYPES_CONFIG.apiBasePath}/7/history/`);
      await loanTypeApi.getModelHistory();
      expect(getSpy).toHaveBeenCalledWith(`${LOAN_TYPES_CONFIG.apiBasePath}/model-history/`, {
        params: {},
      });
    });
  });

  // 4. Zod Schema Validation Tests
  const validFixedPayload = {
    company: '3',
    loan_name: 'Personal Loan',
    max_loan_calculation_type: 'FIXED',
    max_loan_amount: 100000,
    max_loan_percentage: null,
    interest_rate: 5,
    interest_method: 'FLAT',
    max_repayment_period_months: 24,
    repayment_type: 'MONTHLY',
    allow_multiple: false,
    is_active: true,
    description: 'Standard staff loan',
  };

  testZodSchema(loanTypeSchema, {
    validPayload: validFixedPayload,
    invalidCases: [
      {
        description: 'missing company selection',
        payload: { ...validFixedPayload, company: '' },
        expectedPath: 'company',
      },
      {
        description: 'null company selection',
        payload: { ...validFixedPayload, company: null },
        expectedPath: 'company',
      },
      {
        description: 'undefined company selection',
        payload: { ...validFixedPayload, company: undefined },
        expectedPath: 'company',
      },
      {
        description: 'non-numeric company selection',
        payload: { ...validFixedPayload, company: 'abc' },
        expectedPath: 'company',
      },
      {
        description: 'blank loan name',
        payload: { ...validFixedPayload, loan_name: '   ' },
        expectedPath: 'loan_name',
      },
      {
        description: 'FIXED limit with zero max_loan_amount',
        payload: { ...validFixedPayload, max_loan_amount: 0 },
        expectedPath: 'max_loan_amount',
      },
      {
        description: 'PERCENTAGE limit with missing max_loan_percentage',
        payload: {
          ...validFixedPayload,
          max_loan_calculation_type: 'PERCENTAGE',
          max_loan_percentage: '',
        },
        expectedPath: 'max_loan_percentage',
      },
      {
        description: 'PERCENTAGE limit exceeding 1000%',
        payload: {
          ...validFixedPayload,
          max_loan_calculation_type: 'PERCENTAGE',
          max_loan_percentage: 1200,
        },
        expectedPath: 'max_loan_percentage',
      },
      {
        description: 'interest rate above 100%',
        payload: { ...validFixedPayload, interest_rate: 120 },
        expectedPath: 'interest_rate',
      },
      {
        description: 'negative interest rate',
        payload: { ...validFixedPayload, interest_rate: -1 },
        expectedPath: 'interest_rate',
      },
      {
        description: 'repayment period less than 1 month',
        payload: { ...validFixedPayload, max_repayment_period_months: 0 },
        expectedPath: 'max_repayment_period_months',
      },
      {
        description: 'fractional repayment period',
        payload: { ...validFixedPayload, max_repayment_period_months: 12.5 },
        expectedPath: 'max_repayment_period_months',
      },
    ],
  });

  describe('Edit Schema & Payload Builder', () => {
    it('allows editLoanTypeSchema without company and with PERCENTAGE limit', () => {
      const res = editLoanTypeSchema.safeParse({
        ...validFixedPayload,
        company: '',
        max_loan_calculation_type: 'PERCENTAGE',
        max_loan_amount: null,
        max_loan_percentage: 250,
      });
      expect(res.success).toBe(true);
    });

    it('builds FIXED create payload with company and null percentage', () => {
      const payload = buildLoanTypePayload(validFixedPayload, { includeCompany: true });
      expect(payload.company).toBe(3);
      expect(payload.max_loan_amount).toBe('100000');
      expect(payload.max_loan_percentage).toBeNull();
      expect(payload.loan_code).toBeUndefined();
    });

    it('builds PERCENTAGE edit payload without company and null amount', () => {
      const payload = buildLoanTypePayload(
        {
          ...validFixedPayload,
          max_loan_calculation_type: 'PERCENTAGE',
          max_loan_percentage: 200,
        },
        { includeCompany: false }
      );
      expect(payload.company).toBeUndefined();
      expect(payload.max_loan_amount).toBeNull();
      expect(payload.max_loan_percentage).toBe('200');
    });
  });

  // 5. Details & Table Config Builders
  describe('Detail Sections & Table Columns Builders', () => {
    const mockRecord = {
      id: 9,
      loan_code: 'LN-PERS-01',
      loan_name: 'Personal Loan',
      max_loan_calculation_type: 'PERCENTAGE',
      max_loan_calculation_type_display: 'Percentage of Salary',
      max_loan_percentage: 200,
      interest_rate: 6,
      interest_method: 'REDUCING_BALANCE',
      interest_method_display: 'Reducing Balance',
      max_repayment_period_months: 36,
      repayment_type: 'MONTHLY',
      repayment_type_display: 'Monthly Installments',
      allow_multiple: true,
      is_active: true,
      description: 'Eligible after probation',
      company_details: { name: 'Tech Corp', short_name: 'TC' },
    };

    it('builds 3 detail sections with expected labels and values', () => {
      const sections = buildLoanTypeDetailsSections(mockRecord);
      expect(sections).toHaveLength(3);
      expect(sections[0].title).toBe('Loan Specifications');
      expect(
        sections[0].fields.some((f) => f.label === 'Loan Code' && f.value === 'LN-PERS-01')
      ).toBe(true);
      expect(
        sections[0].fields.some((f) => f.label === 'Maximum Loan' && f.value === '200% of salary')
      ).toBe(true);
      expect(sections[1].title).toBe('Repayment & Interest');
      expect(sections[2].title).toBe('Description');
    });

    it('resolves detail config title, subtitle, and stats', () => {
      expect(LOAN_TYPES_DETAIL_CONFIG.title(mockRecord)).toBe('Personal Loan');
      expect(LOAN_TYPES_DETAIL_CONFIG.subtitle(mockRecord)).toContain('LN-PERS-01');
      expect(LOAN_TYPES_DETAIL_CONFIG.status(mockRecord)).toBe('ACTIVE');
      expect(LOAN_TYPES_DETAIL_CONFIG.stats).toHaveLength(4);
    });

    it('builds 8 standard table columns', () => {
      const cols = buildLoanTypeColumns();
      expect(cols).toHaveLength(8);
      expect(cols.map((c) => c.key)).toEqual([
        'loan_code',
        'loan_name',
        'max_loan_amount',
        'interest_rate',
        'max_repayment_period_months',
        'repayment_type',
        'allow_multiple',
        'is_active',
      ]);
    });
  });
});
