import { describe, it, expect } from 'vitest';
import { getFeature } from '@/config/featuresRegistry';
import { testReportHubConfig } from '@/__tests__/testKit';
import { PRODUCTION_REPORTS_CONFIG } from '../config/module.config';
import { productionReportApi, REPORTS_BASE_PATH } from '../utils/productionReportApi';
import ProductionReportsPage from '../page.jsx';

testReportHubConfig(PRODUCTION_REPORTS_CONFIG, productionReportApi, {
  isHrm: false,
  sampleSlug: 'production-wip',
});

describe('Production Reports Hub', () => {
  it('is registered in ERP_FEATURES with isHrm === false', () => {
    const feature = getFeature('production-reports');
    expect(feature).toBeDefined();
    expect(feature.isHrm).toBe(false);
    expect(feature.url).toBe('/production-management/production-reports');
    expect(PRODUCTION_REPORTS_CONFIG.apiBasePath).toBe(REPORTS_BASE_PATH);
  });

  it('exports a valid React page component', () => {
    expect(typeof ProductionReportsPage).toBe('function');
  });
});
