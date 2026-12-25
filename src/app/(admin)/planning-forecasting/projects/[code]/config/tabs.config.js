import dynamic from 'next/dynamic';
import { FEATURE_KEYS } from '@/core';

const AllocationTab = dynamic(() => import('../../../resources/components/AllocationTab'), { ssr: false });
const AiInsightsTab = dynamic(() => import('../../../_features/ai/AiInsightsTab'), { ssr: false });

// Primary tab components
const OverviewTab = dynamic(() => import('../_features/overview/OverviewTab'), { ssr: false });
const ScopeTab = dynamic(() => import('../_features/scope/ScopeTab'), { ssr: false });
const ScheduleTab = dynamic(() => import('../_features/schedules/ScheduleTab'), { ssr: false });
const BudgetTab = dynamic(() => import('../_features/budget/BudgetTab'), { ssr: false });
const ForecastTab = dynamic(() => import('../_features/forecast/ForecastTab'), { ssr: false });
const ConstructionTab = dynamic(() => import('../_features/construction/ConstructionTab'), { ssr: false });

// Risk 2-level sub-tabs (directly hosted by CrudWorkspaceHub)
const RiskRegisterTab = dynamic(() => import('../_features/risk/components/tabs/RegisterTab'), { ssr: false });
const RiskMatrixTab = dynamic(() => import('../_features/risk/components/tabs/MatrixTab'), { ssr: false });
const RiskIssuesTab = dynamic(() => import('../_features/risk/components/tabs/IssuesTab'), { ssr: false });
const RiskLogsTab = dynamic(() => import('../_features/risk/components/tabs/LogsTab'), { ssr: false });
const RiskLessonsTab = dynamic(() => import('../_features/risk/components/tabs/LessonsTab'), { ssr: false });

// Stakeholder 2-level sub-tabs (directly hosted by CrudWorkspaceHub)
const StakeholderRegisterTab = dynamic(() => import('../_features/stakeholder/components/tabs/register/RegisterTab'), { ssr: false });
const StakeholderMeetingsTab = dynamic(() => import('../_features/stakeholder/components/tabs/meetings/MeetingsTab'), { ssr: false });
const StakeholderDecisionsTab = dynamic(() => import('../_features/stakeholder/components/tabs/decisions/DecisionsTab'), { ssr: false });
const StakeholderEscalationsTab = dynamic(() => import('../_features/stakeholder/components/tabs/escalations/EscalationsTab'), { ssr: false });

// Quality 2-level sub-tabs (directly hosted by CrudWorkspaceHub)
const QualityDefectsTab = dynamic(() => import('../_features/quality/components/tabs/DefectsTab'), { ssr: false });
const QualityNcrsTab = dynamic(() => import('../_features/quality/components/tabs/NcrsTab'), { ssr: false });
const QualityKpisTab = dynamic(() => import('../_features/quality/components/tabs/KpisTab'), { ssr: false });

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
