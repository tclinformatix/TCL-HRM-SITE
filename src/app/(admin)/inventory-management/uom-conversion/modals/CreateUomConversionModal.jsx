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
  variableTypes = {},
  operatorTypes = {},
  allowedFunctions = {},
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
  const [testValues, setTestValues] = useState({})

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

      // Initialize test values dynamically based on variableTypes
      const initialTestValues = {}
      Object.keys(variableTypes || {}).forEach((key) => {
        initialTestValues[key] = key === 'x' ? '10' : '2' // Default '10' for x, '2' for others
      })
      setTestValues(initialTestValues)
    }
  }, [show, variableTypes, initialFilters])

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

  // Helper to translate Python floor division to Javascript
  const translateFloorDivision = (expr) => {
    let index = expr.indexOf('//')
    while (index !== -1) {
      let leftStart = index - 1
      let parenCount = 0
      while (leftStart >= 0) {
        const char = expr[leftStart]
        if (char === ')') {
          parenCount++
        } else if (char === '(') {
          parenCount--
        } else if (parenCount === 0 && ['+', '-', '*', '/', '%', ','].includes(char)) {
          break
        }
        leftStart--
      }
      leftStart++

      let rightEnd = index + 2
      parenCount = 0
      while (rightEnd < expr.length) {
        const char = expr[rightEnd]
        if (char === '(') {
          parenCount++
        } else if (char === ')') {
          parenCount--
        } else if (parenCount === 0 && ['+', '-', '*', '/', '%', ','].includes(char)) {
          break
        }
        rightEnd++
      }

      const leftOperand = expr.substring(leftStart, index).trim()
      const rightOperand = expr.substring(index + 2, rightEnd).trim()

      const replacement = `Math.floor((${leftOperand}) / (${rightOperand}))`
      expr = expr.substring(0, leftStart) + replacement + expr.substring(rightEnd)

      index = expr.indexOf('//')
    }
    return expr
  }

  // Live Formula evaluation helper
  const evaluateFormula = useMemo(() => {
    return (expr) => {
      if (!expr || !expr.trim()) return '—'
      try {
        let sanitized = expr.replace(/\s+/g, '')

        // Remove all valid variables
        Object.keys(variableTypes || {}).forEach((v) => {
          sanitized = sanitized.split(v).join('')
        })

        // Remove all allowed functions
        Object.keys(allowedFunctions || {}).forEach((f) => {
          sanitized = sanitized.split(f).join('')
        })

        // Remove standard JS Math functions we might map to
        sanitized = sanitized.split('Math.').join('')

        if (/[a-zA-Z_]/.test(sanitized)) {
          return 'Invalid chars'
        }

        let jsExpr = translateFloorDivision(expr)

        const varKeys = Object.keys(variableTypes || {})
        const varValues = varKeys.map((k) => parseFloat(testValues[k] ?? '1'))

        if (varValues.some((v) => isNaN(v))) {
          return 'Input error'
        }

        const fnArgs = [
          ...varKeys,
          'min', 'max', 'abs', 'round',
          `return (${jsExpr})`
        ]

        const runEval = new Function(...fnArgs)

        const min = Math.min
        const max = Math.max
        const abs = Math.abs
        const round = (val, precision = 0) => {
          const factor = Math.pow(10, precision)
          return Math.round(val * factor) / factor
        }

        const result = runEval(...varValues, min, max, abs, round)

        return typeof result === 'number' && isFinite(result) ? result.toFixed(4).replace(/\.?0+$/, '') : 'Error'
      } catch (e) {
        return 'Syntax error'
      }
    }
  }, [variableTypes, allowedFunctions, testValues])

  const formulaTestResult = useMemo(() => {
    return evaluateFormula(formData.formula)
  }, [formData.formula, evaluateFormula])

  const inverseTestResult = useMemo(() => {
    return evaluateFormula(formData.inverse_formula)
  }, [formData.inverse_formula, evaluateFormula])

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
                    <p className="fs-12 text-muted mb-3">
                      Insert tags directly at cursor (focused field is highlighted above):
                    </p>

                    <div className="mb-3">
                      {Object.keys(variableTypes || {}).length > 0 && (
                        <div className="mb-2">
                          <div className="text-muted fs-11 fw-semibold mb-1 uppercase-tracking">Variables (Operands)</div>
                          <div className="d-flex flex-wrap gap-1">
                            {Object.entries(variableTypes).map(([key, label]) => (
                              <AppButton
                                key={key}
                                size="sm"
                                type="button"
                                variant="outline-primary"
                                onClick={() => handleInsertToken(key)}
                                className="px-2 py-0 fs-11 font-monospace"
                                title={label}>
                                {key} <small className="text-muted">({label})</small>
                              </AppButton>
                            ))}
                          </div>
                        </div>
                      )}

                      {Object.keys(operatorTypes || {}).length > 0 && (
                        <div className="mb-2">
                          <div className="text-muted fs-11 fw-semibold mb-1 uppercase-tracking">Operators</div>
                          <div className="d-flex flex-wrap gap-1">
                            {Object.entries(operatorTypes).map(([key, label]) => (
                              <AppButton
                                key={key}
                                size="sm"
                                type="button"
                                variant="outline-secondary"
                                onClick={() => handleInsertToken(key === '//' ? ' // ' : ` ${key} `)}
                                className="px-2 py-0 fs-11 font-monospace"
                                title={label}>
                                {key}
                              </AppButton>
                            ))}
                            <AppButton
                              size="sm"
                              type="button"
                              variant="outline-secondary"
                              onClick={() => handleInsertToken('(')}
                              className="px-2 py-0 fs-11 font-monospace">
                              (
                            </AppButton>
                            <AppButton
                              size="sm"
                              type="button"
                              variant="outline-secondary"
                              onClick={() => handleInsertToken(')')}
                              className="px-2 py-0 fs-11 font-monospace">
                              )
                            </AppButton>
                            <AppButton
                              size="sm"
                              type="button"
                              variant="outline-secondary"
                              onClick={() => handleInsertToken(', ')}
                              className="px-2 py-0 fs-11 font-monospace"
                              title="Comma separator">
                              ,
                            </AppButton>
                          </div>
                        </div>
                      )}

                      {Object.keys(allowedFunctions || {}).length > 0 && (
                        <div className="mb-2">
                          <div className="text-muted fs-11 fw-semibold mb-1 uppercase-tracking">Allowed Functions</div>
                          <div className="d-flex flex-wrap gap-1">
                            {Object.entries(allowedFunctions).map(([key, label]) => (
                              <AppButton
                                key={key}
                                size="sm"
                                type="button"
                                variant="outline-info"
                                onClick={() => handleInsertToken(`${key}(`)}
                                className="px-2 py-0 fs-11 font-monospace"
                                title={label}>
                                {key}() <small className="text-info-emphasis">({label})</small>
                              </AppButton>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="border-top pt-2">
                      <div className="text-muted fs-11 fw-semibold mb-2 uppercase-tracking">Test Values & Live Results</div>
                      <Row className="g-2 mb-2">
                        {Object.entries(variableTypes || {}).map(([key, label]) => (
                          <Col xs={6} md={3} key={key}>
                            <Form.Group>
                              <Form.Label className="fs-11 text-muted mb-1" title={label}>
                                Test {key} ({label})
                              </Form.Label>
                              <Form.Control
                                size="sm"
                                type="number"
                                value={testValues[key] ?? ''}
                                onChange={(e) => setTestValues((p) => ({ ...p, [key]: e.target.value }))}
                                placeholder="e.g. 1"
                              />
                            </Form.Group>
                          </Col>
                        ))}
                      </Row>
                      <Row className="g-2 border-top pt-2">
                        <Col xs={6} md={6}>
                          <div className="fs-11 text-muted mb-1">Live Formula Result</div>
                          <div className={`fw-semibold font-monospace fs-12 mt-1 ${
                            ['Syntax error', 'Invalid chars', 'Error', 'Input error'].includes(formulaTestResult) ? 'text-danger' : 'text-primary'
                          }`}>
                            {formulaTestResult}
                          </div>
                        </Col>
                        <Col xs={6} md={6}>
                          <div className="fs-11 text-muted mb-1">Live Inverse Result</div>
                          <div className={`fw-semibold font-monospace fs-12 mt-1 ${
                            ['Syntax error', 'Invalid chars', 'Error', 'Input error'].includes(inverseTestResult) ? 'text-danger' : 'text-success'
                          }`}>
                            {inverseTestResult}
                          </div>
                        </Col>
                      </Row>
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
