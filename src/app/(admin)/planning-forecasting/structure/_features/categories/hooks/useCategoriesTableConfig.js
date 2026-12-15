import { useMemo } from 'react'
import { defineColumn, makeTextColumn } from '@/core'

export const useCategoriesTableConfig = ({ onView, onEdit, onDelete, onHistory }) => {
  const columns = useMemo(() => [
    makeTextColumn({
      key: 'name',
      label: 'Category',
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
      key: 'parent_name',
      label: 'Parent Category',
      fallbackKeys: ['parent_category_name'],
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
