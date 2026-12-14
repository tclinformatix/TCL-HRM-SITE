import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FEATURE_KEYS, getFeature } from '@/config/featuresRegistry';
import { resolveEntityRoute } from '@/components/planning/planningRoutes';

const mockHttp = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
  patch: vi.fn(),
  put: vi.fn(),
  delete: vi.fn(),
}));

vi.mock('@/utils/httpClient', async () => {
  const actual = await vi.importActual('@/utils/httpClient');
  return {
    ...actual,
    erpHttp: mockHttp,
  };
});

import { PROJECT_WORKSPACE_CONFIG } from '../config/module.config';
import {
  PROJECT_WORKSPACE_FEATURES,
  PROJECT_WORKSPACE_TABS,
} from '../config/tabs.config';
import ProjectWorkspacePage from '../page';

import { planningProfileApi } from '../_features/overview/utils/planningProfileApi';
import { scopeApi } from '../_features/scope/utils/scopeApi';
import { schedulesApi } from '../_features/schedules/utils/schedulesApi';
import { budgetApi, versionApi } from '../_features/budget/utils/budgetApi';
import { delayEventApi, forecastScheduleApi } from '../_features/forecast/utils/forecastApi';
import { riskApi } from '../_features/risk/utils/riskApi';
import { stakeholderApi } from '../_features/stakeholder/utils/stakeholderApi';
import { defectApi, ncrApi } from '../_features/quality/qualityApi';

import { alignGoalSchema } from '../_features/overview/components/AlignGoalModal';
import { scopeBaselineSchema } from '../_features/scope/components/BaselineModal';
import { createChangeRequestSchema } from '../_features/scope/components/CreateCRModal';
import {
  deliverableSchema,
  scopeItemSchema,
} from '../baselines/[id]/components/ScopeAndDeliverables';
import { addChangeLineSchema } from '../change-request/[id]/components/AddLineModal';
import { editChangeRequestSchema } from '../change-request/[id]/components/EditCRModal';
import { taskProgressSchema } from '../_features/schedules/components/ProgressModal';
import { budgetVersionSchema } from '../_features/budget/components/modals/VersionModal';
import { syncActualsSchema } from '../_features/budget/components/modals/SyncActualsModal';
import { riskRegisterSchema } from '../_features/risk/components/modals/RiskModal';
import { riskResponseSchema } from '../_features/risk/components/modals/ResponsesModal';
import { decisionLogSchema } from '../_features/stakeholder/components/modals/DecisionModal';
import { ncrSchema } from '../_features/quality/components/modals/NcrModal';

