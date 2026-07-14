'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Button, Card, CardBody, Col, Form, Modal, Row, Spinner, Table } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import AppButton from '@/components/ui/AppButton'
import InfoAlert from '@/components/ui/InfoAlert'
import CardTabs from '@/components/ui/CardTabs'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { useModal } from '@/hooks/useModalView'
import { showToast } from '@/utils/toast'
import formatDate from '@/utils/formatDate'
import { formatAmount } from '@/utils/numberFormatter'
import StatusBadge from '@/components/planning/StatusBadge'
import ApprovalSummary from '@/components/planning/ApprovalSummary'
import GLPreviewPanel from '@/components/planning/GLPreviewPanel'
import { contractApi, ipcApi, raBillApi, subcontractPackageApi, measurementApi, revenueRecognitionApi, lookupApi } from '../../utils/constructionApi'
import LookupSelect from '../../components/LookupSelect'
import AccessDeniedView from '@/components/guards/AccessDeniedView'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import useModulePermissions from '@/hooks/useModulePermissions'

const SUB_TABS = [
  { eventKey: 'ipc', label: 'Client IPC', icon: 'solar:bill-check-broken' },
  { eventKey: 'ra', label: 'Subcontractor RA', icon: 'solar:bill-cross-broken' },
  { eventKey: 'revrec', label: 'POC Revenue', icon: 'solar:pie-chart-2-broken' },
]
const n = (v) => Number(v) || 0

const BillingTab = ({ companyId }) => {
  const { loading: permissionsLoading, can } = useModulePermissions('construction-billing')
  const [apiError, setApiError] = useState(null)
  const [activeTab, setActiveTab] = useState('ipc')

  if (!can.view && !permissionsLoading) {
    return <AccessDeniedView tabName="Billing (IPC / RA)" />
  }

  return (
    <ModuleStateGuard
      apiError={apiError}
      setApiError={setApiError}
      initLoading={permissionsLoading}
      subName="Planning & Forecasting"
      title="Billing (IPC / RA)"
      message="Checking permissions…"
    >
      <Card className="border">
        <CardTabs tabs={SUB_TABS} activeKey={activeTab} onSelect={setActiveTab} />
        <CardBody>
          {activeTab === 'ipc' && <IpcView companyId={companyId} can={can} />}
          {activeTab === 'ra' && <RaView companyId={companyId} can={can} />}
          {activeTab === 'revrec' && <RevRecView companyId={companyId} can={can} />}
        </CardBody>
      </Card>
    </ModuleStateGuard>
  )
}

// ── IPC (client billing — Dr AR / Cr Revenue) ──
const ipcGlLines = (ipc) => [
  { account: 'Accounts Receivable', debit: n(ipc.net_certified_amount), description: 'Net certified' },
  n(ipc.retention_amount) ? { account: 'Retention Receivable', debit: n(ipc.retention_amount) } : null,
  n(ipc.advance_recovery_amount) ? { account: 'Advance Recovery', debit: n(ipc.advance_recovery_amount) } : null,
  n(ipc.tax_amount) ? { account: 'Withholding Tax (AIT) Receivable', debit: n(ipc.tax_amount) } : null,
  { account: 'Contract Revenue', credit: n(ipc.gross_work_value) + n(ipc.escalation_amount), description: 'Gross + escalation' },
  n(ipc.vat_amount) ? { account: 'VAT Output', credit: n(ipc.vat_amount) } : null,
].filter(Boolean)

