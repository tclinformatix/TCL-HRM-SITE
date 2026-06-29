'use client'

import { useState, useEffect } from 'react'
import { Modal, Form } from 'react-bootstrap'
import Button from '@/components/ui/AppButton'

const RaisedRequisitionEditModal = ({
  show = false,
  onHide = () => {},
  onSave = () => {},
  record = null,
  submitting = false,
}) => {
  const [remarks, setRemarks] = useState('')

  useEffect(() => {
    if (record) {
      setRemarks(record.remarks || '')
    } else {
      setRemarks('')
    }
  }, [record, show])

  const handleSubmit = (e) => {
    e.preventDefault()
    onSave({ remarks })
  }

  return (
    <Modal show={show} onHide={onHide} centered>
      <Modal.Header closeButton>
        <Modal.Title className="fs-18">Edit Remarks</Modal.Title>
      </Modal.Header>
      <Form onSubmit={handleSubmit}>
        <Modal.Body>

          <Form.Group className="mb-3" controlId="raisedRequisitionRemarks">
            <Form.Label>Remarks</Form.Label>
            <Form.Control
              as="textarea"
              rows={3}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Enter remarks..."
            />
          </Form.Group>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="light" onClick={onHide} disabled={submitting}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" disabled={submitting}>
            {submitting ? 'Saving...' : 'Save Changes'}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default RaisedRequisitionEditModal
