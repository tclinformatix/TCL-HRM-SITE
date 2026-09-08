import { useState, useEffect } from 'react'
import { Modal, Form, Row, Col, Spinner, Alert } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { summarizerApi } from '../utils/summarizerApi'

const EditLineItemModal = ({ show, onHide, onSave, lineItem, headerTypeChoices }) => {
  const [headerType, setHeaderType] = useState('')
  const [paidAmount, setPaidAmount] = useState('')
  const [approvedAmount, setApprovedAmount] = useState('')
  const [remarks, setRemarks] = useState('')

  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (show && lineItem) {
      setHeaderType(lineItem.header_type || '')
      setPaidAmount(lineItem.paid !== undefined ? lineItem.paid : '')
      setApprovedAmount(lineItem.approved_amount !== undefined ? lineItem.approved_amount : '')
      setRemarks(lineItem.remarks || '')
      setError('')
    }
  }, [show, lineItem])

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!headerType || paidAmount === '') {
      setError('Please fill in all required fields')
      return
    }

    setSubmitting(true)
    setError('')

    try {
      const payload = {
        header_type: headerType,
        paid: parseFloat(paidAmount),
        remarks: remarks.trim(),
      }

      if (approvedAmount !== '') {
        payload.approved_amount = parseFloat(approvedAmount)
      }

      await summarizerApi.updateLineItem(lineItem.id, payload)
      onSave()
      onHide()
    } catch (err) {
      setError(err.message || 'Failed to update requisition line')
    } finally {
      setSubmitting(false)
    }
  }

  // Format lookup items for UniversalSearchableDropdown
  const headerTypeOptions = Object.entries(headerTypeChoices || {}).map(([key, label]) => ({
    label,
    value: key,
  }))

  return (
    <Modal show={show} onHide={onHide} centered>
      <Modal.Header closeButton className="border-0 pb-0">
        <Modal.Title className="d-flex align-items-center gap-2 text-primary fw-semibold fs-18">
          <IconifyIcon icon="solar:pen-2-bold-duotone" className="fs-22 text-primary" />
          Edit Daily Site Requisition
        </Modal.Title>
      </Modal.Header>

      <Form onSubmit={handleSubmit}>
        <Modal.Body className="py-3">
          {error && (
            <Alert variant="danger" className="d-flex align-items-center gap-2 py-2 px-3 mb-3">
              <IconifyIcon icon="solar:danger-triangle-broken" className="fs-18 flex-shrink-0" />
              <div className="small">{error}</div>
            </Alert>
          )}

          <Row className="g-3">
            {/* Searchable Header Type Select */}
            <Col md={12}>
              <UniversalSearchableDropdown
                options={headerTypeOptions}
                value={headerType}
                onChange={(e) => setHeaderType(e.target.value)}
                disabled={submitting}
                placeholder="Choose Header Type..."
                label={<span className="small fw-semibold text-muted">Header Type <span className="text-danger">*</span></span>}
                showIcon={false}
                compact
                required
              />
            </Col>

            {/* Paid Amount */}
            <Col md={6}>
              <Form.Group controlId="editPaidAmountInput">
                <Form.Label className="small fw-semibold text-muted">
                  Paid Amount (৳) <span className="text-danger">*</span>
                </Form.Label>
                <Form.Control
                  type="number"
                  step="0.01"
                  required
                  placeholder="Enter paid amount"
                  value={paidAmount}
                  onChange={(e) => setPaidAmount(e.target.value)}
                  disabled={submitting}
                  min="0"
                />
              </Form.Group>
            </Col>

            {/* Approved Amount */}
            <Col md={6}>
              <Form.Group controlId="editApprovedAmountInput">
                <Form.Label className="small fw-semibold text-muted">Approved Amount (৳)</Form.Label>
                <Form.Control
                  type="number"
                  step="0.01"
                  placeholder="Enter approved amount"
                  value={approvedAmount}
                  onChange={(e) => setApprovedAmount(e.target.value)}
                  disabled={submitting}
                  min="0"
                />
              </Form.Group>
            </Col>

            {/* Remarks */}
            <Col md={12}>
              <Form.Group controlId="editRemarksInput">
                <Form.Label className="small fw-semibold text-muted">Remarks</Form.Label>
                <Form.Control
                  as="textarea"
                  rows={3}
                  placeholder="Enter remarks (optional)"
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  disabled={submitting}
                />
              </Form.Group>
            </Col>
          </Row>
        </Modal.Body>

        <Modal.Footer className="border-0 pt-0">
          <AppButton variant="outline-secondary" onClick={onHide} disabled={submitting}>
            Cancel
          </AppButton>
          <AppButton variant="primary" type="submit" disabled={submitting}>
            {submitting ? (
              <>
                <Spinner animation="border" size="sm" className="me-2" />
                Updating...
              </>
            ) : (
              <>
                <IconifyIcon icon="solar:diskette-broken" className="me-2" />
                Update Requisition
              </>
            )}
          </AppButton>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default EditLineItemModal
