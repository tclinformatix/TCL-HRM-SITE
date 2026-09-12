'use client'

import { useCallback, useMemo, useState } from 'react'
import { Card, CardBody, Col, Row } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { invalidateDashboard } from '@/hooks/useDashboardQuery'
import { SHARED_DROPDOWN } from '../payroll/payrollFilters'
import ApprovalBand from '../payroll/ApprovalBand'
import ComparisonBand from '../payroll/ComparisonBand'
import CostRail from '../payroll/CostRail'
import DeductionBand from '../payroll/DeductionBand'
import DisbursementBand from '../payroll/DisbursementBand'
import ExceptionsBand from '../payroll/ExceptionsBand'
import ForecastBand from '../payroll/ForecastBand'
import PayrollHeaderBar from '../payroll/PayrollHeaderBar'
import PayrollInsightPanel from '../payroll/PayrollInsightPanel'
import TrendBand from '../payroll/TrendBand'
import usePayrollData, { useWidgetMap } from '../payroll/usePayrollData'

/**
 * Payroll Analytics — what payroll costs, where it went, and what is still owed.
 *
 * An orchestrator and nothing else, in the shape `HRAnalyticsTab` established. It
 * resolves which widgets the manifest granted, owns the two period selections,
 * fetches the shared bundle and lays the bands out; every figure, chart and
 * projection is built inside the band that shows it.
 *
 * ## The order, which is the design
 *
 *   1. `PayrollHeaderBar`  — who you are, which period, what it cost, every report
 *                             you may download, where to go
 *   2. `PayrollInsightPanel` — what the figures below mean
 *   3. `CostRail`          — twelve numbers in three groups, every one a link or a
 *                             drill-down
 *   4. `DisbursementBand`  — run by run, what is still to be paid, and the screen
 *                             that pays it (only for somebody who may)
 *   5. `ApprovalBand`      — what is blocked on you, and the module's own queues
 *   6. `ComparisonBand`    — two periods, and the people who account for the
 *                             difference
 *   7. `DeductionBand`, `ExceptionsBand`, `ForecastBand`, `TrendBand`
 *
 * Disbursement and approvals hold the two positions under the rail because they
 * are what this page is opened for on a payment day. The comparison sits above the
 * deduction detail because "why is this month different" is the monthly question,
 * and the history is last because it is the reference the others are read against
 * rather than a thing to act on.
 *
 * ## The two period selections, and why they live here
 *
 * `payPeriod` is the period the whole page answers for; `comparePeriod` is what
 * the comparison band measures it against. Both are this tab's own state rather
 * than the shell's, for two reasons: no other tab has a pay period, and the list
 * of periods depends on the company chosen in the shell. They are threaded
 * explicitly into `usePayrollData` rather than hidden in a context, because they
 * change what almost every query returns.
 *
 * `payPeriod` is set in the header, beside the period's name and status, so the
 * page's subject is legible without scrolling. `comparePeriod` is set in the
 * comparison band and, additionally, by clicking a row of the history table — the
 * question "why is July more than March" should not require finding a dropdown.
 *
 * ## Permissions
 *
 * Every band renders only if the manifest named its widget. There is no permission
 * check in this file, or in any band, that could disagree with the one the server
 * already made — a widget the caller may not see is not in `tab.widgets` at all,
 * so its query never runs and its band never mounts.
 *
 * Disbursement is the case that matters. `payroll.disbursement` requires
 * `payroll-run-management:mark-as-pay`, the grant the disburse action itself
 * enforces, so a payroll analyst gets no band, no query and no button — and the
 * endpoint would refuse them anyway. `PayrollQuickLinks` is the one component here
 * that checks anything, and it checks other modules' MENU features, which the
 * manifest knows nothing about.
 *
 * ## Refreshing
 *
 * Nothing here polls. Each query asks `useDashboardQuery` to, at the interval the
 * manifest supplies for its widget, and a background refresh swaps values in place
 * rather than blanking a band — every band holds its last good answer through a
 * filter change.
 */
