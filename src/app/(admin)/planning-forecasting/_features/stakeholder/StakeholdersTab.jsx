'use client'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'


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
import StatusBadge from '@/components/planning/StatusBadge'
import { stakeholderApi, meetingApi, actionItemApi, decisionApi, escalationApi } from './stakeholderApi'

import useModulePermissions from '@/hooks/useModulePermissions'
import AccessDeniedView from '@/components/guards/AccessDeniedView'

const KIND = [{ value: 'internal', label: 'Internal' }, { value: 'external', label: 'External' }]
const ROLE = ['sponsor', 'client', 'end_user', 'regulator', 'supplier', 'team', 'pmo', 'executive', 'other'].map((v) => ({ value: v, label: v.replace(/_/g, ' ') }))
const LMH = [{ value: 'low', label: 'Low' }, { value: 'medium', label: 'Medium' }, { value: 'high', label: 'High' }]
const ENGAGEMENT = ['unaware', 'resistant', 'neutral', 'supportive', 'leading'].map((v) => ({ value: v, label: v[0].toUpperCase() + v.slice(1) }))
const SENTIMENT = ['positive', 'neutral', 'negative'].map((v) => ({ value: v, label: v[0].toUpperCase() + v.slice(1) }))
const MEETING_TYPE = ['kickoff', 'status', 'review', 'steering', 'retrospective', 'adhoc'].map((v) => ({ value: v, label: v[0].toUpperCase() + v.slice(1) }))
const MEETING_STATUS = ['scheduled', 'held', 'cancelled'].map((v) => ({ value: v, label: v[0].toUpperCase() + v.slice(1) }))
const DECISION_TYPE = ['scope', 'schedule', 'budget', 'resource', 'risk', 'technical', 'other'].map((v) => ({ value: v, label: v[0].toUpperCase() + v.slice(1) }))
const SEVERITY = ['low', 'medium', 'high', 'critical'].map((v) => ({ value: v, label: v[0].toUpperCase() + v.slice(1) }))
const SUB_TABS = [
  { eventKey: 'register', label: 'Register & Matrix', icon: 'solar:users-group-two-rounded-broken' },
  { eventKey: 'meetings', label: 'Meetings', icon: 'solar:videocamera-broken' },
  { eventKey: 'decisions', label: 'Decisions', icon: 'solar:gavel-broken' },
  { eventKey: 'escalations', label: 'Escalations', icon: 'solar:siren-broken' },
]
const StakeholdersTab = ({ projectCode, companyId }) => {
  const { loading: permissionsLoading, can } = useModulePermissions('stakeholder-management', [
    'view',
    'create',
    'update',
    'delete',
    'audit-view',
    'audit-view-model',
  ])

  const [activeTab, setActiveTab] = useState('register')

  if (permissionsLoading) return <div className="text-center py-5 text-muted"><Spinner animation="border" size="sm" className="me-2" />Checking permissions…</div>
  if (!can?.view) return <AccessDeniedView tabName="Stakeholder" />
  return (
    <Card className="border">
      <CardTabs tabs={SUB_TABS} activeKey={activeTab} onSelect={setActiveTab} />
      <CardBody>
        {activeTab === 'register' && <RegisterView projectCode={projectCode} companyId={companyId} can={can} />}
        {activeTab === 'meetings' && <MeetingsView projectCode={projectCode} companyId={companyId} can={can} />}
        {activeTab === 'decisions' && <DecisionsView projectCode={projectCode} companyId={companyId} can={can} />}
        {activeTab === 'escalations' && <EscalationsView projectCode={projectCode} companyId={companyId} can={can} />}
      </CardBody>
    </Card>
  )
}

