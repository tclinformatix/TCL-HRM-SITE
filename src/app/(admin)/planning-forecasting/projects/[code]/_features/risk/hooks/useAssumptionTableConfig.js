'use client'

import React, { useMemo } from 'react'
import StatusBadge from '@/components/planning/StatusBadge'

export const useAssumptionTableConfig = ({ can, onEdit, onDelete }) => {
  const columns = useMemo(
    () => [
      {
        key: 'statement',
        label: 'Statement',
        render: (val) => <span className="fw-medium text-dark text-wrap">{val || '—'}</span>,
      },
      {
        key: 'validity',
        label: 'Validity',
        render: (val) => <span className="text-capitalize small">{val || '—'}</span>,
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

export default useAssumptionTableConfig
