'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Badge, Button, Card, CardBody, Col, Form, Modal, Row, Spinner, Table } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import AppButton from '@/components/ui/AppButton'
import InfoAlert from '@/components/ui/InfoAlert'
import CardTabs from '@/components/ui/CardTabs'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { useModal } from '@/hooks/useModalView'
import { showToast } from '@/utils/toast'
import formatDate from '@/utils/formatDate'
import { signatoryApprovalApi } from '@/utils/erpSignatoryApi'
import StatusBadge from '@/components/planning/StatusBadge'
import EntityLink from '@/components/planning/EntityLink'
import { scopeApi } from './scopeApi'

const DELIVERABLE_TYPES = [
  { value: 'product', label: 'Product' },
  { value: 'document', label: 'Document' },
  { value: 'service', label: 'Service' },
  { value: 'milestone', label: 'Milestone' },
]
const INCLUSION = [
  { value: 'in_scope', label: 'In Scope' },
  { value: 'out_of_scope', label: 'Out of Scope' },
  { value: 'assumption', label: 'Assumption' },
  { value: 'exclusion', label: 'Exclusion' },
]
const CHANGE_TYPES = [
  { value: 'addition', label: 'Addition' },
  { value: 'removal', label: 'Removal' },
  { value: 'modification', label: 'Modification' },
]
const CR_LINE_ACTIONS = [
  { value: 'add', label: 'Add item' },
  { value: 'remove', label: 'Remove item' },
  { value: 'modify', label: 'Modify item' },
]
const SUB_TABS = [
  { eventKey: 'baselines', label: 'Baselines', icon: 'solar:layers-broken' },
  { eventKey: 'crs', label: 'Change Requests', icon: 'solar:refresh-square-broken' },
]
const ALLOW_ALL = { create: true, update: true, delete: true, freeze: true }

