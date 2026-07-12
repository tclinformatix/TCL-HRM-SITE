import { useMemo } from 'react'
import StatusBadge from '@/components/planning/StatusBadge'

export const useCategoriesTableConfig = ({ onView, onEdit, onDelete, onHistory }) => {
  const columns = useMemo(() => [
    {
      key: 'name',
      label: 'Category',
      whiteSpace: 'normal',
      width: 260,
      underlineOnHover: true,
      render: (v) => <span className="fw-medium">{v || '—'}</span>,
    },
    {
      key: 'code',
      label: 'Code',
      render: (v) => (v ? <span className="font-monospace">{v}</span> : '—'),
    },
    {
      key: 'parent_name',
      label: 'Parent Category',
      render: (v, r) => v || r.parent_category_name || '—',
    },
    {
      key: 'is_active',
      label: 'Status',
      align: 'center',
      render: (v) => (
        <StatusBadge
          value={v ? 'active' : 'inactive'}
          status_display={v ? 'Active' : 'Inactive'}
        />
      ),
    },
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
