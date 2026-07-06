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
import useModulePermissions from '@/hooks/useModulePermissions'
import AccessDeniedView from '@/components/guards/AccessDeniedView'
import useModuleUtils from '@/hooks/useModuleUtils'
import useOpt from '@/hooks/useOpt'
import { riskApi, riskResponseApi, riskAnalyticsApi, issueApi, assumptionApi, constraintApi, lessonApi } from './utils/riskApi'

const ReactApexChart = dynamic(() => import('react-apexcharts'), { ssr: false })

const SEVERITY = ['low', 'medium', 'high', 'critical'].map((v) => ({ value: v, label: v[0].toUpperCase() + v.slice(1) }))
const SUB_TABS = [
  { eventKey: 'register', label: 'Register', icon: 'solar:danger-triangle-broken' },
  { eventKey: 'matrix', label: 'Matrix & Exposure', icon: 'solar:fire-broken' },
  { eventKey: 'issues', label: 'Issues', icon: 'solar:bug-broken' },
  { eventKey: 'logs', label: 'Assumptions / Constraints', icon: 'solar:clipboard-list-broken' },
  { eventKey: 'lessons', label: 'Lessons', icon: 'solar:lightbulb-broken' },
]

const scoreVariant = (s) => (s >= 15 ? 'danger' : s >= 8 ? 'warning' : s > 0 ? 'success' : 'secondary')

const RiskTab = ({ projectCode, companyId }) => {
  const [activeTab, setActiveTab] = useState('register')
  const [scheduleId, setScheduleId] = useState('')

  const { loading: permissionsLoading, can } = useModulePermissions('project-risk', [
    'view',
    'create',
    'update',
    'delete',
  ])

  // Fetch dropdown data using the useModuleUtils hook with skipMount: true
  const {
    threat_type = {},
    response_strategy = {},
    risk_status = {},
    probability_levels = {},
    impact_levels = {},
    risk_categories = [],
    employee = [],
    project_schedules = [],
    schedule_task = [],
  } = useModuleUtils(
    riskApi.utils,
    {
      threat_type: { default: {}, deps: [projectCode] },
      response_strategy: { default: {}, deps: [projectCode] },
      risk_status: { default: {}, deps: [projectCode] },
      probability_levels: { default: {}, deps: [projectCode] },
      impact_levels: { default: {}, deps: [projectCode] },
      companies: { default: [], deps: [projectCode] },
      portfolio: { default: [], deps: [projectCode] },
      risk_categories: { default: [], deps: [projectCode] },
      employee: { default: [], deps: [projectCode] },
      project_schedules: { default: [], deps: [projectCode] },
      schedule_task: { default: [], deps: [projectCode, scheduleId] },
    },
    {
      skipMount: true,
    }
  )

  const threatTypeOptions = useOpt(threat_type)
  const responseStrategyOptions = useOpt(response_strategy)
  const riskStatusOptions = useOpt(risk_status)
  const probabilityLevelOptions = useOpt(probability_levels)
  const impactLevelOptions = useOpt(impact_levels)
  const riskCategoryOptions = useOpt(risk_categories, 'id', 'name')
  const employeeOptions = useOpt(employee, 'employee_id', 'employee_full_name')
  const projectScheduleOptions = useOpt(project_schedules, 'id', 'title')
  const scheduleTaskOptions = useOpt(schedule_task, 'id', 'task_name')

  if (!companyId) return <InfoAlert variant="info">Open this project from the <strong>Projects</strong> list so the workspace knows its company.</InfoAlert>
  if (permissionsLoading) return <div className="text-center py-5 text-muted"><Spinner animation="border" size="sm" className="me-2" />Checking permissions…</div>
  if (!can.view) return <AccessDeniedView tabName="Risk" />

  return (
    <Card className="border">
      <CardTabs tabs={SUB_TABS} activeKey={activeTab} onSelect={setActiveTab} />
      <CardBody>
        {activeTab === 'register' && (
          <RegisterView
            projectCode={projectCode}
            companyId={companyId}
            can={can}
            threatTypeOptions={threatTypeOptions}
            responseStrategyOptions={responseStrategyOptions}
            riskStatusOptions={riskStatusOptions}
            probabilityLevelOptions={probabilityLevelOptions}
            impactLevelOptions={impactLevelOptions}
            riskCategoryOptions={riskCategoryOptions}
            employeeOptions={employeeOptions}
            projectScheduleOptions={projectScheduleOptions}
            scheduleTaskOptions={scheduleTaskOptions}
            setScheduleId={setScheduleId}
          />
        )}
        {activeTab === 'matrix' && <MatrixView projectCode={projectCode} companyId={companyId} />}
        {activeTab === 'issues' && <IssuesView projectCode={projectCode} companyId={companyId} can={can} />}
        {activeTab === 'logs' && <LogsView projectCode={projectCode} companyId={companyId} can={can} />}
        {activeTab === 'lessons' && <LessonsView projectCode={projectCode} companyId={companyId} can={can} />}
      </CardBody>
    </Card>
  )
}

