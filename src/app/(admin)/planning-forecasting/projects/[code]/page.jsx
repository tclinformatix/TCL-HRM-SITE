'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Card, CardBody, Col, Row } from 'react-bootstrap'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import LoadingComponent from '@/components/ui/LoadingComponent'
import InfoAlert from '@/components/ui/InfoAlert'
import CardTabs from '@/components/ui/CardTabs'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import useModulePermissions from '@/hooks/useModulePermissions'
import useTabState from '@/hooks/useTabState'
import { showToast } from '@/utils/toast'
import DetailsPageHeader from '@/components/details/DetailsPageHeader'

import RagChip from '@/components/planning/RagChip'
import KpiStrip from '@/components/planning/KpiStrip'
import InsightPanel from '@/components/planning/InsightPanel'
import { indexTone, fmtIndex, fmtMoney } from '@/components/planning/planningFormat'
import { dashboardApi } from '../../analytics/utils/dashboardApi'
import { planningProfileApi } from './_features/overview/utils/planningProfileApi'
import OverviewTab from './_features/overview/OverviewTab'
import ScopeTab from './_features/scope/ScopeTab'
import ScheduleTab from './_features/schedules/ScheduleTab'
import BudgetTab from './_features/budget/BudgetTab'
import AllocationTab from '../../resources/components/AllocationTab'
import ForecastTab from './_features/forecast/ForecastTab'
import RiskTab from './_features/risk/RiskTab'
import StakeholdersTab from './_features/stakeholder/StakeholdersTab'
import QualityTab from './_features/quality/QualityTab'
import AiInsightsTab from '../../_features/ai/AiInsightsTab'
import ConstructionTab from './_features/construction/ConstructionTab'
import { insightApi, toPanelInsight } from '../../_features/ai/aiApi'

const TABS = [
  { eventKey: 'overview', label: 'Overview', icon: 'solar:widget-5-broken', tier: null },
  { eventKey: 'scope', label: 'Scope', icon: 'solar:clipboard-list-broken', tier: 'Tier 1 (next build pass)' },
  { eventKey: 'schedule', label: 'Schedule', icon: 'solar:calendar-broken', tier: 'Tier 1 (next build pass)' },
  { eventKey: 'resources', label: 'Resources', icon: 'solar:users-group-rounded-broken', tier: 'Tier 2' },
  { eventKey: 'budget', label: 'Budget', icon: 'solar:wallet-money-broken', tier: 'Tier 2' },
  { eventKey: 'forecast', label: 'Forecast', icon: 'solar:chart-2-broken', tier: 'Tier 3' },
  { eventKey: 'risk', label: 'Risk', icon: 'solar:danger-triangle-broken', tier: 'Tier 3' },
  { eventKey: 'stakeholders', label: 'Stakeholders', icon: 'solar:users-group-two-rounded-broken', tier: 'Tier 3' },
  { eventKey: 'quality', label: 'Quality', icon: 'solar:medal-ribbon-broken', tier: 'Tier 3' },
  { eventKey: 'construction', label: 'Construction', icon: 'solar:buildings-2-broken', tier: null },
  { eventKey: 'ai', label: 'AI Insights', icon: 'solar:magic-stick-3-broken', tier: null },
]

// Derived, not repeated: an unknown tab in the URL falls back to the
// default instead of rendering an empty card with nothing selected.
const TABS_KEYS = TABS.map((t) => t.eventKey)

