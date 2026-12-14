import { describe, expect, it } from 'vitest';
import { FEATURE_KEYS } from '@/core';
import FEATURES_REGISTRY from '@/config/featuresRegistry';

import { STRUCTURE_HUB_CONFIG } from '../../structure/config/module.config';
import StructurePage from '../../structure/page';
import { businessUnitSchema } from '../../structure/_features/business-units/components/BusinessUnitModal';
import { categorySchema } from '../../structure/_features/categories/components/CategoryModal';
import { strategicGoalSchema } from '../../structure/_features/goals/components/GoalsModal';
import { templateSchema } from '../../structure/_features/templates/components/TemplateModal';
import { templateItemSchema } from '../../structure/_features/templates/components/TemplateItemModal';

import { RESOURCE_POOL_CONFIG } from '../../resources/config/module.config';
import ResourcePoolPage from '../../resources/page';
import { resourcePoolSchema } from '../../resources/components/modals/ResourceModal';
import { teamMemberSchema } from '../../resources/components/modals/AddMemberModal';
import { resourceSkillSchema } from '../../resources/components/modals/SkillModal';
import { resourceTeamSchema } from '../../resources/components/modals/TeamModal';

import { CONSTRUCTION_HUB_CONFIG } from '../config/module.config';
import { CONSTRUCTION_TABS } from '../config/tabs.config';
import ConstructionPage from '../page';
import { createContractSchema } from '../_features/contracts/modals/CreateContractModal';
import { createVoSchema } from '../_features/vo/modals/CreateVoModal';
import { createIpcSchema } from '../_features/billing/ipc/modals/CreateIpcModal';
import { createRaSchema } from '../_features/billing/ra/modals/CreateRaModal';
import { createPackageSchema } from '../_features/subcontracts/packages/modals/CreatePackageModal';
import { materialIssueSchema } from '../_features/subcontracts/material/modals/MaterialModal';
import {
  workOrderEditSchema,
  workOrderSchema,
} from '../_features/subcontracts/work_orders/modals/WorkOrderModal';
import { createReliefSchema } from '../_features/wip/relief/modals/CreateReliefModal';

