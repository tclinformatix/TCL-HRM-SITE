import { useMemo } from 'react'
import { formatAmount } from '@/utils/numberFormatter'

const n = (v) => Number(v) || 0

export const useWorkOrderLinesTableConfig = ({
  onHistory,
  onEdit,
  onDelete,
  canEdit,
  can,
}) => {
  const columns = useMemo(() => [
    {
      key: 'description',
      label: 'Description',
      whiteSpace: 'normal',
      render: (v) => v || '—',
    },
    {
      key: 'boq_line',
      label: 'BOQ Line',
      whiteSpace: 'normal',
      render: (v, r) => {
        if (r.boq_code) return r.boq_code
        if (r.boq_line_display) return r.boq_line_display
        if (v && typeof v === 'object') {
          return `${v.item_name || ''} (${v.code || ''})`.trim()
        }
        return v || '—'
      },
    },
    {
      key: 'quantity',
      label: 'Quantity',
      align: 'end',
      render: (v) => (v != null ? n(v).toFixed(3) : '—'),
    },
    {
      key: 'unit',
      label: 'Unit',
      align: 'center',
      render: (v) => v?.symbol || '—',
    },
    {
      key: 'rate',
      label: 'Rate',
      align: 'end',
      render: (v) => (v != null ? formatAmount(v) : '—'),
    },
    {
      key: 'amount',
      label: 'Amount',
      align: 'end',
      render: (v) => (v != null ? <span className="fw-semibold">{formatAmount(v)}</span> : '—'),
    },
  ], [])

  const actions = useMemo(() => [
    {
      key: 'edit',
      onClick: onEdit,
      visibleWhen: () => canEdit,
    },
    {
      key: 'delete',
      onClick: onDelete,
      visibleWhen: () => canEdit,
    },
    {
      key: 'history',
      onClick: onHistory,
      visibleWhen: () => can.auditView,
    },
  ], [onHistory, onEdit, onDelete, canEdit, can])

  return {
    columns,
    actions,
  }
}

export default useWorkOrderLinesTableConfig
