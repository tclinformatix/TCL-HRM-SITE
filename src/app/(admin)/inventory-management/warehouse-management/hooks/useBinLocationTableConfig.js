import { useMemo } from 'react'

export const useBinLocationTableConfig = ({ onView, onDelete, onHistory }) => {
  const columns = useMemo(
    () => [
      {
        key: 'code',
        label: 'Code',
        width: 120,
        copyable: true,
        render: (value, record) => (
          <div
            className="text-wrap fw-semibold font-monospace text-secondary"
            style={{
              whiteSpace: 'normal',
              minWidth: '100px',
            }}>
            {record.code || '—'}
          </div>
        ),
      },
      {
        key: 'name',
        label: 'Bin Location Name',
        underlineOnHover: true,
        width: 220,
        render: (value) => (
          <div
            className="text-wrap fw-semibold text-dark"
            style={{
              whiteSpace: 'normal',
              minWidth: '200px',
            }}>
            {value || '—'}
          </div>
        ),
      },
      {
        key: 'is_active',
        label: 'Status',
        align: 'center',
        width: 80,
      },
    ],
    [],
  )

  const actions = useMemo(
    () => [
      {
        key: 'view',
        onClick: onView,
      },
      {
        key: 'delete',
        onClick: onDelete,
      },
      {
        key: 'history',
        onClick: onHistory,
      },
    ],
    [onView, onDelete, onHistory],
  )

  return {
    columns,
    actions,
    searchPlaceholder: 'search by name, code...',
  }
}