const ScopeTab = ({ projectCode, can = ALLOW_ALL }) => {
  const [activeTab, setActiveTab] = useState('baselines')

  // baselines
  const [baselines, setBaselines] = useState([])
  const [selectedId, setSelectedId] = useState(null)
  const [detail, setDetail] = useState(null)
  const [loading, setLoading] = useState(false)
  const [detailLoading, setDetailLoading] = useState(false)
  const [contentTypeId, setContentTypeId] = useState(null)
  const [taskStatus, setTaskStatus] = useState(null)
  const [acting, setActing] = useState(false)

  // modals
  const baselineModal = useModal()
  const [baselineEdit, setBaselineEdit] = useState(false)
  const deliverableModal = useModal()
  const scopeItemModal = useModal()
  const [editingDeliverable, setEditingDeliverable] = useState(null)
  const [editingItem, setEditingItem] = useState(null)

  const loadBaselines = useCallback(async (selectId) => {
    setLoading(true)
    try {
      const data = await scopeApi.listBaselines(projectCode)
      const rows = data?.results || []
      setBaselines(rows)
      const pick = selectId || rows.find((b) => b.is_current)?.id || rows[0]?.id || null
      setSelectedId(pick)
    } catch (err) {
      showToast(err.message || 'Failed to load baselines.', 'danger')
    } finally {
      setLoading(false)
    }
  }, [projectCode])

  const loadDetail = useCallback(async (id) => {
    if (!id) { setDetail(null); return }
    setDetailLoading(true)
    try {
      const data = await scopeApi.getBaseline(id)
      const d = data?.data || data
      setDetail(d)
      if (['submitted', 'approved', 'frozen'].includes(d.status) && contentTypeId) {
        signatoryApprovalApi.getTaskStatus(contentTypeId, id).then(setTaskStatus).catch(() => setTaskStatus(null))
      } else {
        setTaskStatus(null)
      }
    } catch (err) {
      showToast(err.message || 'Failed to load baseline.', 'danger')
    } finally {
      setDetailLoading(false)
    }
  }, [contentTypeId])

  // resolve content type once
  useEffect(() => {
    signatoryApprovalApi.getContentType('ScopeBaseline').then((d) => {
      if (Array.isArray(d) && d.length) setContentTypeId(d[0].id)
    }).catch(() => {})
  }, [])

  useEffect(() => { loadBaselines() }, [loadBaselines])
  useEffect(() => { loadDetail(selectedId) }, [selectedId, loadDetail])

  const isDraft = detail?.status === 'draft'

  const act = async (fn, successMsg) => {
    setActing(true)
    try {
      await fn()
      showToast(successMsg, 'success')
      await loadBaselines(selectedId)
      await loadDetail(selectedId)
    } catch (err) {
      showToast(err.message || 'Action failed.', 'danger')
    } finally {
      setActing(false)
    }
  }

  const deliverables = detail?.deliverables || []
  const scopeItems = detail?.scope_items || []

  // ── render ──
  return (
    <>
      <CardTabs tabs={SUB_TABS} activeKey={activeTab} onSelect={setActiveTab} />
      <div className="pt-3">
        {activeTab === 'baselines' ? (
          <>
            <div className="d-flex flex-wrap align-items-center gap-2 mb-3">
              <span className="text-muted small me-2">Versions:</span>
              {loading ? (
                <Spinner size="sm" animation="border" />
              ) : baselines.length === 0 ? (
                <span className="text-muted small">None yet.</span>
              ) : (
                baselines.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    className={`btn btn-sm ${selectedId === b.id ? 'btn-primary' : 'btn-outline-secondary'} d-inline-flex align-items-center gap-1`}
                    onClick={() => setSelectedId(b.id)}
                  >
                    v{b.version_no}
                    {b.is_current && <IconifyIcon icon="solar:check-circle-bold" className="text-warning" />}
                  </button>
                ))
              )}
              {can.create && (
                <AppButton variant="soft-primary" size="sm" icon="solar:add-circle-broken" className="ms-auto" onClick={() => { setBaselineEdit(false); baselineModal.show() }}>
                  New Baseline
                </AppButton>
              )}
            </div>

            {detailLoading ? (
              <div className="text-center py-5 text-muted"><Spinner animation="border" size="sm" className="me-2" />Loading baseline…</div>
            ) : !detail ? (
              <InfoAlert variant="info">Create the first scope baseline for this project.</InfoAlert>
            ) : (
              <>
                <Card className="border mb-3">
                  <CardBody className="py-2">
                    <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
                      <div className="d-flex align-items-center gap-2">
                        <h6 className="mb-0 fw-semibold">v{detail.version_no} · {detail.title}</h6>
                        <StatusBadge value={detail.status} />
                        {detail.is_current && <Badge bg="warning">Current</Badge>}
                      </div>
                      <div className="d-flex gap-1">
                        {isDraft && can.update && <AppButton variant="soft-secondary" size="sm" icon="solar:pen-2-broken" onClick={() => { setBaselineEdit(true); baselineModal.show() }}>Edit</AppButton>}
                        {isDraft && can.update && <AppButton variant="soft-warning" size="sm" icon="solar:plain-broken" loading={acting} onClick={() => act(() => scopeApi.submitBaseline(detail.id), 'Submitted for approval.')}>Submit</AppButton>}
                        {detail.status === 'approved' && can.freeze && <AppButton variant="soft-success" size="sm" icon="solar:lock-broken" loading={acting} onClick={() => act(() => scopeApi.freezeBaseline(detail.id), 'Baseline frozen.')}>Freeze</AppButton>}
                        {['approved', 'frozen'].includes(detail.status) && !detail.is_current && can.update && <AppButton variant="soft-info" size="sm" icon="solar:check-circle-broken" loading={acting} onClick={() => act(() => scopeApi.setCurrent(detail.id), 'Set as current.')}>Set Current</AppButton>}
                        {isDraft && can.delete && <AppButton variant="soft-danger" size="sm" icon="solar:trash-bin-trash-broken" loading={acting} onClick={() => act(async () => { await scopeApi.removeBaseline(detail.id); setSelectedId(null) }, 'Baseline deleted.')}>Delete</AppButton>}
                      </div>
                    </div>
                    {taskStatus && (
                      <div className="mt-2 d-flex flex-wrap align-items-center gap-2">
                        <span className="text-muted small">Approval:</span>
                        <Badge bg="light" className="text-dark border">{taskStatus.status || '—'}</Badge>
                        <span className="text-muted small">{taskStatus.approved_count ?? 0}/{taskStatus.total_layers ?? 0} layers approved</span>
                        {taskStatus.pending_count ? <Badge bg="warning">{taskStatus.pending_count} pending</Badge> : null}
                        {taskStatus.rejected_count ? <Badge bg="danger">{taskStatus.rejected_count} rejected</Badge> : null}
                      </div>
                    )}
                    {!isDraft && (
                      <InfoAlert variant="warning" className="mb-0 mt-2">This baseline is {detail.status}. Edits are locked — raise a Change Request to alter scope.</InfoAlert>
                    )}
                  </CardBody>
                </Card>

                {/* Deliverables */}
                <Card className="border mb-3">
                  <CardBody>
                    <div className="d-flex justify-content-between align-items-center mb-2">
                      <h6 className="mb-0 fw-semibold d-flex align-items-center gap-2"><IconifyIcon icon="solar:box-broken" className="text-primary" />Deliverables</h6>
                      {isDraft && can.update && <AppButton variant="soft-primary" size="sm" icon="solar:add-circle-broken" onClick={() => { setEditingDeliverable(null); deliverableModal.show() }}>Add</AppButton>}
                    </div>
                    {deliverables.length === 0 ? (
                      <span className="text-muted small">No deliverables.</span>
                    ) : (
                      <Table responsive bordered hover className="align-middle mb-0">
                        <thead className="bg-light-subtle"><tr className="text-muted" style={{ fontSize: '0.78rem' }}><th>Code</th><th>Name</th><th>Type</th><th>Due</th><th>Status</th>{isDraft && <th className="text-end">Actions</th>}</tr></thead>
                        <tbody>
                          {deliverables.map((d) => (
                            <tr key={d.id}>
                              <td className="font-monospace small">{d.code || '—'}</td>
                              <td className="fw-medium">{d.name}</td>
                              <td><Badge bg="light" className="text-dark border text-capitalize">{d.deliverable_type}</Badge></td>
                              <td>{d.due_date ? formatDate(d.due_date) : '—'}</td>
                              <td><StatusBadge value={d.status} /></td>
                              {isDraft && (
                                <td className="text-end">
                                  {can.update && <AppButton variant="soft-secondary" size="sm" icon="solar:pen-2-broken" onClick={() => { setEditingDeliverable(d); deliverableModal.show() }} />}
                                  {can.delete && <AppButton variant="soft-danger" size="sm" icon="solar:trash-bin-trash-broken" className="ms-1" onClick={() => act(() => scopeApi.removeDeliverable(d.id), 'Deliverable removed.')} />}
                                </td>
                              )}
                            </tr>
                          ))}
                        </tbody>
                      </Table>
                    )}
                  </CardBody>
                </Card>

                {/* Scope items */}
                <Card className="border">
                  <CardBody>
                    <div className="d-flex justify-content-between align-items-center mb-2">
                      <h6 className="mb-0 fw-semibold d-flex align-items-center gap-2"><IconifyIcon icon="solar:list-check-broken" className="text-primary" />Scope Items</h6>
                      {isDraft && can.update && <AppButton variant="soft-primary" size="sm" icon="solar:add-circle-broken" onClick={() => { setEditingItem(null); scopeItemModal.show() }}>Add</AppButton>}
                    </div>
                    {scopeItems.length === 0 ? (
                      <span className="text-muted small">No scope items.</span>
                    ) : (
                      <Table responsive bordered hover className="align-middle mb-0">
                        <thead className="bg-light-subtle"><tr className="text-muted" style={{ fontSize: '0.78rem' }}><th>Code</th><th>Name</th><th>Inclusion</th><th>Effort (h)</th>{isDraft && <th className="text-end">Actions</th>}</tr></thead>
                        <tbody>
                          {scopeItems.map((s) => (
                            <tr key={s.id}>
                              <td className="font-monospace small">{s.code || '—'}</td>
                              <td className="fw-medium">{s.name}</td>
                              <td><Badge bg={s.inclusion === 'in_scope' ? 'success' : s.inclusion === 'out_of_scope' || s.inclusion === 'exclusion' ? 'secondary' : 'info'} className="text-capitalize">{String(s.inclusion).replace(/_/g, ' ')}</Badge></td>
                              <td>{s.estimated_effort_hours ?? '—'}</td>
                              {isDraft && (
                                <td className="text-end">
                                  {can.update && <AppButton variant="soft-secondary" size="sm" icon="solar:pen-2-broken" onClick={() => { setEditingItem(s); scopeItemModal.show() }} />}
                                  {can.delete && <AppButton variant="soft-danger" size="sm" icon="solar:trash-bin-trash-broken" className="ms-1" onClick={() => act(() => scopeApi.removeScopeItem(s.id), 'Scope item removed.')} />}
                                </td>
                              )}
                            </tr>
                          ))}
                        </tbody>
                      </Table>
                    )}
                  </CardBody>
                </Card>
              </>
            )}
          </>
        ) : (
          <ChangeRequestsPanel projectCode={projectCode} baselines={baselines} can={can} />
        )}
      </div>

      {/* Baseline create/edit modal */}
      <BaselineModal show={baselineModal.open} onHide={baselineModal.hide} projectCode={projectCode} editRecord={baselineEdit && detail?.status === 'draft' ? detail : null} onSuccess={(saved) => loadBaselines(saved?.id)} />
      <DeliverableModal show={deliverableModal.open} onHide={deliverableModal.hide} baselineId={detail?.id} record={editingDeliverable} onSuccess={() => loadDetail(selectedId)} />
      <ScopeItemModal show={scopeItemModal.open} onHide={scopeItemModal.hide} baselineId={detail?.id} record={editingItem} scopeItems={scopeItems} deliverables={deliverables} onSuccess={() => loadDetail(selectedId)} />
    </>
  )
}

