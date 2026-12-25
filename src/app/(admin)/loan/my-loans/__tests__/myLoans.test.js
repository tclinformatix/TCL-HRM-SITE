import { describe, it, expect, vi, beforeEach } from 'vitest';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { http } from '@/utils/httpClient';

import { MY_LOANS_CONFIG } from '../config/module.config';
import { myLoanApi } from '../utils/myLoanApi';
import { myLoanSchema } from '../schemas/myLoanSchema';
import { buildMyLoanDetailsSections } from '../hooks/useMyLoanDetailsConfig';

describe('My Loans Module (Refactored)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  // 1. Generalized Config Contract Test
  testModuleConfig(MY_LOANS_CONFIG);

  // 2. Generalized API Contract Test
  testCrudApi(myLoanApi, {
    basePath: MY_LOANS_CONFIG.apiBasePath,
    methods: ['get', 'getById', 'create', 'update', 'delete'],
  });

  // 3. Specialized Workflow API Tests
  describe('Specialized My Loans Workflow Endpoints', () => {
    it('fetches borrower portfolio via GET /my-portfolio/', async () => {
      const getSpy = vi.spyOn(http, 'get').mockResolvedValue({ active: [], pending: [] });
      const res = await myLoanApi.getPortfolio();
      expect(getSpy).toHaveBeenCalledWith(
        `${MY_LOANS_CONFIG.apiBasePath}/my-portfolio/`
      );
      expect(res).toEqual({ active: [], pending: [] });
    });

    it('submits loan request for approval via POST /submit/', async () => {
      const postSpy = vi.spyOn(http, 'post').mockResolvedValue({ status: 'PENDING' });
      const res = await myLoanApi.submitApproval(55);
      expect(postSpy).toHaveBeenCalledWith(
        `${MY_LOANS_CONFIG.apiBasePath}/55/submit/`
      );
      expect(res).toEqual({ status: 'PENDING' });
    });

    it('fetches installment schedule via GET /installment-schedule/', async () => {
      const getSpy = vi.spyOn(http, 'get').mockResolvedValue({ schedule: [] });
      const res = await myLoanApi.getInstallmentSchedule(55);
      expect(getSpy).toHaveBeenCalledWith(
        `${MY_LOANS_CONFIG.apiBasePath}/55/installment-schedule/`
      );
      expect(res).toEqual({ schedule: [] });
    });

    it('fetches suggestive recovery date via GET /suggestive-recovery/', async () => {
      const getSpy = vi.spyOn(http, 'get').mockResolvedValue({ date: '2026-03-01' });
      const res = await myLoanApi.getSuggestiveRecovery(2);
      expect(getSpy).toHaveBeenCalledWith(
        `${MY_LOANS_CONFIG.apiBasePath}/suggestive-recovery/`,
        expect.objectContaining({
          params: expect.objectContaining({ loan_type: 2 }),
        })
      );
      expect(res).toEqual({ date: '2026-03-01' });
    });
  });

  // 4. Zod Schema Validation Tests
  const validPayload = {
    loan_type: '1',
    loan_amount: 50000,
    loan_date: '2026-01-01',
    total_installments: 12,
    interest_rate: 5,
    repayment_start_date: '2026-02-01',
    remarks: 'Medical emergency',
    reason: 'Emergency hospital expenses',
  };

  testZodSchema(myLoanSchema, {
    validPayload,
    invalidCases: [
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
        payload: { ...validPayload, loan_amount: -100 },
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
        payload: { ...validPayload, total_installments: 4.5 },
        expectedPath: 'total_installments',
        expectedError: 'whole number',
      },
      {
        description: 'negative interest rate',
        payload: { ...validPayload, interest_rate: -1 },
        expectedPath: 'interest_rate',
        expectedError: 'cannot be negative',
      },
      {
        description: 'null loan type selection',
        payload: { ...validPayload, loan_type: null },
        expectedPath: 'loan_type',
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
          loan_date: '2026-04-15',
          repayment_start_date: '2026-04-01',
        },
        expectedPath: 'repayment_start_date',
        expectedError: 'cannot be before loan date',
      },
    ],
  });

  // 5. Details Section Config Builder Tests
  describe('buildMyLoanDetailsSections pure function', () => {
    const mockDetails = {
      id: 88,
      status: 'APPROVED',
      status_display: 'Approved',
      loan_type_name: 'Personal Advance',
      loan_date: '2026-02-10',
      loan_amount: 75000,
      interest_rate: 4.5,
      repayment_start_date: '2026-03-01',
      total_installments: 12,
      installment_amount: 6531.25,
      total_paid: 13062.5,
      remaining_balance: 61937.5,
      purpose_display: 'Home Expenses',
      reason: 'Home appliance purchase',
      remarks: 'Urgent requirement',
    };

    it('builds standard sections with correct labels, values, and types', () => {
      const sections = buildMyLoanDetailsSections(mockDetails);

      expect(sections.length).toBeGreaterThanOrEqual(2);

      // 1. Loan Details Section
      const loanSection = sections.find((s) => s.title === 'Loan Details');
      expect(loanSection).toBeDefined();
      expect(loanSection.fields.some((f) => f.label === 'Loan Amount' && f.value === 75000)).toBe(true);
      expect(loanSection.fields.some((f) => f.label === 'Interest Rate' && f.value === '4.5%')).toBe(true);
      expect(loanSection.fields.some((f) => f.label === 'Status' && f.type === 'status')).toBe(true);

      // 2. Repayment Terms Section
      const repaySection = sections.find((s) => s.title === 'Repayment Terms');
      expect(repaySection).toBeDefined();
      expect(repaySection.fields.some((f) => f.label === 'Total Installments' && f.value === '12 Months')).toBe(true);
      expect(repaySection.fields.some((f) => f.label === 'Remaining Principal' && f.value === 61937.5)).toBe(true);

      // 3. Purpose & Reason Section
      const purposeSection = sections.find((s) => s.title === 'Purpose & Reason');
      expect(purposeSection).toBeDefined();
      expect(purposeSection.fields.some((f) => f.label === 'Purpose' && f.value === 'Home Expenses')).toBe(true);
      expect(purposeSection.fields.some((f) => f.label === "Applicant's Reason" && f.value === 'Home appliance purchase')).toBe(true);

      // 4. Remarks Section
      const remarksSection = sections.find((s) => s.title === 'Additional Remarks');
      expect(remarksSection).toBeDefined();
      expect(remarksSection.fields.some((f) => f.label === 'Remarks' && f.value === 'Urgent requirement')).toBe(true);
    });

    it('gracefully handles empty details', () => {
      const sections = buildMyLoanDetailsSections({});
      expect(sections).toBeInstanceOf(Array);
      expect(sections.length).toBe(2); // Loan Details & Repayment Terms
    });
  });
});
