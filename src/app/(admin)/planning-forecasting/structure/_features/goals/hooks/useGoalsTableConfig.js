import { useMemo } from 'react'
import {
  defineColumn,
  makeDateColumn,
  makeTextColumn,
} from '@/core'

export const useGoalsTableConfig = ({ onView, onEdit, onDelete, onHistory }) => {
  const columns = useMemo(() => [
    makeTextColumn({
      key: 'title',
      label: 'Goal',
      weight: 'medium',
      whiteSpace: 'normal',
      width: 240,
      underlineOnHover: true,
    }),
    makeTextColumn({
      key: 'target_metric',
      label: 'Metric',
    }),
    defineColumn({
      key: 'target_value',
      label: 'Target',
      align: 'end',
      render: (v, r) => (v != null ? `${v}${r.unit ? ` ${r.unit}` : ''}` : '—'),
    }),
    makeDateColumn({
      key: 'target_date',
      label: 'Target Date',
      align: 'center',
      tone: 'default',
    }),
    defineColumn({
      key: 'status',
      label: 'Status',
      align: 'center',
    }),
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
