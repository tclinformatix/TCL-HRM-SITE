import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

export const useTaxSummaryTableConfig = ({
  onViewSummary,
  onViewEmployees,
}) => {
  const formatCurrency = (amount) => {
    if (!amount && amount !== 0) return '0.00'
    const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount
    return new Intl.NumberFormat('en-US', {
      style: 'decimal',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(numAmount)
  }

  const columns = useMemo(
    () => [
      {
        key: 'run_name',
        label: 'Payroll Run',
        underlineOnHover: true,
        width: 300,
        render: (value, row) => (
          <div className="d-flex align-items-center gap-2">
            <div className="avatar-sm bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center" style={{ width: '32px', height: '32px' }}>
              <IconifyIcon icon="solar:calculator-broken" className="text-primary fs-16" />
            </div>
            <span className="text-dark fw-medium fs-14">
              {value || '—'}
            </span>
          </div>
        ),
      },
      {
        key: 'company_name',
        label: 'Company',
        width: 250,
        render: (value) => (
          <span className="fw-medium text-dark">{value || '—'}</span>
        ),
      },
      {
        key: 'pay_period_name',
        label: 'Pay Period',
        width: 140,
        render: (value) => (
          <span className="text-muted">{value || '—'}</span>
        ),
      },
      {
        key: 'fiscal_start_year',
        label: 'Fiscal Year',
        width: 200,
        render: (value, row) => (
          <small className="text-muted">
            {row.fiscal_start_year && row.fiscal_end_year
              ? `${row.fiscal_start_year} to ${row.fiscal_end_year}`
              : '—'}
          </small>
        ),
      },
      {
        key: 'total_employees',
        label: 'Employees',
        width: 110,
        align: 'center',
        render: (value) => (
          <Badge bg="info" className="fs-12">
            {value || 0}
          </Badge>
        ),
      },
      {
        key: 'total_net_pay',
        label: 'Total Net Pay',
        width: 160,
        align: 'right',
        render: (value) => (
          <span className="fw-medium text-dark">
            ৳{formatCurrency(value)}
          </span>
        ),
      },
      {
        key: 'status',
        label: 'Status',
        width: 120,
        render: (value, row) => (
          <Badge
            bg={value === 'PAID' ? 'success' : value === 'APPROVED' ? 'info' : 'warning'}
            className="fs-12"
          >
            {row.status_display || value || 'Unknown'}
          </Badge>
        ),
      },
    ],
    []
  )

  const actions = useMemo(
    () => [
      {
        key: 'viewSummary',
        label: 'View tax summary',
        icon: 'solar:chart-square-broken',
        variant: 'soft-info',
        title: 'View tax summary',
        onClick: (record) => onViewSummary(record?.id),
        visible: true,
      },
      {
        key: 'viewEmployees',
        label: 'View employees with tax',
        icon: 'solar:users-group-two-rounded-broken',
        variant: 'soft-primary',
        title: 'View employees with tax',
        onClick: (record) => onViewEmployees(record?.id),
        visible: true,
      },
    ],
    [onViewSummary, onViewEmployees]
  )

  return { columns, actions, searchPlaceholder: 'Search payroll runs...' }
}
