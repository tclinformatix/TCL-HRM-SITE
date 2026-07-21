import { useMemo } from 'react'
import CopyButton from '@/components/ui/CopyButton'
import { truncateText } from '@/utils/text'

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
        width: 180,
        render: (value) => (
          <div
            className="text-wrap fw-semibold text-dark"
            style={{
              whiteSpace: 'normal',
              minWidth: '180px',
            }}>
            {value || '—'}
          </div>
        ),
      },
      {
        key: 'warehouse_name',
        label: 'Warehouse',
        width: 180,
        render: (value, record) => (
          <div className="d-flex flex-column" style={{ minWidth: '180px' }}>
            <span className="text-dark fw-medium">{truncateText(value || '—', 25)}</span>
            <small className="text-muted d-flex align-items-center gap-1 justify-content-between">
              {record.warehouse_code || '—'}
              {record.warehouse_code && (
                <CopyButton text={String(record.warehouse_code)} label="Warehouse Code" />
              )}
            </small>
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
