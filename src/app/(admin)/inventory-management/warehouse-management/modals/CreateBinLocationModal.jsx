'use client'

import React, { useState, useEffect } from 'react'
import { Form, Modal, Row, Col, Spinner } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'

const CreateBinLocationModal = ({
  show,
  onHide,
  onSubmit,
  warehouseId,
  warehouseCode = '',
  warehouseName = '',
  submitting = false,
}) => {
  const [formData, setFormData] = useState({
    name: '',
    is_active: true,
  })

  useEffect(() => {
    if (show) {
      setFormData({
        name: '',
        is_active: true,
      })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [show])

  const handleChange = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }))
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!formData.name.trim() || !warehouseId) {
      return
    }

    const payload = {
      warehouse: warehouseId,
      name: formData.name.trim(),
      is_active: formData.is_active,
    }
    onSubmit(payload)
  }

  const warehouseLabel = warehouseName
    ? `${warehouseCode ? `${warehouseCode} - ` : ''}${warehouseName}`
    : warehouseCode || '—'

  return (
    <Modal show={show} onHide={onHide} centered size="md">
      <Modal.Header closeButton>
        <Modal.Title>Create Bin Location</Modal.Title>
      </Modal.Header>
      <Form onSubmit={handleSubmit}>
        <Modal.Body>
          <Row className="g-3">
            <Col md={12}>
              <Form.Group>
                <Form.Label>Warehouse</Form.Label>
                <Form.Control type="text" value={warehouseLabel} disabled className="bg-light" />
              </Form.Group>
            </Col>

            <Col md={12}>
              <Form.Group>
                <Form.Label>
                  Bin Location Name <span className="text-danger">*</span>
                </Form.Label>
                <Form.Control
                  type="text"
                  value={formData.name}
                  onChange={(e) => handleChange('name', e.target.value)}
                  placeholder="e.g. Rack A - Shelf 1"
                  required
                />
              </Form.Group>
            </Col>

            <Col md={12}>
              <Form.Check
                type="checkbox"
                id="bin-active-checkbox"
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
            disabled={submitting || !formData.name || !warehouseId}>
            {submitting && <Spinner animation="border" size="sm" />}
            <span>Create Bin Location</span>
          </AppButton>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default CreateBinLocationModal