// ── Register + power/interest grid ──
const QUAD_LABEL = { manage_closely: 'Manage Closely', keep_satisfied: 'Keep Satisfied', keep_informed: 'Keep Informed', monitor: 'Monitor' }
const RegisterView = ({ projectCode, companyId, can }) => {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(false)
  const [selected, setSelected] = useState(null)
  const modal = useModal()
  const load = useCallback(async () => { setLoading(true); try { const d = await stakeholderApi.list(companyId, projectCode); setRows(d?.results || []) } catch (err) { showToast(err.message, 'danger') } finally { setLoading(false) } }, [companyId, projectCode])
  useEffect(() => { load() }, [load])
  const remove = async (r) => { try { await stakeholderApi.remove(r.id); showToast('Removed.', 'success'); load() } catch (err) { showToast(err.message, 'danger') } }

  // 3x3 grid: rows = influence high→low, cols = interest low→high
  const grid = useMemo(() => {
    const order = { high: 2, medium: 1, low: 0 }
    const cells = {}
    rows.forEach((s) => {
      const key = `${order[s.influence] ?? 0}-${order[s.interest] ?? 0}`
      ;(cells[key] = cells[key] || []).push(s)
    })
    return cells
  }, [rows])

  return (
    <>
      <div className="d-flex justify-content-end mb-2">{can.create && <AppButton variant="primary" size="sm" icon="solar:add-circle-broken" onClick={() => { setSelected(null); modal.show() }}>New Stakeholder</AppButton>}</div>
      <Row className="g-3">
        <Col lg={7}>
          {loading ? <div className="text-center py-4 text-muted"><Spinner animation="border" size="sm" /></div> : rows.length === 0 ? <InfoAlert variant="info" className="mb-0">No stakeholders.</InfoAlert> : (
            <Table responsive bordered hover className="align-middle mb-0">
              <thead className="bg-light-subtle"><tr className="text-muted" style={{ fontSize: '0.78rem' }}><th>Name</th><th>Role</th><th>Infl/Int</th><th>Quadrant</th><th>Sentiment</th><th className="text-end">Actions</th></tr></thead>
              <tbody>
                {rows.map((s) => (
                  <tr key={s.id}>
                    <td className="fw-medium">{s.display_name || s.external_name || s.employee_name}</td>
                    <td className="text-capitalize">{(s.role || '').replace(/_/g, ' ')}</td>
                    <td className="text-capitalize">{s.influence}/{s.interest}</td>
                    <td><Badge bg="info">{QUAD_LABEL[s.quadrant] || s.quadrant || '—'}</Badge></td>
                    <td><Badge bg={s.sentiment === 'positive' ? 'success' : s.sentiment === 'negative' ? 'danger' : 'secondary'} className="text-capitalize">{s.sentiment}</Badge></td>
                    <td className="text-end text-nowrap">{can.update && <AppButton variant="soft-secondary" size="sm" icon="solar:pen-2-broken" onClick={() => { setSelected(s); modal.show() }} />}{can.delete && <AppButton variant="soft-danger" size="sm" icon="solar:trash-bin-trash-broken" className="ms-1" onClick={() => remove(s)} />}</td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </Col>
        <Col lg={5}>
          <h6 className="fw-semibold d-flex align-items-center gap-2"><IconifyIcon icon="solar:widget-5-broken" className="text-primary" />Power / Interest grid</h6>
          <div className="d-flex">
            <div className="d-flex flex-column justify-content-around pe-1 text-muted" style={{ fontSize: 10, writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}>Influence →</div>
            <div className="flex-grow-1">
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 4 }}>
                {[2, 1, 0].map((inf) => [0, 1, 2].map((intr) => {
                  const items = grid[`${inf}-${intr}`] || []
                  const isManage = inf === 2 && intr === 2
                  const isMonitor = inf === 0 && intr === 0
                  return (
                    <div key={`${inf}-${intr}`} className={`border rounded p-1 ${isManage ? 'bg-danger-subtle' : isMonitor ? 'bg-light' : 'bg-warning-subtle bg-opacity-25'}`} style={{ minHeight: 70 }}>
                      {items.map((s) => <Badge key={s.id} bg="primary" className="d-block text-truncate mb-1" style={{ fontSize: 9 }}>{s.display_name || s.external_name}</Badge>)}
                    </div>
                  )
                }))}
              </div>
              <div className="text-center text-muted mt-1" style={{ fontSize: 10 }}>Interest →</div>
            </div>
          </div>
        </Col>
      </Row>
      <StakeholderModal show={modal.open} onHide={modal.hide} projectCode={projectCode} companyId={companyId} record={selected} onSuccess={load} />
    </>
  )
}

const StakeholderModal = ({ show, onHide, projectCode, companyId, record, onSuccess }) => {
  const isEdit = Boolean(record)
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)
  useEffect(() => { if (!show) return; setForm({ stakeholder_kind: record?.stakeholder_kind || 'external', external_name: record?.external_name || '', external_org: record?.external_org || '', role: record?.role || 'other', influence: record?.influence || 'medium', interest: record?.interest || 'medium', engagement_current: record?.engagement_current || 'neutral', engagement_desired: record?.engagement_desired || 'supportive', sentiment: record?.sentiment || 'neutral' }) }, [show, record])
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))
  const submit = async (e) => {
    e.preventDefault()
    if (!form.external_name?.trim()) return showToast('Name is required.', 'danger')
    setSubmitting(true)
    try {
      const body = { stakeholder_kind: form.stakeholder_kind, external_name: form.external_name.trim(), external_org: form.external_org, role: form.role, influence: form.influence, interest: form.interest, engagement_current: form.engagement_current, engagement_desired: form.engagement_desired, sentiment: form.sentiment }
      if (isEdit) await stakeholderApi.update(record.id, body); else await stakeholderApi.create({ company: companyId, level: 'project', project: projectCode, ...body })
      showToast(`Stakeholder ${isEdit ? 'updated' : 'created'}.`, 'success'); onSuccess(); onHide()
    } catch (err) { showToast(err.message || 'Failed to save.', 'danger') } finally { setSubmitting(false) }
  }
  return (
    <Modal show={show} onHide={onHide} centered backdrop="static" size="lg">
      <Modal.Header closeButton><Modal.Title className="fs-16 fw-semibold text-primary">{isEdit ? 'Edit Stakeholder' : 'New Stakeholder'}</Modal.Title></Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <Row className="g-3">
            <Col md={8}><Form.Label>Name <span className="text-danger">*</span></Form.Label><Form.Control value={form.external_name ?? ''} onChange={(e) => set('external_name', e.target.value)} autoFocus /></Col>
            <Col md={4}><UniversalSearchableDropdown options={KIND} value={form.stakeholder_kind ?? ''} label="Kind" onChange={(e) => set('stakeholder_kind', e.target.value)} showIcon={false} hidePlaceholderOption /></Col>
            <Col md={6}><Form.Label>Organisation</Form.Label><Form.Control value={form.external_org ?? ''} onChange={(e) => set('external_org', e.target.value)} /></Col>
            <Col md={6}><UniversalSearchableDropdown options={ROLE} value={form.role ?? ''} label="Role" onChange={(e) => set('role', e.target.value)} showIcon={false} hidePlaceholderOption /></Col>
            <Col md={6}><UniversalSearchableDropdown options={LMH} value={form.influence ?? ''} label="Influence" onChange={(e) => set('influence', e.target.value)} showIcon={false} hidePlaceholderOption /></Col>
            <Col md={6}><UniversalSearchableDropdown options={LMH} value={form.interest ?? ''} label="Interest" onChange={(e) => set('interest', e.target.value)} showIcon={false} hidePlaceholderOption /></Col>
            <Col md={4}><UniversalSearchableDropdown options={ENGAGEMENT} value={form.engagement_current ?? ''} label="Engagement (now)" onChange={(e) => set('engagement_current', e.target.value)} showIcon={false} hidePlaceholderOption /></Col>
            <Col md={4}><UniversalSearchableDropdown options={ENGAGEMENT} value={form.engagement_desired ?? ''} label="Engagement (target)" onChange={(e) => set('engagement_desired', e.target.value)} showIcon={false} hidePlaceholderOption /></Col>
            <Col md={4}><UniversalSearchableDropdown options={SENTIMENT} value={form.sentiment ?? ''} label="Sentiment" onChange={(e) => set('sentiment', e.target.value)} showIcon={false} hidePlaceholderOption /></Col>
          </Row>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2"><Button variant="light" onClick={onHide} disabled={submitting}>Cancel</Button><Button variant="primary" type="submit" disabled={submitting}>{submitting ? (<><Spinner size="sm" className="me-2" />Saving…</>) : isEdit ? 'Save' : 'Create'}</Button></Modal.Footer>
      </Form>
    </Modal>
  )
}

// ── Meetings ──
const MeetingsView = ({ projectCode, companyId, can }) => {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(false)
  const [selected, setSelected] = useState(null)
  const modal = useModal()
  const aiModal = useModal()
  const load = useCallback(async () => { setLoading(true); try { const d = await meetingApi.list(companyId, projectCode); setRows(d?.results || []) } catch (err) { showToast(err.message, 'danger') } finally { setLoading(false) } }, [companyId, projectCode])
  useEffect(() => { load() }, [load])
  const remove = async (r) => { try { await meetingApi.remove(r.id); showToast('Meeting removed.', 'success'); load() } catch (err) { showToast(err.message, 'danger') } }
  return (
    <>
      <div className="d-flex justify-content-end mb-2">{can.create && <AppButton variant="primary" size="sm" icon="solar:add-circle-broken" onClick={() => { setSelected(null); modal.show() }}>New Meeting</AppButton>}</div>
      {loading ? <div className="text-center py-4 text-muted"><Spinner animation="border" size="sm" /></div> : rows.length === 0 ? <InfoAlert variant="info" className="mb-0">No meetings.</InfoAlert> : (
        <Table responsive bordered hover className="align-middle mb-0"><thead className="bg-light-subtle"><tr className="text-muted" style={{ fontSize: '0.78rem' }}><th>Title</th><th>Type</th><th>When</th><th>Status</th><th>Actions</th><th className="text-end"></th></tr></thead><tbody>
          {rows.map((m) => (<tr key={m.id}><td className="fw-medium">{m.title}</td><td className="text-capitalize">{m.meeting_type}</td><td className="small">{m.scheduled_at ? formatDate(m.scheduled_at) : '—'}</td><td><StatusBadge value={m.status} /></td><td><Badge bg="light" className="text-dark border">{m.action_item_count ?? 0} items</Badge></td><td className="text-end text-nowrap"><AppButton variant="soft-primary" size="sm" icon="solar:checklist-broken" title="Action items" onClick={() => { setSelected(m); aiModal.show() }} />{can.update && <AppButton variant="soft-secondary" size="sm" icon="solar:pen-2-broken" className="ms-1" onClick={() => { setSelected(m); modal.show() }} />}{can.delete && <AppButton variant="soft-danger" size="sm" icon="solar:trash-bin-trash-broken" className="ms-1" onClick={() => remove(m)} />}</td></tr>))}
        </tbody></Table>
      )}
      <MeetingModal show={modal.open} onHide={modal.hide} projectCode={projectCode} companyId={companyId} record={selected} onSuccess={load} />
      <ActionItemsModal show={aiModal.open} onHide={aiModal.hide} meeting={selected} can={can} />
    </>
  )
}

const MeetingModal = ({ show, onHide, projectCode, companyId, record, onSuccess }) => {
  const isEdit = Boolean(record)
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)
  useEffect(() => { if (!show) return; setForm({ title: record?.title || '', meeting_type: record?.meeting_type || 'status', scheduled_at: record?.scheduled_at ? record.scheduled_at.slice(0, 16) : '', duration_min: record?.duration_min ?? 60, status: record?.status || 'scheduled', agenda: record?.agenda || '', minutes: record?.minutes || '' }) }, [show, record])
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))
  const submit = async (e) => {
    e.preventDefault()
    if (!form.title?.trim()) return showToast('Title is required.', 'danger')
    setSubmitting(true)
    try {
      const body = { title: form.title.trim(), meeting_type: form.meeting_type, scheduled_at: form.scheduled_at || null, duration_min: form.duration_min === '' ? null : Number(form.duration_min), status: form.status, agenda: form.agenda, minutes: form.minutes }
      if (isEdit) await meetingApi.update(record.id, body); else await meetingApi.create({ company: companyId, level: 'project', project: projectCode, ...body })
      showToast(`Meeting ${isEdit ? 'updated' : 'created'}.`, 'success'); onSuccess(); onHide()
    } catch (err) { showToast(err.message || 'Failed to save meeting.', 'danger') } finally { setSubmitting(false) }
  }
  return (
    <Modal show={show} onHide={onHide} centered backdrop="static" size="lg">
      <Modal.Header closeButton><Modal.Title className="fs-16 fw-semibold text-primary">{isEdit ? 'Edit Meeting' : 'New Meeting'}</Modal.Title></Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <Row className="g-3">
            <Col md={8}><Form.Label>Title <span className="text-danger">*</span></Form.Label><Form.Control value={form.title ?? ''} onChange={(e) => set('title', e.target.value)} autoFocus /></Col>
            <Col md={4}><UniversalSearchableDropdown options={MEETING_TYPE} value={form.meeting_type ?? ''} label="Type" onChange={(e) => set('meeting_type', e.target.value)} showIcon={false} hidePlaceholderOption /></Col>
            <Col md={5}><Form.Label>Scheduled at</Form.Label><UniversalDatePicker type="datetime-local" value={form.scheduled_at ?? ''} onChange={(e) => set('scheduled_at', e.target.value)} /></Col>
            <Col md={3}><Form.Label>Duration (min)</Form.Label><Form.Control type="number" value={form.duration_min ?? ''} onChange={(e) => set('duration_min', e.target.value)} /></Col>
            <Col md={4}><UniversalSearchableDropdown options={MEETING_STATUS} value={form.status ?? ''} label="Status" onChange={(e) => set('status', e.target.value)} showIcon={false} hidePlaceholderOption /></Col>
            <Col md={12}><Form.Label>Agenda</Form.Label><Form.Control as="textarea" rows={2} value={form.agenda ?? ''} onChange={(e) => set('agenda', e.target.value)} /></Col>
            <Col md={12}><Form.Label>Minutes</Form.Label><Form.Control as="textarea" rows={2} value={form.minutes ?? ''} onChange={(e) => set('minutes', e.target.value)} /></Col>
          </Row>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2"><Button variant="light" onClick={onHide} disabled={submitting}>Cancel</Button><Button variant="primary" type="submit" disabled={submitting}>{submitting ? (<><Spinner size="sm" className="me-2" />Saving…</>) : isEdit ? 'Save' : 'Create'}</Button></Modal.Footer>
      </Form>
    </Modal>
  )
}

