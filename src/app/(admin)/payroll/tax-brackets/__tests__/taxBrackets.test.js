import { describe, it, expect, vi, beforeEach } from 'vitest';
import { TAX_BRACKETS_CONFIG } from '../config/module.config';
import { taxBracketSchema, toTaxBracketPayload } from '../schemas/taxBracketSchema';
import { taxBracketApi } from '../utils/taxBracketApi';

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

describe('Tax Brackets Module', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('defines canonical module config', () => {
    expect(TAX_BRACKETS_CONFIG.featureName).toBe('tax-brackets');
    expect(TAX_BRACKETS_CONFIG.apiBasePath).toBe('/api/service_payroll/tax-brackets');
    expect(TAX_BRACKETS_CONFIG.filterKeys).toEqual(['gender']);
    expect(TAX_BRACKETS_CONFIG.hasDetailsPage).toBe(false);
  });

  it('validates a valid tax bracket and formats payload', () => {
    const parsed = taxBracketSchema.safeParse({
      company: '3',
      gender: 'male',
      bracket_name: 'Next 100,000',
      min_amount: '350000',
      max_amount: '450000',
      tax_rate: '5',
      effective_from: '2026-07-01',
      effective_to: '2027-06-30',
      is_active: true,
    });

    expect(parsed.success).toBe(true);
    expect(toTaxBracketPayload(parsed.data)).toEqual({
      company: 3,
      gender: 'male',
      bracket_name: 'Next 100,000',
      min_amount: '350000.00',
      max_amount: '450000.00',
      tax_rate: '5.00',
      effective_from: '2026-07-01',
      effective_to: '2027-06-30',
      is_active: true,
    });
  });

  it('allows empty max_amount for unlimited upper bracket', () => {
    const parsed = taxBracketSchema.safeParse({
      company: 3,
      gender: 'female',
      bracket_name: 'Rest of Income',
      min_amount: '1650000',
      max_amount: '',
      tax_rate: '25',
      effective_from: '2026-07-01',
      effective_to: '',
      is_active: true,
    });

    expect(parsed.success).toBe(true);
    const payload = toTaxBracketPayload(parsed.data);
    expect(payload.max_amount).toBeNull();
    expect(payload.effective_to).toBeNull();
  });

  it('rejects max_amount less than min_amount', () => {
    const parsed = taxBracketSchema.safeParse({
      company: '3',
      gender: 'male',
      bracket_name: 'Invalid Range',
      min_amount: '500000',
      max_amount: '300000',
      tax_rate: '10',
      effective_from: '2026-07-01',
      effective_to: '',
      is_active: true,
    });

    expect(parsed.success).toBe(false);
    expect(parsed.error.issues.some((i) => i.path.includes('max_amount'))).toBe(true);
  });

  it('rejects effective_to earlier than effective_from', () => {
    const parsed = taxBracketSchema.safeParse({
      company: '3',
      gender: 'male',
      bracket_name: 'Bad Dates',
      min_amount: '0',
      max_amount: '350000',
      tax_rate: '0',
      effective_from: '2026-07-01',
      effective_to: '2026-06-30',
      is_active: true,
    });

    expect(parsed.success).toBe(false);
    expect(parsed.error.issues.some((i) => i.path.includes('effective_to'))).toBe(true);
  });

  it('rejects tax_rate out of 0..100 range', () => {
    const parsed = taxBracketSchema.safeParse({
      company: '3',
      gender: 'male',
      bracket_name: 'High Rate',
      min_amount: '0',
      max_amount: '',
      tax_rate: '120',
      effective_from: '2026-07-01',
      effective_to: '',
      is_active: true,
    });

    expect(parsed.success).toBe(false);
    expect(parsed.error.issues.some((i) => i.path.includes('tax_rate'))).toBe(true);
  });

  it('routes CRUD endpoints properly via httpClient', async () => {
    http.get.mockResolvedValue({ results: [], count: 0 });
    http.patch.mockResolvedValue({ id: 9 });
    http.delete.mockResolvedValue(null);

    await taxBracketApi.get({ company_id: '3', gender: 'male', page: 1, page_size: 20 });
    expect(http.get).toHaveBeenCalledWith('/api/service_payroll/tax-brackets/fetch-all/', {
      params: { company_id: '3', gender: 'male', page: 1, page_size: 20 },
    });

    await taxBracketApi.getDetails(9);
    expect(http.get).toHaveBeenCalledWith('/api/service_payroll/tax-brackets/9/details/');

    await taxBracketApi.update(9, { tax_rate: '15.00' });
    expect(http.patch).toHaveBeenCalledWith('/api/service_payroll/tax-brackets/9/update/', {
      tax_rate: '15.00',
    });

    await taxBracketApi.delete(9);
    expect(http.delete).toHaveBeenCalledWith('/api/service_payroll/tax-brackets/9/delete/');
  });
});
