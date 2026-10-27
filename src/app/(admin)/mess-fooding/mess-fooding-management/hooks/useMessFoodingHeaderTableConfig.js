'use client'

import { useMemo } from 'react'
import StatusBadge from '@/components/ui/StatusBadge'

const formatMoney = (value) =>
  Number(value || 0).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })

const Money = ({ value, className = 'text-body' }) => (
  <span className={`fw-semibold ${className}`}>{formatMoney(value)}</span>
)

// Short column names for a dense table; hovering shows the full name the header's own
// summary cards use, so the two pages read as the same four numbers.
const MoneyHeader = ({ label, title }) => (
  <span title={title} style={{ cursor: 'help', textDecoration: 'underline dotted', textUnderlineOffset: 3 }}>
    {label}
  </span>
)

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
        key: 'total_disbursed',
        label: <MoneyHeader label="Disbursed" title="Total Disbursed" />,
        align: 'end',
        render: (val) => <Money value={val} />,
      },
      {
        key: 'total_collectable',
        label: <MoneyHeader label="Payroll Due" title="Total Collectable From Payroll Deduction" />,
        align: 'end',
        render: (val) => <Money value={val} />,
      },
      {
        key: 'total_collected',
        label: <MoneyHeader label="Payroll Collected" title="Actually Collected By Payroll" />,
        align: 'end',
        render: (val, row) => {
          const vouchers = row?.payroll_collections || []
          if (!vouchers.length) return <span className="text-muted">—</span>

          const unposted = vouchers.filter((c) => c.voucher_status !== 'POSTED').length
          // Warning while payroll took less than was due — the gap is money still owed.
          const short = Number(val || 0) < Number(row?.total_collectable || 0)
          return (
            <div>
              <Money value={val} className={short ? 'text-warning' : 'text-body'} />
              <small className={`d-block ${unposted ? 'text-warning' : 'text-success'}`}>
                {unposted
                  ? `${unposted} of ${vouchers.length} voucher(s) not posted`
                  : `${vouchers.length} voucher(s) posted`}
              </small>
            </div>
          )
        },
      },
      {
        key: 'net_balance',
        label: <MoneyHeader label="Net Balance" title="Net Balance = Disbursed − Payroll Due" />,
        align: 'end',
        render: (val) => <Money value={val} className="text-primary" />,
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
