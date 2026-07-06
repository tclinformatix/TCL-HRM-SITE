'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import dynamic from 'next/dynamic'
import { Badge, Button, Card, CardBody, Col, Form, Modal, Row, Spinner, Table } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import AppButton from '@/components/ui/AppButton'
import InfoAlert from '@/components/ui/InfoAlert'
import CardTabs from '@/components/ui/CardTabs'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { useModal } from '@/hooks/useModalView'
import { showToast } from '@/utils/toast'
import { formatAmount } from '@/utils/numberFormatter'
import StatusBadge from '@/components/planning/StatusBadge'
import useActionConfirm from '@/hooks/useActionConfirm'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import { riskApi, riskResponseApi, riskAnalyticsApi, issueApi, assumptionApi, constraintApi, lessonApi } from './riskApi'

const ReactApexChart = dynamic(() => import('react-apexcharts'), { ssr: false })

const RISK_TYPE = [{ value: 'threat', label: 'Threat' }, { value: 'opportunity', label: 'Opportunity' }]
const RISK_STATUS = ['identified', 'assessed', 'planned', 'in_treatment', 'mitigated', 'occurred', 'closed'].map((v) => ({ value: v, label: v.replace(/_/g, ' ') }))
const STRATEGY = ['avoid', 'transfer', 'mitigate', 'accept', 'exploit', 'enhance', 'share'].map((v) => ({ value: v, label: v[0].toUpperCase() + v.slice(1) }))
const LEVELS = [1, 2, 3, 4, 5].map((n) => ({ value: String(n), label: String(n) }))
const SEVERITY = ['low', 'medium', 'high', 'critical'].map((v) => ({ value: v, label: v[0].toUpperCase() + v.slice(1) }))
const SUB_TABS = [
  { eventKey: 'register', label: 'Register', icon: 'solar:danger-triangle-broken' },
  { eventKey: 'matrix', label: 'Matrix & Exposure', icon: 'solar:fire-broken' },
  { eventKey: 'issues', label: 'Issues', icon: 'solar:bug-broken' },
  { eventKey: 'logs', label: 'Assumptions / Constraints', icon: 'solar:clipboard-list-broken' },
  { eventKey: 'lessons', label: 'Lessons', icon: 'solar:lightbulb-broken' },
]
const ALLOW_ALL = { create: true, update: true, delete: true }
const scoreVariant = (s) => (s >= 15 ? 'danger' : s >= 8 ? 'warning' : s > 0 ? 'success' : 'secondary')

const RiskTab = ({ projectCode, companyId, can = ALLOW_ALL }) => {
  const [activeTab, setActiveTab] = useState('register')
  return (
    <Card className="border">
      <CardTabs tabs={SUB_TABS} activeKey={activeTab} onSelect={setActiveTab} />
      <CardBody>
        {activeTab === 'register' && <RegisterView projectCode={projectCode} companyId={companyId} can={can} />}
        {activeTab === 'matrix' && <MatrixView projectCode={projectCode} companyId={companyId} />}
        {activeTab === 'issues' && <IssuesView projectCode={projectCode} companyId={companyId} can={can} />}
        {activeTab === 'logs' && <LogsView projectCode={projectCode} companyId={companyId} can={can} />}
        {activeTab === 'lessons' && <LessonsView projectCode={projectCode} companyId={companyId} can={can} />}
      </CardBody>
    </Card>
  )
}

