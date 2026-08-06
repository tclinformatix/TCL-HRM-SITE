import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

const CALCULATION_TYPES = {
  HOURLY: { label: 'Hourly Rate', variant: 'soft-primary' },
  DAILY: { label: 'Daily Rate', variant: 'soft-info' },
  MULTIPLIER: { label: 'Salary Multiplier', variant: 'soft-warning' },
}

export const useOvertimeTypeTableConfig = ({
  onView,
  onEdit,
  onDelete,
  onHistory,
}) => {
  const columns = useMemo(
    () => [
      {
        key: 'overtime_name',
        label: 'Overtime Name & Code',
        underlineOnHover: true,
        width: 220,
        whiteSpace: 'normal',
        render: (value, record) => (
          <div className="d-flex align-items-center gap-3">
            <div className="avatar-sm bg-primary bg-opacity-10 rounded d-flex align-items-center justify-content-center text-primary fs-18" style={{ width: 36, height: 36 }}>
              <IconifyIcon icon="solar:clock-square-broken" className="text-primary fs-18" />
            </div>
            <div>
              <span className="text-dark fw-medium fs-14 d-block">
                {record.overtime_name || '—'}
              </span>
              {record.overtime_code && (
                <small className="text-muted font-monospace fs-11">
                  {record.overtime_code}
                </small>
              )}
            </div>
          </div>
        ),
      },
      {
        key: 'company_name',
        label: 'Company',
        width: 200,
        whiteSpace: 'normal',
        render: (value) => (
          <span className="fs-13 text-dark">
            {value || '—'}
          </span>
        ),
      },
      {
        key: 'calculation_type',
        label: 'Calculation Type',
        width: 150,
        render: (value) => {
          const config = CALCULATION_TYPES[value] || { label: value, variant: 'soft-secondary' }
          return <Badge bg={config.variant} className="fs-12">{config.label}</Badge>
        },
      },
      {
        key: 'rate_multiplier',
        label: 'Rate Multiplier',
        width: 120,
        render: (value) => (
          <span className="fs-13 fw-semibold text-dark font-monospace">
            {value ? `${value}x` : '—'}
          </span>
        ),
      },
      {
        key: 'is_active',
        label: 'Status',
        width: 120,
        render: (value) => (
          <Badge bg={value ? 'soft-success' : 'soft-danger'} className={value ? 'text-success' : 'text-danger'}>
            {value ? 'Active' : 'Inactive'}
          </Badge>
        ),
      },
      {
        key: 'description',
        label: 'Description',
        width: 250,
        render: (value) => (
          <span className="fs-13 text-muted text-wrap d-block" style={{ whiteSpace: 'normal', minWidth: '150px' }}>
            {value || '—'}
          </span>
        ),
      },
    ],
    []
  )

  const actions = useMemo(
    () => [
      {
        key: 'view',
        onClick: onView,
        isNavigation: false,
      },
      {
        key: 'edit',
        onClick: onEdit,
      },
      {
        key: 'delete',
        onClick: onDelete,
      },
      {
        key: 'history',
        onClick: onHistory,
      },
    ],
    [onView, onEdit, onDelete, onHistory]
  )

  return { columns, actions, searchPlaceholder: 'search by overtime name, overtime code' }
}

export default useOvertimeTypeTableConfig