const IpcView = ({ companyId, can }) => {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(false)
  const [selectedId, setSelectedId] = useState(null)
  const [detail, setDetail] = useState(null)
  const [acting, setActing] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)
  const createModal = useModal()
  const receiptModal = useModal()

  const load = useCallback(async (keepId) => {
    setLoading(true)
    try { const d = await ipcApi.list({ company_id: companyId }); const list = d?.results || []; setRows(list); setSelectedId(keepId || (list[0]?.id ?? null)) }
    catch (err) { showToast(err.message || 'Failed to load IPCs.', 'danger') } finally { setLoading(false) }
  }, [companyId])
  const loadDetail = useCallback(async (id) => { if (!id) { setDetail(null); return } try { const d = await ipcApi.get(id); setDetail(d?.data || d) } catch (err) { showToast(err.message, 'danger') } }, [])
  useEffect(() => { load() }, [load])
  useEffect(() => { loadDetail(selectedId) }, [selectedId, loadDetail])

  const act = async (fn, msg) => { setActing(true); try { await fn(); showToast(msg, 'success'); await load(selectedId); await loadDetail(selectedId); setRefreshKey((k) => k + 1) } catch (err) { showToast(err.message || 'Action failed.', 'danger') } finally { setActing(false) } }

  return (
    <Row>
      <Col lg={4}>
        <div className="d-flex align-items-center justify-content-between mb-2"><h6 className="mb-0 fw-semibold">IPCs</h6>{can.create && <AppButton variant="primary" size="sm" icon="solar:add-circle-broken" onClick={createModal.show}>New IPC</AppButton>}</div>
        {loading ? <div className="text-center py-4 text-muted"><Spinner animation="border" size="sm" /></div> : rows.length === 0 ? <InfoAlert variant="info" className="mb-0">No IPCs yet.</InfoAlert> : (
          <div className="d-flex flex-column gap-1" style={{ maxHeight: 540, overflow: 'auto' }}>
            {rows.map((r) => (
              <Card key={r.id} className={`border ${selectedId === r.id ? 'border-primary' : ''}`} role="button" onClick={() => setSelectedId(r.id)}><CardBody className="p-2 px-3">
                <div className="d-flex justify-content-between align-items-center"><span className="fw-semibold fs-13">{r.ipc_no}</span><StatusBadge value={r.status} status_display={r.status_display} /></div>
                <div className="small">{r.contract_no} · {formatAmount(r.net_certified_amount || 0)}</div>
              </CardBody></Card>
            ))}
          </div>
        )}
      </Col>
      <Col lg={8}>
        {!detail ? <InfoAlert variant="info" className="mb-0">Select an IPC.</InfoAlert> : (
          <>
            <Card className="border mb-3"><CardBody>
              <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-2">
                <div><div className="d-flex align-items-center gap-2"><h6 className="mb-0 fw-semibold">{detail.ipc_no}</h6><StatusBadge value={detail.status} status_display={detail.status_display} /></div>
                  <div className="text-muted small">{detail.contract_no} · {detail.period_from ? `${formatDate(detail.period_from)} → ${detail.period_to ? formatDate(detail.period_to) : '—'}` : '—'}</div></div>
                <div className="d-flex gap-1">
                  {detail.status === 'draft' && can.certify && <AppButton variant="soft-warning" size="sm" icon="solar:plain-broken" loading={acting} onClick={() => act(() => ipcApi.submit(detail.id), 'Submitted for certification.')}>Submit</AppButton>}
                  {['certified', 'invoiced'].includes(detail.status) && !detail.client_receipt && can.post && <AppButton variant="soft-success" size="sm" icon="solar:hand-money-broken" onClick={receiptModal.show}>Post Receipt</AppButton>}
                  {detail.status === 'draft' && can.delete && <AppButton variant="soft-danger" size="sm" icon="solar:trash-bin-trash-broken" loading={acting} onClick={() => act(async () => { await ipcApi.remove(detail.id); setSelectedId(null) }, 'IPC deleted.')}>Delete</AppButton>}
                </div>
              </div>
              <Row>
                <Amount label="Gross Work" value={detail.gross_work_value} />
                <Amount label="Escalation" value={detail.escalation_amount} sign="+" />
                <Amount label="Retention" value={detail.retention_amount} sign="−" />
                <Amount label="Advance Recovery" value={detail.advance_recovery_amount} sign="−" />
                <Amount label="VAT" value={detail.vat_amount} sign="+" />
                <Amount label="Withholding Tax" value={detail.tax_amount} sign="−" />
                <Amount label="Net Certified" value={detail.net_certified_amount} bold />
                <Amount label="Previous Cum." value={detail.previous_cum_value} />
              </Row>
              <div className="mt-2"><ApprovalSummary modelName="InterimPaymentCertificate" objectId={detail.id} status={detail.status} refreshKey={refreshKey} /></div>
              {(detail.journal_doc_no || detail.receipt_no) && (
                <div className="d-flex gap-3 mt-2 small">
                  {detail.journal_doc_no && <span className="text-muted">Journal: <span className="fw-medium">{detail.journal_doc_no}</span></span>}
                  {detail.receipt_no && <span className="text-muted">Receipt: <span className="fw-medium">{detail.receipt_no}</span> ({detail.receipt_status})</span>}
                </div>
              )}
            </CardBody></Card>

            {detail.status === 'draft' && <GLPreviewPanel lines={ipcGlLines(detail)} title="GL Preview — on certification" note="Posts Dr AR / Cr Revenue when the signatory approves." />}

            <Card className="border"><CardBody>
              <h6 className="fw-semibold mb-2 d-flex align-items-center gap-2"><IconifyIcon icon="solar:ruler-broken" className="text-primary" />Billed Measurements</h6>
              {(detail.billing_measurements || []).length === 0 ? <span className="text-muted small">None.</span> : (
                <Table responsive bordered hover className="align-middle mb-0"><thead className="bg-light-subtle"><tr className="text-muted" style={{ fontSize: '0.76rem' }}><th>WM No</th><th>BOQ</th><th>Billed Qty</th><th>Billed Value</th></tr></thead>
                  <tbody>{detail.billing_measurements.map((b) => <tr key={b.id}><td className="font-monospace small">{b.measurement_no}</td><td className="small">{b.boq_code || '—'}</td><td>{b.billed_qty}</td><td>{formatAmount(b.billed_value || 0)}</td></tr>)}</tbody>
                </Table>
              )}
            </CardBody></Card>
          </>
        )}
      </Col>
      <CreateIpcModal show={createModal.open} onHide={createModal.hide} companyId={companyId} onSaved={(id) => load(id)} />
      <PostReceiptModal show={receiptModal.open} onHide={receiptModal.hide} companyId={companyId} ipc={detail} onSaved={() => { load(selectedId); loadDetail(selectedId) }} />
    </Row>
  )
}

