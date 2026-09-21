import { useMemo } from 'react'
import { Form } from 'react-bootstrap'
import GrnLineCostBreakdown from '../components/GrnLineCostBreakdown'

const THIRD_PARTY_HINT = 'Third-party only (a transporter or labour not on the supplier\'s invoice). Freight the supplier charges belongs on the PO as an adjustment.'

export const useGrnLineItemsTableConfig = ({
  isDraft,
  can,
  editingLineItemId,
  lineFormData,
  setLineFormData,
  submitting,
  onStartEditLine,
  onDeleteLine,
  onLineHistory,
}) => {
  const columns = useMemo(
    () => [
      {
        key: 'line_no',
        label: 'Line',
        align: 'center',
        underlineOnHover: true,
        width: 45,
        render: (value) => <span className="font-monospace text-muted">{value || '—'}</span>,
      },
      {
        key: 'po_line_item',
        label: 'PO Line',
        width: 75,
        render: (value, record) => (
          <div className="text-wrap" style={{ whiteSpace: 'normal', minWidth: '75px' }}>
            <span className="font-monospace text-dark d-block">{value || '—'}</span>
            <small className="text-muted fs-11">Line #{record.po_line_no || '—'}</small>
          </div>
        ),
      },
      {
        key: 'item_name',
        label: 'Item Description',
        width: 200,
        render: (value, record) => (
          <div className="text-wrap" style={{ whiteSpace: 'normal', minWidth: '200px' }}>
            <span className="fw-semibold text-dark d-block">{value || '—'}</span>
            <span className="fs-11 text-muted d-block">
              Cat: {record.item_category || '—'} | SKU: <span className="font-monospace text-secondary fw-semibold">{record.item_sku || '—'}</span>
            </span>
          </div>
        ),
      },
      {
        key: 'order_unit',
        label: 'UoM',
        align: 'center',
        width: 50,
        render: (value) => <span className="text-muted fs-12">{value || '—'}</span>,
      },
      {
        key: 'unit_price',
        label: 'Unit Price',
        align: 'right',
        width: 80,
        render: (value) => (
          <span className="font-monospace text-muted">
            {value != null ? Number(value).toLocaleString('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 }) : '0.000'}
          </span>
        ),
      },
      {
        key: 'po_ordered_quantity',
        label: 'Ordered',
        align: 'right',
        width: 80,
        render: (value) => (
          <span className="font-monospace text-muted">
            {value != null ? Number(value).toLocaleString('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 }) : '0.000'}
          </span>
        ),
      },
      {
        key: 'po_received_quantity',
        label: 'Prev Recv',
        align: 'right',
        width: 80,
        render: (value) => (
          <span className="font-monospace text-muted">
            {value != null ? Number(value).toLocaleString('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 }) : '0.000'}
          </span>
        ),
      },
      {
        // "Challan Qty", never bare "Challan": this is the quantity the supplier's challan
        // says was sent, compared against `received_quantity` to flag short deliveries and
        // read by the delivery-wise bill statement. The challan NUMBER is a different
        // thing entirely and lives on the GRN header (`challan_no`) — a column labelled
        // just "Challan" invites a document number to be typed into an accounting figure.
        key: 'challan_quantity',
        label: 'Challan Qty',
        align: 'right',
        width: 95,
        render: (value, record) => {
          if (editingLineItemId === record.id) {
            return (
              <div style={{ minWidth: '75px' }}>
                <Form.Control
                  type="number"
                  step="0.001"
                  min="0"
                  size="sm"
                  className="font-monospace text-end px-1"
                  value={lineFormData.challan_quantity}
                  onChange={(e) => setLineFormData((prev) => ({ ...prev, challan_quantity: e.target.value }))}
                  disabled={submitting}
                  placeholder="—"
                />
              </div>
            )
          }
          if (value == null) return <span className="text-muted">—</span>
          // A short delivery against the challan is flagged so it is chased with the supplier.
          const short = record.received_quantity != null && Number(value) > Number(record.received_quantity)
          return (
            <span className={`font-monospace ${short ? 'text-danger fw-semibold' : 'text-muted'}`}
              title={short ? 'Received less than the challan says' : undefined}>
              {Number(value).toLocaleString('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 })}
            </span>
          )
        },
      },
      {
        key: 'received_quantity',
        label: 'Received',
        align: 'right',
        width: 85,
        render: (value, record) => {
          const isEditing = editingLineItemId === record.id
          if (isEditing) {
            const maxVal = record.po_ordered_quantity || record.ordered_quantity
            return (
              <div style={{ minWidth: '75px' }}>
                <Form.Control
                  type="number"
                  step="0.001"
                  min="0.001"
                  max={maxVal}
                  size="sm"
                  className="font-monospace text-end px-1"
                  value={lineFormData.received_quantity}
                  onChange={(e) => setLineFormData((prev) => ({ ...prev, received_quantity: e.target.value }))}
                  disabled={submitting}
                  placeholder="Qty"
                  required
                />
              </div>
            )
          }
          return (
            <span className="font-monospace fw-semibold text-dark">
              {value != null ? Number(value).toLocaleString('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 }) : '0.000'}
            </span>
          )
        },
      },
      {
        key: 'accepted_quantity',
        label: 'QC (Acc/Rej)',
        align: 'center',
        width: 95,
        render: (_, record) => (
          <div className="font-monospace d-flex justify-content-center gap-1 fs-12">
            <span className="text-success fw-semibold" title="Accepted">
              {record.accepted_quantity != null ? Number(record.accepted_quantity).toFixed(3) : '0.000'}
            </span>
            <span className="text-muted">/</span>
            <span className="text-danger fw-semibold" title="Rejected">
              {record.rejected_quantity != null ? Number(record.rejected_quantity).toFixed(3) : '0.000'}
            </span>
          </div>
        ),
      },
      {
        key: 'transport_cost',
        label: <span title={THIRD_PARTY_HINT}>Transport</span>,
        align: 'right',
        width: 90,
        render: (value, record) => {
          const isEditing = editingLineItemId === record.id
          if (isEditing) {
            return (
              <div style={{ minWidth: '75px' }}>
                <Form.Control
                  type="number"
                  step="0.001"
                  min="0"
                  size="sm"
                  className="font-monospace text-end px-1"
                  value={lineFormData.transport_cost}
                  onChange={(e) => setLineFormData((prev) => ({ ...prev, transport_cost: e.target.value }))}
                  disabled={submitting}
                  placeholder="0.000"
                />
              </div>
            )
          }
          return (
            <span className="font-monospace text-muted">
              {value != null ? Number(value).toLocaleString('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 }) : '0.000'}
            </span>
          )
        },
      },
      {
        key: 'load_unload_cost',
        label: <span title={THIRD_PARTY_HINT}>Load/Unload</span>,
        align: 'right',
        width: 90,
        render: (value, record) => {
          const isEditing = editingLineItemId === record.id
          if (isEditing) {
            return (
              <div style={{ minWidth: '75px' }}>
                <Form.Control
                  type="number"
                  step="0.001"
                  min="0"
                  size="sm"
                  className="font-monospace text-end px-1"
                  value={lineFormData.load_unload_cost}
                  onChange={(e) => setLineFormData((prev) => ({ ...prev, load_unload_cost: e.target.value }))}
                  disabled={submitting}
                  placeholder="0.000"
                />
              </div>
            )
          }
          return (
            <span className="font-monospace text-muted">
              {value != null ? Number(value).toLocaleString('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 }) : '0.000'}
            </span>
          )
        },
      },
      {
        key: 'stock_unit_cost',
        label: <span title="Per unit, as valued in stock: PO price less discount, ± PO adjustments in item cost, + third-party costs">Stock Unit Cost</span>,
        align: 'right',
        width: 95,
        render: (_, record) => (
          editingLineItemId === record.id
            ? <span className="text-muted fs-12">after save</span>
            : <GrnLineCostBreakdown breakdown={record.cost_breakdown} quantity={record.received_quantity} />
        ),
      },
      {
        key: 'remarks',
        label: 'Remarks',
        width: 100,
        render: (value, record) => {
          const isEditing = editingLineItemId === record.id
          if (isEditing) {
            return (
              <div style={{ minWidth: '90px' }}>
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
            <div className="text-wrap text-muted fs-12 text-truncate" style={{ whiteSpace: 'normal', minWidth: '90px', maxWidth: '120px' }} title={value}>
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
        visibleWhen: (row) => editingLineItemId !== row.id && isDraft && can.update ,
        onClick: onDeleteLine,
      },
      {
        key: 'history',
        label: 'View Line History',
        icon: 'solar:history-broken',
        variant: 'soft-secondary',
        visibleWhen: (row) => editingLineItemId !== row.id && can.auditView,
        onClick: onLineHistory,
      },
    ],
    [editingLineItemId, isDraft, can.update, can.auditView, onStartEditLine, onDeleteLine, onLineHistory, submitting],
  )

  return { columns, actions }
}
