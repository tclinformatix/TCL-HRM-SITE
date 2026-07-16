import { useMemo } from 'react'
import { formatAmount } from '@/utils/numberFormatter'
import formatDate from '@/utils/formatDate'

const n = (v) => Number(v) || 0

export const useMaterialsTableConfig = ({
  onDelete,
  onHistory,
  can,
}) => {
  const columns = useMemo(() => [
    {
      key: 'material_issue_ref',
      label: 'Issue Ref',
      whiteSpace: 'normal',
      render: (v, r) => <span className="fw-semibold font-monospace fs-13">{r.item_ref || v || '—'}</span>,
    },
    {
      key: 'issued_qty',
      label: 'Issued Qty',
      align: 'end',
      render: (v) => (v != null ? n(v).toFixed(3) : '—'),
    },
    {
      key: 'issue_value',
      label: 'Issue Value',
      align: 'end',
      render: (v) => <span className="font-monospace">{formatAmount(n(v))}</span>,
    },
    {
      key: 'recovered_value',
      label: 'Recovered',
      align: 'end',
      render: (v) => <span className="font-monospace text-success">{formatAmount(n(v))}</span>,
    },
    {
      key: 'outstanding_recovery',
      label: 'Outstanding',
      align: 'end',
      render: (v) => <span className="font-monospace text-warning fw-semibold">{formatAmount(n(v))}</span>,
    },
    {
      key: 'issue_date',
      label: 'Date',
      render: (v) => (v ? formatDate(v) : '—'),
    },
  ], [])

  const actions = useMemo(() => [
    {
      key: 'delete',
      visibleWhen: () => can.delete,
      onClick: onDelete,
    },
    {
      key: 'history',
      onClick: onHistory,
      visibleWhen: () => can.auditView,
    },
  ], [onDelete, onHistory, can])

  return {
    columns,
    actions,
  }
}

export default useMaterialsTableConfig
