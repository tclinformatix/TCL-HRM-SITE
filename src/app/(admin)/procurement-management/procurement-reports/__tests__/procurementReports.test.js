import { describe, it, expect } from 'vitest';
import { getFeature } from '@/config/featuresRegistry';
import { testReportHubConfig } from '@/__tests__/testKit';
import { PROCUREMENT_REPORTS_CONFIG } from '../config/module.config';
import { procurementReportApi, REPORTS_BASE_PATH } from '../utils/procurementReportApi';
import ProcurementReportsPage from '../page.jsx';

testReportHubConfig(PROCUREMENT_REPORTS_CONFIG, procurementReportApi, {
  isHrm: false,
  sampleSlug: 'purchase-order-register',
});

describe('Procurement Reports Hub', () => {
  it('is registered in ERP_FEATURES with dependent project filter', () => {
    const feature = getFeature('procurement-reports');
    expect(feature).toBeDefined();
    expect(feature.isHrm).toBe(false);
    expect(feature.url).toBe('/procurement-management/procurement-reports');
    expect(PROCUREMENT_REPORTS_CONFIG.apiBasePath).toBe(REPORTS_BASE_PATH);
    expect(PROCUREMENT_REPORTS_CONFIG.dependentFilterKeys).toEqual(['project']);
  });

  it('exports a valid React page component', () => {
    expect(typeof ProcurementReportsPage).toBe('function');
  });
});
