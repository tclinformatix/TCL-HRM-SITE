'use client'

import React, { useState, useEffect } from 'react'
import { Form, Modal, Row, Col, Spinner } from 'react-bootstrap'
import AppButton from '@/components/AppButton'
import { showToast } from '@/utils/toast'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'

const CreateUomConversionModal = ({
  show,
  onHide,
  onSubmit,
  company,
  uomOptions = [],
  conversionTypeOptions = [],
  submitting = false,
  initialFilters = {},
}) => {
  const [formData, setFormData] = useState({
    from_uom: '',
    to_uom: '',
    conversion_type: 'FACTOR',
    factor: '',
    formula: '',
    inverse_formula: '',
    is_active: true,
  })

  useEffect(() => {
    if (show) {
      setFormData({
        from_uom: initialFilters.from_uom || '',
        to_uom: initialFilters.to_uom || '',
        conversion_type: 'FACTOR',
        factor: '',
        formula: '',
        inverse_formula: '',
        is_active: true,
      })
    }
  }, [show, initialFilters])

  const handleChange = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }))
  }

  const handleSubmit = (e) => {
    e.preventDefault()

    if (!formData.from_uom || !formData.to_uom) {
      showToast('Please select both From and To UOMs.', 'warning')
      return
    }

    if (formData.from_uom === formData.to_uom) {
      showToast('From UOM and To UOM cannot be the same.', 'warning')
      return
    }

    const payload = {
      company: company,
      from_uom: formData.from_uom,
      to_uom: formData.to_uom,
      conversion_type: formData.conversion_type,
      is_active: formData.is_active,
    }

    if (formData.conversion_type === 'FACTOR') {
      const parsedFactor = parseFloat(formData.factor)
      if (isNaN(parsedFactor) || parsedFactor <= 0) {
        showToast('Factor must be a valid number greater than 0.', 'warning')
        return
      }
      payload.factor = parsedFactor
    } else {
      if (!formData.formula.trim() || !formData.inverse_formula.trim()) {
        showToast('Formula and Inverse Formula are required.', 'warning')
        return
      }
      payload.formula = formData.formula.trim()
      payload.inverse_formula = formData.inverse_formula.trim()
    }

    onSubmit(payload)
  }

  return (
    <Modal show={show} onHide={onHide} centered size="lg">
      <Modal.Header closeButton>
        <Modal.Title>Create UOM Conversion</Modal.Title>
      </Modal.Header>
      <Form onSubmit={handleSubmit}>
        <Modal.Body>
          <Row className="g-3">
            {/* From UOM */}
            <Col md={6}>
              <UniversalSearchableDropdown
                options={uomOptions}
                value={formData.from_uom}
                label="From UOM"
                onChange={(e) => handleChange('from_uom', e.target.value)}
                placeholder="Select From UOM"
                required
              />
            </Col>

            {/* To UOM */}
            <Col md={6}>
              <UniversalSearchableDropdown
                options={uomOptions}
                value={formData.to_uom}
                label="To UOM"
                onChange={(e) => handleChange('to_uom', e.target.value)}
                placeholder="Select To UOM"
                required
              />
            </Col>

            {/* Conversion Type */}
            <Col md={12}>
              <UniversalSearchableDropdown
                options={conversionTypeOptions}
                value={formData.conversion_type}
                label="Conversion Type"
                onChange={(e) => handleChange('conversion_type', e.target.value)}
                placeholder="Select Conversion Type"
                required
              />
            </Col>

            {/* Type-Specific Fields */}
            {formData.conversion_type === 'FACTOR' ? (
              <Col md={12}>
                <Form.Group>
                  <Form.Label>
                    Factor <span className="text-danger">*</span>
                  </Form.Label>
                  <Form.Control
                    type="number"
                    step="any"
                    value={formData.factor}
                    onChange={(e) => handleChange('factor', e.target.value)}
                    placeholder="e.g. 1000 (qty_to = qty_from * factor)"
                    required
                  />
                  <Form.Text className="text-muted">
                    Multiplier factor to convert from the source UOM to target UOM.
                  </Form.Text>
                </Form.Group>
              </Col>
            ) : (
              <>
                <Col md={6}>
                  <Form.Group>
                    <Form.Label>
                      Formula <span className="text-danger">*</span>
                    </Form.Label>
                    <Form.Control
                      type="text"
                      value={formData.formula}
                      onChange={(e) => handleChange('formula', e.target.value)}
                      placeholder="e.g. x / item_weight"
                      required
                    />
                    <Form.Text className="text-muted">
                      Algebraic expression (use &apos;x&apos; as variable representing the source quantity).
                    </Form.Text>
                  </Form.Group>
                </Col>
                <Col md={6}>
                  <Form.Group>
                    <Form.Label>
                      Inverse Formula <span className="text-danger">*</span>
                    </Form.Label>
                    <Form.Control
                      type="text"
                      value={formData.inverse_formula}
                      onChange={(e) => handleChange('inverse_formula', e.target.value)}
                      placeholder="e.g. x * item_weight"
                      required
                    />
                    <Form.Text className="text-muted">
                      Expression to convert back to the source quantity.
                    </Form.Text>
                  </Form.Group>
                </Col>
              </>
            )}

            {/* Status Switch */}
            <Col md={12}>
              <Form.Group>
                <Form.Check
                  type="switch"
                  id="uom-conv-active-switch"
                  label="Active Status"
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
          <AppButton
            variant="primary"
            type="submit"
            className="d-inline-flex align-items-center gap-1"
            disabled={submitting || !formData.from_uom || !formData.to_uom || (formData.conversion_type === 'FACTOR' ? !formData.factor : (!formData.formula || !formData.inverse_formula))}>
            {submitting && <Spinner animation="border" size="sm" />}
            <span>Create Conversion</span>
          </AppButton>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default CreateUomConversionModal
