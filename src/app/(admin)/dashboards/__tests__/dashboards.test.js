import { describe, it, expect } from 'vitest';
import { ANALYTICS_WORKSPACE_CONFIG } from '../analytics/config/module.config';
import { HR_ANALYTICS_CONFIG } from '../hr-analytics/config/module.config';
import { PAYROLL_ANALYTICS_CONFIG } from '../payroll-analytics/config/module.config';
import { FINANCE_ANALYTICS_CONFIG } from '../finance-analytics/config/module.config';
import { PROJECT_ANALYTICS_CONFIG } from '../project-analytics/config/module.config';
import { PROCUREMENT_ANALYTICS_CONFIG } from '../procurement-analytics/config/module.config';
import { SALES_ANALYTICS_CONFIG } from '../sales-analytics/config/module.config';
import { PRODUCTION_ANALYTICS_CONFIG } from '../production-analytics/config/module.config';
import { INVENTORY_ANALYTICS_CONFIG } from '../inventory-analytics/config/module.config';
import { REQUISITION_ANALYTICS_CONFIG } from '../requisition-analytics/config/module.config';
import { APPROVAL_REPORTS_CONFIG } from '../approval-reports/config/module.config';
import { approvalReportApi, REPORTS_BASE_PATH } from '../approval-reports/utils/approvalReportApi';

const ANALYTICS_CONFIGS = [
  { cfg: ANALYTICS_WORKSPACE_CONFIG, feature: 'analytics', tab: 'workspace', placement: 'tab' },
  { cfg: HR_ANALYTICS_CONFIG, feature: 'hr-analytics', tab: 'hr', placement: 'tab' },
  { cfg: PAYROLL_ANALYTICS_CONFIG, feature: 'payroll-analytics', tab: 'payroll', placement: 'tab' },
  { cfg: FINANCE_ANALYTICS_CONFIG, feature: 'finance-analytics', tab: 'finance', placement: 'tab' },
  { cfg: PROJECT_ANALYTICS_CONFIG, feature: 'project-analytics', tab: 'projects', placement: undefined },
  { cfg: PROCUREMENT_ANALYTICS_CONFIG, feature: 'procurement-analytics', tab: 'procurement', placement: 'tab' },
  { cfg: SALES_ANALYTICS_CONFIG, feature: 'sales-analytics', tab: 'sales', placement: 'tab' },
  { cfg: PRODUCTION_ANALYTICS_CONFIG, feature: 'production-analytics', tab: 'production', placement: 'tab' },
  { cfg: INVENTORY_ANALYTICS_CONFIG, feature: 'inventory-analytics', tab: 'inventory', placement: 'tab' },
  { cfg: REQUISITION_ANALYTICS_CONFIG, feature: 'requisition-analytics', tab: 'requisition', placement: undefined },
];

describe('Dashboards Suite (Enterprise Core Configs)', () => {
  it('defines canonical module configs for all 10 analytics routes', () => {
    for (const { cfg, feature, tab, placement } of ANALYTICS_CONFIGS) {
      expect(cfg.featureName).toBe(feature);
      expect(cfg.lockedTab).toBe(tab);
      expect(cfg.approvalsPlacement).toBe(placement);
      expect(cfg.actions).toEqual(['view']);
      expect(cfg.basePath).toBe(`/dashboards/${feature}`);
    }
  });

  it('defines canonical report hub config and API for Approval Reports', () => {
    expect(APPROVAL_REPORTS_CONFIG.featureKey).toBe('approval-reports');
    expect(APPROVAL_REPORTS_CONFIG.apiBasePath).toBe(REPORTS_BASE_PATH);
    expect(APPROVAL_REPORTS_CONFIG.companyNameKey).toBe('name');
    expect(typeof approvalReportApi.getCatalogue).toBe('function');
    expect(typeof approvalReportApi.getFilterOptions).toBe('function');
    expect(approvalReportApi.reportPdfPath('workload')).toBe(`${REPORTS_BASE_PATH}/workload/pdf/`);
  });
});
