'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Badge, Card, CardBody, Col, Row, Spinner, Table } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import AppButton from '@/components/ui/AppButton'
import InfoAlert from '@/components/ui/InfoAlert'
import CardTabs from '@/components/ui/CardTabs'
import { useModal } from '@/hooks/useModalView'
import useActionConfirm from '@/hooks/useActionConfirm'
import useModulePermissions from '@/hooks/useModulePermissions'
import { showToast } from '@/utils/toast'
import { formatAmount, formatCeil3Decimals } from '@/utils/numberFormatter'
import StatusBadge from '@/components/planning/StatusBadge'
import KpiStat from '@/components/planning/KpiStat'
import { signatoryApprovalApi } from '@/utils/erpSignatoryApi'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'
import AccessDeniedView from '@/components/guards/AccessDeniedView'

import { budgetApi, versionApi, lineApi, budgetCategoryApi, cashflowApi, forecastApi } from './utils/budgetApi'
import CashflowView from './components/CashflowView'
import CategoriesView from './components/CategoriesView'
import CreateBudgetModal from './components/CreateBudgetModal'
import EditBudgetModal from './components/EditBudgetModal'
import VersionModal from './components/VersionModal'
import LineModal from './components/LineModal'

const SUB_TABS = [
  { eventKey: 'lines', label: 'Lines', icon: 'solar:list-broken' },
  { eventKey: 'variance', label: 'Variance', icon: 'solar:graph-up-broken' },
  { eventKey: 'cashflow', label: 'Cashflow', icon: 'solar:chart-2-broken' },
  { eventKey: 'forecast', label: 'Rolling Forecast', icon: 'solar:compass-broken' },
  { eventKey: 'categories', label: 'Categories', icon: 'solar:widget-broken' },
]

