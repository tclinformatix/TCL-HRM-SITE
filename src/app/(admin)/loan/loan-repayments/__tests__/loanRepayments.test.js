import { describe, it, expect, vi, beforeEach } from 'vitest';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { http } from '@/utils/httpClient';

import { LOAN_REPAYMENTS_CONFIG } from '../config/module.config';
import { loanRepaymentApi } from '../utils/loanRepaymentApi';
import {
  loanRepaymentSchema,
  createLoanRepaymentSchema,
  buildLoanRepaymentPayload,
  filterLoanRepayments,
  computeRepaymentStats,
  parsePositiveIntParam,
} from '../schemas/loanRepaymentSchema';
import { buildLoanRepaymentColumns } from '../hooks/useLoanRepaymentTableConfig';

describe('Loan Repayments Module (Refactored)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  // 1. Generalized Config Contract Test
  testModuleConfig(LOAN_REPAYMENTS_CONFIG);

  it('disables update/delete actions and details page navigation (Archetype B)', () => {
    expect(LOAN_REPAYMENTS_CONFIG.actions).toEqual(['view', 'create']);
    expect(LOAN_REPAYMENTS_CONFIG.isNavigation).toBe(false);
    expect(LOAN_REPAYMENTS_CONFIG.hasDetailsPage).toBe(false);
  });

  // 2. Generalized API Contract Test
  testCrudApi(loanRepaymentApi, {
    basePath: LOAN_REPAYMENTS_CONFIG.apiBasePath,
    methods: ['get', 'create'],
  });

  describe('Loan Repayments Lookup Endpoints', () => {
    it('fetches recoverable DISBURSED/ACTIVE loans across accessible companies and normalizes employee fields', async () => {
      const getSpy = vi
        .spyOn(http, 'get')
        .mockResolvedValueOnce({ companies: [{ id: 1, name: 'TCL' }] })
        .mockResolvedValueOnce({
          results: [
            {
              id: 10,
              status: 'DISBURSED',
              remaining_balance: '15000.00',
              employee_details: { employee_full_name: 'Alice Rahman', employee_id: 'EMP-101' },
            },
            {
              id: 11,
              status: 'DISBURSED',
              remaining_balance: '0.00',
              employee_details: { employee_full_name: 'Zero Balance', employee_id: 'EMP-102' },
            },
          ],
        })
        .mockResolvedValueOnce({
          results: [
            {
              id: 10,
              status: 'ACTIVE',
              remaining_balance: '15000.00',
              employee_details: { employee_full_name: 'Alice Rahman', employee_id: 'EMP-101' },
            },
            {
              id: 12,
              status: 'ACTIVE',
              remaining_balance: '5000.00',
              employee_details: { employee_full_name: 'Bob Karim', employee_id: 'EMP-202' },
            },
          ],
        });

      const loans = await loanRepaymentApi.getApprovedLoans();

      expect(getSpy).toHaveBeenNthCalledWith(1, '/api/service_payroll/loan/utils/', {
        params: { static: true },
      });
      expect(getSpy).toHaveBeenNthCalledWith(2, '/api/service_payroll/loan/fetch/', {
        params: { company_id: 1, status: 'DISBURSED', page: 1, page_size: 200 },
      });
      expect(getSpy).toHaveBeenNthCalledWith(3, '/api/service_payroll/loan/fetch/', {
        params: { company_id: 1, status: 'ACTIVE', page: 1, page_size: 200 },
      });
      expect(loans).toHaveLength(2);
      expect(loans[0]).toMatchObject({
        id: 10,
        employee_name: 'Alice Rahman',
        employee_id: 'EMP-101',
      });
      expect(loans[1]).toMatchObject({
        id: 12,
        employee_name: 'Bob Karim',
        employee_id: 'EMP-202',
      });
    });

    it('returns empty array when no accessible companies exist', async () => {
      vi.spyOn(http, 'get').mockResolvedValueOnce({ companies: [] });
      const loans = await loanRepaymentApi.getApprovedLoans();
      expect(loans).toEqual([]);
    });

    it('fetches pay periods', async () => {
      const getSpy = vi.spyOn(http, 'get').mockResolvedValueOnce([]);
      await loanRepaymentApi.getPayPeriods();
      expect(getSpy).toHaveBeenCalledWith('/api/service_payroll/pay-periods/fetch-all/');
    });
  });

  // 3. Zod Schema Validation Tests
  const validPayload = {
    loan: '12',
    pay_period: '4',
    repayment_date: '2026-06-15',
    amount_paid: 25000,
    principal_amount: 50000,
    interest_amount: 0,
    remarks: 'Final settlement',
  };

  testZodSchema(loanRepaymentSchema, {
    validPayload,
    invalidCases: [
      {
        description: 'missing loan',
        payload: { ...validPayload, loan: '' },
        expectedPath: 'loan',
      },
      {
        description: 'null loan',
        payload: { ...validPayload, loan: null },
        expectedPath: 'loan',
      },
      {
        description: 'undefined loan',
        payload: { ...validPayload, loan: undefined },
        expectedPath: 'loan',
      },
      {
        description: 'missing pay period',
        payload: { ...validPayload, pay_period: '' },
        expectedPath: 'pay_period',
      },
      {
        description: 'null pay period',
        payload: { ...validPayload, pay_period: null },
        expectedPath: 'pay_period',
      },
      {
        description: 'missing repayment date',
        payload: { ...validPayload, repayment_date: '' },
        expectedPath: 'repayment_date',
      },
      {
        description: 'zero amount paid',
        payload: { ...validPayload, amount_paid: 0 },
        expectedPath: 'amount_paid',
      },
      {
        description: 'negative principal amount',
        payload: { ...validPayload, principal_amount: -100 },
        expectedPath: 'principal_amount',
      },
    ],
  });

  describe('Full-Balance Settlement Rule & Helpers', () => {
    const loans = [{ id: 12, remaining_balance: '25000.00', loan_amount: '50000.00' }];

    it('rejects partial payment when remaining balance differs from amount_paid', () => {
      const schema = createLoanRepaymentSchema(loans);
      const res = schema.safeParse({ ...validPayload, amount_paid: 10000 });
      expect(res.success).toBe(false);
      expect(res.error.issues[0].path).toContain('amount_paid');
      expect(res.error.issues[0].message).toContain('full remaining balance');
    });

    it('accepts full payment matching remaining balance', () => {
      const schema = createLoanRepaymentSchema(loans);
      const res = schema.safeParse(validPayload);
      expect(res.success).toBe(true);
    });

    it('forces interest_amount to 0 in buildLoanRepaymentPayload', () => {
      const payload = buildLoanRepaymentPayload({ ...validPayload, interest_amount: 99 });
      expect(payload.interest_amount).toBe(0);
      expect(payload.remarks).toBe('Final settlement');
    });

    it('filters repayments by search, pay period, and date bounds', () => {
      const rows = [
        {
          id: 1,
          employee_full_name: 'Alice Rahman',
          employee_id: 'EMP-101',
          loan_type_name: 'Personal Loan',
          pay_period: 4,
          repayment_date: '2026-06-15',
          amount_paid: 25000,
          principal_amount: 50000,
        },
        {
          id: 2,
          employee_full_name: 'Bob Karim',
          employee_id: 'EMP-202',
          loan_type_name: 'Emergency Loan',
          pay_period: 5,
          repayment_date: '2026-07-20',
          amount_paid: 10000,
          principal_amount: 10000,
        },
      ];

      expect(filterLoanRepayments(rows, { search: 'alice' })).toHaveLength(1);
      expect(filterLoanRepayments(rows, { payPeriod: '5' })).toHaveLength(1);
      expect(filterLoanRepayments(rows, { dateFrom: '2026-07-01' })).toHaveLength(1);
      expect(filterLoanRepayments(rows, { dateTo: '2026-06-30' })).toHaveLength(1);

      const stats = computeRepaymentStats(rows);
      expect(stats).toEqual({
        totalCount: 2,
        totalAmountPaid: 35000,
        totalPrincipal: 60000,
      });
    });

    it('falls back safely on invalid pagination query parameters', () => {
      expect(parsePositiveIntParam('abc', 1)).toBe(1);
      expect(parsePositiveIntParam('abc', 10)).toBe(10);
      expect(parsePositiveIntParam(null, 10)).toBe(10);
      expect(parsePositiveIntParam('0', 1)).toBe(1);
      expect(parsePositiveIntParam('-3', 10)).toBe(1);
      expect(parsePositiveIntParam('25', 10)).toBe(25);
    });

    it('builds 6 standard table columns', () => {
      const cols = buildLoanRepaymentColumns();
      expect(cols).toHaveLength(6);
      expect(cols.map((c) => c.key)).toEqual([
        'employee_full_name',
        'pay_period',
        'repayment_date',
        'amount_paid',
        'principal_amount',
        'status',
      ]);
    });
  });
});
