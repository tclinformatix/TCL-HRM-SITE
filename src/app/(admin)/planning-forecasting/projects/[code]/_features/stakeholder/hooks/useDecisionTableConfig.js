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
        key: 'submit',
        label: 'Submit',
        icon: 'solar:plain-broken',
        variant: 'soft-warning',
        visible: can?.update,
        visibleWhen: (row) => row.status === 'proposed',
        onClick: onSubmit
      },
      {
        key: 'edit',
        label: 'Edit',
        icon: 'solar:pen-2-broken',
        variant: 'soft-secondary',
        visible: can?.update,
        onClick: onEdit
      },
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
    [can?.update, can?.delete, can?.auditView, onSubmit, onEdit, onDelete, onHistory]
  )

  return { columns, actions }
}

export default useDecisionTableConfig
