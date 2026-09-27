import { useMemo } from 'react'
import { formatAmount, formatMoney } from '@/utils/numberFormatter'

const n = (v) => Number(v) || 0

export const usePackageLinesTableConfig = ({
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
      key: 'sub_rate',
      label: 'Sub Rate',
      align: 'end',
      render: (v) => (v != null ? formatMoney(v) : '—'),
    },
    {
      key: 'client_rate',
      label: 'Client Rate',
      align: 'end',
      render: (v) => (v != null ? formatMoney(v) : '—'),
    },
    {
      key: 'margin',
      label: 'Margin',
      align: 'end',
      render: (v, r) => {
        const val = v != null ? n(v) : n(r.client_rate) - n(r.sub_rate)
        return (
          <span className={val < 0 ? 'text-danger font-monospace' : 'text-success font-monospace'}>
            {formatAmount(val)}
          </span>
        )
      },
    },
    {
      key: 'amount',
      label: 'Amount',
      align: 'end',
      render: (v) => (v != null ? <span className="fw-semibold">{formatMoney(v)}</span> : '—'),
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

export default usePackageLinesTableConfig