describe('Phase 6.5 — Planning Project Workspace Hub & Nested Routes', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockHttp.get.mockResolvedValue({ results: [] });
    mockHttp.post.mockResolvedValue({ ok: true });
    mockHttp.patch.mockResolvedValue({ ok: true });
    mockHttp.delete.mockResolvedValue({ ok: true });
  });

  describe('Feature Registry & Workspace Hub Config', () => {
    const requiredKeys = [
      'PLANNING_PROGRAM',
      'PLANNING_SCOPE',
      'PLANNING_SCHEDULE',
      'RESOURCE_PLANNING',
      'BUDGET_PLANNING',
      'SCHEDULE_FORECAST',
      'RISK_MANAGEMENT',
      'STAKEHOLDER_MANAGEMENT',
      'QUALITY_PLANNING',
      'CONSTRUCTION_CONTRACT',
      'PF_AI',
    ];

    it('registers all 11 Planning Project Workspace features in FEATURE_KEYS & FEATURES_REGISTRY', () => {
      for (const k of requiredKeys) {
        const slug = FEATURE_KEYS[k];
        expect(slug, `FEATURE_KEYS.${k} must be defined`).toBeTruthy();
        expect(getFeature(slug), `getFeature(${slug}) must be registered`).toBeDefined();
      }
    });

    it('defines PROJECT_WORKSPACE_CONFIG, 11 primary tabs, and 2-level subTabs for Risk/Stakeholders/Quality', () => {
      expect(PROJECT_WORKSPACE_CONFIG.featureName).toBe(FEATURE_KEYS.PLANNING_PROGRAM);
      expect(typeof ProjectWorkspacePage).toBe('function');
      expect(Object.keys(PROJECT_WORKSPACE_FEATURES)).toHaveLength(11);
      expect(PROJECT_WORKSPACE_TABS).toHaveLength(11);

      const keys = PROJECT_WORKSPACE_TABS.map((t) => t.key);
      expect(keys).toEqual([
        'overview',
        'scope',
        'schedule',
        'resources',
        'budget',
        'forecast',
        'risk',
        'stakeholders',
        'quality',
        'construction',
        'ai',
      ]);

      const byKey = Object.fromEntries(PROJECT_WORKSPACE_TABS.map((t) => [t.key, t]));
      expect(byKey.risk.subTabs.map((s) => s.key)).toEqual([
        'register',
        'matrix',
        'issues',
        'logs',
        'lessons',
      ]);
      expect(byKey.stakeholders.subTabs.map((s) => s.key)).toEqual([
        'register',
        'meetings',
        'decisions',
        'escalations',
      ]);
      expect(byKey.quality.subTabs.map((s) => s.key)).toEqual([
        'defects',
        'ncrs',
        'kpis',
      ]);

      // Every leaf tab must provide a stable React component reference (function or dynamic exotic)
      const isComponentLike = (c) =>
        typeof c === 'function' || (typeof c === 'object' && c !== null && Boolean(c.$$typeof));
      for (const tab of PROJECT_WORKSPACE_TABS) {
        if (Array.isArray(tab.subTabs)) {
          for (const sub of tab.subTabs) {
            expect(isComponentLike(sub.component), `${tab.key}.${sub.key} component`).toBe(true);
          }
        } else {
          expect(isComponentLike(tab.component), `${tab.key} component`).toBe(true);
        }
      }
    });
  });

  describe('planningRoutes — resolveEntityRoute Deep-Link Contract', () => {
    it('routes all 10 nested project detail types to real [id] / [responseId] URLs', () => {
      const code = 'PRJ 01';
      const enc = 'PRJ%2001';

      expect(resolveEntityRoute({ type: 'scope_baseline', id: 'b-1', projectCode: code }))
        .toBe(`/planning-forecasting/projects/${enc}/baselines/b-1`);
      expect(resolveEntityRoute({ type: 'cr', id: 'cr-2', projectCode: code }))
        .toBe(`/planning-forecasting/projects/${enc}/change-request/cr-2`);
      expect(resolveEntityRoute({ type: 'budget_version', id: 'bv-3', projectCode: code }))
        .toBe(`/planning-forecasting/projects/${enc}/budget-versions/bv-3`);
      expect(resolveEntityRoute({ type: 'risk', id: 'r-4', projectCode: code }))
        .toBe(`/planning-forecasting/projects/${enc}/risks/r-4`);
      expect(
        resolveEntityRoute({ type: 'risk_response', id: 'resp-5', riskId: 'r-4', projectCode: code })
      ).toBe(`/planning-forecasting/projects/${enc}/risks/r-4/responses/resp-5`);
      expect(resolveEntityRoute({ type: 'lesson', id: 'l-6', projectCode: code }))
        .toBe(`/planning-forecasting/projects/${enc}/lessons/l-6`);
      expect(resolveEntityRoute({ type: 'decision', id: 'd-7', projectCode: code }))
        .toBe(`/planning-forecasting/projects/${enc}/decisions/d-7`);
      expect(resolveEntityRoute({ type: 'escalation', id: 'e-8', projectCode: code }))
        .toBe(`/planning-forecasting/projects/${enc}/escalations/e-8`);
      expect(resolveEntityRoute({ type: 'meeting', id: 'm-9', projectCode: code }))
        .toBe(`/planning-forecasting/projects/${enc}/meetings/m-9`);
      expect(resolveEntityRoute({ type: 'ncr', id: 'n-10', projectCode: code }))
        .toBe(`/planning-forecasting/projects/${enc}/ncrs/n-10`);
    });

    it('falls back to workspace ?tab=&sub_tab= when id is empty and returns null without projectCode', () => {
      expect(resolveEntityRoute({ type: 'risk', id: '', projectCode: 'PRJ-01' }))
        .toBe('/planning-forecasting/projects/PRJ-01?tab=risk&sub_tab=register');
      expect(resolveEntityRoute({ type: 'budget_version', id: '', projectCode: 'PRJ-01' }))
        .toBe('/planning-forecasting/projects/PRJ-01?tab=budget');
      expect(resolveEntityRoute({ type: 'risk_response', riskId: 'r-4', projectCode: 'PRJ-01' }))
        .toBe('/planning-forecasting/projects/PRJ-01/risks/r-4');
      expect(resolveEntityRoute({ type: 'risk', id: 'r-4' })).toBeNull();
      expect(resolveEntityRoute({ type: 'unknown', id: 'x', projectCode: 'PRJ-01' })).toBeNull();
    });

    it('routes Construction [id] entities cleanly to dedicated detail routes', () => {
      expect(resolveEntityRoute({ type: 'contract', id: 'c-1' }))
        .toBe('/planning-forecasting/construction/contracts/c-1');
      expect(resolveEntityRoute({ type: 'ipc', id: 'ipc-2' }))
        .toBe('/planning-forecasting/construction/ipc/ipc-2');
      expect(resolveEntityRoute({ type: 'wip_relief', id: 'wr-3' }))
        .toBe('/planning-forecasting/construction/wip-relief/wr-3');
      expect(resolveEntityRoute({ type: 'ipc' }))
        .toBe('/planning-forecasting/construction?tab=billing&sub_tab=ipc');
    });
  });

  describe('erpHttp-backed Workspace APIs (All 8 Domains)', () => {
    it('routes all 8 workspace API clients through erpHttp', async () => {
      await planningProfileApi.getProfile('PRJ-1');
      await scopeApi.listBaselines('PRJ-1');
      await schedulesApi.list('PRJ-1');
      await budgetApi.list('PRJ-1');
      await versionApi.get('v-1');
      await forecastScheduleApi.analysis('sch-1');
      await delayEventApi.list('sch-1');
      await riskApi.list('PRJ-1');
      await stakeholderApi.list('PRJ-1');
      await defectApi.list('PRJ-1');
      await ncrApi.get('ncr-1');

      expect(mockHttp.get).toHaveBeenCalledTimes(11);
      expect(mockHttp.get.mock.calls.every(([url]) => typeof url === 'string' && !url.startsWith('http'))).toBe(true);
    });
  });

  describe('Zod Validation Schemas across Workspace & Detail Modals', () => {
    it('validates Overview, Scope & Detail modal schemas', () => {
      expect(alignGoalSchema.safeParse({ strategic_goal: '' }).success).toBe(false);
      expect(alignGoalSchema.safeParse({ strategic_goal: 'g-1', contribution_weight: 25 }).success).toBe(true);

      expect(scopeBaselineSchema.safeParse({ title: '' }).success).toBe(false);
      expect(scopeBaselineSchema.safeParse({ title: 'Initial Tender' }).success).toBe(true);

      expect(createChangeRequestSchema.safeParse({ title: 'CR 1', scope_baseline: '' }).success).toBe(false);
      expect(createChangeRequestSchema.safeParse({ title: 'CR 1', scope_baseline: 'bl-1' }).success).toBe(true);

      expect(editChangeRequestSchema.safeParse({ title: '' }).success).toBe(false);
      expect(editChangeRequestSchema.safeParse({ title: 'Updated CR', impact_schedule_days: 5 }).success).toBe(true);

      expect(deliverableSchema.safeParse({ code: '', name: '' }).success).toBe(false);
      expect(deliverableSchema.safeParse({ code: 'DLV-1', name: 'Foundation' }).success).toBe(true);

      expect(scopeItemSchema.safeParse({ code: 'SI-1', name: 'Excavation', estimated_effort_hours: 40 }).success).toBe(true);
      expect(addChangeLineSchema.safeParse({ action: 'add', name: 'Walkway', inclusion: 'in_scope' }).success).toBe(true);
    });

    it('validates Schedule Progress & Budget Version/SyncActuals schemas', () => {
      expect(taskProgressSchema.safeParse({ log_date: '2026-04-01', progress_percentage: 120 }).success).toBe(false);
      expect(taskProgressSchema.safeParse({ log_date: '2026-04-01', progress_percentage: 55 }).success).toBe(true);

      expect(budgetVersionSchema.safeParse({ version_type: 'revised', contingency_amount: 5000 }).success).toBe(true);
      expect(syncActualsSchema.safeParse({ as_of: '' }).success).toBe(false);
      expect(syncActualsSchema.safeParse({ as_of: '2026-04-01' }).success).toBe(true);
    });

    it('validates conditional cross-field refinements on Risk, Response, Decision & NCR schemas', () => {
      // Risk: accept strategy requires acceptance_justification
      expect(
        riskRegisterSchema.safeParse({ title: 'Delay', response_strategy: 'accept', acceptance_justification: '' }).success
      ).toBe(false);
      expect(
        riskRegisterSchema.safeParse({ title: 'Delay', response_strategy: 'accept', acceptance_justification: 'Approved by sponsor' }).success
      ).toBe(true);

      // Risk Response: contingency requires trigger_condition
      expect(
        riskResponseSchema.safeParse({
          response_kind: 'contingency',
          action_description: 'Switch supplier',
          cost_estimate: 1000,
          trigger_condition: '',
        }).success
      ).toBe(false);
      expect(
        riskResponseSchema.safeParse({
          response_kind: 'contingency',
          action_description: 'Switch supplier',
          cost_estimate: 1000,
          trigger_condition: 'Delay > 7 days',
        }).success
      ).toBe(true);

      // Decision: portfolio level requires portfolio ID
      expect(decisionLogSchema.safeParse({ title: 'Budget shift', level: 'portfolio', portfolio: '' }).success).toBe(false);
      expect(decisionLogSchema.safeParse({ title: 'Budget shift', level: 'portfolio', portfolio: 'p-1' }).success).toBe(true);

      // NCR: selecting entity_type requires entity_id
      expect(ncrSchema.safeParse({ description: 'Crack found', entity_type: 'deliverable', entity_id: '' }).success).toBe(false);
      expect(ncrSchema.safeParse({ description: 'Crack found', entity_type: 'deliverable', entity_id: 'uuid-1' }).success).toBe(true);
    });
  });
});
