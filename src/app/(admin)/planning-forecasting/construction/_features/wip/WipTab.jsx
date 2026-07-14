'use client'

import { useCallback, useEffect, useState } from 'react'
import { Badge, Button, Card, CardBody, Col, Form, Modal, Row, Spinner, Table } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import AppButton from '@/components/ui/AppButton'
import InfoAlert from '@/components/ui/InfoAlert'
import CardTabs from '@/components/ui/CardTabs'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { useModal } from '@/hooks/useModalView'
import { showToast } from '@/utils/toast'
import formatDate from '@/utils/formatDate'
import { formatAmount } from '@/utils/numberFormatter'
import KpiStat from '@/components/planning/KpiStat'
import StatusBadge from '@/components/planning/StatusBadge'
import ApprovalSummary from '@/components/planning/ApprovalSummary'
import GLPreviewPanel from '@/components/planning/GLPreviewPanel'
import { wipApi } from '../../utils/wipApi'
import { lookupApi } from '../../utils/constructionApi'
import LookupSelect from '../../components/LookupSelect'
import AccessDeniedView from '@/components/guards/AccessDeniedView'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import useModulePermissions from '@/hooks/useModulePermissions'

const SUB_TABS = [
  { eventKey: 'ledger', label: 'Balances & Ledger', icon: 'solar:notebook-bookmark-broken' },
  { eventKey: 'relief', label: 'Relief Documents', icon: 'solar:export-broken' },
  { eventKey: 'report', label: 'WIP Report', icon: 'solar:document-medicine-broken' },
]
const n = (v) => Number(v) || 0

const WipTab = ({ companyId, projectOptions }) => {
  const { loading: permissionsLoading, can } = useModulePermissions('planning-wip')
  const [apiError, setApiError] = useState(null)
  const [activeTab, setActiveTab] = useState('ledger')
  const [project, setProject] = useState('')

  if (!can.view && !permissionsLoading) {
    return <AccessDeniedView tabName="WIP" />
  }

  return (
    <ModuleStateGuard
      apiError={apiError}
      setApiError={setApiError}
      initLoading={permissionsLoading}
      subName="Planning & Forecasting"
      title="WIP"
      message="Checking permissions…"
    >
      <Row className="g-2 align-items-end mb-3">
        <Col xs={12} sm={6} md={4}><Form.Label className="mb-1 small">Project</Form.Label><UniversalSearchableDropdown options={[{ value: '', label: 'All projects' }, ...projectOptions]} value={project} onChange={(e) => setProject(e.target.value)} placeholder="All projects" showIcon={false} /></Col>
      </Row>
      <Card className="border">
        <CardTabs tabs={SUB_TABS} activeKey={activeTab} onSelect={setActiveTab} />
        <CardBody>
          {activeTab === 'ledger' && <LedgerView project={project} />}
          {activeTab === 'relief' && <ReliefView project={project} projectOptions={projectOptions} companyId={companyId} can={can} />}
          {activeTab === 'report' && <ReportView project={project} />}
        </CardBody>
      </Card>
    </ModuleStateGuard>
  )
}

