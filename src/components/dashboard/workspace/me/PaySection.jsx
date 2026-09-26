'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { Badge, Card, CardBody, Col, Form, Row, Table } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import IconActionButton from '@/components/ui/buttons/IconActionButton'
import StatTile from '@/components/dashboard/StatTile'
import GaugeCard from '@/components/dashboard/GaugeCard'
import RateBar from '@/components/dashboard/RateBar'
import { fmtAmount, useChartHeight } from '@/components/dashboard/dashboardHelpers'
import useDashboardQuery from '@/hooks/useDashboardQuery'
import { openPdfPreview } from '@/utils/openPdfPreview'
import { showToast } from '@/utils/toast'
import WidgetBoundary from '../WidgetBoundary'
import { safeHref } from '@/utils/safeNavigation'

/**
 * My pay — what this period is on course to be worth, and what comes off it.
 *
 * The estimate is priced by the same functions the real payroll run uses, so it
 * cannot quietly disagree with the payslip about how much a half day costs. What
 * it does not include is stated on the card, not buried: tax, statutory
 * deductions, allowances and bonuses are all absent, and a figure labelled "your
 * pay" that silently omits tax would be worse than showing nothing.
 *
 * Each attendance deduction shows the rule's own `explanation` and `formula`.
 * Those strings come from the pricing engine, which means an employee can see
 * *why* a deduction exists and check the arithmetic — the single most common
 * reason anyone opens their payslip and then raises a ticket.
 */

const EXPORT_PATH = '/api/service_payroll/payroll-runs/export-my-payroll-doc/'

const EXCLUDES_LABEL = {
  tax: 'tax',
  statutory_deductions: 'statutory deductions',
  allowances: 'allowances',
  bonuses: 'bonuses',
}

const RecoveryRow = ({ row }) => (
  <div className="d-flex align-items-center gap-3 px-3 py-2 border-top">
    <IconifyIcon
      icon={row.kind === 'loan' ? 'solar:hand-money-broken' : 'solar:banknote-2-broken'}
      className={`fs-18 flex-shrink-0 text-${row.kind === 'loan' ? 'warning' : 'info'}`}
    />
    <div className="min-w-0 flex-grow-1">
      <div className="fw-semibold text-truncate" style={{ fontSize: '0.8rem' }}>
        {row.description}
      </div>
      <div className="text-muted" style={{ fontSize: '0.7rem' }}>
        {row.remaining_balance !== null && row.remaining_balance !== undefined
          ? `${fmtAmount(row.remaining_balance)} outstanding`
          : row.kind === 'loan' ? 'Loan recovery' : 'Advance recovery'}
      </div>
    </div>
    <span className="fw-bold text-danger flex-shrink-0" style={{ fontSize: '0.85rem' }}>
      −{fmtAmount(row.amount)}
    </span>
    <IconActionButton
      as={Link}
      href={safeHref(row.deep_link)}
      icon="solar:arrow-right-up-broken"
      variant="soft-secondary"
      label={row.kind === 'loan' ? 'Open this loan' : 'Open this advance'}
      className="flex-shrink-0"
    />
  </div>
)

/**
 * The statement download, and the period it is for.
 *
 * `export-my-payroll-doc/` resolves the employee from `request.user` and takes
 * no employee parameter, so it can only ever fetch your own -- which is why an
 * ordinary employee is allowed to call it at all.
 *
 * ## Why there is a picker
 *
 * This used to read its period straight off `me.pay_forecast`, which resolves
 * to the period containing today: the one still being worked. A payroll run for
 * that period does not exist yet, so the endpoint answered "No payroll records
 * found" on every single click, and last month's statement -- the one people
 * actually want -- could not be reached at all.
 *
 * `me.payslips` lists the periods the caller genuinely has a record for, so
 * every option in the select downloads something. The picker cannot ask for a
 * statement that was never produced.
 *
 * PDF only. A payslip is a personal document, not a dataset; the Excel option
 * that used to sit beside it is gone from both ends.
 */
