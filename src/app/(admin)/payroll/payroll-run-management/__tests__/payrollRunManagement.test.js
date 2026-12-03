import { describe, it, expect, vi, beforeEach } from 'vitest';
import { PAYROLL_RUN_MANAGEMENT_CONFIG } from '../config/module.config';
import {
  createPayrollRunSchema,
  editPayrollRunSchema,
  toEditPayrollRunPayload,
} from '../schemas/payrollRunSchema';
import { payrollRunApi } from '../utils/payrollRunApi';
import {
  ASSIGNMENT_REASON_LABELS,
  payrollCostCenterApi,
} from '../utils/payrollCostCenterApi';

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

describe('Payroll Run Management Module', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('defines canonical module config', () => {
    expect(PAYROLL_RUN_MANAGEMENT_CONFIG.featureName).toBe('payroll-run-management');
    expect(PAYROLL_RUN_MANAGEMENT_CONFIG.filterKeys).toEqual([
      'location',
      'pay_period',
      'status',
      'start_date',
      'end_date',
    ]);
    expect(PAYROLL_RUN_MANAGEMENT_CONFIG.defaultPageSize).toBe(10);
  });

  it('validates edit & create schemas and builds edit payload cleanly', () => {
    expect(editPayrollRunSchema.safeParse({ run_name: '   ', notes: '' }).success).toBe(false);

    const parsedEdit = editPayrollRunSchema.safeParse({
      run_name: '  November 2026 Payroll  ',
      notes: '  Updated run  ',
    });
    expect(parsedEdit.success).toBe(true);

    expect(
      toEditPayrollRunPayload(parsedEdit.data, {
        company: 3,
        pay_period: 12,
        locations: [{ id: 1 }, { id: 2 }],
      })
    ).toEqual({
      company: 3,
      location: [1, 2],
      pay_period: 12,
      run_name: 'November 2026 Payroll',
      notes: 'Updated run',
    });

    expect(
      createPayrollRunSchema.safeParse({
        company: '3',
        run_name: 'Dec 2026',
        pay_period: '13',
        location: [],
      }).success
    ).toBe(false);
  });

  it('routes payrollRunApi endpoints cleanly via httpClient', async () => {
    http.get.mockResolvedValue({ results: [], count: 0 });
    http.post.mockResolvedValue({ id: 99 });

    await payrollRunApi.get({ companyId: '3', page: 1, pageSize: 10, status: 'APPROVED' });
    expect(http.get).toHaveBeenCalledWith('/api/service_payroll/payroll-runs/fetch/', {
      params: { company_id: '3', page: 1, page_size: 10, status: 'APPROVED' },
    });

    await payrollRunApi.statusSummary({ companyId: '3' });
    expect(http.get).toHaveBeenCalledWith('/api/service_payroll/payroll-runs/status-summary/', {
      params: { company_id: '3' },
    });

    await payrollRunApi.getDetail(99);
    expect(http.get).toHaveBeenCalledWith('/api/service_payroll/payroll-runs/99/detail/');

    await payrollRunApi.finalize(99);
    expect(http.post).toHaveBeenCalledWith('/api/service_payroll/payroll-runs/99/finalize/');

    await expect(payrollRunApi.fetchEmployeesDueLoan('', 99)).rejects.toThrow(
      'company_id is required'
    );
  });

  it('routes payrollCostCenterApi to ERP accounting endpoints', async () => {
    http.get.mockResolvedValue({ count: 0 });
    http.post.mockResolvedValue({ ok: true });

    await payrollCostCenterApi.getUnassigned(3);
    expect(http.get).toHaveBeenCalledWith(
      expect.stringContaining('/api/accounting/payroll-employee-cost-center/unassigned-employees/'),
      { params: { company_reference_id: 3 } }
    );

    await payrollCostCenterApi.bulkAssign('erp-uuid', [{ employee: 'TCL101', cost_center: 'CC1' }]);
    expect(http.post).toHaveBeenCalledWith(
      expect.stringContaining('/api/accounting/payroll-employee-cost-center/bulk-assign/'),
      { company: 'erp-uuid', assignments: [{ employee: 'TCL101', cost_center: 'CC1' }] }
    );

    expect(ASSIGNMENT_REASON_LABELS.NO_COST_CENTER).toBeTruthy();
  });
});
