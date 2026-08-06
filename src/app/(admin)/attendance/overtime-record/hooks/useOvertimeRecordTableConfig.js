import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { formatCurrency } from '@/utils/numberFormatter'
import formatDate from '@/utils/formatDate'

const STATUS_CONFIGS = {
  PENDING: { label: 'Pending Approval', bg: 'soft-warning', text: 'warning' },
  APPROVED: { label: 'Approved', bg: 'soft-success', text: 'success' },
  REJECTED: { label: 'Rejected', bg: 'soft-danger', text: 'danger' },
  PAID: { label: 'Paid', bg: 'soft-primary', text: 'primary' },
}

export const useOvertimeRecordTableConfig = ({
  onView,
  onEdit,
  onDelete,
  onHistory,
}) => {
  const columns = useMemo(
    () => [
      {
        key: 'employee_name',
        label: 'Employee Name & ID',
        underlineOnHover: true,
        width: 220,
        whiteSpace: 'normal',
        render: (value, record) => (
          <div className="d-flex align-items-center gap-3">
            <div className="avatar-sm bg-info bg-opacity-10 rounded d-flex align-items-center justify-content-center text-info fs-18" style={{ width: 36, height: 36 }}>
              <IconifyIcon icon="solar:user-broken" className="text-info fs-18" />
            </div>
            <div>
              <span className="text-dark fw-medium fs-14 d-block">
                {record.employee_name || '—'}
              </span>
              {record.employee_id_display && (
                <small className="text-muted font-monospace fs-11">
                  {record.employee_id_display}
                </small>
              )}
            </div>
          </div>
        ),
      },
      {
        key: 'overtime_type_name',
        label: 'Overtime Type',
        width: 180,
        whiteSpace: 'normal',
        render: (value, record) => (
          <div>
            <span className="text-dark fw-medium fs-13 d-block">
              {record.overtime_type_name || '—'}
            </span>
            {record.overtime_code && (
              <small className="text-muted font-monospace fs-11">
                {record.overtime_code}
              </small>
            )}
          </div>
        ),
      },
      {
        key: 'pay_period_name',
        label: 'Pay Period',
        width: 150,
        render: (value) => (
          <span className="fs-13 text-dark">{value || '—'}</span>
        ),
      },
      {
        key: 'overtime_date',
        label: 'Overtime Date',
        width: 130,
        render: (value) => (
          <span className="fs-13 text-muted font-monospace">{formatDate(value, '—')}</span>
        ),
      },
      {
        key: 'hours_worked',
        label: 'Hours Worked',
        width: 120,
        render: (value) => (
          <span className="fs-13 text-dark font-monospace fw-semibold">{value ? `${value} hrs` : '—'}</span>
        ),
      },
      {
        key: 'total_amount',
        label: 'Total Amount',
        width: 130,
        render: (value) => (
          <span className="fs-13 text-success font-monospace fw-semibold">{formatCurrency(value)}</span>
        ),
      },
      {
        key: 'status',
        label: 'Status',
        width: 130,
        render: (value) => {
          const config = STATUS_CONFIGS[value] || { label: value, bg: 'soft-secondary', text: 'secondary' }
          return (
            <Badge bg={config.bg} className={`text-${config.text} fs-12 fw-medium`}>
              {config.label}
            </Badge>
          )
        },
      },
    ],
    []
  )

  const actions = useMemo(
    () => [
      {
        key: 'view',
        onClick: onView,
        isNavigation: true,
      },
      {
        key: 'edit',
        onClick: onEdit,
        disabled: (row) => row?.status !== 'PENDING'
      },
      {
        key: 'delete',
        onClick: onDelete,
        disabled: (row) => row?.status !== 'PENDING'
      },
      {
        key: 'history',
        onClick: onHistory,
      },
    ],
    [onView, onEdit, onDelete, onHistory]
  )

  return { columns, actions, searchPlaceholder: 'search by employee name, id, overtime type, code' }
}

export default useOvertimeRecordTableConfig
