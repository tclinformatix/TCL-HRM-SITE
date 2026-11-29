'use client'

import React, { useState, useEffect } from 'react'
import { Form, Modal, Row, Col } from 'react-bootstrap'
import ModalActions from '@/components/modals/ModalActions'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'

const CreateCategoryModal = ({
  show,
  onHide,
  onSubmit,
  company,
  parentCategoryOptions = [],
  parentCategoryDropdown = {},
  valuationMethodOptions = [],
  accountOptions = [],
  accountDropdown = {},
  submitting = false,
  initialFilters = {},
}) => {
  const [formData, setFormData] = useState({
    name: '',
    parent: '',
    valuation_method: 'WEIGHTED_AVG',
    inventory_account: '',
    cogs_account: '',
    adjustment_account: '',
    wip_account: '',
    direct_cost_account: '',
    is_active: true,
    category_priority: 10,
  })

  useEffect(() => {
    if (show) {
      setFormData({
        name: '',
        parent: initialFilters?.parent_id || '',
        valuation_method: initialFilters?.valuation_method || 'WEIGHTED_AVG',
        inventory_account: '',
        cogs_account: '',
        adjustment_account: '',
        wip_account: '',
        direct_cost_account: '',
        is_active: initialFilters?.is_active === 'false' ? false : true,
        category_priority: 10,
      })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [show])

  const handleChange = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }))
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    onSubmit({
      company: company,
      name: formData.name.trim(),
      parent: formData.parent ? formData.parent : null,
      valuation_method: formData.valuation_method,
      inventory_account: formData.inventory_account ? formData.inventory_account : null,
      cogs_account: formData.cogs_account ? formData.cogs_account : null,
      adjustment_account: formData.adjustment_account ? formData.adjustment_account : null,
      wip_account: formData.wip_account ? formData.wip_account : null,
      direct_cost_account: formData.direct_cost_account ? formData.direct_cost_account : null,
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
          <Row className="g-3">
            <Col md={12}>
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
                {...parentCategoryDropdown}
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
                {...accountDropdown}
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
                {...accountDropdown}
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
                {...accountDropdown}
                options={accountOptions}
                value={formData.adjustment_account}
                onChange={(e) => handleChange('adjustment_account', e.target.value)}
                placeholder="Select adjustment account..."
                showIcon={false}
              />
            </Col>

            <Col md={4}>
              <UniversalSearchableDropdown
                label="WIP Account"
                {...accountDropdown}
                options={accountOptions}
                value={formData.wip_account}
                onChange={(e) => handleChange('wip_account', e.target.value)}
                placeholder="Select WIP account..."
                showIcon={false}
              />
            </Col>

            <Col md={4}>
              <UniversalSearchableDropdown
                label="Direct Cost Account"
                {...accountDropdown}
                options={accountOptions}
                value={formData.direct_cost_account}
                onChange={(e) => handleChange('direct_cost_account', e.target.value)}
                placeholder="Select direct cost account..."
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
          <ModalActions
            onCancel={onHide}
            cancelDisabled={submitting}
            primaryType="submit"
            primaryLabel="Create Category"
            primaryLoading={submitting}
            primaryDisabled={submitting || !formData.name}
          />
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default CreateCategoryModal
