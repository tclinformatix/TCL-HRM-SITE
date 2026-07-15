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
import StatusBadge from '@/components/planning/StatusBadge'
import { subcontractPackageApi, workOrderApi, materialToScApi, lookupApi } from '../../utils/constructionApi'
import LookupSelect from '../../components/LookupSelect'
import AccessDeniedView from '@/components/guards/AccessDeniedView'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import useModulePermissions from '@/hooks/useModulePermissions'

const SUB_TABS = [
  { eventKey: 'packages', label: 'Packages', icon: 'solar:box-broken' },
  { eventKey: 'work_orders', label: 'Work Orders', icon: 'solar:clipboard-list-broken' },
  { eventKey: 'material', label: 'Material to SC', icon: 'solar:transfer-horizontal-broken' },
]

const SubcontractsTab = ({ companyId, projectOptions }) => {
  const { loading: permissionsLoading, can } = useModulePermissions('construction-subcontract')
  const [apiError, setApiError] = useState(null)
  const [activeTab, setActiveTab] = useState('packages')

  if (!can.view && !permissionsLoading) {
    return <AccessDeniedView tabName="Subcontracts" />
  }

  return (
    <ModuleStateGuard
      apiError={apiError}
      setApiError={setApiError}
      initLoading={permissionsLoading}
      subName="Planning & Forecasting"
      title="Subcontracts"
      message="Checking permissions…"
    >
      <Card className="border">
        <CardTabs tabs={SUB_TABS} activeKey={activeTab} onSelect={setActiveTab} />
        <CardBody>
          {activeTab === 'packages' && <PackagesView companyId={companyId} projectOptions={projectOptions} can={can} />}
          {activeTab === 'work_orders' && <WorkOrdersView companyId={companyId} projectOptions={projectOptions} can={can} />}
          {activeTab === 'material' && <MaterialView companyId={companyId} can={can} />}
        </CardBody>
      </Card>
    </ModuleStateGuard>
  )
}