const useStatements = (exportWidget) => {
  const query = useDashboardQuery({
    endpoint: '/api/dashboard/me/payslips/',
    enabled: Boolean(exportWidget),
    refreshOnFocus: true,
  })

  const periods = useMemo(() => query.data?.periods || [], [query.data])
  const [chosen, setChosen] = useState('')

  // Newest first from the provider, so the default is the most recent statement
  // -- and it only seeds once, so a reader who picks an older period does not
  // get moved off it by a background refresh.
  useEffect(() => {
    if (!chosen && periods.length) setChosen(String(periods[0].pay_period_id))
  }, [periods, chosen])

  const selected = periods.find((row) => String(row.pay_period_id) === chosen) || null

  const download = () => {
    if (!selected) return
    try {
      openPdfPreview({
        path: EXPORT_PATH,
        query: { pay_period_id: selected.pay_period_id, file_format: 'pdf' },
      })
    } catch (error) {
      showToast(error?.message || 'The download could not be started.', 'danger')
    }
  }

  return {
    periods,
    chosen,
    setChosen,
    selected,
    download,
    isLoading: query.isLoading,
  }
}

const PaySection = ({ widget, exportWidget, lastPay }) => {
  const { data, status, error, isRefreshing, refetch } = useDashboardQuery({
    endpoint: widget?.endpoint || '/api/dashboard/me/pay-forecast/',
    refreshSeconds: widget?.refresh_seconds || 300,
    refreshOnFocus: true,
  })

  const statements = useStatements(exportWidget)
  const gaugeHeight = useChartHeight(200, { narrow: 168 })

  const deductions = useMemo(() => data?.attendance_deductions || [], [data])
  const recoveries = data?.upcoming_recoveries
  const period = data?.pay_period

  const breakdown = useMemo(() => {
    if (!data?.has_forecast) return []
    return [
      { key: 'net', label: 'Estimated pay', value: Math.max(data.projected_before_tax, 0), color: '#10b981' },
      { key: 'attendance', label: 'Attendance', value: data.attendance_deduction_total, color: '#f59e0b' },
      { key: 'loans', label: 'Loans', value: recoveries?.loan_total || 0, color: '#ef4444' },
      { key: 'advances', label: 'Advances', value: recoveries?.advance_total || 0, color: '#8b5cf6' },
    ]
  }, [data, recoveries])

  const excludes = (data?.excludes || []).map((key) => EXCLUDES_LABEL[key] || key)

  return (
    <Card className="mb-3">
      <CardBody className="p-0">
        <div className="d-flex align-items-center justify-content-between gap-2 px-3 py-2 border-bottom flex-wrap">
          <div className="d-flex align-items-center gap-2 min-w-0">
            <IconifyIcon icon="solar:wallet-money-bold" className="text-success fs-20" />
            <span className="fw-semibold" style={{ fontSize: '0.92rem' }}>My pay</span>
            {period?.name && (
              <Badge bg="secondary-subtle" text="secondary-emphasis" style={{ fontSize: '0.66rem' }}>
                {period.name}
              </Badge>
            )}
            {isRefreshing && (
              <span className="spinner-border spinner-border-sm text-muted"
                    style={{ width: 12, height: 12 }} />
            )}
          </div>

          {exportWidget && (
            // The select and its button read as one control, and wrap together
            // rather than leaving a lone icon stranded on its own line.
            <div className="d-flex align-items-center gap-2 flex-shrink-0"
                 style={{ minWidth: 0, maxWidth: '100%' }}>
              <span className="text-muted d-none d-sm-inline" style={{ fontSize: '0.72rem' }}>
                Statement
              </span>
              {statements.periods.length > 0 ? (
                <>
                  <Form.Select
                    size="sm"
                    value={statements.chosen}
                    aria-label="Pay period to download"
                    onChange={(event) => statements.setChosen(event.target.value)}
                    style={{ fontSize: '0.75rem', maxWidth: 240, minWidth: 0 }}>
                    {statements.periods.map((row) => (
                      <option key={row.pay_period_id} value={row.pay_period_id}>
                        {row.period_name}
                        {/* Short enough to survive the closed select's width;
                            the period name is the part that must not truncate. */}
                        {row.is_paid ? '' : ' · unpaid'}
                      </option>
                    ))}
                  </Form.Select>
                  <IconActionButton
                    icon="solar:file-text-broken"
                    variant="soft-success"
                    label="Download this statement"
                    hint={statements.selected
                      ? `${statements.selected.period_name} · PDF`
                      : 'PDF'}
                    disabled={!statements.selected}
                    onClick={statements.download}
                  />
                </>
              ) : (
                <span className="text-muted" style={{ fontSize: '0.72rem' }}>
                  {statements.isLoading ? 'Loading periods…' : 'No statements yet'}
                </span>
              )}
            </div>
          )}
        </div>

        <div className="p-3">
          <WidgetBoundary bare minHeight={220} status={status} error={error} onRetry={refetch}>
            <>
              {data && !data.has_forecast ? (
                <div className="d-flex align-items-start gap-2 px-3 py-3 rounded-3 bg-secondary-subtle text-body-secondary">
                  <IconifyIcon icon="solar:info-circle-bold" className="fs-18 mt-1 flex-shrink-0" />
                  <div style={{ fontSize: '0.8rem' }}>{data.reason}</div>
                </div>
              ) : (
                <>
                  <Row className="g-2 mb-3">
                    <Col xs={12} md={5} xl={4}>
                      <GaugeCard
                        label="Estimated this period"
                        value={data?.gross
                          ? (data.projected_before_tax / data.gross) * 100
                          : null}
                        display={fmtAmount(data?.projected_before_tax ?? 0)}
                        caption={`of ${fmtAmount(data?.gross ?? 0)} gross`}
                        color="#10b981"
                        icon="solar:wallet-money-broken"
                        height={gaugeHeight}
                        footer={
                          <div className="text-center text-muted" style={{ fontSize: '0.64rem' }}>
                            before {excludes.join(', ')}
                          </div>
                        }
                      />
                    </Col>
                    <Col xs={12} md={7} xl={8}>
                      <Row className="g-2">
                        <Col xs={6} md={6} xl={3}>
                          <StatTile
                            label="Daily wage"
                            value={fmtAmount(data?.daily_wage ?? 0)}
                            sub="what a day is worth"
                            icon="solar:banknote-broken"
                            variant="primary"
                            compact
                          />
                        </Col>
                        <Col xs={6} md={6} xl={3}>
                          <StatTile
                            label="Attendance impact"
                            value={`−${fmtAmount(data?.attendance_deduction_total ?? 0)}`}
                            sub={`${deductions.length} rule${deductions.length === 1 ? '' : 's'} applied`}
                            icon="solar:clock-circle-broken"
                            variant="warning"
                            compact
                          />
                        </Col>
                        <Col xs={6} md={6} xl={3}>
                          <StatTile
                            label="Recoveries"
                            value={`−${fmtAmount(recoveries?.total ?? 0)}`}
                            sub={`${(recoveries?.loans?.length || 0) + (recoveries?.advances?.length || 0)} item(s)`}
                            icon="solar:hand-money-broken"
                            variant="danger"
                            compact
                          />
                        </Col>
                        <Col xs={6} md={6} xl={3}>
                          <StatTile
                            label="Last paid"
                            value={lastPay?.has_record ? fmtAmount(lastPay.net_salary) : '—'}
                            sub={lastPay?.has_record
                              ? `${lastPay.pay_period || 'Paid'} · ${lastPay.payment_date}`
                              : 'nothing paid yet'}
                            icon="solar:check-circle-broken"
                            variant="success"
                            compact
                          />
                        </Col>
                        <Col xs={12}>
                          <RateBar
                            title="Where the gross goes"
                            icon="solar:chart-square-broken"
                            totalLabel="Gross"
                            valueFormatter={fmtAmount}
                            segments={breakdown}
                            emptyText="Nothing to break down yet."
                          />
                        </Col>
                      </Row>
                    </Col>
                  </Row>

                  <Row className="g-3">
                    <Col xs={12} xl={7}>
                      <Card className="border shadow-none rounded-4 h-100 mb-0">
                        <CardBody className="p-0">
                          <div className="px-3 py-2 border-bottom d-flex align-items-center gap-2">
                            <IconifyIcon icon="solar:clipboard-list-broken" className="text-warning fs-16" />
                            <span className="fw-semibold" style={{ fontSize: '0.84rem' }}>
                              How your attendance priced out
                            </span>
                          </div>
                          {deductions.length === 0 ? (
                            <div className="px-3 py-4 text-center text-muted" style={{ fontSize: '0.78rem' }}>
                              No attendance deductions this period. Nothing in your
                              attendance has cost you anything.
                            </div>
                          ) : (
                            <div className="table-responsive">
                              <Table size="sm" className="mb-0 align-middle">
                                <thead className="table-light">
                                  <tr style={{ fontSize: '0.7rem' }}>
                                    <th>Deduction</th>
                                    <th>Why</th>
                                    <th className="text-end">Amount</th>
                                  </tr>
                                </thead>
                                <tbody style={{ fontSize: '0.75rem' }}>
                                  {deductions.map((item, index) => (
                                    <tr key={`${item.calculation_type}-${index}`}>
                                      <td className="fw-semibold text-nowrap">{item.description}</td>
                                      <td className="text-muted" style={{ maxWidth: 340 }}>
                                        {item.explanation}
                                        {item.formula && (
                                          <div className="font-monospace text-body-tertiary mt-1"
                                               style={{ fontSize: '0.68rem' }}>
                                            {item.formula}
                                          </div>
                                        )}
                                      </td>
                                      <td className="text-end text-danger fw-semibold text-nowrap">
                                        −{fmtAmount(item.amount)}
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </Table>
                            </div>
                          )}
                        </CardBody>
                      </Card>
                    </Col>

                    <Col xs={12} xl={5}>
                      <Card className="border shadow-none rounded-4 h-100 mb-0">
                        <CardBody className="p-0">
                          <div className="px-3 py-2 border-bottom d-flex align-items-center gap-2">
                            <IconifyIcon icon="solar:card-recive-broken" className="text-danger fs-16" />
                            <span className="fw-semibold" style={{ fontSize: '0.84rem' }}>
                              Coming off this run
                            </span>
                            {recoveries?.total > 0 && (
                              <Badge bg="danger-subtle" text="danger-emphasis" style={{ fontSize: '0.64rem' }}>
                                {fmtAmount(recoveries.total)}
                              </Badge>
                            )}
                          </div>
                          {!(recoveries?.loans?.length || recoveries?.advances?.length) ? (
                            <div className="px-3 py-4 text-center text-muted" style={{ fontSize: '0.78rem' }}>
                              Nothing is being recovered from this run.
                            </div>
                          ) : (
                            <>
                              {(recoveries.loans || []).map((row, index) => (
                                <RecoveryRow key={`loan-${row.record_id || index}`} row={row} />
                              ))}
                              {(recoveries.advances || []).map((row, index) => (
                                <RecoveryRow key={`advance-${row.record_id || index}`} row={row} />
                              ))}
                            </>
                          )}
                        </CardBody>
                      </Card>
                    </Col>
                  </Row>

                  {data?.disclaimer && (
                    <div className="d-flex align-items-start gap-2 px-3 py-2 mt-3 rounded-3 bg-secondary-subtle text-body-secondary">
                      <IconifyIcon icon="solar:info-circle-bold" className="fs-16 mt-1 flex-shrink-0" />
                      <div style={{ fontSize: '0.74rem' }}>{data.disclaimer}</div>
                    </div>
                  )}
                </>
              )}
            </>
          </WidgetBoundary>
        </div>
      </CardBody>
    </Card>
  )
}

export default PaySection
