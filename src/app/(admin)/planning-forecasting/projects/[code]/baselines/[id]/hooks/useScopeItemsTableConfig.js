import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import { defineColumn, makeTextColumn } from '@/core'

export const useScopeItemsTableConfig = ({
  can = {},
  isDraft = false,
  acting = false,
  onHistory,
  onEdit,
  onDelete,
}) => {
  const columns = useMemo(() => [
    defineColumn({
      key: 'code',
      label: 'Code',
      render: (v) => <span className="font-monospace small">{v || '—'}</span>,
    }),
    makeTextColumn({
      key: 'name',
      label: 'Name',
      weight: 'medium',
    }),
    defineColumn({
      key: 'inclusion',
      label: 'Inclusion',
      render: (v) => (
        <Badge
          bg={
            v === 'in_scope'
              ? 'success'
              : v === 'out_of_scope' || v === 'exclusion'
              ? 'secondary'
              : 'info'
          }
          className="text-capitalize"
        >
          {String(v || '').replace(/_/g, ' ')}
        </Badge>
      ),
    }),
    defineColumn({
      key: 'estimated_effort_hours',
      label: 'Effort (h)',
      align: 'center',
      render: (v) => <span className="font-monospace">{v ?? '—'}</span>,
    }),
  ], [])

  const actions = useMemo(() => [
    {
      key: 'edit',
      visible: isDraft && can.update,
      onClick: onEdit,
    },
    {
      key: 'delete',
      visible: isDraft && can.delete,
      loading: acting,
      onClick: onDelete,
    },
    {
      key: 'history',
      onClick: onHistory,
    },
  ], [can.update, can.delete, isDraft, acting, onHistory, onEdit, onDelete])

  return { columns, actions }
}

export default useScopeItemsTableConfig
