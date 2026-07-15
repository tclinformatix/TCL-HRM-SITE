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
import EntityLink from '@/components/planning/EntityLink'
import { dprApi, equipmentLogApi, materialReconciliationApi, productivityNormApi, lookupApi } from '../../utils/constructionApi'
import LookupSelect from '../../components/LookupSelect'
import AccessDeniedView from '@/components/guards/AccessDeniedView'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import useModulePermissions from '@/hooks/useModulePermissions'

const SUB_TABS = [
  { eventKey: 'dpr', label: 'Daily Progress', icon: 'solar:notebook-broken' },
  { eventKey: 'equipment', label: 'Equipment', icon: 'solar:wheel-broken' },
  { eventKey: 'reconciliation', label: 'Material Recon', icon: 'solar:scale-broken' },
  { eventKey: 'norms', label: 'Productivity', icon: 'solar:graph-new-broken' },
]
const WEATHER = ['clear', 'cloudy', 'rain', 'storm', 'extreme_heat']

const SiteTab = ({ companyId, projectOptions }) => {
  const { loading: permissionsLoading, can } = useModulePermissions('construction-site')
  const [apiError, setApiError] = useState(null)
  const [activeTab, setActiveTab] = useState('dpr')
  const [project, setProject] = useState('')

  if (!can.view && !permissionsLoading) {
    return <AccessDeniedView tabName="Site Execution" />
  }

  return (
    <ModuleStateGuard
      apiError={apiError}
      setApiError={setApiError}
      initLoading={permissionsLoading}
      subName="Planning & Forecasting"
      title="Site Execution"
      message="Checking permissions…"
    >
      <Row className="g-2 align-items-end mb-3">
        <Col xs={12} sm={6} md={4}><Form.Label className="mb-1 small">Project filter</Form.Label><UniversalSearchableDropdown options={[{ value: '', label: 'All projects' }, ...projectOptions]} value={project} onChange={(e) => setProject(e.target.value)} placeholder="All projects" showIcon={false} /></Col>
      </Row>
      <Card className="border">
        <CardTabs tabs={SUB_TABS} activeKey={activeTab} onSelect={setActiveTab} />
        <CardBody>
          {activeTab === 'dpr' && <DprView companyId={companyId} project={project} projectOptions={projectOptions} can={can} />}
          {activeTab === 'equipment' && <EquipmentView companyId={companyId} project={project} projectOptions={projectOptions} can={can} />}
          {activeTab === 'reconciliation' && <ReconView companyId={companyId} project={project} projectOptions={projectOptions} can={can} />}
          {activeTab === 'norms' && <NormsView companyId={companyId} projectOptions={projectOptions} can={can} />}
        </CardBody>
      </Card>
    </ModuleStateGuard>
  )
}

const DprView = ({ companyId, project, projectOptions, can }) => {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(false)
  const [acting, setActing] = useState(false)
  const createModal = useModal()
  const load = useCallback(async () => { setLoading(true); try { const d = await dprApi.list({ company_id: companyId, project_code: project }); setRows(d?.results || []) } catch (err) { showToast(err.message, 'danger') } finally { setLoading(false) } }, [companyId, project])
  useEffect(() => { load() }, [load])
  const act = async (fn, msg) => { setActing(true); try { await fn(); showToast(msg, 'success'); load() } catch (err) { showToast(err.message || 'Action failed.', 'danger') } finally { setActing(false) } }
  return (
    <>
      <div className="d-flex align-items-center justify-content-between mb-2"><h6 className="mb-0 fw-semibold">Daily Progress Reports</h6>{can.create && <AppButton variant="primary" size="sm" icon="solar:add-circle-broken" onClick={createModal.show}>New DPR</AppButton>}</div>
      {loading ? <div className="text-center py-4 text-muted"><Spinner animation="border" size="sm" /></div> : rows.length === 0 ? <InfoAlert variant="info" className="mb-0">No DPRs yet.</InfoAlert> : (
        <Table responsive bordered hover className="align-middle mb-0"><thead className="bg-light-subtle"><tr className="text-muted" style={{ fontSize: '0.76rem' }}><th>Date</th><th>Project</th><th>Weather</th><th>Lost Hrs</th><th>Delay Event</th><th>Status</th><th className="text-end">Actions</th></tr></thead>
          <tbody>{rows.map((r) => (
            <tr key={r.id}><td className="small">{r.report_date ? formatDate(r.report_date) : '—'}</td><td className="small">{r.project_code}</td><td className="text-capitalize small">{r.weather_display || r.weather || '—'}</td><td>{r.weather_lost_hours ?? 0}</td>
              <td>{r.delay_event_ref ? <EntityLink type="delay_event" id={r.delay_event_ref} projectCode={r.project_code} label="delay" /> : '—'}</td><td><StatusBadge value={r.status} status_display={r.status_display} /></td>
              <td className="text-end"><div className="d-flex gap-1 justify-content-end">
                {r.status === 'draft' && can.update && <AppButton variant="soft-warning" size="sm" icon="solar:plain-broken" loading={acting} onClick={() => act(() => dprApi.submit(r.id), 'DPR submitted (weather delay auto-created if any).')} title="Submit" />}
                {r.status === 'submitted' && can.update && <AppButton variant="soft-success" size="sm" icon="solar:check-circle-broken" loading={acting} onClick={() => act(() => dprApi.approve(r.id), 'DPR approved.')} title="Approve" />}
                {r.status === 'draft' && can.delete && <AppButton variant="soft-danger" size="sm" icon="solar:trash-bin-trash-broken" loading={acting} onClick={() => act(() => dprApi.remove(r.id), 'DPR deleted.')} title="Delete" />}
              </div></td>
            </tr>
          ))}</tbody>
        </Table>
      )}
      <CreateDprModal show={createModal.open} onHide={createModal.hide} companyId={companyId} projectOptions={projectOptions} onSaved={load} />
    </>
  )
}