const ActionItemsModal = ({ show, onHide, meeting, can }) => {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState({ description: '', due_date: '' })
  const [adding, setAdding] = useState(false)
  const load = useCallback(async () => { if (!meeting) return; setLoading(true); try { const d = await actionItemApi.list(meeting.id); setRows(d?.results || d || []) } catch (err) { showToast(err.message, 'danger') } finally { setLoading(false) } }, [meeting])
  useEffect(() => { if (show) load() }, [show, load])
  const add = async (e) => { e.preventDefault(); if (!form.description.trim()) return showToast('Describe the action.', 'danger'); setAdding(true); try { await actionItemApi.create({ meeting: meeting.id, description: form.description.trim(), due_date: form.due_date || null, status: 'open' }); showToast('Action item added.', 'success'); setForm({ description: '', due_date: '' }); load() } catch (err) { showToast(err.message, 'danger') } finally { setAdding(false) } }
  const remove = async (r) => { try { await actionItemApi.remove(r.id); showToast('Removed.', 'success'); load() } catch (err) { showToast(err.message, 'danger') } }
  return (
    <Modal show={show} onHide={onHide} centered backdrop="static" size="lg">
      <Modal.Header closeButton><Modal.Title className="fs-16 fw-semibold text-primary">Action Items · {meeting?.title}</Modal.Title></Modal.Header>
      <Modal.Body>
        {loading ? <div className="text-muted small"><Spinner size="sm" animation="border" className="me-2" />Loading…</div> : rows.length === 0 ? <span className="text-muted small">No action items.</span> : (
          <Table responsive bordered className="align-middle mb-3"><thead className="bg-light-subtle"><tr className="text-muted" style={{ fontSize: '0.78rem' }}><th>Description</th><th>Due</th><th>Status</th>{can.update && <th></th>}</tr></thead><tbody>
            {rows.map((r) => (<tr key={r.id}><td>{r.description}</td><td className="small">{r.due_date || '—'}</td><td><StatusBadge value={r.status} /></td>{can.update && <td className="text-end"><AppButton variant="soft-danger" size="sm" icon="solar:trash-bin-trash-broken" onClick={() => remove(r)} /></td>}</tr>))}
          </tbody></Table>
        )}
        {can.create && (
          <Form onSubmit={add} className="border-top pt-3"><Row className="g-2 align-items-end"><Col md={7}><Form.Label>Action</Form.Label><Form.Control value={form.description ?? ''} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} /></Col><Col md={3}><Form.Label>Due</Form.Label><UniversalDatePicker type="date" value={form.due_date ?? ''} onChange={(e) => setForm((f) => ({ ...f, due_date: e.target.value }))} /></Col><Col md={2}><AppButton variant="primary" size="sm" type="submit" icon="solar:add-circle-broken" loading={adding}>Add</AppButton></Col></Row></Form>
        )}
      </Modal.Body>
      <Modal.Footer className="bg-light py-2"><Button variant="light" onClick={onHide}>Close</Button></Modal.Footer>
    </Modal>
  )
}

