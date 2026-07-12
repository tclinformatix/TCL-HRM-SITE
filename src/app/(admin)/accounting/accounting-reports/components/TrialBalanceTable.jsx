import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import TableView from '@/components/table/TableView'
import { fmt } from '../utils/helper'
import { useTrialBalanceTableConfig } from '../hooks/useTrialBalanceTableConfig'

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
  const { columns } = useTrialBalanceTableConfig()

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

  const footerCells = rows.length
    ? [
        {
 content: <span className="fw-bold">TOTAL</span>,
colSpan: 2,
align: 'end' 
},
        {
 content: <span className="fw-bold">{fmt(totals.total_opening_balance)}</span>,
align: 'end' 
},
        {
 content: <span className="fw-bold">{fmt(totals.total_debit_balance)}</span>,
align: 'end' 
},
        {
 content: <span className="fw-bold">{fmt(totals.total_credit_balance)}</span>,
align: 'end' 
},
        {
 content: <span className="fw-bold">{fmt(totals.total_closing_balance)}</span>,
align: 'end' 
},
      ]
    : null

  return (
    <>
      {rows.length > 0 && (
        <div className="d-flex justify-content-end mb-2">
          {/* Neutral readout — a single control account's subtree is not expected
              to net to zero, so we don't assert a Dr = Cr balance here. */}
          <Badge bg="light" text="dark" className="border">
            <IconifyIcon icon="solar:calculator-minimalistic-broken" className="text-muted" />
            Period movement — Dr {fmt(totals.total_debit_balance)} · Cr {fmt(totals.total_credit_balance)}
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


    </>
  )
}

export default TrialBalanceTable