const LedgerView = ({ project }) => {
  const [balances, setBalances] = useState([])
  const [ledger, setLedger] = useState([])
  const [analytics, setAnalytics] = useState(null)
  const [loading, setLoading] = useState(false)
  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [b, l, a] = await Promise.all([
        wipApi.balances(project).catch(() => null),
        wipApi.ledger({ project_code: project }).catch(() => null),
        wipApi.analytics(project).catch(() => null),
      ])
      setBalances(b?.results || b || [])
      setLedger(l?.results || l || [])
      setAnalytics((a?.data || a)?.summary ? (a?.data || a) : a)
    } catch (err) { showToast(err.message, 'danger') } finally { setLoading(false) }
  }, [project])
  useEffect(() => { load() }, [load])

  const summary = analytics?.summary || {}
  if (loading) return <div className="text-center py-4 text-muted"><Spinner animation="border" size="sm" /></div>
  return (
    <>
      <Row className="g-2 mb-3">
        <Col xs={6} md={3}><KpiStat label="Capitalised" value={formatAmount(summary.total_capitalized_base || 0)} icon="solar:import-broken" variant="primary" /></Col>
        <Col xs={6} md={3}><KpiStat label="Relieved" value={formatAmount(summary.total_relieved_base || 0)} icon="solar:export-broken" variant="success" /></Col>
        <Col xs={6} md={3}><KpiStat label="Outstanding" value={formatAmount(summary.total_outstanding_base || 0)} icon="solar:wallet-money-broken" variant="warning" /></Col>
        <Col xs={6} md={3}><KpiStat label="Relief %" value={summary.relief_pct != null ? `${summary.relief_pct}%` : '—'} icon="solar:pie-chart-2-broken" variant="info" /></Col>
      </Row>

      <h6 className="fw-semibold mb-2">Balances</h6>
      {balances.length === 0 ? <InfoAlert variant="info">No WIP balances yet.</InfoAlert> : (
        <Table responsive bordered hover className="align-middle mb-3"><thead className="bg-light-subtle"><tr className="text-muted" style={{ fontSize: '0.76rem' }}><th>Project</th><th>Cost Center</th><th>Category</th><th>Capitalised</th><th>Relieved</th><th>Outstanding</th></tr></thead>
          <tbody>{balances.map((b) => <tr key={b.id}><td className="small">{b.project_code || b.project_name || '—'}</td><td className="small">{b.cost_center_name || '—'}</td><td className="small">{b.item_category_name || '—'}</td><td>{formatAmount(b.capitalized_base || 0)}</td><td>{formatAmount(b.relieved_base || 0)}</td><td className="fw-semibold">{formatAmount(b.outstanding_base || 0)}</td></tr>)}</tbody>
        </Table>
      )}

      <h6 className="fw-semibold mb-2">Ledger</h6>
      {ledger.length === 0 ? <InfoAlert variant="info" className="mb-0">No WIP entries yet.</InfoAlert> : (
        <Table responsive bordered hover className="align-middle mb-0"><thead className="bg-light-subtle"><tr className="text-muted" style={{ fontSize: '0.76rem' }}><th>Date</th><th>Source</th><th>Direction</th><th>Amount</th><th>Journal</th><th>Status</th></tr></thead>
          <tbody>{ledger.map((e) => <tr key={e.id}><td className="small">{e.entry_date ? formatDate(e.entry_date) : '—'}</td><td className="small text-capitalize">{(e.source_model || '—')}</td><td><Badge bg={e.direction === 'capitalize' || e.direction === 'debit' ? 'primary' : 'success'} className="text-capitalize">{e.direction_display || e.direction}</Badge></td><td>{formatAmount(e.amount_base || 0)}</td><td className="small">{e.journal_doc_no || '—'}</td><td><StatusBadge value={e.status} status_display={e.status_display} /></td></tr>)}</tbody>
        </Table>
      )}
    </>
  )
}

