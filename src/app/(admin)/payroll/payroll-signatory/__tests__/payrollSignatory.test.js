import { describe, it, expect, vi, beforeEach } from 'vitest';
import { FEATURE_KEYS, FEATURES_REGISTRY } from '@/config/featuresRegistry';
import { PAYROLL_SIGNATORY_CONFIG } from '../config/module.config';
import {
  payrollSignatorySchema,
  toPayrollSignatoryPayload,
} from '../schemas/payrollSignatorySchema';
import { payrollSignatoryApi } from '../utils/payrollSignatoryApi';

vi.mock('@/utils/httpClient', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    http: {
      get: vi.fn(),
      post: vi.fn(),
      put: vi.fn(),
      patch: vi.fn(),
      delete: vi.fn(),
    },
  };
});

import { http } from '@/utils/httpClient';

describe('Payroll Signatory Module (HRM Arch B)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('registers canonical HRM feature and module config', () => {
    const feat = FEATURES_REGISTRY[FEATURE_KEYS.PAYROLL_SIGNATORY];
    expect(feat).toBeDefined();
    expect(feat.isHrm).toBe(true);
    expect(feat.url).toBe('/payroll/payroll-signatory');
    expect(PAYROLL_SIGNATORY_CONFIG.featureName).toBe('payroll-signatory');
    expect(PAYROLL_SIGNATORY_CONFIG.actions).toEqual(['view', 'create', 'update', 'delete']);
  });

  it('validates signatory layer form schema and rejects invalid/duplicate entries', () => {
    const ok = payrollSignatorySchema.safeParse({
      company: '5',
      signatory_layer: '2',
      employee_ids: ['EMP-001', 'EMP-002'],
    });
    expect(ok.success).toBe(true);

    expect(
      payrollSignatorySchema.safeParse({
        company: '',
        signatory_layer: '1',
        employee_ids: ['EMP-001'],
      }).success
    ).toBe(false);

    expect(
      payrollSignatorySchema.safeParse({
        company: '5',
        signatory_layer: '0',
        employee_ids: ['EMP-001'],
      }).success
    ).toBe(false);

    expect(
      payrollSignatorySchema.safeParse({
        company: '5',
        signatory_layer: '1',
        employee_ids: [],
      }).success
    ).toBe(false);

    expect(
      payrollSignatorySchema.safeParse({
        company: '5',
        signatory_layer: '1',
        employee_ids: ['EMP-001', 'EMP-001'],
      }).success
    ).toBe(false);
  });

  it('serializes validated values into backend payload contract preserving employee ID types', () => {
    const lookup = new Map([
      ['101', 101],
      ['EMP-02', 'EMP-02'],
    ]);
    const payload = toPayrollSignatoryPayload(
      {
        company: '7',
        signatory_layer: '3',
        employee_ids: ['101', 'EMP-02', '101'],
      },
      lookup
    );
    expect(payload).toEqual({
      company_id: '7',
      signatory_layer: 3,
      employee_ids: [101, 'EMP-02'],
    });
  });

  it('routes CRUD and lookup calls through HRM http client', async () => {
    http.get.mockResolvedValue([{ id: 1 }]);
    http.post.mockResolvedValue({ id: 2 });
    http.put.mockResolvedValue({ id: 2 });
    http.delete.mockResolvedValue({});

    await payrollSignatoryApi.getAll();
    expect(http.get).toHaveBeenCalledWith(
      '/api/service_payroll/payroll-signatory-layers/fetch-all/'
    );

    await payrollSignatoryApi.getCompanies();
    expect(http.get).toHaveBeenCalledWith('/api/business_company/company/fetch-all/');

    await payrollSignatoryApi.getCompanyEmployees('5');
    expect(http.get).toHaveBeenCalledWith('/api/employee/employees/fetch-all/', {
      params: { company_id: '5' },
    });

    const body = { company_id: '5', signatory_layer: 1, employee_ids: ['EMP-1'] };
    await payrollSignatoryApi.create(body);
    expect(http.post).toHaveBeenCalledWith(
      '/api/service_payroll/payroll-signatory-layers/create/',
      body
    );

    await payrollSignatoryApi.update(9, body);
    expect(http.put).toHaveBeenCalledWith(
      '/api/service_payroll/payroll-signatory-layers/9/update/',
      body
    );

    await payrollSignatoryApi.delete(9);
    expect(http.delete).toHaveBeenCalledWith(
      '/api/service_payroll/payroll-signatory-layers/9/delete/'
    );
  });
});