// ── Register ──
const RegisterView = ({
  projectCode,
  companyId,
  can,
  threatTypeOptions,
  responseStrategyOptions,
  riskStatusOptions,
  probabilityLevelOptions,
  impactLevelOptions,
  riskCategoryOptions,
  employeeOptions,
  projectScheduleOptions,
  scheduleTaskOptions,
  setScheduleId,
}) => {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(false)
  const [selected, setSelected] = useState(null)
  const editModal = useModal()
  const assessModal = useModal()
  const respModal = useModal()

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
                  {can.update && <AppButton variant="soft-info" size="sm" icon="solar:scale-broken" title="Assess" onClick={() => { setSelected(r); assessModal.show() }} />}
                  {can.update && <AppButton variant="soft-primary" size="sm" icon="solar:shield-check-broken" title="Responses" className="ms-1" onClick={() => { setSelected(r); respModal.show() }} />}
                  {can.update && <AppButton variant="soft-secondary" size="sm" icon="solar:pen-2-broken" title="Edit" className="ms-1" onClick={() => { setSelected(r); editModal.show() }} />}
                  {can.update && r.status !== 'closed' && <AppButton variant="soft-success" size="sm" icon="solar:check-circle-broken" title="Close" className="ms-1" onClick={() => act(() => riskApi.close(r.id, { closure_reason: 'Closed from register' }), 'Risk closed.')} />}
                  {can.delete && <AppButton variant="soft-danger" size="sm" icon="solar:trash-bin-trash-broken" title="Delete" className="ms-1" onClick={() => act(() => riskApi.remove(r.id), 'Risk deleted.')} />}
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
      <RiskModal
        show={editModal.open}
        onHide={editModal.hide}
        projectCode={projectCode}
        companyId={companyId}
        record={selected}
        onSuccess={load}
        threatTypeOptions={threatTypeOptions}
        responseStrategyOptions={responseStrategyOptions}
        riskStatusOptions={riskStatusOptions}
        probabilityLevelOptions={probabilityLevelOptions}
        impactLevelOptions={impactLevelOptions}
        riskCategoryOptions={riskCategoryOptions}
        employeeOptions={employeeOptions}
        projectScheduleOptions={projectScheduleOptions}
        scheduleTaskOptions={scheduleTaskOptions}
        setScheduleId={setScheduleId}
      />
      <AssessModal
        show={assessModal.open}
        onHide={assessModal.hide}
        risk={selected}
        onSuccess={load}
        probabilityLevelOptions={probabilityLevelOptions}
        impactLevelOptions={impactLevelOptions}
      />
      <ResponsesModal
        show={respModal.open}
        onHide={respModal.hide}
        risk={selected}
        can={can}
        responseStrategyOptions={responseStrategyOptions}
      />
    </>
  )
}