const ReliefView = ({ project, projectOptions, companyId, can }) => {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(false)
  const [acting, setActing] = useState(false)
  const [selectedId, setSelectedId] = useState(null)
  const [detail, setDetail] = useState(null)
  const [refreshKey, setRefreshKey] = useState(0)
  const createModal = useModal()
  const load = useCallback(async (keepId) => { setLoading(true); try { const d = await wipApi.reliefs({ project_code: project }); const list = d?.results || []; setRows(list); setSelectedId(keepId || (list[0]?.id ?? null)) } catch (err) { showToast(err.message, 'danger') } finally { setLoading(false) } }, [project])
  const loadDetail = useCallback(async (id) => { if (!id) { setDetail(null); return } try { const d = await wipApi.getRelief(id); setDetail(d?.data || d) } catch (err) { showToast(err.message, 'danger') } }, [])
  useEffect(() => { load() }, [load])
  useEffect(() => { loadDetail(selectedId) }, [selectedId, loadDetail])
  const act = async (fn, msg) => { setActing(true); try { await fn(); showToast(msg, 'success'); await load(selectedId); await loadDetail(selectedId); setRefreshKey((k) => k + 1) } catch (err) { showToast(err.message || 'Action failed.', 'danger') } finally { setActing(false) } }

  return (
    <Row>
      <Col lg={4}>
        <div className="d-flex align-items-center justify-content-between mb-2"><h6 className="mb-0 fw-semibold">Relief Documents</h6>{can.create && <AppButton variant="primary" size="sm" icon="solar:add-circle-broken" onClick={createModal.show}>New</AppButton>}</div>
        {loading ? <div className="text-center py-4 text-muted"><Spinner animation="border" size="sm" /></div> : rows.length === 0 ? <InfoAlert variant="info" className="mb-0">No relief documents yet.</InfoAlert> : (
          <div className="d-flex flex-column gap-1" style={{ maxHeight: 520, overflow: 'auto' }}>
            {rows.map((r) => <Card key={r.id} className={`border ${selectedId === r.id ? 'border-primary' : ''}`} role="button" onClick={() => setSelectedId(r.id)}><CardBody className="p-2 px-3"><div className="d-flex justify-content-between align-items-center"><span className="fw-semibold fs-13">{r.relief_no}</span><StatusBadge value={r.status} status_display={r.status_display} /></div><div className="small">{r.project_code} · {formatAmount(r.total_amount_base || 0)}</div></CardBody></Card>)}
          </div>
        )}
      </Col>
      <Col lg={8}>
        {!detail ? <InfoAlert variant="info" className="mb-0">Select a relief document.</InfoAlert> : (
          <>
            <Card className="border mb-3"><CardBody>
              <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-2">
                <div><div className="d-flex align-items-center gap-2"><h6 className="mb-0 fw-semibold">{detail.relief_no}</h6><StatusBadge value={detail.status} status_display={detail.status_display} /></div><div className="text-muted small">{detail.project_code} · {detail.trigger_display || detail.trigger} · {detail.relief_date ? formatDate(detail.relief_date) : '—'}</div></div>
                <div className="d-flex gap-1">
                  {detail.status === 'draft' && can.create && <AppButton variant="soft-warning" size="sm" icon="solar:plain-broken" loading={acting} onClick={() => act(() => wipApi.submitRelief(detail.id), 'Submitted for approval.')}>Submit</AppButton>}
                  {detail.status === 'approved' && can.post && <AppButton variant="soft-warning" size="sm" icon="solar:undo-left-broken" loading={acting} onClick={() => act(() => wipApi.reverseRelief(detail.id), 'Relief reversed (mirror entry).')}>Reverse</AppButton>}
                  {detail.status === 'draft' && can.delete && <AppButton variant="soft-danger" size="sm" icon="solar:trash-bin-trash-broken" loading={acting} onClick={() => act(async () => { await wipApi.removeRelief(detail.id); setSelectedId(null) }, 'Relief deleted.')}>Delete</AppButton>}
                </div>
              </div>
              <div className="fw-bold fs-18 text-primary-emphasis mb-1">{formatAmount(detail.total_amount_base || 0)}</div>
              {detail.narration && <div className="small text-muted">{detail.narration}</div>}
              {detail.journal_doc_no && <div className="small text-muted mt-1">Journal: <span className="fw-medium">{detail.journal_doc_no}</span></div>}
              <div className="mt-2"><ApprovalSummary modelName="WIPReliefDocument" objectId={detail.id} status={detail.status} refreshKey={refreshKey} /></div>
            </CardBody></Card>
            {detail.status === 'draft' && <GLPreviewPanel lines={[{ account: 'COGS', debit: n(detail.total_amount_base), description: 'Cost of goods sold' }, { account: 'WIP (Work in Progress)', credit: n(detail.total_amount_base) }]} title="GL Preview — on approval" note="Posts Dr COGS / Cr WIP when the signatory approves." />}
            {(detail.lines || []).length > 0 && (
              <Card className="border"><CardBody>
                <h6 className="fw-semibold mb-2">Relief Lines</h6>
                <Table responsive bordered hover className="align-middle mb-0"><thead className="bg-light-subtle"><tr className="text-muted" style={{ fontSize: '0.76rem' }}><th>Cost Center</th><th>Category</th><th>Amount</th></tr></thead>
                  <tbody>{detail.lines.map((l) => <tr key={l.id}><td className="small">{l.cost_center_name || '—'}</td><td className="small">{l.item_category_name || '—'}</td><td>{formatAmount(l.amount_base || 0)}</td></tr>)}</tbody>
                </Table>
              </CardBody></Card>
            )}
          </>
        )}
      </Col>
      <CreateReliefModal show={createModal.open} onHide={createModal.hide} project={project} projectOptions={projectOptions} companyId={companyId} onSaved={(id) => load(id)} />
    </Row>
  )
}

