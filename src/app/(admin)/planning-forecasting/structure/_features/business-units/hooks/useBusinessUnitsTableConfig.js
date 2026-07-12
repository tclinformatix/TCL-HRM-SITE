import { useMemo } from 'react'
import StatusBadge from '@/components/planning/StatusBadge'

export const useBusinessUnitsTableConfig = ({ onView, onEdit, onDelete, onHistory }) => {
  const columns = useMemo(() => [
    {
      key: 'name',
      label: 'Business Unit',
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
      key: 'head_name',
      label: 'Head',
      render: (v) => v || '—',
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
