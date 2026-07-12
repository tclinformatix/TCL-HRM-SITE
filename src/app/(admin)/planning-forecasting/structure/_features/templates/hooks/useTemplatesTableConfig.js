import { useMemo } from 'react'
import StatusBadge from '@/components/planning/StatusBadge'
import formatDate from '@/utils/formatDate'

export const useTemplatesTableConfig = ({ onView, onViewDetails, onEdit, onDelete, onHistory }) => {
  const columns = useMemo(() => [
    {
      key: 'name',
      label: 'Template',
      whiteSpace: 'normal',
      width: 260,
      underlineOnHover: true,
      render: (v) => <span className="fw-medium">{v || '—'}</span>,
    },
    {
      key: 'template_type',
      label: 'Type',
      render: (v) => (v ? <span className="text-capitalize">{v}</span> : '—'),
    },
    {
      key: 'item_count',
      label: 'Items',
      align: 'end',
      render: (v) => (v != null ? String(v) : '—'),
    },
    {
      key: 'created_at',
      label: 'Created At',
      align: 'center',
      render: (v) => (v ? formatDate(v) : '—'),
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
      onClick: onViewDetails,
    },
    {
      key: 'open',
      label: 'Open',
      icon: 'solar:folder-open-broken',
      variant: 'soft-primary',
      title: 'Manage Items',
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
  ], [onView, onViewDetails, onEdit, onDelete, onHistory])

  return {
    columns,
    actions,
  }
}