const PackagesView = ({ companyId, projectOptions, can }) => {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(false)
  const [selectedId, setSelectedId] = useState(null)
  const [detail, setDetail] = useState(null)
  const [acting, setActing] = useState(false)
  const createModal = useModal()
  const lineModal = useModal()

  const load = useCallback(async (keepId) => { setLoading(true); try { const d = await subcontractPackageApi.list({ company_id: companyId }); const list = d?.results || []; setRows(list); setSelectedId(keepId || (list[0]?.id ?? null)) } catch (err) { showToast(err.message, 'danger') } finally { setLoading(false) } }, [companyId])
  const loadDetail = useCallback(async (id) => { if (!id) { setDetail(null); return } try { const d = await subcontractPackageApi.get(id); setDetail(d?.data || d) } catch (err) { showToast(err.message, 'danger') } }, [])
  useEffect(() => { load() }, [load])
  useEffect(() => { loadDetail(selectedId) }, [selectedId, loadDetail])
  const act = async (fn, msg) => { setActing(true); try { await fn(); showToast(msg, 'success'); await load(selectedId); await loadDetail(selectedId) } catch (err) { showToast(err.message || 'Action failed.', 'danger') } finally { setActing(false) } }

  return (
    <Row>
      <Col lg={4}>
        <div className="d-flex align-items-center justify-content-between mb-2"><h6 className="mb-0 fw-semibold">Packages</h6>{can.create && <AppButton variant="primary" size="sm" icon="solar:add-circle-broken" onClick={createModal.show}>New</AppButton>}</div>
        {loading ? <div className="text-center py-4 text-muted"><Spinner animation="border" size="sm" /></div> : rows.length === 0 ? <InfoAlert variant="info" className="mb-0">No packages yet.</InfoAlert> : (
          <div className="d-flex flex-column gap-1" style={{ maxHeight: 520, overflow: 'auto' }}>
            {rows.map((p) => <Card key={p.id} className={`border ${selectedId === p.id ? 'border-primary' : ''}`} role="button" onClick={() => setSelectedId(p.id)}><CardBody className="p-2 px-3"><div className="d-flex justify-content-between align-items-center"><span className="fw-semibold fs-13">{p.package_no}</span><StatusBadge value={p.status} status_display={p.status_display} /></div><div className="small text-truncate">{p.title} · {formatAmount(p.package_value || 0)}</div></CardBody></Card>)}
          </div>
        )}
      </Col>
      <Col lg={8}>
        {!detail ? <InfoAlert variant="info" className="mb-0">Select a package.</InfoAlert> : (
          <>
            <Card className="border mb-3"><CardBody>
              <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-2">
                <div><div className="d-flex align-items-center gap-2"><h6 className="mb-0 fw-semibold">{detail.package_no} · {detail.title}</h6><StatusBadge value={detail.status} status_display={detail.status_display} /></div><div className="text-muted small">{detail.execution_mode_display || detail.execution_mode} · {formatAmount(detail.package_value || 0)} {detail.is_back_to_back && <Badge bg="info" className="ms-1">Back-to-back</Badge>}</div></div>
                <div className="d-flex gap-1">
                  {detail.status === 'draft' && can.update && <AppButton variant="soft-success" size="sm" icon="solar:medal-star-broken" loading={acting} onClick={() => act(() => subcontractPackageApi.award(detail.id), 'Package awarded — committed cost recorded.')}>Award</AppButton>}
                  {detail.status === 'draft' && can.delete && <AppButton variant="soft-danger" size="sm" icon="solar:trash-bin-trash-broken" loading={acting} onClick={() => act(async () => { await subcontractPackageApi.remove(detail.id); setSelectedId(null) }, 'Package deleted.')}>Delete</AppButton>}
                </div>
              </div>
              <Row>
                <Col md={3} xs={6}><div className="text-muted text-uppercase fw-semibold" style={{ fontSize: '0.6rem' }}>Retention %</div><div>{detail.retention_pct ?? '—'}</div></Col>
                <Col md={3} xs={6}><div className="text-muted text-uppercase fw-semibold" style={{ fontSize: '0.6rem' }}>Advance %</div><div>{detail.advance_pct ?? '—'}</div></Col>
                <Col md={3} xs={6}><div className="text-muted text-uppercase fw-semibold" style={{ fontSize: '0.6rem' }}>Adv. Recovery %</div><div>{detail.advance_recovery_pct ?? '—'}</div></Col>
                <Col md={3} xs={6}><div className="text-muted text-uppercase fw-semibold" style={{ fontSize: '0.6rem' }}>Awarded</div><div>{detail.awarded_at ? formatDate(detail.awarded_at) : '—'}</div></Col>
              </Row>
            </CardBody></Card>
            <Card className="border"><CardBody>
              <div className="d-flex justify-content-between align-items-center mb-2"><h6 className="mb-0 fw-semibold d-flex align-items-center gap-2"><IconifyIcon icon="solar:list-broken" className="text-primary" />BOQ Lines <span className="text-muted small">(sub vs client rate margin)</span></h6>{detail.status === 'draft' && can.update && <AppButton variant="soft-primary" size="sm" icon="solar:add-circle-broken" onClick={lineModal.show}>Add Line</AppButton>}</div>
              {(detail.boq_lines || []).length === 0 ? <span className="text-muted small">No lines.</span> : (
                <Table responsive bordered hover className="align-middle mb-0"><thead className="bg-light-subtle"><tr className="text-muted" style={{ fontSize: '0.76rem' }}><th>Description</th><th>Qty</th><th>Sub Rate</th><th>Client Rate</th><th>Margin</th><th>Amount</th></tr></thead>
                  <tbody>{detail.boq_lines.map((l) => <tr key={l.id}><td className="small">{l.description || l.boq_line || '—'}</td><td>{l.quantity ?? '—'}</td><td className="small">{l.sub_rate != null ? formatAmount(l.sub_rate) : '—'}</td><td className="small">{l.client_rate != null ? formatAmount(l.client_rate) : '—'}</td><td className={`small ${Number(l.margin) < 0 ? 'text-danger' : 'text-success'}`}>{l.margin != null ? formatAmount(l.margin) : '—'}</td><td>{l.amount != null ? formatAmount(l.amount) : '—'}</td></tr>)}</tbody>
                </Table>
              )}
            </CardBody></Card>
          </>
        )}
      </Col>
      <CreatePackageModal show={createModal.open} onHide={createModal.hide} companyId={companyId} projectOptions={projectOptions} onSaved={(id) => load(id)} />
      <PackageLineModal show={lineModal.open} onHide={lineModal.hide} packageId={detail?.id} project={detail?.project_code} onSaved={() => loadDetail(selectedId)} />
    </Row>
  )
}