const BudgetTab = ({ projectCode, companyId }) => {
  const { loading: permissionsLoading, can } = useModulePermissions('project-budget', [
    'view',
    'create',
    'update',
    'delete',
    'freeze',
    'audit-view',
    'audit-view-model',
  ])

  const [activeTab, setActiveTab] = useState('lines')
  const [budget, setBudget] = useState(null)
  const [versions, setVersions] = useState([])
  const [versionId, setVersionId] = useState(null)
  const [version, setVersion] = useState(null)
  const [loading, setLoading] = useState(false)
  const [acting, setActing] = useState(false)
  const [contentTypeId, setContentTypeId] = useState(null)
  const [taskStatus, setTaskStatus] = useState(null)
  const [utils, setUtils] = useState(null)

  const [lines, setLines] = useState([])
  const [categories, setCategories] = useState([])
  const [variance, setVariance] = useState([])
  const [cashflow, setCashflow] = useState([])
  const [forecasts, setForecasts] = useState([])

  const createBudgetModal = useModal()
  const editBudgetModal = useModal()
  const versionModal = useModal()
  const lineModal = useModal()
  const [editingLine, setEditingLine] = useState(null)

  const { triggerConfirm, confirmModalProps } = useActionConfirm()

  const [historyModalState, setHistoryModalState] = useState({
    open: false,
    fetchData: null,
    modelName: '',
  })

  const openHistory = useCallback((fetchData, modelName) => {
    setHistoryModalState({
      open: true,
      fetchData,
      modelName,
    })
  }, [])

  // Load project-specific budget check
  const loadBudget = useCallback(async () => {
    setLoading(true)
    try {
      const res = await budgetApi.fetchByProject(projectCode)
      let b = res
      if (b && typeof b === 'object' && 'data' in b) b = b.data
      if (Array.isArray(b)) b = b[0]
      if (b && typeof b === 'object' && (b.id || b.title || b.code)) {
        setBudget(b)
      } else {
        setBudget(null)
      }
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
      setVersionId(pickVersionId || rows.find((v) => v.is_current)?.id || rows[0]?.id || null)
    } catch (err) { showToast(err.message || 'Failed to load versions.', 'danger') }
  }, [])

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

  const loadLines = useCallback(async (id) => { if (!id) return; try { const d = await lineApi.list(id); setLines(d?.results || d || []) } catch { /* */ } }, [])

  // Fetch lookups/choices from utils endpoint
  useEffect(() => {
    budgetApi.utils().then(setUtils).catch(() => {})
  }, [])

  useEffect(() => { signatoryApprovalApi.getContentType('BudgetVersion').then((d) => { if (Array.isArray(d) && d.length) setContentTypeId(d[0].id) }).catch(() => {}) }, [])
  useEffect(() => { if (can.view) loadBudget() }, [can.view, loadBudget])
  useEffect(() => { if (budget) loadVersions(budget.id) }, [budget, loadVersions])
  useEffect(() => { loadVersionDetail(versionId); loadLines(versionId) }, [versionId, loadVersionDetail, loadLines])
  useEffect(() => { if (companyId) budgetCategoryApi.list(companyId).then((d) => setCategories(d?.results || d || [])).catch(() => {}) }, [companyId])

  const budgetClassOptions = useMemo(() => {
    if (!utils?.budget_class_choice) {
      return [
        { value: 'capex', label: 'CAPEX' },
        { value: 'opex', label: 'OPEX' },
        { value: 'mixed', label: 'Mixed' },
      ]
    }
    return Object.entries(utils.budget_class_choice).map(([k, v]) => ({ value: k, label: v }))
  }, [utils])

  const companyOptions = useMemo(() => {
    if (!utils?.companies) return []
    return utils.companies.map((c) => ({ value: c.id, label: c.company_name }))
  }, [utils])

  const versionTypeOptions = useMemo(() => {
    if (!utils?.version_type) {
      return [
        { value: 'original', label: 'Original' },
        { value: 'revised', label: 'Revised' },
        { value: 'forecast', label: 'Forecast' },
        { value: 'rolling', label: 'Rolling' },
      ]
    }
    return Object.entries(utils.version_type).map(([k, v]) => ({ value: k, label: v }))
  }, [utils])

  const categoryOptions = useMemo(() => categories.map((c) => ({ value: String(c.id), label: c.name })), [categories])
  const isDraft = version?.status === 'draft'

  const act = async (fn, msg) => {
    setActing(true)
    try { await fn(); showToast(msg, 'success'); await loadVersions(budget.id, versionId); await loadVersionDetail(versionId); await loadLines(versionId) }
    catch (err) { showToast(err.message || 'Action failed.', 'danger') } finally { setActing(false) }
  }

  const loadVariance = useCallback(async () => { if (!versionId) return; try { const d = await versionApi.variance(versionId); setVariance(d?.data || d || []) } catch (err) { showToast(err.message, 'danger') } }, [versionId])
  const loadCashflow = useCallback(async () => { if (!budget) return; try { const d = await cashflowApi.fetch(budget.id); setCashflow(d?.data || d || []) } catch (err) { showToast(err.message, 'danger') } }, [budget])
  const loadForecasts = useCallback(async () => { if (!budget) return; try { const d = await forecastApi.fetch(budget.id); setForecasts(d?.data || d || []) } catch (err) { showToast(err.message, 'danger') } }, [budget])

  useEffect(() => {
    if (activeTab === 'variance') loadVariance()
    if (activeTab === 'cashflow') loadCashflow()
    if (activeTab === 'forecast') loadForecasts()
  }, [activeTab, loadVariance, loadCashflow, loadForecasts])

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

  if (permissionsLoading || loading) return <div className="text-center py-5 text-muted"><Spinner animation="border" size="sm" className="me-2" />Loading budget…</div>
  if (!can.view) return <AccessDeniedView tabName="Budget" />

  if (!companyId) return <InfoAlert variant="info">Open this project from the <strong>Projects</strong> list so the workspace knows its company, then the budget loads here.</InfoAlert>

  if (!budget) {
    return (
      <div className="text-center py-5">
        <IconifyIcon icon="solar:wallet-money-broken" className="text-muted mb-2" style={{ fontSize: 40 }} />
        <p className="text-muted">No budget for this project yet.</p>
        {can.create && <AppButton variant="primary" icon="solar:add-circle-broken" onClick={createBudgetModal.show}>Create Budget</AppButton>}
        <CreateBudgetModal show={createBudgetModal.open} onHide={createBudgetModal.hide} projectCode={projectCode} companyId={companyId} companyOptions={companyOptions} budgetClassOptions={budgetClassOptions} onSuccess={loadBudget} />
      </div>
    )
  }

  const latestForecast = forecasts[0]

  return (
    <>
      {budget && (
        <Card className="border mb-3 shadow-sm">
          <CardBody className="py-2">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-3">
              <div className="d-flex align-items-center gap-3 flex-wrap">
                <span className="fw-semibold fs-15 text-primary d-flex align-items-center gap-1">
                  <IconifyIcon icon="solar:wallet-money-broken" />
                  {budget.title}
                </span>
                <span className="text-muted small">Code: <strong className="font-monospace text-dark">{budget.code}</strong></span>
                <span className="text-muted small">Class: <strong className="text-uppercase text-dark">{budget.budget_class}</strong></span>
                {budget.description && <span className="text-muted small">Description: <span className="text-dark">{budget.description}</span></span>}
              </div>
              <div className="d-flex gap-1 flex-wrap align-items-center">
                {can.update && (
                  <AppButton
                    variant="soft-primary"
                    size="sm"
                    icon="solar:pen-2-broken"
                    onClick={editBudgetModal.show}
                    title="Edit Budget Details"
                  >
                    Edit
                  </AppButton>
                )}
                {can.delete && (
                  <AppButton
                    variant="soft-danger"
                    size="sm"
                    icon="solar:trash-bin-trash-broken"
                    onClick={handleDeleteBudget}
                    title="Delete Budget"
                  >
                    Delete
                  </AppButton>
                )}
                {can.auditView && (
                  <AppButton
                    variant="soft-secondary"
                    size="sm"
                    icon="solar:history-broken"
                    onClick={() => openHistory(() => budgetApi.history(budget.id), `Budget: ${budget.title}`)}
                    title="View Budget History"
                  >
                    History
                  </AppButton>
                )}
                {can.auditViewModel && (
                  <AppButton
                    variant="soft-secondary"
                    size="sm"
                    icon="solar:shield-keyhole-broken"
                    onClick={() => openHistory(() => budgetApi.modelHistory(), 'Budget Model History')}
                    title="View Budget Model Audit History"
                  >
                    Audit History
                  </AppButton>
                )}
              </div>
            </div>
          </CardBody>
        </Card>
      )}

      <div className="d-flex flex-wrap align-items-center gap-2 mb-3">
        <span className="text-muted small me-1">Versions:</span>
        {versions.map((v) => (
          <button key={v.id} type="button" className={`btn btn-sm ${versionId === v.id ? 'btn-primary' : 'btn-outline-secondary'} d-inline-flex align-items-center gap-1`} onClick={() => setVersionId(v.id)}>
            v{v.version_no}{v.is_current && <IconifyIcon icon="solar:check-circle-bold" className="text-warning" />}
          </button>
        ))}
        {can.create && <AppButton variant="soft-primary" size="sm" icon="solar:add-circle-broken" className="ms-auto" onClick={versionModal.show}>New Version</AppButton>}
      </div>

      {version && (
        <Card className="border mb-3 bg-light-subtle">
          <CardBody className="py-2">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
              <div className="d-flex align-items-center gap-2 flex-wrap">
                <h6 className="mb-0 fw-semibold">Version v{version.version_no}</h6>
                <StatusBadge value={version.status} />
                {version.is_current && <Badge bg="warning">Current</Badge>}
                <span className="text-muted small">Planned: <strong>{formatAmount(version.total_planned_cost || 0)}</strong></span>
              </div>
              <div className="d-flex gap-1 flex-wrap">
                {isDraft && can.update && <AppButton variant="soft-info" size="sm" icon="solar:import-broken" loading={acting} onClick={() => act(() => versionApi.loadFromBoq(versionId), 'Loaded from BOQ.')}>Load BOQ</AppButton>}
                {isDraft && can.update && <AppButton variant="soft-info" size="sm" icon="solar:users-group-rounded-broken" loading={acting} onClick={() => act(() => versionApi.loadResourceCosts(versionId), 'Loaded resource costs.')}>Resource Costs</AppButton>}
                {isDraft && can.update && <AppButton variant="soft-warning" size="sm" icon="solar:plain-broken" loading={acting} onClick={() => act(() => versionApi.submit(versionId), 'Submitted for approval.')}>Submit</AppButton>}
                {version.status === 'approved' && can.freeze && <AppButton variant="soft-success" size="sm" icon="solar:lock-broken" loading={acting} onClick={() => act(() => versionApi.freeze(versionId), 'Version frozen.')}>Freeze</AppButton>}
                {['frozen', 'approved'].includes(version.status) && can.update && <AppButton variant="soft-secondary" size="sm" icon="solar:refresh-broken" loading={acting} onClick={() => act(() => versionApi.syncActuals(versionId), 'Actuals synced.')}>Sync Actuals</AppButton>}
                {version.is_baseline && can.update && <AppButton variant="soft-warning" size="sm" icon="solar:copy-broken" loading={acting} onClick={() => act(async () => { const r = await versionApi.createRevision(versionId); const nid = (r?.data || r)?.id; if (nid) setVersionId(nid) }, 'Revision created.')}>Revise</AppButton>}
              </div>
            </div>
            {taskStatus && (
              <div className="mt-2 d-flex flex-wrap align-items-center gap-2">
                <span className="text-muted small">Approval:</span>
                <Badge bg="light" className="text-dark border">{taskStatus.status || '—'}</Badge>
                <span className="text-muted small">{taskStatus.approved_count ?? 0}/{taskStatus.total_layers ?? 0} layers</span>
                {taskStatus.pending_count ? <Badge bg="warning">{taskStatus.pending_count} pending</Badge> : null}
              </div>
            )}
          </CardBody>
        </Card>
      )}

      <Card className="border">
        <CardTabs tabs={SUB_TABS} activeKey={activeTab} onSelect={setActiveTab} />
        <CardBody>
          {/* LINES */}
          {activeTab === 'lines' && (
            <>
              <div className="d-flex justify-content-end mb-2">{isDraft && can.update && <AppButton variant="primary" size="sm" icon="solar:add-circle-broken" onClick={() => { setEditingLine(null); lineModal.show() }}>Add Line</AppButton>}</div>
              {lines.length === 0 ? <InfoAlert variant="info" className="mb-0">No budget lines. Add lines, or load from BOQ / resource costs.</InfoAlert> : (
                <Table responsive bordered hover className="align-middle mb-0">
                  <thead className="bg-light-subtle"><tr className="text-muted" style={{ fontSize: '0.78rem' }}><th>Description</th><th>Category</th><th>Cost Type</th><th className="text-end">Qty</th><th className="text-end">Rate</th><th className="text-end">Planned</th>{isDraft && <th className="text-end">Actions</th>}</tr></thead>
                  <tbody>
                    {lines.map((l) => (
                      <tr key={l.id}>
                        <td>{l.description || '—'}</td>
                        <td>{l.category_name || '—'}</td>
                        <td className="text-capitalize">{l.cost_type}</td>
                        <td className="text-end">{l.quantity != null ? formatCeil3Decimals(l.quantity) : '—'} {l.unit || ''}</td>
                        <td className="text-end">{l.unit_rate != null ? formatCeil3Decimals(l.unit_rate) : '—'}</td>
                        <td className="text-end fw-semibold">{formatAmount(l.planned_amount_base ?? l.planned_amount ?? 0)}</td>
                        {isDraft && (
                          <td className="text-end text-nowrap">
                            {can.update && <AppButton variant="soft-secondary" size="sm" icon="solar:pen-2-broken" onClick={() => { setEditingLine(l); lineModal.show() }} />}
                            {can.delete && <AppButton variant="soft-danger" size="sm" icon="solar:trash-bin-trash-broken" className="ms-1" onClick={() => handleDeleteLine(l)} />}
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </Table>
              )}
            </>
          )}

          {/* VARIANCE */}
          {activeTab === 'variance' && (
            variance.length === 0 ? <InfoAlert variant="info" className="mb-0">No variance computed yet. Sync actuals on an approved/frozen version to populate planned-vs-actual.</InfoAlert> : (
              <Table responsive bordered hover className="align-middle mb-0">
                <thead className="bg-light-subtle"><tr className="text-muted" style={{ fontSize: '0.78rem' }}><th>Cost Type</th><th className="text-end">Planned</th><th className="text-end">Committed</th><th className="text-end">Actual</th><th className="text-end">Variance</th><th className="text-end">%</th></tr></thead>
                <tbody>
                  {variance.map((v) => (
                    <tr key={v.id}>
                      <td className="text-capitalize">{v.cost_type}</td>
                      <td className="text-end">{formatAmount(v.planned_base || 0)}</td>
                      <td className="text-end">{formatAmount(v.committed_base || 0)}</td>
                      <td className="text-end">{formatAmount(v.actual_base || 0)}</td>
                      <td className={`text-end fw-semibold ${Number(v.variance_base) < 0 ? 'text-danger' : 'text-success'}`}>{formatAmount(v.variance_base || 0)}</td>
                      <td className="text-end">{v.variance_pct ?? '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            )
          )}

          {/* CASHFLOW */}
          {activeTab === 'cashflow' && (
            <CashflowView budget={budget} versionId={versionId} cashflow={cashflow} reload={loadCashflow} can={can} />
          )}

          {/* FORECAST */}
          {activeTab === 'forecast' && (
            <>
              <div className="d-flex justify-content-end mb-3">{can.update && <AppButton variant="soft-primary" size="sm" icon="solar:refresh-broken" onClick={async () => { try { await forecastApi.recompute({ budget: budget.id, version: versionId }); showToast('Forecast recomputed.', 'success'); loadForecasts() } catch (err) { showToast(err.message, 'danger') } }}>Recompute (EAC)</AppButton>}</div>
              {!latestForecast ? <InfoAlert variant="info" className="mb-0">No rolling forecast yet. Recompute to estimate EAC from CPI.</InfoAlert> : (
                <>
                  <Row className="g-3 mb-3">
                    <Col xs={6} md={3}><KpiStat label="BAC" value={formatAmount(latestForecast.bac_base || 0)} icon="solar:wallet-broken" variant="primary" /></Col>
                    <Col xs={6} md={3}><KpiStat label="Actual" value={formatAmount(latestForecast.actual_base || 0)} icon="solar:bill-list-broken" variant="info" /></Col>
                    <Col xs={6} md={3}><KpiStat label="CPI" value={latestForecast.cpi ?? '—'} icon="solar:speedometer-middle-broken" variant={Number(latestForecast.cpi) >= 1 ? 'success' : 'danger'} /></Col>
                    <Col xs={6} md={3}><KpiStat label="EAC" value={formatAmount(latestForecast.eac_base || 0)} icon="solar:compass-broken" variant="warning" /></Col>
                  </Row>
                  <Table responsive bordered hover className="align-middle mb-0">
                    <thead className="bg-light-subtle"><tr className="text-muted" style={{ fontSize: '0.78rem' }}><th>As of</th><th>Method</th><th className="text-end">BAC</th><th className="text-end">EAC</th><th className="text-end">ETC</th><th className="text-end">CPI</th></tr></thead>
                    <tbody>
                      {forecasts.map((f) => (
                        <tr key={f.id}><td>{f.as_of_date}</td><td className="text-uppercase small">{f.method}</td><td className="text-end">{formatAmount(f.bac_base || 0)}</td><td className="text-end">{formatAmount(f.eac_base || 0)}</td><td className="text-end">{formatAmount(f.etc_base || 0)}</td><td className="text-end">{f.cpi ?? '—'}</td></tr>
                      ))}
                    </tbody>
                  </Table>
                </>
              )}
            </>
          )}

          {/* CATEGORIES */}
          {activeTab === 'categories' && (
            <CategoriesView companyId={companyId} categories={categories} reload={() => budgetCategoryApi.list(companyId).then((d) => setCategories(d?.results || d || []))} can={can} />
          )}
        </CardBody>
      </Card>

      <EditBudgetModal show={editBudgetModal.open} onHide={editBudgetModal.hide} budget={budget} companyOptions={companyOptions} budgetClassOptions={budgetClassOptions} onSuccess={loadBudget} />
      <VersionModal show={versionModal.open} onHide={versionModal.hide} budgetId={budget.id} versionTypeOptions={versionTypeOptions} onSuccess={(v) => loadVersions(budget.id, v?.id)} />
      <LineModal show={lineModal.open} onHide={lineModal.hide} versionId={versionId} record={editingLine} categoryOptions={categoryOptions} onSuccess={() => { loadLines(versionId); loadVersionDetail(versionId) }} />
      <ActionConfirmModal {...confirmModalProps} />
      <RecordHistoryModal
        show={historyModalState.open}
        onHide={() => setHistoryModalState({ open: false, fetchData: null, modelName: '' })}
        fetchData={historyModalState.fetchData}
        modelName={historyModalState.modelName}
      />
    </>
  )
}

export default BudgetTab