// ── Baseline create/edit ──
const BaselineModal = ({ show, onHide, projectCode, editRecord, onSuccess }) => {
  const isEdit = Boolean(editRecord)
  const [title, setTitle] = useState('')
  const [submitting, setSubmitting] = useState(false)
  useEffect(() => { if (show) setTitle(isEdit ? editRecord.title : '') }, [show, isEdit, editRecord])
  const submit = async (e) => {
    e.preventDefault()
    if (!title.trim()) return showToast('Title is required.', 'danger')
    setSubmitting(true)
    try {
      const res = isEdit ? await scopeApi.updateBaseline(editRecord.id, { title: title.trim() }) : await scopeApi.createBaseline({ project: projectCode, title: title.trim() })
      showToast(`Baseline ${isEdit ? 'updated' : 'created'}.`, 'success')
      onSuccess(res?.data || res); onHide()
    } catch (err) { showToast(err.message || 'Failed to save baseline.', 'danger') } finally { setSubmitting(false) }
  }
  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton><Modal.Title className="fs-16 fw-semibold text-primary">{isEdit ? 'Edit Baseline' : 'Create Scope Baseline'}</Modal.Title></Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <Form.Label>Title <span className="text-danger">*</span></Form.Label>
          <Form.Control value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Scope Baseline v1" autoFocus />
          {!isEdit && <Form.Text muted>Version number is assigned automatically.</Form.Text>}
        </Modal.Body>
        <Modal.Footer className="bg-light py-2">
          <Button variant="light" onClick={onHide} disabled={submitting}>Cancel</Button>
          <Button variant="primary" type="submit" disabled={submitting}>{submitting ? (<><Spinner size="sm" className="me-2" />Saving…</>) : isEdit ? 'Save' : 'Create'}</Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

// ── Deliverable create/edit ──
const DeliverableModal = ({ show, onHide, baselineId, record, onSuccess }) => {
  const isEdit = Boolean(record)
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)
  useEffect(() => {
    if (!show) return
    setForm({ name: record?.name || '', code: record?.code || '', deliverable_type: record?.deliverable_type || 'product', due_date: record?.due_date || '', acceptance_criteria: record?.acceptance_criteria || '', description: record?.description || '' })
  }, [show, record])
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))
  const submit = async (e) => {
    e.preventDefault()
    if (!form.name?.trim()) return showToast('Name is required.', 'danger')
    setSubmitting(true)
    try {
      const body = { name: form.name.trim(), code: form.code || undefined, deliverable_type: form.deliverable_type, due_date: form.due_date || null, acceptance_criteria: form.acceptance_criteria, description: form.description }
      if (isEdit) await scopeApi.updateDeliverable(record.id, body)
      else await scopeApi.createDeliverable({ scope_baseline: baselineId, ...body })
      showToast(`Deliverable ${isEdit ? 'updated' : 'added'}.`, 'success'); onSuccess(); onHide()
    } catch (err) { showToast(err.message || 'Failed to save deliverable.', 'danger') } finally { setSubmitting(false) }
  }
  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton><Modal.Title className="fs-16 fw-semibold text-primary">{isEdit ? 'Edit Deliverable' : 'Add Deliverable'}</Modal.Title></Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <Row className="g-3">
            <Col md={8}><Form.Label>Name <span className="text-danger">*</span></Form.Label><Form.Control value={form.name} onChange={(e) => set('name', e.target.value)} autoFocus /></Col>
            <Col md={4}><Form.Label>Code</Form.Label><Form.Control value={form.code} onChange={(e) => set('code', e.target.value)} placeholder="Optional" /></Col>
            <Col md={6}><UniversalSearchableDropdown options={DELIVERABLE_TYPES} value={form.deliverable_type} label="Type" onChange={(e) => set('deliverable_type', e.target.value)} showIcon={false} hidePlaceholderOption /></Col>
            <Col md={6}><Form.Label>Due Date</Form.Label><Form.Control type="date" value={form.due_date} onChange={(e) => set('due_date', e.target.value)} /></Col>
            <Col md={12}><Form.Label>Acceptance Criteria</Form.Label><Form.Control as="textarea" rows={2} value={form.acceptance_criteria} onChange={(e) => set('acceptance_criteria', e.target.value)} /></Col>
          </Row>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2">
          <Button variant="light" onClick={onHide} disabled={submitting}>Cancel</Button>
          <Button variant="primary" type="submit" disabled={submitting}>{submitting ? (<><Spinner size="sm" className="me-2" />Saving…</>) : isEdit ? 'Save' : 'Add'}</Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

