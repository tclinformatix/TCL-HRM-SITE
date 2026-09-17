'use client'

import { useMemo } from 'react'
import Link from 'next/link'
import { Badge, Card, CardBody, Col, Row } from 'react-bootstrap'
import RankedBarChart from '@/components/dashboard/RankedBarChart'
import StatusDonut from '@/components/dashboard/StatusDonut'
import { fmtCompact, useChartHeight, useLastGood } from '@/components/dashboard/dashboardHelpers'
import WidgetBoundary from '../WidgetBoundary'
import WidgetExports from '../WidgetExports'
import { canDo } from './inventoryActions'
import { amount } from './inventoryAnalytics'
import { balanceHref, itemsLink, reportLink } from './inventoryLinks'
import { AGE_COLORS, FLOW_COLORS } from './inventoryVisuals'

const AGE_LABELS = { '0-30': '0–30 days', '31-60': '31–60 days', '61-90': '61–90 days', '90+': 'Over 90 days' }

const CardHead = ({ title, caption, right }) => (
  <div className="d-flex align-items-start justify-content-between gap-2 mb-2 flex-wrap">
    <div className="min-w-0">
      <div className="fw-semibold" style={{ fontSize: '0.9rem' }}>{title}</div>
      <div className="text-muted" style={{ fontSize: '0.7rem' }}>{caption}</div>
    </div>
    {right}
  </div>
)

const coverBadge = (days, threshold) => {
  if (days === null || days === undefined) return 'secondary'
  if (days < threshold) return 'danger'
  if (days < 30) return 'warning'
  return 'success'
}

/**
 * What the stock is worth and how old it is -- and which consumed items are
 * about to run out.
 *
 * Valuation is the implemented costing method (weighted average, or FIFO where
 * the category opts in) as the stock ledger carries it; nothing here revalues.
 * Cover is available stock over each item's own consumption this period, which
 * works on a deployment where nobody has set a minimum level.
 */
