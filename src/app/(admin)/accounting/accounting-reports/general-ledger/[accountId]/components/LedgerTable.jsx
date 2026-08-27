import { useMemo } from 'react'
import TableView from '@/components/table/TableView'
import { fmt } from '../../../utils/helper'
import { useLedgerTableConfig } from '../../../explorer/hooks/useLedgerTableConfig'

/**
 * Running-balance ledger for a single leaf account.
 * First row is the opening balance; data rows are POSTED journal lines with a
 * per-line running balance; the footer carries period totals + closing balance.
 *
 * Clicking a line row opens the source voucher (reuses the voucher-details page).
 */
const LedgerTable = ({ ledger, loading, onOpenVoucher }) => {
  const { columns } = useLedgerTableConfig()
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

    </>
  )
}

export default LedgerTable