// ── Scope item create/edit ──
const ScopeItemModal = ({ show, onHide, baselineId, record, scopeItems = [], deliverables = [], onSuccess }) => {
  const isEdit = Boolean(record)
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)
  useEffect(() => {
    if (!show) return
    setForm({ name: record?.name || '', code: record?.code || '', inclusion: record?.inclusion || 'in_scope', parent_item: record?.parent_item ? String(record.parent_item) : '', deliverable: record?.deliverable ? String(record.deliverable) : '', estimated_effort_hours: record?.estimated_effort_hours ?? '' })
  }, [show, record])
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))
  const parentOptions = useMemo(() => scopeItems.filter((s) => s.id !== record?.id).map((s) => ({ value: String(s.id), label: s.name })), [scopeItems, record])
  const deliverableOptions = useMemo(() => deliverables.map((d) => ({ value: String(d.id), label: d.name })), [deliverables])
  const submit = async (e) => {
    e.preventDefault()
    if (!form.name?.trim()) return showToast('Name is required.', 'danger')
    setSubmitting(true)
    try {
      const body = { name: form.name.trim(), code: form.code || undefined, inclusion: form.inclusion, parent_item: form.parent_item || null, deliverable: form.deliverable || null, estimated_effort_hours: form.estimated_effort_hours === '' ? null : Number(form.estimated_effort_hours) }
      if (isEdit) await scopeApi.updateScopeItem(record.id, body)
      else await scopeApi.createScopeItem({ scope_baseline: baselineId, ...body })
      showToast(`Scope item ${isEdit ? 'updated' : 'added'}.`, 'success'); onSuccess(); onHide()
    } catch (err) { showToast(err.message || 'Failed to save scope item.', 'danger') } finally { setSubmitting(false) }
  }
  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton><Modal.Title className="fs-16 fw-semibold text-primary">{isEdit ? 'Edit Scope Item' : 'Add Scope Item'}</Modal.Title></Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <Row className="g-3">
            <Col md={8}><Form.Label>Name <span className="text-danger">*</span></Form.Label><Form.Control value={form.name} onChange={(e) => set('name', e.target.value)} autoFocus /></Col>
            <Col md={4}><Form.Label>Code</Form.Label><Form.Control value={form.code} onChange={(e) => set('code', e.target.value)} placeholder="Optional" /></Col>
            <Col md={6}><UniversalSearchableDropdown options={INCLUSION} value={form.inclusion} label="Inclusion" onChange={(e) => set('inclusion', e.target.value)} showIcon={false} hidePlaceholderOption /></Col>
            <Col md={6}><Form.Label>Estimated Effort (h)</Form.Label><Form.Control type="number" value={form.estimated_effort_hours} onChange={(e) => set('estimated_effort_hours', e.target.value)} /></Col>
            <Col md={6}><UniversalSearchableDropdown options={parentOptions} value={form.parent_item} label="Parent Item" onChange={(e) => set('parent_item', e.target.value)} placeholder="None (top-level)" showIcon={false} /></Col>
            <Col md={6}><UniversalSearchableDropdown options={deliverableOptions} value={form.deliverable} label="Linked Deliverable" onChange={(e) => set('deliverable', e.target.value)} placeholder="None" showIcon={false} /></Col>
          </Row>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2">
          <Button variant="light" onClick={onHide} disabled={submitting}>Cancel</Button>
          <Button variant="primary" type="submit" disabled={submitting}>{submitting ? (<><Spinner size="sm" className="me-2" />Saving…</>) : isEdit ? 'Save' : 'Add'}</Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

