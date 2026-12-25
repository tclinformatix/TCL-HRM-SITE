import { useMemo } from 'react'
import { defineColumn, makeTextColumn } from '@/core'

export const useSkillTableConfig = ({ can, onView, onEdit, onDelete, onHistory }) => {
  const columns = useMemo(
    () => [
      makeTextColumn({
        key: 'name',
        label: 'Skill',
        weight: 'semibold',
        whiteSpace: 'normal',
        underlineOnHover: true,
        width: 240,
      }),
      makeTextColumn({
        key: 'category',
        label: 'Category',
      }),
      defineColumn({
        key: 'code',
        label: 'Code',
        render: (v) => (v ? <span className="font-monospace text-dark fs-13">{v}</span> : <span className="text-muted">—</span>),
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

  return { columns, actions, searchPlaceholder: 'Search by name, code' }
}

export default useSkillTableConfig
