'use client'

import { useMemo } from 'react'
import StatusBadge from '@/components/ui/StatusBadge'
import formatDate from '@/utils/formatDate'

export const useMessFoodingDisbursementTableConfig = ({
  can = {},
  canUpdate = true,
  onEdit,
  onHistory,
  onDelete,
}) => {
  const columns = useMemo(
    () => [
      {
        key: 'mess_fooding_location',
        label: 'Location',
        render: (val) => (
          <span className="fw-semibold text-body">
            {val || '—'}
          </span>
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
          <span className="fw-bold text-success font-monospace">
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
      {
        key: 'history',
        label: 'Record Audit History',
        icon: 'solar:history-broken',
        variant: 'soft-secondary',
        visible: (row) => Boolean(can?.auditView ?? can?.['audit-view'] ?? true),
        onClick: (row) => onHistory?.(row),
      },
      ...(onDelete
        ? [
          {
            key: 'delete',
            label: 'Delete',
            icon: 'solar:trash-bin-minimalistic-broken',
            variant: 'soft-danger',
            visible: (row) => Boolean(can?.delete && canUpdate && (row?.can_delete ?? true)),
            onClick: onDelete,
          },
        ]
        : []),
    ],
    [can?.update, can?.delete, can?.auditView, can?.['audit-view'], canUpdate, onEdit, onHistory, onDelete],
  )

  return { columns, actions }
}
