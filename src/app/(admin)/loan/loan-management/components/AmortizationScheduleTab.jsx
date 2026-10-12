'use client'

import { Badge, Col, Row } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import TableView from '@/components/table/TableView'
import { formatCurrency } from '@/utils/numberFormatter'
import useAmortizationScheduleTableConfig from '../hooks/useAmortizationScheduleTableConfig'

/**
 * AmortizationScheduleTab — what each installment of a loan is made of.
 *
 * Distinct from RepaymentScheduleTab, which answers "what comes out of which
 * pay period". This answers "of this installment, how much is principal and how
 * much is interest" — the split decided once at disbursement and stored on
 * LoanInstallmentSchedule, because the ledger settles a receivable with the
 * first and books income with the second.
 *
 * Renders nothing when the loan has no schedule. A loan disbursed while interest
 * was off never got one, and that is the normal case rather than an error — so
 * the empty state says so instead of showing a broken table.
 */

const SummaryTile = ({ label, value, variant = 'dark', sub }) => (
  <div className="rounded-3 p-3 border h-100" style={{ background: 'var(--bs-tertiary-bg)' }}>
    <span
      className="text-muted mb-1 fs-11 fw-semibold text-uppercase d-block"
      style={{ letterSpacing: '0.05em' }}>
      {label}
    </span>
    <h4 className={`mb-0 fw-bold font-monospace fs-18 text-${variant}`}>{value}</h4>
    {sub && <small className="text-muted d-block mt-1">{sub}</small>}
  </div>
)

const AmortizationScheduleTab = ({ data, loading = false }) => {
  const schedule = data?.schedule || []
  const totals = data?.totals || {}
  const paidCount = schedule.filter((row) => row.is_paid).length

  const { columns, footerCells } = useAmortizationScheduleTableConfig({ totals })

  if (loading) {
    return (
      <div className="text-center py-5 text-muted">
        <div className="spinner-border spinner-border-sm me-2" /> Loading the amortization schedule…
      </div>
    )
  }

  if (schedule.length === 0) {
    return (
      <div className="text-center py-5 text-muted fs-13">
        <IconifyIcon
          icon="solar:chart-2-broken"
          className="fs-32 text-muted d-block mx-auto mb-2"
        />
        This loan has no amortization schedule. One is generated at disbursement only when the
        company has interest enabled — without it the loan is repaid as pure principal, which the
        repayment schedule already shows.
      </div>
    )
  }

  return (
    <>
      {/* Says plainly whether these rows are driving payroll. A schedule can
          outlive the flag that created it, and a table shown without this would
          imply an interest split that is no longer being applied. */}
      {!data?.interest_enabled && (
        <div className="alert alert-warning py-2 px-3 fs-12 d-flex align-items-start gap-2">
          <IconifyIcon icon="solar:danger-triangle-broken" className="fs-16 flex-shrink-0 mt-1" />
          <span>
            Interest is currently switched off for this company, so payroll is not recovering
            against this schedule — deductions are treated as pure principal. The schedule is kept
            as it was generated.
          </span>
        </div>
      )}

      <Row className="g-2 mb-3">
        <Col xs={6} lg={3}>
          <SummaryTile
            label="Principal"
            value={formatCurrency(totals.principal)}
            variant="primary"
            sub="the amount borrowed"
          />
        </Col>
        <Col xs={6} lg={3}>
          <SummaryTile
            label="Interest"
            value={formatCurrency(totals.interest)}
            variant="warning"
            sub={data?.interest_rate !== undefined ? `at ${data.interest_rate}%` : 'charged over the term'}
          />
        </Col>
        <Col xs={6} lg={3}>
          <SummaryTile
            label="Total Payable"
            value={formatCurrency(totals.total_payable)}
            variant="dark"
            sub="principal plus interest"
          />
        </Col>
        <Col xs={6} lg={3}>
          <SummaryTile
            label="Installments Paid"
            value={`${paidCount} / ${schedule.length}`}
            variant={paidCount === schedule.length ? 'success' : 'info'}
            sub={data?.interest_method === 'REDUCING_BALANCE' ? 'reducing balance' : 'flat rate'}
          />
        </Col>
      </Row>

      <div className="border rounded overflow-hidden">
        <div className="table-responsive">
          <TableView
            data={schedule}
            columns={columns}
            loading={false}
            showSerial={false}
            emptyText="No schedule available."
            footerCells={footerCells}
            bordered={false}
            striped={false}
          />
        </div>
      </div>
    </>
  )
}

export default AmortizationScheduleTab

