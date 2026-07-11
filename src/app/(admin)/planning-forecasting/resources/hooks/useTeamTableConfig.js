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
        onClick: onView,
      },
      {
        key: 'add-member',
        label: 'Add Member',
        icon: 'solar:user-plus-broken',
        variant: 'soft-primary',
        visible: can.update,
        onClick: onAddMember,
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
    [can.update, onView, onAddMember, onEdit, onDelete, onHistory]
  )

  return { columns, actions, searchPlaceholder: 'Search teams by name...' }
}

export default useTeamTableConfig