const CreateReliefModal = ({ show, onHide, project, projectOptions, companyId, onSaved }) => {
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)
  useEffect(() => { if (show) setForm({ project: project || '', relief_date: new Date().toISOString().slice(0, 10) }) }, [show, project])
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))
  const submit = async (e) => {
    e.preventDefault()
    if (!form.project || !form.amount) { showToast('Project and amount are required.', 'warning'); return }
    setSubmitting(true)
    try {
      const created = await wipApi.createRelief({ project: form.project, contract: form.contract || null, trigger: 'manual', relief_date: form.relief_date, narration: form.narration || '', lines: [{ cost_center: form.cost_center || null, amount_base: Number(form.amount) }] })
      showToast('Relief document created (draft).', 'success'); onSaved((created?.data || created)?.id); onHide()
    } catch (err) { showToast(err.message || 'Failed to create relief.', 'danger') } finally { setSubmitting(false) }
  }
  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton><Modal.Title className="fs-16 fw-semibold text-primary">New WIP Relief</Modal.Title></Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <GLPreviewPanel lines={[{ account: 'COGS', debit: n(form.amount) }, { account: 'WIP', credit: n(form.amount) }]} title="GL Preview" note="Relieves cost from WIP to COGS on approval (balance-guarded)." />
          <Row className="g-3">
            <Col md={12}><Form.Label>Project <span className="text-danger">*</span></Form.Label><UniversalSearchableDropdown options={projectOptions} value={form.project || ''} onChange={(e) => set('project', e.target.value)} placeholder="Select project" showIcon={false} /></Col>
            <Col md={6}><Form.Label>Amount <span className="text-danger">*</span></Form.Label><Form.Control type="number" step="0.001" value={form.amount || ''} onChange={(e) => set('amount', e.target.value)} /></Col>
            <Col md={6}><Form.Label>Relief Date</Form.Label><Form.Control type="date" value={form.relief_date || ''} onChange={(e) => set('relief_date', e.target.value)} /></Col>
            <Col md={6}><LookupSelect label="Cost Center (optional)" fetcher={companyId ? () => lookupApi.costCenters(companyId) : null} fetchKey={`cc-${companyId}-${show}`} value={form.cost_center} onChange={(v) => set('cost_center', v)} placeholder="Select cost center" /></Col>
            <Col md={6}><Form.Label>Contract</Form.Label><Form.Control value={form.contract || ''} onChange={(e) => set('contract', e.target.value)} placeholder="contract id (optional)" /></Col>
            <Col md={12}><Form.Label>Narration</Form.Label><Form.Control as="textarea" rows={2} value={form.narration || ''} onChange={(e) => set('narration', e.target.value)} /></Col>
          </Row>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2"><Button variant="light" onClick={onHide} disabled={submitting}>Cancel</Button><Button variant="primary" type="submit" disabled={submitting}>{submitting ? 'Saving…' : 'Create'}</Button></Modal.Footer>
      </Form>
    </Modal>
  )
}

const ReportRow = ({ label, value, money = true, strong, tone }) => (
  <div className={`d-flex justify-content-between py-1 border-bottom ${strong ? 'fw-semibold' : ''}`}>
    <span className="text-muted small">{label}</span>
    <span className={tone ? `text-${tone}` : ''}>{value == null ? '—' : money ? formatAmount(value) : value}</span>
  </div>
)

