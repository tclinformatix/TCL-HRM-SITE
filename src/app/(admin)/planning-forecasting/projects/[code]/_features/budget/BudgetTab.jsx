'use client'

import { useCallback, useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Card, CardBody, Col, Row, Spinner } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import AppButton from '@/components/ui/AppButton'
import InfoAlert from '@/components/ui/InfoAlert'
import CardTabs from '@/components/ui/CardTabs'
import { useModal } from '@/hooks/useModalView'
import useActionConfirm from '@/hooks/useActionConfirm'
import useModulePermissions from '@/hooks/useModulePermissions'
import useModuleUtils from '@/hooks/useModuleUtils'
import useOpt from '@/hooks/useOpt'
import useUrlFilter from '@/hooks/useUrlFilter'
import useTabState from '@/hooks/useTabState'
import { showToast } from '@/utils/toast'
import { formatAmount } from '@/utils/numberFormatter'
import { signatoryApprovalApi } from '@/utils/erpSignatoryApi'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import AccessDeniedView from '@/components/guards/AccessDeniedView'

import { budgetApi, versionApi, lineApi, budgetCategoryApi, cashflowApi, forecastApi } from './utils/budgetApi'
import BudgetHeader from './components/sections/BudgetHeader'
import BudgetVersionSection from './components/sections/BudgetVersionSection'
import CashflowView from './components/tabs/CashflowTab'
import CategoriesView from './components/tabs/CategoriesTab'
import CreateBudgetModal from './components/modals/CreateBudgetModal'
import EditBudgetModal from './components/modals/EditBudgetModal'
import VersionModal from './components/modals/VersionModal'
import LineModal from './components/modals/LineModal'
import SyncActualsModal from './components/modals/SyncActualsModal'
import LoadBoqModal from './components/modals/LoadBoqModal'
import LoadResourceCostsModal from './components/modals/LoadResourceCostsModal'
import LinesTab from './components/tabs/LinesTab'
import VarianceTab from './components/tabs/VarianceTab'
import ForecastTab from './components/tabs/ForecastTab'

const SUB_TABS = [
  { eventKey: 'lines', label: 'Lines', icon: 'solar:list-broken' },
  { eventKey: 'variance', label: 'Variance', icon: 'solar:graph-up-broken' },
  { eventKey: 'cashflow', label: 'Cashflow', icon: 'solar:chart-2-broken' },
  { eventKey: 'forecast', label: 'Rolling Forecast', icon: 'solar:compass-broken' },
  { eventKey: 'categories', label: 'Categories', icon: 'solar:widget-broken' },
]

// Derived, not repeated: an unknown tab in the URL falls back to the
// default instead of rendering an empty card with nothing selected.
const SUB_TABS_KEYS = SUB_TABS.map((t) => t.eventKey)