// ── Decisions ──
const DecisionsView = ({ projectCode, companyId, can }) => {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(false)
  const [selected, setSelected] = useState(null)
  const modal = useModal()
  const load = useCallback(async () => { setLoading(true); try { const d = await decisionApi.list(companyId, projectCode); setRows(d?.results || []) } catch (err) { showToast(err.message, 'danger') } finally { setLoading(false) } }, [companyId, projectCode])
  useEffect(() => { load() }, [load])
  const act = async (fn, msg) => { try { await fn(); showToast(msg, 'success'); load() } catch (err) { showToast(err.message || 'Action failed.', 'danger') } }
  return (
    <>
      <div className="d-flex justify-content-end mb-2">{can.create && <AppButton variant="primary" size="sm" icon="solar:add-circle-broken" onClick={() => { setSelected(null); modal.show() }}>New Decision</AppButton>}</div>
      {loading ? <div className="text-center py-4 text-muted"><Spinner animation="border" size="sm" /></div> : rows.length === 0 ? <InfoAlert variant="info" className="mb-0">No decisions logged.</InfoAlert> : (
        <Table responsive bordered hover className="align-middle mb-0"><thead className="bg-light-subtle"><tr className="text-muted" style={{ fontSize: '0.78rem' }}><th>Ref</th><th>Title</th><th>Type</th><th>Date</th><th>Status</th><th className="text-end">Actions</th></tr></thead><tbody>
          {rows.map((d) => (<tr key={d.id}><td className="font-monospace small">{d.decision_ref}</td><td className="fw-medium">{d.title}</td><td className="text-capitalize">{d.decision_type}</td><td className="small">{d.decision_date ? formatDate(d.decision_date) : '—'}</td><td><StatusBadge value={d.status} /></td><td className="text-end text-nowrap">{can.update && d.status === 'proposed' && <AppButton variant="soft-warning" size="sm" icon="solar:plain-broken" title="Submit" onClick={() => act(() => decisionApi.submit(d.id), 'Submitted for approval.')} />}{can.update && <AppButton variant="soft-secondary" size="sm" icon="solar:pen-2-broken" className="ms-1" onClick={() => { setSelected(d); modal.show() }} />}{can.delete && <AppButton variant="soft-danger" size="sm" icon="solar:trash-bin-trash-broken" className="ms-1" onClick={() => act(() => decisionApi.remove(d.id), 'Deleted.')} />}</td></tr>))}
        </tbody></Table>
      )}
      <DecisionModal show={modal.open} onHide={modal.hide} projectCode={projectCode} companyId={companyId} record={selected} onSuccess={(saved) => load()} />
    </>
  )
}

