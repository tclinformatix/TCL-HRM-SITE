import { useMemo } from 'react'
import { defineColumn, makeTextColumn } from '@/core'

export const useTemplateItemsTableConfig = () => {
  const columns = useMemo(() => [
    defineColumn({
      key: 'wbs_code',
      label: 'WBS Code',
      width: 100,
      render: (v) => (
        v ? (
          <span className="font-monospace text-primary bg-primary bg-opacity-10 px-1.5 py-0.5 rounded small fw-bold">
            {v}
          </span>
        ) : '—'
      ),
    }),
    makeTextColumn({
      key: 'name',
      label: 'Item Name',
      weight: 'semibold',
      whiteSpace: 'normal',
    }),
    defineColumn({
      key: 'item_type',
      label: 'Item Type',
      width: 130,
      render: (v) => (
        v ? (
          <span className="text-capitalize bg-light text-muted border px-2 py-0.5 rounded small">
            {v.replace('_', ' ')}
          </span>
        ) : '—'
      ),
    }),
    defineColumn({
      key: 'default_duration_days',
      label: 'Duration',
      align: 'end',
      width: 110,
      render: (v) => (v != null ? `${v} days` : '—'),
    }),
    defineColumn({
      key: 'default_offset_days',
      label: 'Offset',
      align: 'end',
      width: 110,
      render: (v) => (v != null ? `${v} days` : '—'),
    }),
    makeTextColumn({
      key: 'default_role',
      label: 'Default Role',
    }),
  ], [])

  return {
    columns,
  }
}
