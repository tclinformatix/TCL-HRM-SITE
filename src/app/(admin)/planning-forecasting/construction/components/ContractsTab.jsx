'use client'

import { useCallback, useEffect, useState } from 'react'
import { Badge, Button, Card, CardBody, Col, Form, Modal, Row, Spinner, Table } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import AppButton from '@/components/ui/AppButton'
import InfoAlert from '@/components/ui/InfoAlert'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { useModal } from '@/hooks/useModalView'
import { showToast } from '@/utils/toast'
import formatDate from '@/utils/formatDate'
import { formatAmount } from '@/utils/numberFormatter'
import StatusBadge from '@/components/planning/StatusBadge'
import EntityLink from '@/components/planning/EntityLink'
import ApprovalSummary from '@/components/planning/ApprovalSummary'
import { contractApi, contractMilestoneApi, lookupApi, CONTRACT_TYPES } from '../utils/constructionApi'
import LookupSelect from './LookupSelect'

const Info = ({ label, children }) => (
  <Col md={4} className="mb-2"><div className="text-muted text-uppercase fw-semibold" style={{ fontSize: '0.62rem' }}>{label}</div><div>{children ?? '—'}</div></Col>
)

const ContractsTab = ({ companyId, projectOptions, can }) => {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(false)
  const [selectedId, setSelectedId] = useState(null)
  const [detail, setDetail] = useState(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [acting, setActing] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)
  const createModal = useModal()
  const msModal = useModal()

  const load = useCallback(async (keepId) => {
    setLoading(true)
    try {
      const d = await contractApi.list({ company_id: companyId })
      const list = d?.results || []
      setRows(list)
      if (keepId) setSelectedId(keepId)
      else if (!selectedId && list.length) setSelectedId(list[0].id)
    } catch (err) { showToast(err.message || 'Failed to load contracts.', 'danger') } finally { setLoading(false) }
  }, [companyId]) // eslint-disable-line react-hooks/exhaustive-deps

  const loadDetail = useCallback(async (id) => {
    if (!id) { setDetail(null); return }
    setDetailLoading(true)
    try { const d = await contractApi.get(id); setDetail(d?.data || d) }
    catch (err) { showToast(err.message || 'Failed to load contract.', 'danger') }
    finally { setDetailLoading(false) }
  }, [])

  useEffect(() => { load() }, [load])
  useEffect(() => { loadDetail(selectedId) }, [selectedId, loadDetail])

  const act = async (fn, msg) => {
    setActing(true)
    try { await fn(); showToast(msg, 'success'); await load(selectedId); await loadDetail(selectedId); setRefreshKey((k) => k + 1) }
    catch (err) { showToast(err.message || 'Action failed.', 'danger') } finally { setActing(false) }
  }

  const isDraft = detail?.status === 'draft'

  return (
    <Row>
      <Col lg={4}>
        <div className="d-flex align-items-center justify-content-between mb-2">
          <h6 className="mb-0 fw-semibold">Contracts</h6>
          {can.create && <AppButton variant="primary" size="sm" icon="solar:add-circle-broken" onClick={createModal.show}>New</AppButton>}
        </div>
        {loading ? <div className="text-center py-4 text-muted"><Spinner animation="border" size="sm" /></div>
          : rows.length === 0 ? <InfoAlert variant="info" className="mb-0">No contracts yet.</InfoAlert>
          : (
            <div className="d-flex flex-column gap-1" style={{
 maxHeight: 560,
overflow: 'auto' 
}}>
              {rows.map((c) => (
                <Card key={c.id} className={`border ${selectedId === c.id ? 'border-primary' : ''}`} role="button" onClick={() => setSelectedId(c.id)}>
                  <CardBody className="p-2 px-3">
                    <div className="d-flex align-items-center justify-content-between gap-2">
                      <span className="fw-semibold fs-13">{c.contract_no}</span>
                      <StatusBadge value={c.status} status_display={c.status_display} />
                    </div>
                    <div className="text-muted small text-truncate">{c.title} · {c.client_name}</div>
                    <div className="small">{formatAmount(c.contract_value || 0)} {c.currency_code || ''}</div>
                  </CardBody>
                </Card>
              ))}
            </div>
          )}
      </Col>

      <Col lg={8}>
        {detailLoading ? <div className="text-center py-5 text-muted"><Spinner animation="border" size="sm" /></div>
          : !detail ? <InfoAlert variant="info" className="mb-0">Select a contract.</InfoAlert>
          : (
            <>
              <Card className="border mb-3">
                <CardBody>
                  <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-2">
                    <div>
                      <div className="d-flex align-items-center gap-2"><h6 className="mb-0 fw-semibold">{detail.contract_no} · {detail.title}</h6><StatusBadge value={detail.status} status_display={detail.status_display} /></div>
                      <div className="text-muted small">{detail.client_name} {detail.project_code && <>· <EntityLink type="project" id={detail.project_code} projectCode={detail.project_code} label={detail.project_code} /></>}</div>
                    </div>
                    <div className="d-flex gap-1">
                      {isDraft && can.create && <AppButton variant="soft-warning" size="sm" icon="solar:plain-broken" loading={acting} onClick={() => act(() => contractApi.submit(detail.id), 'Submitted for approval.')}>Submit</AppButton>}
                      {isDraft && can.delete && <AppButton variant="soft-danger" size="sm" icon="solar:trash-bin-trash-broken" loading={acting} onClick={() => act(async () => { await contractApi.remove(detail.id); setSelectedId(null) }, 'Contract deleted.')}>Delete</AppButton>}
                    </div>
                  </div>
                  <Row>
                    <Info label="Type">{detail.contract_type_display || detail.contract_type}</Info>
                    <Info label="Contract Value">{formatAmount(detail.contract_value || 0)} {detail.currency_code}</Info>
                    <Info label="Original Value">{detail.original_value != null ? formatAmount(detail.original_value) : '—'}</Info>
                    <Info label="Retention %">{detail.retention_pct ?? '—'}{detail.retention_cap_pct != null && ` (cap ${detail.retention_cap_pct}%)`}</Info>
                    <Info label="Advance %">{detail.mobilization_advance_pct ?? '—'}{detail.advance_recovery_pct != null && ` (rec ${detail.advance_recovery_pct}%)`}</Info>
                    <Info label="Escalation">{detail.has_escalation ? <Badge bg="info">Yes</Badge> : 'No'}</Info>
                    <Info label="Window">{detail.start_date ? `${formatDate(detail.start_date)} → ${detail.completion_date ? formatDate(detail.completion_date) : '—'}` : '—'}</Info>
                    <Info label="DLP (days)">{detail.defect_liability_days ?? '—'}</Info>
                    <Info label="Approved">{detail.approved_at ? formatDate(detail.approved_at) : '—'}</Info>
                  </Row>
                  <div className="mt-2"><ApprovalSummary modelName="Contract" objectId={detail.id} status={detail.status} refreshKey={refreshKey} /></div>
                </CardBody>
              </Card>

              <Card className="border">
                <CardBody>
                  <div className="d-flex justify-content-between align-items-center mb-2">
                    <h6 className="mb-0 fw-semibold d-flex align-items-center gap-2"><IconifyIcon icon="solar:flag-broken" className="text-primary" />Contract Milestones</h6>
                    {can.update && <AppButton variant="soft-primary" size="sm" icon="solar:add-circle-broken" onClick={msModal.show}>Add</AppButton>}
                  </div>
                  {(detail.milestones || []).length === 0 ? <span className="text-muted small">No milestones.</span> : (
                    <Table responsive bordered hover className="align-middle mb-0">
                      <thead className="bg-light-subtle"><tr className="text-muted" style={{ fontSize: '0.76rem' }}><th>Name</th><th>Value</th><th>Trigger</th><th>Target %</th><th>Target Date</th><th>Status</th>{can.update && <th />}</tr></thead>
                      <tbody>
                        {detail.milestones.map((m) => (
                          <tr key={m.id}>
                            <td className="fw-medium">{m.name}{m.milestone && <> · <EntityLink type="milestone" id={m.milestone} projectCode={detail.project_code} label="schedule" /></>}</td>
                            <td>{formatAmount(m.milestone_value || 0)}</td>
                            <td className="text-capitalize small">{m.trigger_display || m.trigger}</td>
                            <td>{m.target_pct != null ? `${m.target_pct}%` : '—'}</td>
                            <td className="small">{m.target_date ? formatDate(m.target_date) : '—'}</td>
                            <td><StatusBadge value={m.status} status_display={m.status_display} /></td>
                            {can.update && <td className="text-end"><AppButton variant="soft-danger" size="sm" icon="solar:trash-bin-trash-broken" onClick={() => act(() => contractMilestoneApi.remove(m.id), 'Milestone removed.')} /></td>}
                          </tr>
                        ))}
                      </tbody>
                    </Table>
                  )}
                </CardBody>
              </Card>
            </>
          )}
      </Col>

      <CreateContractModal show={createModal.open} onHide={createModal.hide} companyId={companyId} projectOptions={projectOptions} onSaved={(id) => load(id)} />
      <MilestoneModal show={msModal.open} onHide={msModal.hide} contractId={detail?.id} onSaved={() => loadDetail(selectedId)} />
    </Row>
  )
}

