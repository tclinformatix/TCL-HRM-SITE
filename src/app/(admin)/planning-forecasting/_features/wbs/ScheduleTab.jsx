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
import GanttChart from '@/components/planning/GanttChart'
import DependencyNetwork from '@/components/planning/DependencyNetwork'
import { scheduleApi, taskApi, dependencyApi, milestoneApi } from './wbsApi'
import { calendarApi } from '../../calendars/utils/calendarApi'
import { programApi } from '../../structure/utils/structureApi'
import { templateApi } from '../../structure/utils/structureApi'

import useModulePermissions from '@/hooks/useModulePermissions'
import AccessDeniedView from '@/components/guards/AccessDeniedView'

const TASK_TYPES = [
  { value: 'summary', label: 'Summary' },
  { value: 'work_package', label: 'Work Package' },
  { value: 'activity', label: 'Activity' },
  { value: 'milestone', label: 'Milestone' },
]
const DEP_TYPES = [
  { value: 'FS', label: 'Finish → Start' },
  { value: 'SS', label: 'Start → Start' },
  { value: 'FF', label: 'Finish → Finish' },
  { value: 'SF', label: 'Start → Finish' },
]
const MILESTONE_TYPES = [
  { value: 'contractual', label: 'Contractual' },
  { value: 'internal', label: 'Internal' },
  { value: 'regulatory', label: 'Regulatory' },
  { value: 'payment', label: 'Payment' },
  { value: 'delivery', label: 'Delivery' },
]
const SUB_TABS = [
  { eventKey: 'wbs', label: 'WBS Tree', icon: 'solar:siderbar-broken' },
  { eventKey: 'gantt', label: 'Gantt', icon: 'solar:chart-broken' },
  { eventKey: 'deps', label: 'Dependencies', icon: 'solar:link-broken' },
  { eventKey: 'milestones', label: 'Milestones', icon: 'solar:flag-broken' },
  { eventKey: 'variance', label: 'Baseline & Variance', icon: 'solar:graph-up-broken' },
]
const ScheduleTab = ({ projectCode, companyId }) => {
  const { loading: permissionsLoading, can } = useModulePermissions('planning-schedule', [
    'view',
    'create',
    'update',
    'delete',
    'baseline',
    'revise',
    'audit-view',
    'audit-view-model',
  ])

  const [activeTab, setActiveTab] = useState('wbs')
  const [schedules, setSchedules] = useState([])
  const [selectedId, setSelectedId] = useState(null)
  const [gantt, setGantt] = useState(null) // { schedule, tasks, dependencies, milestones }
  const [loading, setLoading] = useState(false)
  const [ganttLoading, setGanttLoading] = useState(false)
  const [acting, setActing] = useState(false)

  const scheduleModal = useModal()
  const templateModal = useModal()
  const taskModal = useModal()
  const progressModal = useModal()
  const depModal = useModal()
  const milestoneModal = useModal()
  const [editingTask, setEditingTask] = useState(null)
  const [parentForNew, setParentForNew] = useState(null)
  const [progressTask, setProgressTask] = useState(null)
  const [editingMilestone, setEditingMilestone] = useState(null)

  // variance
  const [asOf, setAsOf] = useState('')
  const [variance, setVariance] = useState(null)
  const [varLoading, setVarLoading] = useState(false)

  const schedule = gantt?.schedule
  const tasks = useMemo(() => gantt?.tasks || [], [gantt])
  const dependencies = useMemo(() => gantt?.dependencies || [], [gantt])
  const milestones = useMemo(() => gantt?.milestones || [], [gantt])
  const isLocked = schedule?.is_locked

  const loadSchedules = useCallback(async (selectId) => {
    if (!companyId) return
    setLoading(true)
    try {
      const data = await scheduleApi.list(projectCode)
      const rows = data?.results || []
      setSchedules(rows)
      setSelectedId(selectId || rows.find((s) => s.status !== 'archived')?.id || rows[0]?.id || null)
    } catch (err) {
      showToast(err.message || 'Failed to load schedules.', 'danger')
    } finally {
      setLoading(false)
    }
  }, [companyId, projectCode])

  const loadGantt = useCallback(async (id) => {
    if (!id) { setGantt(null); return }
    setGanttLoading(true)
    try {
      const data = await scheduleApi.gantt(id)
      setGantt(data?.data || data)
    } catch (err) {
      showToast(err.message || 'Failed to load schedule.', 'danger')
    } finally {
      setGanttLoading(false)
    }
  }, [])

  useEffect(() => { loadSchedules() }, [loadSchedules])
  useEffect(() => { loadGantt(selectedId) }, [selectedId, loadGantt])

  const act = async (fn, msg) => {
    setActing(true)
    try { await fn(); showToast(msg, 'success'); await loadSchedules(selectedId); await loadGantt(selectedId) }
    catch (err) { showToast(err.message || 'Action failed.', 'danger') }
    finally { setActing(false) }
  }

  const refresh = () => loadGantt(selectedId)

  const runVariance = async (persist = false) => {
    setVarLoading(true)
    try {
      const data = await scheduleApi.variance(selectedId, { as_of: asOf || undefined, persist: persist ? 'true' : undefined })
      setVariance(data?.data || data)
      if (persist) showToast('Variance persisted.', 'success')
    } catch (err) {
      showToast(err.message || 'Failed to compute variance.', 'danger')
    } finally {
      setVarLoading(false)
    }
  }

  // task tree (depth by parent chain)
  const taskTree = useMemo(() => {
    const byId = {}
    tasks.forEach((t) => (byId[t.id] = t))
    const depth = (t) => { let d = 0, p = t.parent_task; while (p && byId[p]) { d += 1; p = byId[p].parent_task } return d }
    return [...tasks].sort((a, b) => (a.wbs_code || '').localeCompare(b.wbs_code || '', undefined, { numeric: true })).map((t) => ({ ...t, _depth: depth(t) }))
  }, [tasks])

  const taskOptions = useMemo(() => tasks.map((t) => ({ value: String(t.id), label: `${t.wbs_code ? t.wbs_code + ' ' : ''}${t.task_name}` })), [tasks])

  const deleteTask = (t) => act(() => taskApi.remove(t.id), 'Task deleted.')
  const deleteDependency = (d) => act(() => dependencyApi.remove(d.id), 'Dependency removed.')
  const deleteMilestone = (m) => act(() => milestoneApi.remove(m.id), 'Milestone removed.')
  const signOffMilestone = (m) => act(() => milestoneApi.signOff(m.id), 'Milestone signed off.')

  if (permissionsLoading) return <div className="text-center py-5 text-muted"><Spinner animation="border" size="sm" className="me-2" />Checking permissions…</div>
  if (!can?.view) return <AccessDeniedView tabName="Schedule" />

  if (!companyId) {
    return <InfoAlert variant="info">Open this project from the <strong>Projects</strong> list so the workspace knows its company, then the schedule loads here.</InfoAlert>
  }

  return (
    <>
      {/* version switcher + container header */}
      <div className="d-flex flex-wrap align-items-center gap-2 mb-3">
        <span className="text-muted small me-2">Schedules:</span>
        {loading ? <Spinner size="sm" animation="border" /> : schedules.length === 0 ? <span className="text-muted small">None yet.</span> : (
          schedules.map((s) => (
            <button key={s.id} type="button" className={`btn btn-sm ${selectedId === s.id ? 'btn-primary' : 'btn-outline-secondary'} d-inline-flex align-items-center gap-1`} onClick={() => setSelectedId(s.id)}>
              {s.title} <span className="opacity-75">v{s.version}</span>
              {s.is_locked && <IconifyIcon icon="solar:lock-bold" className="text-warning" />}
            </button>
          ))
        )}
        {can.create && <AppButton variant="soft-primary" size="sm" icon="solar:calendar-add-broken" className="ms-auto" onClick={scheduleModal.show}>New Schedule</AppButton>}
      </div>

      {ganttLoading ? (
        <div className="text-center py-5 text-muted"><Spinner animation="border" size="sm" className="me-2" />Loading schedule…</div>
      ) : !schedule ? (
        <InfoAlert variant="info">Create the first schedule for this project (pick a calendar — it drives all date math).</InfoAlert>
      ) : (
        <>
          <Card className="border mb-3">
            <CardBody className="py-2">
              <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
                <div className="d-flex align-items-center gap-2 flex-wrap">
                  <h6 className="mb-0 fw-semibold">{schedule.title} · v{schedule.version}</h6>
                  <StatusBadge value={schedule.status} />
                  {schedule.calendar_name && <span className="text-muted small d-inline-flex align-items-center gap-1"><IconifyIcon icon="solar:calendar-broken" />{schedule.calendar_name}</span>}
                  {schedule.planning_start_date && <span className="text-muted small">{formatDate(schedule.planning_start_date)} → {schedule.planning_end_date ? formatDate(schedule.planning_end_date) : '—'}</span>}
                  <span className="text-muted small">{schedule.overall_progress ?? 0}% complete</span>
                </div>
                <div className="d-flex gap-1">
                  {!isLocked && can.update && <AppButton variant="soft-info" size="sm" icon="solar:copy-broken" loading={acting} onClick={templateModal.show}>Instantiate Template</AppButton>}
                  {!isLocked && can.baseline && <AppButton variant="soft-success" size="sm" icon="solar:lock-broken" loading={acting} onClick={() => act(() => scheduleApi.baseline(selectedId), 'Schedule baselined & locked.')}>Baseline</AppButton>}
                  {isLocked && can.revise && <AppButton variant="soft-warning" size="sm" icon="solar:copy-broken" loading={acting} onClick={() => act(async () => { const r = await scheduleApi.createRevision(selectedId); const nid = (r?.data || r)?.id; if (nid) setSelectedId(nid) }, 'Revision created.')}>Create Revision</AppButton>}
                </div>
              </div>
              {isLocked && <InfoAlert variant="warning" className="mb-0 mt-2">Schedule is baselined &amp; locked — create a revision to edit tasks.</InfoAlert>}
            </CardBody>
          </Card>

          <Card className="border">
            <CardTabs tabs={SUB_TABS} activeKey={activeTab} onSelect={setActiveTab} />
            <CardBody>
              {/* WBS TREE */}
              {activeTab === 'wbs' && (
                <>
                  <div className="d-flex justify-content-end mb-2">
                    {!isLocked && can.update && <AppButton variant="primary" size="sm" icon="solar:add-circle-broken" onClick={() => { setEditingTask(null); setParentForNew(null); taskModal.show() }}>Add Task</AppButton>}
                  </div>
                  {taskTree.length === 0 ? (
                    <InfoAlert variant="info" className="mb-0">No tasks yet. Add the first task or instantiate a template.</InfoAlert>
                  ) : (
                    <Table responsive hover className="align-middle mb-0">
                      <thead className="bg-light-subtle"><tr className="text-muted" style={{ fontSize: '0.78rem' }}><th>WBS</th><th>Task</th><th>Start</th><th>End</th><th>Dur</th><th>Progress</th><th>Status</th>{!isLocked && <th className="text-end">Actions</th>}</tr></thead>
                      <tbody>
                        {taskTree.map((t) => (
                          <tr key={t.id}>
                            <td className="font-monospace small">{t.wbs_code}</td>
                            <td style={{ paddingLeft: 8 + t._depth * 18 }}>
                              <IconifyIcon icon={t.task_type === 'summary' ? 'solar:folder-broken' : t.is_milestone ? 'solar:flag-broken' : 'solar:document-broken'} className="text-muted me-1" />
                              <span className={t.task_type === 'summary' ? 'fw-semibold' : ''}>{t.task_name}</span>
                            </td>
                            <td className="small">{t.planned_start ? formatDate(t.planned_start) : '—'}</td>
                            <td className="small">{t.planned_end ? formatDate(t.planned_end) : '—'}</td>
                            <td className="small">{t.planned_duration_days ?? '—'}</td>
                            <td style={{ minWidth: 90 }}>
                              <div className="progress" style={{ height: 6 }}>
                                <div className="progress-bar bg-info" style={{ width: `${Number(t.progress_percentage) || 0}%` }} />
                              </div>
                              <small className="text-muted">{Number(t.progress_percentage) || 0}%</small>
                            </td>
                            <td><StatusBadge value={t.status} /></td>
                            {!isLocked && (
                              <td className="text-end text-nowrap">
                                {can.update && t.task_type !== 'milestone' && <AppButton variant="soft-secondary" size="sm" icon="solar:add-circle-broken" title="Add subtask" onClick={() => { setEditingTask(null); setParentForNew(t); taskModal.show() }} />}
                                {can.update && <AppButton variant="soft-info" size="sm" icon="solar:pen-2-broken" title="Edit" className="ms-1" onClick={() => { setEditingTask(t); setParentForNew(null); taskModal.show() }} />}
                                {can.update && <AppButton variant="soft-primary" size="sm" icon="solar:chart-square-broken" title="Log progress" className="ms-1" onClick={() => { setProgressTask(t); progressModal.show() }} />}
                                {can.update && <AppButton variant="soft-danger" size="sm" icon="solar:trash-bin-trash-broken" title="Delete" className="ms-1" onClick={() => deleteTask(t)} />}
                              </td>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </Table>
                  )}
                </>
              )}

              {/* GANTT */}
              {activeTab === 'gantt' && <GanttChart tasks={tasks} dependencies={dependencies} />}

              {/* DEPENDENCIES */}
              {activeTab === 'deps' && (
                <>
                  <div className="d-flex justify-content-end mb-2">
                    {!isLocked && can.update && <AppButton variant="primary" size="sm" icon="solar:add-circle-broken" onClick={depModal.show}>Add Dependency</AppButton>}
                  </div>
                  <DependencyNetwork tasks={tasks} dependencies={dependencies} />
                  {dependencies.length > 0 && (
                    <Table responsive bordered className="align-middle mt-3 mb-0">
                      <thead className="bg-light-subtle"><tr className="text-muted" style={{ fontSize: '0.78rem' }}><th>Predecessor</th><th>Type</th><th>Successor</th><th>Lag</th>{!isLocked && <th className="text-end">Actions</th>}</tr></thead>
                      <tbody>
                        {dependencies.map((d) => (
                          <tr key={d.id}>
                            <td>{d.predecessor_name}</td>
                            <td><Badge bg="light" className="text-dark border">{d.dependency_type}</Badge></td>
                            <td>{d.successor_name}</td>
                            <td>{d.lag_days || 0}d</td>
                            {!isLocked && <td className="text-end">{can.update && <AppButton variant="soft-danger" size="sm" icon="solar:trash-bin-trash-broken" onClick={() => deleteDependency(d)} />}</td>}
                          </tr>
                        ))}
                      </tbody>
                    </Table>
                  )}
                </>
              )}

              {/* MILESTONES */}
              {activeTab === 'milestones' && (
                <>
                  <div className="d-flex justify-content-end mb-2">
                    {can.update && <AppButton variant="primary" size="sm" icon="solar:add-circle-broken" onClick={() => { setEditingMilestone(null); milestoneModal.show() }}>Add Milestone</AppButton>}
                  </div>
                  {milestones.length === 0 ? (
                    <InfoAlert variant="info" className="mb-0">No milestones yet.</InfoAlert>
                  ) : (
                    <Table responsive bordered hover className="align-middle mb-0">
                      <thead className="bg-light-subtle"><tr className="text-muted" style={{ fontSize: '0.78rem' }}><th>Name</th><th>Type</th><th>Target</th><th>Status</th><th>Flags</th><th className="text-end">Actions</th></tr></thead>
                      <tbody>
                        {milestones.map((m) => (
                          <tr key={m.id}>
                            <td className="fw-medium">{m.name}</td>
                            <td className="text-capitalize">{m.milestone_type}</td>
                            <td>{m.target_date ? formatDate(m.target_date) : '—'}</td>
                            <td><StatusBadge value={m.status} /></td>
                            <td>
                              {m.is_contractual && <Badge bg="info" className="me-1">Contractual</Badge>}
                              {m.requires_sign_off && <Badge bg="warning">Sign-off</Badge>}
                            </td>
                            <td className="text-end text-nowrap">
                              {m.requires_sign_off && m.status !== 'achieved' && can.update && <AppButton variant="soft-success" size="sm" icon="solar:check-circle-broken" title="Sign off" onClick={() => signOffMilestone(m)} />}
                              {can.update && <AppButton variant="soft-info" size="sm" icon="solar:pen-2-broken" title="Edit" className="ms-1" onClick={() => { setEditingMilestone(m); milestoneModal.show() }} />}
                              {can.update && <AppButton variant="soft-danger" size="sm" icon="solar:trash-bin-trash-broken" title="Delete" className="ms-1" onClick={() => deleteMilestone(m)} />}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </Table>
                  )}
                </>
              )}

              {/* VARIANCE */}
              {activeTab === 'variance' && (
                <>
                  {schedule.status === 'draft' ? (
                    <InfoAlert variant="info" className="mb-0">Baseline the schedule to enable variance tracking.</InfoAlert>
                  ) : (
                    <>
                      <Row className="g-2 align-items-end mb-3">
                        <Col xs="auto"><Form.Label className="mb-1 small">As of</Form.Label><UniversalDatePicker size="sm" type="date" value={asOf} onChange={(e) => setAsOf(e.target.value)} /></Col>
                        <Col xs="auto"><AppButton variant="soft-primary" size="sm" icon="solar:play-broken" loading={varLoading} onClick={() => runVariance(false)}>Compute</AppButton></Col>
                        <Col xs="auto"><AppButton variant="soft-success" size="sm" icon="solar:diskette-broken" loading={varLoading} disabled={!variance} onClick={() => runVariance(true)}>Persist</AppButton></Col>
                        {variance && <Col xs="auto"><Badge bg={variance.worst_finish_slip_days > 0 ? 'danger' : 'success'}>Worst slip: {variance.worst_finish_slip_days ?? 0}d</Badge></Col>}
                      </Row>
                      {variance ? (
                        (variance.variances || []).length === 0 ? <span className="text-muted small">No variance rows.</span> : (
                          <Table responsive bordered hover className="align-middle mb-0">
                            <thead className="bg-light-subtle"><tr className="text-muted" style={{ fontSize: '0.78rem' }}><th>Task</th><th>Finish Var (d)</th><th>Start Var (d)</th><th>Dur Var (d)</th><th>Progress Var</th></tr></thead>
                            <tbody>
                              {variance.variances.map((v) => (
                                <tr key={v.id || v.task}>
                                  <td>{v.task_name}</td>
                                  <td><span className={`fw-semibold ${v.finish_variance_days > 0 ? 'text-danger' : v.finish_variance_days < 0 ? 'text-success' : ''}`}>{v.finish_variance_days ?? 0}</span></td>
                                  <td>{v.start_variance_days ?? 0}</td>
                                  <td>{v.duration_variance_days ?? 0}</td>
                                  <td>{v.progress_variance ?? 0}</td>
                                </tr>
                              ))}
                            </tbody>
                          </Table>
                        )
                      ) : <span className="text-muted small">Pick an as-of date and Compute to see plan-vs-baseline variance.</span>}
                    </>
                  )}
                </>
              )}
            </CardBody>
          </Card>
        </>
      )}

      {/* Modals */}
      <ScheduleModal show={scheduleModal.open} onHide={scheduleModal.hide} projectCode={projectCode} companyId={companyId} onSuccess={(saved) => loadSchedules(saved?.id)} />
      <InstantiateTemplateModal show={templateModal.open} onHide={templateModal.hide} scheduleId={selectedId} companyId={companyId} onSuccess={refresh} />
      <TaskModal show={taskModal.open} onHide={taskModal.hide} scheduleId={selectedId} record={editingTask} parent={parentForNew} taskOptions={taskOptions} onSuccess={refresh} />
      <ProgressModal show={progressModal.open} onHide={progressModal.hide} task={progressTask} onSuccess={refresh} />
      <DependencyModal show={depModal.open} onHide={depModal.hide} taskOptions={taskOptions} onSuccess={refresh} />
      <MilestoneModal show={milestoneModal.open} onHide={milestoneModal.hide} scheduleId={selectedId} record={editingMilestone} taskOptions={taskOptions} onSuccess={refresh} />
    </>
  )
}

// ── Schedule create ──
const ScheduleModal = ({ show, onHide, projectCode, companyId, onSuccess }) => {
  const [form, setForm] = useState({})
  const [calendars, setCalendars] = useState([])
  const [programs, setPrograms] = useState([])
  const [submitting, setSubmitting] = useState(false)
  useEffect(() => {
    if (!show) return
    setForm({ title: '', calendar: '', planning_start_date: '', planning_end_date: '', program: '' })
    calendarApi.list(companyId).then((d) => setCalendars((d?.results || []).map((c) => ({ value: String(c.id), label: c.name })))).catch(() => {})
    programApi.list(companyId).then((d) => setPrograms((d?.results || []).map((p) => ({ value: String(p.id), label: p.name })))).catch(() => {})
  }, [show, companyId])
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))
  const submit = async (e) => {
    e.preventDefault()
    if (!form.title?.trim()) return showToast('Title is required.', 'danger')
    if (!form.calendar) return showToast('A calendar is required (drives date math).', 'danger')
    setSubmitting(true)
    try {
      const res = await scheduleApi.create({ project: projectCode, title: form.title.trim(), calendar: form.calendar, planning_start_date: form.planning_start_date || null, planning_end_date: form.planning_end_date || null, program: form.program || null })
      showToast('Schedule created.', 'success'); onSuccess(res?.data || res); onHide()
    } catch (err) { showToast(err.message || 'Failed to create schedule.', 'danger') } finally { setSubmitting(false) }
  }
  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton><Modal.Title className="fs-16 fw-semibold text-primary">Create Schedule</Modal.Title></Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <div className="mb-3"><Form.Label>Title <span className="text-danger">*</span></Form.Label><Form.Control value={form.title ?? ''} onChange={(e) => set('title', e.target.value)} autoFocus /></div>
          <div className="mb-3"><UniversalSearchableDropdown options={calendars} value={form.calendar ?? ''} label="Calendar" onChange={(e) => set('calendar', e.target.value)} placeholder="Select calendar" required showIcon={false} /></div>
          <Row className="g-3">
            <Col md={6}><Form.Label>Planning Start</Form.Label><UniversalDatePicker type="date" value={form.planning_start_date ?? ''} onChange={(e) => set('planning_start_date', e.target.value)} /></Col>
            <Col md={6}><Form.Label>Planning End</Form.Label><UniversalDatePicker type="date" value={form.planning_end_date ?? ''} onChange={(e) => set('planning_end_date', e.target.value)} /></Col>
            <Col md={12}><UniversalSearchableDropdown options={programs} value={form.program ?? ''} label="Program" onChange={(e) => set('program', e.target.value)} placeholder="Optional" showIcon={false} /></Col>
          </Row>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2"><Button variant="light" onClick={onHide} disabled={submitting}>Cancel</Button><Button variant="primary" type="submit" disabled={submitting}>{submitting ? (<><Spinner size="sm" className="me-2" />Creating…</>) : 'Create'}</Button></Modal.Footer>
      </Form>
    </Modal>
  )
}

const InstantiateTemplateModal = ({ show, onHide, scheduleId, companyId, onSuccess }) => {
  const [templates, setTemplates] = useState([])
  const [tpl, setTpl] = useState('')
  const [submitting, setSubmitting] = useState(false)
  useEffect(() => {
    if (!show) return
    setTpl('')
    templateApi.list(companyId).then((d) => setTemplates((d?.results || []).map((t) => ({ value: String(t.id), label: t.name })))).catch(() => {})
  }, [show, companyId])
  const submit = async (e) => {
    e.preventDefault()
    if (!tpl) return showToast('Select a template.', 'danger')
    setSubmitting(true)
    try { await scheduleApi.instantiateTemplate(scheduleId, tpl); showToast('Template instantiated into the WBS.', 'success'); onSuccess(); onHide() }
    catch (err) { showToast(err.message || 'Failed to instantiate template.', 'danger') } finally { setSubmitting(false) }
  }
  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton><Modal.Title className="fs-16 fw-semibold text-primary">Instantiate Template</Modal.Title></Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body><UniversalSearchableDropdown options={templates} value={tpl} label="Template" onChange={(e) => setTpl(e.target.value)} placeholder="Select template" required showIcon={false} /><Form.Text muted>Materialises the template item tree into this schedule (calendar-aware dates).</Form.Text></Modal.Body>
        <Modal.Footer className="bg-light py-2"><Button variant="light" onClick={onHide} disabled={submitting}>Cancel</Button><Button variant="primary" type="submit" disabled={submitting}>{submitting ? (<><Spinner size="sm" className="me-2" />Working…</>) : 'Instantiate'}</Button></Modal.Footer>
      </Form>
    </Modal>
  )
}

// ── Task create/edit ──
const TaskModal = ({ show, onHide, scheduleId, record, parent, taskOptions, onSuccess }) => {
  const isEdit = Boolean(record)
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)
  useEffect(() => {
    if (!show) return
    setForm({
      task_name: record?.task_name || '',
task_type: record?.task_type || 'activity',
      parent_task: record?.parent_task ? String(record.parent_task) : parent ? String(parent.id) : '',
      planned_start: record?.planned_start || '',
planned_duration_days: record?.planned_duration_days ?? '',
      weight: record?.weight ?? '',
budget_at_completion: record?.budget_at_completion ?? '',
is_milestone: record?.is_milestone ?? false,
    })
  }, [show, record, parent])
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))
  const submit = async (e) => {
    e.preventDefault()
    if (!form.task_name?.trim()) return showToast('Task name is required.', 'danger')
    // planned_start and planned_end are both NOT NULL on ScheduleTask, and the
    // API derives planned_end from the start plus the duration. A summary task
    // is no exception: its dates only roll up once it has children, so it still
    // needs a placeholder span of its own on the way in.
    if (!form.planned_start) return showToast('Planned start is required.', 'danger')
    if (form.planned_duration_days === '' || Number(form.planned_duration_days) < 1)
      return showToast('Duration must be at least 1 day.', 'danger')
    setSubmitting(true)
    try {
      const body = {
        task_name: form.task_name.trim(),
task_type: form.task_type,
parent_task: form.parent_task || null,
        planned_start: form.planned_start,
        planned_duration_days: Number(form.planned_duration_days),
        weight: form.weight === '' ? null : Number(form.weight),
        budget_at_completion: form.budget_at_completion === '' ? null : Number(form.budget_at_completion),
        is_milestone: form.task_type === 'milestone' ? true : !!form.is_milestone,
      }
      if (isEdit) await taskApi.update(record.id, body)
      else await taskApi.create({ schedule: scheduleId, ...body })
      showToast(`Task ${isEdit ? 'updated' : 'created'}.`, 'success'); onSuccess(); onHide()
    } catch (err) { showToast(err.message || 'Failed to save task.', 'danger') } finally { setSubmitting(false) }
  }
  const isSummary = form.task_type === 'summary'
  return (
    <Modal show={show} onHide={onHide} centered backdrop="static" size="lg">
      <Modal.Header closeButton><Modal.Title className="fs-16 fw-semibold text-primary">{isEdit ? 'Edit Task' : 'Add Task'}</Modal.Title></Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <Row className="g-3">
            <Col md={8}><Form.Label>Task Name <span className="text-danger">*</span></Form.Label><Form.Control value={form.task_name ?? ''} onChange={(e) => set('task_name', e.target.value)} autoFocus /></Col>
            <Col md={4}><UniversalSearchableDropdown options={TASK_TYPES} value={form.task_type ?? ''} label="Type" onChange={(e) => set('task_type', e.target.value)} showIcon={false} hidePlaceholderOption /></Col>
            <Col md={6}><UniversalSearchableDropdown options={taskOptions.filter((o) => o.value !== String(record?.id))} value={form.parent_task ?? ''} label="Parent Task" onChange={(e) => set('parent_task', e.target.value)} placeholder="None (top-level)" showIcon={false} /></Col>
            <Col md={3}><Form.Label>Planned Start <span className="text-danger">*</span></Form.Label><UniversalDatePicker type="date" value={form.planned_start ?? ''} onChange={(e) => set('planned_start', e.target.value)} /></Col>
            <Col md={3}><Form.Label>Duration (days) <span className="text-danger">*</span></Form.Label><Form.Control type="number" min="1" value={form.planned_duration_days ?? ''} onChange={(e) => set('planned_duration_days', e.target.value)} /></Col>
            <Col md={4}><Form.Label>Weight</Form.Label><Form.Control type="number" value={form.weight ?? ''} onChange={(e) => set('weight', e.target.value)} /></Col>
            <Col md={4}><Form.Label>Budget at Completion</Form.Label><Form.Control type="number" value={form.budget_at_completion ?? ''} onChange={(e) => set('budget_at_completion', e.target.value)} /></Col>
          </Row>
          {isSummary && <Form.Text muted>Give the summary a placeholder span now; once it has children its dates and progress roll up from them automatically.</Form.Text>}
        </Modal.Body>
        <Modal.Footer className="bg-light py-2"><Button variant="light" onClick={onHide} disabled={submitting}>Cancel</Button><Button variant="primary" type="submit" disabled={submitting}>{submitting ? (<><Spinner size="sm" className="me-2" />Saving…</>) : isEdit ? 'Save' : 'Add'}</Button></Modal.Footer>
      </Form>
    </Modal>
  )
}

const ProgressModal = ({ show, onHide, task, onSuccess }) => {
  const [logDate, setLogDate] = useState('')
  const [pct, setPct] = useState('')
  const [remarks, setRemarks] = useState('')
  const [submitting, setSubmitting] = useState(false)
  useEffect(() => { if (show) { setLogDate(new Date().toISOString().slice(0, 10)); setPct(String(task?.progress_percentage ?? '')); setRemarks('') } }, [show, task])
  const submit = async (e) => {
    e.preventDefault()
    if (pct === '') return showToast('Enter a progress %.', 'danger')
    setSubmitting(true)
    try { await taskApi.logProgress(task.id, { log_date: logDate, progress_percentage: Number(pct), remarks }); showToast('Progress logged.', 'success'); onSuccess(); onHide() }
    catch (err) { showToast(err.message || 'Failed to log progress.', 'danger') } finally { setSubmitting(false) }
  }
  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton><Modal.Title className="fs-16 fw-semibold text-primary">Log Progress · {task?.task_name}</Modal.Title></Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <Row className="g-3">
            <Col md={6}><Form.Label>Log Date</Form.Label><UniversalDatePicker type="date" value={logDate} onChange={(e) => setLogDate(e.target.value)} /></Col>
            <Col md={6}><Form.Label>Progress %</Form.Label><Form.Control type="number" min="0" max="100" value={pct} onChange={(e) => setPct(e.target.value)} /></Col>
            <Col md={12}><Form.Label>Remarks</Form.Label><Form.Control as="textarea" rows={2} value={remarks} onChange={(e) => setRemarks(e.target.value)} /></Col>
          </Row>
          <Form.Text muted>≥100% marks the task completed; &gt;0% marks it in-progress. Rolls up to parents.</Form.Text>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2"><Button variant="light" onClick={onHide} disabled={submitting}>Cancel</Button><Button variant="primary" type="submit" disabled={submitting}>{submitting ? (<><Spinner size="sm" className="me-2" />Saving…</>) : 'Log Progress'}</Button></Modal.Footer>
      </Form>
    </Modal>
  )
}

