'use client'

import { useCallback, useMemo } from 'react'
import { Card, CardBody, Col, Row } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { invalidateDashboard } from '@/hooks/useDashboardQuery'
import WidgetBoundary from '../WidgetBoundary'
import useErpScope from '../useErpScope'
import FinanceHeaderBar from '../finance/FinanceHeaderBar'
import FinanceInsightPanel from '../finance/FinanceInsightPanel'
import FinanceKpiRail from '../finance/FinanceKpiRail'
import CashPositionBand, { hasCashPosition } from '../finance/CashPositionBand'
import CashflowBand from '../finance/CashflowBand'
import ProfitabilityBand from '../finance/ProfitabilityBand'
import WorkingCapitalBand from '../finance/WorkingCapitalBand'
import BudgetBand from '../finance/BudgetBand'
import RiskBand from '../finance/RiskBand'
import LedgerBand from '../finance/LedgerBand'
import { useFinanceComparison, useFinanceData, useWidgetMap } from '../finance/useFinanceData'

/**
 * Finance & Accounting, over ERP's general ledger.
 *
 * An orchestrator and nothing else. It resolves the ERP scope, translates the
 * shell's filters into the wire vocabulary once, and lays the bands out; every
 * figure, chart and projection is built inside the band that shows it. Same
 * shape as `HRAnalyticsTab`, deliberately -- this page used to be 398 lines
 * with all three of its widgets inlined, which is why it never grew a header
 * bar, an insight layer or a single comparison.
 *
 * ## The order, which is the design
 *
 *   1. `FinanceHeaderBar`     -- who you are, which book, as at when, and every
 *                                statement you may download
 *   2. `FinanceInsightPanel`  -- what the figures below mean, and where they head
 *   3. `FinanceKpiRail` + `CashPositionBand` -- fourteen numbers in four groups
 *                                on the left, and where the cash sits on the right
 *   4. `CashflowBand`         -- the period, the trend, and the forecast
 *   5. `ProfitabilityBand`    -- income against expenditure, the running result,
 *                                the projection and the margin
 *   6. `WorkingCapitalBand`   -- payables aged, receivables by party
 *   7. `RiskBand` + `LedgerBand` -- the eleven signals, and where the money
 *                                actually sits
 *   8. `BudgetBand`           -- collapsed; a different axis as at a different
 *                                date
 *
 * The insight panel sits ABOVE the numbers deliberately: a reader who opens this
 * page wants the finding, not the dataset; the charts underneath are how they
 * check it. Liquidity is the highest band because it is the only question here
 * with a deadline -- a profit figure can wait a day, a payment that bounces
 * cannot. The action centre lands between `CashflowBand` and
 * `WorkingCapitalBand` as its endpoints ship.
 *
 * ## The period is the shell's, not this tab's
 *
 * This used to draw its own "Last 3/6/12 months" select WHILE the shell drew a
 * range picker beside it, because `FINANCE.filters` contains `DATE_RANGE` --
 * two controls, and only the tab's affected the charts. The tab's is gone;
 * `queryParams` is the single source, exactly as on every other tab.
 *
 * ## Permissions
 *
 * Every band renders only if the manifest named its widget. There is no
 * permission check in this file, or in any band, that could disagree with the
 * one the server already made -- a widget the caller may not see is not in
 * `tab.widgets` at all, so its query never runs and its band never mounts. The
 * reports menu works the same way: `Widget.serialize` drops every export whose
 * `accounting-reports:export` the caller lacks before the manifest is sent, so
 * the menu is absent rather than disabled.
 */

/** A blocking state the whole tab collapses to, in the kit's warning idiom. */
const BlockingCard = ({ icon, title, children }) => (
  <Card className="border-warning-subtle bg-warning-subtle">
    <CardBody className="d-flex align-items-start gap-2">
      <IconifyIcon icon={icon} className="text-warning-emphasis fs-20 flex-shrink-0" />
      <div style={{ fontSize: '0.8rem' }}>
        <div className="fw-semibold text-warning-emphasis">{title}</div>
        <div className="text-body-secondary mt-1">{children}</div>
      </div>
    </CardBody>
  </Card>
)

