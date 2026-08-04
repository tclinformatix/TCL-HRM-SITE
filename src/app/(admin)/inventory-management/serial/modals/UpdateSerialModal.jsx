'use client'

import React, { useState, useEffect } from 'react'
import { Form, Modal, Row, Col } from 'react-bootstrap'
import ModalActions from '@/components/modals/ModalActions'

const UpdateSerialModal = ({
  show,
  onHide,
  onSubmit,
  serial = null,
  submitting = false,
}) => {
  const [formData, setFormData] = useState({
    status: 'AVAILABLE',
    is_active: true,
  })

  useEffect(() => {
    if (show && serial) {
      setFormData({
        status: serial.status || 'AVAILABLE',
        is_active: serial.is_active !== false,
      })
    }
  }, [show, serial])

  const handleChange = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }))
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    onSubmit({
      status: formData.status,
      is_active: formData.is_active,
    })
  }

  const statusOptions = [
    { value: 'AVAILABLE', label: 'Available' },
    { value: 'RESERVED', label: 'Reserved' },
    { value: 'SOLD', label: 'Sold' },
    { value: 'DAMAGED', label: 'Damaged' },
    { value: 'SCRAPPED', label: 'Scrapped' },
  ]

  return (
    <Modal show={show} onHide={onHide} centered size="md">
      <Modal.Header closeButton>
        <Modal.Title>Update Serial: {serial?.serial_no}</Modal.Title>
      </Modal.Header>
      <Form onSubmit={handleSubmit}>
        <Modal.Body>
          <Row className="g-3">
            <Col md={12}>
              <Form.Group>
                <Form.Label>Status</Form.Label>
                <Form.Select
                  value={formData.status}
                  onChange={(e) => handleChange('status', e.target.value)}
                >
                  {statusOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </Form.Select>
              </Form.Group>
            </Col>

            <Col md={12}>
              <Form.Check
                type="checkbox"
                id="update-serial-active-checkbox"
                label="Is Active"
                checked={formData.is_active}
                onChange={(e) => handleChange('is_active', e.target.checked)}
              />
            </Col>
          </Row>
        </Modal.Body>
        <Modal.Footer>
          <ModalActions
            onCancel={onHide}
            cancelDisabled={submitting}
            primaryType="submit"
            primaryLabel="Save Changes"
            primaryLoading={submitting}
            primaryDisabled={submitting}
          />
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default UpdateSerialModal