const CreateDprModal = ({ show, onHide, companyId, projectOptions, onSaved }) => {
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)
  useEffect(() => { if (show) setForm({ weather: 'clear', report_date: new Date().toISOString().slice(0, 10) }) }, [show])
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))
  const submit = async (e) => {
    e.preventDefault()
    if (!form.project || !form.report_date) { showToast('Project and date are required.', 'warning'); return }
    setSubmitting(true)
    try { await dprApi.create({ company: companyId, project: form.project, report_date: form.report_date, location_ref: form.location_ref || '', weather: form.weather, weather_lost_hours: form.weather_lost_hours ? Number(form.weather_lost_hours) : 0, summary: form.summary || '', issues: form.issues || '' }); showToast('DPR created.', 'success'); onSaved(); onHide() }
    catch (err) { showToast(err.message || 'Failed to create DPR.', 'danger') } finally { setSubmitting(false) }
  }
  return (
    <Modal show={show} onHide={onHide} centered size="lg" backdrop="static">
      <Modal.Header closeButton><Modal.Title className="fs-16 fw-semibold text-primary">New Daily Progress Report</Modal.Title></Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <InfoAlert variant="info" className="mb-3"><IconifyIcon icon="solar:info-circle-broken" className="me-1" />Logging weather-lost hours auto-creates a Forecast weather DelayEvent on submit.</InfoAlert>
          <Row className="g-3">
            <Col md={6}><Form.Label>Project <span className="text-danger">*</span></Form.Label><UniversalSearchableDropdown options={projectOptions} value={form.project || ''} onChange={(e) => set('project', e.target.value)} placeholder="Select project" showIcon={false} /></Col>
            <Col md={3}><Form.Label>Date <span className="text-danger">*</span></Form.Label><Form.Control type="date" value={form.report_date || ''} onChange={(e) => set('report_date', e.target.value)} /></Col>
            <Col md={3}><Form.Label>Location</Form.Label><Form.Control value={form.location_ref || ''} onChange={(e) => set('location_ref', e.target.value)} /></Col>
            <Col md={4}><Form.Label>Weather</Form.Label><Form.Select value={form.weather} onChange={(e) => set('weather', e.target.value)}>{WEATHER.map((w) => <option key={w} value={w}>{w.replace(/_/g, ' ')}</option>)}</Form.Select></Col>
            <Col md={4}><Form.Label>Weather Lost Hours</Form.Label><Form.Control type="number" step="0.5" value={form.weather_lost_hours || ''} onChange={(e) => set('weather_lost_hours', e.target.value)} /></Col>
            <Col md={12}><Form.Label>Summary</Form.Label><Form.Control as="textarea" rows={2} value={form.summary || ''} onChange={(e) => set('summary', e.target.value)} /></Col>
            <Col md={12}><Form.Label>Issues</Form.Label><Form.Control as="textarea" rows={2} value={form.issues || ''} onChange={(e) => set('issues', e.target.value)} /></Col>
          </Row>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2"><Button variant="light" onClick={onHide} disabled={submitting}>Cancel</Button><Button variant="primary" type="submit" disabled={submitting}>{submitting ? 'Saving…' : 'Create'}</Button></Modal.Footer>
      </Form>
    </Modal>
  )
}

