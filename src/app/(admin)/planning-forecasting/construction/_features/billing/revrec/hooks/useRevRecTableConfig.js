import { useMemo } from 'react'
import StatusBadge from '@/components/planning/StatusBadge'
import {
  defineColumn,
  formatAmount,
  makeCurrencyColumn,
  makeDateColumn,
  makePercentColumn,
  makeTextColumn,
} from '@/core'

export const useRevRecTableConfig = ({
  loadingViewId,
  optionMaps,
}) => {
  const columns = useMemo(() => [
    defineColumn({
      key: 'run_no',
      label: 'Run No',
      underlineOnHover: true,
      whiteSpace: 'normal',
      render: (v) => <span className="fw-medium font-monospace fs-13">{v || '—'}</span>,
    }),
    makeTextColumn({
      key: 'contract_no',
      label: 'Contract No',
      whiteSpace: 'normal',
    }),
    makeTextColumn({
      key: 'method_display',
      label: 'Method',
      fallbackKeys: ['method'],
    }),
    makeDateColumn({
      key: 'as_of_date',
      label: 'As Of',
      tone: 'default',
    }),
    makePercentColumn({
      key: 'percent_complete',
      label: '% Complete',
      align: 'end',
      decimals: 3,
    }),
    makeCurrencyColumn({
      key: 'period_revenue',
      label: 'Period Revenue',
      symbol: '',
      allowNegative: true,
      weight: 'normal',
    }),
    defineColumn({
      key: 'unbilled_amount',
      label: 'Unbilled',
      align: 'end',
      className: 'text-end text-success',
      render: (v) => (v != null ? formatAmount(v) : '—'),
    }),
    makeCurrencyColumn({
      key: 'deferred_amount',
      label: 'Deferred',
      symbol: '',
      allowNegative: true,
      tone: 'danger',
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
      key: 'delete',
      visibleWhen: (row) => row.status === 'draft',
    },
    'history',
  ], [loadingViewId])

  return {
    columns,
    actions,
  }
}

export default useRevRecTableConfig
