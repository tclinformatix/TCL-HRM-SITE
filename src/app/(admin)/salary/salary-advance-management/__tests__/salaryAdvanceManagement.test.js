import { describe, it, expect, vi, beforeEach } from 'vitest';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { http } from '@/utils/httpClient';

import { SALARY_ADVANCE_MANAGEMENT_CONFIG } from '../config/module.config';
import { SALARY_ADVANCE_DETAIL_CONFIG } from '../config/detail.config';
import { salaryAdvanceApi } from '../utils/salaryAdvanceApi';
import { salaryAdvanceSchema, editSalaryAdvanceSchema } from '../schemas/salaryAdvanceSchema';
import { buildSalaryAdvanceDetailsSections } from '../hooks/useSalaryAdvanceDetailsConfig';
import { buildEmployeeAdvanceHistoryColumns, resolveAdvanceUrlHelper } from '../hooks/useEmployeeAdvanceHistoryTableConfig';
import { buildRecoveryScheduleColumns, buildRecoveryScheduleFooterCells } from '../hooks/useRecoveryScheduleTableConfig';

describe('Salary Advance Management Module (Refactored)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  // 1. Generalized Config Contract Test
  testModuleConfig(SALARY_ADVANCE_MANAGEMENT_CONFIG);

  // 2. Generalized API Contract Test
  testCrudApi(salaryAdvanceApi, {
    basePath: SALARY_ADVANCE_MANAGEMENT_CONFIG.apiBasePath,
    methods: ['get', 'getById', 'create', 'update', 'delete'],
  });

  // 3. Specialized Salary Advance API Endpoint Tests
  describe('Specialized Advance Workflow API Endpoints', () => {
    it('fetches importable emergency records via GET /importable-emergency-records/', async () => {
      const getSpy = vi.spyOn(http, 'get').mockResolvedValue({ results: [] });
      const res = await salaryAdvanceApi.getImportableEmergencyRecords({ companyId: '1', search: 'john' });
      expect(getSpy).toHaveBeenCalledWith(
        `${SALARY_ADVANCE_MANAGEMENT_CONFIG.apiBasePath}/importable-emergency-records/`,
        expect.objectContaining({
          params: expect.objectContaining({ company_id: '1', search: 'john', page: 1, page_size: 50 }),
        })
      );
      expect(res).toEqual({ results: [] });
    });

    it('fetches company statistics via GET /company-statistics/', async () => {
      const getSpy = vi.spyOn(http, 'get').mockResolvedValue({ total_advances: 15 });
      const res = await salaryAdvanceApi.getCompanyStatistics({ companyId: '2', pay_period_id: '10' });
      expect(getSpy).toHaveBeenCalledWith(
        `${SALARY_ADVANCE_MANAGEMENT_CONFIG.apiBasePath}/company-statistics/`,
        expect.objectContaining({
          params: expect.objectContaining({ company_id: '2', pay_period_id: '10' }),
        })
      );
      expect(res).toEqual({ total_advances: 15 });
    });

    it('fetches employee statistics via GET /employee-statistics/', async () => {
      const getSpy = vi.spyOn(http, 'get').mockResolvedValue({ current_advance: {} });
      const res = await salaryAdvanceApi.getEmployeeStatistics(12, 'EMP99');
      expect(getSpy).toHaveBeenCalledWith(
        `${SALARY_ADVANCE_MANAGEMENT_CONFIG.apiBasePath}/employee-statistics/`,
        expect.objectContaining({
          params: expect.objectContaining({ advance_id: 12, employee_id: 'EMP99' }),
        })
      );
      expect(res).toEqual({ current_advance: {} });
    });

    it('fetches disbursements via GET /disbursements/', async () => {
      const getSpy = vi.spyOn(http, 'get').mockResolvedValue({ disbursements: [] });
      const res = await salaryAdvanceApi.getDisbursements(88);
      expect(getSpy).toHaveBeenCalledWith(
        `${SALARY_ADVANCE_MANAGEMENT_CONFIG.apiBasePath}/88/disbursements/`
      );
      expect(res).toEqual({ disbursements: [] });
    });

    it('fetches ERP bank accounts via GET /erp-bank-accounts/', async () => {
      const getSpy = vi.spyOn(http, 'get').mockResolvedValue([{ id: 1, account_name: 'Main Bank' }]);
      const res = await salaryAdvanceApi.getErpBankAccounts(5);
      expect(getSpy).toHaveBeenCalledWith(
        `${SALARY_ADVANCE_MANAGEMENT_CONFIG.apiBasePath}/erp-bank-accounts/`,
        expect.objectContaining({
          params: { company_id: 5 },
        })
      );
      expect(res).toEqual([{ id: 1, account_name: 'Main Bank' }]);
    });

    it('disburses single advance via POST /disburse/', async () => {
      const postSpy = vi.spyOn(http, 'post').mockResolvedValue({ voucher_no: 'V-ADV-01' });
      const payload = { amount: 15000, account_id: '2' };
      const res = await salaryAdvanceApi.disburse(88, payload);
      expect(postSpy).toHaveBeenCalledWith(
        `${SALARY_ADVANCE_MANAGEMENT_CONFIG.apiBasePath}/88/disburse/`,
        payload
      );
      expect(res).toEqual({ voucher_no: 'V-ADV-01' });
    });

    it('disburses batch advances via POST /disburse-batch/', async () => {
      const postSpy = vi.spyOn(http, 'post').mockResolvedValue({ voucher_no: 'V-ADV-BATCH' });
      const items = [{ id: 1 }, { id: 2 }];
      const res = await salaryAdvanceApi.disburseBatch(items, { account_id: '10' });
      expect(postSpy).toHaveBeenCalledWith(
        `${SALARY_ADVANCE_MANAGEMENT_CONFIG.apiBasePath}/disburse-batch/`,
        { account_id: '10', items }
      );
      expect(res).toEqual({ voucher_no: 'V-ADV-BATCH' });
    });

    it('voids disbursement via POST /void-disbursement/', async () => {
      const postSpy = vi.spyOn(http, 'post').mockResolvedValue({ success: true });
      const res = await salaryAdvanceApi.voidDisbursement(99, { reason: 'Wrong account' });
      expect(postSpy).toHaveBeenCalledWith(
        `${SALARY_ADVANCE_MANAGEMENT_CONFIG.apiBasePath}/99/void-disbursement/`,
        { reason: 'Wrong account' }
      );
      expect(res).toEqual({ success: true });
    });

    it('submits advance for approval via POST /submit/', async () => {
      const postSpy = vi.spyOn(http, 'post').mockResolvedValue({ status: 'PENDING' });
      const res = await salaryAdvanceApi.submit(88);
      expect(postSpy).toHaveBeenCalledWith(
        `${SALARY_ADVANCE_MANAGEMENT_CONFIG.apiBasePath}/88/submit/`
      );
      expect(res).toEqual({ status: 'PENDING' });
    });

    it('returns the statement PDF path correctly', () => {
      const path = salaryAdvanceApi.statementPdfPath(42);
      expect(path).toBe(`${SALARY_ADVANCE_MANAGEMENT_CONFIG.apiBasePath}/reports/42/advance-detail/`);
    });
  });

  // 4. Zod Schema Validation Tests
  describe('Zod Schema Validation', () => {
    const validPayload = {
      employee: 'EMP001',
      advance_amount: 25000,
      advance_date: '2026-01-15',
      recovery_start_period: '2026-02',
      recovery_installments: 5,
      reason: 'Medical emergency',
      remarks: 'Urgent',
    };

    testZodSchema(salaryAdvanceSchema, {
      validPayload,
      invalidPayloads: [
        {
          description: 'rejects missing employee',
          payload: { ...validPayload, employee: '' },
          expectedPath: 'employee',
        },
        {
          description: 'rejects zero or negative advance_amount',
          payload: { ...validPayload, advance_amount: -500 },
          expectedPath: 'advance_amount',
        },
        {
          description: 'rejects missing reason',
          payload: { ...validPayload, reason: '' },
          expectedPath: 'reason',
        },
        {
          description: 'rejects non-positive recovery_installments',
          payload: { ...validPayload, recovery_installments: 0 },
          expectedPath: 'recovery_installments',
        },
        {
          description: 'rejects future advance_date',
          payload: { ...validPayload, advance_date: '2099-12-31' },
          expectedPath: 'advance_date',
        },
      ],
    });

    it('validates editSalaryAdvanceSchema with valid data', () => {
      const editData = {
        advance_amount: 10000,
        advance_date: '2026-01-10',
        recovery_start_period: '5',
        recovery_installments: 2,
        reason: 'Relocation expenses',
      };
      const result = editSalaryAdvanceSchema.safeParse(editData);
      expect(result.success).toBe(true);
    });
  });

  // 5. Details Section Config Builder Tests
  describe('Details Section Config Builder', () => {
    it('generates expected section configs from details payload', () => {
      const sampleDetails = {
        id: 77,
        advance_amount: '50000.00',
        total_recovered: '20000.00',
        remaining_balance: '30000.00',
        advance_date: '2026-02-01',
        status: 'DISBURSED',
        status_display: 'Disbursed',
        recovery_start_period_name: 'February 2026',
        recovery_installments: 5,
        installment_amount: '10000.00',
        reason: 'House rent advance',
        remarks: 'Approved by HR',
        created_at: '2026-01-20T10:00:00Z',
        employee_details: {
          employee_full_name: 'Rahim Khan',
          employee_id: 'TCL100',
          designation: 'Senior Engineer',
          department: 'Construction',
          company_name: 'Tanvir Constructions',
        },
      };

      const sections = buildSalaryAdvanceDetailsSections(sampleDetails);
      expect(sections).toHaveLength(5);

      // Section 1: Employee
      expect(sections[0].title).toBe('Employee Information');
      expect(sections[0].fields.find((f) => f.label === 'Employee Name')?.value).toBe('Rahim Khan');
      expect(sections[0].fields.find((f) => f.label === 'Employee ID')?.value).toBe('TCL100');

      // Section 2: Advance
      expect(sections[1].title).toBe('Advance Details');
      expect(sections[1].fields.find((f) => f.label === 'Advance Amount')?.value).toBe('50000.00');
      expect(sections[1].fields.find((f) => f.label === 'Recovery Start Period')?.value).toBe('February 2026');

      // Section 3: Recovery Summary
      expect(sections[2].title).toBe('Recovery Summary');
      expect(sections[2].fields.find((f) => f.label === 'Total Recovered')?.value).toBe('20000.00');
      expect(sections[2].fields.find((f) => f.label === 'Remaining Balance')?.value).toBe('30000.00');
      expect(sections[2].fields.find((f) => f.label === 'Recovery Progress')?.value).toBe('40.0%');
    });

    it('handles empty details safely', () => {
      const sections = buildSalaryAdvanceDetailsSections({});
      expect(sections).toHaveLength(5);
      expect(sections[0].fields.find((f) => f.label === 'Employee Name')?.value).toBe('—');
    });
  });

  // 6. Tab Table Configuration Contracts
  describe('Tab Table Configurations (Dedicated Hooks)', () => {
    describe('useEmployeeAdvanceHistoryTableConfig', () => {
      it('builds columns with advance, date, amount, recovered, outstanding, progress and status', () => {
        const columns = buildEmployeeAdvanceHistoryColumns({ companyId: '5' });
        expect(columns).toBeInstanceOf(Array);
        expect(columns.map((c) => c.key)).toEqual([
          'advance',
          'advance_date',
          'advance_amount',
          'recovered_amount',
          'remaining_balance',
          'progress',
          'status',
        ]);
      });

      it('resolves default advance URL and custom getRowUrl', () => {
        const defaultUrl = resolveAdvanceUrlHelper({ id: 12 }, { companyId: '5' });
        expect(defaultUrl).toBe('/salary/salary-advance-management/12?company_id=5');

        const customGetRowUrl = (id) => `/salary/my-advances/${id}`;
        const customUrl = resolveAdvanceUrlHelper({ id: 99 }, { getRowUrl: customGetRowUrl });
        expect(customUrl).toBe('/salary/my-advances/99');
      });
    });

    describe('useRecoveryScheduleTableConfig', () => {
      it('builds recovery schedule columns with correct keys and alignment', () => {
        const columns = buildRecoveryScheduleColumns({ companyId: '10' });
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
        const footer = buildRecoveryScheduleFooterCells({ due: 15000, collected: 10000 });
        expect(footer).toHaveLength(4);
        expect(footer[0].content).toBe('Total');
        expect(footer[0].colSpan).toBe(2);
        expect(footer[1].align).toBe('end');
        expect(footer[2].align).toBe('end');
      });
    });
  });

  // 7. Declarative Details Config & Headroom / Model History Contracts
  describe('Details Config & Additional API Contracts', () => {
    it('resolves SALARY_ADVANCE_DETAIL_CONFIG title, subtitle, stats, and tabs cleanly', () => {
      const record = {
        id: 51,
        employee: 'EMP01',
        advance_amount: '30000',
        total_recovered: '15000',
        remaining_balance: '15000',
        recovery_installments: 1,
        status: 'DISBURSED',
        status_display: 'Disbursed',
        employee_details: { employee_full_name: 'Karim Ahmed', employee_id: 'EMP01' },
      };
      expect(SALARY_ADVANCE_DETAIL_CONFIG.guideId).toBe('salary-advance-management/detail');
      expect(SALARY_ADVANCE_DETAIL_CONFIG.title(record)).toBe('Karim Ahmed');
      expect(SALARY_ADVANCE_DETAIL_CONFIG.subtitle(record)).toContain('Employee ID: EMP01');
      expect(SALARY_ADVANCE_DETAIL_CONFIG.stats).toHaveLength(4);
      expect(SALARY_ADVANCE_DETAIL_CONFIG.stats[3].value(record)).toBe('50.0%');
      expect(SALARY_ADVANCE_DETAIL_CONFIG.stats[3].sub(record)).toBe('Repaid from one salary');
      expect(SALARY_ADVANCE_DETAIL_CONFIG.tabs.map((t) => t.key)).toEqual(['current', 'past']);

      const converted = { ...record, status: 'CONVERTED' };
      expect(SALARY_ADVANCE_DETAIL_CONFIG.stats[3].value(converted)).toBe('100.0%');
      expect(SALARY_ADVANCE_DETAIL_CONFIG.stats[3].sub(converted)).toBe('Nothing to recover');
    });

    it('routes collection-level history to /history/ and record-level to /{id}/history/', async () => {
      const getSpy = vi.spyOn(http, 'get').mockResolvedValue({});
      await salaryAdvanceApi.getHistory();
      expect(getSpy).toHaveBeenCalledWith(`${SALARY_ADVANCE_MANAGEMENT_CONFIG.apiBasePath}/history/`);

      await salaryAdvanceApi.getHistory(51);
      expect(getSpy).toHaveBeenCalledWith(
        `${SALARY_ADVANCE_MANAGEMENT_CONFIG.apiBasePath}/51/history/`
      );
    });

    it('serializes loanAdjustments and outstandingSkips in getAdvanceHeadroom', async () => {
      const getSpy = vi.spyOn(http, 'get').mockResolvedValue({ headroom: {} });
      await salaryAdvanceApi.getAdvanceHeadroom({
        employeeId: 'EMP01',
        recoveryStartPeriod: '12',
        loanAdjustments: [{ loan: 3, amount: 0 }],
        outstandingSkips: [9],
      });
      expect(getSpy).toHaveBeenCalledWith(
        `${SALARY_ADVANCE_MANAGEMENT_CONFIG.apiBasePath}/advance-headroom/`,
        {
          params: {
            employee: 'EMP01',
            recovery_start_period: '12',
            loan_adjustments: JSON.stringify([{ loan: 3, amount: 0 }]),
            outstanding_skips: JSON.stringify([9]),
          },
        }
      );
    });
  });
});


