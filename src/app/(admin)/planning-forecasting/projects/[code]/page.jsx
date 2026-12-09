'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Card, CardBody } from 'react-bootstrap';
import { useParams, useRouter } from 'next/navigation';
import {
  CrudWorkspaceHub,
  DetailsPageHeader,
  FEATURE_KEYS,
  IconifyIcon,
  PageTitle,
  showToast,
} from '@/core';

import RagChip from '@/components/planning/RagChip';
import KpiStrip from '@/components/planning/KpiStrip';
import InsightPanel from '@/components/planning/InsightPanel';
import { fmtIndex, fmtMoney, indexTone } from '@/components/planning/planningFormat';
import { dashboardApi } from '../../analytics/utils/dashboardApi';
import { insightApi, toPanelInsight } from '../../_features/ai/aiApi';
import AllocationTab from '../../resources/components/AllocationTab';
import AiInsightsTab from '../../_features/ai/AiInsightsTab';
import { PROJECT_WORKSPACE_CONFIG } from './config/module.config';
import { planningProfileApi } from './_features/overview/utils/planningProfileApi';

// Primary tab components
import OverviewTab from './_features/overview/OverviewTab';
import ScopeTab from './_features/scope/ScopeTab';
import ScheduleTab from './_features/schedules/ScheduleTab';
import BudgetTab from './_features/budget/BudgetTab';
import ForecastTab from './_features/forecast/ForecastTab';
import ConstructionTab from './_features/construction/ConstructionTab';

// Risk 2-level sub-tabs (directly hosted by CrudWorkspaceHub)
import RiskRegisterTab from './_features/risk/components/tabs/RegisterTab';
import RiskMatrixTab from './_features/risk/components/tabs/MatrixTab';
import RiskIssuesTab from './_features/risk/components/tabs/IssuesTab';
import RiskLogsTab from './_features/risk/components/tabs/LogsTab';
import RiskLessonsTab from './_features/risk/components/tabs/LessonsTab';

// Stakeholder 2-level sub-tabs (directly hosted by CrudWorkspaceHub)
import StakeholderRegisterTab from './_features/stakeholder/components/tabs/register/RegisterTab';
import StakeholderMeetingsTab from './_features/stakeholder/components/tabs/meetings/MeetingsTab';
import StakeholderDecisionsTab from './_features/stakeholder/components/tabs/decisions/DecisionsTab';
import StakeholderEscalationsTab from './_features/stakeholder/components/tabs/escalations/EscalationsTab';

// Quality 2-level sub-tabs (directly hosted by CrudWorkspaceHub)
import QualityDefectsTab from './_features/quality/components/tabs/DefectsTab';
import QualityNcrsTab from './_features/quality/components/tabs/NcrsTab';
import QualityKpisTab from './_features/quality/components/tabs/KpisTab';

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