const RiskModal = ({
  show,
  onHide,
  projectCode,
  companyId,
  record,
  onSuccess,
  threatTypeOptions,
  responseStrategyOptions,
  riskStatusOptions,
  probabilityLevelOptions,
  impactLevelOptions,
  riskCategoryOptions,
  employeeOptions,
  projectScheduleOptions,
  scheduleTaskOptions,
  setScheduleId,
}) => {
  const isEdit = Boolean(record)
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!show) return
    const scheduleVal = record?.project_schedule ? String(record.project_schedule) : ''
    setScheduleId(scheduleVal)
    setForm({
      title: record?.title || '',
      risk_type: record?.risk_type || 'threat',
      description: record?.description || '',
      probability_level: String(record?.probability_level || 3),
      impact_level: String(record?.impact_level || 3),
      status: record?.status || 'identified',
      response_strategy: record?.response_strategy || '',
      schedule_impact_days: record?.schedule_impact_days ?? '',
      cost_impact_amount: record?.cost_impact_amount ?? '',
      category: record?.category ? String(record.category) : '',
      owner: record?.owner ? String(record.owner) : '',
      project_schedule: scheduleVal,
      schedule_task: record?.schedule_task ? String(record.schedule_task) : '',
    })
  }, [show, record, setScheduleId])

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  const handleScheduleChange = (e) => {
    const val = e.target.value
    setScheduleId(val)
    setForm((f) => ({
      ...f,
      project_schedule: val,
      schedule_task: '',
    }))
  }

  const submit = async (e) => {
    e.preventDefault()
    if (!form.title?.trim()) return showToast('Title is required.', 'danger')
    setSubmitting(true)
    try {
      const body = {
        title: form.title.trim(),
        risk_type: form.risk_type,
        description: form.description,
        probability_level: Number(form.probability_level),
        impact_level: Number(form.impact_level),
        status: form.status,
        response_strategy: form.response_strategy || null,
        schedule_impact_days: form.schedule_impact_days === '' ? null : Number(form.schedule_impact_days),
        cost_impact_amount: form.cost_impact_amount === '' ? null : Number(form.cost_impact_amount),
        category: form.category || null,
        owner: form.owner || null,
        project_schedule: form.project_schedule || null,
        schedule_task: form.schedule_task || null,
      }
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
            <Col md={4}><UniversalSearchableDropdown options={threatTypeOptions} value={form.risk_type} label="Type" onChange={(e) => set('risk_type', e.target.value)} showIcon={false} hidePlaceholderOption /></Col>
            <Col md={12}><Form.Label>Description</Form.Label><Form.Control as="textarea" rows={2} value={form.description} onChange={(e) => set('description', e.target.value)} /></Col>
            <Col md={3}><UniversalSearchableDropdown options={probabilityLevelOptions} value={form.probability_level} label="Probability" onChange={(e) => set('probability_level', e.target.value)} showIcon={false} hidePlaceholderOption /></Col>
            <Col md={3}><UniversalSearchableDropdown options={impactLevelOptions} value={form.impact_level} label="Impact" onChange={(e) => set('impact_level', e.target.value)} showIcon={false} hidePlaceholderOption /></Col>
            <Col md={6}><UniversalSearchableDropdown options={responseStrategyOptions} value={form.response_strategy} label="Response Strategy" onChange={(e) => set('response_strategy', e.target.value)} placeholder="None" showIcon={false} /></Col>
            <Col md={4}><UniversalSearchableDropdown options={riskStatusOptions} value={form.status} label="Status" onChange={(e) => set('status', e.target.value)} showIcon={false} hidePlaceholderOption /></Col>
            <Col md={4}><Form.Label>Schedule Impact (d)</Form.Label><Form.Control type="number" value={form.schedule_impact_days} onChange={(e) => set('schedule_impact_days', e.target.value)} /></Col>
            <Col md={4}><Form.Label>Cost Impact</Form.Label><Form.Control type="number" value={form.cost_impact_amount} onChange={(e) => set('cost_impact_amount', e.target.value)} /></Col>
            
            <Col md={6}>
              <UniversalSearchableDropdown
                options={riskCategoryOptions}
                value={form.category || ''}
                label="Category"
                onChange={(e) => set('category', e.target.value)}
                placeholder="Optional"
                showIcon={false}
              />
            </Col>
            <Col md={6}>
              <UniversalSearchableDropdown
                options={employeeOptions}
                value={form.owner || ''}
                label="Owner"
                onChange={(e) => set('owner', e.target.value)}
                placeholder="Optional"
                showIcon={false}
              />
            </Col>
            <Col md={6}>
              <UniversalSearchableDropdown
                options={projectScheduleOptions}
                value={form.project_schedule || ''}
                label="Linked Schedule"
                onChange={handleScheduleChange}
                placeholder="Optional"
                showIcon={false}
              />
            </Col>
            <Col md={6}>
              <UniversalSearchableDropdown
                options={scheduleTaskOptions}
                value={form.schedule_task || ''}
                label="Linked Task"
                onChange={(e) => set('schedule_task', e.target.value)}
                placeholder="Optional"
                showIcon={false}
                disabled={!form.project_schedule}
              />
            </Col>
          </Row>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2"><Button variant="light" onClick={onHide} disabled={submitting}>Cancel</Button><Button variant="primary" type="submit" disabled={submitting}>{submitting ? (<><Spinner size="sm" className="me-2" />Saving…</>) : isEdit ? 'Save' : 'Create'}</Button></Modal.Footer>
      </Form>
    </Modal>
  )
}

const AssessModal = ({ show, onHide, risk, onSuccess, probabilityLevelOptions, impactLevelOptions }) => {
  const [p, setP] = useState('3')
  const [i, setI] = useState('3')
  const [submitting, setSubmitting] = useState(false)
  useEffect(() => { if (show && risk) { setP(String(risk.probability_level || 3)); setI(String(risk.impact_level || 3)) } }, [show, risk])
  const submit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try { await riskApi.assess(risk.id, { probability_level: Number(p), impact_level: Number(i) }); showToast('Risk assessed.', 'success'); onSuccess(); onHide() }
    catch (err) { showToast(err.message || 'Failed to assess.', 'danger') } finally { setSubmitting(false) }
  }
  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton><Modal.Title className="fs-16 fw-semibold text-primary">Assess Risk</Modal.Title></Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <Row className="g-3">
            <Col md={6}><UniversalSearchableDropdown options={probabilityLevelOptions} value={p} label="Probability" onChange={(e) => setP(e.target.value)} showIcon={false} hidePlaceholderOption /></Col>
            <Col md={6}><UniversalSearchableDropdown options={impactLevelOptions} value={i} label="Impact" onChange={(e) => setI(e.target.value)} showIcon={false} hidePlaceholderOption /></Col>
          </Row>
          <div className="mt-2 text-muted small">Score: <Badge bg={scoreVariant(Number(p) * Number(i))}>{Number(p) * Number(i)}</Badge></div>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2"><Button variant="light" onClick={onHide} disabled={submitting}>Cancel</Button><Button variant="primary" type="submit" disabled={submitting}>{submitting ? (<><Spinner size="sm" className="me-2" />Saving…</>) : 'Assess'}</Button></Modal.Footer>
      </Form>
    </Modal>
  )
}