// ── Register ──
const RegisterView = ({ projectCode, companyId, can }) => {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(false)
  const [selected, setSelected] = useState(null)
  const editModal = useModal()
  const respModal = useModal()
  const { triggerConfirm, confirmModalProps } = useActionConfirm()

  const load = useCallback(async () => {
    setLoading(true)
    try { const d = await riskApi.list(companyId, projectCode); setRows(d?.results || []) }
    catch (err) { showToast(err.message || 'Failed to load risks.', 'danger') } finally { setLoading(false) }
  }, [companyId, projectCode])
  useEffect(() => { load() }, [load])

  const act = async (fn, msg) => { try { await fn(); showToast(msg, 'success'); load() } catch (err) { showToast(err.message || 'Action failed.', 'danger') } }

  return (
    <>
      <div className="d-flex justify-content-end mb-2">{can.create && <AppButton variant="primary" size="sm" icon="solar:add-circle-broken" onClick={() => { setSelected(null); editModal.show() }}>New Risk</AppButton>}</div>
      {loading ? <div className="text-center py-4 text-muted"><Spinner animation="border" size="sm" /></div> : rows.length === 0 ? <InfoAlert variant="info" className="mb-0">No risks logged.</InfoAlert> : (
        <Table responsive bordered hover className="align-middle mb-0">
          <thead className="bg-light-subtle"><tr className="text-muted" style={{ fontSize: '0.78rem' }}><th>Ref</th><th>Title</th><th>Type</th><th>P×I</th><th>Score</th><th>Strategy</th><th>Status</th><th className="text-end">Actions</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="font-monospace small">{r.risk_ref}</td>
                <td className="fw-medium">{r.title}</td>
                <td><Badge bg={r.risk_type === 'opportunity' ? 'success' : 'danger'} className="text-capitalize">{r.risk_type}</Badge></td>
                <td>{r.probability_level}×{r.impact_level}</td>
                <td><Badge bg={scoreVariant(Number(r.inherent_score) || (r.probability_level * r.impact_level))}>{r.inherent_score ?? r.probability_level * r.impact_level}</Badge></td>
                <td className="text-capitalize">{r.response_strategy || '—'}</td>
                <td><StatusBadge value={r.status} /></td>
                <td className="text-end text-nowrap">
                  {can.update && <AppButton variant="soft-info" size="sm" icon="solar:scale-broken" title="Assess" onClick={() => triggerConfirm({ actionName: 'Assess', message: `Are you sure you want to assess risk "${r.title || r.risk_ref}"?`, variant: 'info', onConfirm: () => act(() => riskApi.assess(r.id), 'Risk assessed successfully.') })} />}
                  {can.update && <AppButton variant="soft-primary" size="sm" icon="solar:shield-check-broken" title="Responses" className="ms-1" onClick={() => { setSelected(r); respModal.show() }} />}
                  {can.update && <AppButton variant="soft-secondary" size="sm" icon="solar:pen-2-broken" title="Edit" className="ms-1" onClick={() => { setSelected(r); editModal.show() }} />}
                  {can.update && r.status !== 'closed' && <AppButton variant="soft-success" size="sm" icon="solar:check-circle-broken" title="Close" className="ms-1" onClick={() => triggerConfirm({ actionName: 'Close', message: `Are you sure you want to close risk "${r.title || r.risk_ref}"?`, variant: 'success', onConfirm: () => act(() => riskApi.close(r.id, { closure_reason: 'Closed from register' }), 'Risk closed.') })} />}
                  {can.delete && <AppButton variant="soft-danger" size="sm" icon="solar:trash-bin-trash-broken" title="Delete" className="ms-1" onClick={() => triggerConfirm({ actionName: 'Delete', message: `Are you sure you want to permanently delete risk "${r.title || r.risk_ref}"?`, variant: 'danger', onConfirm: () => act(() => riskApi.remove(r.id), 'Risk deleted.') })} />}
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
      <RiskModal show={editModal.open} onHide={editModal.hide} projectCode={projectCode} companyId={companyId} record={selected} onSuccess={load} />
      <ResponsesModal show={respModal.open} onHide={respModal.hide} risk={selected} can={can} projectCode={projectCode} />
      <ActionConfirmModal {...confirmModalProps} />
    </>
  )
}

const RiskModal = ({ show, onHide, projectCode, companyId, record, onSuccess }) => {
  const isEdit = Boolean(record)
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)
  useEffect(() => { if (!show) return; setForm({ title: record?.title || '', risk_type: record?.risk_type || 'threat', description: record?.description || '', probability_level: String(record?.probability_level || 3), impact_level: String(record?.impact_level || 3), status: record?.status || 'identified', response_strategy: record?.response_strategy || '', schedule_impact_days: record?.schedule_impact_days ?? '', cost_impact_amount: record?.cost_impact_amount ?? '' }) }, [show, record])
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))
  const submit = async (e) => {
    e.preventDefault()
    if (!form.title?.trim()) return showToast('Title is required.', 'danger')
    setSubmitting(true)
    try {
      const body = { title: form.title.trim(), risk_type: form.risk_type, description: form.description, probability_level: Number(form.probability_level), impact_level: Number(form.impact_level), status: form.status, response_strategy: form.response_strategy || null, schedule_impact_days: form.schedule_impact_days === '' ? null : Number(form.schedule_impact_days), cost_impact_amount: form.cost_impact_amount === '' ? null : Number(form.cost_impact_amount) }
      if (isEdit) await riskApi.update(record.id, body)
      else await riskApi.create({ company: companyId, level: 'project', project: projectCode, ...body })
      showToast(`Risk ${isEdit ? 'updated' : 'created'}.`, 'success'); onSuccess(); onHide()
    } catch (err) { showToast(err.message || 'Failed to save risk.', 'danger') } finally { setSubmitting(false) }
  }
  return (
    <Modal show={show} onHide={onHide} centered backdrop="static" size="lg">
      <Modal.Header closeButton><Modal.Title className="fs-16 fw-semibold text-primary">{isEdit ? 'Edit Risk' : 'New Risk'}</Modal.Title></Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <Row className="g-3">
            <Col md={8}><Form.Label>Title <span className="text-danger">*</span></Form.Label><Form.Control value={form.title} onChange={(e) => set('title', e.target.value)} autoFocus /></Col>
            <Col md={4}><UniversalSearchableDropdown options={RISK_TYPE} value={form.risk_type} label="Type" onChange={(e) => set('risk_type', e.target.value)} showIcon={false} hidePlaceholderOption /></Col>
            <Col md={12}><Form.Label>Description</Form.Label><Form.Control as="textarea" rows={2} value={form.description} onChange={(e) => set('description', e.target.value)} /></Col>
            <Col md={3}><UniversalSearchableDropdown options={LEVELS} value={form.probability_level} label="Probability" onChange={(e) => set('probability_level', e.target.value)} showIcon={false} hidePlaceholderOption /></Col>
            <Col md={3}><UniversalSearchableDropdown options={LEVELS} value={form.impact_level} label="Impact" onChange={(e) => set('impact_level', e.target.value)} showIcon={false} hidePlaceholderOption /></Col>
            <Col md={6}><UniversalSearchableDropdown options={STRATEGY} value={form.response_strategy} label="Response Strategy" onChange={(e) => set('response_strategy', e.target.value)} placeholder="None" showIcon={false} /></Col>
            <Col md={4}><UniversalSearchableDropdown options={RISK_STATUS} value={form.status} label="Status" onChange={(e) => set('status', e.target.value)} showIcon={false} hidePlaceholderOption /></Col>
            <Col md={4}><Form.Label>Schedule Impact (d)</Form.Label><Form.Control type="number" value={form.schedule_impact_days} onChange={(e) => set('schedule_impact_days', e.target.value)} /></Col>
            <Col md={4}><Form.Label>Cost Impact</Form.Label><Form.Control type="number" value={form.cost_impact_amount} onChange={(e) => set('cost_impact_amount', e.target.value)} /></Col>
          </Row>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2"><Button variant="light" onClick={onHide} disabled={submitting}>Cancel</Button><Button variant="primary" type="submit" disabled={submitting}>{submitting ? (<><Spinner size="sm" className="me-2" />Saving…</>) : isEdit ? 'Save' : 'Create'}</Button></Modal.Footer>
      </Form>
    </Modal>
  )
}

