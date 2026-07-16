import { useMemo } from 'react'
import { formatAmount } from '@/utils/numberFormatter'

const n = (v) => Number(v) || 0

export const usePackageLinesTableConfig = ({
  onHistory,
  onEdit,
  onDelete,
  isDraft,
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
      render: (v, r) => r.boq_code || r.boq_line_display || v || '—',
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
      render: (v) => v || '—',
    },
    {
      key: 'sub_rate',
      label: 'Sub Rate',
      align: 'end',
      render: (v) => (v != null ? formatAmount(v) : '—'),
    },
    {
      key: 'client_rate',
      label: 'Client Rate',
      align: 'end',
      render: (v) => (v != null ? formatAmount(v) : '—'),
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
      render: (v) => (v != null ? <span className="fw-semibold">{formatAmount(v)}</span> : '—'),
    },
  ], [])

  const actions = useMemo(() => [
    {
      key: 'edit',
      onClick: onEdit,
      visibleWhen: () => isDraft && can.update,
    },
    {
      key: 'delete',
      onClick: onDelete,
      visibleWhen: () => isDraft && can.update,
    },
    {
      key: 'history',
      onClick: onHistory,
      visibleWhen: () => can.auditView,
    },
  ], [onHistory, onEdit, onDelete, isDraft, can])

  return {
    columns,
    actions,
  }
}

export default usePackageLinesTableConfig
