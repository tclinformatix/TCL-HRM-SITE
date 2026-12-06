import { describe, it, expect } from 'vitest';
import { getFeature } from '@/config/featuresRegistry';
import { testReportHubConfig } from '@/__tests__/testKit';
import { PROJECT_REPORTS_CONFIG } from '../config/module.config';
import { projectReportApi, REPORTS_BASE_PATH } from '../../utils/projectReportApi';
import ProjectReportsPage from '../page.jsx';

testReportHubConfig(PROJECT_REPORTS_CONFIG, projectReportApi, {
  isHrm: false,
  sampleSlug: 'work-breakdown-progress',
});

describe('Project Reports Hub (Operational)', () => {
  it('is registered in ERP_FEATURES with isHrm === false', () => {
    const feature = getFeature('project-reports');
    expect(feature).toBeDefined();
    expect(feature.isHrm).toBe(false);
    expect(feature.url).toBe('/project-management/project-reports');
    expect(feature.actions).toEqual(expect.arrayContaining(['view', 'export']));
  });

  it('filters catalogue strictly to operational (non-financial) reports', () => {
    expect(PROJECT_REPORTS_CONFIG.apiBasePath).toBe(REPORTS_BASE_PATH);
    expect(PROJECT_REPORTS_CONFIG.reportFilter({ slug: 'site-progress', financial: false })).toBe(true);
    expect(PROJECT_REPORTS_CONFIG.reportFilter({ slug: 'site-progress' })).toBe(true);
    expect(PROJECT_REPORTS_CONFIG.reportFilter({ slug: 'project-pnl', financial: true })).toBe(false);
  });

  it('exports a valid React page component', () => {
    expect(typeof ProjectReportsPage).toBe('function');
  });
});
