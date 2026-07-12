'use client'

import React, { useState, useEffect } from 'react'
import { Form, Modal, Row, Col, Spinner } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'

const CreateWarehouseModal = ({
  show,
  onHide,
  onSubmit,
  warehouseTypeOptions = [],
  projectOptions = [],
  costCenterOptions = [],
  submitting = false,
  initialFilters = {},
}) => {
  const [formData, setFormData] = useState({
    name: '',
    warehouse_type: '',
    project: '',
    cost_center: '',
    address: '',
    is_active: true,
  })

  useEffect(() => {
    if (show) {
      setFormData({
        name: '',
        warehouse_type: initialFilters?.warehouse_type || '',
        project: initialFilters?.project_id || '',
        cost_center: initialFilters?.cost_center_id || '',
        address: '',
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
    if (!formData.name.trim() || !formData.warehouse_type || !formData.project || !formData.address.trim()) {
      return
    }

    const payload = {
      name: formData.name.trim(),
      warehouse_type: formData.warehouse_type,
      project: formData.project,
      cost_center: formData.cost_center || null,
      address: formData.address.trim(),
      is_active: formData.is_active,
    }
    onSubmit(payload)
  }

  return (
    <Modal show={show} onHide={onHide} centered size="md">
      <Modal.Header closeButton>
        <Modal.Title>Create Warehouse</Modal.Title>
      </Modal.Header>
      <Form onSubmit={handleSubmit}>
        <Modal.Body>
          <Row className="g-3">
            <Col md={12}>
              <Form.Group>
                <Form.Label>
                  Warehouse Name <span className="text-danger">*</span>
                </Form.Label>
                <Form.Control
                  type="text"
                  value={formData.name}
                  onChange={(e) => handleChange('name', e.target.value)}
                  placeholder="e.g. Main Warehouse"
                  required
                />
              </Form.Group>
            </Col>

            <Col md={12}>
              <UniversalSearchableDropdown
                label="Warehouse Type"
                required
                options={warehouseTypeOptions}
                value={formData.warehouse_type}
                onChange={(e) => handleChange('warehouse_type', e.target.value)}
                placeholder="Select Warehouse Type"
                showIcon={false}
              />
            </Col>

            <Col md={12}>
              <UniversalSearchableDropdown
                label="Project"
                required
                options={projectOptions}
                value={formData.project}
                onChange={(e) => handleChange('project', e.target.value)}
                placeholder="Select Project"
                showIcon={false}
              />
            </Col>

            <Col md={12}>
              <UniversalSearchableDropdown
                label="Cost Center"
                options={costCenterOptions}
                value={formData.cost_center}
                onChange={(e) => handleChange('cost_center', e.target.value)}
                placeholder="Select Cost Center"
                showIcon={false}
              />
            </Col>

            <Col md={12}>
              <Form.Group>
                <Form.Label>
                  Address <span className="text-danger">*</span>
                </Form.Label>
                <Form.Control
                  as="textarea"
                  rows={3}
                  value={formData.address}
                  onChange={(e) => handleChange('address', e.target.value)}
                  placeholder="Enter warehouse address..."
                  required
                />
              </Form.Group>
            </Col>

            <Col md={12}>
              <Form.Check
                type="checkbox"
                id="warehouse-active-checkbox"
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
            disabled={submitting || !formData.name.trim() || !formData.warehouse_type || !formData.project || !formData.address.trim()}>
            {submitting && <Spinner animation="border" size="sm" />}
            <span>Create Warehouse</span>
          </AppButton>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default CreateWarehouseModal
