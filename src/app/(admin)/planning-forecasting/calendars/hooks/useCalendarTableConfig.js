import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'

export const useCalendarTableConfig = ({ can, onConfigure, onEdit, onDelete, onHistory }) => {
  const columns = useMemo(
    () => [
      {
        key: 'name',
        label: 'Name',
        underlineOnHover: true,
        whiteSpace: 'normal',
        width: 240,
        render: (v) => <span className="fw-semibold text-dark fs-13">{v || '—'}</span>,
      },
      {
        key: 'calendar_type',
        label: 'Type',
        align: 'center',
        render: (v) => (
          <Badge bg="light" className="text-dark border text-capitalize font-monospace fs-12">
            {v || '—'}
          </Badge>
        ),
      },
      {
        key: 'is_default',
        label: 'Default',
        align: 'center',
        render: (v) => (v ? <Badge bg="success" className="fw-semibold fs-11">Yes</Badge> : <Badge bg="danger" className="fw-semibold fs-11">No</Badge> ),
      },
      {
        key: 'timezone',
        label: 'Timezone',
        render: (v) => <span className="text-dark fs-13">{v || '—'}</span>,
      },
      {
        key: 'workday_count',
        label: 'Workdays',
        align: 'center',
        render: (v) => <span className="font-monospace fs-13">{v ?? 0}</span>,
      },
      {
        key: 'holiday_count',
        label: 'Holidays',
        align: 'center',
        render: (v) => <span className="font-monospace fs-13">{v ?? 0}</span>,
      },
    ],
    []
  )

  const actions = useMemo(
    () => [
      {
        key: 'view',
        label: 'Configure',
        title: 'Configure',
        onClick: onConfigure,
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
    [onConfigure, onDelete, onHistory]
  )

  return {
 columns,
actions,
searchPlaceholder: 'Search calendars by name...' 
}
}

export default useCalendarTableConfig
