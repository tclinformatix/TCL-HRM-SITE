import { useMemo } from 'react'
import formatDate from '@/utils/formatDate'

export const useGoalsTableConfig = ({ onView, onEdit, onDelete, onHistory }) => {
  const columns = useMemo(() => [
    {
      key: 'title',
      label: 'Goal',
      whiteSpace: 'normal',
      width: 240,
      underlineOnHover: true,
      render: (v) => <span className="fw-medium">{v || '—'}</span>,
    },
    {
      key: 'target_metric',
      label: 'Metric',
      render: (v) => v || '—',
    },
    {
      key: 'target_value',
      label: 'Target',
      align: 'end',
      render: (v, r) => (v != null ? `${v}${r.unit ? ` ${r.unit}` : ''}` : '—'),
    },
    {
      key: 'target_date',
      label: 'Target Date',
      align: 'center',
      render: (v) => (v ? formatDate(v) : '—'),
    },
    {
      key: 'status',
      label: 'Status',
      align: 'center',
    },
  ], [])

  const actions = useMemo(() => [
    {
 key: 'view',
onClick: onView 
},
    {
 key: 'edit',
onClick: onEdit 
},
    {
 key: 'delete',
onClick: onDelete 
},
    {
 key: 'history',
onClick: onHistory 
},
  ], [onView, onEdit, onDelete, onHistory])

  return {
 columns,
actions 
}
}
