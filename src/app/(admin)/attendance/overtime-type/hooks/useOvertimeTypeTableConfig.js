import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import StatusBadge from '@/components/ui/StatusBadge'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

const CALCULATION_TYPES = {
  HOURLY: { label: 'Hourly Rate', variant: 'soft-primary', textClass: 'text-primary' },
  DAILY: { label: 'Daily Rate', variant: 'soft-info', textClass: 'text-info' },
  MULTIPLIER: { label: 'Salary Multiplier', variant: 'soft-warning', textClass: 'text-warning' },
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
        label: 'Overtime Name',
        underlineOnHover: true,
        width: 220,
        whiteSpace: 'normal',
        render: (value, record) => (
          <span className="text-dark fw-medium fs-14">
            {record.overtime_name || '—'}
          </span>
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
          const config = CALCULATION_TYPES[value] || { label: value, variant: 'soft-secondary', textClass: 'text-secondary' }
          return <Badge bg={config.variant} className={`fs-12 ${config.textClass || ''}`}>{config.label}</Badge>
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
        render: (value) => <StatusBadge value={value} />,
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