const EquipmentView = ({ companyId, project, projectOptions, can }) => {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(false)
  const createModal = useModal()
  const load = useCallback(async () => { setLoading(true); try { const d = await equipmentLogApi.list({ company_id: companyId, project_code: project }); setRows(d?.results || []) } catch (err) { showToast(err.message, 'danger') } finally { setLoading(false) } }, [companyId, project])
  useEffect(() => { load() }, [load])
  const remove = async (r) => { try { await equipmentLogApi.remove(r.id); showToast('Log deleted.', 'success'); load() } catch (err) { showToast(err.message, 'danger') } }
  const avgUtil = rows.length ? (rows.reduce((s, r) => s + (Number(r.utilisation_pct) || 0), 0) / rows.length).toFixed(1) : null
  return (
    <>
      <div className="d-flex align-items-center justify-content-between mb-2"><h6 className="mb-0 fw-semibold">Equipment Logs {avgUtil != null && <Badge bg="info" className="ms-2">Avg util {avgUtil}%</Badge>}</h6>{can.create && <AppButton variant="primary" size="sm" icon="solar:add-circle-broken" onClick={createModal.show}>New Log</AppButton>}</div>
      {loading ? <div className="text-center py-4 text-muted"><Spinner animation="border" size="sm" /></div> : rows.length === 0 ? <InfoAlert variant="info" className="mb-0">No equipment logs yet.</InfoAlert> : (
        <Table responsive bordered hover className="align-middle mb-0"><thead className="bg-light-subtle"><tr className="text-muted" style={{ fontSize: '0.76rem' }}><th>Date</th><th>Working</th><th>Idle</th><th>Breakdown</th><th>Util %</th><th>Fuel</th><th>Hire</th>{can.delete && <th />}</tr></thead>
          <tbody>{rows.map((r) => <tr key={r.id}><td className="small">{r.log_date ? formatDate(r.log_date) : '—'}</td><td>{r.working_hours ?? 0}h</td><td>{r.idle_hours ?? 0}h</td><td>{r.breakdown_hours ?? 0}h</td><td><Badge bg={Number(r.utilisation_pct) >= 75 ? 'success' : Number(r.utilisation_pct) >= 50 ? 'warning' : 'danger'}>{r.utilisation_pct ?? '—'}%</Badge></td><td className="small">{r.fuel_cost != null ? formatAmount(r.fuel_cost) : '—'}</td><td className="small">{r.hire_cost != null ? formatAmount(r.hire_cost) : '—'}</td>{can.delete && <td className="text-end"><AppButton variant="soft-danger" size="sm" icon="solar:trash-bin-trash-broken" onClick={() => remove(r)} /></td>}</tr>)}</tbody>
        </Table>
      )}
      <CreateEquipmentModal show={createModal.open} onHide={createModal.hide} companyId={companyId} projectOptions={projectOptions} onSaved={load} />
    </>
  )
}

