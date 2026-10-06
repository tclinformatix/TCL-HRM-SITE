'use client'

import { useMemo } from 'react'
import StatusBadge from '@/components/ui/StatusBadge'

export const useMessFoodingHeaderTableConfig = ({
  can = {},
  onView,
  onHistory,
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
        key: 'status',
        label: 'Status',
        render: (val) => <StatusBadge value={val} />,
      },
      {
        key: 'payroll_collections',
        label: 'Collected by Payroll',
        render: (collections) => {
          const rows = collections || []
          if (!rows.length) return <span className="text-muted">—</span>

          const total = rows.reduce((sum, c) => sum + Number(c.amount || 0), 0)
          const unposted = rows.filter((c) => c.voucher_status !== 'POSTED').length
          return (
            <div>
              <div className="fw-semibold text-body">
                {total.toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </div>
              <small className={unposted ? 'text-warning' : 'text-success'}>
                {unposted
                  ? `${unposted} of ${rows.length} voucher(s) not posted`
                  : `${rows.length} voucher(s) posted`}
              </small>
            </div>
          )
        },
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
        visible: Boolean(can?.view),
        onClick: onView,
      },
      {
        key: 'history',
        label: 'Record Audit History',
        icon: 'solar:history-broken',
        variant: 'soft-secondary',
        visible: Boolean(can?.auditView),
        onClick: (row) => onHistory?.(row),
      },
    ],
    [can?.view, can?.auditView, onView, onHistory],
  )

  return { columns, actions }
}