// ── Change Requests panel ──
const ChangeRequestsPanel = ({ projectCode, baselines, can }) => {
  const [crs, setCrs] = useState([])
  const [loading, setLoading] = useState(false)
  const [selected, setSelected] = useState(null)
  const [detail, setDetail] = useState(null)
  const crModal = useModal()
  const lineModal = useModal()
  const [acting, setActing] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const data = await scopeApi.listCRs(projectCode)
      setCrs(data?.results || [])
    } catch (err) { showToast(err.message || 'Failed to load change requests.', 'danger') } finally { setLoading(false) }
  }, [projectCode])
  useEffect(() => { load() }, [load])

  const openCR = async (cr) => {
    setSelected(cr)
    try { const d = await scopeApi.getCR(cr.id); setDetail(d?.data || d) } catch (err) { showToast(err.message, 'danger') }
  }
  const submitCR = async () => {
    setActing(true)
    try { await scopeApi.submitCR(detail.id); showToast('Change request submitted.', 'success'); await load(); openCR(detail) } catch (err) { showToast(err.message || 'Submit failed.', 'danger') } finally { setActing(false) }
  }

  const currentBaseline = baselines.find((b) => b.is_current)

  return (
    <Row>
      <Col lg={detail ? 6 : 12}>
        <div className="d-flex justify-content-between align-items-center mb-2">
          <span className="text-muted small">Change requests for this project</span>
          {can.create && <AppButton variant="soft-primary" size="sm" icon="solar:add-circle-broken" disabled={!currentBaseline} onClick={() => crModal.show()}>New CR</AppButton>}
        </div>
        {!currentBaseline && <InfoAlert variant="info">Freeze a baseline before raising change requests.</InfoAlert>}
        {loading ? (
          <div className="text-muted small"><Spinner size="sm" animation="border" className="me-2" />Loading…</div>
        ) : crs.length === 0 ? (
          <span className="text-muted small">No change requests.</span>
        ) : (
          <Table responsive bordered hover className="align-middle mb-0">
            <thead className="bg-light-subtle"><tr className="text-muted" style={{ fontSize: '0.78rem' }}><th>CR</th><th>Type</th><th>Impact (days/cost)</th><th>Status</th></tr></thead>
            <tbody>
              {crs.map((cr) => (
                <tr key={cr.id} role="button" onClick={() => openCR(cr)} className={selected?.id === cr.id ? 'table-active' : ''}>
                  <td className="font-monospace small">{cr.cr_number || '—'}</td>
                  <td className="text-capitalize">{cr.change_type}</td>
                  <td>{cr.impact_schedule_days ?? 0}d / {cr.impact_cost ?? 0}</td>
                  <td><StatusBadge value={cr.status} /></td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Col>

      {detail && (
        <Col lg={6}>
          <Card className="border">
            <CardBody>
              <div className="d-flex justify-content-between align-items-center mb-2">
                <h6 className="mb-0 fw-semibold">{detail.cr_number} · {detail.title}</h6>
                <StatusBadge value={detail.status} />
              </div>
              {detail.resulting_baseline && (
                <div className="mb-2 small">Resulting baseline: <EntityLink type="scope_baseline" id={detail.resulting_baseline} projectCode={projectCode} label="view" /></div>
              )}
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="fw-semibold small">Change Lines</span>
                {detail.status === 'draft' && can.update && <AppButton variant="soft-primary" size="sm" icon="solar:add-circle-broken" onClick={() => lineModal.show()}>Add Line</AppButton>}
              </div>
              {(detail.lines || []).length === 0 ? (
                <span className="text-muted small">No change lines yet.</span>
              ) : (
                <Table responsive bordered className="align-middle mb-2">
                  <thead className="bg-light-subtle"><tr className="text-muted" style={{ fontSize: '0.78rem' }}><th>Action</th><th>Target</th><th>Applied</th></tr></thead>
                  <tbody>
                    {detail.lines.map((l) => (
                      <tr key={l.id}>
                        <td className="text-capitalize">{l.action}</td>
                        <td className="small">{l.target_scope_item || (l.proposed_payload?.name) || '—'}</td>
                        <td>{l.applied ? <Badge bg="success">Applied</Badge> : <Badge bg="secondary">Pending</Badge>}</td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              )}
              {detail.status === 'draft' && can.update && (
                <AppButton variant="warning" size="sm" icon="solar:plain-broken" loading={acting} disabled={(detail.lines || []).length === 0} onClick={submitCR}>Submit CR</AppButton>
              )}
            </CardBody>
          </Card>
        </Col>
      )}

      <CRModal show={crModal.open} onHide={crModal.hide} projectCode={projectCode} baseline={currentBaseline} onSuccess={load} />
      <AddLineModal show={lineModal.open} onHide={lineModal.hide} crId={detail?.id} onSuccess={() => openCR(detail)} />
    </Row>
  )
}

const CRModal = ({ show, onHide, projectCode, baseline, onSuccess }) => {
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)
  useEffect(() => { if (show) setForm({ title: '', change_type: 'modification', impact_schedule_days: '', impact_cost: '', description: '', justification: '' }) }, [show])
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))
  const submit = async (e) => {
    e.preventDefault()
    if (!form.title?.trim()) return showToast('Title is required.', 'danger')
    setSubmitting(true)
    try {
      await scopeApi.createCR({
        project: projectCode, scope_baseline: baseline?.id, title: form.title.trim(), change_type: form.change_type,
        impact_schedule_days: form.impact_schedule_days === '' ? null : Number(form.impact_schedule_days),
        impact_cost: form.impact_cost === '' ? null : Number(form.impact_cost),
        description: form.description, justification: form.justification,
      })
      showToast('Change request created.', 'success'); onSuccess(); onHide()
    } catch (err) { showToast(err.message || 'Failed to create CR.', 'danger') } finally { setSubmitting(false) }
  }
  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton><Modal.Title className="fs-16 fw-semibold text-primary">Create Change Request</Modal.Title></Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <Row className="g-3">
            <Col md={8}><Form.Label>Title <span className="text-danger">*</span></Form.Label><Form.Control value={form.title} onChange={(e) => set('title', e.target.value)} autoFocus /></Col>
            <Col md={4}><UniversalSearchableDropdown options={CHANGE_TYPES} value={form.change_type} label="Type" onChange={(e) => set('change_type', e.target.value)} showIcon={false} hidePlaceholderOption /></Col>
            <Col md={6}><Form.Label>Impact (schedule days)</Form.Label><Form.Control type="number" value={form.impact_schedule_days} onChange={(e) => set('impact_schedule_days', e.target.value)} /></Col>
            <Col md={6}><Form.Label>Impact (cost)</Form.Label><Form.Control type="number" value={form.impact_cost} onChange={(e) => set('impact_cost', e.target.value)} /></Col>
            <Col md={12}><Form.Label>Description</Form.Label><Form.Control as="textarea" rows={2} value={form.description} onChange={(e) => set('description', e.target.value)} /></Col>
          </Row>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2">
          <Button variant="light" onClick={onHide} disabled={submitting}>Cancel</Button>
          <Button variant="primary" type="submit" disabled={submitting}>{submitting ? (<><Spinner size="sm" className="me-2" />Saving…</>) : 'Create'}</Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

const AddLineModal = ({ show, onHide, crId, onSuccess }) => {
  const [action, setAction] = useState('add')
  const [name, setName] = useState('')
  const [inclusion, setInclusion] = useState('in_scope')
  const [target, setTarget] = useState('')
  const [submitting, setSubmitting] = useState(false)
  useEffect(() => { if (show) { setAction('add'); setName(''); setInclusion('in_scope'); setTarget('') } }, [show])
  const submit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const body = { action }
      if (action === 'add') body.proposed_payload = { name: name.trim(), inclusion }
      else { body.target_scope_item = target || null; if (action === 'modify') body.proposed_payload = { name: name.trim() } }
      await scopeApi.addCRLine(crId, body)
      showToast('Change line added.', 'success'); onSuccess(); onHide()
    } catch (err) { showToast(err.message || 'Failed to add line.', 'danger') } finally { setSubmitting(false) }
  }
  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton><Modal.Title className="fs-16 fw-semibold text-primary">Add Change Line</Modal.Title></Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <div className="mb-3"><UniversalSearchableDropdown options={CR_LINE_ACTIONS} value={action} label="Action" onChange={(e) => setAction(e.target.value)} showIcon={false} hidePlaceholderOption /></div>
          {action !== 'remove' && (
            <div className="mb-3"><Form.Label>Item Name</Form.Label><Form.Control value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Pedestrian walkway" /></div>
          )}
          {action === 'add' && (
            <div className="mb-3"><UniversalSearchableDropdown options={INCLUSION} value={inclusion} label="Inclusion" onChange={(e) => setInclusion(e.target.value)} showIcon={false} hidePlaceholderOption /></div>
          )}
          {action !== 'add' && (
            <div className="mb-1"><Form.Label>Target Scope Item ID</Form.Label><Form.Control value={target} onChange={(e) => setTarget(e.target.value)} placeholder="Existing scope item id" /></div>
          )}
        </Modal.Body>
        <Modal.Footer className="bg-light py-2">
          <Button variant="light" onClick={onHide} disabled={submitting}>Cancel</Button>
          <Button variant="primary" type="submit" disabled={submitting}>{submitting ? (<><Spinner size="sm" className="me-2" />Adding…</>) : 'Add Line'}</Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default ScopeTab
