'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { Badge, Card, CardBody, Col, Row, Table } from 'react-bootstrap'
import GlobalDropdown from '@/components/form/GlobalDropdown'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import IconActionButton from '@/components/ui/buttons/IconActionButton'
import StatTile from '@/components/dashboard/StatTile'
import GaugeCard from '@/components/dashboard/GaugeCard'
import RateBar from '@/components/dashboard/RateBar'
import { fmtAmount, useChartHeight } from '@/components/dashboard/dashboardHelpers'
import { FEATURE_KEYS, useFeaturePermissions } from '@/core'
import useDashboardQuery from '@/hooks/useDashboardQuery'
import { openPdfPreview } from '@/utils/openPdfPreview'
import { showToast } from '@/utils/toast'
import WidgetBoundary from '../WidgetBoundary'
import { safeHref } from '@/utils/safeNavigation'
import { AssumptionChips } from '@/components/payroll/advance/AdvanceHeadroomPanel'
import PayPeriodTimeline, { PERIOD_STATE } from './PayPeriodTimeline'
import PayStatementHero from './PayStatementHero'

/**
 * My pay — what this period is on course to be worth, and what comes off it.
 *
 * The forecast is the payroll calculation itself, run for the caller and rolled
 * back: net pay after attendance, regular deductions (mess fooding included), tax
 * and loan/advance recoveries. What it had to assume — pending leave counted as
 * approved, the rest of the period worked, a mess bill not finalized yet — is
 * listed on the card as chips, so the figure never claims more than it knows.
 * An older response without `net` (the attendance-only estimate) still renders.
 *
 * Any started period can be opened from the timeline above the card. Once a
 * period's payroll is approved or paid the response is the payslip itself
 * (`mode: 'ACTUAL'`, same keys), and the gauge gives way to a stamped receipt
 * of what was paid -- a paid month is a fact to show, not "nothing to forecast".
 *
 * Each attendance deduction shows the rule's own `explanation` and `formula`.
 * Those strings come from the pricing engine, which means an employee can see
 * *why* a deduction exists and check the arithmetic — the single most common
 * reason anyone opens their payslip and then raises a ticket.
 */

const EXPORT_PATH = '/api/service_payroll/payroll-runs/export-my-payroll-doc/'

const VIEW_ONLY = ['view']

const EXCLUDES_LABEL = {
  tax: 'tax',
  statutory_deductions: 'statutory deductions',
  allowances: 'allowances',
  bonuses: 'bonuses',
}

/** "−1,200.00", or a plain "0.00" when nothing came off — never "−0.00". */
const minus = (value) => (Number(value) > 0 ? `−${fmtAmount(value)}` : fmtAmount(0))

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

  // The payslip for whichever period the card is showing, when one exists.
  const downloadFor = (payPeriodId) => {
    const row = periods.find((item) => String(item.pay_period_id) === String(payPeriodId))
    if (!row) return null
    return () => {
      try {
        openPdfPreview({
          path: EXPORT_PATH,
          query: { pay_period_id: row.pay_period_id, file_format: 'pdf' },
        })
      } catch (error) {
        showToast(error?.message || 'The download could not be started.', 'danger')
      }
    }
  }

  return {
    periods,
    downloadFor,
    chosen,
    setChosen,
    selected,
    download,
    isLoading: query.isLoading,
  }
}

