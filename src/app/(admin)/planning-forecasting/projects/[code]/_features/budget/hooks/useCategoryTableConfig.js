import React, { useMemo } from 'react'
import { defineColumn, makeTextColumn } from '@/core'

export const useCategoryTableConfig = ({
  can = {},
  accountOptions,
  onEdit,
  onDelete,
  onHistory,
}) => {
  const columns = useMemo(
    () => [
      makeTextColumn({
        key: 'name',
        label: 'Name',
        weight: 'medium',
        underlineOnHover: true,
      }),
      defineColumn({
        key: 'code',
        label: 'Code',
        render: (val) => (val ? <span className="font-monospace small">{val}</span> : '—'),
      }),
      defineColumn({
        key: 'cost_nature',
        label: 'Cost Nature',
        render: (val) => <span className="text-uppercase small">{val}</span>,
      }),
      makeTextColumn({
        key: 'parent_name',
        label: 'Parent',
      }),
      defineColumn({
        key: 'default_gl_account',
        label: 'Default GL Account',
        render: (val, row) => {
          if (row.default_gl_account_name) return row.default_gl_account_name
          if (!val) return '—'
          return accountOptions.find((o) => o.value === String(val))?.label || val || '—'
        },
      }),
      defineColumn({
        key: 'is_active',
        label: 'Status',
        align: 'center',
      }),
    ],
    [accountOptions]
  )

  const actions = useMemo(
    () => [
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
    [onEdit, onDelete, onHistory]
  )

  return { columns, actions }
}

export default useCategoryTableConfig
