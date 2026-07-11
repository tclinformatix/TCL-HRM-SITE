'use client'

import React, { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import StatusBadge from '@/components/planning/StatusBadge'

export const useIssueTableConfig = ({ can, onEdit, onDelete, onHistory }) => {
  const columns = useMemo(
    () => [
      {
        key: 'risk_ref',
        label: 'Ref',
        underlineOnHover: true,
        render: (val, row) => <span className="font-monospace small text-dark">{val || row.issue_ref || '—'}</span>,
      },
      {
        key: 'title',
        label: 'Title',
        render: (val) => <span className="fw-medium text-dark">{val || '—'}</span>,
      },
      {
        key: 'severity',
        label: 'Severity',
        render: (val, row) => {
          const sev = val || row.priority || '—'
          return (
            <Badge
              bg={
                sev === 'critical' || sev === 'high'
                  ? 'danger'
                  : sev === 'medium'
                  ? 'warning'
                  : 'secondary'
              }
              className="text-capitalize"
            >
              {sev}
            </Badge>
          )
        },
      },
      {
        key: 'priority',
        label: 'Priority',
        render: (val) => <span className="text-capitalize">{val || '—'}</span>,
      },
      {
        key: 'status',
        label: 'Status',
        render: (val) => <StatusBadge value={val} />,
      },
      {
        key: 'due_date',
        label: 'Due',
        render: (val, row) => <span className="small">{val || row.next_review_date || '—'}</span>,
      },
    ],
    []
  )

  const actions = useMemo(
    () => [
      {
        key: 'edit',
        onClick: onEdit,
      },
      {
        key: 'delete',
        onClick: onDelete,
      },
      {
        key: 'history',
        onClick: onHistory,
      },
    ],
    [onEdit, onDelete, onHistory]
  )

  return { columns, actions }
}

export default useIssueTableConfig
