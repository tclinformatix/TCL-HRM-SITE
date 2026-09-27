import { useMemo } from 'react'
import { formatAmount, formatMoney } from '@/utils/numberFormatter'
import StatusBadge from '@/components/planning/StatusBadge'
import formatDate from '@/utils/formatDate'

export const useRevRecTableConfig = ({
  onDelete,
  onHistory,
  onView,
  loadingViewId,
  optionMaps,
}) => {
  const columns = useMemo(() => [
    {
      key: 'run_no',
      label: 'Run No',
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
      key: 'method_display',
      label: 'Method',
      render: (v, r) => (v || r.method || '—'),
    },
    {
      key: 'as_of_date',
      label: 'As Of',
      render: (v) => (v ? formatDate(v) : '—'),
    },
    {
      key: 'percent_complete',
      label: '% Complete',
      align: 'end',
      render: (v) => (v != null ? `${Number(v).toFixed(3)}%` : '—'),
    },
    {
      key: 'period_revenue',
      label: 'Period Revenue',
      align: 'end',
      render: (v) => (v != null ? formatMoney(v) : '—'),
    },
    {
      key: 'unbilled_amount',
      label: 'Unbilled',
      align: 'end',
      className: 'text-success',
      render: (v) => (v != null ? formatAmount(v) : '—'),
    },
    {
      key: 'deferred_amount',
      label: 'Deferred',
      align: 'end',
      className: 'text-danger',
      render: (v) => (v != null ? formatMoney(v) : '—'),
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
      key: 'delete',
      visibleWhen: (row) => row.status === 'draft',
      onClick: onDelete,
    },
    {
      key: 'history',
      onClick: onHistory,
    },
  ], [onDelete, onHistory, onView, loadingViewId])

  return {
    columns,
    actions,
  }
}

export default useRevRecTableConfig
