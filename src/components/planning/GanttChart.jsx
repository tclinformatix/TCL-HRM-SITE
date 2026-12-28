'use client'

import { useCallback, useMemo, useRef, useState } from 'react'
import dynamic from 'next/dynamic'
import { ButtonGroup, Dropdown } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import InfoAlert from '@/components/ui/InfoAlert'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import formatDate from '@/utils/formatDate'
import { showToast } from '@/utils/toast'
import { exportFileName, exportVisualAsPdf, exportVisualAsPng } from '@/utils/exportVisual'
import { exportGanttWorkbook } from '@/utils/exportGanttExcel'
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
  setSelectedTaskId,
  onExpanderClick,
}) => {
  return (
    <div className="gantt-task-list-table">
      {tasks.map((t) => {
        const hasChildren = t.hideChildren !== undefined
        const isExpanded = t.hideChildren === false
        const isSelected = t.id === selectedTaskId

        return (
          <div
            key={t.id}
            className={`gantt-task-list-row ${isSelected ? 'table-active' : ''}`}
            style={{ height: rowHeight }}
            onClick={() => setSelectedTaskId(t.id)}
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
                  <span className="gantt-task-list-spacer" />
                )}
                <IconifyIcon
                  icon={
                    t.task_type === 'summary' 
                      ? 'solar:folder-bold-duotone' 
                      : t.is_milestone 
                        ? 'solar:flag-bold-duotone' 
                        : 'solar:document-text-bold-duotone'
                  }
                  className="me-1 fs-16"
                  style={{
                    color: t.task_type === 'summary'
                      ? '#ffc107' // amber
                      : t.is_milestone
                        ? '#dc3545' // red
                        : '#604ae3' // purple
                  }}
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
const GanttChart = ({
  tasks = [],
  dependencies = [],
  milestones = [],
  schedule = {},
  projectCode = '',
  onTaskClick,
}) => {
  const [view, setView] = useState('Month')
  const [selectedTaskId, setSelectedTaskId] = useState(null)
  const [busy, setBusy] = useState(false)
  const chartRef = useRef(null)

  // Three shapes of the same schedule, because they answer different questions:
  // the image is for a report or a slide, the PDF for circulation, and the
  // workbook for anyone who needs to re-plan rather than merely read.
  const download = useCallback(async (kind) => {
    setBusy(true)
    try {
      const name = exportFileName(`gantt-${view.toLowerCase()}`, projectCode || schedule.title)
      if (kind === 'xlsx') {
        await exportGanttWorkbook({
          tasks,
dependencies,
milestones,
schedule,
projectCode,
          fileName: exportFileName('schedule', projectCode || schedule.title),
        })
      } else if (kind === 'png') {
        await exportVisualAsPng(chartRef.current, name)
      } else {
        await exportVisualAsPdf(chartRef.current, name, null, {
          title: [projectCode, schedule.title, `Gantt (${view.toLowerCase()} view)`].filter(Boolean).join(' · '),
        })
      }
      showToast(kind === 'pdf' ? 'PDF opened in a new tab.' : 'Download ready.', 'success')
    } catch (err) {
      showToast(err?.message || 'Export failed.', 'danger')
    } finally {
      setBusy(false)
    }
  }, [tasks, dependencies, milestones, schedule, projectCode, view])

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

        const getStyles = () => {
          if (type === 'project') {
            return {
              backgroundColor: '#fb923c', // medium orange summary
              backgroundSelectedColor: '#f97316',
              progressColor: '#ea580c', // rich orange progress
              progressSelectedColor: '#c2410c',
            }
          }
          if (type === 'milestone') {
            return {
              backgroundColor: '#dc2626', // rich milestone red
              backgroundSelectedColor: '#b91c1c',
              progressColor: '#dc2626',
              progressSelectedColor: '#b91c1c',
            }
          }
          if (critical) {
            return {
              backgroundColor: '#f87171', // medium critical red
              backgroundSelectedColor: '#ef4444',
              progressColor: '#dc2626', // rich critical red progress
              progressSelectedColor: '#b91c1c',
            }
          }
          return {
            backgroundColor: '#7d6dfa', // medium primary purple
            backgroundSelectedColor: '#6c5cf2',
            progressColor: '#5037eb', // rich primary purple progress
            progressSelectedColor: '#4228df',
          }
        }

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
          styles: getStyles(),
        }
      })
      .filter(Boolean)
  }, [tasks, predMap])

  const BoundTaskListTable = useMemo(() => {
    const Table = (props) => (
      <CustomTaskListTable
        {...props}
        selectedTaskId={selectedTaskId}
        setSelectedTaskId={setSelectedTaskId}
      />
    )
    Table.displayName = 'BoundTaskListTable'
    return Table
  }, [selectedTaskId])

  if (ganttTasks.length === 0) {
    return <InfoAlert variant="info" className="mb-0">No datable tasks to chart yet. Add tasks with a planned start and duration to see the Gantt.</InfoAlert>
  }

  return (
    <div className="gantt-chart-container">
      <style>{`
        .gantt-task-list-header {
          background-color: var(--bs-light-bg-subtle);
          border-top: 1px solid var(--bs-border-color);
          border-bottom: 1px solid var(--bs-border-color);
          border-left: 1px solid var(--bs-border-color);
          font-family: inherit;
          font-size: 0.75rem;
          font-weight: 600;
          color: #8a929d;
          letter-spacing: 0.05em;
          text-transform: uppercase;
          display: flex;
          align-items: stretch;
        }
        .gantt-task-list-header-item {
          padding: 0 0.75rem;
          height: 100%;
          display: flex;
          align-items: flex-end;
          padding-bottom: 10px;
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
          transition: background-color 0.15s ease, border-left-color 0.15s ease;
          cursor: pointer;
          border-left: 0px solid transparent;
        }
        .gantt-task-list-row:hover {
          background-color: var(--bs-table-hover-bg, rgba(0, 0, 0, 0.025));
        }
        .gantt-task-list-row.table-active {
          background-color: rgba(96, 74, 227, 0.05) !important;
          border-left: 4px solid var(--bs-primary, #604ae3) !important;
        }
        .gantt-task-list-row.table-active .gantt-task-list-cell-name {
          padding-left: calc(0.75rem - 4px) !important;
        }
        .gantt-task-list-row.table-active .gantt-task-list-name,
        .gantt-task-list-row.table-active .gantt-task-list-cell-date {
          color: var(--bs-primary, #604ae3) !important;
          font-weight: 600 !important;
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
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 1.25rem;
          height: 1.25rem;
          border-radius: 4px;
          color: var(--bs-secondary, #6c757d);
          transition: background-color 0.15s ease, color 0.15s ease;
        }
        .gantt-task-list-expander:hover {
          background-color: var(--bs-light-bg-subtle, rgba(0, 0, 0, 0.05));
          color: var(--bs-primary, #604ae3);
        }
        .gantt-task-list-spacer {
          width: 1.25rem;
          flex-shrink: 0;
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

        /* Scoped scrollbars for Gantt container */
        .gantt-chart-container ::-webkit-scrollbar {
          width: 6px;
          height: 6px;
        }
        .gantt-chart-container ::-webkit-scrollbar-track {
          background: transparent;
        }
        .gantt-chart-container ::-webkit-scrollbar-thumb {
          background: rgba(0, 0, 0, 0.12);
          border-radius: 4px;
        }
        .gantt-chart-container ::-webkit-scrollbar-thumb:hover {
          background: rgba(0, 0, 0, 0.25);
        }

        /* Unified Timeline Header Overrides */
        svg rect._35nLX {
          fill: var(--bs-light-bg-subtle) !important;
          stroke: var(--bs-border-color) !important;
          stroke-width: 1px !important;
        }
        svg text._2q1Kt {
          font-family: var(--bs-font-sans-serif) !important;
          font-size: 0.65rem !important;
          font-weight: 700 !important;
          fill: var(--bs-primary, #604ae3) !important;
          letter-spacing: 0.08em !important;
        }
        svg text._9w8d5 {
          font-family: var(--bs-font-sans-serif) !important;
          font-size: 0.75rem !important;
          font-weight: 600 !important;
          fill: #8a929d !important;
          letter-spacing: 0.02em !important;
        }
        svg line._1rLuZ {
          stroke: var(--bs-border-color) !important;
        }

        /* Gantt Grid Gridlines Overrides */
        svg line._3rUKi {
          stroke: var(--bs-border-color) !important;
          opacity: 0.6;
        }
        svg line._RuwuK {
          stroke: var(--bs-border-color) !important;
          opacity: 0.6;
        }

        /* High-Contrast Gantt Text Labels Styling */
        svg text._3zRJQ {
          font-family: var(--bs-font-sans-serif) !important;
          fill: #ffffff !important;
          font-weight: 600 !important;
          font-size: 0.72rem !important;
          letter-spacing: 0.02em !important;
        }
        svg text._3zRJQ._3KcaM {
          fill: #475569 !important;
          font-weight: 500 !important;
        }

        /* The chart body is painted by the library itself: alternating white/#f5f5f5
           row bands and a cream "today" column, with the out-of-bar task labels in a
           dark slate that only reads because it sits on those light bands. On a dark
           page the whole plot area came through as a bright slab. Repaint the bands
           on the dark surface and lift the labels with them — they have to move
           together, or fixing one makes the other unreadable. */
        [data-bs-theme="dark"] .gantt-chart-container svg rect._2dZTy {
          fill: #1c252e !important;
        }
        [data-bs-theme="dark"] .gantt-chart-container svg rect._2dZTy:nth-of-type(even) {
          fill: #232d38 !important;
        }
        [data-bs-theme="dark"] .gantt-chart-container svg g.today rect {
          fill: rgba(96, 165, 250, 0.12) !important;
        }
        /* The out-of-bar labels carry only _3KcaM, never _3zRJQ, so the compound
           selector above has never matched them — they render at the library's own
           #555. Harmless on white; invisible on the dark plot area. */
        [data-bs-theme="dark"] .gantt-chart-container svg text._3KcaM {
          fill: #c7ccd3 !important;
        }
        [data-bs-theme="dark"] .gantt-chart-container svg rect._35nLX {
          fill: rgba(255, 255, 255, 0.04) !important;
        }
      `}</style>

      <div className="d-flex justify-content-end align-items-center gap-2 mb-2" data-export-hide>
        <ButtonGroup size="sm">
          {VIEW_MODES.map((m) => (
            <AppButton key={m} variant={view === m ? 'primary' : 'outline-primary'} size="sm" onClick={() => setView(m)}>{m}</AppButton>
          ))}
        </ButtonGroup>
        <Dropdown align="end">
          <Dropdown.Toggle size="sm" variant="soft-secondary" disabled={busy}>
            <IconifyIcon icon={busy ? 'solar:hourglass-broken' : 'solar:download-minimalistic-broken'} className="me-1" />
            {busy ? 'Preparing…' : 'Download'}
          </Dropdown.Toggle>
          <Dropdown.Menu>
            <Dropdown.Header className="small">This view</Dropdown.Header>
            <Dropdown.Item onClick={() => download('png')}>
              <IconifyIcon icon="solar:gallery-broken" className="me-2" />PNG image
            </Dropdown.Item>
            <Dropdown.Item onClick={() => download('pdf')}>
              <IconifyIcon icon="solar:file-text-broken" className="me-2" />PDF document
            </Dropdown.Item>
            <Dropdown.Divider />
            <Dropdown.Header className="small">Working copy</Dropdown.Header>
            <Dropdown.Item onClick={() => download('xlsx')}>
              <IconifyIcon icon="solar:document-add-broken" className="me-2" />Excel workbook
              <div className="text-muted" style={{ fontSize: '0.7rem' }}>Live formulas, outline &amp; bars</div>
            </Dropdown.Item>
          </Dropdown.Menu>
        </Dropdown>
      </div>
      <div ref={chartRef} style={{ overflowX: 'auto' }}>
        <Gantt
          tasks={ganttTasks}
          viewMode={view}
          listCellWidth="440px"
          rowHeight={50}
          headerHeight={50}
          barCornerRadius={6}
          columnWidth={view === 'Month' ? 220 : view === 'Week' ? 150 : 60}
          onClick={(task) => {
            setSelectedTaskId(task.id)
            onTaskClick?.(task.id)
          }}
          TaskListHeader={CustomTaskListHeader}
          TaskListTable={BoundTaskListTable}
        />
      </div>
    </div>
  )
}

export default GanttChart
