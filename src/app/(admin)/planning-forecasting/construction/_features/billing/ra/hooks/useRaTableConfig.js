import { useMemo } from 'react'
import StatusBadge from '@/components/planning/StatusBadge'
import {
  defineColumn,
  formatDate,
  makeCurrencyColumn,
  makeTextColumn,
} from '@/core'

export const useRaTableConfig = ({
  onPay,
  loadingViewId,
  can,
  optionMaps,
}) => {
  const columns = useMemo(() => [
    defineColumn({
      key: 'ra_no',
      label: 'RA No',
      underlineOnHover: true,
      whiteSpace: 'normal',
      render: (v) => <span className="fw-medium font-monospace fs-13">{v || '—'}</span>,
    }),
    makeTextColumn({
      key: 'package_no',
      label: 'Package No',
      whiteSpace: 'normal',
    }),
    defineColumn({
      key: 'period_from',
      label: 'Period',
      render: (v, r) => (r.period_from ? `${formatDate(r.period_from)} to ${r.period_to ? formatDate(r.period_to) : '—'}` : '—'),
    }),
    makeCurrencyColumn({
      key: 'gross_work_value',
      label: 'Gross Work Value',
      symbol: '',
      allowNegative: true,
      weight: 'normal',
    }),
    makeCurrencyColumn({
      key: 'net_payable_amount',
      label: 'Net Payable Amount',
      symbol: '',
      allowNegative: true,
      weight: 'normal',
    }),
    defineColumn({
      key: 'status',
      label: 'Status',
      align: 'center',
      render: (v, r) => <StatusBadge value={v} status_display={optionMaps.status?.[v] || r.status_display} />,
    }),
  ], [optionMaps])

  const actions = useMemo(() => [
    {
      key: 'view',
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
    },
    'history',
  ], [onPay, loadingViewId, can])

  return {
    columns,
    actions,
  }
}

export default useRaTableConfig