const PaySection = ({ widget, exportWidget, lastPay }) => {
  // null: the server's choice, the period being worked today.
  const [periodId, setPeriodId] = useState(null)
  const { data, status, error, isRefreshing, refetch } = useDashboardQuery({
    endpoint: widget?.endpoint || '/api/dashboard/me/pay-forecast/',
    params: { pay_period_id: periodId },
    refreshSeconds: widget?.refresh_seconds || 300,
    refreshOnFocus: true,
  })

  // The timeline outlives the request for the next period, so it does not blink away
  // while that one loads.
  const [timeline, setTimeline] = useState([])
  useEffect(() => {
    if (data?.periods) setTimeline(data.periods)
  }, [data])
  const selectedPeriodId = periodId ?? timeline.find((row) => row.is_selected)?.id ?? data?.pay_period?.id
  const actual = data?.mode === 'ACTUAL'
  const stateMeta = actual ? PERIOD_STATE[data?.statement?.state] : null

  const statements = useStatements(exportWidget)
  const { can: payrollCan } = useFeaturePermissions(FEATURE_KEYS.MY_PAYROLL, VIEW_ONLY)
  const gaugeHeight = useChartHeight(200, { narrow: 168 })

  const deductions = useMemo(() => data?.attendance_deductions || [], [data])
  const recoveries = data?.upcoming_recoveries
  const period = data?.pay_period

  const projected = data?.has_forecast && data?.net !== undefined && data?.net !== null
  const regularRows = useMemo(
    () => (data?.deductions || []).filter((row) => row.family === 'regular_deductions'),
    [data],
  )
  const messEstimated = regularRows.some((row) => row.estimated)

  const breakdown = useMemo(() => {
    if (!data?.has_forecast) return []
    if (projected) {
      return [
        { key: 'net', label: 'Net pay', value: Math.max(data.net, 0), color: '#10b981' },
        { key: 'attendance', label: 'Attendance', value: data.attendance_deduction_total, color: '#f59e0b' },
        { key: 'regular', label: 'Deductions', value: data.regular_deduction_total || 0, color: '#0ea5e9' },
        { key: 'tax', label: 'Tax', value: data.tax?.paid || 0, color: '#64748b' },
        { key: 'loans', label: 'Loans', value: recoveries?.loan_total || 0, color: '#ef4444' },
        { key: 'advances', label: 'Advances', value: recoveries?.advance_total || 0, color: '#8b5cf6' },
        { key: 'arrears', label: 'Arrears', value: data.arrears_total || 0, color: '#a855f7' },
      ].filter((segment) => segment.key === 'net' || segment.value > 0)
    }
    return [
      { key: 'net', label: 'Estimated pay', value: Math.max(data.projected_before_tax, 0), color: '#10b981' },
      { key: 'attendance', label: 'Attendance', value: data.attendance_deduction_total, color: '#f59e0b' },
      { key: 'loans', label: 'Loans', value: recoveries?.loan_total || 0, color: '#ef4444' },
      { key: 'advances', label: 'Advances', value: recoveries?.advance_total || 0, color: '#8b5cf6' },
    ]
  }, [data, recoveries, projected])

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
            {data?.has_forecast && (
              <Badge bg={`${stateMeta?.variant || 'primary'}-subtle`}
                     text={`${stateMeta?.variant || 'primary'}-emphasis`}
                     style={{ fontSize: '0.62rem' }}>
                {actual ? stateMeta?.label : 'Forecast'}
              </Badge>
            )}
            {isRefreshing && (
              <span className="spinner-border spinner-border-sm text-muted"
                    style={{ width: 12, height: 12 }} />
            )}
            {payrollCan?.view && (
              <Link href="/salary/my-payroll" className="fw-semibold text-nowrap" style={{ fontSize: '0.75rem' }}>
                All payslips
              </Link>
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
                  <div style={{ minWidth: 170, maxWidth: 240 }}>
                    <GlobalDropdown
                      options={statements.periods.map((row) => ({
                        value: String(row.pay_period_id),
                        label: `${row.period_name}${row.is_paid ? '' : ' · unpaid'}`,
                      }))}
                      value={statements.chosen ? String(statements.chosen) : null}
                      aria-label="Pay period to download"
                      onChange={(val) => val && statements.setChosen(val)}
                      showLabel={false}
                      isClearable={false}
                      searchable={false}
                      size="sm"
                    />
                  </div>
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

        <PayPeriodTimeline
          periods={timeline}
          selectedId={selectedPeriodId}
          onSelect={(id) => setPeriodId(id)}
          busy={status === 'loading'}
        />

        <div className="p-3">
          <WidgetBoundary bare minHeight={220} status={status} error={error} onRetry={refetch}>
            <>
              {data && !data.has_forecast && data.scenario === 'EARLY_PAYOUT' ? (
                // The salary is already approved: nothing left to forecast, but the
                // money can be had before payday. Shown as a route, not a dead end.
                <div className="d-flex flex-wrap align-items-center gap-3 px-3 py-3 rounded-3 border"
                     style={{ background: 'var(--bs-warning-bg-subtle)', borderColor: 'var(--bs-warning-border-subtle)' }}>
                  <IconifyIcon icon="solar:card-send-bold-duotone" className="fs-32 text-warning flex-shrink-0" />
                  <div className="flex-grow-1" style={{ minWidth: 200 }}>
                    <div className="fw-semibold">Your {period?.name} salary is approved</div>
                    <div className="text-muted" style={{ fontSize: '0.78rem' }}>
                      It is calculated and waiting for payday. You can request it as an early payout.
                    </div>
                  </div>
                  {data.net != null && (
                    <div className="text-end">
                      <div className="text-muted text-uppercase fw-semibold" style={{ fontSize: '0.62rem', letterSpacing: '0.05em' }}>Net pay</div>
                      <div className="fw-bold font-monospace fs-20 text-warning">{fmtAmount(data.net)}</div>
                    </div>
                  )}
                  {data.early_payout_link && (
                    <Link href={safeHref(data.early_payout_link)}
                          className="btn btn-sm btn-warning d-inline-flex align-items-center gap-1">
                      <IconifyIcon icon="solar:card-send-broken" /> Get it early
                    </Link>
                  )}
                </div>
              ) : data && !data.has_forecast ? (
                <div className="d-flex align-items-start gap-2 px-3 py-3 rounded-3 bg-secondary-subtle text-body-secondary">
                  <IconifyIcon icon={data.scenario === 'BLOCKED' ? 'solar:lock-keyhole-bold' : 'solar:info-circle-bold'}
                               className="fs-18 mt-1 flex-shrink-0" />
                  <div style={{ fontSize: '0.8rem' }}>{data.reason}</div>
                </div>
              ) : (
                <>
                  {projected && (data.assumptions?.length > 0 || data.warnings?.length > 0) && (
                    <AssumptionChips items={[...(data.assumptions || []), ...(data.warnings || [])]}
                                     className="mb-3" />
                  )}
                  <Row className="g-2 mb-3">
                    <Col xs={12} md={5} xl={4}>
                      {actual ? (
                        <PayStatementHero
                          data={data}
                          onDownload={exportWidget ? statements.downloadFor(data.pay_period?.id) : null}
                        />
                      ) : projected ? (
                        <GaugeCard
                          label="Projected net pay"
                          value={data.gross_pay ? (data.net / data.gross_pay) * 100 : null}
                          display={fmtAmount(data.net)}
                          caption={`of ${fmtAmount(data.gross_pay)} gross pay`}
                          color="#10b981"
                          icon="solar:wallet-money-broken"
                          height={gaugeHeight}
                          footer={
                            <div className="text-center text-muted" style={{ fontSize: '0.64rem' }}>
                              {excludes.length
                                ? `estimate · before ${excludes.join(', ')}`
                                : 'estimate · after tax & deductions'}
                            </div>
                          }
                        />
                      ) : (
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
                      )}
                    </Col>
                    <Col xs={12} md={7} xl={8}>
                      <Row className="g-2">
                        {projected ? (
                          <>
                            <Col xs={6} md={6} xl={3}>
                              <StatTile
                                label="Deductions"
                                value={minus(data.regular_deduction_total)}
                                sub={messEstimated ? 'mess fooding estimated' : `${regularRows.length} item(s)`}
                                icon="solar:bill-list-broken"
                                variant="info"
                                compact
                              />
                            </Col>
                            <Col xs={6} md={6} xl={3}>
                              <StatTile
                                label="Tax"
                                value={data.tax?.unavailable ? '—' : minus(data.tax?.paid)}
                                sub={data.tax?.unavailable ? 'could not be calculated' : actual ? 'deducted' : 'this period'}
                                icon="solar:document-text-broken"
                                variant="secondary"
                                compact
                              />
                            </Col>
                          </>
                        ) : (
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
                        )}
                        <Col xs={6} md={6} xl={projected ? 2 : 3}>
                          <StatTile
                            label={projected ? 'Attendance' : 'Attendance impact'}
                            value={minus(data?.attendance_deduction_total)}
                            sub={`${deductions.length} rule${deductions.length === 1 ? '' : 's'} applied`}
                            icon="solar:clock-circle-broken"
                            variant="warning"
                            compact
                          />
                        </Col>
                        <Col xs={6} md={6} xl={projected ? 2 : 3}>
                          <StatTile
                            label="Recoveries"
                            value={minus(recoveries?.total)}
                            sub={`${(recoveries?.loans?.length || 0) + (recoveries?.advances?.length || 0)} item(s)`}
                            icon="solar:hand-money-broken"
                            variant="danger"
                            compact
                          />
                        </Col>
                        <Col xs={projected ? 12 : 6} md={projected ? 12 : 6} xl={projected ? 2 : 3}>
                          {actual ? (
                          <StatTile
                            label="Days paid"
                            value={data.day_counts?.working_days != null
                              ? `${Math.max(0, data.day_counts.working_days - (data.day_counts.unpaid_days || 0))}/${data.day_counts.working_days}`
                              : '—'}
                            sub={data.day_counts?.absent ? `${data.day_counts.absent} absent` : 'working days'}
                            icon="solar:calendar-mark-broken"
                            variant="success"
                            compact
                          />
                          ) : (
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
                          )}
                        </Col>
                        <Col xs={12}>
                          <RateBar
                            title={actual ? 'Where the gross pay went' : projected ? 'Where the gross pay goes' : 'Where the gross goes'}
                            icon="solar:chart-square-broken"
                            totalLabel={projected ? 'Gross pay' : 'Gross'}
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
                            {projected && (
                              <Badge bg="primary-subtle" text="primary-emphasis" className="ms-auto"
                                     style={{ fontSize: '0.64rem' }} title="What one day of your salary is worth">
                                {fmtAmount(data.daily_wage)} / day
                              </Badge>
                            )}
                          </div>
                          {deductions.length === 0 ? (
                            <div className="px-3 py-4 text-center text-muted" style={{ fontSize: '0.78rem' }}>
                              No attendance deductions this period. Nothing in your
                              attendance {actual ? 'cost' : 'has cost'} you anything.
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
                              {actual ? 'Recovered in this run' : 'Coming off this run'}
                            </span>
                            {recoveries?.total > 0 && (
                              <Badge bg="danger-subtle" text="danger-emphasis" style={{ fontSize: '0.64rem' }}>
                                {fmtAmount(recoveries.total)}
                              </Badge>
                            )}
                          </div>
                          {!(recoveries?.loans?.length || recoveries?.advances?.length) ? (
                            <div className="px-3 py-4 text-center text-muted" style={{ fontSize: '0.78rem' }}>
                              {actual ? 'Nothing was recovered from this run.' : 'Nothing is being recovered from this run.'}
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
