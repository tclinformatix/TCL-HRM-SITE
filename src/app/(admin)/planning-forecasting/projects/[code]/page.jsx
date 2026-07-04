'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Card, CardBody, Col, Row } from 'react-bootstrap'
import { useParams, useSearchParams } from 'next/navigation'
// import PageAccessGuard from '@/components/guards/PageAccessGuard' // TEMP: permission gating disabled for design review
import PageTitle from '@/components/ui/PageTitle'
import LoadingComponent from '@/components/ui/LoadingComponent'
import InfoAlert from '@/components/ui/InfoAlert'
import AppButton from '@/components/ui/AppButton'
import CardTabs from '@/components/ui/CardTabs'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
// import { usePagePermissions } from '@/hooks/usePermissions' // TEMP: permission gating disabled for design review
import useTabState from '@/hooks/useTabState'
import { showToast } from '@/utils/toast'

import RagChip from '@/components/planning/RagChip'
import KpiStat from '@/components/planning/KpiStat'
import InsightPanel from '@/components/planning/InsightPanel'
import { planningProfileApi } from '../utils/projectsApi'
import OverviewTab from './components/OverviewTab'
import ScopeTab from '../../_features/scope/ScopeTab'
import ScheduleTab from '../../_features/wbs/ScheduleTab'
import BudgetTab from '../../_features/budget/BudgetTab'
import AllocationTab from '../../resources/components/AllocationTab'
import ForecastTab from '../../_features/forecast/ForecastTab'
import RiskTab from '../../_features/risk/RiskTab'
import StakeholdersTab from '../../_features/stakeholder/StakeholdersTab'
import QualityTab from '../../_features/quality/QualityTab'
import AiInsightsTab from '../../_features/ai/AiInsightsTab'
import WorkspaceConstructionTab from '../../construction/components/WorkspaceConstructionTab'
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

const ProjectWorkspacePage = () => {
  const params = useParams()
  const searchParams = useSearchParams()
  const projectCode = decodeURIComponent(params.code)
  const companyId = searchParams.get('company_id') || ''

  // TEMP (design review): permission gating bypassed.
  // const { loading: permissionsLoading, hasPermission } = usePagePermissions('planning-schedule', ['view', 'update'])
  const permissionsLoading = false
  const canUpdate = true

  const [activeTab, setActiveTab] = useTabState('tab', 'overview')
  const [profile, setProfile] = useState(null)
  const [noProfile, setNoProfile] = useState(false)
  const [loading, setLoading] = useState(true)

  const [panelInsights, setPanelInsights] = useState([])
  const [insightsLoading, setInsightsLoading] = useState(false)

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

  const loadProfile = useCallback(async () => {
    setLoading(true)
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
      setLoading(false)
    }
  }, [projectCode])

  useEffect(() => { loadProfile() }, [loadProfile])

  const health = profile?.health || 'not_planned'
  const projectName = profile?.project_name || profile?.project?.project_name || projectCode

  const tabs = useMemo(() => TABS, [])

  if (permissionsLoading) return <LoadingComponent message="Checking permissions…" />

  const activeTabCfg = tabs.find((t) => t.eventKey === activeTab) || tabs[0]

  return (
    /* TEMP: <PageAccessGuard featureName="planning-schedule" requiredAction="view"> disabled for design review */
    <>
      <>
        <PageTitle title="Project Workspace" />

        {/* Persistent header */}
        <Card className="border mb-3">
          <CardBody className="py-3">
            <div className="d-flex flex-wrap justify-content-between align-items-start gap-2">
              <div>
                <div className="d-flex align-items-center gap-2">
                  <h4 className="mb-0 fw-semibold">{projectName}</h4>
                  <RagChip level={health} size="md" />
                </div>
                <div className="text-muted font-monospace">{projectCode}</div>
              </div>
              <a href="/planning-forecasting/projects" className="btn btn-sm btn-soft-secondary d-inline-flex align-items-center gap-1">
                <IconifyIcon icon="solar:alt-arrow-left-broken" /> Projects
              </a>
            </div>

            <Row className="g-2 mt-1">
              <Col xs={6} md={2}><KpiStat label="SPI" value="—" icon="solar:speedometer-low-broken" variant="primary" to={{ type: 'schedule', projectCode }} /></Col>
              <Col xs={6} md={2}><KpiStat label="CPI" value="—" icon="solar:speedometer-middle-broken" variant="info" to={{ type: 'analysis', projectCode }} /></Col>
              <Col xs={6} md={2}><KpiStat label="EAC" value="—" icon="solar:wallet-money-broken" variant="success" to={{ type: 'budget_version', id: '', projectCode }} /></Col>
              <Col xs={6} md={2}><KpiStat label="Exposure" value="—" icon="solar:danger-triangle-broken" variant="warning" to={{ type: 'risk', id: '', projectCode }} /></Col>
              <Col xs={6} md={2}><KpiStat label="Top Risk" value="—" icon="solar:bell-broken" variant="danger" to={{ type: 'risk', id: '', projectCode }} /></Col>
              <Col xs={6} md={2}><KpiStat label="AI Warnings" value={panelInsights.length || '—'} icon="solar:magic-stick-3-broken" variant={panelInsights.length ? 'danger' : 'secondary'} onClick={() => setActiveTab('ai')} /></Col>
            </Row>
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
                companyId={companyId}
                profile={profile}
                loading={loading}
                noProfile={noProfile}
                canUpdate={canUpdate}
                loadProfile={loadProfile}
              />
            ) : activeTab === 'scope' ? (
              <ScopeTab projectCode={projectCode} />
            ) : activeTab === 'schedule' ? (
              <ScheduleTab projectCode={projectCode} companyId={companyId} />
            ) : activeTab === 'budget' ? (
              <BudgetTab projectCode={projectCode} companyId={companyId} />
            ) : activeTab === 'resources' ? (
              companyId ? <AllocationTab companyId={companyId} can={{ view: true, create: true, update: true, delete: true }} /> : (
                <InfoAlert variant="info">Open this project from the <strong>Projects</strong> list so the workspace knows its company, then resource allocation loads here.</InfoAlert>
              )
            ) : activeTab === 'forecast' ? (
              <ForecastTab projectCode={projectCode} companyId={companyId} />
            ) : activeTab === 'risk' ? (
              <RiskTab projectCode={projectCode} companyId={companyId} />
            ) : activeTab === 'stakeholders' ? (
              <StakeholdersTab projectCode={projectCode} companyId={companyId} />
            ) : activeTab === 'quality' ? (
              <QualityTab projectCode={projectCode} companyId={companyId} />
            ) : activeTab === 'ai' ? (
              <AiInsightsTab projectCode={projectCode} can={{ run: canUpdate }} />
            ) : activeTab === 'construction' ? (
              <WorkspaceConstructionTab projectCode={projectCode} companyId={companyId} />
            ) : (
              <InfoAlert variant="info" alignStart>
                <strong>{activeTabCfg.label}</strong> is not available yet — ships in <strong>{activeTabCfg.tier}</strong>.
                The Workspace shell is in place, so this tab will light up when its tier is built.
              </InfoAlert>
            )}
          </CardBody>
        </Card>
      </>
    </>
  )
}

export default ProjectWorkspacePage
