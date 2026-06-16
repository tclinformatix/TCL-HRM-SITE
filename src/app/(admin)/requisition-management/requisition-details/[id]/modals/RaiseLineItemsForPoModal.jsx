'use client'

import { useState, useEffect } from 'react'
import { Modal, Form, Alert } from 'react-bootstrap'
import AppButton from '@/components/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

const RaiseLineItemsForPoModal = ({
  show = false,
  onHide = () => {},
  onSave = () => {},
  requisition = null,
  selectedLineCount = 0,
  submitting = false,
  error = '',
}) => {
  const [remarks, setRemarks] = useState('')

  // Reset form when modal opens/closes
  useEffect(() => {
    if (show) {
      setRemarks('')
    }
  }, [show])

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!requisition?.id) return

    onSave({
      remarks,
    })
  }

  return (
    <Modal show={show} onHide={onHide} centered>
      <Modal.Header closeButton className="border-0 pb-0">
        <Modal.Title className="fs-18 text-primary d-flex align-items-center gap-2">
          <IconifyIcon icon="solar:cart-large-bold-duotone" className="fs-22 text-primary" />
          Raise Selected Line Items for PO
        </Modal.Title>
      </Modal.Header>
      <Form onSubmit={handleSubmit}>
        <Modal.Body className="pt-2">
          {error && <Alert variant="danger" className="py-2 small">{error}</Alert>}

          <p className="text-muted mb-3 fs-13">
            You are raising the selected line items of this requisition for a Purchase Order. This action will initiate the procurement workflow for the selected items.
          </p>

          <div className="bg-light p-3 rounded mb-3 border">
            <div className="d-flex justify-content-between mb-1.5 fs-13">
              <span className="text-muted">Requisition No:</span>
              <span className="fw-semibold text-dark">{requisition?.requisition_no || '—'}</span>
            </div>
            <div className="d-flex justify-content-between mb-1.5 fs-13">
              <span className="text-muted">Project Name:</span>
              <span className="fw-medium text-dark text-end" style={{ maxWidth: '70%' }}>{requisition?.project_name || '—'}</span>
            </div>
            <div className="d-flex justify-content-between fs-13">
              <span className="text-muted">Selected Line Items:</span>
              <span className="fw-semibold text-primary">
                {selectedLineCount} item(s) selected
              </span>
            </div>
          </div>

          <Form.Group className="mb-3" controlId="raiseForPoRemarks">
            <Form.Label className="fw-semibold fs-13 text-dark">Remarks</Form.Label>
            <Form.Control
              as="textarea"
              rows={3}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Enter remarks..."
              className="fs-13"
            />
          </Form.Group>
        </Modal.Body>
        <Modal.Footer className="border-0 pt-0">
          <AppButton variant="light" size="sm" onClick={onHide} disabled={submitting}>
            Cancel
          </AppButton>
          <AppButton variant="primary" size="sm" type="submit" disabled={submitting}>
            {submitting ? (
              <>
                <span className="spinner-border spinner-border-sm me-2" />
                Raising...
              </>
            ) : (
              <>
                <IconifyIcon icon="solar:file-send-broken" className="me-1.5" />
                Raise Selected for PO
              </>
            )}
          </AppButton>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default RaiseLineItemsForPoModal
