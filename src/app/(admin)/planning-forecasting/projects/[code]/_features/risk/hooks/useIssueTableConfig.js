'use client'

import React, { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import { defineColumn, makeTextColumn } from '@/core'

export const useIssueTableConfig = ({ can, onEdit, onDelete, onHistory }) => {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'risk_ref',
        label: 'Ref',
        underlineOnHover: true,
        render: (val, row) => <span className="font-monospace small text-dark">{val || row.issue_ref || '—'}</span>,
      }),
      makeTextColumn({
        key: 'title',
        label: 'Title',
        weight: 'medium',
      }),
      defineColumn({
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
      }),
      defineColumn({
        key: 'priority',
        label: 'Priority',
        render: (val) => <span className="text-capitalize">{val || '—'}</span>,
      }),
      defineColumn({
        key: 'status',
        label: 'Status',
      }),
      defineColumn({
        key: 'due_date',
        label: 'Due',
        render: (val, row) => <span className="small">{val || row.next_review_date || '—'}</span>,
      }),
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
