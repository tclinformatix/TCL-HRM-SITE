'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Card, CardBody, Spinner } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import AppButton from '@/components/ui/AppButton'
import InfoAlert from '@/components/ui/InfoAlert'
import CardTabs from '@/components/ui/CardTabs'
import { useModal } from '@/hooks/useModalView'
import { showToast } from '@/utils/toast'
import formatDate from '@/utils/formatDate'
import StatusBadge from '@/components/planning/StatusBadge'
import useModulePermissions from '@/hooks/useModulePermissions'
import useModuleUtils from '@/hooks/useModuleUtils'
import useOpt from '@/hooks/useOpt'
import AccessDeniedView from '@/components/guards/AccessDeniedView'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'

import { schedulesApi, taskApi, dependencyApi, milestoneApi } from './utils/schedulesApi'
import ScheduleModal from './components/ScheduleModal'
import InstantiateTemplateModal from './components/InstantiateTemplateModal'
import TaskModal from './components/TaskModal'
import ProgressModal from './components/ProgressModal'
import DependencyModal from './components/DependencyModal'
import MilestoneModal from './components/MilestoneModal'

// Tabs
import WbsTab from './components/WbsTab'
import GanttTab from './components/GanttTab'
import DependenciesTab from './components/DependenciesTab'
import MilestonesTab from './components/MilestonesTab'
import VarianceTab from './components/VarianceTab'

const SUB_TABS = [
  { eventKey: 'wbs', label: 'WBS Tree', icon: 'solar:sidebar-broken' },
  { eventKey: 'gantt', label: 'Gantt', icon: 'solar:chart-broken' },
  { eventKey: 'deps', label: 'Dependencies', icon: 'solar:link-broken' },
  { eventKey: 'milestones', label: 'Milestones', icon: 'solar:flag-broken' },
  { eventKey: 'variance', label: 'Baseline & Variance', icon: 'solar:graph-up-broken' },
]

