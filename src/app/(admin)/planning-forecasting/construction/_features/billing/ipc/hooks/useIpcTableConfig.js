import { useMemo } from 'react'
import { formatAmount } from '@/utils/numberFormatter'
import StatusBadge from '@/components/planning/StatusBadge'
import formatDate from '@/utils/formatDate'

export const useIpcTableConfig = ({
  onPostReceipt,
  onDelete,
  onHistory,
  onView,
  loadingViewId,
  can,
  optionMaps,
}) => {
  const columns = useMemo(() => [
    {
      key: 'ipc_no',
      label: 'IPC No',
      underlineOnHover: true,
      whiteSpace: 'normal',
      render: (v) => <span className="fw-medium font-monospace fs-13">{v || '—'}</span>,
    },
    {
      key: 'contract_no',
      label: 'Contract No',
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
      key: 'net_certified_amount',
      label: 'Net Certified Amount',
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
      onClick: onDelete,
    },
    {
      key: 'history',
      onClick: onHistory,
    },
  ], [onPostReceipt, onDelete, onHistory, onView, loadingViewId, can])

  return {
    columns,
    actions,
  }
}

export default useIpcTableConfig
