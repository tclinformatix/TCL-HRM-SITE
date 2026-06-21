import { useMemo } from 'react'

export const useGrnLineItemsTableConfig = ({ isDraft, can, onEditLine, onDeleteLine }) => {
  const columns = useMemo(
    () => [
      {
        key: 'item_name',
        label: 'Item Description',
        width: 200,
        render: (value, record) => (
          <div className="text-wrap" style={{ whiteSpace: 'normal', minWidth: '200px' }}>
            <span className="fw-semibold text-dark d-block">{value || '—'}</span>
            <small className="text-muted font-monospace">{record.item_sku || '—'}</small>
          </div>
        ),
      },
      {
        key: 'ordered_quantity',
        label: 'Ordered',
        align: 'right',
        width: 80,
        render: (value, record) => {
          const qty = record.po_ordered_quantity ?? record.ordered_quantity ?? 0
          const unit = record.order_unit ?? record.unit_symbol ?? 'UOM'
          return (
            <span className="font-monospace text-muted">
              {qty} <small className="text-muted">{unit}</small>
            </span>
          )
        },
      },
      {
        key: 'received_quantity',
        label: 'Received',
        align: 'right',
        width: 80,
        render: (value, record) => {
          const unit = record.order_unit ?? record.unit_symbol ?? 'UOM'
          return (
            <span className="font-monospace fw-semibold text-dark">
              {value ?? 0} <small className="text-muted">{unit}</small>
            </span>
          )
        },
      },
      {
        key: 'unit_price',
        label: 'Unit Price',
        align: 'right',
        width: 90,
        render: (value) => (
          <span className="font-monospace text-muted">
            {value ?? '0.00'}
          </span>
        ),
      },
      {
        key: 'transport_cost',
        label: 'Transport Cost',
        align: 'right',
        width: 100,
        render: (value) => (
          <span className="font-monospace text-muted">
            {value ?? '0.00'}
          </span>
        ),
      },
      {
        key: 'load_unload_cost',
        label: 'Load/Unload Cost',
        align: 'right',
        width: 100,
        render: (value) => (
          <span className="font-monospace text-muted">
            {value ?? '0.00'}
          </span>
        ),
      },
      {
        key: 'grn_line_value_base',
        label: 'Base Value',
        align: 'right',
        width: 110,
        render: (value, record) => {
          const baseValue = value !== undefined && value !== null
            ? Number(value)
            : (Number(record.received_quantity || 0) * Number(record.unit_price || 0))
          return (
            <span className="font-monospace fw-semibold text-primary">
              {baseValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          )
        },
      },
      {
        key: 'remarks',
        label: 'Remarks',
        width: 150,
        render: (value) => (
          <div className="text-wrap text-muted" style={{ whiteSpace: 'normal', minWidth: '150px' }}>
            {value || '—'}
          </div>
        ),
      },
    ],
    [],
  )

  const actions = useMemo(
    () => [
      {
        key: 'edit',
        label: 'Edit Line Item',
        icon: 'solar:pen-2-broken',
        variant: 'soft-warning',
        visible: () => isDraft && can.update,
        onClick: onEditLine,
      },
      {
        key: 'delete',
        label: 'Delete Line Item',
        icon: 'solar:trash-bin-trash-broken',
        variant: 'soft-danger',
        visible: () => isDraft && can.update && can.delete,
        onClick: onDeleteLine,
      },
    ],
    [isDraft, can.update, can.delete, onEditLine, onDeleteLine],
  )

  return { columns, actions }
}
