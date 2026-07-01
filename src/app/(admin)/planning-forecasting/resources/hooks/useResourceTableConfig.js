import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import StatusBadge from '@/components/planning/StatusBadge'
import { formatCeil3Decimals } from '@/utils/numberFormatter'

export const useResourceTableConfig = ({ can, onView, onEdit, onDelete, onHistory }) => {
  const columns = useMemo(
    () => [
      {
        key: 'name',
        label: 'Resource',
        underlineOnHover: true,
        whiteSpace: 'normal',
        width: 240,
        render: (v, r) => (
          <div className="d-flex flex-column">
            <span className="fw-semibold text-dark fs-13">{v || '—'}</span>
            {r.code && <small className="text-muted font-monospace">{r.code}</small>}
          </div>
        ),
      },
      {
        key: 'resource_type',
        label: 'Type',
        align: 'center',
        render: (v) => (
          <Badge bg="light" className="text-dark border text-capitalize font-monospace fs-12">
            {v || '—'}
          </Badge>
        ),
      },
      {
        key: 'employee_name',
        label: 'Employee',
        render: (v) => <span className="text-dark fs-13">{v || '—'}</span>,
      },
      {
        key: 'capacity_per_day',
        label: 'Cap/day',
        align: 'end',
        render: (v) => (
          <span className="font-monospace fs-13">
            {v !== null && v !== undefined ? formatCeil3Decimals(v) : '—'}
          </span>
        ),
      },
      {
        key: 'status',
        label: 'Status',
        align: 'center',
        render: (v) => <StatusBadge value={v} />,
      },
    ],
    []
  )

  const actions = useMemo(
    () => [
      {
        key: 'view',
        label: 'Open',
        icon: 'solar:eye-broken',
        variant: 'soft-info',
        onClick: onView,
      },
      // {
      //   key: 'edit',
      //   label: 'Edit',
      //   icon: 'solar:pen-2-broken',
      //   variant: 'soft-secondary',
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
    [can.update, can.delete, can.auditView, onView, onEdit, onDelete, onHistory]
  )

  return { columns, actions, searchPlaceholder: 'Search resources by name or code...' }
}

export default useResourceTableConfig