const PayrollTab = ({ tab, filters, queryParams, scope, user, approvals }) => {
  const widgets = useWidgetMap(tab)

  const [payPeriod, setPayPeriod] = useState('')
  const [comparePeriod, setComparePeriod] = useState('')
  const [department, setDepartment] = useState('')

  // Three parameter shapes, because three sets of questions are being asked and
  // conflating them is how a selector ends up refetching the list that populates
  // it. `queryParams` carries the shell's company/location scope in the wire's
  // vocabulary; `department` is this tab's own, for the same reason the period is.
  const scoped = useMemo(
    () => ({ ...queryParams, department: department || queryParams.department, pay_period: payPeriod }),
    [queryParams, department, payPeriod],
  )
  const history = useMemo(
    () => ({ ...queryParams, department: department || queryParams.department }),
    [queryParams, department],
  )
  const compare = useMemo(
    () => ({ ...scoped, compare_period: comparePeriod }),
    [scoped, comparePeriod],
  )

  const payroll = usePayrollData(widgets, { scoped, history, compare })

  // The filters the EXPORTS speak, in the manifest's vocabulary. `pay_period` is
  // resolved to whatever the response actually described, because "current period"
  // is an empty filter here and an explicit `pay_period_id` on every payroll
  // report — sending nothing produces a 400 on click.
  const exportFilters = useMemo(
    () => ({
      ...filters,
      department: department || filters.department,
      pay_period: payPeriod || payroll.summary.data?.period?.id || '',
    }),
    [filters, department, payPeriod, payroll.summary.data?.period?.id],
  )

  // The button, not the poll: `refresh=true` asks each provider to bypass its own
  // server-side cache and recompute. Dropping the client cache alone would
  // re-fetch the same cached answer and look like nothing happened. This is the
  // one place a hard `invalidateDashboard` is right — the reader has explicitly
  // asked for every figure to be recomputed, so showing them the stale ones while
  // it happens would answer a different question than the one they pressed.
  const refreshAll = useCallback(() => {
    invalidateDashboard('/api/dashboard/payroll/')
    Object.values(payroll).forEach((query) => query.refresh?.())
  }, [payroll])

  const anyRefreshing = Object.values(payroll).some((query) => query.isRefreshing)

  const periods = payroll.periods.data?.periods || []
  const summaryData = payroll.summary.data

  // Every provider on this tab returns `needs_company` rather than summing pay
  // periods that do not correspond, so the whole page becomes one prompt. Read
  // from the summary because it is the query that always runs.
  const needsCompany = summaryData?.needs_company

  // `{id, name}`, which is the vocabulary every searchable dropdown in the app
  // normalises through — the same shape `ScopeBar` builds for its own department
  // control, and for the same reason its comment gives.
  const departmentOptions = useMemo(() => {
    let all = scope?.departments || []
    if (filters?.company) {
      all = all.filter((row) => String(row.company_id) === String(filters.company))
    }
    if (filters?.location) {
      all = all.filter((row) => String(row.location_id) === String(filters.location))
    }
    // A `CompanyDepartment` row exists per location, so names repeat and
    // de-duplicating by name would silently pick one department's id.
    const counts = all.reduce((totals, row) => {
      totals[row.name] = (totals[row.name] || 0) + 1
      return totals
    }, {})
    const locationName = (id) =>
      (scope?.locations || []).find((row) => String(row.id) === String(id))?.name
    return all
      .map((row) => ({
        id: String(row.id),
        name: counts[row.name] > 1 && locationName(row.location_id)
          ? `${row.name} — ${locationName(row.location_id)}`
          : row.name,
      }))
      .sort((a, b) => a.name.localeCompare(b.name))
  }, [scope, filters?.company, filters?.location])

  if (needsCompany) {
    return (
      <Card className="mb-3 border-warning-subtle bg-warning-subtle">
        <CardBody className="d-flex align-items-start gap-2 py-3">
          <IconifyIcon icon="solar:buildings-3-broken"
                       className="text-warning-emphasis fs-20 flex-shrink-0" />
          <div>
            <div className="fw-semibold text-warning-emphasis" style={{ fontSize: '0.85rem' }}>
              Choose a company to see payroll
            </div>
            <div className="text-body-secondary mt-1" style={{ fontSize: '0.78rem' }}>
              {summaryData.reason}
            </div>
          </div>
        </CardBody>
      </Card>
    )
  }

  return (
    <>
      <PayrollHeaderBar
        tab={tab}
        filters={exportFilters}
        user={user}
        period={summaryData?.period}
        gross={summaryData?.totals?.gross}
        employees={summaryData?.totals?.employees}
        periods={periods}
        payPeriod={payPeriod}
        onPayPeriodChange={setPayPeriod}
        refreshing={anyRefreshing}
        onRefresh={refreshAll}
      />

      {/* The department filter, when there is more than one to choose between.
          Its own row rather than the header, because it narrows the POPULATION
          while everything in the header names the period — two different kinds of
          control, and mixing them made the header read as a settings panel. */}
      {departmentOptions.length > 1 && (
        <Card className="mb-3">
          <CardBody className="py-2">
            <div className="d-flex align-items-center gap-2 flex-wrap">
              <span className="text-muted text-nowrap" style={{ fontSize: '0.74rem' }}>
                Department
              </span>
              {/* The app's searchable dropdown, like every other filter in NEXORA
                  and like the scope bar directly above this card. It matters here:
                  a `CompanyDepartment` row exists per location, so this deployment
                  carries sixty-odd rows with names repeating fifteen times, and a
                  native select over that is unusable. */}
              <div style={{ minWidth: 200, maxWidth: 280 }}>
                <UniversalSearchableDropdown
                  {...SHARED_DROPDOWN}
                  name="department"
                  options={departmentOptions}
                  value={department}
                  placeholder="All departments"
                  emptyPlaceholder="No departments in scope"
                  onChange={(event) => setDepartment(event.target.value)}
                />
              </div>
              <span className="text-muted d-none d-md-inline" style={{ fontSize: '0.68rem' }}>
                narrows every figure on this page, and the reports that accept it
              </span>
            </div>
          </CardBody>
        </Card>
      )}

      <PayrollInsightPanel payroll={payroll} />

      <CostRail
        summary={payroll.summary}
        deductions={payroll.deductions}
        comparison={payroll.comparison}
        disbursement={payroll.disbursement}
        filters={filters}
        payPeriod={payPeriod || summaryData?.period?.id}
      />

      {/* Only for a reader holding `mark-as-pay`. The manifest withholds the
          widget from everybody else, so this is absent rather than read-only. */}
      {widgets['payroll.disbursement'] && (
        <DisbursementBand
          widget={widgets['payroll.disbursement']}
          disbursement={payroll.disbursement}
          filters={exportFilters}
        />
      )}

      <ApprovalBand
        approvals={approvals}
        filters={filters}
        summary={payroll.summary}
        period={summaryData?.period}
      />

      {widgets['payroll.comparison'] && (
        <ComparisonBand
          widget={widgets['payroll.comparison']}
          comparison={payroll.comparison}
          periods={periods}
          payPeriod={payPeriod || summaryData?.period?.id}
          comparePeriod={comparePeriod}
          onComparePeriodChange={setComparePeriod}
          filters={exportFilters}
        />
      )}

      {widgets['payroll.deductions'] && (
        <DeductionBand
          widget={widgets['payroll.deductions']}
          deductions={payroll.deductions}
          filters={filters}
          payPeriod={payPeriod}
        />
      )}

      {/* Exceptions and the forecast side by side. Both are short, neither is a
          chart, and each is a list of things to go and do rather than analysis —
          so they read as one closing band instead of two full-width rows. */}
      <Row className="g-3 mb-3">
        {widgets['payroll.exceptions'] && (
          <Col xs={12} xl={6}>
            <ExceptionsBand exceptions={payroll.exceptions} />
          </Col>
        )}
        {widgets['payroll.forecast'] && (
          <Col xs={12} xl={6}>
            <ForecastBand forecast={payroll.forecast} />
          </Col>
        )}
      </Row>

      {widgets['payroll.periods'] && (
        <TrendBand
          periods={payroll.periods}
          payPeriod={payPeriod}
          comparePeriod={comparePeriod}
          onCompare={setComparePeriod}
        />
      )}
    </>
  )
}

export default PayrollTab
