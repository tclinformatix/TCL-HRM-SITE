'use client'

import React, { useState, useEffect } from 'react'
import { Row, Col, Form } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import CompanyFilter from '@/components/ui/CompanyFilter'
import { guideAnchor } from '@/guidance/anchor'

const CALCULATION_TYPE_CHOICES = [
  { value: 'HOURLY', label: 'Hourly Rate' },
  { value: 'DAILY', label: 'Daily Rate' },
  { value: 'MULTIPLIER', label: 'Salary Multiplier' }
]

const CreateEditOvertimeTypeModal = ({
  show,
  onHide,
  onSubmit,
  record = null,
  companies = [],
  preselectedCompany = '',
  submitting = false,
}) => {
  const isEdit = !!record

  const [formData, setFormData] = useState({
    company: '',
    overtime_name: '',
    calculation_type: 'HOURLY',
    rate_multiplier: '1.50',
    is_active: true,
    description: ''
  })
  const [formErrors, setFormErrors] = useState({})

  useEffect(() => {
    if (show) {
      if (isEdit && record) {
        setFormData({
          company: record.company || '',
          overtime_name: record.overtime_name || '',
          calculation_type: record.calculation_type || 'HOURLY',
          rate_multiplier: String(record.rate_multiplier || '1.50'),
          is_active: record.is_active !== undefined ? record.is_active : true,
          description: record.description || ''
        })
      } else {
        setFormData({
          company: preselectedCompany || '',
          overtime_name: '',
          calculation_type: 'HOURLY',
          rate_multiplier: '1.50',
          is_active: true,
          description: ''
        })
      }
      setFormErrors({})
    }
  }, [show, record, isEdit, preselectedCompany])

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }))

    if (formErrors[name]) {
      setFormErrors(prev => ({ ...prev, [name]: '' }))
    }
  }

  const validateForm = () => {
    const errors = {}

    if (!formData.company) {
      errors.company = 'Company is required'
    }
    if (!formData.overtime_name.trim()) {
      errors.overtime_name = 'Overtime name is required'
    } else if (formData.overtime_name.length > 150) {
      errors.overtime_name = 'Overtime name cannot exceed 150 characters'
    }

    const multiplier = parseFloat(formData.rate_multiplier)
    if (isNaN(multiplier) || multiplier <= 0 || multiplier > 10) {
      errors.rate_multiplier = 'Rate multiplier must be between 0 and 10'
    }

    if (formData.description && formData.description.length > 500) {
      errors.description = 'Description cannot exceed 500 characters'
    }

    setFormErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleSubmit = (e) => {
    if (e && typeof e.preventDefault === 'function') {
      e.preventDefault()
    }
    if (!validateForm()) return

    const payload = {
      ...formData,
      company: Number(formData.company),
      rate_multiplier: parseFloat(formData.rate_multiplier)
    }

    onSubmit(payload)
  }

  return (
    <AppModal
      guideId="overtime.type.form"
      show={show}
      onHide={onHide}
      onSubmit={handleSubmit}
      title={isEdit ? 'Edit Overtime Type' : 'Add Overtime Type'}
      size="md"
      submitting={submitting}
      submitLabel={isEdit ? 'Save Changes' : 'Create'}
    >
      <Row className="g-3">
        <Col xs={12} {...guideAnchor('overtime.type.form.field.company')}>
          <CompanyFilter
            options={companies}
            value={formData.company}
            onChange={(e) => handleInputChange({ target: { name: 'company', value: e.target.value } })}
            error={formErrors.company}
            disabled={isEdit}
            valueKey="id"
            labelKey={(c) => c.name || c.company_name}
          />
        </Col>

        <Col xs={12} {...guideAnchor('overtime.type.form.field.overtime_name')}>
          <Form.Group controlId="overtime_name">
            <Form.Label className="fs-13 text-dark fw-medium">Overtime Name <span className="text-danger">*</span></Form.Label>
            <Form.Control
              type="text"
              name="overtime_name"
              value={formData.overtime_name}
              onChange={handleInputChange}
              isInvalid={!!formErrors.overtime_name}
              placeholder="e.g. Regular Overtime"
            />
            <Form.Control.Feedback type="invalid">{formErrors.overtime_name}</Form.Control.Feedback>
          </Form.Group>
        </Col>

        <Col xs={12} md={6} {...guideAnchor('overtime.type.form.field.calculation_type')}>
          <Form.Group>
            <Form.Label className="fs-13 text-dark fw-medium">Calculation Type <span className="text-danger">*</span></Form.Label>
            <UniversalSearchableDropdown
              options={CALCULATION_TYPE_CHOICES}
              value={formData.calculation_type}
              onChange={(e) => {
                const val = e?.target ? e.target.value : e
                setFormData(prev => ({ ...prev, calculation_type: val }))
                if (formErrors.calculation_type) setFormErrors(prev => ({ ...prev, calculation_type: '' }))
              }}
              placeholder="Select Calculation Type"
              showIcon={false}
              isInvalid={!!formErrors.calculation_type}
            />
            {formErrors.calculation_type && (
              <div className="text-danger mt-1 fs-12">{formErrors.calculation_type}</div>
            )}
          </Form.Group>
        </Col>

        <Col xs={12} md={6} {...guideAnchor('overtime.type.form.field.rate_multiplier')}>
          <Form.Group controlId="rate_multiplier">
            <Form.Label className="fs-13 text-dark fw-medium">Rate Multiplier <span className="text-danger">*</span></Form.Label>
            <Form.Control
              type="number"
              step="0.01"
              name="rate_multiplier"
              value={formData.rate_multiplier}
              onChange={handleInputChange}
              isInvalid={!!formErrors.rate_multiplier}
              placeholder="e.g. 1.50"
            />
            <Form.Control.Feedback type="invalid">{formErrors.rate_multiplier}</Form.Control.Feedback>
          </Form.Group>
        </Col>

        <Col xs={12} {...guideAnchor('overtime.type.form.field.is_active')}>
          <Form.Group controlId="is_active">
            <Form.Check
              type="switch"
              name="is_active"
              label="Is Active"
              checked={formData.is_active}
              onChange={handleInputChange}
              className="fs-13 fw-medium text-dark mt-2"
            />
          </Form.Group>
        </Col>

        <Col xs={12} {...guideAnchor('overtime.type.form.field.description')}>
          <Form.Group controlId="description">
            <Form.Label className="fs-13 text-dark fw-medium">Description</Form.Label>
            <Form.Control
              as="textarea"
              rows={3}
              name="description"
              value={formData.description}
              onChange={handleInputChange}
              isInvalid={!!formErrors.description}
              placeholder="Provide a brief description of this overtime type..."
            />
            <Form.Control.Feedback type="invalid">{formErrors.description}</Form.Control.Feedback>
          </Form.Group>
        </Col>
      </Row>
    </AppModal>
  )
}

export default CreateEditOvertimeTypeModal
