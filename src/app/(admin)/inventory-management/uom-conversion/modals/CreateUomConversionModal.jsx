'use client'

import React, { useState, useEffect, useMemo } from 'react'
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

  // States for live formula validator/helper
  const [activeField, setActiveField] = useState('formula')
  const [testValues, setTestValues] = useState({ x: '10', item_weight: '2' })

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
      setActiveField('formula')
      setTestValues({ x: '10', item_weight: '2' })
    }
  }, [show])

  const handleChange = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }))
  }

  const handleInsertToken = (token) => {
    if (!activeField) return
    const inputId = activeField === 'formula' ? 'uom-conv-formula-input' : 'uom-conv-inverse-input'
    const input = document.getElementById(inputId)
    const val = formData[activeField] || ''
    
    if (input) {
      const start = input.selectionStart ?? 0
      const end = input.selectionEnd ?? 0
      const newVal = val.substring(0, start) + token + val.substring(end)
      handleChange(activeField, newVal)
      
      setTimeout(() => {
        input.focus()
        input.setSelectionRange(start + token.length, start + token.length)
      }, 0)
    } else {
      handleChange(activeField, val + token)
    }
  }

  // Live Formula evaluation helper
  const evaluateFormula = (expr, xVal, itemWeightVal) => {
    if (!expr || !expr.trim()) return '—'
    try {
      // Basic check to prevent malicious execution
      const sanitized = expr.replace(/\s+/g, '')
      if (/[^a-zA-Z0-9\+\-\*\/\(\)\.]/.test(sanitized.replace(/item_weight/g, ''))) {
        return 'Invalid chars'
      }
      
      const x = parseFloat(xVal)
      const item_weight = parseFloat(itemWeightVal)
      
      if (isNaN(x) || isNaN(item_weight)) return 'Input error'

      // Evaluate expression securely by passing params to a new function
      const runEval = new Function('x', 'item_weight', `return (${expr})`)
      const result = runEval(x, item_weight)
      
      return typeof result === 'number' && isFinite(result) ? result.toFixed(4).replace(/\.?0+$/, '') : 'Error'
    } catch (e) {
      return 'Syntax error'
    }
  }

  const formulaTestResult = useMemo(() => {
    return evaluateFormula(formData.formula, testValues.x, testValues.item_weight)
  }, [formData.formula, testValues])

  const inverseTestResult = useMemo(() => {
    return evaluateFormula(formData.inverse_formula, testValues.x, testValues.item_weight)
  }, [formData.inverse_formula, testValues])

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
      if (formulaTestResult === 'Syntax error' || formulaTestResult === 'Invalid chars') {
        showToast('The formula expression has errors.', 'warning')
        return
      }
      if (inverseTestResult === 'Syntax error' || inverseTestResult === 'Invalid chars') {
        showToast('The inverse formula expression has errors.', 'warning')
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
                    <Form.Label className="d-flex justify-content-between align-items-center">
                      <span>Formula <span className="text-danger">*</span></span>
                      {activeField === 'formula' && <span className="badge bg-soft-primary text-primary fs-10">Active field</span>}
                    </Form.Label>
                    <Form.Control
                      id="uom-conv-formula-input"
                      type="text"
                      value={formData.formula}
                      onChange={(e) => handleChange('formula', e.target.value)}
                      onFocus={() => setActiveField('formula')}
                      placeholder="e.g. x / item_weight"
                      required
                    />
                  </Form.Group>
                </Col>

                <Col md={6}>
                  <Form.Group>
                    <Form.Label className="d-flex justify-content-between align-items-center">
                      <span>Inverse Formula <span className="text-danger">*</span></span>
                      {activeField === 'inverse_formula' && <span className="badge bg-soft-primary text-primary fs-10">Active field</span>}
                    </Form.Label>
                    <Form.Control
                      id="uom-conv-inverse-input"
                      type="text"
                      value={formData.inverse_formula}
                      onChange={(e) => handleChange('inverse_formula', e.target.value)}
                      onFocus={() => setActiveField('inverse_formula')}
                      placeholder="e.g. x * item_weight"
                      required
                    />
                  </Form.Group>
                </Col>

                {/* Formula Help & Live Calculator Builder */}
                <Col md={12}>
                  <div className="p-3 border rounded bg-light">
                    <div className="d-flex align-items-center gap-1 mb-2">
                      <h6 className="fs-13 text-dark fw-semibold mb-0">Formula Builder & Live Test Calculator</h6>
                    </div>
                    <p className="fs-12 text-muted mb-2">
                      Insert tags directly at cursor (focused field is highlighted above):
                    </p>

                    <div className="d-flex flex-wrap gap-1 mb-3">
                      <AppButton size="sm" type="button" variant="outline-primary" onClick={() => handleInsertToken('x')} className="px-2 py-0 fs-11 font-monospace">x (source qty)</AppButton>
                      <AppButton size="sm" type="button" variant="outline-primary" onClick={() => handleInsertToken('item_weight')} className="px-2 py-0 fs-11 font-monospace">item_weight</AppButton>
                      <div className="vr mx-1" />
                      <AppButton size="sm" type="button" variant="outline-secondary" onClick={() => handleInsertToken(' + ')} className="px-2 py-0 fs-11 font-monospace">+</AppButton>
                      <AppButton size="sm" type="button" variant="outline-secondary" onClick={() => handleInsertToken(' - ')} className="px-2 py-0 fs-11 font-monospace">-</AppButton>
                      <AppButton size="sm" type="button" variant="outline-secondary" onClick={() => handleInsertToken(' * ')} className="px-2 py-0 fs-11 font-monospace">*</AppButton>
                      <AppButton size="sm" type="button" variant="outline-secondary" onClick={() => handleInsertToken(' / ')} className="px-2 py-0 fs-11 font-monospace">/</AppButton>
                      <AppButton size="sm" type="button" variant="outline-secondary" onClick={() => handleInsertToken('(')} className="px-2 py-0 fs-11 font-monospace">(</AppButton>
                      <AppButton size="sm" type="button" variant="outline-secondary" onClick={() => handleInsertToken(')')} className="px-2 py-0 fs-11 font-monospace">)</AppButton>
                    </div>

                    <div className="row g-2 border-top pt-2">
                      <Col xs={6} md={3}>
                        <Form.Group>
                          <Form.Label className="fs-11 text-muted mb-1">Test x Value</Form.Label>
                          <Form.Control size="sm" type="number" value={testValues.x} onChange={(e) => setTestValues(p => ({ ...p, x: e.target.value }))} />
                        </Form.Group>
                      </Col>
                      <Col xs={6} md={3}>
                        <Form.Group>
                          <Form.Label className="fs-11 text-muted mb-1">Test item_weight</Form.Label>
                          <Form.Control size="sm" type="number" value={testValues.item_weight} onChange={(e) => setTestValues(p => ({ ...p, item_weight: e.target.value }))} />
                        </Form.Group>
                      </Col>
                      <Col xs={6} md={3}>
                        <div className="fs-11 text-muted mb-1">Live Formula Result</div>
                        <div className="fw-semibold font-monospace text-primary fs-12 mt-1">{formulaTestResult}</div>
                      </Col>
                      <Col xs={6} md={3}>
                        <div className="fs-11 text-muted mb-1">Live Inverse Result</div>
                        <div className="fw-semibold font-monospace text-success fs-12 mt-1">{inverseTestResult}</div>
                      </Col>
                    </div>
                  </div>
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
