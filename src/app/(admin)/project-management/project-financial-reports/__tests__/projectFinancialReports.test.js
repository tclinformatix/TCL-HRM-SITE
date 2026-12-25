import { describe, it, expect } from 'vitest';
import { getFeature } from '@/config/featuresRegistry';
import { testReportHubConfig } from '@/__tests__/testKit';
import { PROJECT_FINANCIAL_REPORTS_CONFIG } from '../config/module.config';
import { projectReportApi, REPORTS_BASE_PATH } from '../../utils/projectReportApi';
import ProjectFinancialReportsPage from '../page.jsx';

testReportHubConfig(PROJECT_FINANCIAL_REPORTS_CONFIG, projectReportApi, {
  isHrm: false,
  sampleSlug: 'project-pnl',
});

describe('Project Financial Reports Hub', () => {
  it('is registered in ERP_FEATURES with isHrm === false', () => {
    const feature = getFeature('project-financial-reports');
    expect(feature).toBeDefined();
    expect(feature.isHrm).toBe(false);
    expect(feature.url).toBe('/project-management/project-financial-reports');
    expect(feature.actions).toEqual(expect.arrayContaining(['view', 'export']));
  });

  it('filters catalogue strictly to financial reports', () => {
    expect(PROJECT_FINANCIAL_REPORTS_CONFIG.apiBasePath).toBe(REPORTS_BASE_PATH);
    expect(PROJECT_FINANCIAL_REPORTS_CONFIG.reportFilter({ slug: 'project-pnl', financial: true })).toBe(true);
    expect(PROJECT_FINANCIAL_REPORTS_CONFIG.reportFilter({ slug: 'site-progress', financial: false })).toBe(false);
    expect(PROJECT_FINANCIAL_REPORTS_CONFIG.reportFilter({ slug: 'site-progress' })).toBe(false);
  });

  it('exports a valid React page component', () => {
    expect(typeof ProjectFinancialReportsPage).toBe('function');
  });
});
