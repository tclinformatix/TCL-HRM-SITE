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
      {
        key: 'history',
        label: 'History',
        icon: 'solar:history-broken',
        variant: 'soft-secondary',
        visible: can?.auditView,
        onClick: onHistory,
      },
    ],
    [can?.update, can?.delete, can?.auditView, onEdit, onDelete, onHistory]
  )

  return { columns, actions }
}

export default useAssumptionTableConfig
