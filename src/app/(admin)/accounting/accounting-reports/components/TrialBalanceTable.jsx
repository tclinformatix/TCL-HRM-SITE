import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import TableView from '@/components/TableView'
import { fmt } from '../utils/helper'

/**
 * Renders one level of the account-movement drill-down: the selected parent
 * account's immediate children with opening / debit / credit / closing balances
 * and a totals footer (which doubles as the trial-balance check).
 *
 * Rows branch on `has_children`:
 *   - parent → onDrill(row)        (descend a level, same screen)
 *   - leaf   → onOpenLedger(row)   (navigate to the General Ledger)
 */
const TrialBalanceTable = ({ movement, loading, onDrill, onOpenLedger }) => {
  const rows = useMemo(() => {
    const children = movement?.child_account_informations || {}
    return Object.values(children).map((c) => {
      const info = c.account_information || {}
      const bal = c.account_balances_total || {}
      return {
        id: info.account_pk,
        code: info.account_code,
        name: info.account_name,
        has_children: !!info.has_children,
        opening: bal.opening_balance,
        debit: bal.total_debit,
        credit: bal.total_credit,
        closing: bal.closing_balance,
      }
    })
  }, [movement])

  const totals = movement?.total_balances || {}

  const columns = useMemo(
    () => [
      { key: 'code', label: 'Account Code', render: (v) => <span className="fw-semibold">{v || '—'}</span> },
      {
        key: 'name',
        label: 'Account Name',
        render: (v, r) => (
          <span className="d-inline-flex align-items-center gap-2 account-link">
            <IconifyIcon
              icon={r.has_children ? 'solar:folder-with-files-broken' : 'solar:document-text-broken'}
              className={r.has_children ? 'text-primary' : 'text-muted'}
            />
            {v || '—'}
            <IconifyIcon
              icon={r.has_children ? 'solar:alt-arrow-right-broken' : 'solar:eye-broken'}
              className="text-muted fs-14"
            />
          </span>
        ),
      },
      { key: 'opening', label: 'Opening', align: 'end', render: (v) => fmt(v) },
      { key: 'debit', label: 'Debit', align: 'end', render: (v) => fmt(v) },
      { key: 'credit', label: 'Credit', align: 'end', render: (v) => fmt(v) },
      { key: 'closing', label: 'Closing', align: 'end', render: (v) => <span className="fw-semibold">{fmt(v)}</span> },
    ],
    [],
  )

  const footerCells = rows.length
    ? [
        { content: <span className="fw-bold">TOTAL</span>, colSpan: 2, align: 'end' },
        { content: <span className="fw-bold">{fmt(totals.total_opening_balance)}</span>, align: 'end' },
        { content: <span className="fw-bold">{fmt(totals.total_debit_balance)}</span>, align: 'end' },
        { content: <span className="fw-bold">{fmt(totals.total_credit_balance)}</span>, align: 'end' },
        { content: <span className="fw-bold">{fmt(totals.total_closing_balance)}</span>, align: 'end' },
      ]
    : null

  const debitCreditBalanced = Math.abs(Number(totals.total_debit_balance || 0) - Number(totals.total_credit_balance || 0)) < 0.005

  return (
    <>
      {rows.length > 0 && (
        <div className="d-flex justify-content-end mb-2">
          <Badge bg={debitCreditBalanced ? 'success' : 'danger'} className="bg-opacity-10 text-dark border">
            <IconifyIcon
              icon={debitCreditBalanced ? 'solar:check-circle-broken' : 'solar:danger-triangle-broken'}
              className={`me-1 ${debitCreditBalanced ? 'text-success' : 'text-danger'}`}
            />
            Period Dr {fmt(totals.total_debit_balance)} {debitCreditBalanced ? '=' : '≠'} Cr {fmt(totals.total_credit_balance)}
          </Badge>
        </div>
      )}

      <TableView
        data={rows}
        columns={columns}
        loading={loading}
        bordered
        showSerial={false}
        emptyText="No sub-accounts with movement in this period."
        onRowClick={(r) => (r.has_children ? onDrill(r) : onOpenLedger(r))}
        footerCells={footerCells}
      />

      <style jsx global>{`
        .table-hover tbody tr:hover .account-link {
          text-decoration: underline;
        }
      `}</style>
    </>
  )
}

export default TrialBalanceTable