const ResponsesModal = ({ show, onHide, risk, can, projectCode }) => {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(false)
  const [adding, setAdding] = useState(false)
  
  const [utilsData, setUtilsData] = useState({
    response_kinds: {},
    effectiveness: {},
    status: {},
    companies: [],
    employee: [],
  })
  const [utilsLoading, setUtilsLoading] = useState(false)

  const [form, setForm] = useState({
    response_kind: 'mitigation',
    action_description: '',
    owner: '',
    due_date: '',
    status: 'planned',
    cost_estimate: '',
    effectiveness: 'medium',
    trigger_condition: '',
  })

  // Load responses list
  const load = useCallback(async () => {
    if (!risk?.id) return
    setLoading(true)
    try {
      const d = await riskResponseApi.list(risk.id)
      setRows(d?.results || d || [])
    } catch (err) {
      showToast(err.message || 'Failed to load responses.', 'danger')
    } finally {
      setLoading(false)
    }
  }, [risk])

  // Fetch response utilities / dropdowns
  useEffect(() => {
    if (show && projectCode) {
      setUtilsLoading(true)
      riskResponseApi
        .utils(projectCode)
        .then((res) => {
          if (res) {
            setUtilsData(res)
            // Apply defaults if available
            const kinds = Object.keys(res.response_kinds || {})
            const defaultKind = kinds.includes('mitigation') ? 'mitigation' : kinds[0] || 'mitigation'
            
            const effs = Object.keys(res.effectiveness || {})
            const defaultEff = effs.includes('medium') ? 'medium' : effs[0] || 'medium'
            
            const statuses = Object.keys(res.status || {})
            const defaultStatus = statuses.includes('planned') ? 'planned' : statuses[0] || 'planned'
            
            setForm((f) => ({
              ...f,
              response_kind: defaultKind,
              effectiveness: defaultEff,
              status: defaultStatus,
            }))
          }
        })
        .catch((err) => {
          showToast(err.message || 'Failed to load response options.', 'danger')
        })
        .finally(() => {
          setUtilsLoading(false)
        })
    }
  }, [show, projectCode])

  useEffect(() => {
    if (show) load()
  }, [show, load])

  // Map options for dropdown select
  const kindOptions = useMemo(() => {
    return Object.entries(utilsData.response_kinds || {}).map(([k, v]) => ({
      value: k,
      label: v,
    }))
  }, [utilsData.response_kinds])

  const effectivenessOptions = useMemo(() => {
    return Object.entries(utilsData.effectiveness || {}).map(([k, v]) => ({
      value: k,
      label: v,
    }))
  }, [utilsData.effectiveness])

  const employeeOptions = useMemo(() => {
    return (utilsData.employee || []).map((e) => ({
      value: e.employee_id,
      label: `${e.employee_full_name} (${e.employee_id})`,
    }))
  }, [utilsData.employee])

  const statusOptions = useMemo(() => {
    return Object.entries(utilsData.status || {}).map(([k, v]) => ({
      value: k,
      label: v,
    }))
  }, [utilsData.status])

  // Lookup helper for owner
  const getOwnerLabel = (ownerId) => {
    if (!ownerId) return '—'
    const emp = (utilsData.employee || []).find((e) => e.employee_id === ownerId)
    return emp ? `${emp.employee_full_name} (${emp.employee_id})` : ownerId
  }

  // Create response
  const add = async (e) => {
    e.preventDefault()
    if (!form.action_description.trim()) {
      return showToast('Describe the action.', 'danger')
    }
    const isContingencyOrFallback = ['contingency', 'fallback'].includes(form.response_kind)
    if (isContingencyOrFallback && !form.trigger_condition.trim()) {
      return showToast('Trigger condition is required for contingency/fallback responses.', 'danger')
    }

    setAdding(true)
    try {
      const payload = {
        risk: risk.id,
        response_kind: form.response_kind,
        action_description: form.action_description.trim(),
        owner: form.owner || null,
        due_date: form.due_date || null,
        status: form.status,
        cost_estimate: form.cost_estimate !== '' ? Number(form.cost_estimate) : null,
        effectiveness: form.effectiveness,
      }
      
      if (isContingencyOrFallback) {
        payload.trigger_condition = form.trigger_condition.trim()
      }

      await riskResponseApi.create(payload)
      showToast('Response added.', 'success')
      
      // Reset form keeping the defaults
      const kinds = Object.keys(utilsData.response_kinds || {})
      const defaultKind = kinds.includes('mitigation') ? 'mitigation' : kinds[0] || 'mitigation'
      const effs = Object.keys(utilsData.effectiveness || {})
      const defaultEff = effs.includes('medium') ? 'medium' : effs[0] || 'medium'
      const statuses = Object.keys(utilsData.status || {})
      const defaultStatus = statuses.includes('planned') ? 'planned' : statuses[0] || 'planned'

      setForm({
        response_kind: defaultKind,
        action_description: '',
        owner: '',
        due_date: '',
        status: defaultStatus,
        cost_estimate: '',
        effectiveness: defaultEff,
        trigger_condition: '',
      })
      load()
    } catch (err) {
      showToast(err.message || 'Failed to add response.', 'danger')
    } finally {
      setAdding(false)
    }
  }

  // Delete response
  const remove = async (r) => {
    try {
      await riskResponseApi.remove(r.id)
      showToast('Response removed.', 'success')
      load()
    } catch (err) {
      showToast(err.message || 'Failed to remove response.', 'danger')
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static" size="xl">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">
          Responses · {risk?.risk_ref} ({risk?.title})
        </Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <div className="mb-4">
          <h6 className="fw-semibold text-secondary mb-3">Planned Responses</h6>
          {loading || utilsLoading ? (
            <div className="text-muted small py-3">
              <Spinner size="sm" animation="border" className="me-2" />Loading responses…
            </div>
          ) : rows.length === 0 ? (
            <div className="text-muted small py-3 border rounded text-center bg-light-subtle">
              No responses registered for this risk.
            </div>
          ) : (
            <div className="table-responsive border rounded">
              <Table bordered hover className="align-middle mb-0" style={{ minWidth: '800px' }}>
                <thead className="bg-light">
                  <tr className="text-muted" style={{ fontSize: '0.78rem' }}>
                    <th className="text-start" style={{ width: '120px' }}>Kind</th>
                    <th className="text-start">Action Description</th>
                    <th className="text-start" style={{ width: '180px' }}>Owner</th>
                    <th className="text-start" style={{ width: '100px' }}>Effectiveness</th>
                    <th className="text-start" style={{ width: '110px' }}>Due Date</th>
                    <th className="text-end" style={{ width: '130px' }}>Cost Estimate</th>
                    <th className="text-center" style={{ width: '110px' }}>Status</th>
                    {can.update && <th className="text-end" style={{ width: '60px' }}></th>}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.id}>
                      <td className="text-capitalize text-start">
                        <span className={`badge ${
                          r.response_kind === 'mitigation' ? 'bg-soft-success text-success' :
                          r.response_kind === 'contingency' ? 'bg-soft-warning text-warning' :
                          'bg-soft-info text-info'
                        } border text-capitalize px-2 py-1`}>
                          {utilsData.response_kinds?.[r.response_kind] || r.response_kind}
                        </span>
                      </td>
                      <td className="text-start">
                        <div className="fw-medium">{r.action_description}</div>
                        {r.trigger_condition && (
                          <div className="text-muted small mt-1 font-monospace" style={{ fontSize: '0.75rem' }}>
                            <span className="text-info fw-semibold">Trigger:</span> {r.trigger_condition}
                          </div>
                        )}
                      </td>
                      <td className="text-start small">{getOwnerLabel(r.owner)}</td>
                      <td className="text-capitalize text-start small">
                        {utilsData.effectiveness?.[r.effectiveness] || r.effectiveness || '—'}
                      </td>
                      <td className="small text-start">{r.due_date || '—'}</td>
                      <td className="text-end font-monospace">
                        {r.cost_estimate != null
                          ? Number(r.cost_estimate).toLocaleString(undefined, {
                              minimumFractionDigits: 3,
                              maximumFractionDigits: 3,
                            })
                          : '—'}
                      </td>
                      <td className="text-center">
                        <StatusBadge value={r.status} />
                      </td>
                      {can.update && (
                        <td className="text-end">
                          <AppButton
                            variant="soft-danger"
                            size="sm"
                            icon="solar:trash-bin-trash-broken"
                            onClick={() => remove(r)}
                          />
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </Table>
            </div>
          )}
        </div>

        {can.create && (
          <Form onSubmit={add} className="border-top pt-4">
            <h6 className="fw-semibold text-secondary mb-3">Add Response Action</h6>
            <Row className="g-3">
              <Col md={3}>
                <UniversalSearchableDropdown
                  options={kindOptions}
                  value={form.response_kind || ''}
                  label="Kind"
                  onChange={(e) => setForm((f) => ({ ...f, response_kind: e.target.value }))}
                  showIcon={false}
                  hidePlaceholderOption
                />
              </Col>
              <Col md={6}>
                <Form.Label>Action Description <span className="text-danger">*</span></Form.Label>
                <Form.Control
                  value={form.action_description || ''}
                  onChange={(e) => setForm((f) => ({ ...f, action_description: e.target.value }))}
                  placeholder="Describe the action to be taken..."
                />
              </Col>
              <Col md={3}>
                <UniversalSearchableDropdown
                  options={employeeOptions}
                  value={form.owner || ''}
                  label="Owner"
                  onChange={(e) => setForm((f) => ({ ...f, owner: e.target.value }))}
                  placeholder="Select Owner"
                  showIcon={false}
                />
              </Col>

              <Col md={3}>
                <Form.Label>Due Date</Form.Label>
                <Form.Control
                  type="date"
                  value={form.due_date || ''}
                  onChange={(e) => setForm((f) => ({ ...f, due_date: e.target.value }))}
                />
              </Col>
              <Col md={3}>
                <UniversalSearchableDropdown
                  options={statusOptions}
                  value={form.status || ''}
                  label="Status"
                  onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
                  showIcon={false}
                  hidePlaceholderOption
                />
              </Col>
              <Col md={3}>
                <Form.Label>Cost Estimate</Form.Label>
                <Form.Control
                  type="number"
                  step="0.001"
                  value={form.cost_estimate || ''}
                  onChange={(e) => setForm((f) => ({ ...f, cost_estimate: e.target.value }))}
                  placeholder="0.000"
                />
              </Col>
              <Col md={3}>
                <UniversalSearchableDropdown
                  options={effectivenessOptions}
                  value={form.effectiveness || ''}
                  label="Effectiveness"
                  onChange={(e) => setForm((f) => ({ ...f, effectiveness: e.target.value }))}
                  showIcon={false}
                  hidePlaceholderOption
                />
              </Col>

              {['contingency', 'fallback'].includes(form.response_kind) && (
                <Col md={12}>
                  <Form.Label>Trigger Condition <span className="text-danger">*</span></Form.Label>
                  <Form.Control
                    as="textarea"
                    rows={2}
                    value={form.trigger_condition || ''}
                    onChange={(e) => setForm((f) => ({ ...f, trigger_condition: e.target.value }))}
                    placeholder="e.g. Vendor delay confirmed > 7 days"
                  />
                </Col>
              )}

              <Col md={12} className="text-end mt-4">
                <AppButton
                  variant="primary"
                  type="submit"
                  icon="solar:add-circle-broken"
                  loading={adding}
                >
                  Add Response
                </AppButton>
              </Col>
            </Row>
          </Form>
        )}
      </Modal.Body>
      <Modal.Footer className="bg-light py-2">
        <Button variant="light" onClick={onHide}>Close</Button>
      </Modal.Footer>
    </Modal>
  )
}

// ── Matrix & Exposure ──
const MatrixView = ({ projectCode, companyId }) => {
  const [risks, setRisks] = useState([])
  const [exposure, setExposure] = useState(null)
  const [loading, setLoading] = useState(false)
  useEffect(() => {
    setLoading(true)
    Promise.all([
      riskApi.list(companyId, projectCode).then((d) => d?.results || []).catch(() => []),
      riskAnalyticsApi.exposure(companyId, projectCode).then((d) => d?.data || d).catch(() => null),
    ]).then(([r, e]) => { setRisks(r); setExposure(e) }).finally(() => setLoading(false))
  }, [companyId, projectCode])

  const series = useMemo(() => {
    const grid = {}
    for (let p = 1; p <= 5; p++) { grid[p] = {}; for (let i = 1; i <= 5; i++) grid[p][i] = 0 }
    risks.forEach((r) => { const p = r.probability_level, i = r.impact_level; if (grid[p] && grid[p][i] !== undefined) grid[p][i] += 1 })
    return [5, 4, 3, 2, 1].map((p) => ({ name: `P${p}`, data: [1, 2, 3, 4, 5].map((i) => ({ x: `I${i}`, y: grid[p][i] })) }))
  }, [risks])
  const options = useMemo(() => ({
    chart: { type: 'heatmap', toolbar: { show: false }, fontFamily: 'inherit' },
    dataLabels: { enabled: true },
    plotOptions: { heatmap: { radius: 4, colorScale: { ranges: [
      { from: 0, to: 0, color: '#eef0f3' }, { from: 1, to: 1, color: '#5cc184' },
      { from: 2, to: 3, color: '#f0934e' }, { from: 4, to: 999, color: '#e96767' },
    ] } } },
    legend: { show: false },
  }), [])

  return (
    <>
      {loading ? <div className="text-center py-4 text-muted"><Spinner animation="border" size="sm" /></div> : (
        <Row className="g-3">
          <Col lg={7}>
            <h6 className="fw-semibold d-flex align-items-center gap-2"><IconifyIcon icon="solar:fire-broken" className="text-danger" />Probability × Impact</h6>
            {risks.length === 0 ? <InfoAlert variant="info" className="mb-0">No risks to plot.</InfoAlert> : <ReactApexChart options={options} series={series} type="heatmap" height={320} />}
          </Col>
          <Col lg={5}>
            <h6 className="fw-semibold d-flex align-items-center gap-2"><IconifyIcon icon="solar:bolt-broken" className="text-warning" />Exposure</h6>
            <Card className="border"><CardBody className="py-2">
              <div className="d-flex justify-content-between"><span className="text-muted small">Total schedule exposure</span><span className="fw-semibold">{exposure?.total_schedule_days ?? exposure?.total_exposure_days ?? '—'} d</span></div>
              <div className="d-flex justify-content-between"><span className="text-muted small">Total cost exposure</span><span className="fw-semibold">{exposure?.total_cost != null ? formatAmount(exposure.total_cost) : (exposure?.total_cost_exposure != null ? formatAmount(exposure.total_cost_exposure) : '—')}</span></div>
              <div className="d-flex justify-content-between"><span className="text-muted small">Open risks</span><span className="fw-semibold">{exposure?.open_count ?? risks.filter((r) => r.status !== 'closed').length}</span></div>
            </CardBody></Card>
            {Array.isArray(exposure?.top_risks) && exposure.top_risks.length > 0 && (
              <div className="mt-2">
                <div className="text-muted small mb-1">Top risks</div>
                {exposure.top_risks.slice(0, 5).map((t, idx) => (<div key={t.id || idx} className="d-flex justify-content-between border rounded px-2 py-1 mb-1"><span className="fs-13">{t.title || t.risk_ref}</span><Badge bg={scoreVariant(Number(t.inherent_score) || 0)}>{t.inherent_score ?? '—'}</Badge></div>))}
              </div>
            )}
          </Col>
        </Row>
      )}
    </>
  )
}

// ── Issues ──
const IssuesView = ({ projectCode, companyId, can }) => {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(false)
  const [selected, setSelected] = useState(null)
  const modal = useModal()
  const load = useCallback(async () => { setLoading(true); try { const d = await issueApi.list(projectCode); setRows(d?.results || []) } catch (err) { showToast(err.message, 'danger') } finally { setLoading(false) } }, [projectCode])
  useEffect(() => { load() }, [load])
  const remove = async (r) => { try { await issueApi.remove(r.id); showToast('Issue deleted.', 'success'); load() } catch (err) { showToast(err.message, 'danger') } }
  return (
    <>
      <div className="d-flex justify-content-end mb-2">{can.create && <AppButton variant="primary" size="sm" icon="solar:add-circle-broken" onClick={() => { setSelected(null); modal.show() }}>New Issue</AppButton>}</div>
      {loading ? <div className="text-center py-4 text-muted"><Spinner animation="border" size="sm" /></div> : rows.length === 0 ? <InfoAlert variant="info" className="mb-0">No issues.</InfoAlert> : (
        <Table responsive bordered hover className="align-middle mb-0"><thead className="bg-light-subtle"><tr className="text-muted" style={{ fontSize: '0.78rem' }}><th>Ref</th><th>Title</th><th>Severity</th><th>Priority</th><th>Status</th><th>Due</th><th className="text-end">Actions</th></tr></thead><tbody>
          {rows.map((r) => (<tr key={r.id}><td className="font-monospace small">{r.issue_ref}</td><td className="fw-medium">{r.title}</td><td><Badge bg={r.severity === 'critical' || r.severity === 'high' ? 'danger' : r.severity === 'medium' ? 'warning' : 'secondary'} className="text-capitalize">{r.severity}</Badge></td><td className="text-capitalize">{r.priority || '—'}</td><td><StatusBadge value={r.status} /></td><td className="small">{r.due_date || '—'}</td><td className="text-end text-nowrap">{can.update && <AppButton variant="soft-secondary" size="sm" icon="solar:pen-2-broken" onClick={() => { setSelected(r); modal.show() }} />}{can.delete && <AppButton variant="soft-danger" size="sm" icon="solar:trash-bin-trash-broken" className="ms-1" onClick={() => remove(r)} />}</td></tr>))}
        </tbody></Table>
      )}
      <IssueModal show={modal.open} onHide={modal.hide} projectCode={projectCode} companyId={companyId} record={selected} onSuccess={load} />
    </>
  )
}

const IssueModal = ({ show, onHide, projectCode, companyId, record, onSuccess }) => {
  const isEdit = Boolean(record)
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)
  useEffect(() => { if (!show) return; setForm({ title: record?.title || '', description: record?.description || '', severity: record?.severity || 'medium', status: record?.status || 'open', due_date: record?.due_date || '' }) }, [show, record])
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))
  const submit = async (e) => {
    e.preventDefault()
    if (!form.title?.trim()) return showToast('Title is required.', 'danger')
    setSubmitting(true)
    try {
      const body = { title: form.title.trim(), description: form.description, severity: form.severity, status: form.status, due_date: form.due_date || null }
      if (isEdit) await issueApi.update(record.id, body); else await issueApi.create({ company: companyId, level: 'project', project: projectCode, ...body })
      showToast(`Issue ${isEdit ? 'updated' : 'created'}.`, 'success'); onSuccess(); onHide()
    } catch (err) { showToast(err.message || 'Failed to save issue.', 'danger') } finally { setSubmitting(false) }
  }
  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton><Modal.Title className="fs-16 fw-semibold text-primary">{isEdit ? 'Edit Issue' : 'New Issue'}</Modal.Title></Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <div className="mb-3"><Form.Label>Title <span className="text-danger">*</span></Form.Label><Form.Control value={form.title} onChange={(e) => set('title', e.target.value)} autoFocus /></div>
          <Row className="g-3">
            <Col md={6}><UniversalSearchableDropdown options={SEVERITY} value={form.severity} label="Severity" onChange={(e) => set('severity', e.target.value)} showIcon={false} hidePlaceholderOption /></Col>
            <Col md={6}><Form.Label>Due Date</Form.Label><Form.Control type="date" value={form.due_date} onChange={(e) => set('due_date', e.target.value)} /></Col>
            <Col md={12}><Form.Label>Description</Form.Label><Form.Control as="textarea" rows={2} value={form.description} onChange={(e) => set('description', e.target.value)} /></Col>
          </Row>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2"><Button variant="light" onClick={onHide} disabled={submitting}>Cancel</Button><Button variant="primary" type="submit" disabled={submitting}>{submitting ? (<><Spinner size="sm" className="me-2" />Saving…</>) : isEdit ? 'Save' : 'Create'}</Button></Modal.Footer>
      </Form>
    </Modal>
  )
}