const DecisionModal = ({ show, onHide, projectCode, companyId, record, onSuccess }) => {
  const isEdit = Boolean(record)
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)
  useEffect(() => { if (!show) return; setForm({ title: record?.title || '', decision_type: record?.decision_type || 'other', description: record?.description || '', rationale: record?.rationale || '', decision_date: record?.decision_date || '', impact: record?.impact || '' }) }, [show, record])
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))
  const submit = async (e) => {
    e.preventDefault()
    if (!form.title?.trim()) return showToast('Title is required.', 'danger')
    setSubmitting(true)
    try {
      const body = { title: form.title.trim(), decision_type: form.decision_type, description: form.description, rationale: form.rationale, decision_date: form.decision_date || null, impact: form.impact }
      let res
      if (isEdit) res = await decisionApi.update(record.id, body); else res = await decisionApi.create({ company: companyId, level: 'project', project: projectCode, ...body })
      showToast(`Decision ${isEdit ? 'updated' : 'created'}.`, 'success'); onSuccess(res); onHide()
    } catch (err) { showToast(err.message || 'Failed to save decision.', 'danger') } finally { setSubmitting(false) }
  }
  return (
    <Modal show={show} onHide={onHide} centered backdrop="static" size="lg">
      <Modal.Header closeButton><Modal.Title className="fs-16 fw-semibold text-primary">{isEdit ? 'Edit Decision' : 'New Decision'}</Modal.Title></Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <Row className="g-3">
            <Col md={8}><Form.Label>Title <span className="text-danger">*</span></Form.Label><Form.Control value={form.title ?? ''} onChange={(e) => set('title', e.target.value)} autoFocus /></Col>
            <Col md={4}><UniversalSearchableDropdown options={DECISION_TYPE} value={form.decision_type ?? ''} label="Type" onChange={(e) => set('decision_type', e.target.value)} showIcon={false} hidePlaceholderOption /></Col>
            <Col md={6}><Form.Label>Decision Date</Form.Label><UniversalDatePicker type="date" value={form.decision_date ?? ''} onChange={(e) => set('decision_date', e.target.value)} /></Col>
            <Col md={12}><Form.Label>Description</Form.Label><Form.Control as="textarea" rows={2} value={form.description ?? ''} onChange={(e) => set('description', e.target.value)} /></Col>
            <Col md={12}><Form.Label>Rationale</Form.Label><Form.Control as="textarea" rows={2} value={form.rationale ?? ''} onChange={(e) => set('rationale', e.target.value)} /></Col>
          </Row>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2"><Button variant="light" onClick={onHide} disabled={submitting}>Cancel</Button><Button variant="primary" type="submit" disabled={submitting}>{submitting ? (<><Spinner size="sm" className="me-2" />Saving…</>) : isEdit ? 'Save' : 'Create'}</Button></Modal.Footer>
      </Form>
    </Modal>
  )
}

