'use client'

import React, { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import StatusBadge from '@/components/planning/StatusBadge'

export const useEscalationTableConfig = ({
  can,
  employeeOptions = [],
  meetingOptions = [],
  portfolioOptions = [],
  programOptions = [],
  onView,
  onAcknowledge,
  onResolve,
  onEdit,
  onDelete,
  onHistory
}) => {
  const columns = useMemo(
    () => [
      {
        key: 'escalation_ref',
        label: 'Ref',
        underlineOnHover: true,
        render: (val, row) => (
          <span className="font-monospace small text-dark cursor-pointer fw-semibold" onClick={() => onView?.(row)}>
            {val || `ESC-${row.id?.substring(0, 4) || '—'}`}
          </span>
        )
      },
      {
        key: 'level',
        label: 'Level / Target',
        render: (_, row) => {
          let target = '—'
          if (row.level === 'portfolio') {
            const port = portfolioOptions.find((p) => String(p.value) === String(row.portfolio))
            target = row.portfolio_name || (port ? port.label : row.portfolio) || '—'
          } else if (row.level === 'program') {
            const prog = programOptions.find((p) => String(p.value) === String(row.program))
            target = row.program_name || (prog ? prog.label : row.program) || '—'
          } else if (row.level === 'project') {
            target = row.project_name || row.project || '—'
          } else if (row.level === 'task') {
            target = row.task_name || row.task || '—'
          }
          return (
            <div>
              <div className="fw-semibold small text-muted text-capitalize">{row.level || '—'}</div>
              <div className="text-dark small text-truncate" style={{ maxWidth: '180px' }}>{target}</div>
            </div>
          )
        }
      },
      {
        key: 'reason',
        label: 'Reason',
        render: (val, row) => (
          <div className="text-wrap cursor-pointer" style={{ minWidth: '180px', maxWidth: '300px', wordBreak: 'break-word' }} onClick={() => onView?.(row)}>
            {val || '—'}
          </div>
        )
      },
      {
        key: 'severity',
        label: 'Severity',
        render: (val) => {
          const bg =
            val === 'critical' || val === 'high'
              ? 'danger'
              : val === 'medium'
              ? 'warning'
              : 'secondary'
          return (
            <Badge bg={bg} className="text-capitalize">
              {val || '—'}
            </Badge>
          )
        }
      },
      {
        key: 'raised_by',
        label: 'Raised By',
        render: (val, row) => {
          if (row.raised_by_name) return row.raised_by_name
          if (!val) return '—'
          const emp = employeeOptions.find((e) => String(e.value) === String(val))
          return emp ? emp.label : val
        }
      },
      {
        key: 'escalated_to',
        label: 'Escalated To',
        render: (val, row) => {
          if (row.escalated_to_name) return row.escalated_to_name
          if (!val) return '—'
          const emp = employeeOptions.find((e) => String(e.value) === String(val))
          return emp ? emp.label : val
        }
      },
      {
        key: 'linked_info',
        label: 'Linked Info',
        render: (_, row) => {
          if (!row.linked_meeting && !row.linked_decision) return '—'
          const meet = meetingOptions.find((m) => String(m.value) === String(row.linked_meeting))
          const meetText = row.linked_meeting_title || (meet ? meet.label : '')
          return (
            <div className="small">
              {row.linked_meeting && (
                <div className="text-muted text-truncate" style={{ maxWidth: '160px' }} title={meetText}>
                  <strong>Meeting:</strong> {meetText || 'Yes'}
                </div>
              )}
              {row.linked_decision && (
                <div className="text-muted text-truncate" style={{ maxWidth: '160px' }} title={row.linked_decision_title || row.linked_decision}>
                  <strong>Decision:</strong> {row.linked_decision_title || 'Yes'}
                </div>
              )}
            </div>
          )
        }
      },
      {
        key: 'status',
        label: 'Status',
        render: (val) => <StatusBadge value={val} />
      }
    ],
    [employeeOptions, meetingOptions, portfolioOptions, programOptions, onView]
  )

  const actions = useMemo(
    () => [
      {
        key: 'view',
        label: 'View',
        icon: 'solar:eye-broken',
        variant: 'soft-primary',
        visible: can?.view,
        onClick: onView
      },
      {
        key: 'acknowledge',
        label: 'Acknowledge',
        icon: 'solar:check-read-broken',
        variant: 'soft-info',
        visible: (row) => can?.update && row?.status === 'open',
        onClick: onAcknowledge
      },
      {
        key: 'resolve',
        label: 'Resolve',
        icon: 'solar:check-circle-broken',
        variant: 'soft-success',
        visible: (row) => can?.update && row?.status !== 'resolved',
        onClick: onResolve
      },
      // {
      //   key: 'edit',
      //   label: 'Edit',
      //   icon: 'solar:pen-2-broken',
      //   variant: 'soft-secondary',
      //   visible: (row) => can?.update && row?.status !== 'resolved',
      //   onClick: onEdit
      // },
      {
        key: 'delete',
        label: 'Delete',
        icon: 'solar:trash-bin-trash-broken',
        variant: 'soft-danger',
        visible: can?.delete,
        onClick: onDelete
      },
      {
        key: 'history',
        label: 'History',
        icon: 'solar:history-broken',
        variant: 'soft-secondary',
        visible: can?.auditView,
        onClick: onHistory
      }
    ],
    [can?.view, can?.update, can?.delete, can?.auditView, onView, onAcknowledge, onResolve, onEdit, onDelete, onHistory]
  )

  return { columns, actions }
}

export default useEscalationTableConfig