const ResponsesModal = ({ show, onHide, risk, can, responseStrategyOptions }) => {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(false)
  const [adding, setAdding] = useState(false)
  const [form, setForm] = useState({ response_kind: 'mitigate', action_description: '', due_date: '' })
  const load = useCallback(async () => { if (!risk) return; setLoading(true); try { const d = await riskResponseApi.list(risk.id); setRows(d?.results || d || []) } catch (err) { showToast(err.message, 'danger') } finally { setLoading(false) } }, [risk])
  useEffect(() => { if (show) load() }, [show, load])
  const add = async (e) => {
    e.preventDefault()
    if (!form.action_description.trim()) return showToast('Describe the action.', 'danger')
    setAdding(true)
    try { await riskResponseApi.create({ risk: risk.id, response_kind: form.response_kind, action_description: form.action_description.trim(), due_date: form.due_date || null }); showToast('Response added.', 'success'); setForm({ response_kind: 'mitigate', action_description: '', due_date: '' }); load() }
    catch (err) { showToast(err.message || 'Failed to add response.', 'danger') } finally { setAdding(false) }
  }
  const remove = async (r) => { try { await riskResponseApi.remove(r.id); showToast('Removed.', 'success'); load() } catch (err) { showToast(err.message, 'danger') } }
  return (
    <Modal show={show} onHide={onHide} centered backdrop="static" size="lg">
      <Modal.Header closeButton><Modal.Title className="fs-16 fw-semibold text-primary">Responses · {risk?.risk_ref}</Modal.Title></Modal.Header>
      <Modal.Body>
        {loading ? <div className="text-muted small"><Spinner size="sm" animation="border" className="me-2" />Loading…</div> : rows.length === 0 ? <span className="text-muted small">No responses yet.</span> : (
          <Table responsive bordered className="align-middle mb-3"><thead className="bg-light-subtle"><tr className="text-muted" style={{ fontSize: '0.78rem' }}><th>Kind</th><th>Action</th><th>Due</th><th>Status</th>{can.update && <th></th>}</tr></thead><tbody>
            {rows.map((r) => (<tr key={r.id}><td className="text-capitalize">{r.response_kind}</td><td>{r.action_description}</td><td className="small">{r.due_date || '—'}</td><td><StatusBadge value={r.status} /></td>{can.update && <td className="text-end"><AppButton variant="soft-danger" size="sm" icon="solar:trash-bin-trash-broken" onClick={() => remove(r)} /></td>}</tr>))}
          </tbody></Table>
        )}
        {can.create && (
          <Form onSubmit={add} className="border-top pt-3">
            <Row className="g-2 align-items-end">
              <Col md={3}><UniversalSearchableDropdown options={responseStrategyOptions} value={form.response_kind} label="Kind" onChange={(e) => setForm((f) => ({ ...f, response_kind: e.target.value }))} showIcon={false} hidePlaceholderOption /></Col>
              <Col md={5}><Form.Label>Action</Form.Label><Form.Control value={form.action_description} onChange={(e) => setForm((f) => ({ ...f, action_description: e.target.value }))} /></Col>
              <Col md={2}><Form.Label>Due</Form.Label><Form.Control type="date" value={form.due_date} onChange={(e) => setForm((f) => ({ ...f, due_date: e.target.value }))} /></Col>
              <Col md={2}><AppButton variant="primary" size="sm" type="submit" icon="solar:add-circle-broken" loading={adding}>Add</AppButton></Col>
            </Row>
          </Form>
        )}
      </Modal.Body>
      <Modal.Footer className="bg-light py-2"><Button variant="light" onClick={onHide}>Close</Button></Modal.Footer>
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
  const load = useCallback(async () => { setLoading(true); try { const d = await issueApi.list(companyId, projectCode); setRows(d?.results || []) } catch (err) { showToast(err.message, 'danger') } finally { setLoading(false) } }, [companyId, projectCode])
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
