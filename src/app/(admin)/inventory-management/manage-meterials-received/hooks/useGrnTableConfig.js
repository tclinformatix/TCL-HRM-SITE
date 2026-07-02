import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'

export const useGrnTableConfig = ({ can, onView, onDelete, onHistory }) => {
  const columns = useMemo(
    () => [
      {
        key: 'grn_no',
        label: 'GRN No',
        underlineOnHover: true,
        width: 140,
        render: (value) => (
          <div className="text-wrap fw-semibold text-dark font-monospace" style={{ whiteSpace: 'normal', minWidth: '140px' }}>
            {value || '—'}
          </div>
        ),
      },
      {
        key: 'po_no',
        label: 'PO No',
        width: 140,
        render: (value) => (
          <div className="text-wrap text-dark font-monospace" style={{ whiteSpace: 'normal', minWidth: '140px' }}>
            {value || '—'}
          </div>
        ),
      },
      {
        key: 'supplier_name',
        label: 'Supplier',
        width: 150,
        render: (value) => (
          <div className="text-wrap text-dark fw-semibold fs-12" style={{ whiteSpace: 'normal' }}>
            {value || '—'}
          </div>
        ),
      },
      {
        key: 'warehouse_name',
        label: 'Warehouse',
        width: 120,
        render: (value) => (
          <div className="text-wrap text-muted" style={{ whiteSpace: 'normal', minWidth: '120px' }}>
            {value || '—'}
          </div>
        ),
      },
      {
        key: 'challan_no',
        label: 'Challan',
        width: 90,
        render: (value) => (
          <div className="text-wrap text-muted" style={{ whiteSpace: 'normal', minWidth: '90px' }}>
            {value || '—'}
          </div>
        ),
      },
      {
        key: 'receive_date',
        label: 'Receive Date',
        width: 100,
        render: (value) => (
          <div className="text-wrap text-muted font-monospace" style={{ whiteSpace: 'normal', minWidth: '100px' }}>
            {value ? new Date(value).toLocaleDateString('en-GB') : '—'}
          </div>
        ),
      },
      {
        key: 'grn_value_base',
        label: 'Value',
        align: 'right',
        width: 110,
        render: (value) => {
          if (value == null || isNaN(Number(value))) return '—'
          return (
            <span className="fw-semibold text-dark font-monospace">
              {Number(value).toLocaleString('en-US', {
                minimumFractionDigits: 3,
                maximumFractionDigits: 3,
              })}
            </span>
          )
        },
      },
      {
        key: 'is_reversed',
        label: 'Reversed?',
        align: 'center',
        width: 90,
        render: (value) => (
          <Badge bg={value ? 'danger' : 'secondary'} className="fw-semibold">
            {value ? 'Yes' : 'No'}
          </Badge>
        ),
      },
      {
        key: 'line_count',
        label: 'Line Count',
        align: 'center',
        width: 90,
        render: (value) => (
          <span className="font-monospace text-muted">{value ?? 0}</span>
        ),
      },
      {
        key: 'status',
        label: 'Status',
        width: 140,
        align: 'center',
        render: (value) => {
          let bgVariant = 'secondary'
          let labelText = value || '—'

          if (value === 'PENDING_INSPECTION') {
            bgVariant = 'info'
            labelText = 'Pending Inspection'
          } else if (value === 'INSPECTED') {
            bgVariant = 'primary'
            labelText = 'Inspected'
          } else if (value === 'PENDING_APPROVAL') {
            bgVariant = 'warning'
            labelText = 'Pending Approval'
          } else if (value === 'APPROVED') {
            bgVariant = 'success'
            labelText = 'Approved'
          } else if (value === 'REJECTED') {
            bgVariant = 'danger'
            labelText = 'Rejected'
          } else if (value === 'REVERSED') {
            bgVariant = 'dark'
            labelText = 'Reversed'
          } else if (value === 'DRAFT') {
            bgVariant = 'light text-dark border'
            labelText = 'Draft'
          }

          return (
            <Badge bg={bgVariant} className="fw-semibold">
              {labelText}
            </Badge>
          )
        },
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
        visible: (row) => can.delete && row.status === 'DRAFT',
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

  return { columns, actions, searchPlaceholder: 'search by grn no, po no...' }
}
