'use client'

import { useMemo } from 'react'
import { Badge, Col, ProgressBar, Row, Table } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import VoucherLink from '@/components/accounting/VoucherLink'
import { formatCurrency } from '@/utils/numberFormatter'
import { isSinglePeriod, recoveryPlanLabel } from '@/components/payroll/advance/recoveryPlan';

/**
 * RecoveryScheduleTab — the full recovery schedule for one salary advance:
 * every pay period from the first recovery through to the final installment.
 *
 * The loan module's RepaymentScheduleTab, in advance vocabulary. It renders
 * `current_advance.period_breakdown` from the employee-statistics endpoint,
 * which the backend assembles by stitching together what was actually
 * recovered, what is due this period, and the projection for the rest
 * (`SalaryAdvanceStatistics._combined_period_breakdown`). The page used to draw
 * a `recoveries` list the endpoint never returned, so this section was blank
 * whatever the data said.
 *
 * There is no 'skipped' status here, unlike the loan version: payroll cannot
 * suspend an advance recovery (see `reports/base/flavour.py`), so a period is
 * only ever past, current or still to come.
 */

const STATUS_META = {
  past: { label: 'Recovered', variant: 'success', icon: 'solar:check-circle-bold' },
  current: { label: 'Current', variant: 'info', icon: 'solar:play-circle-bold' },
  future: { label: 'To Be Recovered', variant: 'warning', icon: 'solar:clock-circle-bold' },
}

const SummaryTile = ({ label, value, variant = 'dark', sub }) => (
  <div className="rounded-3 p-3 border h-100" style={{ background: 'var(--bs-tertiary-bg)' }}>
    <span className="text-muted mb-1 fs-11 fw-semibold text-uppercase d-block" style={{ letterSpacing: '0.05em' }}>
      {label}
    </span>
    <h4 className={`mb-0 fw-bold font-monospace fs-18 text-${variant}`}>{value}</h4>
    {sub && <small className="text-muted d-block mt-1">{sub}</small>}
  </div>
)

const RecoveryScheduleTab = ({ advance, breakdown = [], loading = false, companyId = null }) => {
  const taken = parseFloat(advance?.advance_amount) || 0
  const recovered = parseFloat(advance?.total_recovered) || 0
  const remaining = parseFloat(advance?.remaining_balance) || 0
  const progress = taken > 0 ? (recovered / taken) * 100 : 0

  const totals = useMemo(() => {
    const rows = breakdown || []
    return {
      collected: rows.reduce((sum, row) => sum + (parseFloat(row.collected) || 0), 0),
      due: rows.reduce((sum, row) => sum + (parseFloat(row.due) || 0), 0),
      periods: rows.length,
      settled: rows.filter((row) => row.status === 'past').length,
    }
  }, [breakdown])

  if (loading) {
    return (
      <div className="text-center py-5 text-muted">
        <div className="spinner-border spinner-border-sm me-2" /> Loading the recovery schedule…
      </div>
    )
  }

  return (
    <>
      <Row className="g-3 mb-3">
        <Col md={4}>
          <SummaryTile
            label="Advance Amount"
            value={formatCurrency(taken)}
            sub={isSinglePeriod(advance) ? 'repaid from one salary' : recoveryPlanLabel(advance)}
          />
        </Col>
        <Col md={4}>
          <SummaryTile
            label="Total Recovered"
            value={formatCurrency(recovered)}
            variant="success"
            sub={`${totals.settled} of ${totals.periods} periods settled`}
          />
        </Col>
        <Col md={4}>
          <SummaryTile
            label="Remaining Balance"
            value={formatCurrency(remaining)}
            variant={remaining > 0 ? 'danger' : 'success'}
            sub={remaining <= 0
              ? 'Fully recovered'
              : isSinglePeriod(advance)
                ? `in full from ${advance?.recovery_period_name || 'its period'}`
                : `${formatCurrency(advance?.installment_amount)} per period`}
          />
        </Col>
      </Row>

      <div className="mb-3">
        <div className="d-flex justify-content-between mb-1 fs-13">
          <span className="text-muted">Recovery progress</span>
          <span className="fw-bold">{progress.toFixed(1)}%</span>
        </div>
        <ProgressBar
          now={progress}
          style={{ height: '8px' }}
          variant={remaining <= 0 ? 'success' : 'info'}
        />
      </div>

      <div className="border rounded overflow-hidden">
        <div className="d-flex align-items-center gap-2 px-3 py-2 border-bottom">
          <IconifyIcon icon="solar:calendar-broken" className="fs-18 text-primary" />
          <h5 className="mb-0 fw-bold fs-14">Recovery Breakdown</h5>
          <span className="text-muted fs-12 ms-auto">
            Collected {formatCurrency(totals.collected)} · Scheduled {formatCurrency(totals.due)}
          </span>
        </div>

        {breakdown.length === 0 ? (
          <div className="text-center py-5 text-muted fs-13">
            No recovery schedule yet — it appears once the advance is approved and
            a recovery start period is set.
          </div>
        ) : (
          <div className="table-responsive">
            <Table hover className="mb-0 align-middle fs-13">
              <thead className="table-light">
                <tr>
                  <th style={{ width: '56px' }}>#</th>
                  <th>Pay Period</th>
                  <th className="text-end">Amount Due</th>
                  <th className="text-end">Amount Recovered</th>
                  <th style={{ width: '170px' }}>Status</th>
                  {/* A recovery has no voucher of its own — it is a credit inside that
                      month's payroll accrual, which is what this links to. */}
                  <th style={{ width: '190px' }}>Recognised In</th>
                </tr>
              </thead>
              <tbody>
                {breakdown.map((row, index) => {
                  const meta = STATUS_META[row.status] || STATUS_META.future
                  const due = parseFloat(row.due) || 0
                  const collected = parseFloat(row.collected) || 0
                  return (
                    <tr key={`${row.pay_period_id ?? 'est'}-${index}`}>
                      <td className="text-muted">{index + 1}</td>
                      <td>
                        <span className="fw-medium">{row.pay_period_name || '—'}</span>
                        {row.is_estimated && (
                          <Badge bg="light" className="text-muted border ms-2 fw-normal fs-11">
                            projected
                          </Badge>
                        )}
                      </td>
                      <td className="text-end font-monospace">
                        <span className={due > 0 ? 'fw-semibold' : 'text-muted'}>
                          {formatCurrency(due)}
                        </span>
                      </td>
                      <td className="text-end font-monospace">
                        <span className={collected > 0 ? 'fw-semibold text-success' : 'text-muted'}>
                          {formatCurrency(collected)}
                        </span>
                      </td>
                      <td>
                        <Badge bg={`${meta.variant}-subtle`} className={`text-${meta.variant} fw-semibold`}>
                          <IconifyIcon icon={meta.icon} className="me-1" />
                          {meta.label}
                        </Badge>
                      </td>
                      <td>
                        {collected > 0 ? (
                          <VoucherLink
                            voucher={row.voucher}
                            companyId={companyId}
                            showStatus={false}
                            emptyLabel="not posted yet"
                          />
                        ) : (
                          <span className="text-muted">—</span>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
              <tfoot className="table-light">
                <tr className="fw-bold">
                  <td colSpan={2}>Total</td>
                  <td className="text-end font-monospace">{formatCurrency(totals.due)}</td>
                  <td className="text-end font-monospace text-success">{formatCurrency(totals.collected)}</td>
                  <td colSpan={2} />
                </tr>
              </tfoot>
            </Table>
          </div>
        )}
      </div>
    </>
  )
}

export default RecoveryScheduleTab
