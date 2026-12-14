import { describe, expect, it } from 'vitest';
import { FEATURE_KEYS, getFeature } from '@/config/featuresRegistry';
import { testModuleConfig } from '@/__tests__/testKit';

import { COCKPIT_CONFIG } from '../config/module.config';
import CockpitPage from '../page';
import { MRP_CONFIG } from '../../../production-management/mrp/config/module.config';
import MrpPage from '../../../production-management/mrp/page';
import MrpRunPage from '../../../production-management/mrp/[id]/page';
import { mrpRunSchema } from '@/components/production/MrpRunModal';
import { mrpRequisitionSchema } from '@/components/production/MrpRequisitionModal';
import { chequeTemplateSchema } from '../../../accounting/cheque-management/modals/ChequeTemplateModal';
import PrintTemplatesTab from '../../../accounting/cheque-management/components/PrintTemplatesTab';
import VarianceWaterfall from '../../../inventory-management/gl-reconciliation/components/VarianceWaterfall';
import AiInsightsTab from '../../_features/ai/AiInsightsTab';
import InsightInbox from '../../_features/ai/InsightInbox';
import ProjectAiInsightsHubPage from '../../projects/[code]/ai-insights/page';
import BudgetAiInsightsPage from '../../projects/[code]/ai-insights/budget/page';
import RiskAiInsightsPage from '../../projects/[code]/ai-insights/risk/page';

testModuleConfig(COCKPIT_CONFIG);
testModuleConfig(MRP_CONFIG);

describe('Phase 7.2 — Planning, Production & Accounting Visual Workbenches', () => {
  it('registers PF_DASHBOARD and exports Cockpit, MRP, AI Insights, Cheque & Waterfall workbenches', () => {
    expect(FEATURE_KEYS.PF_DASHBOARD).toBe('pf-dashboard');
    expect(getFeature(FEATURE_KEYS.PF_DASHBOARD)).toBeDefined();
    expect(COCKPIT_CONFIG.isHrm).toBe(false);
    expect(MRP_CONFIG.isHrm).toBe(false);

    expect(typeof CockpitPage).toBe('function');
    expect(typeof MrpPage).toBe('function');
    expect(typeof MrpRunPage).toBe('function');
    expect(typeof AiInsightsTab).toBe('function');
    expect(typeof InsightInbox).toBe('function');
    expect(typeof ProjectAiInsightsHubPage).toBe('function');
    expect(typeof BudgetAiInsightsPage).toBe('function');
    expect(typeof RiskAiInsightsPage).toBe('function');
    expect(typeof PrintTemplatesTab).toBe('function');
    expect(typeof VarianceWaterfall).toBe('function');
  });

  it('validates mrpRunSchema and mrpRequisitionSchema', () => {
    expect(mrpRunSchema.safeParse({ company: '', as_of: '' }).success).toBe(false);
    expect(
      mrpRunSchema.safeParse({
        company: 'comp-1',
        as_of: '2026-04-01',
        horizon_date: '2026-06-30',
        include_reorder_level: true,
      }).success
    ).toBe(true);

    expect(
      mrpRequisitionSchema.safeParse({ project: '', cost_center: '', to_store: '' }).success
    ).toBe(false);
    expect(
      mrpRequisitionSchema.safeParse({
        project: 'PRJ-01',
        cost_center: 'cc-1',
        to_store: 'wh-1',
        priority: 'HIGH',
      }).success
    ).toBe(true);
  });

  it('validates chequeTemplateSchema for the Cheque Calibrator modal', () => {
    expect(chequeTemplateSchema.safeParse({ name: '' }).success).toBe(false);
    expect(
      chequeTemplateSchema.safeParse({
        name: 'Trust Bank Limited standard',
        page_width_mm: 0,
        page_height_mm: 90.5,
      }).success
    ).toBe(false);

    const parsed = chequeTemplateSchema.safeParse({
      name: 'Trust Bank Limited standard',
      bank: 'bank-1',
      page_width_mm: '191',
      page_height_mm: '90.5',
      calibration_offset_x: '0.5',
      calibration_offset_y: '-0.5',
      crossing_text: 'A/C PAYEE ONLY',
      is_default: true,
      is_active: true,
    });
    expect(parsed.success).toBe(true);
    expect(parsed.data.page_width_mm).toBe(191);
    expect(parsed.data.calibration_offset_y).toBe(-0.5);
  });
});