const Amount = ({ label, value, sign, bold }) => (
  <Col md={3} xs={6} className="mb-2">
    <div className="text-muted text-uppercase fw-semibold" style={{ fontSize: '0.6rem' }}>{label}</div>
    <div className={bold ? 'fw-bold text-primary-emphasis' : ''}>{sign && value ? sign : ''}{value != null ? formatAmount(value) : '—'}</div>
  </Col>
)

const CreateIpcModal = ({ show, onHide, companyId, onSaved }) => {
  const [contracts, setContracts] = useState([])
  const [contract, setContract] = useState('')
  const [measurements, setMeasurements] = useState([])
  const [picked, setPicked] = useState([])
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [loadingM, setLoadingM] = useState(false)

  useEffect(() => { if (show) { setContract(''); setMeasurements([]); setPicked([]); setForm({}); contractApi.list({ company_id: companyId, status: 'active' }).then((d) => setContracts(d?.results || [])).catch(() => {}) } }, [show, companyId])

  const onContract = async (id) => {
    setContract(id); setPicked([]); setMeasurements([])
    const c = contracts.find((x) => String(x.id) === String(id))
    if (!c?.project_code) return
    setLoadingM(true)
    try { const d = await measurementApi.list({ company_id: companyId, project_code: c.project_code, project: c.project_code, status: 'verified' }); setMeasurements((d?.results || []).filter((m) => m.status === 'verified')) }
    catch { /* ignore */ } finally { setLoadingM(false) }
  }
  const toggle = (id) => setPicked((p) => p.includes(id) ? p.filter((x) => x !== id) : [...p, id])
  const gross = useMemo(() => measurements.filter((m) => picked.includes(m.id)).reduce((s, m) => s + n(m.measured_value), 0), [measurements, picked])

  const submit = async (e) => {
    e.preventDefault()
    if (!contract || picked.length === 0) { showToast('Pick a contract and at least one verified measurement.', 'warning'); return }
    setSubmitting(true)
    try {
      const created = await ipcApi.create({ contract, measurements: picked, period_from: form.period_from || null, period_to: form.period_to || null, escalation_amount: form.escalation_amount ? Number(form.escalation_amount) : 0, vat_amount: form.vat_amount ? Number(form.vat_amount) : 0, tax_amount: form.tax_amount ? Number(form.tax_amount) : 0 })
      showToast('IPC created.', 'success'); onSaved((created?.data || created)?.id); onHide()
    } catch (err) { showToast(err.message || 'Failed to create IPC.', 'danger') } finally { setSubmitting(false) }
  }
  const contractOptions = contracts.map((c) => ({ value: String(c.id), label: `${c.contract_no} — ${c.title}` }))

  return (
    <Modal show={show} onHide={onHide} centered size="lg" backdrop="static">
      <Modal.Header closeButton><Modal.Title className="fs-16 fw-semibold text-primary">New IPC (from verified measurements)</Modal.Title></Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <Row className="g-3 mb-2">
            <Col md={6}><Form.Label>Contract (active) <span className="text-danger">*</span></Form.Label><UniversalSearchableDropdown options={contractOptions} value={contract} onChange={(e) => onContract(e.target.value)} placeholder="Select contract" showIcon={false} /></Col>
            <Col md={3}><Form.Label>Period From</Form.Label><Form.Control type="date" value={form.period_from || ''} onChange={(e) => setForm((f) => ({ ...f, period_from: e.target.value }))} /></Col>
            <Col md={3}><Form.Label>Period To</Form.Label><Form.Control type="date" value={form.period_to || ''} onChange={(e) => setForm((f) => ({ ...f, period_to: e.target.value }))} /></Col>
          </Row>
          {contract && (
            <>
              <div className="text-muted text-uppercase fw-semibold mb-1" style={{ fontSize: '0.62rem' }}>Verified Measurements</div>
              {loadingM ? <div className="text-muted small"><Spinner size="sm" animation="border" className="me-2" />Loading…</div> : measurements.length === 0 ? <InfoAlert variant="warning" className="mb-2">No verified measurements on the project for this contract. Verify measurements first.</InfoAlert> : (
                <div className="border rounded" style={{ maxHeight: 200, overflow: 'auto' }}>
                  <Table size="sm" hover className="mb-0 align-middle"><tbody>
                    {measurements.map((m) => (
                      <tr key={m.id} role="button" onClick={() => toggle(m.id)}>
                        <td style={{ width: 36 }}><Form.Check checked={picked.includes(m.id)} onChange={() => toggle(m.id)} /></td>
                        <td className="font-monospace small">{m.measurement_no}</td><td className="small">{m.boq_code || '—'}</td><td className="small">{m.current_qty}</td><td className="small text-end">{formatAmount(m.measured_value || 0)}</td>
                      </tr>
                    ))}
                  </tbody></Table>
                </div>
              )}
              <Row className="g-3 mt-1">
                <Col md={3}><Form.Label className="small">Escalation</Form.Label><Form.Control type="number" step="0.001" value={form.escalation_amount || ''} onChange={(e) => setForm((f) => ({ ...f, escalation_amount: e.target.value }))} /></Col>
                <Col md={3}><Form.Label className="small">VAT</Form.Label><Form.Control type="number" step="0.001" value={form.vat_amount || ''} onChange={(e) => setForm((f) => ({ ...f, vat_amount: e.target.value }))} /></Col>
                <Col md={3}><Form.Label className="small">Withholding Tax</Form.Label><Form.Control type="number" step="0.001" value={form.tax_amount || ''} onChange={(e) => setForm((f) => ({ ...f, tax_amount: e.target.value }))} /></Col>
                <Col md={3} className="d-flex align-items-end"><div><div className="text-muted small">Selected gross</div><div className="fw-bold">{formatAmount(gross)}</div></div></Col>
              </Row>
            </>
          )}
        </Modal.Body>
        <Modal.Footer className="bg-light py-2"><Button variant="light" onClick={onHide} disabled={submitting}>Cancel</Button><Button variant="primary" type="submit" disabled={submitting}>{submitting ? 'Saving…' : 'Create IPC'}</Button></Modal.Footer>
      </Form>
    </Modal>
  )
}

