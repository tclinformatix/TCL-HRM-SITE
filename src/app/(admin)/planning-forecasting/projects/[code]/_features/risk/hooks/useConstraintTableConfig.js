'use client'

import React, { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import StatusBadge from '@/components/planning/StatusBadge'

export const useConstraintTableConfig = ({ can, onEdit, onDelete }) => {
  const columns = useMemo(
    () => [
      {
        key: 'description',
        label: 'Description',
        render: (val) => <span className="fw-medium text-dark text-wrap">{val || '—'}</span>,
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
        label: 'Edit',
        icon: 'solar:pen-2-broken',
        variant: 'soft-secondary',
        visible: can?.update,
        onClick: onEdit,
      },
      {
        key: 'delete',
        label: 'Delete',
        icon: 'solar:trash-bin-trash-broken',
        variant: 'soft-danger',
        visible: can?.delete,
        onClick: onDelete,
      },
    ],
    [can?.update, can?.delete, onEdit, onDelete]
  )

  return { columns, actions }
}

export default useConstraintTableConfig
