import { describe, it, expect } from 'vitest';
import { getFeature } from '@/config/featuresRegistry';
import { testReportHubConfig } from '@/__tests__/testKit';
import { SALES_REPORTS_CONFIG } from '../config/module.config';
import { salesReportApi, REPORTS_BASE_PATH } from '../utils/salesReportApi';
import SalesReportsPage from '../page.jsx';

testReportHubConfig(SALES_REPORTS_CONFIG, salesReportApi, {
  isHrm: false,
  sampleSlug: 'sales-register',
});

describe('Sales Reports Hub', () => {
  it('is registered in ERP_FEATURES with isHrm === false', () => {
    const feature = getFeature('sales-reports');
    expect(feature).toBeDefined();
    expect(feature.isHrm).toBe(false);
    expect(feature.url).toBe('/sales-management/sales-reports');
    expect(SALES_REPORTS_CONFIG.apiBasePath).toBe(REPORTS_BASE_PATH);
  });

  it('exports a valid React page component', () => {
    expect(typeof SalesReportsPage).toBe('function');
  });
});