const PostReceiptModal = ({ show, onHide, companyId, ipc, onSaved }) => {
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)
  useEffect(() => { if (show && ipc) setForm({ amount: ipc.net_certified_amount, receipt_date: new Date().toISOString().slice(0, 10) }) }, [show, ipc])
  const submit = async (e) => {
    e.preventDefault()
    if (!form.bank_account || !form.receipt_date) { showToast('Bank account and receipt date are required.', 'warning'); return }
    setSubmitting(true)
    try { await ipcApi.postReceipt(ipc.id, { bank_account: form.bank_account, receipt_date: form.receipt_date, amount: form.amount ? Number(form.amount) : null }); showToast('Receipt posted — IPC received.', 'success'); onSaved(); onHide() }
    catch (err) { showToast(err.message || 'Failed to post receipt.', 'danger') } finally { setSubmitting(false) }
  }
  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton><Modal.Title className="fs-16 fw-semibold text-primary">Post Client Receipt</Modal.Title></Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <GLPreviewPanel lines={[{ account: 'Bank', debit: n(form.amount) }, { account: 'Accounts Receivable', credit: n(form.amount) }]} title="GL Preview — receipt" note="Creates a real Receipt (Dr Bank / Cr AR)." />
          <Row className="g-3">
            <Col md={12}><LookupSelect label="Bank Account" required fetcher={companyId ? () => lookupApi.bankAccounts(companyId) : null} fetchKey={`bank-${companyId}-${show}`} value={form.bank_account} onChange={(v) => setForm((f) => ({ ...f, bank_account: v }))} placeholder="Select bank account" /></Col>
            <Col md={6}><Form.Label>Amount</Form.Label><Form.Control type="number" step="0.001" value={form.amount || ''} onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))} /></Col>
            <Col md={6}><Form.Label>Receipt Date <span className="text-danger">*</span></Form.Label><Form.Control type="date" value={form.receipt_date || ''} onChange={(e) => setForm((f) => ({ ...f, receipt_date: e.target.value }))} /></Col>
          </Row>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2"><Button variant="light" onClick={onHide} disabled={submitting}>Cancel</Button><Button variant="success" type="submit" disabled={submitting}>{submitting ? 'Posting…' : 'Post Receipt'}</Button></Modal.Footer>
      </Form>
    </Modal>
  )
}

// ── RA bills (subcontractor — Dr WIP / Cr AP) ──
const raGlLines = (ra) => [
  { account: 'WIP (Work in Progress)', debit: n(ra.gross_work_value) + n(ra.escalation_amount), description: 'Gross + escalation' },
  n(ra.vat_amount) ? { account: 'VAT Input', debit: n(ra.vat_amount) } : null,
  { account: 'Accounts Payable', credit: n(ra.net_payable_amount), description: 'Net payable' },
  n(ra.retention_amount) ? { account: 'Retention Payable', credit: n(ra.retention_amount) } : null,
  n(ra.advance_recovery_amount) ? { account: 'Advance Recovery', credit: n(ra.advance_recovery_amount) } : null,
  n(ra.material_recovery_amount) ? { account: 'Material Recovery', credit: n(ra.material_recovery_amount) } : null,
  n(ra.ait_amount) ? { account: 'AIT Payable', credit: n(ra.ait_amount) } : null,
].filter(Boolean)