const CreateContractModal = ({ show, onHide, companyId, projectOptions, onSaved }) => {
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)
  useEffect(() => { if (show) setForm({
 contract_type: 'item_rate',
retention_pct: '',
mobilization_advance_pct: '',
advance_recovery_pct: '',
has_escalation: false 
}) }, [show])
  const set = (k, v) => setForm((f) => ({
 ...f,
[k]: v 
}))
  const num = (v) => (v === '' || v == null ? null : Number(v))
  const submit = async (e) => {
    e.preventDefault()
    if (!form.project || !form.title || !form.contract_value) { showToast('Project, title and value are required.', 'warning'); return }
    setSubmitting(true)
    try {
      const created = await contractApi.create({
        project: form.project,
title: form.title,
client_name: form.client_name || '',
client_ref: form.client_ref || '',
        contract_type: form.contract_type,
contract_value: Number(form.contract_value),
cost_center: form.cost_center || null,
        retention_pct: num(form.retention_pct),
retention_cap_pct: num(form.retention_cap_pct),
        mobilization_advance_pct: num(form.mobilization_advance_pct),
advance_recovery_pct: num(form.advance_recovery_pct),
        has_escalation: !!form.has_escalation,
escalation_formula: form.escalation_formula || '',
        defect_liability_days: num(form.defect_liability_days),
start_date: form.start_date || null,
completion_date: form.completion_date || null,
      })
      showToast('Contract created.', 'success')
      onSaved((created?.data || created)?.id)
      onHide()
    } catch (err) { showToast(err.message || 'Failed to create contract.', 'danger') } finally { setSubmitting(false) }
  }
  return (
    <Modal show={show} onHide={onHide} centered size="lg" backdrop="static">
      <Modal.Header closeButton><Modal.Title className="fs-16 fw-semibold text-primary">New Contract</Modal.Title></Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <Row className="g-3">
            <Col md={6}><Form.Label>Project <span className="text-danger">*</span></Form.Label><UniversalSearchableDropdown options={projectOptions} value={form.project || ''} onChange={(e) => set('project', e.target.value)} placeholder="Select project" showIcon={false} /></Col>
            <Col md={6}><Form.Label>Title <span className="text-danger">*</span></Form.Label><Form.Control value={form.title || ''} onChange={(e) => set('title', e.target.value)} /></Col>
            <Col md={6}><Form.Label>Client Name</Form.Label><Form.Control value={form.client_name || ''} onChange={(e) => set('client_name', e.target.value)} /></Col>
            <Col md={6}><Form.Label>Client Ref</Form.Label><Form.Control value={form.client_ref || ''} onChange={(e) => set('client_ref', e.target.value)} /></Col>
            <Col md={4}><Form.Label>Contract Type</Form.Label><Form.Select value={form.contract_type} onChange={(e) => set('contract_type', e.target.value)}>{CONTRACT_TYPES.map((t) => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}</Form.Select></Col>
            <Col md={4}><Form.Label>Contract Value <span className="text-danger">*</span></Form.Label><Form.Control type="number" step="0.001" value={form.contract_value || ''} onChange={(e) => set('contract_value', e.target.value)} /></Col>
            <Col md={4}><LookupSelect label="Cost Center (GL tag)" fetcher={companyId ? () => lookupApi.costCenters(companyId) : null} fetchKey={`cc-${companyId}-${show}`} value={form.cost_center} onChange={(v) => set('cost_center', v)} placeholder="Select cost center" /></Col>
            <Col md={3}><Form.Label>Retention %</Form.Label><Form.Control type="number" step="0.01" value={form.retention_pct} onChange={(e) => set('retention_pct', e.target.value)} /></Col>
            <Col md={3}><Form.Label>Retention Cap %</Form.Label><Form.Control type="number" step="0.01" value={form.retention_cap_pct || ''} onChange={(e) => set('retention_cap_pct', e.target.value)} /></Col>
            <Col md={3}><Form.Label>Advance %</Form.Label><Form.Control type="number" step="0.01" value={form.mobilization_advance_pct} onChange={(e) => set('mobilization_advance_pct', e.target.value)} /></Col>
            <Col md={3}><Form.Label>Advance Recovery %</Form.Label><Form.Control type="number" step="0.01" value={form.advance_recovery_pct} onChange={(e) => set('advance_recovery_pct', e.target.value)} /></Col>
            <Col md={4}><Form.Label>Start Date</Form.Label><Form.Control type="date" value={form.start_date || ''} onChange={(e) => set('start_date', e.target.value)} /></Col>
            <Col md={4}><Form.Label>Completion Date</Form.Label><Form.Control type="date" value={form.completion_date || ''} onChange={(e) => set('completion_date', e.target.value)} /></Col>
            <Col md={4}><Form.Label>DLP (days)</Form.Label><Form.Control type="number" value={form.defect_liability_days || ''} onChange={(e) => set('defect_liability_days', e.target.value)} /></Col>
            <Col md={12}><Form.Check label="Has price escalation" checked={!!form.has_escalation} onChange={(e) => set('has_escalation', e.target.checked)} /></Col>
            {form.has_escalation && <Col md={12}><Form.Label>Escalation Formula</Form.Label><Form.Control value={form.escalation_formula || ''} onChange={(e) => set('escalation_formula', e.target.value)} placeholder="e.g. 0.4*(M1/M0)+0.6" /></Col>}
          </Row>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2"><Button variant="light" onClick={onHide} disabled={submitting}>Cancel</Button><Button variant="primary" type="submit" disabled={submitting}>{submitting ? <><Spinner size="sm" className="me-2" />Saving…</> : 'Create'}</Button></Modal.Footer>
      </Form>
    </Modal>
  )
}

