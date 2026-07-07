import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'

export const useBinLocationTableConfig = ({ can, onView, onDelete, onHistory }) => {
  const columns = useMemo(
    () => [
      {
        key: 'code',
        label: 'Code',
        width: 120,
        copyable: true,
        render: (value, record) => (
          <div className="text-wrap fw-semibold font-monospace text-secondary fs-13" style={{ whiteSpace: 'normal', minWidth: '100px' }}>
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
          <div className="text-wrap fw-semibold text-dark fs-13" style={{ whiteSpace: 'normal', minWidth: '180px' }}>
            {value || '—'}
          </div>
        ),
      },
      {
        key: 'warehouse_name',
        label: 'Warehouse',
        width: 180,
        render: (value, record) => (
          <div className="text-wrap text-muted" style={{ whiteSpace: 'normal', minWidth: '180px' }}>
            {value ? (
              <>
                <span className="fw-semibold text-dark d-block">{value}</span>
                <span>{record.warehouse_code || ''}</span>
              </>
            ) : (
              '—'
            )}
          </div>
        ),
      },
      {
        key: 'is_active',
        label: 'Status',
        align: 'center',
        width: 80,
        render: (value) => (
          <Badge bg={value ? 'success' : 'secondary'} className="fw-semibold">
            {value ? 'Active' : 'Inactive'}
          </Badge>
        ),
      },
    ],
    [],
  )

  const actions = useMemo(
    () => [
      {
        key: 'view',
        label: 'View',
        icon: 'solar:eye-broken',
        variant: 'soft-info',
        onClick: onView,
      },
      {
        key: 'delete',
        label: 'Delete',
        icon: 'solar:trash-bin-trash-broken',
        variant: 'soft-danger',
        visible: () => can.delete,
        onClick: onDelete,
      },
      {
        key: 'history',
        label: 'View History',
        icon: 'solar:history-broken',
        variant: 'soft-secondary',
        visible: () => can.auditView,
        onClick: onHistory,
      },
    ],
    [can.delete, can.auditView, onView, onDelete, onHistory],
  )

  return { columns, actions, searchPlaceholder: 'search by name, code...' }
}