const ProjectWorkspacePage = () => {
  const params = useParams();
  const router = useRouter();
  const projectCode = decodeURIComponent(params.code);

  const [profile, setProfile] = useState(null);
  const [noProfile, setNoProfile] = useState(false);
  const [loading, setLoading] = useState(true);

  const [panelInsights, setPanelInsights] = useState([]);
  const [insightsLoading, setInsightsLoading] = useState(false);

  const [snapshot, setSnapshot] = useState(null);
  const [snapshotStale, setSnapshotStale] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const loadHealth = useCallback(
    async (force = false) => {
      if (force) setRefreshing(true);
      try {
        const d = await dashboardApi.projectHealth(projectCode, force);
        setSnapshot(d?.data || null);
        setSnapshotStale(Boolean(d?.is_stale));
      } catch {
        setSnapshot(null);
      } finally {
        if (force) setRefreshing(false);
      }
    },
    [projectCode]
  );

  useEffect(() => {
    loadHealth();
  }, [loadHealth]);

  const refreshHealth = useCallback(async () => {
    await loadHealth(true);
    showToast('Project KPIs recomputed.', 'success');
  }, [loadHealth]);

  const loadInsights = useCallback(async () => {
    setInsightsLoading(true);
    try {
      const d = await insightApi
        .list({ scope: projectCode, scope_level: 'project', status: 'new' })
        .catch(() => null);
      setPanelInsights((d?.results || []).map(toPanelInsight));
    } finally {
      setInsightsLoading(false);
    }
  }, [projectCode]);

  useEffect(() => {
    loadInsights();
  }, [loadInsights]);

  const ackInsight = useCallback(
    async (ins) => {
      try {
        await insightApi.acknowledge(ins.id);
        showToast('Insight acknowledged.', 'success');
        loadInsights();
      } catch (err) {
        showToast(err.message || 'Failed.', 'danger');
      }
    },
    [loadInsights]
  );

  const dismissInsight = useCallback(
    async (ins) => {
      try {
        await insightApi.dismiss(ins.id);
        showToast('Insight dismissed.', 'success');
        loadInsights();
      } catch (err) {
        showToast(err.message || 'Failed.', 'danger');
      }
    },
    [loadInsights]
  );

  const loadProfile = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      try {
        const data = await planningProfileApi.getProfile(projectCode);
        setProfile(data?.data || data);
        setNoProfile(false);
      } catch (err) {
        if (err.status === 404 || /not found|does not exist|404/i.test(err.message || '')) {
          setNoProfile(true);
          setProfile(null);
        } else {
          showToast(err.message || 'Failed to load project.', 'danger');
        }
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [projectCode]
  );

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const health = profile?.health || 'not_planned';
  const projectName = profile?.project_name || profile?.project?.project_name || projectCode;

  const kpi = useMemo(() => {
    const b = snapshot?.kpis || {};
    const sched = b.schedule || {};
    const cost = b.cost || {};
    const risk = b.risk || {};
    const num = (v) => (v === null || v === undefined || v === '' ? null : Number(v));

    const spi = num(sched.spi);
    const cpi = num(cost.cpi);
    const eac = num(cost.eac);
    const bac = num(cost.bac);
    const vac = num(cost.vac);
    const slip = num(sched.slip_days);
    const exposure = num(risk.open_risk_exposure);
    const highCritical = num(risk.high_critical_count) || 0;
    const top = (risk.top_risks || [])[0] || null;

    const eacTone = vac === null ? 'secondary' : vac < 0 ? 'danger' : 'success';
    return {
      spi,
      spiSub:
        spi === null
          ? 'No schedule baseline'
          : slip
            ? `Forecast finish ${slip > 0 ? '+' : '\u2212'}${Math.abs(slip)} d vs plan`
            : spi >= 0.98
              ? 'On plan'
              : 'Behind plan',
      cpi,
      cpiSub:
        cpi === null ? 'No cost baseline' : cpi >= 0.98 ? 'On budget' : 'Spending over plan',
      eac,
      eacTone,
      eacSub:
        vac !== null
          ? `${vac < 0 ? 'Over' : 'Under'} by ${fmtMoney(Math.abs(vac))}`
          : bac !== null
            ? `vs BAC ${fmtMoney(bac)}`
            : 'No cost baseline',
      exposure,
      exposureSub: exposure === null ? 'No open risks' : `${highCritical} high/critical open`,
      topRiskValue: top ? (top.priority || '—').toUpperCase() : '—',
      topRiskSub: top ? top.title || top.risk_ref : 'No risks registered',
      topRiskTone: top
        ? { critical: 'danger', high: 'danger', medium: 'warning', low: 'info' }[top.priority] ||
          'secondary'
        : 'secondary',
      topRiskId: top?.id || '',
    };
  }, [snapshot]);

  const extraScope = useMemo(
    () => ({
      profile,
      loading,
      noProfile,
      loadProfile,
    }),
    [profile, loading, noProfile, loadProfile]
  );

  return (
    <CrudWorkspaceHub
      config={PROJECT_WORKSPACE_CONFIG}
      features={PROJECT_WORKSPACE_FEATURES}
      tabs={PROJECT_WORKSPACE_TABS}
      tabKey="tab"
      subTabKey="sub_tab"
      defaultTab="overview"
      projectCode={projectCode}
      record={profile}
      extraScope={extraScope}
      reload={() => loadProfile(true)}
      header={(ctx) => (
        <>
          <PageTitle title="Project Workspace" subName="Planning & Forecasting" />
          <Card className="border mb-3">
            <CardBody className="py-3">
              <DetailsPageHeader
                title={
                  <span className="d-flex align-items-center gap-2">
                    <span className="fw-semibold">{projectName}</span>
                    <RagChip level={health} size="md" />
                  </span>
                }
                subTitle={projectCode}
                onBack={() => router.push('/planning-forecasting/projects')}
                actions={[]}
              />

              <div className="d-flex align-items-center flex-wrap gap-2 mt-2">
                {snapshot?.as_of_date && (
                  <span className="badge bg-light text-muted fw-normal border">
                    <IconifyIcon icon="solar:calendar-minimalistic-broken" className="me-1" />
                    KPIs as of {snapshot.as_of_date}
                  </span>
                )}
                {snapshotStale && (
                  <span className="badge bg-warning-subtle text-warning-emphasis fw-normal">
                    <IconifyIcon icon="solar:clock-circle-broken" className="me-1" />
                    Stale
                  </span>
                )}
                <button
                  type="button"
                  className="btn btn-link btn-sm p-0 text-decoration-none"
                  onClick={refreshHealth}
                  disabled={refreshing}
                >
                  <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                  {refreshing ? 'Recomputing…' : 'Recompute'}
                </button>
              </div>

              <KpiStrip
                className="mt-3"
                items={[
                  {
                    key: 'spi',
                    label: 'Schedule (SPI)',
                    value: fmtIndex(kpi.spi),
                    sub: kpi.spiSub,
                    icon: 'solar:speedometer-low-broken',
                    variant: indexTone(kpi.spi),
                    to: { type: 'schedule', projectCode },
                  },
                  {
                    key: 'cpi',
                    label: 'Cost (CPI)',
                    value: fmtIndex(kpi.cpi),
                    sub: kpi.cpiSub,
                    icon: 'solar:speedometer-middle-broken',
                    variant: indexTone(kpi.cpi),
                    to: { type: 'analysis', projectCode },
                  },
                  {
                    key: 'eac',
                    label: 'Forecast (EAC)',
                    value: fmtMoney(kpi.eac),
                    sub: kpi.eacSub,
                    icon: 'solar:wallet-money-broken',
                    variant: kpi.eacTone,
                    to: { type: 'budget_version', id: '', projectCode },
                  },
                  {
                    key: 'exposure',
                    label: 'Risk exposure',
                    value: fmtMoney(kpi.exposure),
                    sub: kpi.exposureSub,
                    icon: 'solar:danger-triangle-broken',
                    variant: kpi.exposure ? 'warning' : 'secondary',
                    to: { type: 'risk', id: '', projectCode },
                  },
                  {
                    key: 'top-risk',
                    label: 'Top risk',
                    value: kpi.topRiskValue,
                    sub: kpi.topRiskSub,
                    icon: 'solar:bell-broken',
                    variant: kpi.topRiskTone,
                    to: { type: 'risk', id: kpi.topRiskId || '', projectCode },
                  },
                  {
                    key: 'ai',
                    label: 'AI warnings',
                    value: panelInsights.length || 0,
                    sub: panelInsights.length ? 'Open early-warnings' : 'Nothing flagged',
                    icon: 'solar:magic-stick-3-broken',
                    variant: panelInsights.length ? 'danger' : 'secondary',
                    onClick: () => ctx.setActiveTab('ai'),
                  },
                ]}
              />
            </CardBody>
          </Card>
        </>
      )}
      beforeTabs={
        <InsightPanel
          insights={panelInsights}
          loading={insightsLoading}
          onAck={ackInsight}
          onDismiss={dismissInsight}
          emptyText="No open AI early-warnings for this project."
          hideWhenEmpty={false}
        />
      }
    />
  );
};

export default ProjectWorkspacePage;
