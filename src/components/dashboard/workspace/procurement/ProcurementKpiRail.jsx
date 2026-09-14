'use client'

import { useMemo } from 'react'
import { Card, CardBody } from 'react-bootstrap'
import { fmtCompact, fmtInt, useLastGood } from '@/components/dashboard/dashboardHelpers'
import { delta } from '@/components/dashboard/comparison'
import { KpiGroup as Group, KpiTile as Tile } from '../KpiRailParts'
import { amount } from './procurementAnalytics'
import {
  VENDORS, grnsLink, purchaseOrdersLink, raisesLink, reportLink, vendorBillsLink, vendorLink,
} from './procurementLinks'

const money = (value) => (value === null ? '—' : fmtCompact(value))

/**
 * The purchase book in twelve numbers, each a link to the list behind it.
 *
 * Three groups in the order a buyer asks: **pipeline** (what is being bought),
 * **payables** (what is owed for it), **suppliers** (who it is bought from).
 * Every `href` carries the filter that reproduces the number on its page.
 *
 * Only committed spend gets a delta: it is a period figure with a natural
 * previous period. Payables are as-at balances, where "up on last month"
 * compares against a date the reader never chose.
 */
const ProcurementKpiRail = ({ procurement, previousSummary, companyId, period }) => {
  const { value: summary } = useLastGood(procurement.summary.data)
  const { value: payables } = useLastGood(procurement.payables.data)

  const pipeline = summary?.pipeline || {}
  const orders = summary?.orders || {}
  const flow = summary?.flow || {}
  const suppliers = summary?.suppliers || {}
  const bills = payables?.bills || {}
  const top = suppliers.top?.[0]
  const window = { from: period?.from, to: period?.to }

  const committedChange = useMemo(
    () => delta(amount(orders.committed_value), amount(previousSummary?.orders?.committed_value),
      { unit: 'money', format: fmtCompact, higherIsBetter: false }),
    [orders.committed_value, previousSummary])

  const overdue = amount(payables?.ap?.overdue_90)
  const pendingCount = bills.pending_approval?.count
  const receivedPct = amount(flow.received_pct)

  return (
    <Card className="h-100 mb-0">
      <CardBody className="p-2 p-sm-3 d-flex flex-column justify-content-between">
        <Group label="Pipeline" hint="orders raised in the selected period">
          <Tile label="Awaiting PO" value={fmtInt(pipeline.awaiting_po || 0)}
                sub="Raised, not yet ordered" icon="solar:clipboard-list-broken"
                variant={pipeline.awaiting_po ? 'warning' : 'success'}
                href={raisesLink(companyId, { status: 'PENDING' })} />
          <Tile label="Unapproved" value={money(amount(orders.in_flight_value))}
                sub={`${fmtInt(orders.in_flight_count || 0)} draft or pending`} icon="solar:hourglass-broken"
                variant="secondary"
                href={purchaseOrdersLink(companyId, { status: 'PENDING_APPROVAL', ...window })} />
          <Tile label="Committed" value={money(amount(orders.committed_value))}
                sub={`${fmtInt(orders.committed_count || 0)} orders`} icon="solar:file-check-broken"
                variant="primary" change={committedChange}
                href={purchaseOrdersLink(companyId, window)} />
          <Tile label="Delivered" value={receivedPct === null ? '—' : `${receivedPct}%`}
                sub={`${money(amount(flow.received))} received`} icon="solar:box-broken"
                variant={receivedPct === null ? 'secondary' : receivedPct >= 80 ? 'success' : 'info'}
                href={grnsLink(companyId, window)} />
        </Group>

        {payables && !payables.needs_company && (
          <Group label="Payables" hint="as at today, from posted bills and receipts">
            <Tile label="Owed" value={money(amount(payables.ap?.total))}
                  sub="Posted bills, unpaid" icon="solar:bill-list-broken"
                  variant={amount(payables.ap?.total) > 0 ? 'warning' : 'success'}
                  href={vendorBillsLink(companyId, { status: 'POSTED' })} />
            <Tile label="90+ days" value={money(overdue)}
                  sub="By invoice date" icon="solar:clock-circle-broken"
                  variant={overdue > 0 ? 'danger' : 'success'}
                  href={reportLink(companyId, 'vendor-outstanding')} />
            <Tile label="GR-IR" value={money(amount(payables.gr_ir_total))}
                  sub="Received, not billed" icon="solar:inbox-in-broken"
                  variant={amount(payables.gr_ir_total) > 0 ? 'info' : 'success'}
                  href={reportLink(companyId, 'gr-ir-reconciliation')} />
            <Tile label="Bills pending" value={typeof pendingCount === 'number' ? fmtInt(pendingCount) : '—'}
                  sub={`${money(amount(bills.pending_approval?.value))} awaiting approval`}
                  icon="solar:document-add-broken"
                  variant={pendingCount > 0 ? 'warning' : 'success'}
                  href={vendorBillsLink(companyId, { status: 'PENDING_APPROVAL' })} />
          </Group>
        )}

        <Group label="Suppliers" hint="who the committed spend went to">
          <Tile label="Suppliers" value={fmtInt(suppliers.supplier_count || 0)}
                sub="With committed orders" icon="solar:users-group-rounded-broken"
                variant="info" href={VENDORS} />
          <Tile label="Top share" value={top?.share_pct ? `${top.share_pct}%` : '—'}
                sub={top?.label || 'No committed spend'} icon="solar:pie-chart-3-broken"
                variant={amount(top?.share_pct) >= 50 ? 'warning' : 'primary'}
                href={top?.id ? vendorLink(top.id) : VENDORS} />
          <Tile label="Orders" value={fmtInt(flow.po_count || 0)}
                sub={`${fmtInt(flow.line_count || 0)} lines committed`} icon="solar:cart-large-broken"
                variant="primary" href={purchaseOrdersLink(companyId, window)} />
          <Tile label="Match issues" value={typeof bills.match_issues === 'number' ? fmtInt(bills.match_issues) : '—'}
                sub="Price or qty variance" icon="solar:scale-broken"
                variant={bills.match_issues > 0 ? 'danger' : 'success'}
                href={vendorBillsLink(companyId, { matchStatus: 'EXCEPTION' })} />
        </Group>
      </CardBody>
    </Card>
  )
}

export default ProcurementKpiRail
