import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import StatusBadge from '@/components/planning/StatusBadge'
import {
  defineColumn,
  formatMoney,
  makeDateColumn,
  makeTextColumn,
} from '@/core'

export const useLedgerTableConfig = () => {
  const columns = useMemo(() => [
    makeDateColumn({
      key: 'entry_date',
      label: 'Date',
      tone: 'default',
    }),
    defineColumn({
      key: 'source_model',
      label: 'Source',
      render: (v) => <span className="text-capitalize">{v || '—'}</span>,
    }),
    defineColumn({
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
    }),
    defineColumn({
      key: 'amount_base',
      label: 'Amount',
      align: 'end',
      render: (v, r) => (
        <span className="font-monospace fw-medium">
          {formatMoney(v || r.amount || 0)}
        </span>
      ),
    }),
    makeTextColumn({
      key: 'journal_doc_no',
      label: 'Journal',
    }),
    defineColumn({
      key: 'status',
      label: 'Status',
      align: 'center',
      render: (v, r) => (
        <StatusBadge value={v} status_display={r.status_display} />
      ),
    }),
  ], [])

  const actions = useMemo(() => [], [])

  return {
    columns,
    actions,
  }
}

export default useLedgerTableConfig
