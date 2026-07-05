'use client'

import { useMemo, useState } from 'react'
import dynamic from 'next/dynamic'
import { ButtonGroup } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import InfoAlert from '@/components/ui/InfoAlert'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import formatDate from '@/utils/formatDate'
import 'gantt-task-react/dist/index.css'

// gantt-task-react touches the DOM on render → load client-only.
const Gantt = dynamic(() => import('gantt-task-react').then((m) => m.Gantt), { ssr: false })

const VIEW_MODES = ['Day', 'Week', 'Month'] // ViewMode enum values

const toDate = (s) => {
  if (!s) return null
  const d = new Date(s)
  return isNaN(d.getTime()) ? null : d
}

// ─────────────────────────────────────────────────────────────────────────────
// Custom Task List Header component
// ─────────────────────────────────────────────────────────────────────────────
const CustomTaskListHeader = ({ headerHeight }) => {
  return (
    <div className="gantt-task-list-header" style={{ height: headerHeight }}>
      <div className="gantt-task-list-header-item gantt-task-list-cell-name">
        Name
      </div>
      <div className="gantt-task-list-header-item gantt-task-list-cell-date">
        From
      </div>
      <div className="gantt-task-list-header-item gantt-task-list-cell-date">
        To
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// Custom Task List Table (Rows) component
// ─────────────────────────────────────────────────────────────────────────────
const CustomTaskListTable = ({
  rowHeight,
  tasks,
  selectedTaskId,
  setSelectedTask,
  onExpanderClick,
}) => {
  return (
    <div className="gantt-task-list-table">
      {tasks.map((t) => {
        const hasChildren = t.hideChildren !== undefined
        const isExpanded = t.hideChildren === false

        return (
          <div
            key={t.id}
            className={`gantt-task-list-row ${t.id === selectedTaskId ? 'table-active' : ''}`}
            style={{ height: rowHeight }}
            onClick={() => setSelectedTask(t.id)}
          >
            {/* Name Column */}
            <div className="gantt-task-list-cell gantt-task-list-cell-name">
              <div className="gantt-task-list-name-wrapper" style={{ paddingLeft: (t._depth || 0) * 16 }}>
                {hasChildren ? (
                  <span
                    className="gantt-task-list-expander"
                    onClick={(e) => {
                      e.stopPropagation()
                      onExpanderClick(t)
                    }}
                  >
                    <IconifyIcon
                      icon={isExpanded ? "solar:alt-arrow-down-bold-duotone" : "solar:alt-arrow-right-bold-duotone"}
                      className="fs-16"
                    />
                  </span>
                ) : (
                  <span style={{ width: '1.25rem' }} /> // spacer
                )}
                <IconifyIcon
                  icon={t.task_type === 'summary' ? 'solar:folder-broken' : t.is_milestone ? 'solar:flag-broken' : 'solar:document-broken'}
                  className="text-muted me-1 fs-16"
                />
                <span className={`gantt-task-list-name text-truncate ${t.task_type === 'summary' ? 'fw-semibold text-dark' : 'text-body'}`}>
                  {t.wbs_code && (
                    <span className="font-monospace small text-muted me-1">{t.wbs_code}</span>
                  )}
                  {t.task_name}
                </span>
              </div>
            </div>
            {/* From Column */}
            <div className="gantt-task-list-cell gantt-task-list-cell-date text-muted small">
              {t.start ? formatDate(t.start) : '—'}
            </div>
            {/* To Column */}
            <div className="gantt-task-list-cell gantt-task-list-cell-date text-muted small">
              {t.end ? formatDate(t.end) : '—'}
            </div>
          </div>
        )
      })}
    </div>
  )
}

/**
 * GanttChart — WBS bars + baseline overlay + dependency arrows + progress + critical-path highlight.
 * Wraps the gantt-task-react library. Fed by the schedule `gantt` payload
 * ({ tasks, dependencies, milestones }). Tasks without valid dates are skipped.
 */
const GanttChart = ({ tasks = [], dependencies = [], onTaskClick }) => {
  const [view, setView] = useState('Month')

  // predecessor map: successorId → [predecessorId]
  const predMap = useMemo(() => {
    const m = {}
    dependencies.forEach((d) => {
      const succ = d.successor
      const pred = d.predecessor
      if (!succ || !pred) return
      ;(m[succ] = m[succ] || []).push(pred)
    })
    return m
  }, [dependencies])

  const ganttTasks = useMemo(() => {
    const byId = {}
    tasks.forEach((t) => {
      if (t && t.id) byId[t.id] = t
    })

    const getDepth = (t) => {
      let d = 0
      let p = t.parent_task
      while (p && byId[p]) {
        d += 1
        p = byId[p].parent_task
      }
      return d
    }

    return tasks
      .map((t) => {
        const start = toDate(t.planned_start)
        const end = toDate(t.planned_end) || start
        if (!start || !end) return null
        const type = t.task_type === 'summary' ? 'project' : t.is_milestone || t.task_type === 'milestone' ? 'milestone' : 'task'
        const critical = t.is_critical_path
        return {
          id: String(t.id),
          name: `${t.wbs_code ? t.wbs_code + ' ' : ''}${t.task_name}`,
          task_name: t.task_name,
          wbs_code: t.wbs_code,
          task_type: t.task_type,
          is_milestone: t.is_milestone || t.task_type === 'milestone',
          _depth: getDepth(t),
          start,
          end: type === 'milestone' ? start : end,
          progress: Number(t.progress_percentage) || 0,
          type,
          project: t.parent_task ? String(t.parent_task) : undefined,
          dependencies: predMap[t.id] ? predMap[t.id].map(String) : undefined,
          isDisabled: true,
          styles: critical
            ? { backgroundColor: '#e96767', backgroundSelectedColor: '#e96767', progressColor: '#c0392b', progressSelectedColor: '#c0392b' }
            : { backgroundColor: '#604ae3', backgroundSelectedColor: '#604ae3', progressColor: '#45c5cd', progressSelectedColor: '#45c5cd' },
        }
      })
      .filter(Boolean)
  }, [tasks, predMap])

  if (ganttTasks.length === 0) {
    return <InfoAlert variant="info" className="mb-0">No datable tasks to chart yet. Add tasks with a planned start and duration to see the Gantt.</InfoAlert>
  }

  return (
    <div>
      <style>{`
        .gantt-task-list-header {
          background-color: var(--bs-light-bg-subtle);
          border-bottom: 1px solid var(--bs-border-color);
          border-top: 1px solid var(--bs-border-color);
          border-left: 1px solid var(--bs-border-color);
          font-family: inherit;
          font-size: 0.78rem;
          font-weight: 600;
          color: #8a929d;
          letter-spacing: 0.05em;
          display: flex;
          align-items: center;
        }
        .gantt-task-list-header-item {
          padding: 0.75rem;
          height: 100%;
          display: flex;
          align-items: center;
          border-right: 1px solid var(--bs-border-color);
        }
        .gantt-task-list-table {
          border-left: 1px solid var(--bs-border-color);
          font-family: inherit;
          font-size: 0.875rem;
        }
        .gantt-task-list-row {
          display: flex;
          align-items: center;
          border-bottom: 1px solid var(--bs-border-color);
          background-color: var(--bs-card-bg, #fff);
          transition: background-color 0.15s ease;
          cursor: pointer;
        }
        .gantt-task-list-row:hover {
          background-color: var(--bs-table-hover-bg, rgba(0, 0, 0, 0.025));
        }
        .gantt-task-list-row:hover .gantt-task-list-name {
          text-decoration: underline;
          text-decoration-color: var(--bs-primary);
        }
        .gantt-task-list-cell {
          padding: 0.5rem 0.75rem;
          height: 100%;
          display: flex;
          align-items: center;
          border-right: 1px solid var(--bs-border-color);
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .gantt-task-list-name-wrapper {
          display: flex;
          align-items: center;
          gap: 0.375rem;
          width: 100%;
          overflow: hidden;
        }
        .gantt-task-list-expander {
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          width: 1.25rem;
          height: 1.25rem;
          color: var(--bs-secondary, #6c757d);
        }
        .gantt-task-list-cell-name {
          flex: 0 0 240px;
          width: 240px;
          max-width: 240px;
        }
        .gantt-task-list-cell-date {
          flex: 0 0 100px;
          width: 100px;
          max-width: 100px;
        }
      `}</style>

      <div className="d-flex justify-content-end mb-2">
        <ButtonGroup size="sm">
          {VIEW_MODES.map((m) => (
            <AppButton key={m} variant={view === m ? 'primary' : 'outline-primary'} size="sm" onClick={() => setView(m)}>{m}</AppButton>
          ))}
        </ButtonGroup>
      </div>
      <div style={{ overflowX: 'auto' }}>
        <Gantt
          tasks={ganttTasks}
          viewMode={view}
          listCellWidth="440px"
          columnWidth={view === 'Month' ? 220 : view === 'Week' ? 150 : 60}
          onClick={(task) => onTaskClick?.(task.id)}
          TaskListHeader={CustomTaskListHeader}
          TaskListTable={CustomTaskListTable}
        />
      </div>
    </div>
  )
}

export default GanttChart
