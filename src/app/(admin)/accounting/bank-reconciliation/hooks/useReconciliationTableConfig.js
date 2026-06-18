import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import { formatAmount } from '@/utils/numberFormatter'
import { RECON_STATUS_COLORS } from '../utils/reconciliationApi'

export const useReconciliationTableConfig = ({ onReopen, onClose, busy, canUpdate }) => {
  const columns = useMemo(
    () => [
      {
        key: 'created_at',
        label: 'Created',
        render: (v) => (v ? new Date(v).toLocaleDateString() : '—'),
      },
      {
        key: 'gl_balance',
        label: 'GL Balance',
        align: 'end',
        render: (v) => formatAmount(v),
      },
      {
        key: 'statement_balance',
        label: 'Statement',
        align: 'end',
        render: (v) => formatAmount(v),
      },
      {
        key: 'reconciled_balance',
        label: 'Reconciled',
        align: 'end',
        render: (v) => formatAmount(v),
      },
      {
        key: 'diff',
        label: 'Difference',
        align: 'end',
        render: (_, r) => {
          const d = Number(r.statement_balance || 0) - Number(r.gl_balance || 0)
          return <span className={d === 0 ? 'text-success' : 'text-danger'}>{formatAmount(d)}</span>
        },
      },
      {
        key: 'status',
        label: 'Status',
        align: 'center',
        render: (v) => (
          <Badge bg={RECON_STATUS_COLORS[v] || 'secondary'} className="text-capitalize">
            {String(v || '').toLowerCase().replace(/_/g, ' ')}
          </Badge>
        ),
      },
    ],
    []
  )

  const actions = useMemo(
    () => {
      if (!canUpdate) return []
      return [
        {
          key: 'lock-action',
          label: (r) => (r.status === 'CLOSED' ? 'Re-open' : 'Close'),
          icon: (r) => (r.status === 'CLOSED' ? 'solar:lock-keyhole-unlocked-broken' : 'solar:lock-keyhole-broken'),
          variant: (r) => (r.status === 'CLOSED' ? 'soft-secondary' : 'soft-success'),
          disabled: () => busy,
          onClick: (r) => (r.status === 'CLOSED' ? onReopen(r) : onClose(r)),
        },
      ]
    },
    [onReopen, onClose, busy, canUpdate]
  )

  return { columns, actions }
}
