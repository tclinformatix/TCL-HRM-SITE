'use client'

import React, { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import StatusBadge from '@/components/planning/StatusBadge'

export const useConstraintTableConfig = ({ can, onEdit, onDelete, onHistory }) => {
  const columns = useMemo(
    () => [
      {
        key: 'description',
        label: 'Description',
        whiteSpace: 'normal',
        render: (val) => <span className="fw-medium text-dark text-wrap text-break">{val || '—'}</span>,
      },
      {
        key: 'constraint_type',
        label: 'Type',
        render: (val) => <span className="text-capitalize small">{val || '—'}</span>,
      },
      {
        key: 'severity',
        label: 'Severity',
        render: (val) => {
          const sev = val || 'medium'
          return (
            <Badge
              bg={
                sev === 'critical' || sev === 'high'
                  ? 'danger'
                  : sev === 'medium'
                  ? 'warning'
                  : 'secondary'
              }
              className="text-capitalize small"
            >
              {sev}
            </Badge>
          )
        },
      },
      {
        key: 'status',
        label: 'Status',
        render: (val) => <StatusBadge value={val} />,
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

export default useConstraintTableConfig
