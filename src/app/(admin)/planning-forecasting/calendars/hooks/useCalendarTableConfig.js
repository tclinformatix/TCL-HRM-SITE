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
        key: 'configure',
        label: 'Configure',
        icon: 'solar:eye-broken',
        variant: 'soft-info',
        onClick: onConfigure,
      },
      // {
      //   key: 'edit',
      //   label: 'Edit',
      //   icon: 'solar:pen-2-broken',
      //   variant: 'soft-warning',
      //   visible: () => can.update,
      //   onClick: onEdit,
      // },
      {
        key: 'delete',
        label: 'Delete',
        icon: 'solar:trash-bin-trash-broken',
        variant: 'soft-danger',
        visible: () => can.delete,
        onClick: onDelete,
      },
      {
        key: 'history',
        label: 'View History',
        icon: 'solar:history-broken',
        variant: 'soft-secondary',
        visible: () => can.auditView,
        onClick: onHistory,
      },
    ],
    [can.update, can.delete, can.auditView, onConfigure, onEdit, onDelete, onHistory]
  )

  return { columns, actions, searchPlaceholder: 'Search calendars by name...' }
}

export default useCalendarTableConfig
