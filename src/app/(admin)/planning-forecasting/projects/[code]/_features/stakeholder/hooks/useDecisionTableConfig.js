'use client'

import React, { useMemo } from 'react'
import StatusBadge from '@/components/planning/StatusBadge'
import formatDate from '@/utils/formatDate'

export const useDecisionTableConfig = ({
  can,
  employeeOptions = [],
  onView,
  onEdit,
  onDelete,
  onSubmit,
  onHistory
}) => {
  const columns = useMemo(
    () => [
      {
        key: 'decision_ref',
        label: 'Ref',
        underlineOnHover: true,
        render: (val, row) => (
          <span className="font-monospace small text-dark cursor-pointer fw-semibold" onClick={() => onView?.(row)}>
            {val || '—'}
          </span>
        )
      },
      {
        key: 'title',
        label: 'Title',
        underlineOnHover: true,
        render: (val, row) => (
          <span className="fw-medium text-dark cursor-pointer" onClick={() => onView?.(row)}>
            {val || '—'}
          </span>
        )
      },
      {
        key: 'decision_type',
        label: 'Type',
        render: (val) => <span className="text-capitalize">{(val || '').replace(/_/g, ' ')}</span>
      },
      {
        key: 'decided_by',
        label: 'Decided By',
        render: (val) => {
          if (!val) return '—'
          const emp = employeeOptions.find((e) => String(e.value) === String(val))
          return emp ? emp.label : val
        }
      },
      {
        key: 'decision_date',
        label: 'Date',
        render: (val) => (val ? formatDate(val) : '—')
      },
      {
        key: 'status',
        label: 'Status',
        render: (val) => <StatusBadge value={val} />
      }
    ],
    [employeeOptions, onView]
  )

  const actions = useMemo(
    () => [
      {
        key: 'view',
        onClick: onView
      },
      {
        key: 'edit',
        onClick: onEdit
      },
      {
        key: 'delete',
        onClick: onDelete
      },
      {
        key: 'history',
        onClick: onHistory
      }
    ],
    [onView, onEdit, onDelete, onHistory]
  )

  return { columns, actions }
}

export default useDecisionTableConfig