const ScheduleTab = ({ projectCode, companyId }) => {
  const router = useRouter()
  const searchParams = useSearchParams()
  const urlScheduleId = searchParams.get('scheduleId')

  const { loading: permissionsLoading, can } = useModulePermissions('project-schedule', [
    'view',
    'create',
    'update',
    'delete',
    'baseline',
    'revise',
    'audit-view',
    'audit-view-model',
  ])

  const urlSubTab = searchParams.get('subTab')
  const initialTab = ['wbs', 'gantt', 'deps', 'milestones', 'variance'].includes(urlSubTab) ? urlSubTab : 'wbs'
  const [activeTab, setActiveTab] = useState(initialTab)

  useEffect(() => {
    const currentSubTab = searchParams.get('subTab')
    const validTab = ['wbs', 'gantt', 'deps', 'milestones', 'variance'].includes(currentSubTab) ? currentSubTab : 'wbs'
    if (validTab !== activeTab) {
      setActiveTab(validTab)
    }
  }, [searchParams, activeTab])

  const [schedules, setSchedules] = useState([])
  const [selectedId, setSelectedId] = useState(null)

  useEffect(() => {
    if (urlScheduleId && urlScheduleId !== selectedId) {
      const exists = schedules.some((s) => String(s.id) === String(urlScheduleId))
      if (exists) {
        setSelectedId(urlScheduleId)
      }
    }
  }, [urlScheduleId, selectedId, schedules])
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
  const confirmModal = useModal()

  const [historyModalState, setHistoryModalState] = useState({
    open: false,
    fetchData: null,
    modelName: '',
  })

  const openHistory = useCallback((fetchData, modelName) => {
    setHistoryModalState({
      open: true,
      fetchData,
      modelName,
    })
  }, [])

  const [confirmConfig, setConfirmConfig] = useState({
    actionName: '',
    message: '',
    variant: 'danger',
    onConfirm: () => {},
  })

  const triggerConfirm = (config) => {
    setConfirmConfig({
      actionName: config.actionName || 'Submit',
      message: config.message || 'Are you sure?',
      variant: config.variant || 'success',
      onConfirm: async () => {
        confirmModal.hide()
        await config.onConfirm()
      },
    })
    confirmModal.show()
  }

  const [editingTask, setEditingTask] = useState(null)
  const [parentForNew, setParentForNew] = useState(null)
  const [progressTask, setProgressTask] = useState(null)
  const [editingMilestone, setEditingMilestone] = useState(null)

  // variance
  const [asOf, setAsOf] = useState('')
  const [variance, setVariance] = useState(null)
  const [varLoading, setVarLoading] = useState(false)

  const fetchUtilsWithScheduleFirst = useCallback(
    (schedId, compId) => {
      return schedulesApi.getUtils(compId, schedId)
    },
    []
  )

  // 1. Fetch Lookups (Utils) using useModuleUtils
  const {
    dependency_type = {},
    milestone_type = {},
    task_type_choice = {},
    schedule_task = [],
    calendars = [],
    programs = [],
    refetch: refetchUtils,
  } = useModuleUtils(
    fetchUtilsWithScheduleFirst,
    {
      dependency_type: { default: {}, deps: [selectedId, companyId] },
      milestone_type: { default: {}, deps: [selectedId, companyId] },
      task_type_choice: { default: {}, deps: [selectedId, companyId] },
      schedule_task: { default: [], deps: [selectedId, companyId] },
      calendars: { default: [], deps: [selectedId, companyId] },
      programs: { default: [], deps: [selectedId, companyId] },
    },
    {
      companyId: companyId,
      urlKey: 'company_id',
      skipMount: true,
    }
  )

  // 2. Format dropdown options using useOpt hook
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

      const currentUrlParam = new URLSearchParams(window.location.search).get('scheduleId')

      // 1. Resolve selectId in case it was passed as an API response object
      let resolvedId = selectId
      if (selectId && typeof selectId === 'object') {
        resolvedId = selectId.id || selectId.data?.id
      }

      // 2. Determine the latest version to use as a fallback
      const sortedRows = [...rows].sort((a, b) => {
        const verA = parseFloat(a.version) || 0
        const verB = parseFloat(b.version) || 0
        if (verB !== verA) return verB - verA
        return String(b.id).localeCompare(String(a.id))
      })
      const latestScheduleId = sortedRows[0]?.id || null

      // 3. Select targetId: resolvedId, or urlId (if valid), or latest version fallback
      let targetId = resolvedId
      if (!targetId && currentUrlParam && rows.some((s) => String(s.id) === String(currentUrlParam))) {
        targetId = currentUrlParam
      }
      if (!targetId || !rows.some((s) => String(s.id) === String(targetId))) {
        targetId = latestScheduleId
      }

      setSelectedId(targetId)

      if (targetId && targetId !== currentUrlParam) {
        const params = new URLSearchParams(window.location.search)
        params.set('scheduleId', targetId)
        router.replace(`${window.location.pathname}?${params.toString()}`, { scroll: false })
      }
    } catch (err) {
      showToast(err.message || 'Failed to load schedules.', 'danger')
    } finally {
      setLoading(false)
    }
  }, [companyId, projectCode, router])

  const loadGantt = useCallback(async (id) => {
    let resolvedId = id
    if (id && typeof id === 'object') {
      resolvedId = id.id || id.data?.id
    }
    if (!resolvedId) { setGantt(null); return }
    setGanttLoading(true)
    try {
      const data = await schedulesApi.gantt(resolvedId)
      setGantt(data?.data || data)
    } catch (err) {
      showToast(err.message || 'Failed to load schedule.', 'danger')
    } finally {
      setGanttLoading(false)
    }
  }, [])

  useEffect(() => { loadSchedules() }, [loadSchedules])
  useEffect(() => { loadGantt(selectedId) }, [selectedId, loadGantt])

  useEffect(() => {
    if (taskModal.open || depModal.open || milestoneModal.open) {
      refetchUtils()
    }
  }, [taskModal.open, depModal.open, milestoneModal.open, refetchUtils])

  const act = async (fn, msg) => {
    setActing(true)
    try {
      const res = await fn()
      showToast(msg, 'success')
      
      let targetId = selectedId
      if (res) {
        if (typeof res === 'string') {
          targetId = res
        } else if (typeof res === 'object') {
          const possibleId = res.id || res.data?.id
          if (possibleId && typeof possibleId === 'string') {
            targetId = possibleId
          }
        }
      }

      await loadSchedules(targetId)
      await loadGantt(targetId)
      refetchUtils()
    } catch (err) {
      showToast(err.message || 'Action failed.', 'danger')
    } finally {
      setActing(false)
    }
  }

  const refresh = () => {
    loadGantt(selectedId)
    refetchUtils()
  }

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

  if (permissionsLoading) {
    return (
      <div className="text-center py-5 text-muted">
        <Spinner animation="border" size="sm" className="me-2" />Checking permissions…
      </div>
    )
  }

  if (!can.view) {
    return <AccessDeniedView tabName="Schedule" />
  }

  const deleteTask = (t) => {
    triggerConfirm({
      actionName: 'Delete Task',
      message: `Are you sure you want to delete task "${t.task_name}"?`,
      variant: 'danger',
      onConfirm: () => act(() => taskApi.remove(t.id), 'Task deleted.'),
    })
  }
  const deleteDependency = (d) => {
    triggerConfirm({
      actionName: 'Delete Dependency',
      message: `Are you sure you want to delete the dependency between "${d.predecessor_name}" and "${d.successor_name}"?`,
      variant: 'danger',
      onConfirm: () => act(() => dependencyApi.remove(d.id), 'Dependency removed.'),
    })
  }
  const deleteMilestone = (m) => {
    triggerConfirm({
      actionName: 'Delete Milestone',
      message: `Are you sure you want to delete milestone "${m.name}"?`,
      variant: 'danger',
      onConfirm: () => act(() => milestoneApi.remove(m.id), 'Milestone removed.'),
    })
  }
  const signOffMilestone = (m) => {
    triggerConfirm({
      actionName: 'Sign Off Milestone',
      message: `Are you sure you want to sign off milestone "${m.name}"?`,
      variant: 'success',
      onConfirm: () => act(() => milestoneApi.signOff(m.id), 'Milestone signed off.'),
    })
  }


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
              onChange={(e) => {
                const newId = e.target.value
                setSelectedId(newId)
                const params = new URLSearchParams(window.location.search)
                if (newId) {
                  params.set('scheduleId', newId)
                } else {
                  params.delete('scheduleId')
                }
                router.replace(`${window.location.pathname}?${params.toString()}`, { scroll: false })
              }}
              placeholder="Select schedule"
              showIcon={false}
              compact
            />
          </div>
        )}
        {can.auditViewModel && (
          <AppButton
            variant="soft-secondary"
            size="sm"
            icon="solar:history-broken"
            className={can.create ? 'ms-auto me-1' : 'ms-auto'}
            onClick={() => openHistory(() => schedulesApi.modelHistory(), 'Schedule Model History')}
          >
            Audit Trail
          </AppButton>
        )}
        {can.create && (
          <AppButton
            variant="soft-primary"
            size="sm"
            icon="solar:calendar-add-broken"
            className={can.auditViewModel ? '' : 'ms-auto'}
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
                  {can.auditView && (
                    <AppButton
                      variant="link"
                      size="sm"
                      className="p-0 text-muted d-inline-flex align-items-center"
                      title="View Schedule History"
                      onClick={() => openHistory(() => schedulesApi.history(schedule.id), `Schedule: ${schedule.title} v${schedule.version}`)}
                    >
                      <IconifyIcon icon="solar:history-broken" style={{ fontSize: '1.1rem' }} />
                    </AppButton>
                  )}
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
                      onClick={() =>
                        triggerConfirm({
                          actionName: 'Baseline Schedule',
                          message: 'Are you sure you want to baseline and lock this schedule? This will freeze the schedule version and create a baseline target.',
                          variant: 'success',
                          onConfirm: () => act(() => schedulesApi.baseline(selectedId), 'Schedule baselined & locked.'),
                        })
                      }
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
                        triggerConfirm({
                          actionName: 'Create Revision',
                          message: 'Are you sure you want to create a new revision of this schedule? This will clone the baselined schedule into a new draft version.',
                          variant: 'warning',
                          onConfirm: () =>
                            act(async () => {
                              const r = await schedulesApi.createRevision(selectedId)
                              return (r?.data || r)?.id
                            }, 'Revision created.'),
                        })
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
            <CardTabs
              tabs={SUB_TABS}
              activeKey={activeTab}
              onSelect={(tabKey) => {
                setActiveTab(tabKey)
                const params = new URLSearchParams(window.location.search)
                params.set('subTab', tabKey)
                router.replace(`${window.location.pathname}?${params.toString()}`, { scroll: false })
              }}
            />
            <CardBody>
              {/* WBS TREE */}
              {activeTab === 'wbs' && (
                <WbsTab
                  isLocked={isLocked}
                  can={can}
                  taskTree={taskTree}
                  ganttLoading={ganttLoading}
                  formatDate={formatDate}
                  setEditingTask={setEditingTask}
                  setParentForNew={setParentForNew}
                  taskModal={taskModal}
                  setProgressTask={setProgressTask}
                  progressModal={progressModal}
                  deleteTask={deleteTask}
                  canAuditView={can.auditView}
                  onHistory={(t) => openHistory(() => taskApi.history(t.id), `Task: ${t.task_name}`)}
                  canAuditViewModel={can.auditViewModel}
                  onModelHistory={() => openHistory(() => taskApi.modelHistory(), 'Task Model History')}
                />
              )}

              {/* GANTT */}
              {activeTab === 'gantt' && (
                <GanttTab tasks={tasks} dependencies={dependencies} />
              )}

              {/* DEPENDENCIES */}
              {activeTab === 'deps' && (
                <DependenciesTab
                  isLocked={isLocked}
                  can={can}
                  depModal={depModal}
                  tasks={tasks}
                  dependencies={dependencies}
                  deleteDependency={deleteDependency}
                  canAuditView={can.auditView}
                  onHistory={(d) => openHistory(() => dependencyApi.history(d.id), `Dependency: ${d.predecessor_name} → ${d.successor_name}`)}
                  canAuditViewModel={can.auditViewModel}
                  onModelHistory={() => openHistory(() => dependencyApi.modelHistory(), 'Dependency Model History')}
                />
              )}

              {/* MILESTONES */}
              {activeTab === 'milestones' && (
                <MilestonesTab
                  can={can}
                  setEditingMilestone={setEditingMilestone}
                  milestoneModal={milestoneModal}
                  milestones={milestones}
                  formatDate={formatDate}
                  signOffMilestone={signOffMilestone}
                  deleteMilestone={deleteMilestone}
                  canAuditView={can.auditView}
                  onHistory={(m) => openHistory(() => milestoneApi.history(m.id), `Milestone: ${m.name}`)}
                  canAuditViewModel={can.auditViewModel}
                  onModelHistory={() => openHistory(() => milestoneApi.modelHistory(), 'Milestone Model History')}
                />
              )}

              {/* VARIANCE */}
              {activeTab === 'variance' && (
                <VarianceTab
                  schedule={schedule}
                  asOf={asOf}
                  setAsOf={setAsOf}
                  varLoading={varLoading}
                  runVariance={runVariance}
                  variance={variance}
                />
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
      <ActionConfirmModal
        show={confirmModal.open}
        onHide={confirmModal.hide}
        onConfirm={confirmConfig.onConfirm}
        actionName={confirmConfig.actionName}
        variant={confirmConfig.variant}
        message={confirmConfig.message}
      />
      <RecordHistoryModal
        show={historyModalState.open}
        onHide={() => setHistoryModalState({ open: false, fetchData: null, modelName: '' })}
        fetchData={historyModalState.fetchData}
        modelName={historyModalState.modelName}
      />
    </>
  )
}

export default ScheduleTab
