'use client'

import React, { useState, useEffect } from 'react'
import { Form, Modal, Row, Col, Spinner } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import { showToast } from '@/utils/toast'

const UpdateBatchModal = ({
  show,
  onHide,
  onSubmit,
  batch = null,
  submitting = false,
}) => {
  const [formData, setFormData] = useState({
    manufacture_date: '',
    expiry_date: '',
    is_active: true,
  })

  useEffect(() => {
    if (show && batch) {
      setFormData({
        manufacture_date: batch.manufacture_date || '',
        expiry_date: batch.expiry_date || '',
        is_active: batch.is_active !== false,
      })
    }
  }, [show, batch])

  const handleChange = (key, value) => {
    setFormData((prev) => ({
 ...prev,
[key]: value 
}))
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (formData.manufacture_date && new Date(formData.manufacture_date) > new Date()) {
      showToast('Manufacture date cannot be in the future.', 'warning')
      return
    }

    if (formData.manufacture_date && formData.expiry_date) {
      if (new Date(formData.expiry_date) < new Date(formData.manufacture_date)) {
        showToast('Expiry date cannot be earlier than manufacture date.', 'warning')
        return
      }
    }
    onSubmit({
      manufacture_date: formData.manufacture_date || null,
      expiry_date: formData.expiry_date || null,
      is_active: formData.is_active,
    })
  }

  return (
    <Modal show={show} onHide={onHide} centered size="md">
      <Modal.Header closeButton>
        <Modal.Title>Update Batch: {batch?.batch_number}</Modal.Title>
      </Modal.Header>
      <Form onSubmit={handleSubmit}>
        <Modal.Body>
          <Row className="g-3">
            <Col md={6}>
              <Form.Group>
                <Form.Label>Manufacture Date</Form.Label>
                <Form.Control
                  type="date"
                  value={formData.manufacture_date}
                  onChange={(e) => handleChange('manufacture_date', e.target.value)}
                  max={new Date().toISOString().split('T')[0]}
                />
              </Form.Group>
            </Col>

            <Col md={6}>
              <Form.Group>
                <Form.Label>Expiry Date</Form.Label>
                <Form.Control
                  type="date"
                  value={formData.expiry_date}
                  onChange={(e) => handleChange('expiry_date', e.target.value)}
                />
              </Form.Group>
            </Col>

            <Col md={12}>
              <Form.Check
                type="checkbox"
                id="update-batch-active-checkbox"
                label="Is Active"
                checked={formData.is_active}
                onChange={(e) => handleChange('is_active', e.target.checked)}
              />
            </Col>
          </Row>
        </Modal.Body>
        <Modal.Footer>
          <AppButton variant="light" onClick={onHide} disabled={submitting}>
            Cancel
          </AppButton>
          <AppButton
            variant="primary"
            type="submit"
            className="d-inline-flex align-items-center gap-1"
            disabled={submitting}>
            {submitting && <Spinner animation="border" size="sm" />}
            <span>Save Changes</span>
          </AppButton>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default UpdateBatchModal