const ProjectWorkspacePage = () => {
  const params = useParams()
  const searchParams = useSearchParams()
  const router = useRouter()
  const projectCode = decodeURIComponent(params.code)

  const { loading: permissionsLoading, can } = useModulePermissions('planning-program')
  const canUpdate = can.update

  const [activeTab, setActiveTab] = useTabState('tab', 'overview', { validTabs: TABS_KEYS })
  const [profile, setProfile] = useState(null)
  const [noProfile, setNoProfile] = useState(false)
  const [loading, setLoading] = useState(true)

  const [panelInsights, setPanelInsights] = useState([])
  const [insightsLoading, setInsightsLoading] = useState(false)

  // The header used to print a hardcoded "—" in all five tiles while the
  // project's snapshot genuinely held SPI/CPI/EAC. Read the same cockpit
  // bundle the analytics page reads so the numbers agree everywhere.
  const [snapshot, setSnapshot] = useState(null)
  const [snapshotStale, setSnapshotStale] = useState(false)
  const [refreshing, setRefreshing] = useState(false)

  const loadHealth = useCallback(async (force = false) => {
    if (force) setRefreshing(true)
    try {
      const d = await dashboardApi.projectHealth(projectCode, force)
      setSnapshot(d?.data || null)
      setSnapshotStale(Boolean(d?.is_stale))
    } catch {
      setSnapshot(null)
    } finally {
      if (force) setRefreshing(false)
    }
  }, [projectCode])

  useEffect(() => { loadHealth() }, [loadHealth])

  const refreshHealth = useCallback(async () => {
    await loadHealth(true)
    showToast('Project KPIs recomputed.', 'success')
  }, [loadHealth])

  const loadInsights = useCallback(async () => {
    setInsightsLoading(true)
    try {
      const d = await insightApi.list({ scope: projectCode, scope_level: 'project', status: 'new' }).catch(() => null)
      setPanelInsights((d?.results || []).map(toPanelInsight))
    } finally {
      setInsightsLoading(false)
    }
  }, [projectCode])

  useEffect(() => { loadInsights() }, [loadInsights])

  const ackInsight = useCallback(async (ins) => {
    try { await insightApi.acknowledge(ins.id); showToast('Insight acknowledged.', 'success'); loadInsights() }
    catch (err) { showToast(err.message || 'Failed.', 'danger') }
  }, [loadInsights])

  const dismissInsight = useCallback(async (ins) => {
    try { await insightApi.dismiss(ins.id); showToast('Insight dismissed.', 'success'); loadInsights() }
    catch (err) { showToast(err.message || 'Failed.', 'danger') }
  }, [loadInsights])

  const loadProfile = useCallback(async (silent = false) => {
    if (!silent) setLoading(true)
    try {
      const data = await planningProfileApi.getProfile(projectCode)
      setProfile(data?.data || data)
      setNoProfile(false)
    } catch (err) {
      if (err.status === 404 || /not found|does not exist|404/i.test(err.message || '')) {
        setNoProfile(true)
        setProfile(null)
      } else {
        showToast(err.message || 'Failed to load project.', 'danger')
      }
    } finally {
      if (!silent) setLoading(false)
    }
  }, [projectCode])

  useEffect(() => { loadProfile() }, [loadProfile])

  const health = profile?.health || 'not_planned'
  const projectName = profile?.project_name || profile?.project?.project_name || projectCode

  // Every tile earns its space: the number, and one line saying what it means.
  // A bare "0.90" tells nobody whether to act.
  const kpi = useMemo(() => {
    const b = snapshot?.kpis || {}
    const sched = b.schedule || {}
    const cost = b.cost || {}
    const risk = b.risk || {}
    const num = (v) => (v === null || v === undefined || v === '' ? null : Number(v))

    const spi = num(sched.spi)
    const cpi = num(cost.cpi)
    const eac = num(cost.eac)
    const bac = num(cost.bac)
    const vac = num(cost.vac)
    const slip = num(sched.slip_days)
    const exposure = num(risk.open_risk_exposure)
    const highCritical = num(risk.high_critical_count) || 0
    const top = (risk.top_risks || [])[0] || null

    const eacTone = vac === null ? 'secondary' : vac < 0 ? 'danger' : 'success'
    return {
      spi,
      // `slip_days` is the forecast finish against the planned finish in
      // calendar days -- NOT the earned-schedule variance the Forecast tab
      // shows, which counts working days with the opposite sign. Both are
      // legitimate and they routinely differ, so the caption names which one
      // this is; unlabelled, the two panels read as contradicting each other
      // ("5 d behind" here against "On schedule" there, under the same SPI).
      spiSub: spi === null ? 'No schedule baseline'
        : slip ? `Forecast finish ${slip > 0 ? '+' : '\u2212'}${Math.abs(slip)} d vs plan`
        : spi >= 0.98 ? 'On plan' : 'Behind plan',
      cpi,
      cpiSub: cpi === null ? 'No cost baseline' : cpi >= 0.98 ? 'On budget' : 'Spending over plan',
      eac,
      eacTone,
      // VAC, not BAC: "over by 8 L" is the sentence someone acts on; the
      // baseline on its own only invites mental arithmetic.
      eacSub: vac !== null ? `${vac < 0 ? 'Over' : 'Under'} by ${fmtMoney(Math.abs(vac))}`
        : bac !== null ? `vs BAC ${fmtMoney(bac)}` : 'No cost baseline',
      exposure,
      exposureSub: exposure === null ? 'No open risks'
        : `${highCritical} high/critical open`,
      topRiskValue: top ? (top.priority || '—').toUpperCase() : '—',
      topRiskSub: top ? (top.title || top.risk_ref) : 'No risks registered',
      topRiskTone: top ? ({ critical: 'danger', high: 'danger', medium: 'warning', low: 'info' }[top.priority] || 'secondary') : 'secondary',
      topRiskId: top?.id || '',
    }
  }, [snapshot])

  const tabs = useMemo(() => TABS, [])

  if (permissionsLoading) return <LoadingComponent message="Checking permissions…" />

  const activeTabCfg = tabs.find((t) => t.eventKey === activeTab) || tabs[0]

  return (
    <PageAccessGuard featureName="planning-program" requiredAction="view">
      <>
        <PageTitle title="Project Workspace" />

        {/* Persistent header */}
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

            {/* Provenance: numbers with no date are numbers nobody trusts. */}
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
              <button type="button" className="btn btn-link btn-sm p-0 text-decoration-none"
                onClick={refreshHealth} disabled={refreshing}>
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
                  to: { type: 'schedule', projectCode } 
},
                {
 key: 'cpi',
label: 'Cost (CPI)',
value: fmtIndex(kpi.cpi),
sub: kpi.cpiSub,
                  icon: 'solar:speedometer-middle-broken',
variant: indexTone(kpi.cpi),
                  to: { type: 'analysis', projectCode } 
},
                {
 key: 'eac',
label: 'Forecast (EAC)',
value: fmtMoney(kpi.eac),
sub: kpi.eacSub,
                  icon: 'solar:wallet-money-broken',
variant: kpi.eacTone,
                  to: { type: 'budget_version', id: '', projectCode } 
},
                {
 key: 'exposure',
label: 'Risk exposure',
value: fmtMoney(kpi.exposure),
sub: kpi.exposureSub,
                  icon: 'solar:danger-triangle-broken',
variant: kpi.exposure ? 'warning' : 'secondary',
                  to: { type: 'risk', id: '', projectCode } 
},
                {
 key: 'top-risk',
label: 'Top risk',
value: kpi.topRiskValue,
sub: kpi.topRiskSub,
                  icon: 'solar:bell-broken',
variant: kpi.topRiskTone,
                  to: { type: 'risk', id: kpi.topRiskId || '', projectCode } 
},
                {
 key: 'ai',
label: 'AI warnings',
value: panelInsights.length || 0,
                  sub: panelInsights.length ? 'Open early-warnings' : 'Nothing flagged',
                  icon: 'solar:magic-stick-3-broken',
                  variant: panelInsights.length ? 'danger' : 'secondary',
                  onClick: () => setActiveTab('ai') 
},
              ]}
            />
          </CardBody>
        </Card>

        <InsightPanel
          insights={panelInsights}
          loading={insightsLoading}
          onAck={ackInsight}
          onDismiss={dismissInsight}
          emptyText="No open AI early-warnings for this project."
          hideWhenEmpty={false}
        />

        {/* Tabs */}
        <Card className="border">
          <CardTabs tabs={tabs} activeKey={activeTab} onSelect={setActiveTab} />
          <CardBody>
             {activeTab === 'overview' ? (
              <OverviewTab
                projectCode={projectCode}
                profile={profile}
                loading={loading}
                noProfile={noProfile}
                canUpdate={canUpdate}
                loadProfile={loadProfile}
              />
            ) : activeTab === 'scope' ? (
              <ScopeTab projectCode={projectCode} />
            ) : activeTab === 'schedule' ? (
              <ScheduleTab projectCode={projectCode} />
            ) : activeTab === 'budget' ? (
              <BudgetTab projectCode={projectCode} />
            ) : activeTab === 'resources' ? (
              <AllocationTab projectCode={projectCode} can={{ view: true, create: true, update: true, delete: true }} />
            ) : activeTab === 'forecast' ? (
              <ForecastTab projectCode={projectCode} />
            ) : activeTab === 'risk' ? (
              <RiskTab projectCode={projectCode} />
            ) : activeTab === 'stakeholders' ? (
              <StakeholdersTab projectCode={projectCode} />
            ) : activeTab === 'quality' ? (
              <QualityTab projectCode={projectCode} />
            ) : activeTab === 'ai' ? (
              <AiInsightsTab projectCode={projectCode} can={{ run: canUpdate }} />
            ) : activeTab === 'construction' ? (
              <ConstructionTab projectCode={projectCode} />
            ) : (
              <InfoAlert variant="info" alignStart>
                <strong>{activeTabCfg.label}</strong> is not available yet — ships in <strong>{activeTabCfg.tier}</strong>.
                The Workspace shell is in place, so this tab will light up when its tier is built.
              </InfoAlert>
            )}
          </CardBody>
        </Card>
      </>
    </PageAccessGuard>
  )
}

export default ProjectWorkspacePage