const RaView = ({ companyId, can }) => {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(false)
  const [selectedId, setSelectedId] = useState(null)
  const [detail, setDetail] = useState(null)
  const [acting, setActing] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)
  const createModal = useModal()
  const payModal = useModal()

  const load = useCallback(async (keepId) => { setLoading(true); try { const d = await raBillApi.list({ company_id: companyId }); const list = d?.results || []; setRows(list); setSelectedId(keepId || (list[0]?.id ?? null)) } catch (err) { showToast(err.message, 'danger') } finally { setLoading(false) } }, [companyId])
  const loadDetail = useCallback(async (id) => { if (!id) { setDetail(null); return } try { const d = await raBillApi.get(id); setDetail(d?.data || d) } catch (err) { showToast(err.message, 'danger') } }, [])
  useEffect(() => { load() }, [load])
  useEffect(() => { loadDetail(selectedId) }, [selectedId, loadDetail])
  const act = async (fn, msg) => { setActing(true); try { await fn(); showToast(msg, 'success'); await load(selectedId); await loadDetail(selectedId); setRefreshKey((k) => k + 1) } catch (err) { showToast(err.message || 'Action failed.', 'danger') } finally { setActing(false) } }

  return (
    <Row>
      <Col lg={4}>
        <div className="d-flex align-items-center justify-content-between mb-2"><h6 className="mb-0 fw-semibold">RA Bills</h6>{can.create && <AppButton variant="primary" size="sm" icon="solar:add-circle-broken" onClick={createModal.show}>New RA</AppButton>}</div>
        {loading ? <div className="text-center py-4 text-muted"><Spinner animation="border" size="sm" /></div> : rows.length === 0 ? <InfoAlert variant="info" className="mb-0">No RA bills yet.</InfoAlert> : (
          <div className="d-flex flex-column gap-1" style={{ maxHeight: 540, overflow: 'auto' }}>
            {rows.map((r) => <Card key={r.id} className={`border ${selectedId === r.id ? 'border-primary' : ''}`} role="button" onClick={() => setSelectedId(r.id)}><CardBody className="p-2 px-3"><div className="d-flex justify-content-between align-items-center"><span className="fw-semibold fs-13">{r.ra_no}</span><StatusBadge value={r.status} status_display={r.status_display} /></div><div className="small">{r.package_no} · {formatAmount(r.net_payable_amount || 0)}</div></CardBody></Card>)}
          </div>
        )}
      </Col>
      <Col lg={8}>
        {!detail ? <InfoAlert variant="info" className="mb-0">Select an RA bill.</InfoAlert> : (
          <>
            <Card className="border mb-3"><CardBody>
              <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-2">
                <div><div className="d-flex align-items-center gap-2"><h6 className="mb-0 fw-semibold">{detail.ra_no}</h6><StatusBadge value={detail.status} status_display={detail.status_display} /></div><div className="text-muted small">{detail.package_no}</div></div>
                <div className="d-flex gap-1">
                  {detail.status === 'draft' && can.certify && <AppButton variant="soft-warning" size="sm" icon="solar:plain-broken" loading={acting} onClick={() => act(() => raBillApi.submit(detail.id), 'Submitted for certification.')}>Submit</AppButton>}
                  {detail.status === 'posted_to_ap' && !detail.payment && can.post && <AppButton variant="soft-success" size="sm" icon="solar:hand-money-broken" onClick={payModal.show}>Pay</AppButton>}
                  {detail.status === 'draft' && can.delete && <AppButton variant="soft-danger" size="sm" icon="solar:trash-bin-trash-broken" loading={acting} onClick={() => act(async () => { await raBillApi.remove(detail.id); setSelectedId(null) }, 'RA bill deleted.')}>Delete</AppButton>}
                </div>
              </div>
              <Row>
                <Amount label="Gross Work" value={detail.gross_work_value} />
                <Amount label="Escalation" value={detail.escalation_amount} sign="+" />
                <Amount label="Material Recovery" value={detail.material_recovery_amount} sign="−" />
                <Amount label="Retention" value={detail.retention_amount} sign="−" />
                <Amount label="Advance Recovery" value={detail.advance_recovery_amount} sign="−" />
                <Amount label="AIT" value={detail.ait_amount} sign="−" />
                <Amount label="VAT" value={detail.vat_amount} sign="+" />
                <Amount label="Net Payable" value={detail.net_payable_amount} bold />
              </Row>
              <div className="mt-2"><ApprovalSummary modelName="SubcontractorRABill" objectId={detail.id} status={detail.status} refreshKey={refreshKey} /></div>
              {(detail.journal_doc_no || detail.payment_no) && <div className="d-flex gap-3 mt-2 small">{detail.journal_doc_no && <span className="text-muted">Journal: <span className="fw-medium">{detail.journal_doc_no}</span></span>}{detail.payment_no && <span className="text-muted">Payment: <span className="fw-medium">{detail.payment_no}</span></span>}</div>}
            </CardBody></Card>
            {detail.status === 'draft' && <GLPreviewPanel lines={raGlLines(detail)} title="GL Preview — on certification" note="Posts Dr WIP / Cr AP when the signatory approves." />}
          </>
        )}
      </Col>
      <CreateRaModal show={createModal.open} onHide={createModal.hide} companyId={companyId} onSaved={(id) => load(id)} />
      <PayRaModal show={payModal.open} onHide={payModal.hide} companyId={companyId} ra={detail} onSaved={() => { load(selectedId); loadDetail(selectedId) }} />
    </Row>
  )
}

