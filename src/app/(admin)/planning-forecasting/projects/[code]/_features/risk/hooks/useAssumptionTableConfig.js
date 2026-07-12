'use client'

import React, { useMemo } from 'react'
import StatusBadge from '@/components/planning/StatusBadge'

export const useAssumptionTableConfig = ({ can, onEdit, onDelete, onHistory }) => {
  const columns = useMemo(
    () => [
      {
        key: 'statement',
        label: 'Statement',
        whiteSpace: 'normal',
        render: (val) => <span className="fw-medium text-dark text-wrap text-break">{val || '—'}</span>,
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

export default useAssumptionTableConfig
