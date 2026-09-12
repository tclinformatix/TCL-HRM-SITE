'use client'

import { Badge, Card, CardBody, Table } from 'react-bootstrap'
import TrendChart from '@/components/dashboard/TrendChart'
import { fmtInt, useLastGood } from '@/components/dashboard/dashboardHelpers'
import WidgetBoundary from '../WidgetBoundary'
import { money, percent, rateVariant } from './payrollAnalytics'

/**
 * Twelve periods of cost, as a trend and as a table.
 *
 * One endpoint feeds both, because it is one question and one answer — the chart
 * and the table showing different numbers for the same month is a failure mode
 * worth designing out, and two endpoints is how it happens.
 *
 * Newest first in the table, oldest first in the chart: a trend reads forwards, a
 * list reads most-recent-first.
 *
 * ## Clicking a row sets the comparison
 *
 * The band this replaces was inert — twelve months of history a reader could look
 * at and do nothing with. A row here sets the comparison period above, so "why is
 * July more than March" is two clicks rather than a spreadsheet. The row for the
 * period the page is already showing is marked and does not re-select, because
 * comparing a period against itself produces a table of zeroes.
 */
const TrendBand = ({ periods, payPeriod, comparePeriod, onCompare }) => {
  const { value: data } = useLastGood(periods.data)

  const rows = data?.periods || []
  const categories = rows.map((row) => row.name)

  const isCurrent = (row) =>
    String(row.id) === String(payPeriod) || (!payPeriod && row.is_selected)

  return (
    <Card className="mb-3">
      <CardBody>
        <WidgetBoundary
          bare
          minHeight={260}
          status={periods.status === 'loading' && data ? 'ready' : periods.status}
          error={periods.error}
          onRetry={periods.refetch}
          isEmpty={periods.status === 'ready' && Boolean(data) && !rows.length}
          emptyMessage="No payroll history"
          emptyHint="A trend appears once this company has run payroll for a period.">
          <>
            <TrendChart
              title="Cost over time"
              icon="solar:chart-2-broken"
              categories={categories}
              series={[
                { name: 'Gross', data: rows.map((row) => Number(row.gross)), color: '#6366f1' },
                { name: 'Net paid out', data: rows.map((row) => Number(row.paid_amount)), color: '#22c55e' },
              ]}
              height={260}
              maxXLabels={6}
            />
            <div className="text-muted mt-2 mb-2" style={{ fontSize: '0.7rem' }}>
              {data?.basis} Click a row to compare it against the period this page is
              showing.
            </div>

            <div className="table-responsive">
              <Table size="sm" hover className="mb-0 align-middle" style={{ fontSize: '0.78rem' }}>
                <thead>
                  <tr className="text-muted">
                    <th>Period</th>
                    <th className="text-end">People</th>
                    <th className="text-end">Gross</th>
                    {/* The two columns dropped first on a narrow screen. Gross,
                        net and the disbursement rate are what the table is read
                        for; deductions and headcount are the detail. */}
                    <th className="text-end d-none d-md-table-cell">Deductions</th>
                    <th className="text-end">Net</th>
                    <th className="text-end">Disbursed</th>
                    <th className="d-none d-lg-table-cell">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {[...rows].reverse().map((row) => {
                    const current = isCurrent(row)
                    const comparing = String(row.id) === String(comparePeriod)
                    return (
                      <tr
                        key={row.id}
                        role={current ? undefined : 'button'}
                        onClick={current ? undefined : () => onCompare(String(row.id))}
                        title={current
                          ? 'This is the period the page is showing'
                          : `Compare ${row.name} against the current selection`}
                        className={current ? 'table-active' : comparing ? 'table-primary' : undefined}>
                        <td className="fw-semibold">
                          {row.name}
                          {current && (
                            <Badge bg="secondary-subtle" text="secondary-emphasis"
                                   className="ms-1" style={{ fontSize: '0.58rem' }}>
                              showing
                            </Badge>
                          )}
                          {comparing && (
                            <Badge bg="primary-subtle" text="primary-emphasis"
                                   className="ms-1" style={{ fontSize: '0.58rem' }}>
                              comparing
                            </Badge>
                          )}
                        </td>
                        <td className="text-end">{fmtInt(row.employees)}</td>
                        <td className="text-end font-monospace">{money(row.gross)}</td>
                        <td className="text-end font-monospace text-warning-emphasis d-none d-md-table-cell">
                          {money(row.deductions)}
                        </td>
                        <td className="text-end font-monospace">{money(row.net)}</td>
                        <td className={`text-end text-${rateVariant(row.disbursement_rate)}-emphasis fw-semibold`}>
                          {percent(row.disbursement_rate)}
                        </td>
                        <td className="d-none d-lg-table-cell">
                          <Badge bg={`${row.status_variant}-subtle`}
                                 text={`${row.status_variant}-emphasis`}
                                 style={{ fontSize: '0.62rem' }}>
                            {row.status}
                          </Badge>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </Table>
            </div>
          </>
        </WidgetBoundary>
      </CardBody>
    </Card>
  )
}

export default TrendBand