// ── Escalations ──
const EscalationsView = ({ projectCode, companyId, can }) => {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(false)
  const modal = useModal()
  const load = useCallback(async () => { setLoading(true); try { const d = await escalationApi.list(companyId, projectCode); setRows(d?.results || []) } catch (err) { showToast(err.message, 'danger') } finally { setLoading(false) } }, [companyId, projectCode])
  useEffect(() => { load() }, [load])
  const act = async (fn, msg) => { try { await fn(); showToast(msg, 'success'); load() } catch (err) { showToast(err.message || 'Action failed.', 'danger') } }
  return (
    <>
      <div className="d-flex justify-content-end mb-2">{can.create && <AppButton variant="primary" size="sm" icon="solar:add-circle-broken" onClick={modal.show}>New Escalation</AppButton>}</div>
      {loading ? <div className="text-center py-4 text-muted"><Spinner animation="border" size="sm" /></div> : rows.length === 0 ? <InfoAlert variant="info" className="mb-0">No escalations.</InfoAlert> : (
        <Table responsive bordered hover className="align-middle mb-0"><thead className="bg-light-subtle"><tr className="text-muted" style={{ fontSize: '0.78rem' }}><th>Reason</th><th>Severity</th><th>To</th><th>Status</th><th className="text-end">Actions</th></tr></thead><tbody>
          {rows.map((e) => (<tr key={e.id}><td>{e.reason}</td><td><Badge bg={e.severity === 'critical' || e.severity === 'high' ? 'danger' : e.severity === 'medium' ? 'warning' : 'secondary'} className="text-capitalize">{e.severity}</Badge></td><td>{e.escalated_to_name || '—'}</td><td><StatusBadge value={e.status} /></td><td className="text-end text-nowrap">{can.update && e.status !== 'resolved' && <><AppButton variant="soft-info" size="sm" icon="solar:check-read-broken" title="Acknowledge" onClick={() => act(() => escalationApi.acknowledge(e.id), 'Acknowledged.')} /><AppButton variant="soft-success" size="sm" icon="solar:check-circle-broken" title="Resolve" className="ms-1" onClick={() => act(() => escalationApi.resolve(e.id, { resolution: 'Resolved' }), 'Resolved.')} /></>}{can.delete && <AppButton variant="soft-danger" size="sm" icon="solar:trash-bin-trash-broken" className="ms-1" onClick={() => act(() => escalationApi.remove(e.id), 'Deleted.')} />}</td></tr>))}
        </tbody></Table>
      )}
      <EscalationModal show={modal.open} onHide={modal.hide} projectCode={projectCode} companyId={companyId} onSuccess={load} />
    </>
  )
}

