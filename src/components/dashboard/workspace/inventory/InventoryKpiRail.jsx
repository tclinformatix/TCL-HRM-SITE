'use client'

import { useMemo } from 'react'
import { Card, CardBody } from 'react-bootstrap'
import { fmtCompact, fmtInt, useLastGood } from '@/components/dashboard/dashboardHelpers'
import { delta } from '@/components/dashboard/comparison'
import { KpiGroup, KpiTile } from '../KpiRailParts'
import { amount } from './inventoryAnalytics'
import {
  balanceHref, ledgerLink, materialIssuesLink, purchaseOrdersLink, reportLink, transfersLink,
  warehouseLink,
} from './inventoryLinks'
import { coverTone } from './inventoryVisuals'

const money = (value) => (value === null || value === undefined ? '—' : fmtCompact(value))

/**
 * The stock in twelve numbers, each a link to the list behind it.
 *
 * Three groups in the order a storekeeper asks: **position** (what is on the
 * shelves now), **health** (how fast it turns, what is short), **flow** (what
 * came in and went out this period). Every `href` carries the company, the
 * warehouse where the page accepts one, and the period where the figure has one.
 *
 * Only the period flows get deltas: they have a natural previous period.
 * Position figures are as-at balances, where "up on last month" compares
 * against a date the reader never chose.
 */
const InventoryKpiRail = ({ inventory, previousFlow, companyId, warehouse, period, hasInbound }) => {
  const { value: summary } = useLastGood(inventory.summary.data)
  const { value: flow } = useLastGood(inventory.flow.data)
  const { value: inbound } = useLastGood(inventory.inbound.data)

  const position = summary?.position || {}
  const shortage = summary?.shortage || {}
  const totals = flow?.totals || {}
  const turnover = flow?.turnover || {}
  const cover = flow?.cover || {}
  const window = { from: period?.from, to: period?.to }

  const receivedChange = useMemo(
    () => delta(amount(totals.received), amount(previousFlow?.totals?.received),
      { unit: 'money', format: fmtCompact, higherIsBetter: true }),
    [totals.received, previousFlow])
  const consumedChange = useMemo(
    () => delta(amount(totals.consumed), amount(previousFlow?.totals?.consumed),
      { unit: 'money', format: fmtCompact, higherIsBetter: false }),
    [totals.consumed, previousFlow])

  const held = amount(position.held_value)
  const days = turnover.days_on_hand
  const atRisk = cover.at_risk

  return (
    <Card className="h-100 mb-0">
      <CardBody className="p-2 p-sm-3 d-flex flex-column justify-content-between">
        <KpiGroup label="Position" hint="as at now, in the warehouses you can see">
          <KpiTile label="Stock value" value={money(amount(position.value))}
                   sub={`${fmtInt(position.lines || 0)} stock lines`} icon="solar:wallet-money-broken"
                   variant="primary" href={balanceHref(companyId, { warehouse, hasStock: true })} />
          <KpiTile label="Items on hand" value={fmtInt(position.items || 0)}
                   sub="Distinct items in stock" icon="solar:widget-broken"
                   variant="info" href={balanceHref(companyId, { warehouse, hasStock: true })} />
          <KpiTile label="Warehouses" value={fmtInt(summary?.warehouses?.visible || 0)}
                   sub={`${fmtInt(summary?.warehouses?.active || 0)} active`} icon="solar:garage-broken"
                   variant="secondary" href={warehouseLink(companyId)} />
          <KpiTile label="Held stock" value={money(held)}
                   sub={`${fmtInt(position.held_lines || 0)} quarantined or rejected`} icon="solar:lock-broken"
                   variant={held > 0 ? 'warning' : 'success'}
                   href={balanceHref(companyId, { status: 'QUARANTINE', warehouse, hasStock: true })} />
        </KpiGroup>

        <KpiGroup label="Health" hint="turnover and cover from this period's consumption">
          <KpiTile label="Days on hand" value={typeof days === 'number' ? fmtInt(days) : '—'}
                   sub={turnover.rating ? String(turnover.rating).split(' (')[0] : 'No consumption'}
                   icon="solar:calendar-mark-broken" variant={coverTone(days)}
                   href={reportLink(companyId, 'turnover')} />
          <KpiTile label="Turnover" value={turnover.annualised ? `${turnover.annualised}×` : '—'}
                   sub="A year, annualised" icon="solar:refresh-circle-broken"
                   variant="primary" href={reportLink(companyId, 'turnover')} />
          <KpiTile label="Stock-out risk" value={typeof atRisk === 'number' ? fmtInt(atRisk) : '—'}
                   sub={`Under ${cover.threshold_days || 7} days of cover`} icon="solar:cart-cross-broken"
                   variant={atRisk > 0 ? 'danger' : 'success'} href="#inventory-cover" />
          <KpiTile label="Below minimum"
                   value={shortage.available ? fmtInt(shortage.below || 0) : '—'}
                   sub={shortage.available ? `${fmtInt(shortage.out || 0)} out of stock` : 'Minimum levels not set'}
                   icon="solar:danger-triangle-broken"
                   variant={!shortage.available ? 'secondary' : shortage.below > 0 ? 'warning' : 'success'}
                   href={reportLink(companyId, 'reorder')} />
        </KpiGroup>

        <KpiGroup label="Flow" hint="received and consumed in the selected period">
          <KpiTile label="Received" value={money(amount(totals.received))}
                   sub="Receipts, net of reversals" icon="solar:inbox-in-broken"
                   variant="success" change={receivedChange}
                   href={ledgerLink(companyId, { warehouse, movementType: 'PURCHASE_RECEIPT', ...window })} />
          <KpiTile label="Consumed" value={money(amount(totals.consumed))}
                   sub={`${fmtInt(flow?.consumed_items || 0)} items issued`} icon="solar:box-minimalistic-broken"
                   variant="primary" change={consumedChange}
                   href={materialIssuesLink(companyId, { status: 'APPROVED', warehouse, ...window })} />
          <KpiTile label="Transfers in" value={money(amount(totals.transfers_in))}
                   sub={`${money(amount(totals.transfers_out))} out`} icon="solar:transfer-horizontal-broken"
                   variant="info"
                   href={transfersLink(companyId, { status: 'APPROVED', destination: warehouse, ...window })} />
          {hasInbound ? (
            <KpiTile label="On order" value={money(amount(inbound?.open?.pending_value))}
                     sub={`${fmtInt(inbound?.open?.orders || 0)} orders not yet received`}
                     icon="solar:truck-broken"
                     variant={inbound?.open?.overdue_orders > 0 ? 'danger' : 'info'}
                     href={purchaseOrdersLink(companyId, { status: 'APPROVED' })} />
          ) : (
            <KpiTile label="Movements" value={fmtInt(totals.movements || 0)}
                     sub="Ledger entries this period" icon="solar:notebook-broken"
                     variant="secondary" href={ledgerLink(companyId, { warehouse, ...window })} />
          )}
        </KpiGroup>
      </CardBody>
    </Card>
  )
}

export default InventoryKpiRail
