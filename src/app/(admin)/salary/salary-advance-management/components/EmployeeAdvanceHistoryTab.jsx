'use client'

import { Badge, Col, ProgressBar, Row, Table } from 'react-bootstrap'
import { useRouter } from 'next/navigation'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import StatusBadge from '@/components/ui/StatusBadge'
import { formatCurrency } from '@/utils/numberFormatter'
import formatDate from '@/utils/formatDate'
import { isSinglePeriod } from '@/components/payroll/advance/recoveryPlan';

/**
 * EmployeeAdvanceHistoryTab — every *other* salary advance this employee holds.
 *
 * The loan module's EmployeeLoanHistoryTab, in advance vocabulary. Excludes the
 * advance being viewed (the backend does that), and covers advances raised after
 * it as well as before: the endpoint used to filter to earlier ones only, which
 * could show an employee as having no history while they held two other open
 * advances.
 *
 * Rows link to their own details page, so the tab is a way into the rest of the
 * employee's borrowing rather than a dead end.
 *
 * The self-service portal (/salary/my-advances) reuses this — see
 * EmployeeLoanHistoryTab for why the heading, caption and row click are
 * overridable.
 */

const HistoryTile = ({ label, value, variant = 'dark', icon }) => (
  <div className="rounded-3 p-3 border h-100" style={{ background: 'var(--bs-tertiary-bg)' }}>
    <div className="d-flex align-items-center justify-content-between gap-2">
      <span className="text-muted fs-11 fw-semibold text-uppercase" style={{ letterSpacing: '0.05em' }}>
        {label}
      </span>
      {icon && <IconifyIcon icon={icon} className={`text-${variant} fs-18`} />}
    </div>
    <h4 className={`mb-0 mt-1 fw-bold font-monospace fs-18 text-${variant}`}>{value}</h4>
  </div>
)

const EmployeeAdvanceHistoryTab = ({
  advances = [],
  summary,
  companyId,
  loading = false,
  title = 'Employee Advance History',
  caption = 'Excludes the advance shown above',
  emptyMessage = 'This is the employee’s only salary advance on record.',
  onRowClick,
}) => {
  const router = useRouter()

  const openAdvance = (id) => {
    if (onRowClick) {
      onRowClick(id)
      return
    }
    const query = companyId ? `?company_id=${companyId}` : ''
    router.push(`/salary/salary-advance-management/${id}${query}`)
  }

  if (loading) {
    return (
      <div className="text-center py-5 text-muted">
        <div className="spinner-border spinner-border-sm me-2" /> Loading advance history…
      </div>
    )
  }

  return (
    <>
      <Row className="g-3 mb-3">
        <Col md={3}>
          <HistoryTile
            label="Advances Taken"
            value={summary?.advance_count ?? 0}
            icon="solar:documents-broken"
          />
        </Col>
        <Col md={3}>
          <HistoryTile
            label="Lifetime Drawn"
            value={formatCurrency(summary?.total_taken)}
            icon="solar:card-send-broken"
          />
        </Col>
        <Col md={3}>
          <HistoryTile
            label="Lifetime Recovered"
            value={formatCurrency(summary?.total_recovered)}
            variant="success"
            icon="solar:card-recive-broken"
          />
        </Col>
        <Col md={3}>
          <HistoryTile
            label="Still Outstanding"
            value={formatCurrency(summary?.total_outstanding)}
            variant={parseFloat(summary?.total_outstanding) > 0 ? 'danger' : 'success'}
            icon="solar:wallet-money-broken"
          />
        </Col>
      </Row>

      <div className="border rounded overflow-hidden">
        <div className="d-flex align-items-center gap-2 px-3 py-2 border-bottom">
          <IconifyIcon icon="solar:history-broken" className="fs-18 text-primary" />
          <h5 className="mb-0 fw-bold fs-14">{title}</h5>
          {caption && <span className="text-muted fs-12 ms-auto">{caption}</span>}
        </div>

        {advances.length === 0 ? (
          <div className="text-center py-5 text-muted fs-13">
            <IconifyIcon icon="solar:check-circle-broken" className="fs-32 text-success d-block mx-auto mb-2" />
            {emptyMessage}
          </div>
        ) : (
          <div className="table-responsive">
            <Table hover className="mb-0 align-middle fs-13">
              <thead className="table-light">
                <tr>
                  <th style={{ width: '56px' }}>#</th>
                  <th>Advance</th>
                  <th>Advance Date</th>
                  <th className="text-end">Amount</th>
                  <th className="text-end">Recovered</th>
                  <th className="text-end">Outstanding</th>
                  <th style={{ width: '150px' }}>Progress</th>
                  <th style={{ width: '130px' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {advances.map((advance, index) => {
                  const progress = Number(advance.recovered_percentage) || 0
                  const outstanding = parseFloat(advance.remaining_balance) || 0
                  return (
                    <tr
                      key={advance.id}
                      role="button"
                      className="cursor-pointer"
                      title="Open this advance"
                      onClick={() => openAdvance(advance.id)}>
                      <td className="text-muted">{index + 1}</td>
                      <td>
                        <span className="text-primary fw-medium text-decoration-underline">
                          Salary Advance #{advance.id}
                        </span>
                        <small className="text-muted d-block">
                          {isSinglePeriod(advance)
                            ? 'Single period'
                            : `${advance.recovery_installments} × ${formatCurrency(advance.installment_amount)}`}
                        </small>
                      </td>
                      <td>{formatDate(advance.advance_date, '—')}</td>
                      <td className="text-end font-monospace fw-semibold">
                        {formatCurrency(advance.advance_amount)}
                      </td>
                      <td className="text-end font-monospace text-success">
                        {formatCurrency(advance.recovered_amount)}
                      </td>
                      <td className={`text-end font-monospace ${outstanding > 0 ? 'text-danger fw-semibold' : 'text-muted'}`}>
                        {formatCurrency(outstanding)}
                      </td>
                      <td>
                        <ProgressBar
                          now={progress}
                          style={{ height: '6px' }}
                          variant={advance.is_settled ? 'success' : 'info'}
                        />
                        <small className="text-muted">{progress.toFixed(0)}% recovered</small>
                      </td>
                      <td>
                        {advance.is_settled ? (
                          <Badge bg="success-subtle" className="text-success fw-semibold">
                            <IconifyIcon icon="solar:check-circle-bold" className="me-1" />
                            Cleared
                          </Badge>
                        ) : (
                          <StatusBadge value={advance.status} status_display={advance.status_display} />
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </Table>
          </div>
        )}
      </div>
    </>
  )
}

export default EmployeeAdvanceHistoryTab