const CreateEquipmentModal = ({ show, onHide, companyId, projectOptions, onSaved }) => {
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)
  useEffect(() => { if (show) setForm({ log_date: new Date().toISOString().slice(0, 10) }) }, [show])
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))
  const submit = async (e) => {
    e.preventDefault()
    if (!form.project || !form.resource) { showToast('Project and resource are required.', 'warning'); return }
    setSubmitting(true)
    try { await equipmentLogApi.create({ company: companyId, project: form.project, resource: form.resource, log_date: form.log_date, working_hours: form.working_hours ? Number(form.working_hours) : 0, idle_hours: form.idle_hours ? Number(form.idle_hours) : 0, breakdown_hours: form.breakdown_hours ? Number(form.breakdown_hours) : 0, fuel_qty: form.fuel_qty ? Number(form.fuel_qty) : null, fuel_cost: form.fuel_cost ? Number(form.fuel_cost) : null, hire_cost: form.hire_cost ? Number(form.hire_cost) : null, operator_ref: form.operator_ref || '', location_ref: form.location_ref || '' }); showToast('Equipment log created.', 'success'); onSaved(); onHide() }
    catch (err) { showToast(err.message || 'Failed to create log.', 'danger') } finally { setSubmitting(false) }
  }
  return (
    <Modal show={show} onHide={onHide} centered size="lg" backdrop="static">
      <Modal.Header closeButton><Modal.Title className="fs-16 fw-semibold text-primary">New Equipment Log</Modal.Title></Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <Row className="g-3">
            <Col md={6}><Form.Label>Project <span className="text-danger">*</span></Form.Label><UniversalSearchableDropdown options={projectOptions} value={form.project || ''} onChange={(e) => set('project', e.target.value)} placeholder="Select project" showIcon={false} /></Col>
            <Col md={3}><Form.Label>Resource (equip) <span className="text-danger">*</span></Form.Label><Form.Control value={form.resource || ''} onChange={(e) => set('resource', e.target.value)} placeholder="resource id" /></Col>
            <Col md={3}><Form.Label>Date</Form.Label><Form.Control type="date" value={form.log_date || ''} onChange={(e) => set('log_date', e.target.value)} /></Col>
            <Col md={4}><Form.Label>Working Hrs</Form.Label><Form.Control type="number" step="0.5" value={form.working_hours || ''} onChange={(e) => set('working_hours', e.target.value)} /></Col>
            <Col md={4}><Form.Label>Idle Hrs</Form.Label><Form.Control type="number" step="0.5" value={form.idle_hours || ''} onChange={(e) => set('idle_hours', e.target.value)} /></Col>
            <Col md={4}><Form.Label>Breakdown Hrs</Form.Label><Form.Control type="number" step="0.5" value={form.breakdown_hours || ''} onChange={(e) => set('breakdown_hours', e.target.value)} /></Col>
            <Col md={4}><Form.Label>Fuel Qty</Form.Label><Form.Control type="number" step="0.001" value={form.fuel_qty || ''} onChange={(e) => set('fuel_qty', e.target.value)} /></Col>
            <Col md={4}><Form.Label>Fuel Cost</Form.Label><Form.Control type="number" step="0.001" value={form.fuel_cost || ''} onChange={(e) => set('fuel_cost', e.target.value)} /></Col>
            <Col md={4}><Form.Label>Hire Cost</Form.Label><Form.Control type="number" step="0.001" value={form.hire_cost || ''} onChange={(e) => set('hire_cost', e.target.value)} /></Col>
          </Row>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2"><Button variant="light" onClick={onHide} disabled={submitting}>Cancel</Button><Button variant="primary" type="submit" disabled={submitting}>{submitting ? 'Saving…' : 'Create'}</Button></Modal.Footer>
      </Form>
    </Modal>
  )
}

const ReconView = ({ companyId, project, projectOptions, can }) => {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(false)
  const createModal = useModal()
  const load = useCallback(async () => { setLoading(true); try { const d = await materialReconciliationApi.list({ company_id: companyId, project_code: project }); setRows(d?.results || []) } catch (err) { showToast(err.message, 'danger') } finally { setLoading(false) } }, [companyId, project])
  useEffect(() => { load() }, [load])
  const remove = async (r) => { try { await materialReconciliationApi.remove(r.id); showToast('Record deleted.', 'success'); load() } catch (err) { showToast(err.message, 'danger') } }
  return (
    <>
      <div className="d-flex align-items-center justify-content-between mb-2"><h6 className="mb-0 fw-semibold">Material Reconciliation</h6>{can.create && <AppButton variant="primary" size="sm" icon="solar:add-circle-broken" onClick={createModal.show}>New</AppButton>}</div>
      {loading ? <div className="text-center py-4 text-muted"><Spinner animation="border" size="sm" /></div> : rows.length === 0 ? <InfoAlert variant="info" className="mb-0">No reconciliations yet.</InfoAlert> : (
        <Table responsive bordered hover className="align-middle mb-0"><thead className="bg-light-subtle"><tr className="text-muted" style={{ fontSize: '0.76rem' }}><th>Item</th><th>Theoretical</th><th>Issued</th><th>Consumed</th><th>Wastage</th><th>Wastage %</th><th>Value</th>{can.delete && <th />}</tr></thead>
          <tbody>{rows.map((r) => <tr key={r.id}><td className="small">{r.item_ref || r.boq_code || '—'}</td><td>{r.theoretical_qty ?? '—'}</td><td>{r.issued_qty ?? '—'}</td><td>{r.consumed_qty ?? '—'}</td><td>{r.wastage_qty ?? '—'}</td><td><Badge bg={Number(r.wastage_pct) > 5 ? 'danger' : Number(r.wastage_pct) > 2 ? 'warning' : 'success'}>{r.wastage_pct ?? '—'}%</Badge></td><td className="small">{r.wastage_value != null ? formatAmount(r.wastage_value) : '—'}</td>{can.delete && <td className="text-end"><AppButton variant="soft-danger" size="sm" icon="solar:trash-bin-trash-broken" onClick={() => remove(r)} /></td>}</tr>)}</tbody>
        </Table>
      )}
      <CreateReconModal show={createModal.open} onHide={createModal.hide} companyId={companyId} projectOptions={projectOptions} onSaved={load} />
    </>
  )
}

