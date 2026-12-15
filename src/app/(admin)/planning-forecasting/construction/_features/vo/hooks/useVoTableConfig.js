import { useMemo } from 'react'
import {
  defineColumn,
  formatMoney,
  makeTextColumn,
  StatusBadge,
} from '@/core'

const n = (v) => Number(v) || 0

export const useVoTableConfig = ({
  onDelete,
  onHistory,
  onView,
  loadingViewId,
  optionMaps,
}) => {
  const columns = useMemo(() => [
    defineColumn({
      key: 'vo_no',
      label: 'VO No',
      underlineOnHover: true,
      whiteSpace: 'normal',
      render: (v) => <span className="fw-medium font-monospace fs-13">{v || '—'}</span>,
    }),
    makeTextColumn({
      key: 'title',
      label: 'Title',
      whiteSpace: 'normal',
    }),
    makeTextColumn({
      key: 'contract_no',
      label: 'Contract No',
      whiteSpace: 'normal',
    }),
    makeTextColumn({
      key: 'project',
      label: 'Project Code',
      whiteSpace: 'normal',
    }),
    defineColumn({
      key: 'vo_type',
      label: 'VO Type',
      render: (v, r) => optionMaps.vo_type_choice?.[v] || r.vo_type_display || v || '—',
    }),
    defineColumn({
      key: 'contract_value_impact',
      label: 'Value Impact',
      align: 'end',
      render: (v) => {
        const val = n(v)
        return (
          <span className={val < 0 ? 'text-danger font-monospace' : 'text-success font-monospace'}>
            {formatMoney(val)}
          </span>
        )
      },
    }),
    defineColumn({
      key: 'time_impact_days',
      label: 'Time Impact',
      align: 'end',
      render: (v) => (v != null ? `${v} d` : '—'),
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
