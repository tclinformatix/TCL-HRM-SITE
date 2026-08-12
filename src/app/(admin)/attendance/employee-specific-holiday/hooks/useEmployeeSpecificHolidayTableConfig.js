import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

const getDayBadgeVariant = (day) => {
  const variants = {
    monday: 'primary',
    tuesday: 'success',
    wednesday: 'info',
    thursday: 'warning',
    friday: 'danger',
    saturday: 'secondary',
    sunday: 'dark'
  }
  return variants[day] || 'secondary'
}

export const useEmployeeSpecificHolidayTableConfig = ({
  onView,
  onEdit,
  onDelete,
  onHistory,
}) => {
  const columns = useMemo(
    () => [
      {
        key: 'employee',
        label: 'Employee Name / ID',
        underlineOnHover: true,
        width: 180,
        whiteSpace: 'normal',
        render: (value, record) => (
          <div>
            <span className="text-dark fw-medium fs-15 d-block">
              {record.employee_details?.employee_name || '—'}
            </span>
            <small className="text-muted font-monospace">ID: {record.employee || '—'}</small>
          </div>
        ),
      },
      {
        key: 'location',
        label: 'Location',
        width: 150,
        whiteSpace: 'normal',
        render: (value, record) => (
          <span className="text-muted fs-14">
            {record.employee_details?.location || '—'}
          </span>
        ),
      },
      {
        key: 'department',
        label: 'Department',
        width: 150,
        whiteSpace: 'normal',
        render: (value, record) => (
          <span className="text-muted fs-14">
            {record.employee_details?.department || '—'}
          </span>
        ),
      },
      {
        key: 'designation',
        label: 'Designation',
        width: 150,
        whiteSpace: 'normal',
        render: (value, record) => (
          <span className="text-muted fs-14">
            {record.employee_details?.designation || '—'}
          </span>
        ),
      },
      {
        key: 'holiday_days',
        label: 'Holiday Days',
        width: 250,
        whiteSpace: 'normal',
        render: (value) => (
          <div className="d-flex flex-wrap gap-1">
            {value && value.length > 0 ? (
              value.map((day) => {
                const variant = getDayBadgeVariant(day)
                return (
                  <Badge
                    key={day}
                    className={`badge-soft-${variant} border border-${variant} border-opacity-25 d-inline-flex align-items-center gap-1.5 rounded fw-semibold`}
                    style={{
                      fontSize: '11px',
                      letterSpacing: '0.2px',
                      textTransform: 'none',
                      padding: '4px 8px',
                    }}
                  >
                    <span
                      className={`bg-${variant} rounded-circle me-1`}
                      style={{
                        width: '5px',
                        height: '5px',
                        display: 'inline-block',
                        opacity: 0.85,
                      }}
                    />
                    <span>{day.charAt(0).toUpperCase() + day.slice(1)}</span>
                  </Badge>
                )
              })
            ) : (
              <span className="text-muted fs-13">No Days</span>
            )}
          </div>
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

  return { columns, actions, searchPlaceholder: 'search by employee name or ID' }
}

export default useEmployeeSpecificHolidayTableConfig
