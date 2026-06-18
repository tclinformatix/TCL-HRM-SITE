'use client'

import React, { useState, useEffect } from 'react'
import { Form, Modal, Row, Col, Spinner } from 'react-bootstrap'
import AppButton from '@/components/AppButton'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'

const CreateCategoryModal = ({
  show,
  onHide,
  onSubmit,
  company,
  parentCategoryOptions = [],
  valuationMethodOptions = [],
  accountOptions = [],
  submitting = false,
  error = '',
  initialFilters = {},
}) => {
  const [formData, setFormData] = useState({
    code: '',
    name: '',
    parent: '',
    valuation_method: 'WEIGHTED_AVG',
    inventory_account: '',
    cogs_account: '',
    adjustment_account: '',
    is_active: true,
    category_priority: 10,
  })

  useEffect(() => {
    if (show) {
      setFormData({
        code: '',
        name: '',
        parent: initialFilters?.parent_id || '',
        valuation_method: initialFilters?.valuation_method || 'WEIGHTED_AVG',
        inventory_account: '',
        cogs_account: '',
        adjustment_account: '',
        is_active: initialFilters?.is_active === 'false' ? false : true,
        category_priority: 10,
      })
    }
  }, [show, initialFilters])

  const handleChange = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }))
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    onSubmit({
      code: formData.code.trim(),
      company: company,
      name: formData.name.trim(),
      parent: formData.parent ? formData.parent : null,
      valuation_method: formData.valuation_method,
      inventory_account: formData.inventory_account ? formData.inventory_account : null,
      cogs_account: formData.cogs_account ? formData.cogs_account : null,
      adjustment_account: formData.adjustment_account ? formData.adjustment_account : null,
      is_active: formData.is_active,
      category_priority: Number(formData.category_priority) || 0,
    })
  }

  return (
    <Modal show={show} onHide={onHide} centered size="lg">
      <Modal.Header closeButton>
        <Modal.Title>Create Item Category</Modal.Title>
      </Modal.Header>
      <Form onSubmit={handleSubmit}>
        <Modal.Body>
          {error && <div className="alert alert-danger py-2 small">{error}</div>}

          <Row className="g-3">
            <Col md={6}>
              <Form.Group>
                <Form.Label>
                  Code <span className="text-danger">*</span>
                </Form.Label>
                <Form.Control
                  type="text"
                  value={formData.code}
                  onChange={(e) => handleChange('code', e.target.value)}
                  placeholder="e.g. ELEC"
                  required
                />
              </Form.Group>
            </Col>

            <Col md={6}>
              <Form.Group>
                <Form.Label>
                  Name <span className="text-danger">*</span>
                </Form.Label>
                <Form.Control
                  type="text"
                  value={formData.name}
                  onChange={(e) => handleChange('name', e.target.value)}
                  placeholder="e.g. Electronics"
                  required
                />
              </Form.Group>
            </Col>

            <Col md={6}>
              <UniversalSearchableDropdown
                label="Parent Category"
                options={parentCategoryOptions}
                value={formData.parent}
                onChange={(e) => handleChange('parent', e.target.value)}
                placeholder="Select parent category (optional)..."
                showIcon={false}
              />
            </Col>

            <Col md={6}>
              <UniversalSearchableDropdown
                label="Valuation Method"
                required
                options={valuationMethodOptions}
                value={formData.valuation_method}
                onChange={(e) => handleChange('valuation_method', e.target.value)}
                placeholder="Select valuation method..."
                showIcon={false}
              />
            </Col>

            <Col md={4}>
              <UniversalSearchableDropdown
                label="Inventory Account"
                options={accountOptions}
                value={formData.inventory_account}
                onChange={(e) => handleChange('inventory_account', e.target.value)}
                placeholder="Select inventory account..."
                showIcon={false}
              />
            </Col>

            <Col md={4}>
              <UniversalSearchableDropdown
                label="COGS Account"
                options={accountOptions}
                value={formData.cogs_account}
                onChange={(e) => handleChange('cogs_account', e.target.value)}
                placeholder="Select COGS account..."
                showIcon={false}
              />
            </Col>

            <Col md={4}>
              <UniversalSearchableDropdown
                label="Adjustment Account"
                options={accountOptions}
                value={formData.adjustment_account}
                onChange={(e) => handleChange('adjustment_account', e.target.value)}
                placeholder="Select adjustment account..."
                showIcon={false}
              />
            </Col>

            <Col md={6}>
              <Form.Group>
                <Form.Label>Category Priority</Form.Label>
                <Form.Control
                  type="number"
                  value={formData.category_priority}
                  onChange={(e) => handleChange('category_priority', e.target.value)}
                  placeholder="e.g. 10"
                />
              </Form.Group>
            </Col>

            <Col md={6} className="d-flex align-items-center mt-4 pt-2">
              <Form.Group>
                <Form.Check
                  type="switch"
                  id="category-active-switch"
                  label="Is Active"
                  checked={formData.is_active}
                  onChange={(e) => handleChange('is_active', e.target.checked)}
                />
              </Form.Group>
            </Col>
          </Row>
        </Modal.Body>
        <Modal.Footer>
          <AppButton variant="light" onClick={onHide} disabled={submitting}>
            Cancel
          </AppButton>
          <AppButton variant="primary" type="submit" disabled={submitting || !formData.code || !formData.name}>
            {submitting ? <Spinner animation="border" size="sm" className="me-1" /> : null}
            Create Category
          </AppButton>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default CreateCategoryModal
