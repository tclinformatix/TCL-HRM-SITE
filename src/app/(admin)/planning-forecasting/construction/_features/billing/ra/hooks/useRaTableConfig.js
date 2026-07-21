import { useMemo } from 'react'
import { formatAmount } from '@/utils/numberFormatter'
import StatusBadge from '@/components/planning/StatusBadge'
import formatDate from '@/utils/formatDate'

export const useRaTableConfig = ({
  onPay,
  onDelete,
  onHistory,
  onView,
  loadingViewId,
  can,
  optionMaps,
}) => {
  const columns = useMemo(() => [
    {
      key: 'ra_no',
      label: 'RA No',
      underlineOnHover: true,
      whiteSpace: 'normal',
      render: (v) => <span className="fw-medium font-monospace fs-13">{v || '—'}</span>,
    },
    {
      key: 'package_no',
      label: 'Package No',
      whiteSpace: 'normal',
      render: (v) => v || '—',
    },
    {
      key: 'period_from',
      label: 'Period',
      render: (v, r) => (r.period_from ? `${formatDate(r.period_from)} to ${r.period_to ? formatDate(r.period_to) : '—'}` : '—'),
    },
    {
      key: 'gross_work_value',
      label: 'Gross Work Value',
      align: 'end',
      render: (v) => (v != null ? formatAmount(v) : '—'),
    },
    {
      key: 'net_payable_amount',
      label: 'Net Payable Amount',
      align: 'end',
      render: (v) => (v != null ? formatAmount(v) : '—'),
    },
    {
      key: 'status',
      label: 'Status',
      align: 'center',
      render: (v, r) => <StatusBadge value={v} status_display={optionMaps.status?.[v] || r.status_display} />,
    },
  ], [optionMaps])

  const actions = useMemo(() => [
    {
      key: 'view',
      label: 'View',
      icon: 'solar:eye-broken',
      variant: 'soft-info',
      title: 'View Details',
      onClick: onView,
      loading: (row) => row.id === loadingViewId,
    },
    {
      key: 'pay',
      label: 'Pay',
      icon: 'solar:hand-money-broken',
      variant: 'soft-success',
      title: 'Pay RA Bill',
      visible: !!can.post,
      visibleWhen: (row) => row.status === 'posted_to_ap' && !row.payment,
      onClick: onPay,
    },
    {
      key: 'delete',
      visibleWhen: (row) => ['draft', 'rejected'].includes(row.status),
      onClick: onDelete,
    },
    {
      key: 'history',
      onClick: onHistory,
    },
  ], [onPay, onDelete, onHistory, onView, loadingViewId, can])

  return {
    columns,
    actions,
  }
}

export default useRaTableConfig
