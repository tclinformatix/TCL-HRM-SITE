import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

export const useCompanyHolidayTableConfig = ({
  onView,
  onEdit,
  onDelete,
  onHistory,
}) => {
  const columns = useMemo(
    () => [
      {
        key: 'name',
        label: 'Holiday Name',
        underlineOnHover: true,
        width: 180,
        whiteSpace: 'normal',
        render: (value, record) => (
          <div className="d-flex align-items-center gap-3">
            <div className="avatar-sm bg-primary bg-opacity-10 rounded d-flex align-items-center justify-content-center text-primary fs-18" style={{ width: 36, height: 36 }}>
              <IconifyIcon icon="solar:calendar-broken" className="text-primary fs-18" />
            </div>
            <div>
              <span className="text-dark fw-medium fs-15 d-block">
                {record.name || '—'}
              </span>
              {record.non_working_days && (
                <p className="text-muted mb-0 fs-12">
                  {record.non_working_days.split(',').map(day => day.trim().charAt(0).toUpperCase() + day.trim().slice(1)).join(', ')}
                </p>
              )}
            </div>
          </div>
        ),
      },
      {
        key: 'company',
        label: 'Company',
        width: 150,
        whiteSpace: 'normal',
        render: (value) => (
          <span className="fs-13 text-dark">
            {value?.name || '—'}
          </span>
        ),
      },
      {
        key: 'location',
        label: 'Location',
        width: 150,
        whiteSpace: 'normal',
        render: (value) => (
          <span className="fs-13 text-muted">
            {value?.name || 'All Locations'}
          </span>
        ),
      },
      {
        key: 'type',
        label: 'Type',
        width: 120,
        render: (value, record) => {
          if (record.is_recurring_weekly) {
            return <Badge bg="soft-primary" className="text-primary">Weekly</Badge>
          } else if (record.is_recurring_monthly) {
            return <Badge bg="soft-info" className="text-info">Monthly</Badge>
          } else if (record.is_recurring_yearly) {
            return <Badge bg="soft-success" className="text-success">Yearly</Badge>
          } else {
            return <Badge bg="soft-secondary" className="text-secondary">One-time</Badge>
          }
        },
      },
      {
        key: 'date',
        label: 'Date',
        width: 180,
        render: (value, record) => (
          <div className="d-flex flex-column">
            <span className="fs-13 text-dark font-monospace">
              {record.date ? new Date(record.date).toLocaleDateString('en-US', { day: '2-digit', month: 'short', year: 'numeric' }) : 'N/A'}
            </span>
            {record.end_date && (
              <span className="fs-12 text-muted font-monospace">
                to {new Date(record.end_date).toLocaleDateString('en-US', { day: '2-digit', month: 'short', year: 'numeric' })}
              </span>
            )}
          </div>
        ),
      },
      {
        key: 'description',
        label: 'Description',
        width: 250,
        render: (value) => (
          <span className="fs-13 text-muted text-wrap d-block" style={{ whiteSpace: 'normal', minWidth: '150px' }}>
            {value ? (value.length > 50 ? `${value.substring(0, 50)}...` : value) : '—'}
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

  return { columns, actions, searchPlaceholder: 'search by holiday name' }
}

export default useCompanyHolidayTableConfig
