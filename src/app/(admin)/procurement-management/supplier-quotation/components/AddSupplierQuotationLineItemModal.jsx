'use client'

import { useState, useEffect, useMemo } from 'react'
import { Modal, Form, Row, Col, Spinner } from 'react-bootstrap'
import Button from '@/components/ui/AppButton'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { showToast } from '@/utils/toast'

const AddSupplierQuotationLineItemModal = ({
  show = false,
  onHide = () => { },
  availableRfqLineItems = [],
  onSubmit = () => { },
  submitting = false,
}) => {
  const [rfqLineItemId, setRfqLineItemId] = useState('')
  const [unitPrice, setUnitPrice] = useState('')
  const [vatPercentage, setVatPercentage] = useState('0.000')
  const [aitPercentage, setAitPercentage] = useState('0.000')
  const [discountAmount, setDiscountAmount] = useState('0.000')
  const [notes, setNotes] = useState('')

  // Map available RFQ line items to options format
  const rfqItemOptions = useMemo(() => {
    return availableRfqLineItems.map((item) => {
      const val = String(item.id || item.rfq_line_item_id || item.rfq_line_item || '')
      const name = item.item_name || item.item?.name || item.name || 'Unnamed Item'
      const sku = item.item_sku || item.item?.sku || item.sku || 'No SKU'
      const qty = item.quantity || item.requested_quantity || item.ordered_quantity || 0
      return {
        value: val,
        label: `${name} (${sku}) - Required Qty: ${Number(qty).toFixed(3)}`,
      }
    })
  }, [availableRfqLineItems])

  const totalPrice = useMemo(() => {
    const selectedItem = availableRfqLineItems.find((item) => {
      const itemId = item.id || item.rfq_line_item_id || item.rfq_line_item || ''
      return String(itemId) === String(rfqLineItemId)
    })
    const quantity = Number(selectedItem?.quantity || 0)
    const price = Number(unitPrice || 0)
    const subtotal = quantity * price
    const vatAmount = subtotal * (Number(vatPercentage || 0) / 100)
    const aitAmount = (subtotal + vatAmount) * (Number(aitPercentage || 0) / 100)
    const discount = Number(discountAmount || 0)

    return subtotal + vatAmount - aitAmount - discount
  }, [availableRfqLineItems, rfqLineItemId, unitPrice, vatPercentage, aitPercentage, discountAmount])

  // Reset form fields when modal opens
  useEffect(() => {
    if (show) {
      setRfqLineItemId('')
      setUnitPrice('')
      setVatPercentage('0.000')
      setAitPercentage('0.000')
      setDiscountAmount('0.000')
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

    if (Number(vatPercentage) < 0 || Number(vatPercentage) > 100) {
      showToast('VAT percentage must be between 0 and 100.', 'danger')
      return
    }

    if (Number(aitPercentage) < 0 || Number(aitPercentage) > 100) {
      showToast('AIT percentage must be between 0 and 100.', 'danger')
      return
    }

    if (Number(discountAmount) < 0) {
      showToast('Discount amount must be zero or positive.', 'danger')
      return
    }

    const payload = {
      rfq_line_item_id: Number(rfqLineItemId),
      unit_price: Number(unitPrice).toFixed(3),
      value_added_tax_percentage: Number(vatPercentage).toFixed(3),
      advance_income_tax_percentage: Number(aitPercentage).toFixed(3),
      discount_amount: Number(discountAmount).toFixed(3),
      notes: notes.trim(),
    }

    onSubmit(payload)
  }

  return (
    <Modal show={show} onHide={onHide} centered size="md" backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-18 fw-semibold text-primary d-flex align-items-center gap-2">
          <IconifyIcon icon="solar:list-arrow-down-broken" />
          Add Quotation Line Item
        </Modal.Title>
      </Modal.Header>
      <Form onSubmit={handleSubmit}>
        <Modal.Body>
          <Row className="g-3">
            <Col md={12}>
              <Form.Group>
                <UniversalSearchableDropdown
                  options={rfqItemOptions}
                  value={rfqLineItemId}
                  onChange={(e) => setRfqLineItemId(e.target.value)}
                  label="RFQ Line Item"
                  placeholder="Select RFQ Line Item..."
                  showIcon={false}
                  required
                  disabled={submitting}
                />
              </Form.Group>
            </Col>

            <Col md={6}>
              <Form.Group>
                <Form.Label className="fw-semibold">
                  Unit Price <span className="text-danger">*</span>
                </Form.Label>
                <Form.Control
                  type="number"
                  step="0.001"
                  min="0.00"
                  value={unitPrice}
                  onChange={(e) => setUnitPrice(e.target.value)}
                  placeholder="0.000"
                  required
                  disabled={submitting}
                />
              </Form.Group>
            </Col>

            <Col md={6}>
              <Form.Group>
                <Form.Label className="fw-semibold">Discount Amount</Form.Label>
                <Form.Control
                  type="number"
                  step="0.001"
                  min="0.00"
                  value={discountAmount}
                  onChange={(e) => setDiscountAmount(e.target.value)}
                  placeholder="0.000"
                  disabled={submitting}
                />
              </Form.Group>
            </Col>

            <Col md={6}>
              <Form.Group>
                <Form.Label className="fw-semibold">VAT Percentage (%)</Form.Label>
                <Form.Control
                  type="number"
                  step="0.001"
                  min="0.00"
                  max="100.00"
                  value={vatPercentage}
                  onChange={(e) => setVatPercentage(e.target.value)}
                  placeholder="0.000"
                  disabled={submitting}
                />
              </Form.Group>
            </Col>

            <Col md={6}>
              <Form.Group>
                <Form.Label className="fw-semibold">AIT Percentage (%)</Form.Label>
                <Form.Control
                  type="number"
                  step="0.001"
                  min="0.00"
                  max="100.00"
                  value={aitPercentage}
                  onChange={(e) => setAitPercentage(e.target.value)}
                  placeholder="0.000"
                  disabled={submitting}
                />
              </Form.Group>
            </Col>

            <Col md={12}>
              <Form.Group>
                <Form.Label className="fw-semibold">Total Price</Form.Label>
                <Form.Control
                  type="text"
                  value={totalPrice.toFixed(3)}
                  readOnly
                  className="bg-light fw-semibold font-monospace"
                  aria-label="Calculated total price"
                />
              </Form.Group>
            </Col>

            <Col md={12}>
              <Form.Group>
                <Form.Label className="fw-semibold">Notes</Form.Label>
                <Form.Control
                  as="textarea"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Enter notes/remarks for this offer..."
                  disabled={submitting}
                />
              </Form.Group>
            </Col>
          </Row>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="outline-secondary" size="sm" onClick={onHide} disabled={submitting}>
            Cancel
          </Button>
          <Button variant="primary" size="sm" type="submit" disabled={submitting}>
            {submitting ? (
              <>
                <Spinner size="sm" className="me-1" /> Adding...
              </>
            ) : (
              'Add Item'
            )}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default AddSupplierQuotationLineItemModal
