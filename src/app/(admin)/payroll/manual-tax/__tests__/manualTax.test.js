import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MANUAL_TAX_CONFIG } from '../config/module.config';
import {
  manualTaxCreateSchema,
  manualTaxEditSchema,
  toManualTaxPayload,
} from '../schemas/manualTaxSchema';
import { manualTaxApi } from '../utils/manualTaxApi';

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

describe('Manual Tax Module', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('defines canonical module config', () => {
    expect(MANUAL_TAX_CONFIG.featureName).toBe('manual-tax');
    expect(MANUAL_TAX_CONFIG.apiBasePath).toBe('/api/service_payroll/manual-tax');
    expect(MANUAL_TAX_CONFIG.filterKeys).toEqual([
      'location',
      'department',
      'designation_id',
      'employee',
    ]);
  });

  it('validates create payload and formats numbers properly', () => {
    const parsed = manualTaxCreateSchema.safeParse({
      company: '3',
      employee: 'EMP001',
      amount: '4500.50',
    });
    expect(parsed.success).toBe(true);
    expect(toManualTaxPayload(parsed.data, 'create')).toEqual({
      company: 3,
      employee: 'EMP001',
      amount: 4500.5,
    });
  });

  it('rejects non-positive manual tax amounts', () => {
    const zeroResult = manualTaxCreateSchema.safeParse({
      company: '3',
      employee: 'EMP001',
      amount: '0',
    });
    expect(zeroResult.success).toBe(false);

    const negResult = manualTaxEditSchema.safeParse({ amount: '-25' });
    expect(negResult.success).toBe(false);
  });

  it('formats edit payload with only amount', () => {
    const parsed = manualTaxEditSchema.safeParse({ amount: '7200' });
    expect(parsed.success).toBe(true);
    expect(toManualTaxPayload(parsed.data, 'edit')).toEqual({ amount: 7200 });
  });

  it('routes CRUD endpoints via httpClient', async () => {
    http.get.mockResolvedValue({ results: [], count: 0 });
    http.post.mockResolvedValue({ id: 4 });
    http.patch.mockResolvedValue({ id: 4 });

    await manualTaxApi.get({ company_id: '3', location_id: '2', page: 1, page_size: 20 });
    expect(http.get).toHaveBeenCalledWith('/api/service_payroll/manual-tax/fetch-all/', {
      params: { company_id: '3', location_id: '2', page: 1, page_size: 20 },
    });

    await manualTaxApi.create({ company: 3, employee: 'EMP001', amount: 3000 });
    expect(http.post).toHaveBeenCalledWith('/api/service_payroll/manual-tax/create/', {
      company: 3,
      employee: 'EMP001',
      amount: 3000,
    });

    await manualTaxApi.update(4, { amount: 3500 });
    expect(http.patch).toHaveBeenCalledWith('/api/service_payroll/manual-tax/4/update/', {
      amount: 3500,
    });
  });
});
