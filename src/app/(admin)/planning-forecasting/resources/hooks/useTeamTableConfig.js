import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'

export const useTeamTableConfig = ({ can, onView, onAddMember, onEdit, onDelete, onHistory }) => {
  const columns = useMemo(
    () => [
      {
        key: 'name',
        label: 'Team',
        whiteSpace: 'normal',
        underlineOnHover: true,
        width: 240,
        render: (v) => <span className="fw-semibold text-dark fs-13">{v || '—'}</span>,
      },
      {
        key: 'code',
        label: 'Code',
        render: (v) => (v ? <span className="font-monospace text-dark fs-13">{v}</span> : <span className="text-muted">—</span>),
      },
      {
        key: 'member_count',
        label: 'Members',
        align: 'center',
        render: (v, r) => (
          <span className="font-monospace text-dark fs-13">
            {v ?? r.members?.length ?? 0}
          </span>
        ),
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
        key: 'add-member',
        label: 'Add Member',
        icon: 'solar:user-plus-broken',
        variant: 'soft-primary',
        visible: () => can.update,
        onClick: onAddMember,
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
    [can.update, can.delete, can.auditView, onView, onAddMember, onEdit, onDelete, onHistory]
  )

  return { columns, actions, searchPlaceholder: 'Search teams by name...' }
}

export default useTeamTableConfig
