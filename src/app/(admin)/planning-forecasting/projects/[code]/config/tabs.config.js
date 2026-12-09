import { FEATURE_KEYS } from '@/core';

import AllocationTab from '../../../resources/components/AllocationTab';
import AiInsightsTab from '../../../_features/ai/AiInsightsTab';

// Primary tab components
import OverviewTab from '../_features/overview/OverviewTab';
import ScopeTab from '../_features/scope/ScopeTab';
import ScheduleTab from '../_features/schedules/ScheduleTab';
import BudgetTab from '../_features/budget/BudgetTab';
import ForecastTab from '../_features/forecast/ForecastTab';
import ConstructionTab from '../_features/construction/ConstructionTab';

// Risk 2-level sub-tabs (directly hosted by CrudWorkspaceHub)
import RiskRegisterTab from '../_features/risk/components/tabs/RegisterTab';
import RiskMatrixTab from '../_features/risk/components/tabs/MatrixTab';
import RiskIssuesTab from '../_features/risk/components/tabs/IssuesTab';
import RiskLogsTab from '../_features/risk/components/tabs/LogsTab';
import RiskLessonsTab from '../_features/risk/components/tabs/LessonsTab';

// Stakeholder 2-level sub-tabs (directly hosted by CrudWorkspaceHub)
import StakeholderRegisterTab from '../_features/stakeholder/components/tabs/register/RegisterTab';
import StakeholderMeetingsTab from '../_features/stakeholder/components/tabs/meetings/MeetingsTab';
import StakeholderDecisionsTab from '../_features/stakeholder/components/tabs/decisions/DecisionsTab';
import StakeholderEscalationsTab from '../_features/stakeholder/components/tabs/escalations/EscalationsTab';

// Quality 2-level sub-tabs (directly hosted by CrudWorkspaceHub)
import QualityDefectsTab from '../_features/quality/components/tabs/DefectsTab';
import QualityNcrsTab from '../_features/quality/components/tabs/NcrsTab';
import QualityKpisTab from '../_features/quality/components/tabs/KpisTab';

export const PROJECT_WORKSPACE_FEATURES = {
  [FEATURE_KEYS.PLANNING_PROGRAM]: [
    'view',
    'create',
    'update',
    'delete',
    'audit-view',
    'audit-view-model',
  ],
  [FEATURE_KEYS.PLANNING_SCOPE]: [
    'view',
    'create',
    'update',
    'delete',
    'approve',
    'audit-view',
    'audit-view-model',
  ],
  [FEATURE_KEYS.PLANNING_SCHEDULE]: [
    'view',
    'create',
    'update',
    'delete',
    'baseline',
    'revise',
    'audit-view',
    'audit-view-model',
  ],
  [FEATURE_KEYS.RESOURCE_PLANNING]: [
    'view',
    'create',
    'update',
    'delete',
    'audit-view',
    'audit-view-model',
  ],
  [FEATURE_KEYS.BUDGET_PLANNING]: [
    'view',
    'create',
    'update',
    'delete',
    'freeze',
    'revise',
    'sync-actuals',
    'audit-view',
    'audit-view-model',
  ],
  [FEATURE_KEYS.SCHEDULE_FORECAST]: [
    'view',
    'create',
    'update',
    'delete',
    'reschedule',
    'simulate',
    'audit-view',
    'audit-view-model',
  ],
  [FEATURE_KEYS.RISK_MANAGEMENT]: [
    'view',
    'create',
    'update',
    'delete',
    'approve',
    'audit-view',
    'audit-view-model',
  ],
  [FEATURE_KEYS.STAKEHOLDER_MANAGEMENT]: [
    'view',
    'create',
    'update',
    'delete',
    'approve',
    'audit-view',
    'audit-view-model',
  ],
  [FEATURE_KEYS.QUALITY_PLANNING]: [
    'view',
    'create',
    'update',
    'delete',
    'approve',
    'audit-view',
    'audit-view-model',
  ],
  [FEATURE_KEYS.CONSTRUCTION_CONTRACT]: [
    'view',
    'create',
    'update',
    'delete',
    'approve',
    'audit-view',
    'audit-view-model',
  ],
  [FEATURE_KEYS.PF_AI]: ['view', 'run', 'configure', 'create', 'update'],
};

