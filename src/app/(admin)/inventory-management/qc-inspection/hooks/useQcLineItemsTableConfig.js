import { useMemo } from 'react'
import { Form, Badge } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import CopyButton from '@/components/ui/CopyButton'

export const useQcLineItemsTableConfig = ({
  isEditing = false,
  setLineItemsData = () => {},
  dispositionOptions = [],
  submitting = false,
  canAuditView = false,
  onLineHistory,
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
        label: 'Item',
        width: 160,
        render: (_, record) => (
          <div className="text-wrap" style={{ whiteSpace: 'normal', minWidth: '140px' }}>
            <span className="fw-semibold text-dark d-block">{record.item_name || '—'}</span>
            <span className='d-flex gap-1 justify-content-between'>
              <span className="fs-12 text-muted d-block">
                SKU: <span className="font-monospace text-secondary fw-semibold">{record.item_sku || '—'}</span>
              </span>
              <CopyButton text={record.item_sku} label={'Item SKU'} />
            </span>
            
          </div>
        ),
      },
      {
        key: 'quantity',
        label: 'Qty / Cost',
        align: 'right',
        width: 100,
        render: (_, record) => {
          const qty = record.quantity ?? record.received_quantity ?? 0
          const cost = record.unit_cost ?? record.unit_price ?? 0
          return (
            <div className="text-end font-monospace fs-12">
              <span className="text-dark fw-semibold d-block">
                {Number(qty).toLocaleString('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 })}
              </span>
              <span className="text-muted d-block small">
                Cost: {Number(cost).toLocaleString('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 })}
              </span>
            </div>
          )
        },
      },
      {
        key: 'line_total',
        label: 'Amounts',
        align: 'right',
        width: 110,
        render: (_, record) => {
          const qty = Number(record.quantity ?? record.received_quantity ?? 0)
          const cost = Number(record.unit_cost ?? record.unit_price ?? 0)
          const gross = record.gross_amount != null ? Number(record.gross_amount) : (qty * cost)
          const tax = Number(record.tax_amount ?? 0)
          const total = record.line_total != null ? Number(record.line_total) : (gross + tax)
          return (
            <div className="text-end font-monospace fs-12">
              <span className="fw-semibold text-dark d-block">
                Total: {Number(total).toLocaleString('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 })}
              </span>
              <span className="text-muted d-block small" style={{ fontSize: '12px' }}>
                G: {Number(gross).toFixed(2)} | T: {Number(tax).toFixed(2)}
              </span>
            </div>
          )
        },
      },
      {
        key: 'inspected_quantity',
        label: 'Inspected (Accepted/Rejected)',
        align: 'right',
        width: 120,
        render: (_, record) => {
          if (isEditing) {
            const maxVal = Number(record.quantity ?? record.received_quantity ?? 0)
            return (
              <div className="d-flex flex-column gap-1" style={{ minWidth: '100px' }}>
                <div>
                  <Form.Label className="text-muted mb-0 d-block" style={{ fontSize: '10px' }}>Inspected</Form.Label>
                  <Form.Control
                    type="number"
                    step="0.001"
                    min="0"
                    max={maxVal}
                    size="sm"
                    className="font-monospace text-end px-1"
                    style={{ height: '24px', fontSize: '11px' }}
                    value={record.inspected_quantity}
                    onChange={(e) => handleCellChange(record.line_id, 'inspected_quantity', e.target.value)}
                    disabled={submitting}
                    placeholder="Insp"
                    required
                  />
                </div>
                <div className="d-flex gap-1">
                  <div className="w-50">
                    <Form.Label className="text-muted mb-0 d-block" style={{ fontSize: '10px' }}>Accepted</Form.Label>
                    <Form.Control
                      type="number"
                      step="0.001"
                      min="0"
                      max={Number(record.inspected_quantity || 0)}
                      size="sm"
                      className="font-monospace text-end px-1 w-100"
                      style={{ height: '24px', fontSize: '11px' }}
                      value={record.accepted_quantity}
                      onChange={(e) => handleCellChange(record.line_id, 'accepted_quantity', e.target.value)}
                      disabled={submitting}
                      placeholder="Accepted"
                      required
                    />
                  </div>
                  <div className="w-50">
                    <Form.Label className="text-muted mb-0 d-block" style={{ fontSize: '10px' }}>Rejected</Form.Label>
                    <Form.Control
                      type="number"
                      step="0.001"
                      min="0"
                      size="sm"
                      className="font-monospace text-end px-1 w-100"
                      style={{ height: '24px', fontSize: '11px' }}
                      value={record.rejected_quantity}
                      onChange={(e) => handleCellChange(record.line_id, 'rejected_quantity', e.target.value)}
                      disabled={submitting}
                      placeholder="Rejected"
                      required
                    />
                  </div>
                </div>
              </div>
            )
          }
          return (
            <div className="d-flex flex-column text-end font-monospace fs-12">
              <span className="text-dark d-block">Insp: {Number(record.inspected_quantity || 0).toFixed(3)}</span>
              <span className="text-success small fw-semibold">Accepted: {Number(record.accepted_quantity || 0).toFixed(3)}</span>
              {/* <span className="text-muted mx-1">/</span> */}
              <span className="text-danger small fw-semibold">Rejected: {Number(record.rejected_quantity || 0).toFixed(3)}</span>
            </div>
          )
        },
      },
      {
        key: 'disposition',
        label: 'Disposition / Adj.',
        align: 'center',
        width: 130,
        render: (_, record) => {
          if (isEditing) {
            return (
              <div className="d-flex flex-column gap-1" style={{ minWidth: '110px' }}>
                <div>
                  <Form.Label className="text-muted mb-0 d-block text-start" style={{ fontSize: '10px' }}>Disposition</Form.Label>
                  <UniversalSearchableDropdown
                    options={dispositionOptions}
                    value={record.disposition}
                    onChange={(e) => handleCellChange(record.line_id, 'disposition', e.target.value)}
                    placeholder="Select"
                    showIcon={false}
                    disabled={submitting}
                    compact
                  />
                </div>
                <div>
                  <Form.Label className="text-muted mb-0 d-block text-start" style={{ fontSize: '10px' }}>Price Adj.</Form.Label>
                  <Form.Control
                    type="number"
                    step="0.001"
                    size="sm"
                    className="font-monospace text-end px-1"
                    style={{ height: '24px', fontSize: '11px' }}
                    value={record.price_adjustment}
                    onChange={(e) => handleCellChange(record.line_id, 'price_adjustment', e.target.value)}
                    disabled={submitting}
                    placeholder="Price Adj"
                  />
                </div>
              </div>
            )
          }
          const dispVal = record.disposition_display || record.disposition
          let badge = null
          if (dispVal) {
            let bg = 'secondary'
            const upper = dispVal.toUpperCase()
            if (upper.includes('ACCEPT')) bg = 'success'
            else if (upper.includes('REJECT')) bg = 'danger'
            else if (upper.includes('REWORK')) bg = 'warning'
            badge = (
              <Badge bg={bg} className="fw-semibold mb-0.5" style={{ fontSize: '12px', padding: '2px 6px' }}>
                {dispVal}
              </Badge>
            )
          }
          return (
            <div className="d-inline-flex flex-column align-items-center text-center font-monospace fs-12">
              {badge}
              <span className="text-muted d-block small" style={{ fontSize: '12px' }}>
                Adj: {Number(record.price_adjustment || 0).toFixed(3)}
              </span>
            </div>
          )
        },
      },
      {
        key: 'defect_reason',
        label: 'Defect Reason / Remarks',
        width: 120,
        render: (_, record) => {
          if (isEditing) {
            return (
              <div className="d-flex flex-column gap-1" style={{ minWidth: '100px' }}>
                <div>
                  <Form.Label className="text-muted mb-0 d-block" style={{ fontSize: '10px' }}>Defect Reason</Form.Label>
                  <Form.Control
                    as="textarea"
                    rows={1}
                    size="sm"
                    className="px-1 py-0.5"
                    style={{ fontSize: '11px' }}
                    value={record.defect_reason || ''}
                    onChange={(e) => handleCellChange(record.line_id, 'defect_reason', e.target.value)}
                    disabled={submitting}
                    placeholder="Reason"
                  />
                </div>
                <div>
                  <Form.Label className="text-muted mb-0 d-block" style={{ fontSize: '10px' }}>Remarks</Form.Label>
                  <Form.Control
                    as="textarea"
                    rows={1}
                    size="sm"
                    className="px-1 py-0.5"
                    style={{ fontSize: '11px' }}
                    value={record.remarks || ''}
                    onChange={(e) => handleCellChange(record.line_id, 'remarks', e.target.value)}
                    disabled={submitting}
                    placeholder="Remarks"
                  />
                </div>
              </div>
            )
          }
          return (
            <div className="text-wrap text-muted fs-12" style={{ whiteSpace: 'normal', minWidth: '100px', maxWidth: '180px' }}>
              {record.defect_reason && (
                <div className="text-truncate" title={record.defect_reason}>
                  <strong>Reason:</strong> {record.defect_reason}
                </div>
              )}
              {record.remarks && (
                <div className="text-truncate" title={record.remarks}>
                  <strong>Remarks:</strong> {record.remarks}
                </div>
              )}
              {!record.defect_reason && !record.remarks && '—'}
            </div>
          )
        },
      },
    ],
    [isEditing, dispositionOptions, submitting]
  )

  const actions = useMemo(
    () => [
      {
        key: 'history',
        label: 'View Line History',
        icon: 'solar:history-broken',
        variant: 'soft-secondary',
        visibleWhen: () => !isEditing && canAuditView,
        onClick: onLineHistory,
      },
    ],
    [isEditing, canAuditView, onLineHistory]
  )

  return { columns, actions }
}
