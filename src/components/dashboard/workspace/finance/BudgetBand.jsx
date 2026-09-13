'use client'

import { useMemo } from 'react'
import Link from 'next/link'
import { Badge, Col, Row } from 'react-bootstrap'
import CollapsibleDashboardSection from '@/components/dashboard/CollapsibleDashboardSection'
import RankedBarChart from '@/components/dashboard/RankedBarChart'
import StatTile from '@/components/dashboard/StatTile'
import {
  fmtAmount, fmtCompact, useChartHeight, useLastGood,
} from '@/components/dashboard/dashboardHelpers'
import WidgetBoundary from '../WidgetBoundary'
import NotConfigured from './NotConfigured'
import { amount } from './financeAnalytics'
import { budgetTone } from './financeVisuals'
import { budgetsLink, projectBudgetLink } from './financeLinks'

/**
 * Budget against actual -- collapsed, because it is not everybody's question.
 *
 * ## Why it is collapsed and everything above it is not
 *
 * Two reasons, and both are about honesty rather than screen space. Not every
 * company here runs project budgets, so for many readers this band is a card
 * saying "nothing has been synced" -- and a permanent empty frame teaches
 * people to scroll past the bottom of the page. And its axis is genuinely
 * different from the rest of the page: everything above is per GL account and
 * over the shell's period, while this is per project and cost type as at
 * whenever the budget engine last ran. Opening it should feel like changing
 * subject, because it is.
 *
 * ## It never triggers a sync
 *
 * `sync_actuals` writes -- it creates actual links and replaces variance rows
 * inside a transaction. A band that synced in order to have something to show
 * would write on every page load and two readers would race. This reads what
 * the last run left and says how old it is; `is_stale_sync` puts an amber badge
 * on the header rather than quietly presenting week-old figures as current.
 */

const money = (value) => (value === null ? '—' : fmtCompact(value))
const percent = (value) =>
  (typeof value === 'number' && Number.isFinite(value) ? `${value.toFixed(0)}%` : '—')

const Body = ({ query, companyId, height }) => {
  const { value } = useLastGood(query.data)
  const totals = value?.totals

  const costTypes = useMemo(
    () => (value?.by_cost_type || []).map((row) => ({
      label: row.label,
      value: amount(row.actual) ?? 0,
    })),
    [value],
  )

  const projects = useMemo(
    () => (value?.by_project || []).map((row) => ({
      label: row.label,
      // Signed: an overrun is a negative variance and must draw to the left of
      // zero. `allowNegative` on the chart is what makes that visible rather
      // than dropped.
      value: amount(row.variance) ?? 0,
    })),
    [value],
  )

  if (value?.available === false) {
    return (
      // The heading is not a restatement of the reason below it: it says what
      // the card cannot show, the reason says why and what would fix it.
      <NotConfigured
        icon="solar:wallet-broken"
        title="Nothing to compare yet"
        reason={value.reason}
        href={budgetsLink(companyId)}
        action="Open project budgets"
      />
    )
  }

  return (
    <>
      <Row className="g-2 mb-3">
        {[
          { label: 'Planned', value: money(amount(totals?.planned)),
            icon: 'solar:clipboard-list-broken', variant: 'primary',
            sub: 'Baseline plus tax' },
          { label: 'Committed', value: money(amount(totals?.committed)),
            icon: 'solar:cart-check-broken', variant: 'info',
            sub: 'Open purchase orders' },
          { label: 'Actual', value: money(amount(totals?.actual)),
            icon: 'solar:banknote-broken', variant: 'warning',
            sub: 'Posted to the ledger' },
          { label: 'Variance', value: money(amount(totals?.variance)),
            icon: 'solar:scale-broken',
            variant: totals?.over_budget ? 'danger' : 'success',
            sub: `${percent(totals?.utilisation_pct)} of plan used` },
        ].map((tile) => (
          <Col xs={6} lg={3} key={tile.label}>
            <StatTile {...tile} />
          </Col>
        ))}
      </Row>

      <Row className="g-3">
        <Col xs={12} xl={6}>
          <div className="text-muted mb-1"
               style={{ fontSize: '0.66rem', letterSpacing: '0.04em' }}>
            ACTUAL SPEND BY COST TYPE
          </div>
          <RankedBarChart
            title=""
            bare
            data={costTypes}
            height={height}
            color="#6366f1"
            valueFormatter={fmtAmount}
            labelFormatter={fmtCompact}
            emptyText="The last sync wrote no per-cost-type rows."
          />
        </Col>
        <Col xs={12} xl={6}>
          <div className="text-muted mb-1"
               style={{ fontSize: '0.66rem', letterSpacing: '0.04em' }}>
            VARIANCE BY PROJECT — WORST OVERRUN FIRST
          </div>
          <RankedBarChart
            title=""
            bare
            data={projects}
            height={height}
            allowNegative
            color="#22c55e"
            valueFormatter={fmtAmount}
            labelFormatter={fmtCompact}
            emptyText="No project has a materialised variance."
          />
          {/* The bars carry no click handler, so the routes are listed rather
              than implied -- the same correction the ledger band needed. */}
          <div className="d-flex flex-wrap gap-2 mt-1">
            {(value?.by_project || []).slice(0, 4).map((row) => (
              <Link key={row.key} href={projectBudgetLink(row.key)}
                    className="badge bg-body-secondary text-body text-decoration-none"
                    style={{ fontSize: '0.66rem' }}>
                {row.label} · {percent(row.utilisation_pct)}
              </Link>
            ))}
          </div>
        </Col>
      </Row>

      <div className="text-muted mt-3" style={{ fontSize: '0.68rem', lineHeight: 1.5 }}>
        {value?.axis_note} {value?.basis}
      </div>
    </>
  )
}

const BudgetBand = ({ finance, widgets, companyId }) => {
  const height = useChartHeight(240, { narrow: 210, floor: 200 })
  const query = finance.budget
  const { value } = useLastGood(query.data)

  if (!widgets['finance.budget_variance']) return null

  const stale = value?.is_stale_sync
  const utilisation = value?.totals?.utilisation_pct

  return (
    <CollapsibleDashboardSection
      title="Budget vs actual"
      subtitle={value?.available
        ? `Per project and cost type, as at ${value.as_at}`
        : 'Project budgets, from the planning engine'}
      icon="solar:wallet-broken"
      iconVariant={budgetTone(utilisation)}
      storageKey="finance-budget"
      defaultOpen={false}
      headerExtra={
        <span className="d-flex align-items-center gap-2">
          {typeof utilisation === 'number' && (
            <Badge bg={`${budgetTone(utilisation)}-subtle`}
                   text={`${budgetTone(utilisation)}-emphasis`}
                   style={{ fontSize: '0.64rem' }}>
              {percent(utilisation)} of plan used
            </Badge>
          )}
          {/* Said on the closed header, not discovered after opening it: an
              old sync is the difference between a figure and a memory. */}
          {stale && (
            <Badge bg="warning-subtle" text="warning-emphasis"
                   style={{ fontSize: '0.64rem' }}>
              Last synced {value.stale_days} days ago
            </Badge>
          )}
        </span>
      }>
      <WidgetBoundary
        bare
        minHeight={height}
        status={query.status}
        error={query.error}
        onRetry={query.refetch}>
        <Body query={query} companyId={companyId} height={height} />
      </WidgetBoundary>
    </CollapsibleDashboardSection>
  )
}

export default BudgetBand
