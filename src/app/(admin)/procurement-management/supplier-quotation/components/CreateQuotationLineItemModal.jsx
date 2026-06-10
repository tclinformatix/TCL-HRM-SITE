'use client'

import { useState, useMemo, useEffect } from 'react'
import { Modal, Form, Spinner } from 'react-bootstrap'
import Button from '@/components/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'
import { showToast } from '@/utils/toast'

const CreateQuotationLineItemModal = ({
  show,
  onHide,
  onSave,
  rfqLineItems = [],
  quotedRfqLineItemIds = [],
  submitting = false,
}) => {
  const [rfqLineItemId, setRfqLineItemId] = useState('')
  const [unitPrice, setUnitPrice] = useState('')
  const [vatPercentage, setVatPercentage] = useState('0')
  const [aitPercentage, setAitPercentage] = useState('0')
  const [discountAmount, setDiscountAmount] = useState('0')
  const [notes, setNotes] = useState('')

  // Filter out RFQ line items that are already quoted
  const availableRfqLineItems = useMemo(() => {
    return rfqLineItems.filter((item) => !quotedRfqLineItemIds.includes(String(item.id)))
  }, [rfqLineItems, quotedRfqLineItemIds])

  // Map to options format for UniversalSearchableDropdown
  const rfqLineItemOptions = useMemo(() => {
    return availableRfqLineItems.map((item) => ({
      value: String(item.id),
      label: `${item.item_name || '—'} (SKU: ${item.item_sku || '—'}, Qty: ${Number(item.quantity || 0).toFixed(3)})`,
    }))
  }, [availableRfqLineItems])

  // Reset form when modal opens/closes
  useEffect(() => {
    if (show) {
      setRfqLineItemId('')
      setUnitPrice('')
      setVatPercentage('0')
      setAitPercentage('0')
      setDiscountAmount('0')
      setNotes('')
    }
  }, [show])

  const handleSubmit = (e) => {
    e.preventDefault()

    if (!rfqLineItemId) {
      showToast('Please select an RFQ line item.', 'danger')
      return
    }
    if (!unitPrice || Number(unitPrice) < 0) {
      showToast('Unit price must be zero or positive.', 'danger')
      return
    }

    const payload = {
      rfq_line_item_id: Number(rfqLineItemId),
      unit_price: Number(unitPrice).toFixed(3),
      value_added_tax_percentage: Number(vatPercentage || 0).toFixed(2),
      advance_income_tax_percentage: Number(aitPercentage || 0).toFixed(2),
      discount_amount: Number(discountAmount || 0).toFixed(3),
      notes: notes.trim() || '',
    }

    onSave(payload)
  }

  return (
    <Modal show={show} onHide={onHide} centered>
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold">Add Line Item</Modal.Title>
      </Modal.Header>
      <Form onSubmit={handleSubmit}>
        <Modal.Body>
          <div className="d-flex flex-column gap-3">
            {/* RFQ Line Item Selector */}
            <UniversalSearchableDropdown
              options={rfqLineItemOptions}
              value={rfqLineItemId}
              label="RFQ Line Item"
              onChange={(e) => setRfqLineItemId(e.target.value)}
              placeholder="Select RFQ Line Item..."
              showIcon={false}
              required
              disabled={submitting}
            />

            {/* Unit Price */}
            <Form.Group>
              <Form.Label className="fw-semibold small">Unit Price <span className="text-danger">*</span></Form.Label>
              <Form.Control
                type="number"
                step="0.001"
                min="0"
                placeholder="Enter unit price..."
                value={unitPrice}
                onChange={(e) => setUnitPrice(e.target.value)}
                required
                disabled={submitting}
              />
            </Form.Group>

            <div className="row g-2">
              {/* VAT */}
              <div className="col-6">
                <Form.Group>
                  <Form.Label className="fw-semibold small">VAT (%)</Form.Label>
                  <Form.Control
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="0.00"
                    value={vatPercentage}
                    onChange={(e) => setVatPercentage(e.target.value)}
                    disabled={submitting}
                  />
                </Form.Group>
              </div>

              {/* AIT */}
              <div className="col-6">
                <Form.Group>
                  <Form.Label className="fw-semibold small">AIT (%)</Form.Label>
                  <Form.Control
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="0.00"
                    value={aitPercentage}
                    onChange={(e) => setAitPercentage(e.target.value)}
                    disabled={submitting}
                  />
                </Form.Group>
              </div>
            </div>

            {/* Discount */}
            <Form.Group>
              <Form.Label className="fw-semibold small">Discount Amount</Form.Label>
              <Form.Control
                type="number"
                step="0.01"
                min="0"
                placeholder="0.000"
                value={discountAmount}
                onChange={(e) => setDiscountAmount(e.target.value)}
                disabled={submitting}
              />
            </Form.Group>

            {/* Notes */}
            <Form.Group>
              <Form.Label className="fw-semibold small">Notes</Form.Label>
              <Form.Control
                as="textarea"
                rows={2}
                placeholder="Enter item notes/remarks..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                disabled={submitting}
              />
            </Form.Group>
          </div>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="light" size="sm" onClick={onHide} disabled={submitting}>
            Cancel
          </Button>
          <Button
            variant="primary"
            size="sm"
            type="submit"
            className="d-inline-flex align-items-center gap-1"
            disabled={submitting}
          >
            {submitting ? (
              <Spinner animation="border" size="sm" className="me-1" />
            ) : (
              <IconifyIcon icon="solar:diskette-broken" className="fs-16" />
            )}
            Save
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default CreateQuotationLineItemModal
