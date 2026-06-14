import { useMemo } from 'react'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import TableView from '@/components/TableView'
import { fmt } from '../../../utils/helper'

/**
 * Running-balance ledger for a single leaf account.
 * First row is the opening balance; data rows are POSTED journal lines with a
 * per-line running balance; the footer carries period totals + closing balance.
 *
 * Clicking a line row opens the source voucher (reuses the voucher-details page).
 */
const LedgerTable = ({ ledger, loading, onOpenVoucher }) => {
  const info = ledger?.main_account_balance_information || {}

  const rows = useMemo(() => {
    const opening = {
      id: '__opening__',
      isOpening: true,
      date: info.opening_date,
      doc: 'Opening Balance',
      balance: info.opening_balance,
    }
    const lines = Object.values(ledger?.journal_lines || {}).map((l, i) => ({
      id: `${l.journal_pk ?? 'line'}-${i}`,
      journal_pk: l.journal_pk,
      date: l.date,
      doc: l.journal_doc_no,
      narration: l.narration,
      debit: l.debit_balance,
      credit: l.credit_balance,
      balance: l.balance,
    }))
    return [opening, ...lines]
  }, [ledger, info.opening_balance, info.opening_date])

  const columns = useMemo(
    () => [
      { key: 'date', label: 'Date', render: (v) => v || '—' },
      {
        key: 'doc',
        label: 'Voucher No',
        render: (v, r) =>
          r.isOpening ? (
            <span className="text-muted fst-italic">{v}</span>
          ) : (
            <span className="fw-semibold voucher-link d-inline-flex align-items-center gap-1">
              {v || '—'}
              <IconifyIcon icon="solar:arrow-right-up-broken" className="fs-12 text-muted" />
            </span>
          ),
      },
      { key: 'narration', label: 'Narration', render: (v, r) => (r.isOpening ? '' : <small className="text-muted">{v || '—'}</small>) },
      { key: 'debit', label: 'Debit', align: 'end', render: (v, r) => (r.isOpening ? '' : fmt(v)) },
      { key: 'credit', label: 'Credit', align: 'end', render: (v, r) => (r.isOpening ? '' : fmt(v)) },
      { key: 'balance', label: 'Balance', align: 'end', render: (v) => <span className="fw-semibold">{fmt(v)}</span> },
    ],
    [],
  )

  const hasLines = rows.length > 1
  const footerCells = hasLines
    ? [
        { content: <span className="fw-bold">Closing Balance</span>, colSpan: 3, align: 'end' },
        { content: <span className="fw-bold">{fmt(info.total_debit)}</span>, align: 'end' },
        { content: <span className="fw-bold">{fmt(info.total_credit)}</span>, align: 'end' },
        { content: <span className="fw-bold text-primary">{fmt(info.closing_balance)}</span>, align: 'end' },
      ]
    : null

  return (
    <>
      <TableView
        data={rows}
        columns={columns}
        loading={loading}
        bordered
        showSerial={false}
        emptyText="No posted journal lines for this account in the selected period."
        onRowClick={(r) => (!r.isOpening && r.journal_pk ? onOpenVoucher(r.journal_pk) : undefined)}
        rowClassName={(r) => (r.isOpening ? 'table-light' : '')}
        footerCells={footerCells}
      />
      <style jsx global>{`
        .table-hover tbody tr:hover .voucher-link {
          text-decoration: underline;
        }
      `}</style>
    </>
  )
}

export default LedgerTable