// ── Assumptions / Constraints ──
const LogsView = ({ projectCode, companyId, can }) => {
  const [assumptions, setAssumptions] = useState([])
  const [constraints, setConstraints] = useState([])
  const aModal = useModal()
  const cModal = useModal()
  const loadA = useCallback(async () => { try { const d = await assumptionApi.list(companyId, projectCode); setAssumptions(d?.results || d || []) } catch { /* */ } }, [companyId, projectCode])
  const loadC = useCallback(async () => { try { const d = await constraintApi.list(companyId, projectCode); setConstraints(d?.results || d || []) } catch { /* */ } }, [companyId, projectCode])
  useEffect(() => { loadA(); loadC() }, [loadA, loadC])
  return (
    <Row className="g-3">
      <Col lg={6}>
        <div className="d-flex justify-content-between align-items-center mb-2"><h6 className="mb-0 fw-semibold">Assumptions</h6>{can.create && <AppButton variant="soft-primary" size="sm" icon="solar:add-circle-broken" onClick={aModal.show}>Add</AppButton>}</div>
        {assumptions.length === 0 ? <span className="text-muted small">None.</span> : assumptions.map((a) => (<div key={a.id} className="border rounded px-2 py-1 mb-1"><div className="fs-13">{a.statement}</div><div className="text-muted small">Validity: {a.validity} · {a.status}</div></div>))}
      </Col>
      <Col lg={6}>
        <div className="d-flex justify-content-between align-items-center mb-2"><h6 className="mb-0 fw-semibold">Constraints</h6>{can.create && <AppButton variant="soft-primary" size="sm" icon="solar:add-circle-broken" onClick={cModal.show}>Add</AppButton>}</div>
        {constraints.length === 0 ? <span className="text-muted small">None.</span> : constraints.map((c) => (<div key={c.id} className="border rounded px-2 py-1 mb-1"><div className="fs-13">{c.description}</div><div className="text-muted small text-capitalize">{c.constraint_type} · {c.severity} · {c.status}</div></div>))}
      </Col>
      <ScopedLogModal show={aModal.open} onHide={aModal.hide} kind="assumption" projectCode={projectCode} companyId={companyId} onSuccess={loadA} />
      <ScopedLogModal show={cModal.open} onHide={cModal.hide} kind="constraint" projectCode={projectCode} companyId={companyId} onSuccess={loadC} />
    </Row>
  )
}