const FinanceTab = ({ tab, filters, queryParams, user }) => {
  const widgets = useWidgetMap(tab)
  const erp = useErpScope()

  const { filters: erpFilters, unmapped } = useMemo(
    () => erp.translate(filters), [erp, filters],
  )

  // The wire vocabulary. Translated once here rather than in each band, because
  // the ERP company id is a UUID the shell does not know -- `useErpScope` maps
  // HRM's integer id to it through `/api/analytics/scope/`.
  const params = useMemo(() => ({
    company_id: erpFilters.company || '',
    date_from: queryParams?.date_from,
    date_to: queryParams?.date_to,
    granularity: queryParams?.granularity,
  }), [erpFilters.company, queryParams?.date_from, queryParams?.date_to,
       queryParams?.granularity])

  // The exports speak the dashboard's filter vocabulary, not the wire's: the
  // period is one control here and becomes `date_from`/`date_to` on the report
  // through the manifest's `param_map`. Passing the wire names directly would
  // put them outside the map, which is how they used to get dropped.
  const exportFilters = useMemo(() => ({
    company: erpFilters.company || '',
    date_range: { from: queryParams?.date_from, to: queryParams?.date_to },
    granularity: queryParams?.granularity,
  }), [erpFilters.company, queryParams?.date_from, queryParams?.date_to,
       queryParams?.granularity])

  const finance = useFinanceData(widgets, params)
  const comparison = useFinanceComparison(widgets, params)

  // Asked here rather than inside the band: the KPI rail's width depends on
  // whether there is a cash column beside it, and a band that renders `null`
  // after the row has already been split leaves five empty columns.
  const cashPosition = hasCashPosition(widgets)

  // The button, not the poll: `refresh=true` asks each provider to bypass its
  // own server-side cache and recompute. Dropping the client cache alone would
  // re-fetch the same cached answer and look like nothing happened.
  //
  // This is the one place a hard `invalidateDashboard` is right: the reader has
  // explicitly asked for every figure to be recomputed, so showing them the
  // stale ones while it happens would answer a different question than the one
  // they pressed the button to ask.
  const refreshAll = useCallback(() => {
    invalidateDashboard('/api/analytics/finance/')
    Object.values(finance).forEach((query) => query.refresh?.())
  }, [finance])

  const anyRefreshing = Object.values(finance).some((query) => query.isRefreshing)

  if (!erp.isReady) {
    return (
      <WidgetBoundary
        status={erp.status === 'ready' ? 'loading' : erp.status}
        error={erp.error}
        onRetry={erp.refetch}
        minHeight={220}
      />
    )
  }

  if (unmapped.includes('company')) {
    return (
      <BlockingCard
        icon="solar:link-broken-broken"
        title="This company is not known to the ERP service">
        It exists in HR but has no ERP counterpart yet, so its ledger cannot be
        resolved. This usually means the company snapshot has not synced.
      </BlockingCard>
    )
  }

  if (!params.company_id) {
    return (
      <BlockingCard
        icon="solar:buildings-3-broken"
        title="Choose a company to see its ledger">
        A chart of accounts belongs to one company; two cannot be added together.
      </BlockingCard>
    )
  }

  return (
    <>
      {/* `exportFilters`, never the shell's `filters`: those carry HRM's integer
          company id, and ERP answers a report asked for `company_id=1` with
          `400 "You do not have access to this company"`. */}
      <FinanceHeaderBar
        tab={tab}
        exportFilters={exportFilters}
        user={user}
        summary={finance.summary.data}
        period={finance.series.data?.window}
        refreshing={anyRefreshing}
        onRefresh={refreshAll}
      />

      <FinanceInsightPanel finance={finance} companyId={params.company_id} />

      {/* The numbers on the left, the cash on the right.
          The rail used to run the full width and the liquidity cards sat under
          it, which made fourteen tiles a horizontal wall and pushed the one
          question with a deadline -- will we run out of cash -- below it. Side
          by side, the rail folds to two tiles a row and the cash column gets a
          chart tall enough to read. Both collapse to one column below `xl`. */}
      <Row className="g-3 mb-3">
        <Col xs={12} xl={cashPosition ? 7 : 12}>
          <FinanceKpiRail
            finance={finance}
            comparison={comparison}
            companyId={params.company_id}
          />
        </Col>
        {cashPosition && (
          <Col xs={12} xl={5}>
            <CashPositionBand
              query={finance.cashPosition}
              companyId={params.company_id}
            />
          </Col>
        )}
      </Row>

      <CashflowBand finance={finance} widgets={widgets} exportFilters={exportFilters} />

      {widgets['finance.series'] && (
        <ProfitabilityBand
          finance={finance}
          widget={widgets['finance.series']}
          exportFilters={exportFilters}
        />
      )}

      <WorkingCapitalBand
        finance={finance}
        widgets={widgets}
        exportFilters={exportFilters}
        companyId={params.company_id}
      />

      {/* Both are "things to go and look at" rather than analysis, so they read
          as one closing band instead of two full-width rows. Mirrors the
          Payroll and HR pages' closing row. */}
      <Row className="g-3 mb-3">
        {widgets['finance.alerts'] && (
          <Col xs={12} xl={7}>
            <RiskBand
              finance={finance}
              widget={widgets['finance.alerts']}
              exportFilters={exportFilters}
              companyId={params.company_id}
            />
          </Col>
        )}
        {widgets['finance.summary'] && (
          <Col xs={12} xl={widgets['finance.alerts'] ? 5 : 12}>
            <LedgerBand finance={finance} companyId={params.company_id} />
          </Col>
        )}
      </Row>

      {/* Last and collapsed: a different axis (per project, per cost type) as
          at a different date (the last budget sync), and not every company
          runs project budgets at all. */}
      <BudgetBand finance={finance} widgets={widgets} companyId={params.company_id} />
    </>
  )
}

export default FinanceTab
