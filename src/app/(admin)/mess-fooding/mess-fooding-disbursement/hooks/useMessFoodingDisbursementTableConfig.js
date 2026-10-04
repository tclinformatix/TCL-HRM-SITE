'use client'

import { useMemo } from 'react'
import StatusBadge from '@/components/ui/StatusBadge'
import formatDate from '@/utils/formatDate'

export const useMessFoodingDisbursementTableConfig = ({
  can = {},
  onView,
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
      {
        key: 'header_status',
        label: 'Status',
        render: (val, record) => <StatusBadge value={val || record?.status} />,
      },
    ],
    [],
  )

  const actions = useMemo(
    () => [
      {
        key: 'view',
        label: 'View Details',
        icon: 'solar:eye-broken',
        variant: 'soft-info',
        visible: true,
        onClick: onView,
      },
      {
        key: 'history',
        label: 'Record Audit History',
        icon: 'solar:history-broken',
        variant: 'soft-secondary',
        visible: true,
        onClick: (row) => onHistory?.(row),
      },
      {
        key: 'delete',
        label: 'Delete',
        icon: 'solar:trash-bin-minimalistic-broken',
        variant: 'soft-danger',
        visible: Boolean(can?.delete),
        onClick: onDelete,
      },
    ],
    [can?.delete, onView, onHistory, onDelete],
  )

  return { columns, actions }
}
