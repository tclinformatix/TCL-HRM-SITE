import { describe, it, expect } from 'vitest';
import { getFeature } from '@/config/featuresRegistry';
import { testReportHubConfig } from '@/__tests__/testKit';
import { REQUISITION_REPORTS_CONFIG } from '../config/module.config';
import { requisitionReportApi, REPORTS_BASE_PATH } from '../utils/requisitionReportApi';
import RequisitionReportsPage from '../page.jsx';

testReportHubConfig(REQUISITION_REPORTS_CONFIG, requisitionReportApi, {
  isHrm: false,
  sampleSlug: 'requisition-register',
});

describe('Requisition Reports Hub', () => {
  it('is registered in ERP_FEATURES with dependent project filter', () => {
    const feature = getFeature('requisition-reports');
    expect(feature).toBeDefined();
    expect(feature.isHrm).toBe(false);
    expect(feature.url).toBe('/requisition-management/requisition-reports');
    expect(REQUISITION_REPORTS_CONFIG.apiBasePath).toBe(REPORTS_BASE_PATH);
    expect(REQUISITION_REPORTS_CONFIG.dependentFilterKeys).toEqual(['project']);
  });

  it('exports a valid React page component', () => {
    expect(typeof RequisitionReportsPage).toBe('function');
  });
});
