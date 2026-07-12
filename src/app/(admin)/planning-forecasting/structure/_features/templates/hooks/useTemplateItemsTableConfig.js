import { useMemo } from 'react'

export const useTemplateItemsTableConfig = () => {
  const columns = useMemo(() => [
    {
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
    },
    {
      key: 'name',
      label: 'Item Name',
      whiteSpace: 'normal',
      render: (v) => <span className="fw-semibold text-dark">{v || '—'}</span>,
    },
    {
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
    },
    {
      key: 'default_duration_days',
      label: 'Duration',
      align: 'end',
      width: 110,
      render: (v) => (v != null ? `${v} days` : '—'),
    },
    {
      key: 'default_offset_days',
      label: 'Offset',
      align: 'end',
      width: 110,
      render: (v) => (v != null ? `${v} days` : '—'),
    },
    {
      key: 'default_role',
      label: 'Default Role',
      render: (v) => v || '—',
    },
  ], [])

  return {
    columns,
  }
}
