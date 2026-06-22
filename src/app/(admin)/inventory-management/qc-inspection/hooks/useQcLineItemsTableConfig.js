import { useMemo } from 'react'
import { Form, Badge } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'

export const useQcLineItemsTableConfig = ({
  isEditing = false,
  setLineItemsData = () => {},
  dispositionOptions = [],
  submitting = false,
}) => {
  const handleCellChange = (lineId, field, value) => {
    setLineItemsData((prev) => {
      return prev.map((item) => {
        if (item.line_id === lineId) {
          const updatedItem = { ...item, [field]: value }

          // Auto calculate rejected_quantity = inspected_quantity - accepted_quantity
          if (field === 'inspected_quantity' || field === 'accepted_quantity') {
            const inspected = Number(updatedItem.inspected_quantity || 0)
            const accepted = Number(updatedItem.accepted_quantity || 0)
            if (inspected >= accepted) {
              updatedItem.rejected_quantity = String((inspected - accepted).toFixed(3))
            } else {
              updatedItem.rejected_quantity = '0.000'
            }
          }
          return updatedItem
        }
        return item
      })
    })
  }

  const columns = useMemo(
    () => [
      {
        key: 'item_name',
        label: 'Item Description',
        width: 180,
        render: (value, record) => (
          <div className="text-wrap" style={{ whiteSpace: 'normal', minWidth: '160px' }}>
            <span className="fw-semibold text-dark d-block">{record.item_name || '—'}</span>
            <small className="text-muted font-monospace">{record.item_sku || '—'}</small>
          </div>
        ),
      },
      {
        key: 'received_quantity',
        label: 'Received Qty',
        align: 'right',
        width: 100,
        render: (value, record) => (
          <span className="font-monospace text-muted fw-semibold">
            {Number(record.received_quantity || 0).toFixed(3)}
          </span>
        ),
      },
      {
        key: 'inspected_quantity',
        label: 'Inspected Qty',
        align: 'right',
        width: 120,
        render: (value, record) => {
          if (isEditing) {
            return (
              <div style={{ minWidth: '100px' }}>
                <Form.Control
                  type="number"
                  step="0.001"
                  min="0"
                  max={Number(record.received_quantity || 0)}
                  size="sm"
                  className="font-monospace text-end"
                  value={record.inspected_quantity}
                  onChange={(e) => handleCellChange(record.line_id, 'inspected_quantity', e.target.value)}
                  disabled={submitting}
                  placeholder="0.000"
                  required
                />
              </div>
            )
          }
          return (
            <span className="font-monospace text-dark">
              {Number(record.inspected_quantity || 0).toFixed(3)}
            </span>
          )
        },
      },
      {
        key: 'accepted_quantity',
        label: 'Accepted Qty',
        align: 'right',
        width: 120,
        render: (value, record) => {
          if (isEditing) {
            return (
              <div style={{ minWidth: '100px' }}>
                <Form.Control
                  type="number"
                  step="0.001"
                  min="0"
                  max={Number(record.inspected_quantity || 0)}
                  size="sm"
                  className="font-monospace text-end"
                  value={record.accepted_quantity}
                  onChange={(e) => handleCellChange(record.line_id, 'accepted_quantity', e.target.value)}
                  disabled={submitting}
                  placeholder="0.000"
                  required
                />
              </div>
            )
          }
          return (
            <span className="font-monospace text-success fw-semibold">
              {Number(record.accepted_quantity || 0).toFixed(3)}
            </span>
          )
        },
      },
      {
        key: 'rejected_quantity',
        label: 'Rejected Qty',
        align: 'right',
        width: 120,
        render: (value, record) => {
          if (isEditing) {
            return (
              <div style={{ minWidth: '100px' }}>
                <Form.Control
                  type="number"
                  step="0.001"
                  min="0"
                  size="sm"
                  className="font-monospace text-end"
                  value={record.rejected_quantity}
                  onChange={(e) => handleCellChange(record.line_id, 'rejected_quantity', e.target.value)}
                  disabled={submitting}
                  placeholder="0.000"
                  required
                />
              </div>
            )
          }
          return (
            <span className="font-monospace text-danger fw-semibold">
              {Number(record.rejected_quantity || 0).toFixed(3)}
            </span>
          )
        },
      },
      {
        key: 'disposition',
        label: 'Disposition',
        align: 'center',
        width: 180,
        render: (value, record) => {
          if (isEditing) {
            return (
              <div style={{ minWidth: '160px' }}>
                <UniversalSearchableDropdown
                  options={dispositionOptions}
                  value={record.disposition}
                  onChange={(e) => handleCellChange(record.line_id, 'disposition', e.target.value)}
                  placeholder="Select"
                  showIcon={false}
                  disabled={submitting}
                />
              </div>
            )
          }
          const dispVal = record.disposition_display || record.disposition
          if (!dispVal) return <span className="text-muted">—</span>

          let bg = 'secondary'
          const upper = dispVal.toUpperCase()
          if (upper.includes('ACCEPT')) bg = 'success'
          else if (upper.includes('REJECT')) bg = 'danger'
          else if (upper.includes('REWORK')) bg = 'warning'

          return (
            <Badge bg={bg} className="fw-semibold">
              {dispVal}
            </Badge>
          )
        },
      },
      {
        key: 'price_adjustment',
        label: 'Price Adj.',
        align: 'right',
        width: 110,
        render: (value, record) => {
          if (isEditing) {
            return (
              <div style={{ minWidth: '90px' }}>
                <Form.Control
                  type="number"
                  step="0.001"
                  size="sm"
                  className="font-monospace text-end"
                  value={record.price_adjustment}
                  onChange={(e) => handleCellChange(record.line_id, 'price_adjustment', e.target.value)}
                  disabled={submitting}
                  placeholder="0.000"
                />
              </div>
            )
          }
          return (
            <span className="font-monospace text-muted">
              {Number(record.price_adjustment || 0).toFixed(3)}
            </span>
          )
        },
      },
      {
        key: 'defect_reason',
        label: 'Defect Reason',
        width: 180,
        render: (value, record) => {
          if (isEditing) {
            return (
              <div style={{ minWidth: '150px' }}>
                <Form.Control
                  as="textarea"
                  rows={2}
                  size="sm"
                  value={record.defect_reason || ''}
                  onChange={(e) => handleCellChange(record.line_id, 'defect_reason', e.target.value)}
                  disabled={submitting}
                  placeholder="Reason"
                />
              </div>
            )
          }
          return (
            <div className="text-wrap text-muted" style={{ whiteSpace: 'normal', minWidth: '150px' }}>
              {record.defect_reason || '—'}
            </div>
          )
        },
      },
      {
        key: 'remarks',
        label: 'Remarks',
        width: 180,
        render: (value, record) => {
          if (isEditing) {
            return (
              <div style={{ minWidth: '150px' }}>
                <Form.Control
                  as="textarea"
                  rows={2}
                  size="sm"
                  value={record.remarks || ''}
                  onChange={(e) => handleCellChange(record.line_id, 'remarks', e.target.value)}
                  disabled={submitting}
                  placeholder="Remarks"
                />
              </div>
            )
          }
          return (
            <div className="text-wrap text-muted" style={{ whiteSpace: 'normal', minWidth: '150px' }}>
              {record.remarks || '—'}
            </div>
          )
        },
      },
    ],
    [isEditing, dispositionOptions, submitting]
  )

  return { columns }
}