const BudgetTab = ({ projectCode }) => {
  const router = useRouter()
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()

  const urlVersionId = searchParams.get('versionId')
  const page = Number(searchParams.get('page')) || 1
  const pageSize = Number(searchParams.get('page_size')) || 20

  const { loading: permissionsLoading, can } = useModulePermissions('budget-planning', [
    'view',
    'create',
    'update',
    'delete',
    'freeze',
    'revise',
    'sync-actuals',
    'audit-view',
    'audit-view-model',
  ])

  const [utilsLoading, setUtilsLoading] = useState(false)
  const [hasLoadedUtils, setHasLoadedUtils] = useState(false)
  const [budget_class_choice, setBudgetClassChoice] = useState({})
  const [version_type, setVersionType] = useState({})

  useEffect(() => {
    if (!projectCode) return
    setUtilsLoading(true)
    budgetApi.utils(projectCode)
      .then((data) => {
        setBudgetClassChoice(data?.budget_class_choice || {})
        setVersionType(data?.version_type || {})
      })
      .catch((err) => {
        showToast(err.message || 'Failed to load options', 'danger')
      })
      .finally(() => {
        setUtilsLoading(false)
        setHasLoadedUtils(true)
      })
  }, [projectCode])


  const [activeTab, setActiveTab] = useTabState('sub_tab', 'lines', { validTabs: SUB_TABS_KEYS })
  const validTab = SUB_TABS.some((t) => t.eventKey === activeTab) ? activeTab : 'lines'
  const [budget, setBudget] = useState(null)
  const [versions, setVersions] = useState([])
  const [versionId, setVersionId] = useState(null)
  const [version, setVersion] = useState(null)
  const [loading, setLoading] = useState(false)
  const [acting, setActing] = useState(false)
  const [contentTypeId, setContentTypeId] = useState(null)
  const [taskStatus, setTaskStatus] = useState(null)

  const [lines, setLines] = useState({ results: [], count: 0 })

  const [variance, setVariance] = useState([])
  const [cashflow, setCashflow] = useState([])
  const [forecasts, setForecasts] = useState([])

  const createBudgetModal = useModal()
  const editBudgetModal = useModal()
  const versionModal = useModal()
  const lineModal = useModal()
  const syncActualsModal = useModal()
  const loadBoqModal = useModal()
  const loadResourceCostsModal = useModal()
  const [editingLine, setEditingLine] = useState(null)

  const { triggerConfirm, confirmModalProps } = useActionConfirm()

  const modelHistoryModal = useModal()
  const recordHistoryModal = useModal()
  const [historyFetchData, setHistoryFetchData] = useState(null)
  const [historyModelName, setHistoryModelName] = useState('')

  const openHistory = useCallback((fetchData, modelName, isModel) => {
    setHistoryFetchData(() => fetchData)
    setHistoryModelName(modelName)
    const resolvedIsModel = isModel !== undefined ? isModel : /model history/i.test(modelName || '')
    if (resolvedIsModel) {
      modelHistoryModal.show()
    } else {
      recordHistoryModal.show()
    }
  }, [modelHistoryModal, recordHistoryModal])

  // Load project-specific budget check
  const loadBudget = useCallback(async () => {
    setLoading(true)
    try {
      const res = await budgetApi.fetchByProject(projectCode)
      // An object with no id is not a budget. The endpoint used to serialize a
      // missing row into a dict of empty defaults, and that truthy shell got as
      // far as an Edit/Delete bar over nothing; keep the guard even though the
      // API now answers null, so a half-populated response can't do it again.
      setBudget(res?.id ? res : null)
    } catch (err) {
      if (err.status === 404 || /not found/i.test(err.message || '')) {
        setBudget(null)
      } else {
        showToast(err.message || 'Failed to load project budget.', 'danger')
      }
    } finally {
      setLoading(false)
    }
  }, [projectCode])

  const loadVersions = useCallback(async (budgetId, pickVersionId) => {
    if (!budgetId) { setVersions([]); setVersionId(null); return }
    try {
      const data = await versionApi.list(budgetId)
      const rows = data?.results || data?.data || data || []
      setVersions(rows)

      const currentUrlParam = new URLSearchParams(window.location.search).get('versionId')

      let targetId = pickVersionId
      if (!targetId && currentUrlParam && rows.some((v) => String(v.id) === String(currentUrlParam))) {
        targetId = currentUrlParam
      }
      if (!targetId || !rows.some((v) => String(v.id) === String(targetId))) {
        const sorted = [...rows].sort((a, b) => (b.version_no || 0) - (a.version_no || 0))
        targetId = rows.find((v) => v.is_current)?.id || sorted[0]?.id || null
      }

      setVersionId(targetId)

      if (targetId && targetId !== currentUrlParam) {
        patchUrl({ versionId: targetId })
      }
    } catch (err) {
      showToast(err.message || 'Failed to load versions.', 'danger')
    }
  }, [patchUrl])

  const handleSelectVersion = useCallback((id) => {
    setVersionId(id)
    patchUrl({ versionId: id })
  }, [patchUrl])

  const loadVersionDetail = useCallback(async (id) => {
    if (!id) { setVersion(null); return }
    try {
      const d = await versionApi.get(id)
      const v = d?.data || d
      setVersion(v)
      if (['submitted', 'approved', 'frozen'].includes(v.status) && contentTypeId) {
        signatoryApprovalApi.getTaskStatus(contentTypeId, id).then(setTaskStatus).catch(() => setTaskStatus(null))
      } else setTaskStatus(null)
    } catch (err) { showToast(err.message, 'danger') }
  }, [contentTypeId])

  const [linesLoading, setLinesLoading] = useState(false)
  const loadLines = useCallback(async (id, p = page, sz = pageSize) => {
    if (!id) return
    setLinesLoading(true)
    try {
      const d = await lineApi.list(id, { page: p, page_size: sz })
      setLines(d)
    } catch {
      /* */
    } finally {
      setLinesLoading(false)
    }
  }, [page, pageSize])

  // Show toast if configuration options are missing on load complete
  useEffect(() => {
    if (hasLoadedUtils) {
      if (!Object.keys(budget_class_choice || {}).length || !Object.keys(version_type || {}).length) {
        showToast('Required budget planning utility configuration options were not found on the server.', 'warning')
      }
    }
  }, [hasLoadedUtils, budget_class_choice, version_type])

  useEffect(() => { signatoryApprovalApi.getContentType('BudgetVersion').then((d) => { if (Array.isArray(d) && d.length) setContentTypeId(d[0].id) }).catch(() => {}) }, [])
  useEffect(() => { if (can.view) loadBudget() }, [can.view, loadBudget])
  useEffect(() => { if (budget) loadVersions(budget.id) }, [budget, loadVersions])

  useEffect(() => {
    if (urlVersionId && urlVersionId !== versionId) {
      const exists = versions.some((v) => String(v.id) === String(urlVersionId))
      if (exists) {
        setVersionId(urlVersionId)
      }
    }
  }, [urlVersionId, versionId, versions])

  useEffect(() => { loadVersionDetail(versionId); loadLines(versionId, page, pageSize) }, [versionId, loadVersionDetail, loadLines, page, pageSize])


  const budgetClassOptions = useOpt(budget_class_choice)
  const versionTypeOptions = useOpt(version_type)

  const isDraft = version?.status === 'draft'



  const loadVariance = useCallback(async () => { if (!versionId) return; try { const d = await versionApi.variance(versionId); setVariance(d?.data || d || []) } catch (err) { showToast(err.message, 'danger') } }, [versionId])
  const loadCashflow = useCallback(async () => { if (!budget) return; try { const d = await cashflowApi.fetch(budget.id); setCashflow(d?.data || d || []) } catch (err) { showToast(err.message, 'danger') } }, [budget])
  const loadForecasts = useCallback(async () => { if (!budget) return; try { const d = await forecastApi.fetch(budget.id); setForecasts(d?.data || d || []) } catch (err) { showToast(err.message, 'danger') } }, [budget])

  const act = async (fn, msg) => {
    setActing(true)
    try {
      await fn()
      showToast(msg, 'success')
      await loadVersions(budget.id, versionId)
      await loadVersionDetail(versionId)
      await loadLines(versionId)
      if (validTab === 'variance') await loadVariance()
      if (validTab === 'cashflow') await loadCashflow()
      if (validTab === 'forecast') await loadForecasts()
    }
    catch (err) { showToast(err.message || 'Action failed.', 'danger') } finally { setActing(false) }
  }

  useEffect(() => {
    if (validTab === 'variance') loadVariance()
    if (validTab === 'cashflow') loadCashflow()
    if (validTab === 'forecast') loadForecasts()
  }, [validTab, loadVariance, loadCashflow, loadForecasts])

  const handleDeleteBudget = () => {
    triggerConfirm({
      actionName: 'Delete Budget',
      message: `Are you sure you want to delete budget "${budget.title}"? This will permanently remove all of its versions and lines.`,
      variant: 'danger',
      onConfirm: async () => {
        try {
          await budgetApi.remove(budget.id)
          showToast('Budget deleted successfully.', 'success')
          setBudget(null)
        } catch (err) {
          showToast(err.message || 'Failed to delete budget.', 'danger')
        }
      }
    })
  }

  const handleDeleteLine = (l) => {
    triggerConfirm({
      actionName: 'Delete Budget Line',
      message: `Are you sure you want to delete the budget line "${l.description}"?`,
      variant: 'danger',
      onConfirm: () => act(() => lineApi.remove(l.id), 'Line removed.')
    })
  }

  if (permissionsLoading || loading || utilsLoading) return <div className="text-center py-5 text-muted"><Spinner animation="border" size="sm" className="me-2" />Loading budget…</div>
  if (!can.view) return <AccessDeniedView tabName="Budget" />


  if (!budget) {
    return (
      <div className="text-center py-5">
        <IconifyIcon icon="solar:wallet-money-broken" className="text-muted mb-2" style={{ fontSize: 40 }} />
        <p className="text-muted">No budget for this project yet.</p>
        {can.create && <AppButton variant="primary" icon="solar:add-circle-broken" onClick={createBudgetModal.show}>Create Budget</AppButton>}
        <CreateBudgetModal show={createBudgetModal.open} onHide={createBudgetModal.hide} projectCode={projectCode} budgetClassOptions={budgetClassOptions} onSuccess={loadBudget} />
      </div>
    )
  }

  const latestForecast = forecasts[0]

  return (
    <>
      <BudgetHeader budget={budget} can={can} onEdit={editBudgetModal.show} onDelete={handleDeleteBudget} openHistory={openHistory} />

      <BudgetVersionSection
        versions={versions}
        versionId={versionId}
        setVersionId={handleSelectVersion}
        version={version}
        can={can}
        acting={acting}
        act={act}
        taskStatus={taskStatus}
        onNewVersionClick={versionModal.show}
        projectCode={projectCode}
        openHistory={openHistory}
        onSyncActualsClick={syncActualsModal.show}
        onLoadBoqClick={loadBoqModal.show}
        onLoadResourceCostsClick={loadResourceCostsModal.show}
      />

      <Card className="border">
        <CardTabs tabs={SUB_TABS} activeKey={validTab} onSelect={setActiveTab} />
        <CardBody>
          {/* LINES */}
          {validTab === 'lines' && (
            <LinesTab
              projectCode={projectCode}
              lines={lines}
              linesLoading={linesLoading}
              isDraft={isDraft}
              can={can}
              onAddLine={() => {
                setEditingLine(null)
                lineModal.show()
              }}
              onEditLine={(row) => {
                setEditingLine(row)
                lineModal.show()
              }}
              onDeleteLine={handleDeleteLine}
              onPageChange={(p) => patchUrl({ page: p })}
              onPageSizeChange={(sz) => patchUrl({ page_size: sz, page: 1 })}
            />
          )}

          {/* VARIANCE */}
          {validTab === 'variance' && (
            <VarianceTab variance={variance} />
          )}

          {/* CASHFLOW */}
          {validTab === 'cashflow' && (
            <CashflowView budget={budget} versionId={versionId} cashflow={cashflow} reload={loadCashflow} can={can} openHistory={openHistory} />
          )}

          {/* FORECAST */}
          {validTab === 'forecast' && (
            <ForecastTab
              budget={budget}
              versionId={versionId}
              forecasts={forecasts}
              latestForecast={latestForecast}
              reloadForecasts={loadForecasts}
              can={can}
              openHistory={openHistory}
            />
          )}

          {/* CATEGORIES */}
          {validTab === 'categories' && (
            <CategoriesView projectCode={projectCode} can={can} openHistory={openHistory} />
          )}
        </CardBody>
      </Card>

      <EditBudgetModal show={editBudgetModal.open} onHide={editBudgetModal.hide} budget={budget} budgetClassOptions={budgetClassOptions} onSuccess={loadBudget} />
      <VersionModal show={versionModal.open} onHide={versionModal.hide} budgetId={budget.id} versionTypeOptions={versionTypeOptions} onSuccess={(v) => loadVersions(budget.id, v?.id)} />
      <SyncActualsModal
        show={syncActualsModal.open}
        onHide={syncActualsModal.hide}
        loading={acting}
        onConfirm={(payload) => {
          syncActualsModal.hide()
          act(() => versionApi.syncActuals(versionId, payload), 'Actuals synced.')
        }}
      />
      <LoadBoqModal
        show={loadBoqModal.open}
        onHide={loadBoqModal.hide}
        projectCode={projectCode}
        loading={acting}
        onConfirm={(payload) => {
          loadBoqModal.hide()
          act(() => versionApi.loadFromBoq(versionId, payload), 'Loaded from BOQ.')
        }}
      />
      <LoadResourceCostsModal
        show={loadResourceCostsModal.open}
        onHide={loadResourceCostsModal.hide}
        projectCode={projectCode}
        loading={acting}
        onConfirm={(payload) => {
          loadResourceCostsModal.hide()
          act(() => versionApi.loadResourceCosts(versionId, payload), 'Loaded resource costs.')
        }}
      />
      {lineModal.open && (
        <LineModal
          show={lineModal.open}
          onHide={lineModal.hide}
          versionId={versionId}
          record={editingLine}
          projectCode={projectCode}
          defaultScheduleId={budget?.linked_schedule}
          onSuccess={() => {
            loadLines(versionId)
            loadVersionDetail(versionId)
          }}
        />
      )}
      <ActionConfirmModal {...confirmModalProps} />
      <HistoryViewModal
        show={modelHistoryModal.open}
        onHide={modelHistoryModal.hide}
        fetchData={historyFetchData}
        modelName={historyModelName}
      />
      <RecordHistoryModal
        show={recordHistoryModal.open}
        onHide={recordHistoryModal.hide}
        fetchData={historyFetchData}
        modelName={historyModelName}
      />
    </>
  )
}

export default BudgetTab
