'use client'

import { useMemo } from 'react'
import Link from 'next/link'
import { Badge, Card, CardBody, Col, Dropdown, Row, Table } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import AppButton from '@/components/ui/AppButton'
import RateBar from '@/components/dashboard/RateBar'
import StatTile from '@/components/dashboard/StatTile'
import { fmtInt, useLastGood } from '@/components/dashboard/dashboardHelpers'
import { FORMAT_ICON, FORMAT_LABEL, useReportDownload } from '../reportDownload'
import WidgetBoundary from '../WidgetBoundary'
import { RUN_PAGE, runLink } from './payrollLinks'
import { amount, compact, money, percent, rateVariant } from './payrollAnalytics'

/**
 * Which runs still have money to move, and the screen that moves it.
 *
 * ## This band renders only for somebody who can disburse
 *
 * `payroll.disbursement` requires `payroll-run-management:mark-as-pay` — the exact
 * grant `PayrollRunViewSet.mark_as_paid` enforces. A payroll ANALYST holding
 * `payroll-reports:view` never receives the widget in the manifest, so the query
 * never runs, this band never mounts, and the endpoint would 403 them anyway. That
 * is three independent layers agreeing, and the parent tab makes no check of its
 * own that could disagree with them.
 *
 * The narrower gate is deliberate rather than incidental. This is a work queue: it
 * lists runs with outstanding salaries and links to the page that pays them.
 * Showing it read-only to somebody who cannot act would teach them a capability
 * exists, name it, and then withhold it. The disbursement RATE is not withheld —
 * it is on the period summary, which every payroll viewer holds — so an analyst
 * still knows how much of the period has been paid. What they do not get is the
 * queue and the button.
 *
 * ## The per-run report buttons
 *
 * The payroll register takes a `payroll_run_id`, which is not a dashboard filter
 * and so cannot arrive through `param_map`. It arrives from the row instead, which
 * is the only place it honestly exists. Permission is unchanged and still the
 * report's own: the export is absent from the manifest entirely for anybody
 * without `payroll-reports:export`, so `entryFor` returns nothing and the buttons
 * do not render.
 *
 * ## The voucher column
 *
 * A run can be fully paid in HRM and never have reached the ledger — the accrual
 * posts from a background task, so a failure is silent. The person about to
 * disburse the next run is exactly who should know, which is why a failed posting
 * is a red badge on the row rather than a line in a log.
 */

const RunRow = ({ row, exports, onExport, busy }) => {
  const variant = rateVariant(row.rate)

  return (
    <tr>
      <td>
        <Link href={runLink(row.id)} className="fw-semibold text-decoration-none text-body">
          {row.name}
        </Link>
        <div className="d-flex align-items-center gap-1 mt-1 flex-wrap">
          <Badge bg={`${row.status_variant}-subtle`} text={`${row.status_variant}-emphasis`}
                 style={{ fontSize: '0.6rem' }}>
            {row.status}
          </Badge>
          {row.voucher?.is_failed && (
            <Badge bg="danger-subtle" text="danger-emphasis" style={{ fontSize: '0.6rem' }}
                   title={row.voucher.error || 'ERP rejected this posting.'}>
              Ledger posting failed
            </Badge>
          )}
        </div>
      </td>
      <td className="text-end">{fmtInt(row.employees)}</td>
      <td className="text-end font-monospace d-none d-md-table-cell">{money(row.net)}</td>
      <td className="text-end">
        <span className={`fw-semibold text-${variant}-emphasis`}>{percent(row.rate)}</span>
        <div className="text-muted" style={{ fontSize: '0.66rem' }}>
          {fmtInt(row.paid_count)}/{fmtInt(row.employees)} paid
        </div>
      </td>
      <td className="text-end">
        {row.has_outstanding ? (
          <span className="fw-semibold text-warning-emphasis font-monospace">
            {money(row.outstanding)}
          </span>
        ) : (
          <span className="text-success-emphasis d-inline-flex align-items-center gap-1"
                style={{ fontSize: '0.72rem' }}>
            <IconifyIcon icon="solar:check-circle-broken" />
            Settled
          </span>
        )}
      </td>
      <td className="text-end">
        <div className="d-flex align-items-center justify-content-end gap-1">
          {exports.length > 0 && (
            <Dropdown align="end">
              <Dropdown.Toggle variant="soft-secondary" size="sm"
                               className="d-flex align-items-center py-0 px-2"
                               style={{ fontSize: '0.7rem' }}
                               title="Download a report for this run">
                <IconifyIcon icon="solar:document-text-broken" />
              </Dropdown.Toggle>
              <Dropdown.Menu style={{ minWidth: 210 }}>
                {exports.map((entry) => (
                  <div key={entry.path}>
                    <Dropdown.Header style={{ fontSize: '0.7rem' }}>{entry.label}</Dropdown.Header>
                    {(entry.formats || []).map((format) => (
                      <Dropdown.Item
                        key={format}
                        disabled={busy === `run-${row.id}:${entry.path}:${format}`}
                        className="d-flex align-items-center gap-2"
                        style={{ fontSize: '0.76rem' }}
                        onClick={() => onExport(entry, format, row)}>
                        <IconifyIcon icon={FORMAT_ICON[format] || 'solar:file-broken'}
                                     className="text-muted" />
                        {FORMAT_LABEL[format] || format}
                      </Dropdown.Item>
                    ))}
                  </div>
                ))}
              </Dropdown.Menu>
            </Dropdown>
          )}

          {/* Two separate facts, and the label says which. A run can be
              disbursable and settled (nothing to do), or have money outstanding
              and not be approved yet (it cannot be paid from here). */}
          <AppButton
            as={Link}
            href={runLink(row.id)}
            size="sm"
            variant={row.has_outstanding && row.is_disbursable ? 'soft-success' : 'soft-secondary'}
            icon={row.has_outstanding && row.is_disbursable
              ? 'solar:hand-money-broken'
              : 'solar:arrow-right-up-broken'}>
            <span className="d-none d-lg-inline">
              {row.has_outstanding && row.is_disbursable
                ? 'Disburse'
                : row.has_outstanding ? 'Needs approval' : 'Open'}
            </span>
          </AppButton>
        </div>
      </td>
    </tr>
  )
}

