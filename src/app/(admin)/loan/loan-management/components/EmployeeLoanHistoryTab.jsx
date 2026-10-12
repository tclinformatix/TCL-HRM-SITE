'use client'

import { Col, Row } from 'react-bootstrap'
import { useRouter } from 'next/navigation'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import TableView from '@/components/table/TableView'
import { formatCurrency } from '@/utils/numberFormatter'
import useEmployeeLoanHistoryTableConfig from '../hooks/useEmployeeLoanHistoryTableConfig'

/**
 * EmployeeLoanHistoryTab — every *other* loan this employee holds.
 *
 * Excludes the loan being viewed (the backend does that), and covers loans
 * raised after it as well as before: a colleague assessing someone's borrowing
 * needs their whole position, and the endpoint used to filter to earlier loans
 * only, which could show an employee as having no history while they held two
 * other active ones.
 *
 * Rows link to their own details page, so the tab is a way into the rest of the
 * employee's borrowing rather than a dead end.
 *
 * The self-service portal (/loan/my-loans) reuses this against the same row
 * shape, which is why the heading, the caption and the row click are
 * overridable: an employee has no access to the management page these rows
 * point at by default, and "excludes the loan shown above" is not true there.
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

const EmployeeLoanHistoryTab = ({
  loans = [],
  summary,
  companyId,
  loading = false,
  title = 'Employee Loan History',
  caption = 'Excludes the loan shown above',
  emptyMessage = 'This is the employee’s only loan on record.',
  onRowClick,
  getRowUrl,
}) => {
  const router = useRouter()

  const { columns, resolveLoanUrl } = useEmployeeLoanHistoryTableConfig({
    companyId,
    getRowUrl,
  })

  if (loading) {
    return (
      <div className="text-center py-5 text-muted">
        <div className="spinner-border spinner-border-sm me-2" /> Loading loan history…
      </div>
    )
  }

  const handleRowClick = (record, e) => {
    if (onRowClick) {
      onRowClick(record.id, record, e)
    } else {
      router.push(resolveLoanUrl(record))
    }
  }

  return (
    <>
      <Row className="g-3 mb-3">
        <Col md={3}>
          <HistoryTile
            label="Loans Taken"
            value={summary?.loan_count ?? 0}
            icon="solar:documents-broken"
          />
        </Col>
        <Col md={3}>
          <HistoryTile
            label="Lifetime Borrowed"
            value={formatCurrency(summary?.total_taken)}
            icon="solar:card-send-broken"
          />
        </Col>
        <Col md={3}>
          <HistoryTile
            label="Lifetime Repaid"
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

        <div className="table-responsive">
          <TableView
            data={loans}
            columns={columns}
            loading={false}
            showSerial={true}
            emptyText={emptyMessage}
            onRowClick={handleRowClick}
            getRowUrl={resolveLoanUrl}
            bordered={false}
            striped={false}
          />
        </div>
      </div>
    </>
  )
}

export default EmployeeLoanHistoryTab
