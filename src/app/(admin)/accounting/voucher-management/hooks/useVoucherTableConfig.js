import { useMemo } from 'react'
import { defineColumn, makeTextColumn } from '@/core'
import { fmt, statusVariant } from '../utils/helper'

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
      defineColumn({
        key: 'doc_no',
        label: 'Voucher No',
        underlineOnHover: true,
        copyable: true,
        render: (v) => <span className="font-monospace text-secondary">{v || '--'}</span>,
      }),
      defineColumn({
        // JournalEntry.date is the voucher date — the date the entry hits the
        // ledger and the month its voucher number is issued in.
        key: 'date',
        label: 'Voucher Date',
        align: 'center',
        render: (v) => (v ? new Date(v).toLocaleDateString('en-GB') : '—'),
      }),
      defineColumn({
        // When the voucher was keyed in; kept for audit and never edited.
        key: 'created_at',
        label: 'Created Date',
        align: 'center',
        render: (v) => (v ? new Date(v).toLocaleDateString('en-GB') : '—'),
      }),
      makeTextColumn({
        key: 'journal_name',
        label: 'Voucher Type',
        align: 'center',
        tone: 'muted',
        size: '12',
        fallbackKeys: ['journal_code'],
      }),
      makeTextColumn({
        key: 'period_name',
        label: 'Period',
        align: 'center',
        tone: 'muted',
        size: '12',
      }),
      defineColumn({
        key: 'total_debit',
        label: 'Debit',
        align: 'end',
        render: (v) => <span className="font-monospace">{fmt(v)}</span>,
      }),
      defineColumn({
        key: 'total_credit',
        label: 'Credit',
        align: 'end',
        render: (v) => <span className="font-monospace">{fmt(v)}</span>,
      }),
      defineColumn({
        // Rendered here rather than left to the shared StatusBadge, which paints SUBMITTED
        // and POSTED the same green — the one distinction this page exists to show.
        key: 'status',
        label: 'Status',
        align: 'center',
        render: (v, r) => {
          const variant = statusVariant(v)
          return (
            <span className={`badge badge-soft-${variant} border border-${variant} border-opacity-25`}>
              <span className={`bg-${variant} rounded-circle d-inline-block me-1`} style={{ width: 5, height: 5, verticalAlign: 'middle' }} />
              {r?.status_display || v || '—'}
            </span>
          )
        },
      }),
      defineColumn({
        // Where a voucher came from. The backend has flagged machine-raised vouchers since
        // the GRN posting service landed, and the detail page shows it — the list did not,
        // so a page of payroll vouchers was indistinguishable from hand-keyed ones.
        key: 'is_system_generated',
        label: 'Origin',
        align: 'center',
        render: (v, r) =>
          v ? (
            <span
              className="badge badge-soft-primary border border-primary border-opacity-25"
              title={r?.system_source ? `Auto-created from ${r.system_source}` : 'Auto-created by the system'}
            >
              {r?.system_source || 'Auto'}
            </span>
          ) : (
            <small className="text-muted">Manual</small>
          ),
      }),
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
