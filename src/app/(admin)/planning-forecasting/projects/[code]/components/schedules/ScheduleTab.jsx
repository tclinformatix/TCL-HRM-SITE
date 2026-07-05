'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Badge, Card, CardBody, Col, Form, Row, Spinner, Table } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import AppButton from '@/components/ui/AppButton'
import InfoAlert from '@/components/ui/InfoAlert'
import CardTabs from '@/components/ui/CardTabs'
import { useModal } from '@/hooks/useModalView'
import { showToast } from '@/utils/toast'
import formatDate from '@/utils/formatDate'
import StatusBadge from '@/components/planning/StatusBadge'
import GanttChart from '@/components/planning/GanttChart'
import DependencyNetwork from '@/components/planning/DependencyNetwork'
import useModuleUtils from '@/hooks/useModuleUtils'
import useOpt from '@/hooks/useOpt'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'

import { schedulesApi, taskApi, dependencyApi, milestoneApi } from './utils/schedulesApi'
import ScheduleModal from './components/ScheduleModal'
import InstantiateTemplateModal from './components/InstantiateTemplateModal'
import TaskModal from './components/TaskModal'
import ProgressModal from './components/ProgressModal'
import DependencyModal from './components/DependencyModal'
import MilestoneModal from './components/MilestoneModal'

const SUB_TABS = [
  { eventKey: 'wbs', label: 'WBS Tree', icon: 'solar:sidebar-broken' },
  { eventKey: 'gantt', label: 'Gantt', icon: 'solar:chart-broken' },
  { eventKey: 'deps', label: 'Dependencies', icon: 'solar:link-broken' },
  { eventKey: 'milestones', label: 'Milestones', icon: 'solar:flag-broken' },
  { eventKey: 'variance', label: 'Baseline & Variance', icon: 'solar:graph-up-broken' },
]

const ALLOW_ALL = { create: true, update: true, baseline: true, revise: true }