const ScopedLogModal = ({ show, onHide, kind, projectCode, companyId, onSuccess }) => {
  const isAssumption = kind === 'assumption'
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)
  useEffect(() => { if (show) setForm(isAssumption ? { statement: '', validity: 'pending', impact_if_false: '', status: 'open' } : { constraint_type: 'time', description: '', severity: 'medium', status: 'active' }) }, [show, isAssumption])
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))
  const submit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const api = isAssumption ? assumptionApi : constraintApi
      await api.create({ company: companyId, level: 'project', project: projectCode, ...form })
      showToast(`${isAssumption ? 'Assumption' : 'Constraint'} added.`, 'success'); onSuccess(); onHide()
    } catch (err) { showToast(err.message || 'Failed to save.', 'danger') } finally { setSubmitting(false) }
  }
  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton><Modal.Title className="fs-16 fw-semibold text-primary">Add {isAssumption ? 'Assumption' : 'Constraint'}</Modal.Title></Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          {isAssumption ? (
            <>
              <div className="mb-3"><Form.Label>Statement</Form.Label><Form.Control as="textarea" rows={2} value={form.statement} onChange={(e) => set('statement', e.target.value)} autoFocus /></div>
              <div className="mb-3"><Form.Label>Validity</Form.Label><Form.Select value={form.validity} onChange={(e) => set('validity', e.target.value)}><option value="pending">Pending</option><option value="valid">Valid</option><option value="invalid">Invalid</option></Form.Select></div>
              <div><Form.Label>Impact if false</Form.Label><Form.Control as="textarea" rows={2} value={form.impact_if_false} onChange={(e) => set('impact_if_false', e.target.value)} /></div>
            </>
          ) : (
            <>
              <div className="mb-3"><Form.Label>Type</Form.Label><Form.Select value={form.constraint_type} onChange={(e) => set('constraint_type', e.target.value)}><option value="time">Time</option><option value="cost">Cost</option><option value="scope">Scope</option><option value="quality">Quality</option><option value="resource">Resource</option></Form.Select></div>
              <div className="mb-3"><Form.Label>Description</Form.Label><Form.Control as="textarea" rows={2} value={form.description} onChange={(e) => set('description', e.target.value)} autoFocus /></div>
              <div><UniversalSearchableDropdown options={SEVERITY} value={form.severity} label="Severity" onChange={(e) => set('severity', e.target.value)} showIcon={false} hidePlaceholderOption /></div>
            </>
          )}
        </Modal.Body>
        <Modal.Footer className="bg-light py-2"><Button variant="light" onClick={onHide} disabled={submitting}>Cancel</Button><Button variant="primary" type="submit" disabled={submitting}>{submitting ? (<><Spinner size="sm" className="me-2" />Saving…</>) : 'Add'}</Button></Modal.Footer>
      </Form>
    </Modal>
  )
}

