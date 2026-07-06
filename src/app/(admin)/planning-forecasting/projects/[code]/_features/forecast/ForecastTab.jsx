'use client'

import { useEffect, useMemo, useState } from 'react'
import { Card, CardBody, Spinner } from 'react-bootstrap'
import InfoAlert from '@/components/ui/InfoAlert'
import CardTabs from '@/components/ui/CardTabs'
import useActionConfirm from '@/hooks/useActionConfirm'
import { showToast } from '@/utils/toast'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import useModuleUtils from '@/hooks/useModuleUtils'
import useOpt from '@/hooks/useOpt'
import useModulePermissions from '@/hooks/useModulePermissions'
import AccessDeniedView from '@/components/guards/AccessDeniedView'
import { useRouter, useSearchParams } from 'next/navigation'

import { schedulesApi } from '../schedules/utils/schedulesApi'
import { forecastScheduleApi } from './utils/forecastApi'

import EvmTab from './components/tabs/EvmTab'
import BurnTab from './components/tabs/BurnTab'
import PredictionTab from './components/tabs/PredictionTab'
import DelaysTab from './components/tabs/DelaysTab'
import MonteCarloTab from './components/tabs/MonteCarloTab'

const SUB_TABS = [
  { eventKey: 'evm', label: 'EVM & Critical Path', icon: 'solar:speedometer-middle-broken' },
  { eventKey: 'burn', label: 'Burn / S-Curve', icon: 'solar:chart-2-broken' },
  { eventKey: 'prediction', label: 'Prediction', icon: 'solar:crown-star-broken' },
  { eventKey: 'delays', label: 'Delays', icon: 'solar:hourglass-broken' },
  { eventKey: 'montecarlo', label: 'Monte-Carlo', icon: 'solar:dice-broken' },
]

