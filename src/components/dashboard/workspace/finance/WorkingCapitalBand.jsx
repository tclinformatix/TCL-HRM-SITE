'use client'

import { useMemo } from 'react'
import Link from 'next/link'
import { Card, CardBody, Col, Row } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import RateBar from '@/components/dashboard/RateBar'
import RankedBarChart from '@/components/dashboard/RankedBarChart'
import {
  fmtAmount, fmtCompact, useChartHeight, useLastGood,
} from '@/components/dashboard/dashboardHelpers'
import WidgetBoundary from '../WidgetBoundary'
import WidgetExports from '../WidgetExports'
import NotConfigured from './NotConfigured'
import { amount } from './financeAnalytics'
import { AGEING_COLORS, BANK_COLORS } from './financeVisuals'
import { paymentsLink, reportsLink } from './financeLinks'

/**
 * What is owed, in both directions -- and the asymmetry between them.
 *
 * ## The two halves are not the same shape, on purpose
 *
 * Payables have documents with dates, so they can be AGED: a `RateBar` across
 * five buckets, plus the suppliers behind them. Receivables have no such
 * document anywhere in this system -- no customer master, no sales invoice --
 * so the right half is a plain ranking by party with the posting age beside it,
 * and it says in so many words that it is not an ageing.
 *
 * Drawing both as ageing charts would be the obvious design and the dishonest
 * one: it would put a "1-30 days" receivable bucket on screen built from a
 * posting date, and a reader would chase a debtor who is not late.
 *
 * ## Not configured is not zero
 *
 * The receivables half renders a setup card, not an empty chart, when no AR
 * control account is configured. "Owed nothing" and "nobody has said where to
 * look" are different answers and only one of them is true here.
 */

const money = (value) => (value === null ? '—' : fmtCompact(value))

/**
 * How much room a loading, empty or unavailable state gets.
 *
 * Deliberately much smaller than the chart height: a card only needs to be tall
 * enough to hold a sentence when it has a sentence to hold, and reserving the
 * chart's full 360px for "nothing is owed to a supplier" left a third of a
 * screen blank and dragged the card beside it up to the same size.
 */
const EMPTY_HEIGHT = 190

// ══════════════════════════════════════════════════════════════════════════

const Payables = ({ query, widget, exportFilters, height }) => {
  const { value } = useLastGood(query.data)
  const buckets = value?.ap?.by_bucket || []
  const suppliers = value?.suppliers || []

  const segments = useMemo(
    () => buckets.map((row) => ({
      key: row.key,
      label: row.label,
      value: amount(row.value) ?? 0,
      color: AGEING_COLORS[row.key],
    })),
    [buckets],
  )

  const bars = useMemo(
    () => suppliers.map((row) => ({
      label: row.label,
      value: amount(row.value) ?? 0,
    })),
    [suppliers],
  )

  const overdue = amount(value?.ap?.overdue_90)
  const grIr = amount(value?.gr_ir?.total)

  return (
    <Card className="h-100">
      <CardBody>
        <div className="d-flex align-items-start justify-content-between gap-2 mb-2">
          <div>
            <div className="fw-semibold" style={{ fontSize: '0.9rem' }}>Payables ageing</div>
            <div className="text-muted" style={{ fontSize: '0.7rem' }}>
              As at {value?.as_of || 'today'} · aged from the supplier invoice date
            </div>
          </div>
          <WidgetExports widget={widget} filters={exportFilters} />
        </div>

        {/* `minHeight` governs the loading, empty and error states only -- the
            chart brings its own height. Passing the chart's 360px meant a
            company that owes nothing got a 360px box with one sentence in the
            middle of it, and the card beside it stretched to match. */}
        <WidgetBoundary
          bare
          minHeight={EMPTY_HEIGHT}
          status={query.status}
          error={query.error}
          onRetry={query.refetch}
          isEmpty={query.status === 'ready' && !value?.supplier_count}
          emptyMessage="Nothing is owed to a supplier"
          emptyHint="No posted vendor bill is unpaid, and nothing has been received unbilled.">
          <>
            <RateBar
              segments={segments}
              totalLabel="Invoiced and unpaid"
              valueFormatter={fmtCompact}
              emptyText="No unpaid vendor bill."
              footer={
                <div className="d-flex flex-wrap gap-3 mt-1" style={{ fontSize: '0.7rem' }}>
                  <span>
                    <span className="text-muted">Over 90 days </span>
                    <span className={`fw-semibold text-${overdue > 0 ? 'danger' : 'success'}-emphasis`}>
                      {money(overdue)}
                    </span>
                  </span>
                  <span>
                    {/* Not part of AP: it sits in the GR-IR clearing account
                        until the supplier bills for it. Stated beside the AP
                        total precisely so the two are not added together. */}
                    <span className="text-muted">GR-IR (not yet billed) </span>
                    <span className="fw-semibold">{money(grIr)}</span>
                  </span>
                </div>
              }
            />

            <div className="text-muted mt-2 mb-1"
                 style={{ fontSize: '0.66rem', letterSpacing: '0.04em' }}>
              LARGEST EXPOSURES — INVOICED AND GR-IR TOGETHER
            </div>
            <RankedBarChart
              title=""
              bare
              data={bars}
              height={height - 140}
              color={AGEING_COLORS['31_60']}
              valueFormatter={fmtAmount}
              labelFormatter={fmtCompact}
              emptyText="No supplier exposure to rank."
            />

            <div className="mt-1">
              <Link href={paymentsLink()} className="small text-decoration-none"
                    style={{ fontSize: '0.7rem' }}>
                Open payment management →
              </Link>
            </div>
          </>
        </WidgetBoundary>
      </CardBody>
    </Card>
  )
}

