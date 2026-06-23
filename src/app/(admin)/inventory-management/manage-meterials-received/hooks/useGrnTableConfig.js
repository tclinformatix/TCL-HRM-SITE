import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'

export const useGrnTableConfig = ({ can, onView, onDelete, onHistory }) => {
  const columns = useMemo(
    () => [
      {
        key: 'grn_no',
        label: 'GRN Number',
        underlineOnHover: true,
        width: 130,
        render: (value, record) => (
          <div className="text-wrap" style={{ whiteSpace: 'normal', minWidth: '130px' }}>
            <div className="fw-semibold text-dark font-monospace">{value || '—'}</div>
            {record.is_reversed && (
              <Badge bg="danger" className="fs-10 px-1 py-0.5 mt-1">
                Reversed
              </Badge>
            )}
          </div>
        ),
      },
      {
        key: 'po_no',
        label: 'Purchase Order',
        width: 130,
        render: (value, record) => (
          <div className="text-wrap text-muted" style={{ whiteSpace: 'normal', minWidth: '130px' }}>
            <span className="fw-semibold text-dark d-block font-monospace">{value || '—'}</span>
            <span className="fs-12">{record.supplier_name || '—'}</span>
          </div>
        ),
      },
      {
        key: 'warehouse_name',
        label: 'Warehouse',
        align: 'center',
        width: 90,
        render: (value) => (
          <div className="text-wrap text-muted" style={{ whiteSpace: 'normal', minWidth: '90px' }}>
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
        width: 95,
        render: (value) => (
          <div className="text-wrap text-muted font-monospace" style={{ whiteSpace: 'normal', minWidth: '95px' }}>
            {value ? new Date(value).toLocaleDateString('en-GB') : '—'}
          </div>
        ),
      },
      {
        key: 'total_transport_cost_base',
        label: 'Transport (Base)',
        align: 'right',
        width: 110,
        render: (value) => {
          if (value == null || isNaN(Number(value))) return '—'
          return (
            <span className="text-muted font-monospace">
              {Number(value).toLocaleString('en-US', {
                minimumFractionDigits: 3,
                maximumFractionDigits: 3,
              })}
            </span>
          )
        },
      },
      {
        key: 'total_load_unload_cost_base',
        label: 'Load/Unload (Base)',
        align: 'right',
        width: 110,
        render: (value) => {
          if (value == null || isNaN(Number(value))) return '—'
          return (
            <span className="text-muted font-monospace">
              {Number(value).toLocaleString('en-US', {
                minimumFractionDigits: 3,
                maximumFractionDigits: 3,
              })}
            </span>
          )
        },
      },
      {
        key: 'grn_value_base',
        label: 'GRN Value (Base)',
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
        key: 'status',
        label: 'Status',
        align: 'center',
        width: 100,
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

  return { columns, actions }
}