const CreatePackageModal = ({ show, onHide, companyId, projectOptions, onSaved }) => {
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)
  useEffect(() => { if (show) setForm({ execution_mode: 'subcontract', is_back_to_back: false }) }, [show])
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))
  const num = (v) => (v === '' || v == null ? null : Number(v))
  const submit = async (e) => {
    e.preventDefault()
    if (!form.project || !form.title || !form.subcontractor || !form.package_value) { showToast('Project, title, subcontractor and value are required.', 'warning'); return }
    setSubmitting(true)
    try {
      const created = await subcontractPackageApi.create({ company: companyId, project: form.project, execution_mode: form.execution_mode, subcontractor: form.subcontractor, title: form.title, package_value: Number(form.package_value), retention_pct: num(form.retention_pct), advance_pct: num(form.advance_pct), advance_recovery_pct: num(form.advance_recovery_pct), is_back_to_back: !!form.is_back_to_back })
      showToast('Package created.', 'success'); onSaved((created?.data || created)?.id); onHide()
    } catch (err) { showToast(err.message || 'Failed to create package.', 'danger') } finally { setSubmitting(false) }
  }
  return (
    <Modal show={show} onHide={onHide} centered size="lg" backdrop="static">
      <Modal.Header closeButton><Modal.Title className="fs-16 fw-semibold text-primary">New Subcontract Package</Modal.Title></Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <Row className="g-3">
            <Col md={6}><Form.Label>Project <span className="text-danger">*</span></Form.Label><UniversalSearchableDropdown options={projectOptions} value={form.project || ''} onChange={(e) => set('project', e.target.value)} placeholder="Select project" showIcon={false} /></Col>
            <Col md={6}><Form.Label>Title <span className="text-danger">*</span></Form.Label><Form.Control value={form.title || ''} onChange={(e) => set('title', e.target.value)} /></Col>
            <Col md={6}><LookupSelect label="Subcontractor" required fetcher={companyId ? () => lookupApi.subcontractors(companyId) : null} fetchKey={`sc-${companyId}-${show}`} value={form.subcontractor} onChange={(v) => set('subcontractor', v)} placeholder="Select subcontractor" /></Col>
            <Col md={3}><Form.Label>Package Value <span className="text-danger">*</span></Form.Label><Form.Control type="number" step="0.001" value={form.package_value || ''} onChange={(e) => set('package_value', e.target.value)} /></Col>
            <Col md={3}><Form.Label>Execution Mode</Form.Label><Form.Select value={form.execution_mode} onChange={(e) => set('execution_mode', e.target.value)}><option value="subcontract">Subcontract</option><option value="self">Self-execution</option></Form.Select></Col>
            <Col md={4}><Form.Label>Retention %</Form.Label><Form.Control type="number" step="0.01" value={form.retention_pct || ''} onChange={(e) => set('retention_pct', e.target.value)} /></Col>
            <Col md={4}><Form.Label>Advance %</Form.Label><Form.Control type="number" step="0.01" value={form.advance_pct || ''} onChange={(e) => set('advance_pct', e.target.value)} /></Col>
            <Col md={4}><Form.Label>Adv. Recovery %</Form.Label><Form.Control type="number" step="0.01" value={form.advance_recovery_pct || ''} onChange={(e) => set('advance_recovery_pct', e.target.value)} /></Col>
            <Col md={12}><Form.Check label="Back-to-back package" checked={!!form.is_back_to_back} onChange={(e) => set('is_back_to_back', e.target.checked)} /></Col>
          </Row>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2"><Button variant="light" onClick={onHide} disabled={submitting}>Cancel</Button><Button variant="primary" type="submit" disabled={submitting}>{submitting ? 'Saving…' : 'Create'}</Button></Modal.Footer>
      </Form>
    </Modal>
  )
}