const ScheduleTab = ({ projectCode, companyId, can = ALLOW_ALL }) => {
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

  // 1. Fetch Lookups (Utils) using useModuleUtils
  const {
    initLoading: utilsLoading,
    status = {},
    dependency_type = {},
    milestone_type = {},
    task_type_choice = {},
    schedule_task = [],
    calendars = [],
    programs = [],
  } = useModuleUtils(
    schedulesApi.getUtils,
    {
      status: {},
      dependency_type: {},
      milestone_type: {},
      task_type_choice: {},
      schedule_task: { default: [], deps: [companyId] },
      calendars: { default: [], deps: [companyId] },
      programs: { default: [], deps: [companyId] },
    },
    {
      companyId: companyId,
      urlKey: 'company_id',
    }
  )

  // 2. Format dropdown options using useOpt hook
  const statusOptions = useOpt(status)
  const depTypeOptions = useOpt(dependency_type)
  const milestoneTypeOptions = useOpt(milestone_type)
  const taskTypeOptions = useOpt(task_type_choice)
  const taskOptions = useOpt(schedule_task, 'id', 'task_name')
  const calendarOptions = useOpt(calendars, 'id', 'name')
  const programOptions = useOpt(programs, 'id', 'name')

  const scheduleOptions = useMemo(() => {
    return schedules.map((s) => ({
      value: s.id,
      label: `${s.title} v${s.version}${s.is_locked ? ' 🔒' : ''}`,
    }))
  }, [schedules])

  const schedule = gantt?.schedule
  const tasks = useMemo(() => gantt?.tasks || [], [gantt])
  const dependencies = useMemo(() => gantt?.dependencies || [], [gantt])
  const milestones = useMemo(() => gantt?.milestones || [], [gantt])
  const isLocked = schedule?.is_locked

  const loadSchedules = useCallback(async (selectId) => {
    if (!companyId) return
    setLoading(true)
    try {
      const data = await schedulesApi.list(companyId, projectCode)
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
      const data = await schedulesApi.gantt(id)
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
    try {
      await fn()
      showToast(msg, 'success')
      await loadSchedules(selectedId)
      await loadGantt(selectedId)
    } catch (err) {
      showToast(err.message || 'Action failed.', 'danger')
    } finally {
      setActing(false)
    }
  }

  const refresh = () => loadGantt(selectedId)

  const runVariance = async (persist = false) => {
    setVarLoading(true)
    try {
      const data = await schedulesApi.variance(selectedId, { as_of: asOf || undefined, persist: persist ? 'true' : undefined })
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
    const depth = (t) => {
      let d = 0
      let p = t.parent_task
      while (p && byId[p]) {
        d += 1
        p = byId[p].parent_task
      }
      return d
    }
    return [...tasks]
      .sort((a, b) => (a.wbs_code || '').localeCompare(b.wbs_code || '', undefined, { numeric: true }))
      .map((t) => ({ ...t, _depth: depth(t) }))
  }, [tasks])

  const deleteTask = (t) => act(() => taskApi.remove(t.id), 'Task deleted.')
  const deleteDependency = (d) => act(() => dependencyApi.remove(d.id), 'Dependency removed.')
  const deleteMilestone = (m) => act(() => milestoneApi.remove(m.id), 'Milestone removed.')
  const signOffMilestone = (m) => act(() => milestoneApi.signOff(m.id), 'Milestone signed off.')

  if (!companyId) {
    return <InfoAlert variant="info">Open this project from the <strong>Projects</strong> list so the workspace knows its company, then the schedule loads here.</InfoAlert>
  }

  return (
    <>
      {/* version switcher + container header */}
      <div className="d-flex flex-wrap align-items-center gap-2 mb-3">
        <span className="text-muted small me-2">Schedule:</span>
        {loading ? (
          <Spinner size="sm" animation="border" />
        ) : schedules.length === 0 ? (
          <span className="text-muted small">None yet.</span>
        ) : (
          <div>
            <UniversalSearchableDropdown
              options={scheduleOptions}
              value={selectedId}
              onChange={(e) => setSelectedId(e.target.value)}
              placeholder="Select schedule"
              showIcon={false}
              compact
            />
          </div>
        )}
        {can.create && (
          <AppButton
            variant="soft-primary"
            size="sm"
            icon="solar:calendar-add-broken"
            className="ms-auto"
            onClick={scheduleModal.show}
          >
            New Schedule
          </AppButton>
        )}
      </div>

      {ganttLoading ? (
        <div className="text-center py-5 text-muted">
          <Spinner animation="border" size="sm" className="me-2" />Loading schedule…
        </div>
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
                  {schedule.calendar_name && (
                    <span className="text-muted small d-inline-flex align-items-center gap-1">
                      <IconifyIcon icon="solar:calendar-broken" />{schedule.calendar_name}
                    </span>
                  )}
                  {schedule.planning_start_date && (
                    <span className="text-muted small">
                      {formatDate(schedule.planning_start_date)} → {schedule.planning_end_date ? formatDate(schedule.planning_end_date) : '—'}
                    </span>
                  )}
                  <span className="text-muted small">{schedule.overall_progress ?? 0}% complete</span>
                </div>
                <div className="d-flex gap-1">
                  {!isLocked && can.update && (
                    <AppButton variant="soft-info" size="sm" icon="solar:copy-broken" loading={acting} onClick={templateModal.show}>
                      Instantiate Template
                    </AppButton>
                  )}
                  {!isLocked && can.baseline && (
                    <AppButton
                      variant="soft-success"
                      size="sm"
                      icon="solar:lock-broken"
                      loading={acting}
                      onClick={() => act(() => schedulesApi.baseline(selectedId), 'Schedule baselined & locked.')}
                    >
                      Baseline
                    </AppButton>
                  )}
                  {isLocked && can.revise && (
                    <AppButton
                      variant="soft-warning"
                      size="sm"
                      icon="solar:copy-broken"
                      loading={acting}
                      onClick={() =>
                        act(async () => {
                          const r = await schedulesApi.createRevision(selectedId)
                          const nid = (r?.data || r)?.id
                          if (nid) setSelectedId(nid)
                        }, 'Revision created.')
                      }
                    >
                      Create Revision
                    </AppButton>
                  )}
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
                    {!isLocked && can.update && (
                      <AppButton
                        variant="primary"
                        size="sm"
                        icon="solar:add-circle-broken"
                        onClick={() => {
                          setEditingTask(null)
                          setParentForNew(null)
                          taskModal.show()
                        }}
                      >
                        Add Task
                      </AppButton>
                    )}
                  </div>
                  {taskTree.length === 0 ? (
                    <InfoAlert variant="info" className="mb-0">No tasks yet. Add the first task or instantiate a template.</InfoAlert>
                  ) : (
                    <Table responsive hover className="align-middle mb-0">
                      <thead className="bg-light-subtle">
                        <tr className="text-muted" style={{ fontSize: '0.78rem' }}>
                          <th>WBS</th>
                          <th>Task</th>
                          <th>Start</th>
                          <th>End</th>
                          <th>Dur</th>
                          <th>Progress</th>
                          <th>Status</th>
                          {!isLocked && <th className="text-end">Actions</th>}
                        </tr>
                      </thead>
                      <tbody>
                        {taskTree.map((t) => (
                          <tr key={t.id} className={t.is_critical_path ? 'border-start border-3 border-danger' : ''}>
                            <td className="font-monospace small">{t.wbs_code}</td>
                            <td style={{ paddingLeft: 8 + t._depth * 18 }}>
                              <IconifyIcon
                                icon={t.task_type === 'summary' ? 'solar:folder-broken' : t.is_milestone ? 'solar:flag-broken' : 'solar:document-broken'}
                                className="text-muted me-1"
                              />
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
                                {can.update && t.task_type !== 'milestone' && (
                                  <AppButton
                                    variant="soft-secondary"
                                    size="sm"
                                    icon="solar:add-circle-broken"
                                    title="Add subtask"
                                    onClick={() => {
                                      setEditingTask(null)
                                      setParentForNew(t)
                                      taskModal.show()
                                    }}
                                  />
                                )}
                                {can.update && (
                                  <AppButton
                                    variant="soft-info"
                                    size="sm"
                                    icon="solar:pen-2-broken"
                                    title="Edit"
                                    className="ms-1"
                                    onClick={() => {
                                      setEditingTask(t)
                                      setParentForNew(null)
                                      taskModal.show()
                                    }}
                                  />
                                )}
                                {can.update && (
                                  <AppButton
                                    variant="soft-primary"
                                    size="sm"
                                    icon="solar:chart-square-broken"
                                    title="Log progress"
                                    className="ms-1"
                                    onClick={() => {
                                      setProgressTask(t)
                                      progressModal.show()
                                    }}
                                  />
                                )}
                                {can.update && (
                                  <AppButton
                                    variant="soft-danger"
                                    size="sm"
                                    icon="solar:trash-bin-trash-broken"
                                    title="Delete"
                                    className="ms-1"
                                    onClick={() => deleteTask(t)}
                                  />
                                )}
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
                    {!isLocked && can.update && (
                      <AppButton variant="primary" size="sm" icon="solar:add-circle-broken" onClick={depModal.show}>
                        Add Dependency
                      </AppButton>
                    )}
                  </div>
                  <DependencyNetwork tasks={tasks} dependencies={dependencies} />
                  {dependencies.length > 0 && (
                    <Table responsive bordered className="align-middle mt-3 mb-0">
                      <thead className="bg-light-subtle">
                        <tr className="text-muted" style={{ fontSize: '0.78rem' }}>
                          <th>Predecessor</th>
                          <th>Type</th>
                          <th>Successor</th>
                          <th>Lag</th>
                          {!isLocked && <th className="text-end">Actions</th>}
                        </tr>
                      </thead>
                      <tbody>
                        {dependencies.map((d) => (
                          <tr key={d.id}>
                            <td>{d.predecessor_name}</td>
                            <td><Badge bg="light" className="text-dark border">{d.dependency_type}</Badge></td>
                            <td>{d.successor_name}</td>
                            <td>{d.lag_days || 0}d</td>
                            {!isLocked && (
                              <td className="text-end">
                                {can.update && (
                                  <AppButton variant="soft-danger" size="sm" icon="solar:trash-bin-trash-broken" onClick={() => deleteDependency(d)} />
                                )}
                              </td>
                            )}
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
                    {can.update && (
                      <AppButton
                        variant="primary"
                        size="sm"
                        icon="solar:add-circle-broken"
                        onClick={() => {
                          setEditingMilestone(null)
                          milestoneModal.show()
                        }}
                      >
                        Add Milestone
                      </AppButton>
                    )}
                  </div>
                  {milestones.length === 0 ? (
                    <InfoAlert variant="info" className="mb-0">No milestones yet.</InfoAlert>
                  ) : (
                    <Table responsive bordered hover className="align-middle mb-0">
                      <thead className="bg-light-subtle">
                        <tr className="text-muted" style={{ fontSize: '0.78rem' }}>
                          <th>Name</th>
                          <th>Type</th>
                          <th>Target</th>
                          <th>Status</th>
                          <th>Flags</th>
                          <th className="text-end">Actions</th>
                        </tr>
                      </thead>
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
                              {m.requires_sign_off && m.status !== 'achieved' && can.update && (
                                <AppButton variant="soft-success" size="sm" icon="solar:check-circle-broken" title="Sign off" onClick={() => signOffMilestone(m)} />
                              )}
                              {can.update && (
                                <AppButton
                                  variant="soft-info"
                                  size="sm"
                                  icon="solar:pen-2-broken"
                                  title="Edit"
                                  className="ms-1"
                                  onClick={() => {
                                    setEditingMilestone(m)
                                    milestoneModal.show()
                                  }}
                                />
                              )}
                              {can.update && (
                                <AppButton
                                  variant="soft-danger"
                                  size="sm"
                                  icon="solar:trash-bin-trash-broken"
                                  title="Delete"
                                  className="ms-1"
                                  onClick={() => deleteMilestone(m)}
                                />
                              )}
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
                        <Col xs="auto">
                          <Form.Label className="mb-1 small">As of</Form.Label>
                          <Form.Control size="sm" type="date" value={asOf} onChange={(e) => setAsOf(e.target.value)} />
                        </Col>
                        <Col xs="auto">
                          <AppButton variant="soft-primary" size="sm" icon="solar:play-broken" loading={varLoading} onClick={() => runVariance(false)}>
                            Compute
                          </AppButton>
                        </Col>
                        <Col xs="auto">
                          <AppButton
                            variant="soft-success"
                            size="sm"
                            icon="solar:diskette-broken"
                            loading={varLoading}
                            disabled={!variance}
                            onClick={() => runVariance(true)}
                          >
                            Persist
                          </AppButton>
                        </Col>
                        {variance && <Col xs="auto"><Badge bg={variance.worst_finish_slip_days > 0 ? 'danger' : 'success'}>Worst slip: {variance.worst_finish_slip_days ?? 0}d</Badge></Col>}
                      </Row>
                      {variance ? (
                        (variance.variances || []).length === 0 ? (
                          <span className="text-muted small">No variance rows.</span>
                        ) : (
                          <Table responsive bordered hover className="align-middle mb-0">
                            <thead className="bg-light-subtle">
                              <tr className="text-muted" style={{ fontSize: '0.78rem' }}>
                                <th>Task</th>
                                <th>Finish Var (d)</th>
                                <th>Start Var (d)</th>
                                <th>Dur Var (d)</th>
                                <th>Progress Var</th>
                              </tr>
                            </thead>
                            <tbody>
                              {variance.variances.map((v) => (
                                <tr key={v.id || v.task}>
                                  <td>{v.task_name}</td>
                                  <td>
                                    <span className={`fw-semibold ${v.finish_variance_days > 0 ? 'text-danger' : v.finish_variance_days < 0 ? 'text-success' : ''}`}>
                                      {v.finish_variance_days ?? 0}
                                    </span>
                                  </td>
                                  <td>{v.start_variance_days ?? 0}</td>
                                  <td>{v.duration_variance_days ?? 0}</td>
                                  <td>{v.progress_variance ?? 0}</td>
                                </tr>
                              ))}
                            </tbody>
                          </Table>
                        )
                      ) : (
                        <span className="text-muted small">Pick an as-of date and Compute to see plan-vs-baseline variance.</span>
                      )}
                    </>
                  )}
                </>
              )}
            </CardBody>
          </Card>
        </>
      )}

      {/* Modals */}
      <ScheduleModal
        show={scheduleModal.open}
        onHide={scheduleModal.hide}
        projectCode={projectCode}
        calendarOptions={calendarOptions}
        programOptions={programOptions}
        onSuccess={(saved) => loadSchedules(saved?.id)}
      />
      <InstantiateTemplateModal
        show={templateModal.open}
        onHide={templateModal.hide}
        scheduleId={selectedId}
        companyId={companyId}
        onSuccess={refresh}
      />
      <TaskModal
        show={taskModal.open}
        onHide={taskModal.hide}
        scheduleId={selectedId}
        record={editingTask}
        parent={parentForNew}
        taskOptions={taskOptions}
        taskTypeOptions={taskTypeOptions}
        onSuccess={refresh}
      />
      <ProgressModal
        show={progressModal.open}
        onHide={progressModal.hide}
        task={progressTask}
        onSuccess={refresh}
      />
      <DependencyModal
        show={depModal.open}
        onHide={depModal.hide}
        taskOptions={taskOptions}
        depTypeOptions={depTypeOptions}
        onSuccess={refresh}
      />
      <MilestoneModal
        show={milestoneModal.open}
        onHide={milestoneModal.hide}
        scheduleId={selectedId}
        record={editingMilestone}
        taskOptions={taskOptions}
        milestoneTypeOptions={milestoneTypeOptions}
        onSuccess={refresh}
      />
    </>
  )
}

export default ScheduleTab
