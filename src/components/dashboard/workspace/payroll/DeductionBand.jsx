'use client'

import { useMemo, useState } from 'react'
import { Card, CardBody, Col, Row } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import RankedBarChart from '@/components/dashboard/RankedBarChart'
import RateBar from '@/components/dashboard/RateBar'
import { useLastGood } from '@/components/dashboard/dashboardHelpers'
import WidgetBoundary from '../WidgetBoundary'
import WidgetExports from '../WidgetExports'
import { amount, money } from './payrollAnalytics'

/**
 * Where the gross went: what was earned, what came off, and who got the rest.
 *
 * ## The deduction list is not sorted by size
 *
 * It is in the order payroll APPLIES the families, because the family that runs
 * last is the one that goes short when a salary cannot cover everything. The
 * sequence is what decides who gets paid, so re-sorting by magnitude would produce
 * a prettier chart that answers a different question — which is why this is a list
 * with a share bar rather than a ranked chart. The one thing on this band that
 * genuinely IS a ranking, net pay by department, gets the ranked chart.
 *
 * ## The earnings bar is new and is the other half of the answer
 *
 * The band this replaces showed only what was deducted, so "gross is 12.4M" had no
 * decomposition anywhere on the page — a reader could see the total and the
 * subtractions and never learn how much of the cost was base salary versus
 * overtime. Both halves are here now, above each other, because they are two views
 * of one number.
 */

const FAMILY_PALETTE = ['#ef4444', '#f97316', '#f59e0b', '#8b5cf6', '#06b6d4', '#64748b']
const EARNING_COLOR = {
  'Base salary': '#6366f1',
  Allowances: '#22c55e',
  Overtime: '#f59e0b',
  Bonuses: '#a855f7',
}

const DeductionBand = ({ widget, deductions, filters, payPeriod }) => {
  const [open, setOpen] = useState(null)
  const { value: data } = useLastGood(deductions.data)

  const families = data?.families || []

  // "Current period" is an empty filter the provider resolves server-side, but the
  // payroll reports require an explicit `pay_period_id`. Handing the export the
  // period the RESPONSE actually described is what stops the default selection
  // producing a 400 on click.
  const exportFilters = useMemo(
    () => ({ ...filters, pay_period: payPeriod || data?.period?.id || '' }),
    [filters, payPeriod, data?.period?.id],
  )

  const largest = families.reduce(
    (max, row) => Math.max(max, amount(row.total)), 0,
  )

  const earningSegments = useMemo(
    () => (data?.earnings || [])
      .map((row) => ({
        key: row.label,
        label: row.label,
        value: amount(row.value),
        color: EARNING_COLOR[row.label] || '#94a3b8',
      }))
      .filter((segment) => segment.value > 0),
    [data],
  )

  return (
    <Row className="g-3 mb-3">
      <Col xs={12} xl={7}>
        <Card className="h-100 mb-0">
          <CardBody>
            <div className="d-flex align-items-start justify-content-between gap-2 mb-3">
              <div className="d-flex align-items-center gap-2 min-w-0">
                <IconifyIcon icon="solar:sort-vertical-broken" className="text-primary fs-20 flex-shrink-0" />
                <div className="min-w-0">
                  <div className="fw-semibold" style={{ fontSize: '0.9rem' }}>
                    Where the money went
                  </div>
                  <div className="text-muted" style={{ fontSize: '0.7rem' }}>
                    {data?.ordering_note}
                  </div>
                </div>
              </div>
              <WidgetExports widget={widget} filters={exportFilters} />
            </div>

            <WidgetBoundary
              bare
              minHeight={220}
              status={deductions.status === 'loading' && data ? 'ready' : deductions.status}
              error={deductions.error}
              onRetry={deductions.refetch}
              isEmpty={deductions.status === 'ready' && Boolean(data) && !families.length}
              emptyMessage="Nothing was deducted"
              emptyHint="This period's records carry no deductions of any family.">
              <>
                {earningSegments.length > 0 && (
                  <div className="mb-3 pb-3 border-bottom">
                    <RateBar
                      title="What was earned"
                      icon="solar:add-circle-broken"
                      segments={earningSegments}
                      totalLabel="Gross"
                      valueFormatter={money}
                      emptyText="No earnings recorded for this period."
                    />
                  </div>
                )}

                <div className="d-flex flex-column gap-2">
                  {families.map((family, index) => {
                    const share = largest ? (amount(family.total) / largest) * 100 : 0
                    const expanded = open === family.family
                    return (
                      <div key={family.family}>
                        <button
                          type="button"
                          onClick={() => setOpen(expanded ? null : family.family)}
                          aria-expanded={expanded}
                          className="btn btn-link text-decoration-none w-100 p-0 text-start">
                          <div className="d-flex align-items-center justify-content-between gap-2">
                            <span className="d-flex align-items-center gap-2 min-w-0"
                                  style={{ fontSize: '0.8rem' }}>
                              {/* The position in the waterfall, which is the whole
                                  reason this list is in this order. */}
                              <span className="text-muted font-monospace flex-shrink-0"
                                    style={{ fontSize: '0.68rem' }}>
                                {index + 1}
                              </span>
                              <span className="fw-semibold text-body text-truncate">
                                {family.label}
                              </span>
                            </span>
                            <span className="fw-semibold text-body flex-shrink-0"
                                  style={{ fontSize: '0.8rem' }}>
                              {money(family.total)}
                            </span>
                          </div>
                          <div className="progress mt-1" style={{ height: 6 }}>
                            <div
                              className="progress-bar"
                              style={{
                                width: `${share}%`,
                                backgroundColor: FAMILY_PALETTE[index % FAMILY_PALETTE.length],
                              }}
                              role="presentation"
                            />
                          </div>
                        </button>
                        {expanded && (
                          <div className="ps-3 pt-2 d-flex flex-column gap-1">
                            {family.items.map((item) => (
                              <div
                                key={item.label}
                                className="d-flex justify-content-between text-body-secondary gap-2"
                                style={{ fontSize: '0.74rem' }}>
                                <span className="text-truncate">{item.label}</span>
                                <span className="font-monospace flex-shrink-0">
                                  {money(item.value)}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              </>
            </WidgetBoundary>
          </CardBody>
        </Card>
      </Col>

      <Col xs={12} xl={5}>
        {/* This one genuinely is a ranking, so it gets the ranked chart. */}
        <RankedBarChart
          title="Net pay by department"
          icon="solar:buildings-2-broken"
          data={(data?.by_department || []).map((row) => ({
            label: row.label,
            value: amount(row.value),
          }))}
          color="#22c55e"
          height={300}
          valueFormatter={money}
          emptyText="No departmental split for this period."
        />
      </Col>
    </Row>
  )
}

export default DeductionBand