const CreateReconModal = ({ show, onHide, companyId, projectOptions, onSaved }) => {
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)
  useEffect(() => { if (show) setForm({}) }, [show])
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))
  const submit = async (e) => {
    e.preventDefault()
    if (!form.project || !form.issued_qty) { showToast('Project and issued qty are required.', 'warning'); return }
    setSubmitting(true)
    try { await materialReconciliationApi.create({ company: companyId, project: form.project, boq_line: form.boq_line || null, item_ref: form.item_ref || '', theoretical_qty: form.theoretical_qty ? Number(form.theoretical_qty) : null, issued_qty: Number(form.issued_qty), consumed_qty: form.consumed_qty ? Number(form.consumed_qty) : null, measured_output_qty: form.measured_output_qty ? Number(form.measured_output_qty) : null, period_from: form.period_from || null, period_to: form.period_to || null }); showToast('Reconciliation recorded.', 'success'); onSaved(); onHide() }
    catch (err) { showToast(err.message || 'Failed to record.', 'danger') } finally { setSubmitting(false) }
  }
  return (
    <Modal show={show} onHide={onHide} centered size="lg" backdrop="static">
      <Modal.Header closeButton><Modal.Title className="fs-16 fw-semibold text-primary">New Material Reconciliation</Modal.Title></Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <InfoAlert variant="info" className="mb-3"><IconifyIcon icon="solar:info-circle-broken" className="me-1" />Wastage qty / % / value compute automatically from theoretical vs consumed.</InfoAlert>
          <Row className="g-3">
            <Col md={6}><Form.Label>Project <span className="text-danger">*</span></Form.Label><UniversalSearchableDropdown options={projectOptions} value={form.project || ''} onChange={(e) => set('project', e.target.value)} placeholder="Select project" showIcon={false} /></Col>
            <Col md={6}><LookupSelect label="BOQ Line (optional)" fetcher={form.project ? () => lookupApi.boqLines(form.project) : null} fetchKey={`boq-${form.project}-${show}`} value={form.boq_line} onChange={(v) => set('boq_line', v)} placeholder="Select BOQ line" disabledHint="Select a project first" /></Col>
            <Col md={6}><Form.Label>Item Ref</Form.Label><Form.Control value={form.item_ref || ''} onChange={(e) => set('item_ref', e.target.value)} /></Col>
            <Col md={3}><Form.Label>Theoretical</Form.Label><Form.Control type="number" step="0.001" value={form.theoretical_qty || ''} onChange={(e) => set('theoretical_qty', e.target.value)} /></Col>
            <Col md={3}><Form.Label>Issued <span className="text-danger">*</span></Form.Label><Form.Control type="number" step="0.001" value={form.issued_qty || ''} onChange={(e) => set('issued_qty', e.target.value)} /></Col>
            <Col md={3}><Form.Label>Consumed</Form.Label><Form.Control type="number" step="0.001" value={form.consumed_qty || ''} onChange={(e) => set('consumed_qty', e.target.value)} /></Col>
            <Col md={3}><Form.Label>Measured Output</Form.Label><Form.Control type="number" step="0.001" value={form.measured_output_qty || ''} onChange={(e) => set('measured_output_qty', e.target.value)} /></Col>
          </Row>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2"><Button variant="light" onClick={onHide} disabled={submitting}>Cancel</Button><Button variant="primary" type="submit" disabled={submitting}>{submitting ? 'Saving…' : 'Record'}</Button></Modal.Footer>
      </Form>
    </Modal>
  )
}