const CreateRaModal = ({ show, onHide, companyId, onSaved }) => {
  const [packages, setPackages] = useState([])
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)
  useEffect(() => { if (show) { setForm({}); subcontractPackageApi.list({ company_id: companyId }).then((d) => setPackages(d?.results || [])).catch(() => {}) } }, [show, companyId])
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))
  const submit = async (e) => {
    e.preventDefault()
    if (!form.package || !form.gross_work_value) { showToast('Package and gross work value are required.', 'warning'); return }
    setSubmitting(true)
    try {
      const created = await raBillApi.create({ package: form.package, work_order: form.work_order || null, subcontractor: form.subcontractor || null, gross_work_value: Number(form.gross_work_value), period_from: form.period_from || null, period_to: form.period_to || null, escalation_amount: form.escalation_amount ? Number(form.escalation_amount) : 0, material_recovery_amount: form.material_recovery_amount ? Number(form.material_recovery_amount) : 0, ait_amount: form.ait_amount ? Number(form.ait_amount) : 0, vat_amount: form.vat_amount ? Number(form.vat_amount) : 0 })
      showToast('RA bill created.', 'success'); onSaved((created?.data || created)?.id); onHide()
    } catch (err) { showToast(err.message || 'Failed to create RA bill.', 'danger') } finally { setSubmitting(false) }
  }
  const packageOptions = packages.map((p) => ({ value: String(p.id), label: `${p.package_no} — ${p.title || p.scope_description || ''}` }))
  return (
    <Modal show={show} onHide={onHide} centered size="lg" backdrop="static">
      <Modal.Header closeButton><Modal.Title className="fs-16 fw-semibold text-primary">New Subcontractor RA Bill</Modal.Title></Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <Row className="g-3">
            <Col md={6}><Form.Label>Package <span className="text-danger">*</span></Form.Label><UniversalSearchableDropdown options={packageOptions} value={form.package || ''} onChange={(e) => set('package', e.target.value)} placeholder="Select package" showIcon={false} /></Col>
            <Col md={6}><Form.Label>Gross Work Value <span className="text-danger">*</span></Form.Label><Form.Control type="number" step="0.001" value={form.gross_work_value || ''} onChange={(e) => set('gross_work_value', e.target.value)} /></Col>
            <Col md={6}><LookupSelect label="Subcontractor (override)" fetcher={companyId ? () => lookupApi.subcontractors(companyId) : null} fetchKey={`sc-${companyId}-${show}`} value={form.subcontractor} onChange={(v) => set('subcontractor', v)} placeholder="Defaults to package's" /></Col>
            <Col md={6}><Form.Label>Period From</Form.Label><Form.Control type="date" value={form.period_from || ''} onChange={(e) => set('period_from', e.target.value)} /></Col>
            <Col md={6}><Form.Label>Period To</Form.Label><Form.Control type="date" value={form.period_to || ''} onChange={(e) => set('period_to', e.target.value)} /></Col>
            <Col md={3}><Form.Label className="small">Escalation</Form.Label><Form.Control type="number" step="0.001" value={form.escalation_amount || ''} onChange={(e) => set('escalation_amount', e.target.value)} /></Col>
            <Col md={3}><Form.Label className="small">Material Recovery</Form.Label><Form.Control type="number" step="0.001" value={form.material_recovery_amount || ''} onChange={(e) => set('material_recovery_amount', e.target.value)} /></Col>
            <Col md={3}><Form.Label className="small">AIT</Form.Label><Form.Control type="number" step="0.001" value={form.ait_amount || ''} onChange={(e) => set('ait_amount', e.target.value)} /></Col>
            <Col md={3}><Form.Label className="small">VAT</Form.Label><Form.Control type="number" step="0.001" value={form.vat_amount || ''} onChange={(e) => set('vat_amount', e.target.value)} /></Col>
          </Row>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2"><Button variant="light" onClick={onHide} disabled={submitting}>Cancel</Button><Button variant="primary" type="submit" disabled={submitting}>{submitting ? 'Saving…' : 'Create RA Bill'}</Button></Modal.Footer>
      </Form>
    </Modal>
  )
}

