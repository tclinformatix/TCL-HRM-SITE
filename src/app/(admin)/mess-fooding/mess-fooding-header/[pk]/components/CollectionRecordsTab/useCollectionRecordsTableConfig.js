'use client'

import React, { useMemo } from 'react'
import formatDate from '@/utils/formatDate'

export const useCollectionRecordsTableConfig = ({
  can = {},
  canUpdate = true,
  onEdit,
  onDelete,
  onHistory,
}) => {
  const columns = useMemo(
    () => [
      {
        key: 'employee_name',
        label: 'Employee',
        render: (val, record) => (
          <div>
            <span className="fw-semibold text-body d-block">
              {val || record?.employee_id_display || '—'}
            </span>
            {record?.employee_id_display && (
              <span className="fs-12 text-muted font-monospace">
                {record.employee_id_display}
              </span>
            )}
          </div>
        ),
      },
      {
        key: 'pay_period_name',
        label: 'Pay Period',
        render: (val) => (
          <span className="fw-medium text-body">
            {val || '—'}
          </span>
        ),
      },
      {
        key: 'date',
        label: 'Date',
        render: (val) => (
          <span className="text-body font-monospace">
            {formatDate(val) || '—'}
          </span>
        ),
      },
      {
        key: 'amount',
        label: 'Amount',
        render: (val) => (
          <span className="fw-bold text-danger font-monospace">
            {val ? Number(val).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '0.00'}
          </span>
        ),
      },
    ],
    [],
  )

  const actions = useMemo(
    () => [
      ...(onEdit
        ? [
            {
              key: 'edit',
              label: 'Edit',
              icon: 'solar:pen-2-broken',
              variant: 'soft-primary',
              visible: (row) => Boolean(can?.update && canUpdate && (row?.can_edit ?? true)),
              onClick: onEdit,
            },
          ]
        : []),
      ...(onDelete
        ? [
            {
              key: 'delete',
              label: 'Delete',
              icon: 'solar:trash-bin-trash-broken',
              variant: 'soft-danger',
              visible: (row) => Boolean(can?.delete && canUpdate && (row?.can_delete ?? true)),
              onClick: onDelete,
            },
          ]
        : []),
      {
        key: 'history',
        label: 'Record Audit History',
        icon: 'solar:history-broken',
        variant: 'soft-secondary',
        visible: () => Boolean(can?.auditView ?? can?.['audit-view'] ?? true),
        onClick: (row) => onHistory?.(row),
      },
    ],
    [can?.update, can?.delete, can?.auditView, can?.['audit-view'], canUpdate, onEdit, onDelete, onHistory],
  )

  return { columns, actions }
}
