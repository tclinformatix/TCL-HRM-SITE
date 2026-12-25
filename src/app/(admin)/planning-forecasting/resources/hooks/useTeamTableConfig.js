import { useMemo } from 'react'
import { defineColumn, makeTextColumn } from '@/core'

export const useTeamTableConfig = ({ can, onView, onAddMember, onEdit, onDelete, onHistory }) => {
  const columns = useMemo(
    () => [
      makeTextColumn({
        key: 'name',
        label: 'Team',
        weight: 'semibold',
        whiteSpace: 'normal',
        underlineOnHover: true,
        width: 240,
      }),
      defineColumn({
        key: 'code',
        label: 'Code',
        render: (v) => (v ? <span className="font-monospace text-dark fs-13">{v}</span> : <span className="text-muted">—</span>),
      }),
      defineColumn({
        key: 'member_count',
        label: 'Members',
        align: 'center',
        render: (v, r) => (
          <span className="font-monospace text-dark fs-13">
            {v ?? r.members?.length ?? 0}
          </span>
        ),
      }),
      defineColumn({
        key: 'is_active',
        label: 'Active',
        align: 'center',
      }),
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