export const PROJECT_WORKSPACE_TABS = [
  {
    key: 'overview',
    label: 'Overview',
    icon: 'solar:widget-5-broken',
    feature: FEATURE_KEYS.PLANNING_PROGRAM,
    permission: 'view',
    component: OverviewTab,
  },
  {
    key: 'scope',
    label: 'Scope',
    icon: 'solar:clipboard-list-broken',
    feature: FEATURE_KEYS.PLANNING_SCOPE,
    permission: 'view',
    component: ScopeTab,
  },
  {
    key: 'schedule',
    label: 'Schedule',
    icon: 'solar:calendar-broken',
    feature: FEATURE_KEYS.PLANNING_SCHEDULE,
    permission: 'view',
    component: ScheduleTab,
  },
  {
    key: 'resources',
    label: 'Resources',
    icon: 'solar:users-group-rounded-broken',
    feature: FEATURE_KEYS.RESOURCE_PLANNING,
    permission: 'view',
    component: AllocationTab,
  },
  {
    key: 'budget',
    label: 'Budget',
    icon: 'solar:wallet-money-broken',
    feature: FEATURE_KEYS.BUDGET_PLANNING,
    permission: 'view',
    component: BudgetTab,
  },
  {
    key: 'forecast',
    label: 'Forecast',
    icon: 'solar:chart-2-broken',
    feature: FEATURE_KEYS.SCHEDULE_FORECAST,
    permission: 'view',
    component: ForecastTab,
  },
  {
    key: 'risk',
    label: 'Risk',
    icon: 'solar:danger-triangle-broken',
    feature: FEATURE_KEYS.RISK_MANAGEMENT,
    permission: 'view',
    defaultSubTab: 'register',
    subTabs: [
      {
        key: 'register',
        label: 'Register',
        icon: 'solar:danger-triangle-broken',
        feature: FEATURE_KEYS.RISK_MANAGEMENT,
        permission: 'view',
        component: RiskRegisterTab,
      },
      {
        key: 'matrix',
        label: 'Matrix & Exposure',
        icon: 'solar:fire-broken',
        feature: FEATURE_KEYS.RISK_MANAGEMENT,
        permission: 'view',
        component: RiskMatrixTab,
      },
      {
        key: 'issues',
        label: 'Issues',
        icon: 'solar:bug-broken',
        feature: FEATURE_KEYS.RISK_MANAGEMENT,
        permission: 'view',
        component: RiskIssuesTab,
      },
      {
        key: 'logs',
        label: 'Assumptions / Constraints',
        icon: 'solar:clipboard-list-broken',
        feature: FEATURE_KEYS.RISK_MANAGEMENT,
        permission: 'view',
        component: RiskLogsTab,
      },
      {
        key: 'lessons',
        label: 'Lessons',
        icon: 'solar:lightbulb-broken',
        feature: FEATURE_KEYS.RISK_MANAGEMENT,
        permission: 'view',
        component: RiskLessonsTab,
      },
    ],
  },
  {
    key: 'stakeholders',
    label: 'Stakeholders',
    icon: 'solar:users-group-two-rounded-broken',
    feature: FEATURE_KEYS.STAKEHOLDER_MANAGEMENT,
    permission: 'view',
    defaultSubTab: 'register',
    subTabs: [
      {
        key: 'register',
        label: 'Register & Matrix',
        icon: 'solar:users-group-two-rounded-broken',
        feature: FEATURE_KEYS.STAKEHOLDER_MANAGEMENT,
        permission: 'view',
        component: StakeholderRegisterTab,
      },
      {
        key: 'meetings',
        label: 'Meetings',
        icon: 'solar:videocamera-broken',
        feature: FEATURE_KEYS.STAKEHOLDER_MANAGEMENT,
        permission: 'view',
        component: StakeholderMeetingsTab,
      },
      {
        key: 'decisions',
        label: 'Decisions',
        icon: 'solar:gavel-broken',
        feature: FEATURE_KEYS.STAKEHOLDER_MANAGEMENT,
        permission: 'view',
        component: StakeholderDecisionsTab,
      },
      {
        key: 'escalations',
        label: 'Escalations',
        icon: 'solar:siren-broken',
        feature: FEATURE_KEYS.STAKEHOLDER_MANAGEMENT,
        permission: 'view',
        component: StakeholderEscalationsTab,
      },
    ],
  },
  {
    key: 'quality',
    label: 'Quality',
    icon: 'solar:medal-ribbon-broken',
    feature: FEATURE_KEYS.QUALITY_PLANNING,
    permission: 'view',
    defaultSubTab: 'defects',
    subTabs: [
      {
        key: 'defects',
        label: 'Defects',
        icon: 'solar:bug-broken',
        feature: FEATURE_KEYS.QUALITY_PLANNING,
        permission: 'view',
        component: QualityDefectsTab,
      },
      {
        key: 'ncrs',
        label: 'NCR / CAPA',
        icon: 'solar:clipboard-remove-broken',
        feature: FEATURE_KEYS.QUALITY_PLANNING,
        permission: 'view',
        component: QualityNcrsTab,
      },
      {
        key: 'kpis',
        label: 'KPIs',
        icon: 'solar:chart-square-broken',
        feature: FEATURE_KEYS.QUALITY_PLANNING,
        permission: 'view',
        component: QualityKpisTab,
      },
    ],
  },
  {
    key: 'construction',
    label: 'Construction',
    icon: 'solar:buildings-2-broken',
    feature: FEATURE_KEYS.CONSTRUCTION_CONTRACT,
    permission: 'view',
    component: ConstructionTab,
  },
  {
    key: 'ai',
    label: 'AI Insights',
    icon: 'solar:magic-stick-3-broken',
    feature: FEATURE_KEYS.PF_AI,
    permission: 'view',
    component: AiInsightsTab,
    props: (ctx) => ({
      can: { run: Boolean(ctx.can?.run || ctx.parentCan?.update) },
    }),
  },
];