const DependencyModal = ({ show, onHide, taskOptions, onSuccess }) => {
  const [pred, setPred] = useState('')
  const [succ, setSucc] = useState('')
  const [type, setType] = useState('FS')
  const [lag, setLag] = useState('')
  const [submitting, setSubmitting] = useState(false)
  useEffect(() => { if (show) { setPred(''); setSucc(''); setType('FS'); setLag('') } }, [show])
  const submit = async (e) => {
    e.preventDefault()
    if (!pred || !succ) return showToast('Pick predecessor and successor.', 'danger')
    if (pred === succ) return showToast('A task cannot depend on itself.', 'danger')
    setSubmitting(true)
    try { await dependencyApi.create({ predecessor: pred, successor: succ, dependency_type: type, lag_days: lag === '' ? 0 : Number(lag) }); showToast('Dependency added.', 'success'); onSuccess(); onHide() }
    catch (err) { showToast(err.message || 'Failed to add dependency.', 'danger') } finally { setSubmitting(false) }
  }
  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton><Modal.Title className="fs-16 fw-semibold text-primary">Add Dependency</Modal.Title></Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <div className="mb-3"><UniversalSearchableDropdown options={taskOptions} value={pred} label="Predecessor" onChange={(e) => setPred(e.target.value)} placeholder="Select task" required showIcon={false} /></div>
          <Row className="g-3">
            <Col md={6}><UniversalSearchableDropdown options={DEP_TYPES} value={type} label="Type" onChange={(e) => setType(e.target.value)} showIcon={false} hidePlaceholderOption /></Col>
            <Col md={6}><Form.Label>Lag (days)</Form.Label><Form.Control type="number" value={lag} onChange={(e) => setLag(e.target.value)} /></Col>
          </Row>
          <div className="mt-3"><UniversalSearchableDropdown options={taskOptions} value={succ} label="Successor" onChange={(e) => setSucc(e.target.value)} placeholder="Select task" required showIcon={false} /></div>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2"><Button variant="light" onClick={onHide} disabled={submitting}>Cancel</Button><Button variant="primary" type="submit" disabled={submitting}>{submitting ? (<><Spinner size="sm" className="me-2" />Adding…</>) : 'Add Dependency'}</Button></Modal.Footer>
      </Form>
    </Modal>
  )
}