describe('Phase 6.4 — Planning Structure, Resources & Construction Hubs (Arch E)', () => {
  describe('Feature Registry & Module Configs', () => {
    it('registers PLANNING_PORTFOLIO, RESOURCE_SKILL, and all 5 Construction feature keys', () => {
      const expectedKeys = [
        ['PLANNING_PORTFOLIO', 'planning-portfolio'],
        ['RESOURCE_PLANNING', 'resource-planning'],
        ['RESOURCE_SKILL', 'resource-skill'],
        ['CONSTRUCTION_CONTRACT', 'construction-contract'],
        ['CONSTRUCTION_VO', 'construction-vo'],
        ['CONSTRUCTION_BILLING', 'construction-billing'],
        ['CONSTRUCTION_SITE', 'construction-site'],
        ['CONSTRUCTION_WIP', 'wip'],
      ];

      for (const [constName, featureValue] of expectedKeys) {
        expect(FEATURE_KEYS[constName]).toBe(featureValue);
        expect(FEATURES_REGISTRY[featureValue]).toBeDefined();
      }
    });

    it('exports valid hub configs and page components for all 3 hubs', () => {
      expect(STRUCTURE_HUB_CONFIG.featureKey).toBe(FEATURE_KEYS.PLANNING_PORTFOLIO);
      expect(STRUCTURE_HUB_CONFIG.basePath).toBe('/planning-forecasting/structure');
      expect(STRUCTURE_HUB_CONFIG.companyParamKey).toBe('company_id');
      expect(typeof StructurePage).toBe('function');

      expect(RESOURCE_POOL_CONFIG.featureKey).toBe(FEATURE_KEYS.RESOURCE_PLANNING);
      expect(RESOURCE_POOL_CONFIG.basePath).toBe('/planning-forecasting/resources');
      expect(RESOURCE_POOL_CONFIG.companyParamKey).toBe('company_id');
      expect(typeof ResourcePoolPage).toBe('function');

      expect(CONSTRUCTION_HUB_CONFIG.featureKey).toBe(FEATURE_KEYS.CONSTRUCTION_CONTRACT);
      expect(CONSTRUCTION_HUB_CONFIG.basePath).toBe('/planning-forecasting/construction');
      expect(CONSTRUCTION_HUB_CONFIG.companyParamKey).toBe('company_id');
      expect(typeof ConstructionPage).toBe('function');
    });
  });

  describe('Construction 2-Level CrudWorkspaceHub Tab Tree', () => {
    it('defines all 7 primary tabs and 16 leaf tabs across all 5 construction features', () => {
      expect(CONSTRUCTION_TABS).toHaveLength(7);
      expect(CONSTRUCTION_TABS.map((t) => t.key)).toEqual([
        'contracts',
        'measurements',
        'billing',
        'vo',
        'subcontracts',
        'site',
        'wip',
      ]);

      const leaves = CONSTRUCTION_TABS.flatMap((t) =>
        Array.isArray(t.subTabs) && t.subTabs.length > 0
          ? t.subTabs.map((sub) => ({
              tab: t.key,
              subTab: sub.key,
              feature: sub.feature,
              component: sub.component,
            }))
          : [{ tab: t.key, subTab: null, feature: t.feature, component: t.component }]
      );

      expect(leaves).toHaveLength(16);
      expect(leaves.map((l) => (l.subTab ? `${l.tab}:${l.subTab}` : l.tab))).toEqual([
        'contracts',
        'measurements',
        'billing:ipc',
        'billing:ra',
        'billing:revrec',
        'vo',
        'subcontracts:packages',
        'subcontracts:work_orders',
        'subcontracts:material',
        'site:dpr',
        'site:equipment',
        'site:reconciliation',
        'site:norms',
        'wip:ledger',
        'wip:relief',
        'wip:report',
      ]);

      const coveredFeatures = new Set(leaves.map((l) => l.feature));
      expect(coveredFeatures).toEqual(
        new Set([
          FEATURE_KEYS.CONSTRUCTION_CONTRACT,
          FEATURE_KEYS.CONSTRUCTION_VO,
          FEATURE_KEYS.CONSTRUCTION_BILLING,
          FEATURE_KEYS.CONSTRUCTION_SITE,
          FEATURE_KEYS.CONSTRUCTION_WIP,
        ])
      );

      const isComponentLike = (c) =>
        typeof c === 'function' || (typeof c === 'object' && c !== null && Boolean(c.$$typeof));
      for (const leaf of leaves) {
        expect(isComponentLike(leaf.component)).toBe(true);
      }
    });
  });

  describe('Structure Hub Zod Schemas', () => {
    it('validates businessUnitSchema, categorySchema, strategicGoalSchema, templateSchema, templateItemSchema', () => {
      expect(businessUnitSchema.safeParse({ name: '' }).success).toBe(false);
      expect(businessUnitSchema.safeParse({ name: 'Civil Division', code: 'CIV' }).success).toBe(
        true
      );

      expect(categorySchema.safeParse({ name: '' }).success).toBe(false);
      expect(categorySchema.safeParse({ name: 'Infrastructure' }).success).toBe(true);

      expect(strategicGoalSchema.safeParse({ title: '' }).success).toBe(false);
      expect(
        strategicGoalSchema.safeParse({ title: 'Expand Highways', target_year: 2027 }).success
      ).toBe(true);

      expect(templateSchema.safeParse({ name: '' }).success).toBe(false);
      expect(templateSchema.safeParse({ name: 'High-Rise Standard' }).success).toBe(true);

      expect(templateItemSchema.safeParse({ name: '' }).success).toBe(false);
      expect(
        templateItemSchema.safeParse({ name: 'Foundation Works', default_duration_days: 30 })
          .success
      ).toBe(true);
    });
  });

  describe('Resources Hub Zod Schemas', () => {
    it('validates resourcePoolSchema, teamMemberSchema, resourceSkillSchema, resourceTeamSchema', () => {
      expect(resourcePoolSchema.safeParse({ name: '' }).success).toBe(false);
      expect(
        resourcePoolSchema.safeParse({ name: 'Tower Crane #1', resource_type: 'machine' }).success
      ).toBe(true);

      expect(teamMemberSchema.safeParse({ resource: '' }).success).toBe(false);
      expect(
        teamMemberSchema.safeParse({
          resource: 'res-1',
          role_in_team: 'Operator',
          allocation_default: 100,
        }).success
      ).toBe(true);

      expect(resourceSkillSchema.safeParse({ name: '' }).success).toBe(false);
      expect(
        resourceSkillSchema.safeParse({ name: 'Welding 6G', category: 'technical' }).success
      ).toBe(true);

      expect(resourceTeamSchema.safeParse({ name: '' }).success).toBe(false);
      expect(resourceTeamSchema.safeParse({ name: 'Concrete Crew A' }).success).toBe(true);
    });
  });

  describe('Construction Hub Zod Schemas', () => {
    it('validates createContractSchema and createVoSchema', () => {
      expect(createContractSchema.safeParse({ project: '', title: '' }).success).toBe(false);
      expect(
        createContractSchema.safeParse({
          project: 'PRJ-01',
          title: 'Main Bridge Contract',
          contract_type: 'lump_sum',
          contract_value: '1000000',
        }).success
      ).toBe(true);

      expect(createVoSchema.safeParse({ project: '', contract: '', title: '' }).success).toBe(
        false
      );
      expect(
        createVoSchema.safeParse({
          project: 'PRJ-01',
          contract: 'c-1',
          title: 'Extra Piling',
          vo_type: 'addition',
          cost_impact: '50000',
        }).success
      ).toBe(true);
    });

    it('validates createIpcSchema, createRaSchema, createPackageSchema, and createReliefSchema', () => {
      expect(createIpcSchema.safeParse({ contract: '', measurements: [] }).success).toBe(false);
      expect(
        createIpcSchema.safeParse({
          contract: 'c-1',
          measurements: ['m-1'],
          vat_amount: '500',
        }).success
      ).toBe(true);

      expect(
        createRaSchema.safeParse({ project: '', package: '', gross_work_value: '' }).success
      ).toBe(false);
      expect(
        createRaSchema.safeParse({
          project: 'PRJ-01',
          package: 'pkg-1',
          gross_work_value: '150000',
        }).success
      ).toBe(true);

      expect(
        createPackageSchema.safeParse({
          project: 'PRJ-01',
          title: 'MEP Package',
          execution_mode: 'subcontract',
          subcontractor: '',
          package_value: '250000',
        }).success
      ).toBe(false);
      expect(
        createPackageSchema.safeParse({
          project: 'PRJ-01',
          title: 'MEP Package',
          execution_mode: 'subcontract',
          subcontractor: 'v-1',
          package_value: '250000',
        }).success
      ).toBe(true);
      expect(
        createPackageSchema.safeParse({
          project: 'PRJ-01',
          title: 'Self-Perform Package',
          execution_mode: 'in_house',
          subcontractor: '',
          package_value: '100000',
        }).success
      ).toBe(true);

      expect(createReliefSchema.safeParse({ project: '' }).success).toBe(false);
      expect(createReliefSchema.safeParse({ project: 'PRJ-01', trigger: 'manual' }).success).toBe(
        true
      );
    });

    it('validates unified materialIssueSchema, workOrderSchema, and workOrderEditSchema', () => {
      expect(materialIssueSchema.safeParse({ issued_qty: '-5' }).success).toBe(false);
      expect(
        materialIssueSchema.safeParse({
          project: 'PRJ-01',
          item_ref: 'Cement OPC',
          issued_qty: '100',
          issue_value: '55000',
          issue_date: '2026-05-01',
        }).success
      ).toBe(true);

      expect(
        workOrderSchema.safeParse({
          project: 'PRJ-01',
          issued_to_type: 'subcontractor',
          subcontractor: '',
        }).success
      ).toBe(false);
      expect(
        workOrderSchema.safeParse({
          project: 'PRJ-01',
          issued_to_type: 'own_team',
          team: 'team-1',
          start_date: '2026-06-10',
          due_date: '2026-06-01',
        }).success
      ).toBe(false);
      expect(
        workOrderSchema.safeParse({
          project: 'PRJ-01',
          issued_to_type: 'own_team',
          team: 'team-1',
          start_date: '2026-06-01',
          due_date: '2026-06-10',
        }).success
      ).toBe(true);

      expect(
        workOrderEditSchema.safeParse({
          wo_no: '',
          issued_to_type: 'subcontractor',
          subcontractor: 'v-1',
        }).success
      ).toBe(false);
      expect(
        workOrderEditSchema.safeParse({
          wo_no: 'WO-001',
          issued_to_type: 'subcontractor',
          subcontractor: 'v-1',
        }).success
      ).toBe(true);
    });
  });
});
