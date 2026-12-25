import { describe, it, expect, vi, beforeEach } from 'vitest';
import { PAYROLL_DISBURSEMENT_CONFIG } from '../config/module.config';
import {
  holdSalarySchema,
  releaseHoldSchema,
  toHoldSalaryPayload,
  toReleaseHoldPayload,
} from '../schemas/disbursementSchema';
import {
  payrollDisbursementApi,
  preselectKey,
  toModalRow,
} from '../utils/payrollDisbursementApi';

vi.mock('@/utils/httpClient', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    http: {
      get: vi.fn(),
      post: vi.fn(),
      patch: vi.fn(),
      put: vi.fn(),
      delete: vi.fn(),
    },
  };
});

import { http } from '@/utils/httpClient';

describe('Payroll Disbursement Module', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('defines canonical module config', () => {
    expect(PAYROLL_DISBURSEMENT_CONFIG.featureName).toBe('payroll-disbursement');
    expect(PAYROLL_DISBURSEMENT_CONFIG.filterKeys).toEqual(['location', 'pay_period']);
    expect(PAYROLL_DISBURSEMENT_CONFIG.defaultPageSize).toBe(10);
  });

  it('validates hold and release schemas and maps payloads accurately', () => {
    expect(holdSalarySchema.safeParse({ category: 'CLEARANCE_PENDING', reason: '' }).success).toBe(
      false
    );

    const holdOk = holdSalarySchema.safeParse({
      category: 'CLEARANCE_PENDING',
      reason: '  Awaiting exit clearance  ',
    });
    expect(holdOk.success).toBe(true);
    expect(
      toHoldSalaryPayload(holdOk.data, [{ employee_id: 'TCL101' }, { employee_id: 'TCL102' }])
    ).toEqual({
      employee_ids: ['TCL101', 'TCL102'],
      category: 'CLEARANCE_PENDING',
      reason: 'Awaiting exit clearance',
    });

    expect(releaseHoldSchema.safeParse({ note: '   ' }).success).toBe(false);
    const releaseOk = releaseHoldSchema.safeParse({ note: '  Clearance received  ' });
    expect(releaseOk.success).toBe(true);
    expect(toReleaseHoldPayload(releaseOk.data, [7, 8])).toEqual({
      hold_ids: [7, 8],
      note: 'Clearance received',
    });
  });

  it('maps modal rows and builds session preselect key', () => {
    expect(preselectKey(42)).toBe('payroll-disbursement:preselect:42');
    expect(
      toModalRow({
        employee_id: 'EMP001',
        employee_full_name: 'Jane Doe',
        is_paid: false,
        net_salary: '50000.00',
        amount_paid: '20000.00',
        outstanding: '30000.00',
        on_hold: true,
        hold: { reason: 'Audit' },
        location_id: 2,
        location_name: 'HQ',
        preferred_method: 'BANK',
      })
    ).toEqual({
      id: 'EMP001',
      employee_full_name: 'Jane Doe',
      is_paid: false,
      net_salary: '50000.00',
      amount_paid: '20000.00',
      outstanding: '30000.00',
      on_hold: true,
      hold_reason: 'Audit',
      location_id: 2,
      location_name: 'HQ',
      payment_method: 'BANK',
    });
  });

  it('routes disbursement endpoints cleanly via httpClient', async () => {
    http.get.mockResolvedValue({ results: [], count: 0 });
    http.post.mockResolvedValue({ message: 'OK' });

    await payrollDisbursementApi.get({ companyId: '3', pageSize: 10, page: 1 });
    expect(http.get).toHaveBeenCalledWith('/api/service_payroll/payroll/disbursement/runs/', {
      params: { company_id: '3', page_size: 10, page: 1 },
    });

    await payrollDisbursementApi.records(15, 'payable');
    expect(http.get).toHaveBeenCalledWith(
      '/api/service_payroll/payroll/disbursement/15/records/',
      { params: { state: 'payable' } }
    );

    await payrollDisbursementApi.disburse(15, { employee_ids: ['EMP001'] });
    expect(http.post).toHaveBeenCalledWith(
      '/api/service_payroll/payroll/disbursement/15/disburse/',
      { employee_ids: ['EMP001'] }
    );

    await payrollDisbursementApi.releaseHolds({ hold_ids: [1], note: 'Resolved' });
    expect(http.post).toHaveBeenCalledWith(
      '/api/service_payroll/payroll/disbursement/holds/release/',
      { hold_ids: [1], note: 'Resolved' }
    );
  });
});
