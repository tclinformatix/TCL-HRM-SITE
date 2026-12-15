'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Card, CardBody } from 'react-bootstrap';
import { useParams, useRouter } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CrudWorkspaceHub,
  DetailsPageHeader,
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
import { PROJECT_WORKSPACE_CONFIG } from './config/module.config';
import {
  PROJECT_WORKSPACE_FEATURES,
  PROJECT_WORKSPACE_TABS,
} from './config/tabs.config';
import { planningProfileApi } from './_features/overview/utils/planningProfileApi';

const ProjectWorkspacePage = () => {
  const params = useParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const projectCode = decodeURIComponent(params.code);

  const [refreshing, setRefreshing] = useState(false);
  const lastProfileErrAtRef = useRef(0);

  const profileQuery = useQuery({
    queryKey: ['pf-project-profile', projectCode],
    queryFn: async () => {
      const data = await planningProfileApi.getProfile(projectCode);
      return data?.data || data;
    },
    enabled: Boolean(projectCode),
    retry: false,
    staleTime: 30 * 1000,
    refetchOnWindowFocus: false,
  });

  const isProfileNotFound = Boolean(
    profileQuery.error &&
      (profileQuery.error.status === 404 ||
        /not found|does not exist|404/i.test(profileQuery.error.message || ''))
  );

  useEffect(() => {
    if (
      !profileQuery.error ||
      isProfileNotFound ||
      !profileQuery.errorUpdatedAt ||
      lastProfileErrAtRef.current === profileQuery.errorUpdatedAt
    ) {
      return;
    }
    lastProfileErrAtRef.current = profileQuery.errorUpdatedAt;
    showToast(profileQuery.error.message || 'Failed to load project.', 'danger');
  }, [profileQuery.error, profileQuery.errorUpdatedAt, isProfileNotFound]);

  const profile = isProfileNotFound ? null : (profileQuery.data ?? null);
  const noProfile = isProfileNotFound;
  const loading = profileQuery.isLoading;
  const loadProfile = useCallback(() => profileQuery.refetch(), [profileQuery]);

  const insightsQuery = useQuery({
    queryKey: ['pf-project-insights', projectCode],
    queryFn: async () => {
      const d = await insightApi
        .list({ scope: projectCode, scope_level: 'project', status: 'new' })
        .catch(() => null);
      return (d?.results || []).map(toPanelInsight);
    },
    enabled: Boolean(projectCode),
    staleTime: 30 * 1000,
    refetchOnWindowFocus: false,
  });

  const panelInsights = insightsQuery.data ?? [];
  const insightsLoading = insightsQuery.isLoading;
  const loadInsights = useCallback(() => insightsQuery.refetch(), [insightsQuery]);

  const healthQuery = useQuery({
    queryKey: ['pf-project-health', projectCode],
    queryFn: () => dashboardApi.projectHealth(projectCode, false).catch(() => null),
    enabled: Boolean(projectCode),
    staleTime: 30 * 1000,
    refetchOnWindowFocus: false,
  });

  const snapshot = healthQuery.data?.data || null;
  const snapshotStale = Boolean(healthQuery.data?.is_stale);

  const refreshHealth = useCallback(async () => {
    setRefreshing(true);
    try {
      const d = await dashboardApi.projectHealth(projectCode, true);
      queryClient.setQueryData(['pf-project-health', projectCode], d);
      showToast('Project KPIs recomputed.', 'success');
    } catch {
      queryClient.setQueryData(['pf-project-health', projectCode], null);
    } finally {
      setRefreshing(false);
    }
  }, [projectCode, queryClient]);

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
