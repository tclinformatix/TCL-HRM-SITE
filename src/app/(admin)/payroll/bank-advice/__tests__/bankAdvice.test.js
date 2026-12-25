import { describe, it, expect, vi, beforeEach } from 'vitest';
import { BANK_ADVICE_CONFIG } from '../config/module.config';
import { BANK_ADVICE_TEMPLATES_CONFIG } from '../../bank-advice-templates/config/module.config';
import bankAdviceApi, {
  ADVICE_BASE_PATH,
  TEMPLATES_BASE_PATH,
  bankAdviceTemplateApi,
  statusTone,
} from '@/utils/bankAdviceApi';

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

describe('Bank Advice & Templates Modules', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('keeps canonical configs including payroll-settings gate on templates', () => {
    expect(BANK_ADVICE_CONFIG.featureName).toBe('bank-advice');
    expect(BANK_ADVICE_CONFIG.filterKeys).toEqual(['advice_status', 'from_date', 'to_date']);
    expect(BANK_ADVICE_TEMPLATES_CONFIG.featureName).toBe('payroll-settings');
  });

  it('resolves status tones with safe secondary fallback', () => {
    expect(statusTone('DRAFT')).toBe('secondary');
    expect(statusTone('ISSUED')).toBe('info');
    expect(statusTone('DISBURSED')).toBe('success');
    expect(statusTone('CANCELLED')).toBe('danger');
    expect(statusTone('UNKNOWN')).toBe('secondary');
  });

  it('builds PDF preview paths with optional template_id', () => {
    expect(bankAdviceApi.pdfPath(12)).toBe(`${ADVICE_BASE_PATH}/12/pdf/`);
    expect(bankAdviceApi.pdfPath(12, 7)).toBe(`${ADVICE_BASE_PATH}/12/pdf/?template_id=7`);
    expect(bankAdviceTemplateApi.previewPdfPath(7)).toBe(
      `${TEMPLATES_BASE_PATH}/7/preview/pdf/`
    );
  });

  it('routes bankAdviceApi calls via httpClient', async () => {
    http.get.mockResolvedValue([]);
    http.post.mockResolvedValue({ id: 5 });

    await bankAdviceApi.list({ company_id: '3', status: 'ISSUED' });
    expect(http.get).toHaveBeenCalledWith(`${ADVICE_BASE_PATH}/`, {
      params: { company_id: '3', status: 'ISSUED' },
    });

    await bankAdviceApi.get(5);
    expect(http.get).toHaveBeenCalledWith(`${ADVICE_BASE_PATH}/5/`);

    await bankAdviceApi.issue(5);
    expect(http.post).toHaveBeenCalledWith(`${ADVICE_BASE_PATH}/5/issue/`, {});

    await bankAdviceApi.cancel(5);
    expect(http.post).toHaveBeenCalledWith(`${ADVICE_BASE_PATH}/5/cancel/`, {});
  });

  it('routes bankAdviceTemplateApi calls via httpClient', async () => {
    http.get.mockResolvedValue({ companies: [{ id: 3, name: 'TCL' }] });
    http.post.mockResolvedValue({ id: 9 });

    const companies = await bankAdviceTemplateApi.getCompanies();
    expect(companies).toEqual([{ id: 3, name: 'TCL' }]);

    await bankAdviceTemplateApi.list(3);
    expect(http.get).toHaveBeenCalledWith(`${TEMPLATES_BASE_PATH}/`, {
      params: { company_id: 3 },
    });

    await bankAdviceTemplateApi.duplicate(9, 'Copy');
    expect(http.post).toHaveBeenCalledWith(`${TEMPLATES_BASE_PATH}/9/duplicate/`, {
      name: 'Copy',
    });
  });
});
