import { describe, it, expect, vi, beforeEach } from 'vitest';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { http } from '@/utils/httpClient';

import { LOAN_CALCULATOR_CONFIG } from '../config/module.config';
import { loanCalculatorApi } from '../utils/loanCalculatorApi';
import {
  installmentSchema,
  scheduleSchema,
  eligibilitySchema,
  createEligibilitySchema,
  settlementSchema,
} from '../schemas/loanCalculatorSchema';
import { buildScheduleColumns } from '../hooks/useScheduleTableConfig';

describe('Loan Calculator Module (Refactored)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  // 1. Generalized Config Contract Test
  testModuleConfig(LOAN_CALCULATOR_CONFIG);

  // 2. Calculator API Endpoint Contract Tests
  describe('Loan Calculator API Contract', () => {
    it('fetches utils with normalized company_id param', async () => {
      const getSpy = vi.spyOn(http, 'get').mockResolvedValueOnce({ companies: [] });
      await loanCalculatorApi.getUtils({ company: '4', employee: 'true' });
      expect(getSpy).toHaveBeenCalledWith(`${LOAN_CALCULATOR_CONFIG.apiBasePath}/utils/`, {
        params: { company_id: '4', employee: 'true' },
      });
    });

    it('calculates installment via POST /calculate-installment/', async () => {
      const payload = {
        loan_amount: 100000,
        interest_rate: 12,
        total_installments: 24,
        calculation_method: 'simple',
      };
      const postSpy = vi.spyOn(http, 'post').mockResolvedValueOnce({ installment_amount: 5166.67 });
      const res = await loanCalculatorApi.calculateInstallment(payload);
      expect(postSpy).toHaveBeenCalledWith(
        `${LOAN_CALCULATOR_CONFIG.apiBasePath}/calculate-installment/`,
        payload
      );
      expect(res.installment_amount).toBe(5166.67);
    });

    it('generates amortization schedule via POST /generate-schedule/', async () => {
      const payload = {
        loan_amount: 50000,
        interest_rate: 8,
        total_installments: 12,
        start_date: '2026-03-01',
        calculation_method: 'compound',
      };
      const postSpy = vi.spyOn(http, 'post').mockResolvedValueOnce({ schedule: [], summary: {} });
      await loanCalculatorApi.generateSchedule(payload);
      expect(postSpy).toHaveBeenCalledWith(
        `${LOAN_CALCULATOR_CONFIG.apiBasePath}/generate-schedule/`,
        payload
      );
    });

    it('checks eligibility via POST /check-eligibility/', async () => {
      const payload = {
        employee_id: 'EMP-01',
        loan_type_id: '3',
        requested_amount: 40000,
        total_installments: 12,
      };
      const postSpy = vi.spyOn(http, 'post').mockResolvedValueOnce({ eligible: true });
      await loanCalculatorApi.checkEligibility(payload);
      expect(postSpy).toHaveBeenCalledWith(
        `${LOAN_CALCULATOR_CONFIG.apiBasePath}/check-eligibility/`,
        payload
      );
    });

    it('calculates early settlement via POST /{loanId}/early-settlement/', async () => {
      const payload = { settlement_date: '2026-08-01', penalty_rate: '2' };
      const postSpy = vi
        .spyOn(http, 'post')
        .mockResolvedValueOnce({ total_settlement_amount: 32000 });
      await loanCalculatorApi.earlySettlement(44, payload);
      expect(postSpy).toHaveBeenCalledWith(
        `${LOAN_CALCULATOR_CONFIG.apiBasePath}/44/early-settlement/`,
        payload
      );
    });
  });

  // 3. Zod Schema Validation Tests
  testZodSchema(installmentSchema, {
    validPayload: {
      loan_amount: 100000,
      interest_rate: 10,
      total_installments: 24,
      calculation_method: 'simple',
    },
    invalidCases: [
      {
        description: 'zero loan amount',
        payload: { loan_amount: 0, interest_rate: 10, total_installments: 24, calculation_method: 'simple' },
        expectedPath: 'loan_amount',
      },
      {
        description: 'negative interest rate',
        payload: { loan_amount: 100000, interest_rate: -1, total_installments: 24, calculation_method: 'simple' },
        expectedPath: 'interest_rate',
      },
      {
        description: 'zero installments',
        payload: { loan_amount: 100000, interest_rate: 10, total_installments: 0, calculation_method: 'simple' },
        expectedPath: 'total_installments',
      },
    ],
  });

  testZodSchema(scheduleSchema, {
    validPayload: {
      loan_amount: 100000,
      interest_rate: 10,
      total_installments: 12,
      start_date: '2026-04-01',
      calculation_method: 'compound',
    },
    invalidCases: [
      {
        description: 'missing start date',
        payload: {
          loan_amount: 100000,
          interest_rate: 10,
          total_installments: 12,
          start_date: '',
          calculation_method: 'compound',
        },
        expectedPath: 'start_date',
      },
    ],
  });

  testZodSchema(eligibilitySchema, {
    validPayload: {
      employee_id: 'EMP-10',
      loan_type_id: '2',
      requested_amount: 50000,
      total_installments: 12,
    },
    invalidCases: [
      {
        description: 'missing employee_id',
        payload: { employee_id: '', loan_type_id: '2', requested_amount: 50000, total_installments: 12 },
        expectedPath: 'employee_id',
      },
      {
        description: 'null employee_id',
        payload: { employee_id: null, loan_type_id: '2', requested_amount: 50000, total_installments: 12 },
        expectedPath: 'employee_id',
      },
      {
        description: 'missing loan_type_id',
        payload: { employee_id: 'EMP-10', loan_type_id: '', requested_amount: 50000, total_installments: 12 },
        expectedPath: 'loan_type_id',
      },
      {
        description: 'null loan_type_id',
        payload: { employee_id: 'EMP-10', loan_type_id: null, requested_amount: 50000, total_installments: 12 },
        expectedPath: 'loan_type_id',
      },
    ],
  });

  describe('Eligibility Ceiling Validations & Settlement Schema', () => {
    it('enforces fixed max_loan_amount and max_repayment_period_months ceilings', () => {
      const schema = createEligibilitySchema({
        max_loan_calculation_type: 'FIXED',
        max_loan_amount: 50000,
        max_repayment_period_months: 12,
      });

      const overAmount = schema.safeParse({
        employee_id: 'EMP-1',
        loan_type_id: '2',
        requested_amount: 60000,
        total_installments: 12,
      });
      expect(overAmount.success).toBe(false);
      expect(overAmount.error.issues[0].path).toContain('requested_amount');

      const overTenure = schema.safeParse({
        employee_id: 'EMP-1',
        loan_type_id: '2',
        requested_amount: 40000,
        total_installments: 24,
      });
      expect(overTenure.success).toBe(false);
      expect(overTenure.error.issues[0].path).toContain('total_installments');
    });

    it('skips fixed amount ceiling when loan type is PERCENTAGE', () => {
      const schema = createEligibilitySchema({
        max_loan_calculation_type: 'PERCENTAGE',
        max_loan_percentage: 200,
        max_loan_amount: 50000,
        max_repayment_period_months: 24,
      });
      const res = schema.safeParse({
        employee_id: 'EMP-1',
        loan_type_id: '2',
        requested_amount: 500000,
        total_installments: 18,
      });
      expect(res.success).toBe(true);
    });

    it('validates settlement schema and rejects negative penalty_rate', () => {
      expect(
        settlementSchema.safeParse({
          loan_id: '15',
          settlement_date: '2026-07-01',
          penalty_rate: 2.5,
        }).success
      ).toBe(true);

      const bad = settlementSchema.safeParse({
        loan_id: '15',
        settlement_date: '2026-07-01',
        penalty_rate: -1,
      });
      expect(bad.success).toBe(false);
      expect(bad.error.issues[0].path).toContain('penalty_rate');
    });
  });

  // 4. Schedule Sub-Table Columns Contract
  describe('Schedule Table Columns Builder', () => {
    it('builds 6 amortization schedule columns', () => {
      const cols = buildScheduleColumns();
      expect(cols).toHaveLength(6);
      expect(cols.map((c) => c.key)).toEqual([
        'installment_number',
        'due_date',
        'installment_amount',
        'principal_amount',
        'interest_amount',
        'balance_after',
      ]);
    });
  });
});
