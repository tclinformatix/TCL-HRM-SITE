import { useMemo } from 'react'
import { defineColumn, makeTextColumn } from '@/core'

export const useBusinessUnitsTableConfig = ({ onView, onEdit, onDelete, onHistory }) => {
  const columns = useMemo(() => [
    makeTextColumn({
      key: 'name',
      label: 'Business Unit',
      weight: 'medium',
      whiteSpace: 'normal',
      width: 260,
      underlineOnHover: true,
    }),
    defineColumn({
      key: 'code',
      label: 'Code',
      render: (v) => (v ? <span className="font-monospace">{v}</span> : '—'),
    }),
    makeTextColumn({
      key: 'head_name',
      label: 'Head',
    }),
    defineColumn({
      key: 'is_active',
      label: 'Status',
      align: 'center',
    }),
  ], [])

  const actions = useMemo(() => [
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
  ], [onView, onEdit, onDelete, onHistory])

  return {
    columns,
    actions,
  }
}
