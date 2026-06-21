import { useMemo } from 'react'
import { Form } from 'react-bootstrap'

export const useGrnLineItemsTableConfig = ({
  isDraft,
  can,
  editingLineItemId,
  lineFormData,
  setLineFormData,
  submitting,
  onStartEditLine,
  onDeleteLine,
}) => {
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
          const isEditing = editingLineItemId === record.id
          const unit = record.order_unit ?? record.unit_symbol ?? 'UOM'
          if (isEditing) {
            const maxVal = record.po_ordered_quantity || record.ordered_quantity
            return (
              <div style={{ minWidth: '95px' }}>
                <Form.Control
                  type="number"
                  step="0.001"
                  min="0.001"
                  max={maxVal}
                  size="sm"
                  className="font-monospace"
                  value={lineFormData.received_quantity}
                  onChange={(e) => setLineFormData((prev) => ({ ...prev, received_quantity: e.target.value }))}
                  disabled={submitting}
                  placeholder="Qty"
                  required
                />
                <small className="text-muted d-block mt-0.5" style={{ fontSize: '10px' }}>
                  Max: {maxVal}
                </small>
              </div>
            )
          }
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
        render: (value, record) => {
          const isEditing = editingLineItemId === record.id
          if (isEditing) {
            return (
              <div style={{ minWidth: '95px' }}>
                <Form.Control
                  type="number"
                  step="0.01"
                  min="0"
                  size="sm"
                  className="font-monospace"
                  value={lineFormData.transport_cost}
                  onChange={(e) => setLineFormData((prev) => ({ ...prev, transport_cost: e.target.value }))}
                  disabled={submitting}
                  placeholder="0.00"
                />
              </div>
            )
          }
          return (
            <span className="font-monospace text-muted">
              {value ?? '0.00'}
            </span>
          )
        },
      },
      {
        key: 'load_unload_cost',
        label: 'Load/Unload Cost',
        align: 'right',
        width: 100,
        render: (value, record) => {
          const isEditing = editingLineItemId === record.id
          if (isEditing) {
            return (
              <div style={{ minWidth: '95px' }}>
                <Form.Control
                  type="number"
                  step="0.01"
                  min="0"
                  size="sm"
                  className="font-monospace"
                  value={lineFormData.load_unload_cost}
                  onChange={(e) => setLineFormData((prev) => ({ ...prev, load_unload_cost: e.target.value }))}
                  disabled={submitting}
                  placeholder="0.00"
                />
              </div>
            )
          }
          return (
            <span className="font-monospace text-muted">
              {value ?? '0.00'}
            </span>
          )
        },
      },
      {
        key: 'grn_line_value_base',
        label: 'Base Value',
        align: 'right',
        width: 110,
        render: (value, record) => {
          const isEditing = editingLineItemId === record.id
          let qty = record.received_quantity ?? 0
          if (isEditing) {
            qty = Number(lineFormData.received_quantity) || 0
          }
          const baseValue = (qty * Number(record.unit_price || 0))
          return (
            <span className="font-monospace fw-semibold">
              {baseValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          )
        },
      },
      {
        key: 'remarks',
        label: 'Remarks',
        width: 150,
        render: (value, record) => {
          const isEditing = editingLineItemId === record.id
          if (isEditing) {
            return (
              <div style={{ minWidth: '150px' }}>
                <Form.Control
                  type="text"
                  size="sm"
                  value={lineFormData.remarks}
                  onChange={(e) => setLineFormData((prev) => ({ ...prev, remarks: e.target.value }))}
                  disabled={submitting}
                  placeholder="Remarks"
                />
              </div>
            )
          }
          return (
            <div className="text-wrap text-muted" style={{ whiteSpace: 'normal', minWidth: '150px' }}>
              {value || '—'}
            </div>
          )
        },
      },
    ],
    [editingLineItemId, lineFormData, setLineFormData, submitting],
  )

  const actions = useMemo(
    () => [
      {
        key: 'save',
        label: 'Save Line Item',
        icon: 'solar:diskette-broken',
        variant: 'soft-success',
        visibleWhen: (row) => editingLineItemId === row.id,
        onClick: () => {}, // Handled by parent wrapper form
        disabled: submitting,
      },
      {
        key: 'cancel',
        label: 'Cancel',
        icon: 'solar:close-circle-broken',
        variant: 'soft-danger',
        visibleWhen: (row) => editingLineItemId === row.id,
        onClick: () => {}, // Handled in parent
        disabled: submitting,
      },
      {
        key: 'edit',
        label: 'Edit Line Item',
        icon: 'solar:pen-2-broken',
        variant: 'soft-warning',
        visibleWhen: (row) => editingLineItemId !== row.id && isDraft && can.update,
        onClick: onStartEditLine,
      },
      {
        key: 'delete',
        label: 'Delete Line Item',
        icon: 'solar:trash-bin-trash-broken',
        variant: 'soft-danger',
        visibleWhen: (row) => editingLineItemId !== row.id && isDraft && can.update && can.delete,
        onClick: onDeleteLine,
      },
    ],
    [editingLineItemId, isDraft, can.update, can.delete, onStartEditLine, onDeleteLine, submitting],
  )

  return { columns, actions }
}