// ── Lessons ──
const LessonsView = ({ projectCode, companyId, can }) => {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(false)
  const modal = useModal()
  const load = useCallback(async () => { setLoading(true); try { const d = await lessonApi.list(companyId, projectCode); setRows(d?.results || d || []) } catch (err) { showToast(err.message, 'danger') } finally { setLoading(false) } }, [companyId, projectCode])
  useEffect(() => { load() }, [load])
  const remove = async (r) => { try { await lessonApi.remove(r.id); showToast('Lesson removed.', 'success'); load() } catch (err) { showToast(err.message, 'danger') } }
  return (
    <>
      <div className="d-flex justify-content-end mb-2">{can.create && <AppButton variant="primary" size="sm" icon="solar:add-circle-broken" onClick={modal.show}>New Lesson</AppButton>}</div>
      {loading ? <div className="text-center py-4 text-muted"><Spinner animation="border" size="sm" /></div> : rows.length === 0 ? <InfoAlert variant="info" className="mb-0">No lessons captured.</InfoAlert> : (
        <div className="d-flex flex-column gap-2">
          {rows.map((l) => (
            <Card key={l.id} className="border"><CardBody className="py-2">
              <div className="d-flex justify-content-between"><span className="fw-semibold">{l.title}</span>{can.delete && <AppButton variant="soft-danger" size="sm" icon="solar:trash-bin-trash-broken" onClick={() => remove(l)} />}</div>
              {l.what_happened && <div className="text-muted small mt-1"><strong>What happened:</strong> {l.what_happened}</div>}
              {l.recommendation && <div className="text-muted small"><strong>Recommendation:</strong> {l.recommendation}</div>}
            </CardBody></Card>
          ))}
        </div>
      )}
      <LessonModal show={modal.open} onHide={modal.hide} projectCode={projectCode} companyId={companyId} onSuccess={load} />
    </>
  )
}

