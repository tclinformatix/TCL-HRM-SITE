import { describe, it, expect, vi, beforeEach } from 'vitest';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { http } from '@/utils/httpClient';

import { LOAN_MANAGEMENT_CONFIG } from '../config/module.config';
import { loanApi } from '../utils/loanApi';
import { loanSchema, editLoanSchema } from '../schemas/loanSchema';
import { buildLoanDetailsSections } from '../hooks/useLoanDetailsConfig';
import { buildEmployeeLoanHistoryColumns, resolveLoanUrlHelper } from '../hooks/useEmployeeLoanHistoryTableConfig';
import { buildRepaymentScheduleColumns, buildRepaymentScheduleFooterCells } from '../hooks/useRepaymentScheduleTableConfig';
import { buildAmortizationScheduleColumns, buildAmortizationScheduleFooterCells } from '../hooks/useAmortizationScheduleTableConfig';

describe('Loan Management Module (Refactored)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  // 1. Generalized Config Contract Test
  testModuleConfig(LOAN_MANAGEMENT_CONFIG);

  // 2. Generalized API Contract Test
  testCrudApi(loanApi, {
    basePath: LOAN_MANAGEMENT_CONFIG.apiBasePath,
    methods: ['get', 'getById', 'create', 'update', 'delete'],
  });

  // 3. Specialized Loan API Endpoint Tests
  describe('Specialized Loan Workflow API Endpoints', () => {
    it('fetches installment schedule via GET /installment-schedule/', async () => {
      const getSpy = vi.spyOn(http, 'get').mockResolvedValue({ schedule: [] });
      const res = await loanApi.getInstallmentSchedule(42);
      expect(getSpy).toHaveBeenCalledWith(
        `${LOAN_MANAGEMENT_CONFIG.apiBasePath}/42/installment-schedule/`
      );
      expect(res).toEqual({ schedule: [] });
    });

    it('fetches company statistics via GET /company-statistics/', async () => {
      const getSpy = vi.spyOn(http, 'get').mockResolvedValue({ total_loans: 10 });
      const res = await loanApi.getCompanyStatistics({ companyId: '5', pay_period_id: '2' });
      expect(getSpy).toHaveBeenCalledWith(
        `${LOAN_MANAGEMENT_CONFIG.apiBasePath}/company-statistics/`,
        expect.objectContaining({
          params: expect.objectContaining({ company_id: '5', pay_period_id: '2' }),
        })
      );
      expect(res).toEqual({ total_loans: 10 });
    });

    it('fetches employee statistics via GET /employee-statistics/', async () => {
      const getSpy = vi.spyOn(http, 'get').mockResolvedValue({ current_loan: {} });
      const res = await loanApi.getEmployeeStatistics(101, 'EMP01');
      expect(getSpy).toHaveBeenCalledWith(
        `${LOAN_MANAGEMENT_CONFIG.apiBasePath}/employee-statistics/`,
        expect.objectContaining({
          params: expect.objectContaining({ loan_id: 101, employee_id: 'EMP01' }),
        })
      );
      expect(res).toEqual({ current_loan: {} });
    });

    it('fetches suggestive recovery date via GET /suggestive-recovery/ with employee_id', async () => {
      const getSpy = vi.spyOn(http, 'get').mockResolvedValue({ suggestive_recovery_start_date: '2026-03-01' });
      const res = await loanApi.getSuggestiveRecovery(2, 'EMP01');
      expect(getSpy).toHaveBeenCalledWith(
        `${LOAN_MANAGEMENT_CONFIG.apiBasePath}/suggestive-recovery/`,
        expect.objectContaining({
          params: expect.objectContaining({ loan_type: 2, employee_id: 'EMP01' }),
        })
      );
      expect(res).toEqual({ suggestive_recovery_start_date: '2026-03-01' });
    });

    it('fetches disbursements via GET /disbursements/', async () => {
      const getSpy = vi.spyOn(http, 'get').mockResolvedValue({ disbursements: [] });
      const res = await loanApi.getDisbursements(55);
      expect(getSpy).toHaveBeenCalledWith(
        `${LOAN_MANAGEMENT_CONFIG.apiBasePath}/55/disbursements/`
      );
      expect(res).toEqual({ disbursements: [] });
    });

    it('disburses single loan via POST /disburse/', async () => {
      const postSpy = vi.spyOn(http, 'post').mockResolvedValue({ voucher_no: 'V-100' });
      const payload = { amount: 25000, account_id: '1' };
      const res = await loanApi.disburse(55, payload);
      expect(postSpy).toHaveBeenCalledWith(
        `${LOAN_MANAGEMENT_CONFIG.apiBasePath}/55/disburse/`,
        payload
      );
      expect(res).toEqual({ voucher_no: 'V-100' });
    });

    it('disburses batch loans via POST /disburse-batch/', async () => {
      const postSpy = vi.spyOn(http, 'post').mockResolvedValue({ voucher_no: 'V-200' });
      const items = [{ id: 1 }, { id: 2 }];
      const res = await loanApi.disburseBatch(items, { account_id: '3' });
      expect(postSpy).toHaveBeenCalledWith(
        `${LOAN_MANAGEMENT_CONFIG.apiBasePath}/disburse-batch/`,
        { account_id: '3', items }
      );
      expect(res).toEqual({ voucher_no: 'V-200' });
    });

    it('voids disbursement via POST /void-disbursement/', async () => {
      const postSpy = vi.spyOn(http, 'post').mockResolvedValue({ success: true });
      const res = await loanApi.voidDisbursement(99, { reason: 'Incorrect payment' });
      expect(postSpy).toHaveBeenCalledWith(
        `${LOAN_MANAGEMENT_CONFIG.apiBasePath}/99/void-disbursement/`,
        { reason: 'Incorrect payment' }
      );
      expect(res).toEqual({ success: true });
    });

    it('generates statement PDF path correctly', () => {
      expect(loanApi.statementPdfPath(88)).toBe(
        `${LOAN_MANAGEMENT_CONFIG.apiBasePath}/reports/88/loan-detail/`
      );
    });

    it('does not declare export actions since loan management has no export', () => {
      expect(LOAN_MANAGEMENT_CONFIG.headerActions).not.toContain('export');
      expect(LOAN_MANAGEMENT_CONFIG.headerActions).not.toContain('excel_export');
      expect(loanApi.exportPdf).toBeUndefined();
      expect(loanApi.exportExcel).toBeUndefined();
    });

    it('declares MODEL_HISTORY in headerActions', () => {
      expect(LOAN_MANAGEMENT_CONFIG.headerActions).toContain('modelHistory');
    });
  });

  // 4. Generalized Zod Schema Validation Tests
  const validPayload = {
    employee: '42',
    loan_type: '1',
    loan_amount: 50000,
    loan_date: '2026-01-01',
    total_installments: 12,
    interest_rate: 5,
    repayment_start_date: '2026-02-01',
    reason: 'Personal vehicle purchase',
    remarks: 'Personal vehicle loan',
  };

  testZodSchema(loanSchema, {
    validPayload,
    invalidCases: [
      {
        description: 'missing employee selection',
        payload: { ...validPayload, employee: '' },
        expectedPath: 'employee',
        expectedError: 'required',
      },
      {
        description: 'missing loan type selection',
        payload: { ...validPayload, loan_type: '' },
        expectedPath: 'loan_type',
        expectedError: 'required',
      },
      {
        description: 'zero loan amount',
        payload: { ...validPayload, loan_amount: 0 },
        expectedPath: 'loan_amount',
        expectedError: 'greater than 0',
      },
      {
        description: 'negative loan amount',
        payload: { ...validPayload, loan_amount: -500 },
        expectedPath: 'loan_amount',
        expectedError: 'greater than 0',
      },
      {
        description: 'missing loan date',
        payload: { ...validPayload, loan_date: '' },
        expectedPath: 'loan_date',
        expectedError: 'required',
      },
      {
        description: 'zero total installments',
        payload: { ...validPayload, total_installments: 0 },
        expectedPath: 'total_installments',
        expectedError: 'greater than 0',
      },
      {
        description: 'fractional total installments',
        payload: { ...validPayload, total_installments: 6.5 },
        expectedPath: 'total_installments',
        expectedError: 'whole number',
      },
      {
        description: 'negative interest rate',
        payload: { ...validPayload, interest_rate: -2 },
        expectedPath: 'interest_rate',
        expectedError: 'cannot be negative',
      },
      {
        description: 'null employee selection',
        payload: { ...validPayload, employee: null },
        expectedPath: 'employee',
        expectedError: 'required',
      },
      {
        description: 'blank loan amount string (must not coerce to 0)',
        payload: { ...validPayload, loan_amount: '' },
        expectedPath: 'loan_amount',
        expectedError: 'must be a number',
      },
      {
        description: 'blank total installments string (must not coerce to 0)',
        payload: { ...validPayload, total_installments: '' },
        expectedPath: 'total_installments',
        expectedError: 'must be a number',
      },
      {
        description: 'repayment start date before loan date',
        payload: {
          ...validPayload,
          loan_date: '2026-05-10',
          repayment_start_date: '2026-05-01',
        },
        expectedPath: 'repayment_start_date',
        expectedError: 'cannot be before loan date',
      },
    ],
  });

  describe('Edit Loan Schema Validation', () => {
    it('permits empty/omitted employee in edit mode', () => {
      const editPayload = { ...validPayload, employee: '' };
      const parsed = editLoanSchema.safeParse(editPayload);
      expect(parsed.success).toBe(true);
    });
  });

  // 5. Details Section Config Builder Tests
  describe('buildLoanDetailsSections pure function', () => {
    const mockDetails = {
      id: 77,
      status: 'APPROVED',
      status_display: 'Approved',
      loan_type_name: 'Staff Personal Loan',
      loan_date: '2026-01-15',
      loan_amount: 100000,
      interest_rate: 6.5,
      repayment_start_date: '2026-02-01',
      total_installments: 24,
      installment_amount: 4437.5,
      total_paid: 20000,
      remaining_balance: 80000,
      remarks: 'Relocation expenses assistance',
      purpose_display: 'Home Improvement',
      reason: 'Urgent renovation requirement',
      employee_details: {
        employee_full_name: 'Sarah Connor',
        employee_id: 'EMP-007',
        designation: 'Senior Analyst',
        department: 'Operations',
        company_name: 'Tech Corp Ltd',
      },
      created_by_info: {
        employee_full_name: 'John Doe',
        employee_id: 'EMP-001',
        employee_designation: 'HR Lead',
        employee_department: 'Human Resources',
      },
    };

    it('builds standard sections with correct labels, values, and types', () => {
      const sections = buildLoanDetailsSections(mockDetails);

      expect(sections.length).toBeGreaterThanOrEqual(4);

      // 1. Employee Info Section
      const empSection = sections.find((s) => s.title === 'Employee Information');
      expect(empSection).toBeDefined();
      expect(empSection.fields.some((f) => f.label === 'Employee Name' && f.value === 'Sarah Connor')).toBe(true);
      expect(empSection.fields.some((f) => f.label === 'Employee ID' && f.value === 'EMP-007' && f.type === 'code')).toBe(true);
      expect(empSection.fields.some((f) => f.label === 'Department' && f.value === 'Operations')).toBe(true);

      // 2. Loan Details Section
      const loanSection = sections.find((s) => s.title === 'Loan Details');
      expect(loanSection).toBeDefined();
      expect(loanSection.fields.some((f) => f.label === 'Loan Amount' && f.value === 100000 && f.type === 'currency')).toBe(true);
      expect(loanSection.fields.some((f) => f.label === 'Status' && f.type === 'status')).toBe(true);

      // 3. Repayment Terms Section
      const repaySection = sections.find((s) => s.title === 'Repayment Terms');
      expect(repaySection).toBeDefined();
      expect(repaySection.fields.some((f) => f.label === 'Total Installments' && f.value === '24 Months')).toBe(true);
      expect(repaySection.fields.some((f) => f.label === 'Remaining Principal' && f.value === 80000 && f.type === 'currency')).toBe(true);

      // 4. Creator Info Section
      const creatorSection = sections.find((s) => s.title === 'Creator Information');
      expect(creatorSection).toBeDefined();
      expect(creatorSection.fields.some((f) => f.label === 'Created By' && f.value === 'John Doe')).toBe(true);

      // 5. Purpose & Reason Section
      const purposeSection = sections.find((s) => s.title === 'Purpose & Reason');
      expect(purposeSection).toBeDefined();
      expect(purposeSection.fields.some((f) => f.label === 'Purpose' && f.value === 'Home Improvement')).toBe(true);
      expect(purposeSection.fields.some((f) => f.label === "Applicant's Reason" && f.value === 'Urgent renovation requirement')).toBe(true);

      // 6. Remarks Section
      const remarksSection = sections.find((s) => s.title === 'Additional Remarks');
      expect(remarksSection).toBeDefined();
      expect(remarksSection.fields.some((f) => f.label === 'Remarks' && f.value === 'Relocation expenses assistance')).toBe(true);
    });

    it('gracefully handles missing or empty details', () => {
      const sections = buildLoanDetailsSections({});
      expect(sections).toBeInstanceOf(Array);
      expect(sections.length).toBe(3); // Employee, Loan Details, Repayment Terms always exist
    });
  });

  // 6. Tab Table Configuration Contracts
  describe('Tab Table Configurations (Dedicated Hooks)', () => {
    describe('useEmployeeLoanHistoryTableConfig', () => {
      it('builds columns with loan_type, loan_date, loan_amount, recovered_amount, remaining_balance, progress, status', () => {
        const columns = buildEmployeeLoanHistoryColumns({ companyId: '2' });
        expect(columns.map((c) => c.key)).toEqual([
          'loan_type',
          'loan_date',
          'loan_amount',
          'recovered_amount',
          'remaining_balance',
          'progress',
          'status',
        ]);
      });

      it('resolves default loan URL and custom getRowUrl', () => {
        const defaultUrl = resolveLoanUrlHelper({ id: 5 }, { companyId: '2' });
        expect(defaultUrl).toBe('/loan/loan-management/5?company_id=2');

        const customGetRowUrl = (id) => `/loan/my-loans/${id}`;
        const customUrl = resolveLoanUrlHelper({ id: 8 }, { getRowUrl: customGetRowUrl });
        expect(customUrl).toBe('/loan/my-loans/8');
      });
    });

    describe('useRepaymentScheduleTableConfig', () => {
      it('builds repayment schedule columns with correct keys and alignment', () => {
        const columns = buildRepaymentScheduleColumns({ companyId: '2' });
        expect(columns.map((c) => c.key)).toEqual([
          'pay_period_name',
          'due',
          'collected',
          'status',
          'voucher',
        ]);
        expect(columns.find((c) => c.key === 'due')?.align).toBe('end');
        expect(columns.find((c) => c.key === 'collected')?.align).toBe('end');
      });

      it('builds footer cells with calculated totals', () => {
        const footer = buildRepaymentScheduleFooterCells({ due: 50000, collected: 25000 });
        expect(footer).toHaveLength(4);
        expect(footer[0].content).toBe('Total');
        expect(footer[0].colSpan).toBe(2);
        expect(footer[1].align).toBe('end');
        expect(footer[2].align).toBe('end');
      });
    });

    describe('useAmortizationScheduleTableConfig', () => {
      it('builds amortization schedule columns with correct keys and installment number', () => {
        const columns = buildAmortizationScheduleColumns();
        expect(columns.map((c) => c.key)).toEqual([
          'installment_no',
          'due_date',
          'principal_component',
          'interest_component',
          'total_amount',
          'status',
          'recovered_in',
        ]);
        expect(columns.find((c) => c.key === 'principal_component')?.align).toBe('end');
        expect(columns.find((c) => c.key === 'interest_component')?.align).toBe('end');
        expect(columns.find((c) => c.key === 'total_amount')?.align).toBe('end');
      });

      it('builds footer cells for principal, interest and total payable', () => {
        const footer = buildAmortizationScheduleFooterCells({
          principal: 100000,
          interest: 10000,
          total_payable: 110000,
        });
        expect(footer).toHaveLength(5);
        expect(footer[0].content).toBe('Total');
        expect(footer[0].colSpan).toBe(2);
        expect(footer[1].align).toBe('end');
        expect(footer[2].align).toBe('end');
        expect(footer[3].align).toBe('end');
      });
    });
  });
});

