import { describe, it, expect, vi, beforeEach } from 'vitest';
import { PAYROLL_RECORD_MANAGEMENT_CONFIG } from '../config/module.config';
import {
  computeRecordTotals,
  exportPayrollSchema,
  payrollRecordEditSchema,
  toPayrollRecordUpdatePayload,
} from '../schemas/payrollRecordSchema';
import { payrollRecordApi } from '../utils/payrollRecordApi';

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

describe('Payroll Record Management Module', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('defines canonical module config', () => {
    expect(PAYROLL_RECORD_MANAGEMENT_CONFIG.featureName).toBe('payroll-record-management');
    expect(PAYROLL_RECORD_MANAGEMENT_CONFIG.actions).toEqual([
      'view',
      'update',
      'export',
      'analysis',
    ]);
  });

  it('validates export modal schema', () => {
    expect(
      exportPayrollSchema.safeParse({ exportType: 'summary', exportFormat: 'excel' }).success
    ).toBe(true);
    expect(
      exportPayrollSchema.safeParse({ exportType: 'statement', exportFormat: 'pdf' }).success
    ).toBe(true);
    expect(
      exportPayrollSchema.safeParse({ exportType: 'invalid', exportFormat: 'pdf' }).success
    ).toBe(false);
  });

  it('computes gross and net totals accurately on record edit payload', () => {
    const parsed = payrollRecordEditSchema.safeParse({
      base_salary: '40000',
      total_allowances: '5000',
      total_overtime: '1500',
      total_bonuses: '2000',
      total_deductions: '3500',
      tax_deductions: '2000',
      loan_deductions: '1000',
      advance_deductions: '500',
      total_working_days: '26',
      days_worked: '25',
      days_absent: '1',
      days_on_leave: '0',
      overtime_hours: '4.5',
      remarks: 'Adjusted',
    });
    expect(parsed.success).toBe(true);
    expect(computeRecordTotals(parsed.data)).toEqual({
      gross_salary: 48500,
      net_salary: 45000,
    });
    const payload = toPayrollRecordUpdatePayload(parsed.data);
    expect(payload.gross_salary).toBe(48500);
    expect(payload.net_salary).toBe(45000);
  });

  it('uses consistent Number parsing in computeRecordTotals for schema-valid numeric strings', () => {
    expect(
      computeRecordTotals({
        base_salary: '0x10',
        total_allowances: '1e2',
        total_overtime: '  ',
        total_bonuses: '',
        total_deductions: '16',
      })
    ).toEqual({
      gross_salary: 116,
      net_salary: 100,
    });
  });

  it('rejects negative numeric inputs in record edit schema', () => {
    const bad = payrollRecordEditSchema.safeParse({
      base_salary: '-100',
      total_allowances: '0',
      total_overtime: '0',
      total_bonuses: '0',
      total_deductions: '0',
      tax_deductions: '0',
      loan_deductions: '0',
      advance_deductions: '0',
      total_working_days: '26',
      days_worked: '26',
      days_absent: '0',
      days_on_leave: '0',
      overtime_hours: '0',
    });
    expect(bad.success).toBe(false);
  });

  it('routes runs, records, detail, and update endpoints via httpClient', async () => {
    http.get.mockResolvedValue({ results: [], count: 0 });
    http.put.mockResolvedValue({ id: 10 });

    await payrollRecordApi.runs({ companyId: '3', page: 1, pageSize: 15 });
    expect(http.get).toHaveBeenCalledWith('/api/service_payroll/payroll-runs/fetch-all/', {
      params: { company_id: '3', page: 1, page_size: 15 },
    });

    await payrollRecordApi.records({ payroll_run_id: 22, page: 1, pageSize: 50 });
    expect(http.get).toHaveBeenCalledWith('/api/service_payroll/payroll-records/fetch-all/', {
      params: { payroll_run_id: 22, page: 1, page_size: 50 },
    });

    await payrollRecordApi.getRecordDetail(10);
    expect(http.get).toHaveBeenCalledWith(
      '/api/service_payroll/payroll-records/10/fetch-payroll-record/'
    );

    await payrollRecordApi.updateRecord(10, { net_salary: 45000 });
    expect(http.put).toHaveBeenCalledWith(
      '/api/service_payroll/payroll-records/10/update/individual/',
      { net_salary: 45000 }
    );
  });
});
