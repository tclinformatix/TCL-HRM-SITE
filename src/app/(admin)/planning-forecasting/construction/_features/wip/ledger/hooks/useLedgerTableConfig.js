import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import StatusBadge from '@/components/planning/StatusBadge'
import formatDate from '@/utils/formatDate'
import { formatAmount } from '@/utils/numberFormatter'

export const useLedgerTableConfig = () => {
  const columns = useMemo(() => [
    {
      key: 'entry_date',
      label: 'Date',
      render: (v) => (v ? formatDate(v) : '—'),
    },
    {
      key: 'source_model',
      label: 'Source',
      render: (v) => <span className="text-capitalize">{v || '—'}</span>,
    },
    {
      key: 'direction',
      label: 'Direction',
      render: (v, r) => (
        <Badge
          bg={v === 'capitalize' || v === 'debit' ? 'primary' : 'success'}
          className="text-capitalize"
        >
          {r.direction_display || v || '—'}
        </Badge>
      ),
    },
    {
      key: 'amount_base',
      label: 'Amount',
      align: 'end',
      render: (v, r) => (
        <span className="font-monospace fw-medium">
          {formatAmount(v || r.amount || 0)}
        </span>
      ),
    },
    {
      key: 'journal_doc_no',
      label: 'Journal',
      render: (v) => v || '—',
    },
    {
      key: 'status',
      label: 'Status',
      align: 'center',
      render: (v, r) => (
        <StatusBadge value={v} status_display={r.status_display} />
      ),
    },
  ], [])

  const actions = useMemo(() => [], [])

  return {
    columns,
    actions,
  }
}

export default useLedgerTableConfig
