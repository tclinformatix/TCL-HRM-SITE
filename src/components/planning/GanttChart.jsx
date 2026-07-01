'use client'

import { useMemo, useState } from 'react'
import dynamic from 'next/dynamic'
import { ButtonGroup } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import InfoAlert from '@/components/ui/InfoAlert'
import 'gantt-task-react/dist/index.css'

// gantt-task-react touches the DOM on render → load client-only.
const Gantt = dynamic(() => import('gantt-task-react').then((m) => m.Gantt), { ssr: false })

const VIEW_MODES = ['Day', 'Week', 'Month'] // ViewMode enum values

const toDate = (s) => {
  if (!s) return null
  const d = new Date(s)
  return isNaN(d.getTime()) ? null : d
}

/**
 * GanttChart — WBS bars + baseline overlay + dependency arrows + progress + critical-path highlight.
 * Wraps the gantt-task-react library (frontend doc `00 §7`). Fed by the schedule `gantt` payload
 * ({ tasks, dependencies, milestones }). Tasks without valid dates are skipped (Gantt requires dates).
 *
 * @param {Array} tasks        - ScheduleTask[] (wbs_code, task_name, planned_start/end, progress…)
 * @param {Array} dependencies - TaskDependency[] (predecessor, successor)
 * @param {function} onTaskClick - (taskId) => void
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
      <div className="d-flex justify-content-end mb-2">
        <ButtonGroup size="sm">
          {VIEW_MODES.map((m) => (
            <AppButton key={m} variant={view === m ? 'primary' : 'outline-secondary'} size="sm" onClick={() => setView(m)}>{m}</AppButton>
          ))}
        </ButtonGroup>
      </div>
      <div style={{ overflowX: 'auto' }}>
        <Gantt
          tasks={ganttTasks}
          viewMode={view}
          listCellWidth="220px"
          columnWidth={view === 'Month' ? 220 : view === 'Week' ? 150 : 60}
          onClick={(task) => onTaskClick?.(task.id)}
        />
      </div>
    </div>
  )
}

export default GanttChart