const ReportView = ({ project }) => {
  const [report, setReport] = useState(null)
  const [loading, setLoading] = useState(false)
  const load = useCallback(async () => {
    if (!project) { setReport(null); return }
    setLoading(true)
    try { const d = await wipApi.report({ project_code: project }); setReport(d?.data || d) }
    catch (err) { showToast(err.message || 'Failed to load WIP report.', 'danger'); setReport(null) }
    finally { setLoading(false) }
  }, [project])
  useEffect(() => { load() }, [load])

  if (!project) return <InfoAlert variant="info" className="mb-0">Select a project to generate its WIP report.</InfoAlert>
  if (loading) return <div className="text-center py-4 text-muted"><Spinner animation="border" size="sm" /></div>
  if (!report) return <InfoAlert variant="info" className="mb-0">No WIP data for this project yet.</InfoAlert>

  const net = n(report.over_under_billed)
  const gl = report.gl_reconciliation || {}
  const reconciled = gl.last_run_no && Math.abs(n(gl.gl_unbilled_receivable) - n(report.underbilled_unbilled_receivable)) < 1 && Math.abs(n(gl.gl_deferred_revenue) - n(report.overbilled_deferred_revenue)) < 1

  return (
    <Row>
      <Col lg={7}>
        <Card className="border mb-3"><CardBody>
          <h6 className="fw-semibold mb-2">{report.contract_no ? `${report.contract_no} · ` : ''}{report.project_code}</h6>
          <ReportRow label="Total Contract Value" value={report.total_contract_value} strong />
          <ReportRow label="Original Estimated Cost" value={report.original_estimated_cost} />
          <ReportRow label="Revised Estimated Cost" value={report.revised_estimated_cost} />
          <ReportRow label="% Complete" value={report.percent_complete != null ? `${Number(report.percent_complete).toFixed(1)}%` : '—'} money={false} />
          <ReportRow label="Total Costs to Date (WIP)" value={report.total_costs_to_date} />
          <ReportRow label="Committed Costs" value={report.committed_costs} />
          <ReportRow label="Cost to Complete" value={report.cost_to_complete} />
          <ReportRow label="Amount Billed to Date" value={report.amount_billed_to_date} />
          <ReportRow label="Revenue Received to Date" value={report.revenue_received_to_date} />
          <ReportRow label="Earned Revenue" value={report.earned_revenue} strong />
        </CardBody></Card>
      </Col>
      <Col lg={5}>
        <Card className={`border mb-3 ${net >= 0 ? 'border-success-subtle bg-success-subtle' : 'border-danger-subtle bg-danger-subtle'} bg-opacity-10`}><CardBody className="text-center">
          <div className="text-muted text-uppercase fw-semibold" style={{ fontSize: '0.66rem' }}>{net >= 0 ? 'Underbilled (asset)' : 'Overbilled (liability)'}</div>
          <div className={`fw-bold ${net >= 0 ? 'text-success' : 'text-danger'}`} style={{ fontSize: '1.6rem' }}>{formatAmount(Math.abs(net))}</div>
          <StatusBadge value={report.billing_status} variant={net >= 0 ? 'success' : 'danger'} />
        </CardBody></Card>
        <Card className="border mb-3"><CardBody>
          <h6 className="fw-semibold mb-2 d-flex align-items-center gap-2"><IconifyIcon icon="solar:check-square-broken" className="text-primary" />GL Reconciliation</h6>
          <ReportRow label="Unbilled Receivable" value={report.underbilled_unbilled_receivable} />
          <ReportRow label="Deferred Revenue" value={report.overbilled_deferred_revenue} />
          <ReportRow label="GL Unbilled (last run)" value={gl.gl_unbilled_receivable} />
          <ReportRow label="GL Deferred (last run)" value={gl.gl_deferred_revenue} />
          <div className="mt-2">{gl.last_run_no ? (reconciled ? <Badge bg="success"><IconifyIcon icon="solar:check-circle-broken" className="me-1" />Reconciled to {gl.last_run_no}</Badge> : <Badge bg="warning">Review vs {gl.last_run_no}</Badge>) : <Badge bg="secondary">No posted POC run</Badge>}</div>
        </CardBody></Card>
        <Card className="border"><CardBody>
          <h6 className="fw-semibold mb-2">Profitability</h6>
          <ReportRow label="Estimated Gross Profit" value={report.estimated_gross_profit} />
          <ReportRow label="Gross Profit to Date" value={report.gross_profit_to_date} />
          <ReportRow label="WIP Outstanding" value={report.wip_outstanding} />
          <ReportRow label="WIP Relieved" value={report.wip_relieved} />
        </CardBody></Card>
      </Col>
    </Row>
  )
}

export default WipTab
