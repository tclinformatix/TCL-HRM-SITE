import { useMemo } from 'react'
import StatusBadge from '@/components/planning/StatusBadge'
import {
  defineColumn,
  formatMoney,
  makeDateColumn,
  makeTextColumn,
} from '@/core'

export const useReliefTableConfig = ({
  onDelete,
  onHistory,
  onView,
  loadingViewId,
  optionMaps = {},
}) => {
  const columns = useMemo(() => [
    defineColumn({
      key: 'relief_no',
      label: 'Relief No',
      underlineOnHover: true,
      whiteSpace: 'normal',
      render: (v) => <span className="fw-medium font-monospace fs-13 text-primary">{v || '—'}</span>,
    }),
    makeTextColumn({
      key: 'project_code',
      label: 'Project Code',
      whiteSpace: 'normal',
    }),
    makeTextColumn({
      key: 'contract_no',
      label: 'Contract No',
      whiteSpace: 'normal',
    }),
    defineColumn({
      key: 'trigger',
      label: 'Trigger',
      render: (v, r) => optionMaps.trigger_choice?.[v] || r.trigger_display || v || '—',
    }),
    makeDateColumn({
      key: 'relief_date',
      label: 'Relief Date',
      tone: 'default',
    }),
    defineColumn({
      key: 'total_amount_base',
      label: 'Total Amount',
      align: 'end',
      render: (v) => formatMoney(v || 0),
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
