'use client'

import React, { useState, useEffect } from 'react'
import { Form, Modal, Row, Col } from 'react-bootstrap'
import ModalActions from '@/components/modals/ModalActions'

const CreateUomModal = ({
  show,
  onHide,
  onSubmit,
  company,
  submitting = false,
}) => {
  const [formData, setFormData] = useState({
    name: '',
    symbol: '',
  })

  useEffect(() => {
    if (show) {
      setFormData({
        name: '',
        symbol: '',
      })
    }
  }, [show])

  const handleChange = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }))
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    onSubmit({
      company: company,
      name: formData.name.trim(),
      symbol: formData.symbol.trim(),
    })
  }

  return (
    <Modal show={show} onHide={onHide} centered size="md">
      <Modal.Header closeButton>
        <Modal.Title>Create UOM</Modal.Title>
      </Modal.Header>
      <Form onSubmit={handleSubmit}>
        <Modal.Body>
          <Row className="g-3">
            <Col md={12}>
              <Form.Group>
                <Form.Label>
                  UOM Name <span className="text-danger">*</span>
                </Form.Label>
                <Form.Control
                  type="text"
                  value={formData.name}
                  onChange={(e) => handleChange('name', e.target.value)}
                  placeholder="e.g. Kilogram"
                  required
                />
              </Form.Group>
            </Col>

            <Col md={12}>
              <Form.Group>
                <Form.Label>
                  Symbol <span className="text-danger">*</span>
                </Form.Label>
                <Form.Control
                  type="text"
                  value={formData.symbol}
                  onChange={(e) => handleChange('symbol', e.target.value)}
                  placeholder="e.g. KG"
                  required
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
            primaryLabel="Create UOM"
            primaryLoading={submitting}
            primaryDisabled={submitting || !formData.name || !formData.symbol}
          />
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default CreateUomModal
