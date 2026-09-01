import { useMemo } from 'react'
import { fmt } from '../utils/helper'

export const useVoucherTableConfig = ({
  canExport,
  exportingId,
  onView,
  onDelete,
  onExport,
  onHistory,
}) => {
  const columns = useMemo(
    () => [
      {
        key: 'doc_no',
        label: 'Voucher No',
        underlineOnHover: true,
        copyable: true,
        render: (v) => <span className="font-monospace text-secondary">{v || '--'}</span>,
      },
      {
        key: 'created_at',
        label: 'Created Date',
        align: 'center',
        render: (v) => (v ? new Date(v).toLocaleDateString('en-GB') : '—'),
      },
      {
        // JournalEntry.date is the posting date — the date the entry hits the
        // ledger — as distinct from created_at above.
        key: 'date',
        label: 'Posting Date',
        align: 'center',
        render: (v) => (v ? new Date(v).toLocaleDateString('en-GB') : '—'),
      },
      {
        key: 'journal_name',
        label: 'Voucher Type',
        align: 'center',
        render: (v, r) => <small className="text-muted">{v || r.journal_code || '—'}</small>,
      },
      {
        key: 'period_name',
        label: 'Period',
        align: 'center',
        render: (v) => <small className="text-muted">{v || '—'}</small>,
      },
      {
        key: 'total_debit',
        label: 'Debit',
        align: 'end',
        render: (v) => <span className="font-monospace">{fmt(v)}</span>,
      },
      {
        key: 'total_credit',
        label: 'Credit',
        align: 'end',
        render: (v) => <span className="font-monospace">{fmt(v)}</span>,
      },
      {
        key: 'status',
        label: 'Status',
        align: 'center',
      },
    ],
    [],
  )

  const actions = useMemo(
    () => [
      {
        key: 'view',
        onClick: onView,
      },
      {
        key: 'delete',
        visibleWhen: (r) => r.status === 'DRAFT' || r.status === 'SUBMITTED' || r.status === 'RESUBMITTED',
        onClick: onDelete,
      },
      {
        key: 'export',
        label: 'Export Voucher',
        icon: 'solar:download-broken',
        variant: 'soft-success',
        visible: canExport,
        loading: (r) => exportingId === r.id,
        onClick: onExport,
      },
      {
        key: 'history',
        onClick: onHistory,
      },
    ],
    [canExport, exportingId, onView, onDelete, onExport, onHistory],
  )

  return { columns, actions }
}