const PackageLineModal = ({ show, onHide, packageId, project, onSaved }) => {
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)
  useEffect(() => { if (show) setForm({}) }, [show])
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))
  const submit = async (e) => {
    e.preventDefault()
    if (!form.description) { showToast('Description is required.', 'warning'); return }
    setSubmitting(true)
    try { await subcontractPackageApi.addLine(packageId, { boq_line: form.boq_line || null, description: form.description, quantity: form.quantity ? Number(form.quantity) : null, sub_rate: form.sub_rate ? Number(form.sub_rate) : null, client_rate: form.client_rate ? Number(form.client_rate) : null, amount: form.amount ? Number(form.amount) : null, unit: form.unit || '' }); showToast('Line added.', 'success'); onSaved(); onHide() }
    catch (err) { showToast(err.message || 'Failed to add line.', 'danger') } finally { setSubmitting(false) }
  }
  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton><Modal.Title className="fs-16 fw-semibold text-primary">Add Package BOQ Line</Modal.Title></Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <Row className="g-3">
            <Col md={12}><Form.Label>Description <span className="text-danger">*</span></Form.Label><Form.Control value={form.description || ''} onChange={(e) => set('description', e.target.value)} /></Col>
            <Col md={12}><LookupSelect label="Link BOQ Line (optional)" fetcher={project ? () => lookupApi.boqLines(project) : null} fetchKey={`boq-${project}-${show}`} value={form.boq_line} onChange={(v) => set('boq_line', v)} placeholder="Select BOQ line" disabledHint="No project on package" /></Col>
            <Col md={4}><Form.Label>Quantity</Form.Label><Form.Control type="number" step="0.001" value={form.quantity || ''} onChange={(e) => set('quantity', e.target.value)} /></Col>
            <Col md={4}><Form.Label>Unit</Form.Label><Form.Control value={form.unit || ''} onChange={(e) => set('unit', e.target.value)} /></Col>
            <Col md={4}><Form.Label>Amount</Form.Label><Form.Control type="number" step="0.001" value={form.amount || ''} onChange={(e) => set('amount', e.target.value)} /></Col>
            <Col md={6}><Form.Label>Sub Rate</Form.Label><Form.Control type="number" step="0.001" value={form.sub_rate || ''} onChange={(e) => set('sub_rate', e.target.value)} /></Col>
            <Col md={6}><Form.Label>Client Rate</Form.Label><Form.Control type="number" step="0.001" value={form.client_rate || ''} onChange={(e) => set('client_rate', e.target.value)} /></Col>
          </Row>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2"><Button variant="light" onClick={onHide} disabled={submitting}>Cancel</Button><Button variant="primary" type="submit" disabled={submitting}>{submitting ? 'Saving…' : 'Add Line'}</Button></Modal.Footer>
      </Form>
    </Modal>
  )
}

const WorkOrdersView = ({ companyId, projectOptions, can }) => {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(false)
  const [acting, setActing] = useState(false)
  const createModal = useModal()
  const load = useCallback(async () => { setLoading(true); try { const d = await workOrderApi.list({ company_id: companyId }); setRows(d?.results || []) } catch (err) { showToast(err.message, 'danger') } finally { setLoading(false) } }, [companyId])
  useEffect(() => { load() }, [load])
  const act = async (fn, msg) => { setActing(true); try { await fn(); showToast(msg, 'success'); load() } catch (err) { showToast(err.message || 'Action failed.', 'danger') } finally { setActing(false) } }
  return (
    <>
      <div className="d-flex align-items-center justify-content-between mb-2"><h6 className="mb-0 fw-semibold">Work Orders</h6>{can.create && <AppButton variant="primary" size="sm" icon="solar:add-circle-broken" onClick={createModal.show}>New WO</AppButton>}</div>
      {loading ? <div className="text-center py-4 text-muted"><Spinner animation="border" size="sm" /></div> : rows.length === 0 ? <InfoAlert variant="info" className="mb-0">No work orders yet.</InfoAlert> : (
        <Table responsive bordered hover className="align-middle mb-0"><thead className="bg-light-subtle"><tr className="text-muted" style={{ fontSize: '0.76rem' }}><th>WO No</th><th>Issued To</th><th>Value</th><th>Start</th><th>Due</th><th>Status</th><th className="text-end">Actions</th></tr></thead>
          <tbody>{rows.map((w) => (
            <tr key={w.id}><td className="font-monospace small">{w.wo_no}</td><td className="small text-capitalize">{(w.issued_to_type || '').replace(/_/g, ' ')}</td><td>{formatAmount(w.value || 0)}</td><td className="small">{w.start_date ? formatDate(w.start_date) : '—'}</td><td className="small">{w.due_date ? formatDate(w.due_date) : '—'}</td><td><StatusBadge value={w.status} status_display={w.status_display} /></td>
              <td className="text-end"><div className="d-flex gap-1 justify-content-end">{w.status === 'draft' && can.update && <AppButton variant="soft-success" size="sm" icon="solar:plain-broken" loading={acting} onClick={() => act(() => workOrderApi.issue(w.id), 'Work order issued.')} title="Issue" />}{w.status === 'draft' && can.delete && <AppButton variant="soft-danger" size="sm" icon="solar:trash-bin-trash-broken" loading={acting} onClick={() => act(() => workOrderApi.remove(w.id), 'Work order deleted.')} title="Delete" />}</div></td>
            </tr>
          ))}</tbody>
        </Table>
      )}
      <CreateWorkOrderModal show={createModal.open} onHide={createModal.hide} companyId={companyId} projectOptions={projectOptions} onSaved={load} />
    </>
  )
}

