'use client'

import React, { useMemo } from 'react'
import { defineColumn } from '@/core'

export const useAssumptionTableConfig = ({ can, onEdit, onDelete, onHistory }) => {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'statement',
        label: 'Statement',
        whiteSpace: 'normal',
        render: (val) => <span className="fw-medium text-dark text-wrap text-break">{val || '—'}</span>,
      }),
      defineColumn({
        key: 'validity',
        label: 'Validity',
        render: (val) => <span className="text-capitalize small">{val || '—'}</span>,
      }),
      defineColumn({
        key: 'status',
        label: 'Status',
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

export default useAssumptionTableConfig
