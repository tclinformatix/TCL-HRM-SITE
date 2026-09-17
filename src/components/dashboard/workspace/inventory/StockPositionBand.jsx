'use client'

import { useMemo } from 'react'
import Link from 'next/link'
import { Card, CardBody } from 'react-bootstrap'
import BarList from '@/components/dashboard/BarList'
import StatusDonut from '@/components/dashboard/StatusDonut'
import { fmtCompact, fmtInt, useChartHeight, useLastGood } from '@/components/dashboard/dashboardHelpers'
import WidgetBoundary from '../WidgetBoundary'
import WidgetExports from '../WidgetExports'
import { amount } from './inventoryAnalytics'
import { balanceHref } from './inventoryLinks'
import { FLOW_COLORS, STATUS_COLORS } from './inventoryVisuals'

/**
 * Where the stock is: its quality state as a donut, and the warehouses holding
 * it as a ranked list.
 *
 * Every row and chip opens the stock balance filtered to what it names, so the
 * picture and the list behind it cannot disagree.
 */
const StockPositionBand = ({ query, widget, exportFilters, companyId, warehouse }) => {
  const height = useChartHeight(200, { narrow: 190, floor: 180 })
  const { value: summary } = useLastGood(query.data)

  const statuses = summary?.by_status || []
  const slices = useMemo(() => statuses
    .filter((row) => amount(row.value) > 0)
    .map((row) => ({ label: row.label, value: amount(row.value), color: STATUS_COLORS[row.key] })),
  [statuses])

  const warehouses = useMemo(() => (summary?.by_warehouse?.top || []).slice(0, 5).map((row) => ({
    key: row.id,
    label: row.label,
    value: amount(row.value) ?? 0,
    sub: `${row.code ? `${row.code} · ` : ''}${fmtInt(row.items)} items`,
    href: balanceHref(companyId, { warehouse: row.id, hasStock: true }),
  })), [summary, companyId])

  return (
    <Card className="h-100 mb-0">
      <CardBody>
        <div className="d-flex align-items-start justify-content-between gap-2 mb-1 flex-wrap">
          <div>
            <div className="fw-semibold" style={{ fontSize: '0.9rem' }}>Where the stock is</div>
            <div className="text-muted" style={{ fontSize: '0.7rem' }}>
              As at now · value by quality state and by warehouse
            </div>
          </div>
          <WidgetExports widget={widget} filters={exportFilters} />
        </div>

        <WidgetBoundary bare minHeight={200} status={query.status} error={query.error}
                        onRetry={query.refetch}
                        isEmpty={query.status === 'ready' && !slices.length}
                        emptyMessage="No stock on hand"
                        emptyHint="Nothing is held in the warehouses you can see.">
          <>
            <StatusDonut title="" bare data={slices} height={height} totalLabel="Stock value"
                         valueFormatter={fmtCompact} totalFormatter={fmtCompact}
                         showDataLabels={false} legendShowsValues />

            <div className="d-flex gap-1 flex-wrap mb-2">
              {statuses.filter((row) => row.lines > 0).map((row) => (
                <Link key={row.key}
                      href={balanceHref(companyId, { status: row.key, warehouse, hasStock: true })}
                      className="badge rounded-pill text-decoration-none border"
                      style={{ fontSize: '0.64rem', color: STATUS_COLORS[row.key], borderColor: STATUS_COLORS[row.key] }}>
                  {row.label} · {fmtInt(row.lines)} lines
                </Link>
              ))}
            </div>

            {warehouses.length > 0 && (
              <>
                <div className="text-muted text-uppercase fw-semibold mb-1"
                     style={{ fontSize: '0.6rem', letterSpacing: '0.06em' }}>
                  Top warehouses
                </div>
                <BarList rows={warehouses} valueFormatter={fmtCompact} color={FLOW_COLORS.value} />
              </>
            )}
          </>
        </WidgetBoundary>
      </CardBody>
    </Card>
  )
}

export default StockPositionBand