const CreateWorkOrderModal = ({ show, onHide, companyId, projectOptions, onSaved }) => {
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)
  useEffect(() => { if (show) setForm({ issued_to_type: 'subcontractor' }) }, [show])
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))
  const submit = async (e) => {
    e.preventDefault()
    if (!form.project || !form.value) { showToast('Project and value are required.', 'warning'); return }
    setSubmitting(true)
    try { await workOrderApi.create({ company: companyId, project: form.project, package: form.package || null, issued_to_type: form.issued_to_type, subcontractor: form.subcontractor || null, team: form.team || null, scope_description: form.scope_description || '', schedule_task: form.schedule_task || null, start_date: form.start_date || null, due_date: form.due_date || null, value: Number(form.value) }); showToast('Work order created.', 'success'); onSaved(); onHide() }
    catch (err) { showToast(err.message || 'Failed to create work order.', 'danger') } finally { setSubmitting(false) }
  }
  return (
    <Modal show={show} onHide={onHide} centered size="lg" backdrop="static">
      <Modal.Header closeButton><Modal.Title className="fs-16 fw-semibold text-primary">New Work Order</Modal.Title></Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <Row className="g-3">
            <Col md={6}><Form.Label>Project <span className="text-danger">*</span></Form.Label><UniversalSearchableDropdown options={projectOptions} value={form.project || ''} onChange={(e) => set('project', e.target.value)} placeholder="Select project" showIcon={false} /></Col>
            <Col md={3}><Form.Label>Value <span className="text-danger">*</span></Form.Label><Form.Control type="number" step="0.001" value={form.value || ''} onChange={(e) => set('value', e.target.value)} /></Col>
            <Col md={3}><Form.Label>Issued To</Form.Label><Form.Select value={form.issued_to_type} onChange={(e) => set('issued_to_type', e.target.value)}><option value="subcontractor">Subcontractor</option><option value="own_team">Own Team</option></Form.Select></Col>
            <Col md={6}><Form.Label>Package</Form.Label><Form.Control value={form.package || ''} onChange={(e) => set('package', e.target.value)} placeholder="package id (optional)" /></Col>
            <Col md={6}>{form.issued_to_type === 'own_team'
              ? <><Form.Label>Team</Form.Label><Form.Control value={form.team || ''} onChange={(e) => set('team', e.target.value)} placeholder="team id" /></>
              : <LookupSelect label="Subcontractor" fetcher={companyId ? () => lookupApi.subcontractors(companyId) : null} fetchKey={`sc-${companyId}-${show}-${form.issued_to_type}`} value={form.subcontractor} onChange={(v) => set('subcontractor', v)} placeholder="Select subcontractor" />}
            </Col>
            <Col md={6}><Form.Label>Start Date</Form.Label><Form.Control type="date" value={form.start_date || ''} onChange={(e) => set('start_date', e.target.value)} /></Col>
            <Col md={6}><Form.Label>Due Date</Form.Label><Form.Control type="date" value={form.due_date || ''} onChange={(e) => set('due_date', e.target.value)} /></Col>
            <Col md={12}><Form.Label>Scope Description</Form.Label><Form.Control as="textarea" rows={2} value={form.scope_description || ''} onChange={(e) => set('scope_description', e.target.value)} /></Col>
          </Row>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2"><Button variant="light" onClick={onHide} disabled={submitting}>Cancel</Button><Button variant="primary" type="submit" disabled={submitting}>{submitting ? 'Saving…' : 'Create'}</Button></Modal.Footer>
      </Form>
    </Modal>
  )
}

