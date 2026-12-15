import { useMemo } from 'react'
import {
  defineColumn,
  makeDateColumn,
  makeQuantityColumn,
  makeTextColumn,
} from '@/core'

export const useTemplatesTableConfig = ({ onView, onViewDetails, onEdit, onDelete, onHistory }) => {
  const columns = useMemo(() => [
    makeTextColumn({
      key: 'name',
      label: 'Template',
      weight: 'medium',
      whiteSpace: 'normal',
      width: 260,
      underlineOnHover: true,
    }),
    defineColumn({
      key: 'template_type',
      label: 'Type',
      // The API's own label, not a title-cased slug: `text-capitalize` on 'wbs'
      // printed "Wbs" beside a picker that called the same thing "WBS".
      render: (v, row) =>
        row?.template_type_display ? <span>{row.template_type_display}</span>
          : v ? <span className="text-capitalize">{v}</span> : '—',
    }),
    makeQuantityColumn({
      key: 'item_count',
      label: 'Items',
      decimals: 0,
      weight: 'normal',
    }),
    makeDateColumn({
      key: 'created_at',
      label: 'Created At',
      align: 'center',
      tone: 'default',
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
