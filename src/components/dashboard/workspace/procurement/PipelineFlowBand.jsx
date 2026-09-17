'use client'

import { useMemo } from 'react'
import Link from 'next/link'
import RateBar from '@/components/dashboard/RateBar'
import { fmtCompact, fmtInt, useLastGood } from '@/components/dashboard/dashboardHelpers'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import WidgetBoundary from '../WidgetBoundary'
import WidgetExports from '../WidgetExports'
import { amount } from './procurementAnalytics'
import { FLOW_COLORS, STATUS_GROUP_COLORS } from './procurementVisuals'
import { grnsLink, purchaseOrdersLink, raisesLink, vendorBillsLink } from './procurementLinks'

/**
 * How far the money has travelled, and where the orders sit.
 *
 * Two bars rather than a funnel chart: a funnel implies each stage is a subset
 * of the one before, which orders-by-status is not. The first bar IS a chain --
 * of what was committed, how much is billed, received but unbilled, and still
 * awaiting delivery -- and every segment opens the list that holds it.
 */
const PipelineFlowBand = ({ query, widget, exportFilters, companyId, period }) => {
  const { value: summary } = useLastGood(query.data)
  const flow = summary?.flow || {}
  const orders = summary?.orders || {}
  const stages = summary?.pipeline?.stages || []
  const window = { from: period?.from, to: period?.to }

  const chain = useMemo(() => {
    const committed = amount(flow.committed) || 0
    const received = amount(flow.received) || 0
    const billed = amount(flow.billed) || 0
    return [
      { key: 'billed', label: 'Invoiced', value: billed, color: FLOW_COLORS.billed,
        href: vendorBillsLink(companyId, { status: 'POSTED' }) },
      { key: 'received', label: 'Received, not invoiced', value: Math.max(received - billed, 0),
        color: FLOW_COLORS.received, href: grnsLink(companyId, { status: 'APPROVED', ...window }) },
      { key: 'awaiting', label: 'Ordered, awaiting delivery', value: Math.max(committed - received, 0),
        color: FLOW_COLORS.awaiting, href: purchaseOrdersLink(companyId, { status: 'SENT_TO_VENDOR', ...window }) },
    ]
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flow, companyId, period?.from, period?.to])

  const statuses = useMemo(() => {
    const used = {}
    return (orders.statuses || []).map((row) => {
      const palette = STATUS_GROUP_COLORS[row.group] || STATUS_GROUP_COLORS.other
      const index = used[row.group] || 0
      used[row.group] = index + 1
      return {
        key: row.key,
        label: row.label,
        value: row.count,
        color: palette[index % palette.length],
        href: purchaseOrdersLink(companyId, { status: row.key, ...window }),
      }
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orders.statuses, companyId, period?.from, period?.to])

  return (
    <WidgetBoundary status={query.status} error={query.error} onRetry={query.refetch} minHeight={260}>
      <div className="d-flex flex-column gap-3 h-100">
        <RateBar
          title="Purchase-to-pay flow"
          icon="solar:routing-2-broken"
          segments={chain}
          totalLabel="Committed this period"
          valueFormatter={fmtCompact}
          height={14}
          emptyText="No committed orders in this period."
          headerRight={<WidgetExports widget={widget} filters={exportFilters} />}
        />
        <RateBar
          title="Orders by status"
          icon="solar:cart-large-broken"
          segments={statuses}
          totalLabel="Orders raised"
          valueFormatter={fmtInt}
          height={10}
          emptyText="No purchase orders in this period."
          footer={stages.length > 0 && (
            <div className="d-flex flex-wrap gap-2 mt-3 pt-2 border-top">
              <span className="text-muted text-uppercase fw-semibold w-100"
                    style={{ fontSize: '0.6rem', letterSpacing: '0.06em' }}>
                Requisitions raised for purchase
              </span>
              {stages.map((stage) => (
                <Link key={stage.key} href={raisesLink(companyId, { status: stage.key })}
                      className={`text-decoration-none px-2 py-1 rounded-3 border bg-${stage.pre_po ? 'warning' : 'secondary'}-subtle`}
                      title={stage.oldest_days != null ? `Oldest ${stage.oldest_days} days` : undefined}>
                  <span className="fw-bold text-body" style={{ fontSize: '0.82rem' }}>{fmtInt(stage.count)}</span>
                  <span className="text-muted ms-1" style={{ fontSize: '0.68rem' }}>{stage.label}</span>
                  {stage.pre_po && stage.oldest_days > 14 && (
                    <IconifyIcon icon="solar:clock-circle-broken" className="text-warning ms-1" />
                  )}
                </Link>
              ))}
            </div>
          )}
        />
      </div>
    </WidgetBoundary>
  )
}

export default PipelineFlowBand
