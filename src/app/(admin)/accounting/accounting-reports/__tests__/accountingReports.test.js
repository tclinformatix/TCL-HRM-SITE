import { describe, it, expect, vi, beforeEach } from 'vitest';
import { erpHttp } from '@/core';
import { getFeature } from '@/config/featuresRegistry';
import { testReportHubConfig } from '@/__tests__/testKit';
import { ACCOUNTING_REPORTS_CONFIG } from '../config/module.config';
import { accountingReportApi, REPORTS_BASE_PATH } from '../utils/accountingReportApi';
import { reportApi as explorerReportApi } from '../utils/reportApi';
import AccountingReportsPage from '../page.jsx';

testReportHubConfig(ACCOUNTING_REPORTS_CONFIG, accountingReportApi, {
  isHrm: false,
  sampleSlug: 'trial-balance',
});

describe('Accounting Reports Hub & Explorer API', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('is registered in ERP_FEATURES with isHrm === false', () => {
    const feature = getFeature('accounting-reports');
    expect(feature).toBeDefined();
    expect(feature.isHrm).toBe(false);
    expect(feature.url).toBe('/accounting/accounting-reports');
    expect(ACCOUNTING_REPORTS_CONFIG.apiBasePath).toBe(REPORTS_BASE_PATH);
  });

  it('requests companies with MetadataBuilder ?static=true on erpHttp for Account Movement Explorer', async () => {
    const spy = vi.spyOn(erpHttp, 'get').mockResolvedValueOnce({ companies: [] });
    await explorerReportApi.getCompanies();
    expect(spy).toHaveBeenCalledWith(
      '/api/accounting/accounting-utils/journal-entries/utils/',
      { params: { static: 'true' } }
    );
  });

  it('exports movement PDF using company_reference_id on erpHttp.blob', async () => {
    const blob = new Blob(['pdf'], { type: 'application/pdf' });
    const spy = vi.spyOn(erpHttp, 'blob').mockResolvedValueOnce(blob);
    const result = await explorerReportApi.exportMovement({
      companyId: 'comp-ref-1',
      accountId: 'acc-10',
      startDate: '2026-01-01',
      endDate: '2026-12-31',
    });
    expect(result).toBe(blob);
    expect(spy).toHaveBeenCalledWith(
      '/api/accounting/report/movement/export-accounting-movement/',
      {
        params: expect.objectContaining({
          company_reference_id: 'comp-ref-1',
          account_id: 'acc-10',
          export_type: 'pdf',
        }),
      }
    );
  });

  it('exports a valid React page component', () => {
    expect(typeof AccountingReportsPage).toBe('function');
  });
});