const PayRaModal = ({ show, onHide, companyId, ra, onSaved }) => {
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)
  useEffect(() => { if (show && ra) setForm({ amount: ra.net_payable_amount, payment_date: new Date().toISOString().slice(0, 10) }) }, [show, ra])
  const submit = async (e) => {
    e.preventDefault()
    if (!form.bank_account || !form.payment_date) { showToast('Bank account and payment date are required.', 'warning'); return }
    setSubmitting(true)
    try { await raBillApi.pay(ra.id, { bank_account: form.bank_account, payment_date: form.payment_date, amount: form.amount ? Number(form.amount) : null }); showToast('Payment posted — RA bill paid.', 'success'); onSaved(); onHide() }
    catch (err) { showToast(err.message || 'Failed to pay.', 'danger') } finally { setSubmitting(false) }
  }
  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton><Modal.Title className="fs-16 fw-semibold text-primary">Pay RA Bill</Modal.Title></Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <GLPreviewPanel lines={[{ account: 'Accounts Payable', debit: n(form.amount) }, { account: 'Bank', credit: n(form.amount) }]} title="GL Preview — payment" note="Creates a real Payment (Dr AP / Cr Bank)." />
          <Row className="g-3">
            <Col md={12}><LookupSelect label="Bank Account" required fetcher={companyId ? () => lookupApi.bankAccounts(companyId) : null} fetchKey={`bank-${companyId}-${show}`} value={form.bank_account} onChange={(v) => setForm((f) => ({ ...f, bank_account: v }))} placeholder="Select bank account" /></Col>
            <Col md={6}><Form.Label>Amount</Form.Label><Form.Control type="number" step="0.001" value={form.amount || ''} onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))} /></Col>
            <Col md={6}><Form.Label>Payment Date <span className="text-danger">*</span></Form.Label><Form.Control type="date" value={form.payment_date || ''} onChange={(e) => setForm((f) => ({ ...f, payment_date: e.target.value }))} /></Col>
          </Row>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2"><Button variant="light" onClick={onHide} disabled={submitting}>Cancel</Button><Button variant="success" type="submit" disabled={submitting}>{submitting ? 'Paying…' : 'Pay'}</Button></Modal.Footer>
      </Form>
    </Modal>
  )
}

// ── POC revenue recognition ──
const revRecGlLines = (r) => {
  const lines = []
  const periodCost = n(r.period_cost)
  if (periodCost) { lines.push({ account: 'COGS', debit: periodCost, description: 'Cost relieved' }); lines.push({ account: 'WIP', credit: periodCost }) }
  const dUnbilled = n(r.d_unbilled ?? r.unbilled_amount)
  const dDeferred = n(r.d_deferred ?? r.deferred_amount)
  const adj = n(r.revenue_adjustment)
  if (dUnbilled) { lines.push({ account: 'Unbilled Receivable', debit: dUnbilled }); lines.push({ account: 'Revenue', credit: dUnbilled }) }
  else if (dDeferred) { lines.push({ account: 'Revenue', debit: dDeferred }); lines.push({ account: 'Deferred Revenue', credit: dDeferred }) }
  else if (adj) { lines.push(adj > 0 ? { account: 'Unbilled Receivable', debit: adj } : { account: 'Revenue', debit: -adj }); lines.push(adj > 0 ? { account: 'Revenue', credit: adj } : { account: 'Deferred Revenue', credit: -adj }) }
  return lines
}

