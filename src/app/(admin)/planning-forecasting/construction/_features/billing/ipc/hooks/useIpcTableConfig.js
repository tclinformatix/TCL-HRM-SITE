import { useMemo } from 'react'
import StatusBadge from '@/components/planning/StatusBadge'
import {
  defineColumn,
  formatDate,
  makeCurrencyColumn,
  makeTextColumn,
} from '@/core'

export const useIpcTableConfig = ({
  onPostReceipt,
  loadingViewId,
  can,
  optionMaps,
}) => {
  const columns = useMemo(() => [
    defineColumn({
      key: 'ipc_no',
      label: 'IPC No',
      underlineOnHover: true,
      whiteSpace: 'normal',
      render: (v) => <span className="fw-medium font-monospace fs-13">{v || '—'}</span>,
    }),
    makeTextColumn({
      key: 'contract_no',
      label: 'Contract No',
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
      key: 'net_certified_amount',
      label: 'Net Certified Amount',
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
      key: 'receipt',
      label: 'Post Receipt',
      icon: 'solar:hand-money-broken',
      variant: 'soft-success',
      title: 'Post Receipt',
      visible: !!can.post,
      visibleWhen: (row) => ['certified', 'invoiced'].includes(row.status) && !row.client_receipt,
      onClick: onPostReceipt,
    },
    {
      key: 'delete',
      visibleWhen: (row) => row.status === 'draft' || row.status === 'rejected',
    },
    'history',
  ], [onPostReceipt, loadingViewId, can])

  return {
    columns,
    actions,
  }
}

export default useIpcTableConfig