const MaterialView = ({ companyId, can }) => {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(false)
  const createModal = useModal()
  const load = useCallback(async () => { setLoading(true); try { const d = await materialToScApi.list({ company_id: companyId }); setRows(d?.results || []) } catch (err) { showToast(err.message, 'danger') } finally { setLoading(false) } }, [companyId])
  useEffect(() => { load() }, [load])
  const remove = async (r) => { try { await materialToScApi.remove(r.id); showToast('Record deleted.', 'success'); load() } catch (err) { showToast(err.message, 'danger') } }
  return (
    <>
      <div className="d-flex align-items-center justify-content-between mb-2"><h6 className="mb-0 fw-semibold">Material Issued to Subcontractor</h6>{can.create && <AppButton variant="primary" size="sm" icon="solar:add-circle-broken" onClick={createModal.show}>New</AppButton>}</div>
      {loading ? <div className="text-center py-4 text-muted"><Spinner animation="border" size="sm" /></div> : rows.length === 0 ? <InfoAlert variant="info" className="mb-0">No material issues yet.</InfoAlert> : (
        <Table responsive bordered hover className="align-middle mb-0"><thead className="bg-light-subtle"><tr className="text-muted" style={{ fontSize: '0.76rem' }}><th>Item</th><th>Issued Qty</th><th>Issue Value</th><th>Recovered</th><th>Outstanding</th><th>Date</th>{can.delete && <th />}</tr></thead>
          <tbody>{rows.map((r) => <tr key={r.id}><td className="small">{r.item_ref || r.material_issue_ref || '—'}</td><td>{r.issued_qty ?? '—'}</td><td>{formatAmount(r.issue_value || 0)}</td><td>{formatAmount(r.recovered_value || 0)}</td><td className="text-warning">{formatAmount(r.outstanding_recovery || 0)}</td><td className="small">{r.issue_date ? formatDate(r.issue_date) : '—'}</td>{can.delete && <td className="text-end"><AppButton variant="soft-danger" size="sm" icon="solar:trash-bin-trash-broken" onClick={() => remove(r)} /></td>}</tr>)}</tbody>
        </Table>
      )}
      <CreateMaterialModal show={createModal.open} onHide={createModal.hide} companyId={companyId} onSaved={load} />
    </>
  )
}

const CreateMaterialModal = ({ show, onHide, companyId, onSaved }) => {
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)
  useEffect(() => { if (show) setForm({ issue_date: new Date().toISOString().slice(0, 10) }) }, [show])
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))
  const submit = async (e) => {
    e.preventDefault()
    if (!form.package || !form.issue_value) { showToast('Package and issue value are required.', 'warning'); return }
    setSubmitting(true)
    try { await materialToScApi.create({ company: companyId, package: form.package, work_order: form.work_order || null, subcontractor: form.subcontractor || null, material_issue_ref: form.material_issue_ref || null, item_ref: form.item_ref || null, issued_qty: form.issued_qty ? Number(form.issued_qty) : null, issue_value: Number(form.issue_value), issue_date: form.issue_date || null }); showToast('Material issue recorded.', 'success'); onSaved(); onHide() }
    catch (err) { showToast(err.message || 'Failed to record.', 'danger') } finally { setSubmitting(false) }
  }
  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton><Modal.Title className="fs-16 fw-semibold text-primary">Issue Material to Subcontractor</Modal.Title></Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <Row className="g-3">
            <Col md={6}><Form.Label>Package <span className="text-danger">*</span></Form.Label><Form.Control value={form.package || ''} onChange={(e) => set('package', e.target.value)} placeholder="package id" /></Col>
            <Col md={6}><Form.Label>Work Order</Form.Label><Form.Control value={form.work_order || ''} onChange={(e) => set('work_order', e.target.value)} placeholder="work order id (optional)" /></Col>
            <Col md={6}><LookupSelect label="Subcontractor" fetcher={companyId ? () => lookupApi.subcontractors(companyId) : null} fetchKey={`sc-${companyId}-${show}`} value={form.subcontractor} onChange={(v) => set('subcontractor', v)} placeholder="Select subcontractor (optional)" /></Col>
            <Col md={6}><Form.Label>Item Ref</Form.Label><Form.Control value={form.item_ref || ''} onChange={(e) => set('item_ref', e.target.value)} /></Col>
            <Col md={3}><Form.Label>Issued Qty</Form.Label><Form.Control type="number" step="0.001" value={form.issued_qty || ''} onChange={(e) => set('issued_qty', e.target.value)} /></Col>
            <Col md={3}><Form.Label>Issue Value <span className="text-danger">*</span></Form.Label><Form.Control type="number" step="0.001" value={form.issue_value || ''} onChange={(e) => set('issue_value', e.target.value)} /></Col>
            <Col md={6}><Form.Label>Issue Date</Form.Label><Form.Control type="date" value={form.issue_date || ''} onChange={(e) => set('issue_date', e.target.value)} /></Col>
          </Row>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2"><Button variant="light" onClick={onHide} disabled={submitting}>Cancel</Button><Button variant="primary" type="submit" disabled={submitting}>{submitting ? 'Saving…' : 'Record'}</Button></Modal.Footer>
      </Form>
    </Modal>
  )
}

export default SubcontractsTab
