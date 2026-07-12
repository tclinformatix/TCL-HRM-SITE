'use client'

import React, { useState, useEffect } from 'react'
import { Form, Modal, Row, Col, Spinner } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'

const CreateBinLocationModal = ({
  show,
  onHide,
  onSubmit,
  warehouseOptions = [],
  submitting = false,
  initialFilters = {},
}) => {
  const [formData, setFormData] = useState({
    warehouse: '',
    name: '',
    is_active: true,
  })

  useEffect(() => {
    if (show) {
      setFormData({
        warehouse: initialFilters?.warehouse_id || '',
        name: '',
        is_active: initialFilters?.is_active !== 'false',
      })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [show])

  const handleChange = (key, value) => {
    setFormData((prev) => ({
 ...prev,
[key]: value 
}))
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!formData.name.trim() || !formData.warehouse) {
      return
    }

    const payload = {
      warehouse: formData.warehouse,
      name: formData.name.trim(),
      is_active: formData.is_active,
    }
    onSubmit(payload)
  }

  return (
    <Modal show={show} onHide={onHide} centered size="md">
      <Modal.Header closeButton>
        <Modal.Title>Create Bin Location</Modal.Title>
      </Modal.Header>
      <Form onSubmit={handleSubmit}>
        <Modal.Body>
          <Row className="g-3">
            <Col md={12}>
              <UniversalSearchableDropdown
                label="Warehouse"
                required
                options={warehouseOptions}
                value={formData.warehouse}
                onChange={(e) => handleChange('warehouse', e.target.value)}
                placeholder="Select Warehouse"
                showIcon={false}
              />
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
            disabled={submitting || !formData.name || !formData.warehouse}>
            {submitting && <Spinner animation="border" size="sm" />}
            <span>Create Bin Location</span>
          </AppButton>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default CreateBinLocationModal
