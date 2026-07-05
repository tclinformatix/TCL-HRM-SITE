import React, { useMemo } from 'react'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import StatusBadge from '@/components/planning/StatusBadge'

export const useWbsTableConfig = ({
  isLocked,
  canCreate,
  canUpdate,
  canDelete,
  canAuditView,
  formatDate,
  setEditingTask,
  setParentForNew,
  taskModal,
  setProgressTask,
  progressModal,
  deleteTask,
  onHistory,
}) => {
  const columns = useMemo(
    () => [
      {
        key: 'wbs_code',
        label: 'WBS',
        render: (val) => <span className="font-monospace small">{val}</span>,
      },
      {
        key: 'task_name',
        label: 'Task',
        underlineOnHover: true,
        render: (val, t) => (
          <div style={{ paddingLeft: 8 + t._depth * 18 }}>
            <IconifyIcon
              icon={t.task_type === 'summary' ? 'solar:folder-broken' : (t.task_type === 'milestone' || t.is_milestone) ? 'solar:flag-broken' : 'solar:document-broken'}
              className="text-muted me-1"
            />
            <span className={t.task_type === 'summary' ? 'fw-semibold' : ''}>{val}</span>
          </div>
        ),
      },
      {
        key: 'planned_start',
        label: 'Start',
        render: (val) => <span className="small">{val ? formatDate(val) : '—'}</span>,
      },
      {
        key: 'planned_end',
        label: 'End',
        render: (val) => <span className="small">{val ? formatDate(val) : '—'}</span>,
      },
      {
        key: 'planned_duration_days',
        label: 'Dur',
        align: 'end',
        render: (val) => <span className="small">{val ?? '—'}</span>,
      },
      {
        key: 'progress_percentage',
        label: 'Progress',
        render: (val) => (
          <div style={{ minWidth: 90 }}>
            <div className="progress" style={{ height: 6 }}>
              <div className="progress-bar bg-info" style={{ width: `${Number(val) || 0}%` }} />
            </div>
            <small className="text-muted">{Number(val) || 0}%</small>
          </div>
        ),
      },
      {
        key: 'status',
        label: 'Status',
        render: (val) => <StatusBadge value={val} />,
      },
    ],
    [formatDate]
  )

  const actions = useMemo(
    () => {
      const list = []
      if (!isLocked) {
        if (canCreate) {
          list.push({
            key: 'addSubtask',
            icon: 'solar:add-circle-broken',
            variant: 'soft-secondary',
            title: 'Add subtask',
            visible: true,
            visibleWhen: (t) => t.task_type !== 'milestone',
            onClick: (t) => {
              setEditingTask(null)
              setParentForNew(t)
              taskModal.show()
            },
          })
        }
        if (canUpdate) {
          list.push({
            key: 'edit',
            icon: 'solar:pen-2-broken',
            variant: 'soft-info',
            title: 'Edit',
            visible: true,
            onClick: (t) => {
              setEditingTask(t)
              setParentForNew(null)
              taskModal.show()
            },
          })
        }
        if (canDelete) {
          list.push({
            key: 'delete',
            icon: 'solar:trash-bin-trash-broken',
            variant: 'soft-danger',
            title: 'Delete',
            visible: true,
            onClick: (t) => deleteTask(t),
          })
        }
      }
      if (canUpdate) {
        list.push({
          key: 'logProgress',
          icon: 'solar:chart-square-broken',
          variant: 'soft-primary',
          title: 'Log progress',
          visible: true,
          onClick: (t) => {
            setProgressTask(t)
            progressModal.show()
          },
        })
      }
      if (canAuditView) {
        list.push({
          key: 'history',
          icon: 'solar:history-broken',
          variant: 'soft-secondary',
          title: 'View History',
          visible: true,
          onClick: (t) => onHistory(t),
        })
      }
      return list
    },
    [isLocked, canCreate, canUpdate, canDelete, canAuditView, setEditingTask, setParentForNew, taskModal, setProgressTask, progressModal, deleteTask, onHistory]
  )

  return { columns, actions }
}
