import { useMemo } from 'react'
import { formatAmount } from '@/utils/numberFormatter'
import StatusBadge from '@/components/ui/StatusBadge'

const n = (v) => Number(v) || 0

export const useVoTableConfig = ({
  onDelete,
  onHistory,
  onView,
  loadingViewId,
  optionMaps,
}) => {
  const columns = useMemo(() => [
    {
      key: 'vo_no',
      label: 'VO No',
      underlineOnHover: true,
      whiteSpace: 'normal',
      render: (v) => <span className="fw-medium font-monospace fs-13">{v || '—'}</span>,
    },
    {
      key: 'title',
      label: 'Title',
      whiteSpace: 'normal',
      render: (v) => v || '—',
    },
    {
      key: 'contract_no',
      label: 'Contract No',
      whiteSpace: 'normal',
      render: (v) => v || '—',
    },
    {
      key: 'project',
      label: 'Project Code',
      whiteSpace: 'normal',
      render: (v) => v || '—',
    },
    {
      key: 'vo_type',
      label: 'VO Type',
      render: (v, r) => optionMaps.vo_type_choice?.[v] || r.vo_type_display || v || '—',
    },
    {
      key: 'contract_value_impact',
      label: 'Value Impact',
      align: 'end',
      render: (v) => {
        const val = n(v)
        return (
          <span className={val < 0 ? 'text-danger font-monospace' : 'text-success font-monospace'}>
            {formatAmount(val)}
          </span>
        )
      },
    },
    {
      key: 'time_impact_days',
      label: 'Time Impact',
      align: 'end',
      render: (v) => (v != null ? `${v} d` : '—'),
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
      visibleWhen: (row) => row.status === 'draft' || row.status === 'rejected',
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

export default useVoTableConfig
