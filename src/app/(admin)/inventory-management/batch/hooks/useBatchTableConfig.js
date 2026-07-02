import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import formatDate from '@/utils/formatDate'

export const useBatchTableConfig = ({
  can,
  onEdit,
  onDelete,
  onHistory,
  hideItemColumn = false,
}) => {
  const columns = useMemo(
    () => [
      {
        key: 'batch_number',
        label: 'Batch Number',
        width: 150,
        render: (value) => (
          <div className="fw-semibold text-dark fs-13 font-monospace">
            {value || '—'}
          </div>
        ),
      },
      ...(!hideItemColumn
        ? [
          {
            key: 'item_name',
            label: 'Item',
            width: 250,
            render: (value, record) => (
              <div className="text-wrap" style={{ whiteSpace: 'normal', minWidth: '200px' }}>
                {record.item_sku ? (
                  <span className="fw-semibold text-dark d-block font-monospace fs-12">{record.item_sku}</span>
                ) : null}
                <span className="text-muted fs-12">{record.item_name || value || '—'}</span>
              </div>
            ),
          },
        ]
        : []),
      {
        key: 'manufacture_date',
        label: 'Manufacture Date',
        align: 'center',
        width: 150,
        render: (value) => (
          <span className="text-dark font-monospace fs-12">{value ? formatDate(value) : '—'}</span>
        ),
      },
      {
        key: 'expiry_date',
        label: 'Expiry Date',
        align: 'center',
        width: 150,
        render: (value) => (
          <span className="text-dark font-monospace fs-12">{value ? formatDate(value) : '—'}</span>
        ),
      },
      {
        key: 'is_active',
        label: 'Status',
        align: 'center',
        width: 120,
        render: (value) => (
          <Badge bg={value ? 'success' : 'secondary'} className="fw-semibold uppercase fs-11">
            {value ? 'Active' : 'Inactive'}
          </Badge>
        ),
      },
    ],
    [hideItemColumn]
  )

  const actions = useMemo(
    () => [
      {
        key: 'edit',
        label: 'Edit',
        icon: 'solar:pen-broken',
        variant: 'soft-primary',
        visible: () => can.update,
        onClick: onEdit,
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
    [can.update, can.delete, can.auditView, onEdit, onDelete, onHistory]
  )

  return { columns, actions, searchPlaceholder: 'search by item name, item sku' }
}
