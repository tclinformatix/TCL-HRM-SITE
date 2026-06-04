'use client'

import { useState, useEffect } from 'react'
import { Modal, Button, Form, Alert } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

const RaiseForPoModal = ({
  show = false,
  onHide = () => {},
  onSave = () => {},
  requisition = null,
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
      requisition_id: requisition.id,
      raise_entire: true,
      remarks,
    })
  }

  return (
    <Modal show={show} onHide={onHide} centered>
      <Modal.Header closeButton className="border-0 pb-0">
        <Modal.Title className="fs-18 text-primary d-flex align-items-center gap-2">
          <IconifyIcon icon="solar:cart-large-bold-duotone" className="fs-22 text-primary" />
          Raise Requisition for PO
        </Modal.Title>
      </Modal.Header>
      <Form onSubmit={handleSubmit}>
        <Modal.Body className="pt-2">
          {error && <Alert variant="danger" className="py-2 small">{error}</Alert>}

          <p className="text-muted mb-3 fs-13">
            You are raising the entire requisition for a Purchase Order. This action will initiate the procurement workflow for the items.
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
              <span className="text-muted">Total Amount:</span>
              <span className="fw-semibold text-dark">
                ৳{requisition?.total_amount ? Number(requisition.total_amount).toLocaleString('en-US', { minimumFractionDigits: 2 }) : '0.00'}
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
              placeholder="Enter remarks (e.g. API test / raise entire req)..."
              className="fs-13"
            />
          </Form.Group>
        </Modal.Body>
        <Modal.Footer className="border-0 pt-0">
          <Button variant="light" size="sm" onClick={onHide} disabled={submitting}>
            Cancel
          </Button>
          <Button variant="primary" size="sm" type="submit" disabled={submitting} className="d-inline-flex align-items-center justify-content-center gap-1">
            {submitting ? (
              <>
                <span className="spinner-border spinner-border-sm" />
                Raising...
              </>
            ) : (
              <>
                <IconifyIcon icon="solar:file-send-broken" className="fs-16" />
                Raise for PO
              </>
            )}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default RaiseForPoModal