const DisbursementBand = ({ widget, disbursement, filters }) => {
  const { value: data } = useLastGood(disbursement.data)
  const { run, busy, failure } = useReportDownload()

  const totals = data?.totals || {}
  const rows = data?.runs || []

  /** Run-level exports the manifest offered. Empty when the caller cannot export. */
  const runExports = useMemo(
    () => (widget?.actions?.exports || [])
      .filter((entry) => entry.path.includes('payroll-register')),
    [widget],
  )

  const onExport = (entry, format, row) =>
    run(entry, format, filters, { payroll_run_id: row.id },
        `run-${row.id}:${entry.path}:${format}`)

  const methodSegments = useMemo(() => {
    const palette = ['#6366f1', '#22c55e', '#f59e0b', '#06b6d4', '#a855f7', '#94a3b8']
    return (data?.methods || []).map((row, index) => ({
      key: row.method,
      label: `${row.label} (${row.count})`,
      value: amount(row.amount),
      // "Not recorded" is always grey, wherever it lands in the order: it is the
      // absence of a method, not one more method.
      color: row.method === 'unrecorded' ? '#94a3b8' : palette[index % palette.length],
    })).filter((segment) => segment.value > 0)
  }, [data])

  return (
    <Card className="mb-3">
      <CardBody>
        <div className="d-flex align-items-start justify-content-between gap-2 mb-3 flex-wrap">
          <div className="d-flex align-items-center gap-2 min-w-0">
            <IconifyIcon icon="solar:hand-money-broken" className="text-success fs-20 flex-shrink-0" />
            <div className="min-w-0">
              <div className="fw-semibold" style={{ fontSize: '0.92rem' }}>Disbursement</div>
              <div className="text-muted text-truncate" style={{ fontSize: '0.72rem' }}>
                {totals.runs_awaiting
                  ? `${totals.runs_awaiting} run${totals.runs_awaiting === 1 ? '' : 's'} with money still to move`
                  : 'Every run in this period is settled'}
              </div>
            </div>
          </div>
          <AppButton as={Link} href={RUN_PAGE} size="sm" variant="soft-primary"
                     icon="solar:arrow-right-up-broken">
            Payroll runs
          </AppButton>
        </div>

        {failure && (
          <div className="text-danger mb-2" style={{ fontSize: '0.72rem' }}>{failure}</div>
        )}

        <WidgetBoundary
          bare
          minHeight={200}
          status={disbursement.status === 'loading' && data ? 'ready' : disbursement.status}
          error={disbursement.error}
          onRetry={disbursement.refetch}
          isEmpty={disbursement.status === 'ready' && Boolean(data) && !rows.length}
          emptyMessage="No payroll runs in this period"
          emptyHint="Disbursement appears once a run has records you can see.">
          <>
            <Row className="g-2 mb-3">
              <Col xs={6} lg={3}>
                <StatTile
                  compact
                  label="Disbursed"
                  value={percent(totals.rate)}
                  sub={`${fmtInt(totals.paid_count || 0)} of ${fmtInt(totals.employees || 0)} paid`}
                  icon="solar:check-circle-broken"
                  variant={rateVariant(totals.rate)}
                />
              </Col>
              <Col xs={6} lg={3}>
                <StatTile
                  compact
                  label="Outstanding"
                  value={compact(totals.outstanding)}
                  sub={`${fmtInt(totals.unpaid_count || 0)} salaries`}
                  icon="solar:hourglass-broken"
                  variant={totals.unpaid_count ? 'warning' : 'secondary'}
                />
              </Col>
              <Col xs={6} lg={3}>
                <StatTile
                  compact
                  label="Paid out"
                  value={compact(totals.paid_amount)}
                  sub="Has left the account"
                  icon="solar:hand-money-broken"
                  variant="success"
                />
              </Col>
              <Col xs={6} lg={3}>
                <StatTile
                  compact
                  label="Runs awaiting"
                  value={totals.runs_awaiting ?? '—'}
                  sub="With something unpaid"
                  icon="solar:play-circle-broken"
                  variant={totals.runs_awaiting ? 'primary' : 'secondary'}
                  href={RUN_PAGE}
                />
              </Col>
            </Row>

            <div className="table-responsive mb-3">
              <Table size="sm" hover className="mb-0 align-middle" style={{ fontSize: '0.78rem' }}>
                <thead>
                  <tr className="text-muted">
                    <th>Run</th>
                    <th className="text-end">People</th>
                    {/* Dropped first on a narrow screen: the run's total is the
                        least useful column when the question is what is LEFT. */}
                    <th className="text-end d-none d-md-table-cell">Net</th>
                    <th className="text-end">Disbursed</th>
                    <th className="text-end">Outstanding</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <RunRow
                      key={row.id}
                      row={row}
                      exports={runExports}
                      onExport={onExport}
                      busy={busy}
                    />
                  ))}
                </tbody>
              </Table>
            </div>

            <Row className="g-3">
              {data?.unpaid_people?.count > 0 && (
                <Col xs={12} xl={7}>
                  <div className="border rounded-3 h-100">
                    <div className="d-flex align-items-center gap-2 px-2 py-2 border-bottom">
                      <IconifyIcon icon="solar:users-group-rounded-broken" className="text-warning"
                                   style={{ width: 16, height: 16 }} />
                      <span className="fw-semibold" style={{ fontSize: '0.8rem' }}>
                        Still to be paid
                      </span>
                      <span className="ms-auto fw-semibold text-warning-emphasis"
                            style={{ fontSize: '0.78rem' }}>
                        {money(data.unpaid_people.total)}
                      </span>
                    </div>
                    <div style={{ maxHeight: 240, overflowY: 'auto' }}>
                      {data.unpaid_people.rows.map((person) => (
                        <div key={person.id}
                             className="d-flex align-items-center gap-2 px-2 py-1 border-bottom">
                          <div className="min-w-0 flex-grow-1">
                            <div className="text-truncate" style={{ fontSize: '0.76rem' }}>
                              {person.name}
                            </div>
                            <div className="text-muted text-truncate" style={{ fontSize: '0.66rem' }}>
                              {[person.employee_id, person.department, person.run]
                                .filter(Boolean).join(' · ')}
                            </div>
                          </div>
                          <span className="font-monospace flex-shrink-0 fw-semibold"
                                style={{ fontSize: '0.74rem' }}>
                            {money(person.amount)}
                          </span>
                        </div>
                      ))}
                    </div>
                    {data.unpaid_people.truncated > 0 && (
                      <div className="px-2 py-1 text-muted border-top" style={{ fontSize: '0.66rem' }}>
                        {data.unpaid_people.truncated} more. The disbursement report has
                        the full list.
                      </div>
                    )}
                  </div>
                </Col>
              )}

              {methodSegments.length > 0 && (
                <Col xs={12} xl={data?.unpaid_people?.count ? 5 : 12}>
                  <div className="border rounded-3 h-100 p-2">
                    <RateBar
                      title="How the paid salaries went out"
                      icon="solar:card-transfer-broken"
                      segments={methodSegments}
                      totalLabel="Paid"
                      valueFormatter={money}
                      emptyText="Nothing has been disbursed in this period yet."
                    />
                    <div className="text-muted mt-2" style={{ fontSize: '0.68rem', lineHeight: 1.5 }}>
                      Recorded at the moment of disbursement, not read from each
                      employee&apos;s standing preference — so this is how the money
                      actually moved. Records paid before the method was recorded are
                      shown as not recorded rather than assumed.
                    </div>
                  </div>
                </Col>
              )}
            </Row>

            {data?.basis && (
              <div className="text-muted mt-3" style={{ fontSize: '0.7rem' }}>{data.basis}</div>
            )}
          </>
        </WidgetBoundary>
      </CardBody>
    </Card>
  )
}

export default DisbursementBand
