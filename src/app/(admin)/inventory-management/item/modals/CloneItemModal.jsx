'use client'

import React, { useState, useEffect } from 'react'
import { Form, Modal, Row, Col } from 'react-bootstrap'
import ModalActions from '@/components/modals/ModalActions'

const CloneItemModal = ({ show, onHide, onSubmit, item, submitting = false }) => {
  const [formData, setFormData] = useState({
    new_name: '',
  })

  useEffect(() => {
    if (show && item) {
      setFormData({
        new_name: item.name ? `${item.name} (Copy)` : '',
      })
    }
  }, [show, item])

  const handleChange = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }))
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    onSubmit({
      new_name: formData.new_name.trim() || undefined,
    })
  }

  return (
    <Modal show={show} onHide={onHide} centered>
      <Modal.Header closeButton>
        <Modal.Title>Clone Item</Modal.Title>
      </Modal.Header>
      <Form onSubmit={handleSubmit}>
        <Modal.Body>
          <div className="mb-3">
            <span className="text-muted">You are cloning item: </span>
            <strong className="text-dark">
              {item?.name} ({item?.sku})
            </strong>
          </div>
          <Row className="g-3">
            <Col md={12}>
              <Form.Group>
                <Form.Label>New Name (Optional)</Form.Label>
                <Form.Control
                  type="text"
                  value={formData.new_name}
                  onChange={(e) => handleChange('new_name', e.target.value)}
                  placeholder="Leave blank to use original name"
                />
              </Form.Group>
            </Col>
          </Row>
        </Modal.Body>
        <Modal.Footer>
          <ModalActions
            onCancel={onHide}
            cancelDisabled={submitting}
            primaryType="submit"
            primaryLabel="Clone Item"
            primaryLoading={submitting}
            primaryDisabled={submitting}
          />
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default CloneItemModal
