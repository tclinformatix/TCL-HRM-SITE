import { useMemo } from 'react'
import { formatAmount } from '@/utils/numberFormatter'
import StatusBadge from '@/components/ui/StatusBadge'

const voLineActionLabels = {
  add: 'Add Quantity',
  omit: 'Omit Quantity',
  rate_change: 'Rate Change',
  new_item: 'New Item',
}

export const useVoLinesTableConfig = ({
  onHistory,
  onEdit,
  onDelete,
  isDraft,
  can,
}) => {
  const columns = useMemo(() => [
    {
      key: 'action',
      label: 'Action',
      render: (v, r) => voLineActionLabels[v] || r.action_display || v || '—',
    },
    {
      key: 'boq_code',
      label: 'BOQ Code',
      whiteSpace: 'normal',
      render: (v) => <span className="font-monospace fs-13">{v || '—'}</span>,
    },
    {
      key: 'new_item_payload',
      label: 'New Item Payload',
      whiteSpace: 'normal',
      render: (v) => {
        if (!v) return '—'
        return (
          <div className="small">
            <strong>Code:</strong> {v.code || '—'}<br />
            <strong>Desc:</strong> {v.description || '—'}
          </div>
        )
      },
    },
    {
      key: 'quantity',
      label: 'Quantity',
      align: 'end',
      render: (v) => (v != null ? Number(v).toFixed(3) : '—'),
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
    {
      key: 'applied',
      label: 'Applied',
      align: 'center',
      render: (v) => (v ? <StatusBadge value="yes" status_display="Yes" /> : <StatusBadge value="no" status_display="No" />),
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

export default useVoLinesTableConfig
