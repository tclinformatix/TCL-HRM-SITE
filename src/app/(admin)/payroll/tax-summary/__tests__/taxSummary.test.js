import { describe, it, expect, vi, beforeEach } from 'vitest';
import { TAX_SUMMARY_CONFIG } from '../config/module.config';
import { formatTaxCurrency, parseProgressiveTaxBreakdown } from '../utils/taxFormatters';
import { taxSummaryApi } from '../utils/taxSummaryApi';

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

describe('Tax Summary Module', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('defines canonical module config', () => {
    expect(TAX_SUMMARY_CONFIG.featureName).toBe('tax-summary');
    expect(TAX_SUMMARY_CONFIG.apiBasePath).toBe('/api/service_payroll/tax');
    expect(TAX_SUMMARY_CONFIG.actions).toEqual(['view', 'export', 'excel_export']);
  });

  it('formats currency strings and handles empty/invalid inputs safely', () => {
    expect(formatTaxCurrency(125000.5)).toBe('125,000.50');
    expect(formatTaxCurrency('0')).toBe('0.00');
    expect(formatTaxCurrency(null)).toBe('0.00');
    expect(formatTaxCurrency('not-a-number')).toBe('0.00');
  });

  it('parses progressive tax Decimal breakdown strings accurately', () => {
    const description =
      "Progressive slab breakdown\nTotal breakdown : [{'bracket_name': 'First 350k', 'min_amount': Decimal('0.00'), 'max_amount': Decimal('350000.00'), 'tax_rate': Decimal('0.00'), 'taxable_amount': Decimal('350000.00'), 'tax_amount': Decimal('0.00')}]";

    const parsed = parseProgressiveTaxBreakdown(description);
    expect(parsed).toHaveLength(1);
    expect(parsed[0].bracket_name).toBe('First 350k');
    expect(parsed[0].max_amount).toBe('350000.00');
    expect(parseProgressiveTaxBreakdown('No breakdown here')).toBeNull();
    expect(parseProgressiveTaxBreakdown(null)).toBeNull();
  });

  it('returns empty list when company_id is missing and strips direct-view filter keys on get()', async () => {
    const emptyRes = await taxSummaryApi.get({ page: 1 });
    expect(emptyRes).toEqual({ results: [], count: 0 });
    expect(http.get).not.toHaveBeenCalled();

    http.get.mockResolvedValue({ results: [{ id: 1 }], count: 1 });
    await taxSummaryApi.get({
      company_id: '3',
      location_id: '2',
      payroll_run_id: '99',
      employee_id: 'EMP001',
      fiscal_start_year: '2026-07-01',
      fiscal_end_year: '2027-06-30',
      page: 1,
      page_size: 20,
    });

    expect(http.get).toHaveBeenCalledWith('/api/service_payroll/tax/fetch-all/', {
      params: {
        company_id: '3',
        location_id: '2',
        fiscal_start_year: '2026-07-01',
        fiscal_end_year: '2027-06-30',
        page: 1,
        page_size: 20,
      },
    });
  });

  it('routes summary endpoints via httpClient', async () => {
    http.get.mockResolvedValue({});

    await taxSummaryApi.getPayrollRunSummary(42);
    expect(http.get).toHaveBeenCalledWith('/api/service_payroll/tax/42/payroll-run-summary/');

    await taxSummaryApi.getEmployeesWithTax(42);
    expect(http.get).toHaveBeenCalledWith('/api/service_payroll/tax/employee-with-tax/', {
      params: { payroll_run_id: 42 },
    });

    await taxSummaryApi.getEmployeeTaxDetails(42, 'EMP001');
    expect(http.get).toHaveBeenCalledWith('/api/service_payroll/tax/employee-tax-details/', {
      params: { payroll_run_id: 42, employee_id: 'EMP001' },
    });
  });
});
