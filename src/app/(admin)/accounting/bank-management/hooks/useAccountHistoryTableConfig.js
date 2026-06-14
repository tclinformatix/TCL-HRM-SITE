import { useMemo } from 'react'

export const useAccountHistoryTableConfig = () => {
  const columns = useMemo(
    () => [
      { key: 'from_status', label: 'From', render: (v) => v || '—' },
      { key: 'to_status', label: 'To', render: (v) => <span className="fw-semibold">{v || '—'}</span> },
      { key: 'action_note', label: 'Note', render: (v) => <small className="text-muted">{v || '—'}</small> },
      { key: 'acted_at', label: 'When', render: (v) => (v ? new Date(v).toLocaleString() : '—') },
    ],
    [],
  )

  return { columns }
}