const NormsView = ({ companyId, projectOptions, can }) => {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(false)
  const createModal = useModal()
  const load = useCallback(async () => { setLoading(true); try { const d = await productivityNormApi.list({ company_id: companyId }); setRows(d?.results || []) } catch (err) { showToast(err.message, 'danger') } finally { setLoading(false) } }, [companyId])
  useEffect(() => { load() }, [load])
  const remove = async (r) => { try { await productivityNormApi.remove(r.id); showToast('Norm deleted.', 'success'); load() } catch (err) { showToast(err.message, 'danger') } }
  return (
    <>
      <div className="d-flex align-items-center justify-content-between mb-2"><h6 className="mb-0 fw-semibold">Productivity Norms</h6>{can.create && <AppButton variant="primary" size="sm" icon="solar:add-circle-broken" onClick={createModal.show}>New</AppButton>}</div>
      {loading ? <div className="text-center py-4 text-muted"><Spinner animation="border" size="sm" /></div> : rows.length === 0 ? <InfoAlert variant="info" className="mb-0">No productivity norms yet.</InfoAlert> : (
        <Table responsive bordered hover className="align-middle mb-0"><thead className="bg-light-subtle"><tr className="text-muted" style={{ fontSize: '0.76rem' }}><th>BOQ</th><th>Crew</th><th>Expected Output/Day</th><th>Unit</th><th>Active</th>{can.delete && <th />}</tr></thead>
          <tbody>{rows.map((r) => <tr key={r.id}><td className="small">{r.boq_code || r.boq_line || '—'}</td><td className="small">{r.crew_definition || '—'}</td><td>{r.expected_output_per_day ?? '—'}</td><td className="small">{r.unit || '—'}</td><td>{r.is_active ? <Badge bg="success">Yes</Badge> : <Badge bg="secondary">No</Badge>}</td>{can.delete && <td className="text-end"><AppButton variant="soft-danger" size="sm" icon="solar:trash-bin-trash-broken" onClick={() => remove(r)} /></td>}</tr>)}</tbody>
        </Table>
      )}
      <CreateNormModal show={createModal.open} onHide={createModal.hide} companyId={companyId} projectOptions={projectOptions} onSaved={load} />
    </>
  )
}

const CreateNormModal = ({ show, onHide, companyId, projectOptions, onSaved }) => {
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)
  useEffect(() => { if (show) setForm({ is_active: true, project: '' }) }, [show])
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))
  const submit = async (e) => {
    e.preventDefault()
    if (!form.crew_definition || !form.expected_output_per_day) { showToast('Crew and expected output are required.', 'warning'); return }
    setSubmitting(true)
    try { await productivityNormApi.create({ company: companyId, boq_line: form.boq_line || null, work_breakdown: form.work_breakdown || null, crew_definition: form.crew_definition, expected_output_per_day: Number(form.expected_output_per_day), unit: form.unit || '', is_active: !!form.is_active }); showToast('Norm created.', 'success'); onSaved(); onHide() }
    catch (err) { showToast(err.message || 'Failed to create norm.', 'danger') } finally { setSubmitting(false) }
  }
  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton><Modal.Title className="fs-16 fw-semibold text-primary">New Productivity Norm</Modal.Title></Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <Row className="g-3">
            <Col md={12}><Form.Label>Crew Definition <span className="text-danger">*</span></Form.Label><Form.Control value={form.crew_definition || ''} onChange={(e) => set('crew_definition', e.target.value)} placeholder="e.g. 1 mason + 2 helpers" /></Col>
            <Col md={6}><Form.Label>Expected Output / Day <span className="text-danger">*</span></Form.Label><Form.Control type="number" step="0.001" value={form.expected_output_per_day || ''} onChange={(e) => set('expected_output_per_day', e.target.value)} /></Col>
            <Col md={6}><Form.Label>Unit</Form.Label><Form.Control value={form.unit || ''} onChange={(e) => set('unit', e.target.value)} placeholder="e.g. m³" /></Col>
            <Col md={6}><Form.Label>Project (for BOQ)</Form.Label><UniversalSearchableDropdown options={[{ value: '', label: '—' }, ...(projectOptions || [])]} value={form.project || ''} onChange={(e) => set('project', e.target.value)} placeholder="Select project" showIcon={false} /></Col>
            <Col md={6}><LookupSelect label="BOQ Line (optional)" fetcher={form.project ? () => lookupApi.boqLines(form.project) : null} fetchKey={`boq-${form.project}-${show}`} value={form.boq_line} onChange={(v) => set('boq_line', v)} placeholder="Select BOQ line" disabledHint="Select a project first" /></Col>
            <Col md={12}><Form.Check label="Active" checked={!!form.is_active} onChange={(e) => set('is_active', e.target.checked)} /></Col>
          </Row>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2"><Button variant="light" onClick={onHide} disabled={submitting}>Cancel</Button><Button variant="primary" type="submit" disabled={submitting}>{submitting ? 'Saving…' : 'Create'}</Button></Modal.Footer>
      </Form>
    </Modal>
  )
}

export default SiteTab