const RevRecView = ({ companyId, can }) => {
  const [contracts, setContracts] = useState([])
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(false)
  const [acting, setActing] = useState(false)
  const runModal = useModal()

  const load = useCallback(async () => { setLoading(true); try { const [c, r] = await Promise.all([contractApi.list({ company_id: companyId, status: 'active' }), revenueRecognitionApi.list({ company_id: companyId })]); setContracts(c?.results || []); setRows(r?.results || []) } catch (err) { showToast(err.message, 'danger') } finally { setLoading(false) } }, [companyId])
  useEffect(() => { load() }, [load])
  const act = async (fn, msg) => { setActing(true); try { await fn(); showToast(msg, 'success'); load() } catch (err) { showToast(err.message || 'Action failed.', 'danger') } finally { setActing(false) } }

  return (
    <>
      <div className="d-flex align-items-center justify-content-between mb-2"><h6 className="mb-0 fw-semibold">POC Revenue Recognition Runs</h6>{can.create && <AppButton variant="primary" size="sm" icon="solar:add-circle-broken" onClick={runModal.show}>New Run</AppButton>}</div>
      {loading ? <div className="text-center py-4 text-muted"><Spinner animation="border" size="sm" /></div> : rows.length === 0 ? <InfoAlert variant="info" className="mb-0">No recognition runs yet.</InfoAlert> : (
        <Table responsive bordered hover className="align-middle mb-0">
          <thead className="bg-light-subtle"><tr className="text-muted" style={{ fontSize: '0.74rem' }}><th>Run</th><th>Contract</th><th>Method</th><th>As Of</th><th>% Complete</th><th>Period Rev</th><th>Unbilled</th><th>Deferred</th><th>Status</th><th className="text-end">Actions</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="font-monospace small">{r.run_no}</td><td className="small">{r.contract_no}</td><td className="small text-capitalize">{r.method_display || r.method}</td>
                <td className="small">{r.as_of_date ? formatDate(r.as_of_date) : '—'}</td><td>{r.percent_complete != null ? `${Number(r.percent_complete).toFixed(1)}%` : '—'}</td>
                <td className="small">{formatAmount(r.period_revenue || 0)}</td><td className="small text-success">{formatAmount(r.unbilled_amount || 0)}</td><td className="small text-danger">{formatAmount(r.deferred_amount || 0)}</td>
                <td><StatusBadge value={r.status} status_display={r.status_display} /></td>
                <td className="text-end"><div className="d-flex gap-1 justify-content-end">
                  {r.status === 'draft' && can.post && <AppButton variant="soft-success" size="sm" icon="solar:upload-broken" loading={acting} onClick={() => act(() => revenueRecognitionApi.post(r.id), 'Run posted to GL.')} title="Post" />}
                  {r.status === 'posted' && can.post && <AppButton variant="soft-warning" size="sm" icon="solar:undo-left-broken" loading={acting} onClick={() => act(() => revenueRecognitionApi.reverse(r.id), 'Run reversed.')} title="Reverse" />}
                  {r.status === 'draft' && can.delete && <AppButton variant="soft-danger" size="sm" icon="solar:trash-bin-trash-broken" loading={acting} onClick={() => act(() => revenueRecognitionApi.remove(r.id), 'Run deleted.')} title="Delete" />}
                </div></td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
      <RevRecModal show={runModal.open} onHide={runModal.hide} contracts={contracts} onSaved={load} can={can} />
    </>
  )
}

const RevRecModal = ({ show, onHide, contracts, onSaved }) => {
  const [form, setForm] = useState({})
  const [preview, setPreview] = useState(null)
  const [busy, setBusy] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  useEffect(() => { if (show) { setForm({ method: 'percent_complete', as_of_date: new Date().toISOString().slice(0, 10) }); setPreview(null) } }, [show])
  const set = (k, v) => { setForm((f) => ({ ...f, [k]: v })); setPreview(null) }
  const runPreview = async () => {
    if (!form.contract) { showToast('Select a contract.', 'warning'); return }
    setBusy(true)
    try { const d = await revenueRecognitionApi.preview({ contract: form.contract, method: form.method, as_of_date: form.as_of_date }); setPreview(d?.data || d) }
    catch (err) { showToast(err.message || 'Preview failed.', 'danger') } finally { setBusy(false) }
  }
  const create = async () => {
    if (!form.contract) { showToast('Select a contract.', 'warning'); return }
    setSubmitting(true)
    try { await revenueRecognitionApi.createRun({ contract: form.contract, method: form.method, as_of_date: form.as_of_date, period_label: form.period_label || '' }); showToast('Recognition run created (draft).', 'success'); onSaved(); onHide() }
    catch (err) { showToast(err.message || 'Failed to create run.', 'danger') } finally { setSubmitting(false) }
  }
  const contractOptions = contracts.map((c) => ({ value: String(c.id), label: `${c.contract_no} — ${c.title}` }))
  return (
    <Modal show={show} onHide={onHide} centered size="lg" backdrop="static">
      <Modal.Header closeButton><Modal.Title className="fs-16 fw-semibold text-primary">POC Revenue Recognition</Modal.Title></Modal.Header>
      <Modal.Body>
        <Row className="g-3 mb-2">
          <Col md={6}><Form.Label>Contract <span className="text-danger">*</span></Form.Label><UniversalSearchableDropdown options={contractOptions} value={form.contract || ''} onChange={(e) => set('contract', e.target.value)} placeholder="Select contract" showIcon={false} /></Col>
          <Col md={3}><Form.Label>Method</Form.Label><Form.Select value={form.method} onChange={(e) => set('method', e.target.value)}><option value="percent_complete">% Complete (cost)</option><option value="units_complete">Units complete</option><option value="manual">Manual</option></Form.Select></Col>
          <Col md={3}><Form.Label>As Of</Form.Label><Form.Control type="date" value={form.as_of_date || ''} onChange={(e) => set('as_of_date', e.target.value)} /></Col>
        </Row>
        <AppButton variant="soft-primary" size="sm" icon="solar:calculator-broken" loading={busy} onClick={runPreview}>Preview</AppButton>
        {preview && (
          <div className="mt-3">
            <Row className="g-2 mb-2">
              <Col md={3} xs={6} className="mb-2"><div className="text-muted text-uppercase fw-semibold" style={{ fontSize: '0.6rem' }}>% Complete</div><div className="fw-bold">{preview.percent_complete != null ? `${Number(preview.percent_complete).toFixed(1)}%` : '—'}</div></Col>
              <Amount label="Earned (Rev to date)" value={preview.recognised_revenue_to_date} />
              <Amount label="Billed to date" value={preview.billed_to_date} />
              <Amount label="Period Cost" value={preview.period_cost} />
              <Amount label="Unbilled" value={preview.unbilled_amount} />
              <Amount label="Deferred" value={preview.deferred_amount} />
            </Row>
            <GLPreviewPanel lines={revRecGlLines(preview)} title="GL Preview — on post" note="Relieves cost to COGS and books the earned−billed difference." />
          </div>
        )}
      </Modal.Body>
      <Modal.Footer className="bg-light py-2"><Button variant="light" onClick={onHide} disabled={submitting}>Cancel</Button><Button variant="primary" onClick={create} disabled={submitting || !form.contract}>{submitting ? 'Creating…' : 'Create Draft Run'}</Button></Modal.Footer>
    </Modal>
  )
}

export default BillingTab