const LessonModal = ({ show, onHide, projectCode, companyId, onSuccess }) => {
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)
  useEffect(() => { if (show) setForm({ title: '', what_happened: '', what_to_improve: '', recommendation: '' }) }, [show])
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))
  const submit = async (e) => {
    e.preventDefault()
    if (!form.title?.trim()) return showToast('Title is required.', 'danger')
    setSubmitting(true)
    try { await lessonApi.create({ company: companyId, project: projectCode, title: form.title.trim(), what_happened: form.what_happened, what_to_improve: form.what_to_improve, recommendation: form.recommendation }); showToast('Lesson captured.', 'success'); onSuccess(); onHide() }
    catch (err) { showToast(err.message || 'Failed to save lesson.', 'danger') } finally { setSubmitting(false) }
  }
  return (
    <Modal show={show} onHide={onHide} centered backdrop="static" size="lg">
      <Modal.Header closeButton><Modal.Title className="fs-16 fw-semibold text-primary">Capture Lesson</Modal.Title></Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <div className="mb-3"><Form.Label>Title <span className="text-danger">*</span></Form.Label><Form.Control value={form.title} onChange={(e) => set('title', e.target.value)} autoFocus /></div>
          <div className="mb-3"><Form.Label>What happened</Form.Label><Form.Control as="textarea" rows={2} value={form.what_happened} onChange={(e) => set('what_happened', e.target.value)} /></div>
          <div className="mb-3"><Form.Label>What to improve</Form.Label><Form.Control as="textarea" rows={2} value={form.what_to_improve} onChange={(e) => set('what_to_improve', e.target.value)} /></div>
          <div><Form.Label>Recommendation</Form.Label><Form.Control as="textarea" rows={2} value={form.recommendation} onChange={(e) => set('recommendation', e.target.value)} /></div>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2"><Button variant="light" onClick={onHide} disabled={submitting}>Cancel</Button><Button variant="primary" type="submit" disabled={submitting}>{submitting ? (<><Spinner size="sm" className="me-2" />Saving…</>) : 'Save'}</Button></Modal.Footer>
      </Form>
    </Modal>
  )
}

export default RiskTab
