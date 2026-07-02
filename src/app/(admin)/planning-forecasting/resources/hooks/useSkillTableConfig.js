import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'

export const useSkillTableConfig = ({ can, onView, onEdit, onDelete, onHistory }) => {
  const columns = useMemo(
    () => [
      {
        key: 'name',
        label: 'Skill',
        whiteSpace: 'normal',
        underlineOnHover: true,
        width: 240,
        render: (v) => <span className="fw-semibold text-dark fs-13">{v || '—'}</span>,
      },
      {
        key: 'category',
        label: 'Category',
        render: (v) => <span className="text-dark fs-13">{v || '—'}</span>,
      },
      {
        key: 'code',
        label: 'Code',
        render: (v) => (v ? <span className="font-monospace text-dark fs-13">{v}</span> : <span className="text-muted">—</span>),
      },
      {
        key: 'is_active',
        label: 'Active',
        align: 'center',
        render: (v) => (
          <Badge bg={v ? 'success' : 'secondary'} className="fw-semibold">
            {v ? 'Active' : 'Inactive'}
          </Badge>
        ),
      },
    ],
    []
  )

  const actions = useMemo(
    () => [
      {
        key: 'view',
        label: 'View',
        icon: 'solar:eye-broken',
        variant: 'soft-info',
        onClick: onView,
      },
      {
        key: 'edit',
        label: 'Edit',
        icon: 'solar:pen-2-broken',
        variant: 'soft-warning',
        visible: () => can.update,
        onClick: onEdit,
      },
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

  return { columns, actions, searchPlaceholder: 'Search by name, code' }
}

export default useSkillTableConfig
