import { useMemo } from 'react'
import StatusBadge from '@/components/planning/StatusBadge'
import formatDate from '@/utils/formatDate'
import { formatAmount } from '@/utils/numberFormatter'

export const useReliefTableConfig = ({
  onDelete,
  onHistory,
  onView,
  loadingViewId,
  optionMaps = {},
}) => {
  const columns = useMemo(() => [
    {
      key: 'relief_no',
      label: 'Relief No',
      underlineOnHover: true,
      whiteSpace: 'normal',
      render: (v) => <span className="fw-medium font-monospace fs-13 text-primary">{v || '—'}</span>,
    },
    {
      key: 'project_code',
      label: 'Project Code',
      whiteSpace: 'normal',
      render: (v) => v || '—',
    },
    {
      key: 'contract_no',
      label: 'Contract No',
      whiteSpace: 'normal',
      render: (v, r) => r.contract_no || '—',
    },
    {
      key: 'trigger',
      label: 'Trigger',
      render: (v, r) => optionMaps.trigger_choice?.[v] || r.trigger_display || v || '—',
    },
    {
      key: 'relief_date',
      label: 'Relief Date',
      render: (v) => (v ? formatDate(v) : '—'),
    },
    {
      key: 'total_amount_base',
      label: 'Total Amount',
      align: 'end',
      render: (v) => formatAmount(v || 0),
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
      onClick: onView,
      loading: (row) => row.id === loadingViewId,
    },
    {
      key: 'delete',
      visibleWhen: (row) => row.can_delete,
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

export default useReliefTableConfig