const EscalationModal = ({ show, onHide, projectCode, companyId, onSuccess }) => {
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)
  useEffect(() => { if (show) setForm({ reason: '', severity: 'medium' }) }, [show])
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))
  const submit = async (e) => {
    e.preventDefault()
    if (!form.reason?.trim()) return showToast('Reason is required.', 'danger')
    setSubmitting(true)
    try { await escalationApi.create({ company: companyId, level: 'project', project: projectCode, reason: form.reason.trim(), severity: form.severity }); showToast('Escalation raised.', 'success'); onSuccess(); onHide() }
    catch (err) { showToast(err.message || 'Failed to raise escalation.', 'danger') } finally { setSubmitting(false) }
  }
  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton><Modal.Title className="fs-16 fw-semibold text-primary">Raise Escalation</Modal.Title></Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <div className="mb-3"><Form.Label>Reason <span className="text-danger">*</span></Form.Label><Form.Control as="textarea" rows={2} value={form.reason ?? ''} onChange={(e) => set('reason', e.target.value)} autoFocus /></div>
          <UniversalSearchableDropdown options={SEVERITY} value={form.severity ?? ''} label="Severity" onChange={(e) => set('severity', e.target.value)} showIcon={false} hidePlaceholderOption />
        </Modal.Body>
        <Modal.Footer className="bg-light py-2"><Button variant="light" onClick={onHide} disabled={submitting}>Cancel</Button><Button variant="primary" type="submit" disabled={submitting}>{submitting ? (<><Spinner size="sm" className="me-2" />Saving…</>) : 'Raise'}</Button></Modal.Footer>
      </Form>
    </Modal>
  )
}

export default StakeholdersTab