export default function ForecastTab({ projectCode, companyId }) {
  const router = useRouter()
  const searchParams = useSearchParams()

  const { loading: permissionsLoading, can } = useModulePermissions('project-forecast', [
    'view',
    'create',
    'update',
    'delete',
    'reschedule',
    'simulate',
    'audit-view',
    'audit-view-model',
  ])

  const urlSubTab = searchParams.get('subTab')
  const urlScheduleId = searchParams.get('scheduleId')
  const initialTab = ['evm', 'burn', 'prediction', 'delays', 'montecarlo'].includes(urlSubTab) ? urlSubTab : 'evm'
  const [activeTab, setActiveTab] = useState(initialTab)

  useEffect(() => {
    const currentSubTab = searchParams.get('subTab')
    const validTab = ['evm', 'burn', 'prediction', 'delays', 'montecarlo'].includes(currentSubTab) ? currentSubTab : 'evm'
    if (validTab !== activeTab) {
      setActiveTab(validTab)
    }
  }, [searchParams, activeTab])

  const [schedules, setSchedules] = useState([])
  const [scheduleId, setScheduleId] = useState(null)
  const [loadingSched, setLoadingSched] = useState(false)

  const { triggerConfirm, confirmModalProps } = useActionConfirm()

  // Fetch options (series, periods, companies) using the useModuleUtils hook
  const {
    series = {},
    period = {},
    initLoading: utilsLoading,
  } = useModuleUtils(
    forecastScheduleApi.utils,
    {
      series: { default: {} },
      period: { default: {} },
    },
    {
      companyId: companyId,
      urlKey: 'company_id',
    }
  )

  const seriesOptions = useOpt(series)
  const periodOptions = useOpt(period)

  // Fetch list of schedules
  useEffect(() => {
    if (!companyId) return
    setLoadingSched(true)
    schedulesApi.list(companyId, projectCode)
      .then((d) => {
        const rows = d?.results || []
        setSchedules(rows)
      })
      .catch((err) => showToast(err.message || 'Failed to load schedules.', 'danger'))
      .finally(() => setLoadingSched(false))
  }, [companyId, projectCode])

  // Sync and auto-select latest schedule version
  useEffect(() => {
    if (!schedules.length) return

    const sortedSchedules = [...schedules].sort((a, b) => {
      const verA = parseFloat(a.version) || 0
      const verB = parseFloat(b.version) || 0
      return verB - verA
    })
    const latestId = sortedSchedules[0]?.id || null

    let targetId = urlScheduleId
    if (!targetId || !schedules.some((s) => String(s.id) === String(targetId))) {
      targetId = latestId
    }

    setScheduleId(targetId)

    // Ensure URL parameter matches current targetId
    if (targetId && urlScheduleId !== String(targetId)) {
      const params = new URLSearchParams(window.location.search)
      params.set('scheduleId', targetId)
      router.replace(`${window.location.pathname}?${params.toString()}`, { scroll: false })
    }
  }, [schedules, urlScheduleId, router])

  const handleScheduleChange = (e) => {
    const newId = e.target.value
    setScheduleId(newId)
    const params = new URLSearchParams(window.location.search)
    if (newId) {
      params.set('scheduleId', newId)
    } else {
      params.delete('scheduleId')
    }
    router.replace(`${window.location.pathname}?${params.toString()}`, { scroll: false })
  }

  const scheduleOptions = useMemo(() => {
    return schedules.map((s) => ({
      value: s.id,
      label: `${s.title} v${s.version}${s.is_locked ? ' 🔒' : ''}`,
    }))
  }, [schedules])

  if (!companyId) return <InfoAlert variant="info">Open this project from the <strong>Projects</strong> list so the workspace knows its company.</InfoAlert>
  if (permissionsLoading) return <div className="text-center py-5 text-muted"><Spinner animation="border" size="sm" className="me-2" />Checking permissions…</div>
  if (!can.view) return <AccessDeniedView tabName="Forecast" />
  if (loadingSched || utilsLoading) return <div className="text-center py-5 text-muted"><Spinner animation="border" size="sm" className="me-2" />Loading forecast data…</div>
  if (!scheduleId) return <InfoAlert variant="info">Build a schedule (Schedule tab) before running forecasts.</InfoAlert>

  return (
    <>
      {schedules.length > 0 && (
        <div className="d-flex align-items-center gap-2 mb-3">
          <span className="text-muted small me-1">Schedule:</span>
          <div style={{ width: '280px' }}>
            <UniversalSearchableDropdown
              options={scheduleOptions}
              value={scheduleId || ''}
              onChange={handleScheduleChange}
              placeholder="Select schedule"
              showIcon={false}
              compact={true}
              hidePlaceholderOption
            />
          </div>
        </div>
      )}
      <Card className="border">
        <CardTabs
          tabs={SUB_TABS}
          activeKey={activeTab}
          onSelect={(tabKey) => {
            setActiveTab(tabKey)
            const params = new URLSearchParams(window.location.search)
            params.set('subTab', tabKey)
            router.replace(`${window.location.pathname}?${params.toString()}`, { scroll: false })
          }}
        />
        <CardBody>
          {activeTab === 'evm' && <EvmTab scheduleId={scheduleId} can={can} triggerConfirm={triggerConfirm} />}
          {activeTab === 'burn' && <BurnTab scheduleId={scheduleId} seriesOptions={seriesOptions} periodOptions={periodOptions} />}
          {activeTab === 'prediction' && <PredictionTab scheduleId={scheduleId} />}
          {activeTab === 'delays' && <DelaysTab scheduleId={scheduleId} companyId={companyId} can={can} triggerConfirm={triggerConfirm} />}
          {activeTab === 'montecarlo' && <MonteCarloTab scheduleId={scheduleId} can={can} triggerConfirm={triggerConfirm} />}
        </CardBody>
      </Card>

      <ActionConfirmModal {...confirmModalProps} />
    </>
  )
}