// ══════════════════════════════════════════════════════════════════════════

const Receivables = ({ query, companyId, height }) => {
  const { value } = useLastGood(query.data)
  const rows = value?.rows || []

  const bars = useMemo(
    () => rows.map((row, index) => ({
      label: row.untagged ? 'Not tagged to a party' : row.label,
      value: amount(row.value) ?? 0,
      color: BANK_COLORS[index % BANK_COLORS.length],
    })),
    [rows],
  )

  const oldest = useMemo(() => {
    const ages = rows
      .map((row) => row.posting_age_days)
      .filter((days) => typeof days === 'number')
    return ages.length ? Math.max(...ages) : null
  }, [rows])

  const untagged = rows.find((row) => row.untagged)

  return (
    <Card className="h-100">
      <CardBody>
        <div className="mb-2">
          <div className="fw-semibold" style={{ fontSize: '0.9rem' }}>Receivables by party</div>
          <div className="text-muted" style={{ fontSize: '0.7rem' }}>
            AR control balance as at {value?.as_of || 'today'} · not an ageing
          </div>
        </div>

        <WidgetBoundary
          bare
          minHeight={EMPTY_HEIGHT}
          status={query.status}
          error={query.error}
          onRetry={query.refetch}>
          {value?.available === false ? (
            <NotConfigured
              title="Receivables cannot be read yet"
              reason={value.reason}
              href={reportsLink(companyId)}
              action="Open accounting reports"
            />
          ) : (
            <>
              <RankedBarChart
                title=""
                bare
                data={bars}
                height={height - 110}
                allowNegative
                valueFormatter={fmtAmount}
                labelFormatter={fmtCompact}
                emptyText="The AR control account has no balance."
              />

              <Row className="g-2 text-center mt-1">
                {[
                  { label: 'Total', value: money(amount(value?.total)), tone: 'primary' },
                  {
                    label: 'Parties',
                    value: value?.party_count ?? '—',
                    tone: 'secondary',
                  },
                  {
                    label: 'Oldest posting',
                    value: oldest === null ? '—' : `${oldest}d`,
                    tone: 'secondary',
                  },
                ].map((cell) => (
                  <Col xs={4} key={cell.label}>
                    <div className="p-2 rounded-3 border">
                      <div className="text-muted text-uppercase fw-semibold"
                           style={{ fontSize: '0.58rem', letterSpacing: '0.05em' }}>
                        {cell.label}
                      </div>
                      <div className={`fw-bold text-${cell.tone}-emphasis`}
                           style={{ fontSize: '0.84rem' }}>
                        {cell.value}
                      </div>
                    </div>
                  </Col>
                ))}
              </Row>

              {/* Both caveats, always. Neither is a footnote: the first says
                  this column is not a debt age, the second says a chunk of the
                  balance belongs to nobody in particular. */}
              <div className="d-flex gap-2 mt-2 p-2 rounded-3 border border-info-subtle bg-info-subtle"
                   style={{ fontSize: '0.68rem', lineHeight: 1.45 }}>
                <IconifyIcon icon="solar:info-circle-broken"
                             className="text-info-emphasis flex-shrink-0 mt-1"
                             style={{ width: 13, height: 13 }} />
                <div>
                  <span className="fw-semibold">This is not a debtor ageing. </span>
                  <span className="text-body-secondary">
                    {value?.ageing_reason}
                    {untagged && (
                      <> {money(amount(untagged.value))} of the balance carries no
                        party tag and is shown as its own row rather than dropped.</>
                    )}
                  </span>
                </div>
              </div>
            </>
          )}
        </WidgetBoundary>
      </CardBody>
    </Card>
  )
}

// ══════════════════════════════════════════════════════════════════════════

const WorkingCapitalBand = ({ finance, widgets, exportFilters, companyId }) => {
  const height = useChartHeight(360, { narrow: 300, floor: 280 })

  const hasPayables = Boolean(widgets['finance.ap_ageing'])
  const hasReceivables = Boolean(widgets['finance.ar_by_party'])
  if (!hasPayables && !hasReceivables) return null

  return (
    <Row className="g-3 mb-3">
      {hasPayables && (
        <Col xs={12} xl={hasReceivables ? 6 : 12}>
          <Payables
            query={finance.apAgeing}
            widget={widgets['finance.ap_ageing']}
            exportFilters={exportFilters}
            height={height}
          />
        </Col>
      )}
      {hasReceivables && (
        <Col xs={12} xl={hasPayables ? 6 : 12}>
          <Receivables
            query={finance.arByParty}
            companyId={companyId}
            height={height}
          />
        </Col>
      )}
    </Row>
  )
}

export default WorkingCapitalBand