const ValuationBand = ({
  summary, aging, flow, summaryWidget, agingWidget, flowWidget, exportFilters,
  companyId, warehouse, grants, onAction,
}) => {
  const height = useChartHeight(250, { narrow: 220, floor: 200 })
  const { value: position } = useLastGood(summary.data)
  const { value: ages } = useLastGood(aging.data)
  const { value: movement } = useLastGood(flow.data)

  const categories = position?.by_category?.top || []
  const bars = useMemo(() => categories.map((row) => ({ label: row.label, value: amount(row.value) })), [categories])

  const slices = useMemo(() => Object.entries(ages?.buckets || {})
    .map(([key, value], index) => ({ label: AGE_LABELS[key] || key, value: Number(value), color: AGE_COLORS[index] }))
    .filter((row) => row.value > 0), [ages])

  const cover = movement?.cover || {}
  const threshold = cover.threshold_days || 7
  const canTransfer = canDo(grants, 'create_transfer')
  const canReceive = canDo(grants, 'create_grn')

  return (
    <Row className="g-3 mb-3">
      {summaryWidget && (
        <Col xs={12} lg={6} xl={5}>
          <Card className="h-100 mb-0">
            <CardBody>
              <CardHead title="Value by category"
                        caption="At the implemented costing method, as at now"
                        right={<WidgetExports widget={summaryWidget} filters={exportFilters} />} />
              <WidgetBoundary bare minHeight={200} status={summary.status} error={summary.error}
                              onRetry={summary.refetch}
                              isEmpty={summary.status === 'ready' && !bars.length}
                              emptyMessage="No stock held">
                <>
                  <RankedBarChart title="" bare data={bars} height={height} color={FLOW_COLORS.value}
                                  valueFormatter={fmtCompact} labelFormatter={fmtCompact} />
                  <div className="d-flex gap-1 flex-wrap mt-1">
                    {categories.slice(0, 4).map((row) => (
                      <Link key={row.id || row.label} href={itemsLink(companyId, { categoryId: row.id })}
                            className="badge rounded-pill bg-body-tertiary text-body text-decoration-none border"
                            style={{ fontSize: '0.64rem' }}>
                        {row.label} items →
                      </Link>
                    ))}
                  </div>
                </>
              </WidgetBoundary>
            </CardBody>
          </Card>
        </Col>
      )}

      {agingWidget && (
        <Col xs={12} lg={6} xl={3}>
          <Card className="h-100 mb-0">
            <CardBody>
              <CardHead title="Stock age"
                        caption="Days on hand, available stock"
                        right={<WidgetExports widget={agingWidget} filters={exportFilters} />} />
              <WidgetBoundary bare minHeight={200} status={aging.status} error={aging.error}
                              onRetry={aging.refetch}
                              isEmpty={aging.status === 'ready' && !slices.length}
                              emptyMessage="No available stock to age">
                <>
                  <StatusDonut title="" bare data={slices} height={height} totalLabel="Aged value"
                               valueFormatter={fmtCompact} totalFormatter={fmtCompact}
                               showDataLabels={false} legendShowsValues />
                  <Link href={reportLink(companyId, 'ageing')} className="text-decoration-none"
                        style={{ fontSize: '0.7rem' }}>
                    Ageing report →
                  </Link>
                </>
              </WidgetBoundary>
            </CardBody>
          </Card>
        </Col>
      )}

      {flowWidget && (
        <Col xs={12} xl={summaryWidget && agingWidget ? 4 : 12} id="inventory-cover">
          <Card className="h-100 mb-0">
            <CardBody className="d-flex flex-column">
              <CardHead title="Lowest cover"
                        caption={`Days left at this period's consumption · under ${threshold} is at risk`}
                        right={cover.at_risk > 0 && (
                          <Badge bg="danger-subtle" text="danger-emphasis" style={{ fontSize: '0.64rem' }}>
                            {cover.at_risk} at risk
                          </Badge>
                        )} />
              <WidgetBoundary bare minHeight={200} status={flow.status} error={flow.error}
                              onRetry={flow.refetch}
                              isEmpty={flow.status === 'ready' && !(cover.rows || []).length}
                              emptyMessage="Nothing consumed, so no cover to measure">
                <div className="d-flex flex-column gap-2" style={{ maxHeight: 320, overflowY: 'auto' }}>
                  {(cover.rows || []).map((row) => {
                    const tone = coverBadge(row.cover_days, threshold)
                    const risky = tone === 'danger'
                    return (
                      <div key={row.item_id} className="d-flex align-items-center gap-2 p-2 rounded-3 border">
                        <div className="min-w-0 flex-grow-1">
                          <Link href={balanceHref(companyId, { item: row.item_id, warehouse })}
                                className="fw-semibold text-body text-decoration-none text-truncate d-block"
                                style={{ fontSize: '0.76rem' }} title={row.name}>
                            {row.name}
                          </Link>
                          <div className="text-muted text-truncate" style={{ fontSize: '0.66rem' }}>
                            {row.available} {row.uom} left · {row.daily_use} a day
                          </div>
                        </div>
                        <Badge bg={`${tone}-subtle`} text={`${tone}-emphasis`} className="flex-shrink-0"
                               style={{ fontSize: '0.66rem' }}>
                          {row.cover_days === null ? '—' : `${row.cover_days}d`}
                        </Badge>
                        {risky && (canTransfer || canReceive) && (
                          <button type="button" className="btn btn-sm btn-soft-primary py-0 px-2 flex-shrink-0"
                                  style={{ fontSize: '0.66rem' }}
                                  onClick={() => onAction({ key: canTransfer ? 'create_transfer' : 'create_grn' })}>
                            {canTransfer ? 'Transfer' : 'Receive'}
                          </button>
                        )}
                      </div>
                    )
                  })}
                </div>
              </WidgetBoundary>
            </CardBody>
          </Card>
        </Col>
      )}
    </Row>
  )
}

export default ValuationBand