const MilestoneModal = ({ show, onHide, scheduleId, record, taskOptions, onSuccess }) => {
  const isEdit = Boolean(record)
  const [form, setForm] = useState({})
  const [submitting, setSubmitting] = useState(false)
  useEffect(() => {
    if (!show) return
    setForm({ name: record?.name || '', milestone_type: record?.milestone_type || 'internal', task: record?.task ? String(record.task) : '', target_date: record?.target_date || '', is_contractual: record?.is_contractual ?? false, requires_sign_off: record?.requires_sign_off ?? false, penalty_clause: record?.penalty_clause || '' })
  }, [show, record])
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))
  const submit = async (e) => {
    e.preventDefault()
    if (!form.name?.trim()) return showToast('Name is required.', 'danger')
    setSubmitting(true)
    try {
      const body = { name: form.name.trim(), milestone_type: form.milestone_type, task: form.task || null, target_date: form.target_date || null, is_contractual: !!form.is_contractual, requires_sign_off: !!form.requires_sign_off, penalty_clause: form.penalty_clause }
      if (isEdit) await milestoneApi.update(record.id, body)
      else await milestoneApi.create({ schedule: scheduleId, ...body })
      showToast(`Milestone ${isEdit ? 'updated' : 'added'}.`, 'success'); onSuccess(); onHide()
    } catch (err) { showToast(err.message || 'Failed to save milestone.', 'danger') } finally { setSubmitting(false) }
  }
  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton><Modal.Title className="fs-16 fw-semibold text-primary">{isEdit ? 'Edit Milestone' : 'Add Milestone'}</Modal.Title></Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <Row className="g-3">
            <Col md={8}><Form.Label>Name <span className="text-danger">*</span></Form.Label><Form.Control value={form.name ?? ''} onChange={(e) => set('name', e.target.value)} autoFocus /></Col>
            <Col md={4}><UniversalSearchableDropdown options={MILESTONE_TYPES} value={form.milestone_type ?? ''} label="Type" onChange={(e) => set('milestone_type', e.target.value)} showIcon={false} hidePlaceholderOption /></Col>
            <Col md={6}><UniversalSearchableDropdown options={taskOptions} value={form.task ?? ''} label="Linked Task" onChange={(e) => set('task', e.target.value)} placeholder="Optional" showIcon={false} /></Col>
            <Col md={6}><Form.Label>Target Date</Form.Label><UniversalDatePicker type="date" value={form.target_date ?? ''} onChange={(e) => set('target_date', e.target.value)} /></Col>
          </Row>
          <div className="d-flex gap-3 mt-3">
            <Form.Check type="switch" id="ms-contractual" label="Contractual" checked={form.is_contractual} onChange={(e) => set('is_contractual', e.target.checked)} />
            <Form.Check type="switch" id="ms-signoff" label="Requires sign-off" checked={form.requires_sign_off} onChange={(e) => set('requires_sign_off', e.target.checked)} />
          </div>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2"><Button variant="light" onClick={onHide} disabled={submitting}>Cancel</Button><Button variant="primary" type="submit" disabled={submitting}>{submitting ? (<><Spinner size="sm" className="me-2" />Saving…</>) : isEdit ? 'Save' : 'Add'}</Button></Modal.Footer>
      </Form>
    </Modal>
  )
}

export default ScheduleTab