const MilestoneModal = ({ show, onHide, contractId, onSaved }) => {
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)
  useEffect(() => { if (show) setForm({
 trigger: 'progress',
status: 'pending' 
}) }, [show])
  const set = (k, v) => setForm((f) => ({
 ...f,
[k]: v 
}))
  const submit = async (e) => {
    e.preventDefault()
    if (!form.name) { showToast('Name is required.', 'warning'); return }
    setSubmitting(true)
    try {
      await contractMilestoneApi.create({
 contract: contractId,
name: form.name,
milestone_value: form.milestone_value ? Number(form.milestone_value) : null,
trigger: form.trigger,
target_pct: form.target_pct ? Number(form.target_pct) : null,
target_date: form.target_date || null,
status: form.status 
})
      showToast('Milestone added.', 'success'); onSaved(); onHide()
    } catch (err) { showToast(err.message || 'Failed to add milestone.', 'danger') } finally { setSubmitting(false) }
  }
  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton><Modal.Title className="fs-16 fw-semibold text-primary">Add Contract Milestone</Modal.Title></Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <Row className="g-3">
            <Col md={12}><Form.Label>Name <span className="text-danger">*</span></Form.Label><Form.Control value={form.name || ''} onChange={(e) => set('name', e.target.value)} /></Col>
            <Col md={6}><Form.Label>Milestone Value</Form.Label><Form.Control type="number" step="0.001" value={form.milestone_value || ''} onChange={(e) => set('milestone_value', e.target.value)} /></Col>
            <Col md={6}><Form.Label>Trigger</Form.Label><Form.Select value={form.trigger} onChange={(e) => set('trigger', e.target.value)}><option value="progress">Progress</option><option value="date">Date</option><option value="event">Event</option></Form.Select></Col>
            <Col md={6}><Form.Label>Target %</Form.Label><Form.Control type="number" step="0.01" value={form.target_pct || ''} onChange={(e) => set('target_pct', e.target.value)} /></Col>
            <Col md={6}><Form.Label>Target Date</Form.Label><Form.Control type="date" value={form.target_date || ''} onChange={(e) => set('target_date', e.target.value)} /></Col>
          </Row>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2"><Button variant="light" onClick={onHide} disabled={submitting}>Cancel</Button><Button variant="primary" type="submit" disabled={submitting}>{submitting ? 'Saving…' : 'Add'}</Button></Modal.Footer>
      </Form>
    </Modal>
  )
}

export default ContractsTab
