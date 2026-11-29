'use client'

import React, { useState, useEffect, useMemo } from 'react'
import { Form, Modal, Row, Col, OverlayTrigger, Tooltip } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import ModalActions from '@/components/modals/ModalActions'
import { showToast } from '@/utils/toast'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

const CreateUomConversionModal = ({
  show,
  onHide,
  onSubmit,
  company,
  uomOptions = [],
  uomDropdown = {},
  uomLookup = () => null,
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
        initialTestValues[key] = key === 'x' ? '1' : '2' // Default '1' for x, '2' for others
      })
      setTestValues(initialTestValues)
    }
  }, [show, variableTypes, initialFilters])

  const handleChange = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }))
  }

  const applyMaxDecimals = (value, decimals = 3) => {
    if (value === '' || value === '-') return value
    const dotIndex = value.indexOf('.')
    if (dotIndex !== -1 && value.length - dotIndex - 1 > decimals) {
      return value.substring(0, dotIndex + decimals + 1)
    }
    return value
  }

  const handleNumberChange = (key, rawValue) => {
    handleChange(key, applyMaxDecimals(rawValue))
  }

  const handleTestValueChange = (key, rawValue) => {
    setTestValues((p) => ({ ...p, [key]: applyMaxDecimals(rawValue) }))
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
      const delimiter = val && !val.endsWith(' ') && !token.startsWith(' ') ? ' ' : ''
      handleChange(activeField, val + delimiter + token)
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

        // The expression is evaluated below, so after the known names are
        // removed only arithmetic may remain. Letters alone were not enough:
        // []()!+ spell arbitrary code without any, and stored formulas are
        // previewed by other users.
        if (!/^[0-9\s.+\-*/%(),]*$/.test(sanitized)) {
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

  const getSubstitutedExpression = useMemo(() => {
    return (expr) => {
      if (!expr || !expr.trim()) return ''
      let replaced = expr
      const keys = Object.keys(testValues).sort((a, b) => b.length - a.length)
      keys.forEach((key) => {
        const regex = new RegExp(`\\b${key}\\b`, 'g')
        const val = testValues[key] !== '' && testValues[key] !== undefined ? testValues[key] : '0'
        replaced = replaced.replace(regex, val)
      })
      return replaced
    }
  }, [testValues])

  const fromUomLabel = useMemo(() => {
    const opt = uomOptions.find((o) => String(o.value) === String(formData.from_uom)) || uomLookup(formData.from_uom)
    return opt ? opt.label : ''
  }, [uomOptions, formData.from_uom])

  const toUomLabel = useMemo(() => {
    const opt = uomOptions.find((o) => String(o.value) === String(formData.to_uom)) || uomLookup(formData.to_uom)
    return opt ? opt.label : ''
  }, [uomOptions, formData.to_uom])

  const fromUomSymbol = useMemo(() => {
    if (!fromUomLabel) return ''
    const match = fromUomLabel.match(/\(([^)]+)\)/)
    return match ? match[1] : fromUomLabel
  }, [fromUomLabel])

  const toUomSymbol = useMemo(() => {
    if (!toUomLabel) return ''
    const match = toUomLabel.match(/\(([^)]+)\)/)
    return match ? match[1] : toUomLabel
  }, [toUomLabel])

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
      payload.factor = parseFloat(parsedFactor.toFixed(3))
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
    <Modal show={show} onHide={onHide} centered size="xl">
      <style>{`
        /* Custom premium styles for UOM editor */
        .uom-header-flex {
          display: flex !important;
          align-items: center !important;
          gap: 8px !important;
        }
        .uom-header-flex svg, .uom-header-flex .iconify {
          display: inline-block !important;
          vertical-align: middle !important;
          flex-shrink: 0 !important;
        }

        .uom-card-active-formula,
        .uom-card-active-inverse {
          border-color: #0d6efd !important;
          background-color: #ffffff !important;
        }
        .uom-card-inactive {
          border-color: #e2e8f0 !important;
          background-color: #ffffff !important;
          opacity: 0.85;
          transition: all 0.2s ease !important;
        }
        .uom-card-inactive:hover {
          opacity: 1;
          border-color: #cbd5e1 !important;
        }

        /* Calculator keys styling - unified clean keyboard design */
        .uom-btn-operator,
        .uom-btn-variable,
        .uom-btn-function {
          display: inline-flex !important;
          align-items: center !important;
          justify-content: center !important;
          font-weight: 600 !important;
          transition: all 0.08s ease-in-out !important;
          border-radius: 6px !important;
          cursor: pointer !important;
          user-select: none !important;
        }

        /* Operator Buttons - Squarish Calculator feel */
        .uom-btn-operator {
          background-color: #f8fafc !important;
          border: 1px solid #cbd5e1 !important;
          border-bottom: 3px solid #94a3b8 !important;
          color: #334155 !important;
          min-width: 38px !important;
          height: 38px !important;
          padding: 0 8px !important;
        }
        .uom-btn-operator:hover {
          background-color: #f1f5f9 !important;
          border-color: #94a3b8 !important;
          border-bottom: 3px solid #64748b !important;
          color: #0f172a !important;
        }
        .uom-btn-operator:active {
          transform: translateY(2px) !important;
          border-bottom: 1px solid #64748b !important;
          background-color: #e2e8f0 !important;
        }

        /* Variable Buttons - Light Blue tactile look */
        .uom-btn-variable {
          background-color: #f0f7ff !important;
          border: 1px solid #bfdbfe !important;
          border-bottom: 3px solid #93c5fd !important;
          color: #2563eb !important;
          padding: 6px 12px !important;
        }
        .uom-btn-variable:hover {
          background-color: #e0f2fe !important;
          border-color: #93c5fd !important;
          border-bottom: 3px solid #60a5fa !important;
          color: #1d4ed8 !important;
        }
        .uom-btn-variable:active {
          transform: translateY(2px) !important;
          border-bottom: 1px solid #60a5fa !important;
          background-color: #dbeafe !important;
        }

        /* Function Buttons - Light Green tactile look */
        .uom-btn-function {
          background-color: #f0fdf4 !important;
          border: 1px solid #bbf7d0 !important;
          border-bottom: 3px solid #6ee7b7 !important;
          color: #059669 !important;
          padding: 6px 12px !important;
        }
        .uom-btn-function:hover {
          background-color: #dcfce7 !important;
          border-color: #6ee7b7 !important;
          border-bottom: 3px solid #34d399 !important;
          color: #047857 !important;
        }
        .uom-btn-function:active {
          transform: translateY(2px) !important;
          border-bottom: 1px solid #34d399 !important;
          background-color: #bbf7d0 !important;
        }

        /* Hide number input spinners in simulation sandbox */
        .uom-sim-input::-webkit-outer-spin-button,
        .uom-sim-input::-webkit-inner-spin-button {
          -webkit-appearance: none;
          margin: 0;
        }
        .uom-sim-input {
          -moz-appearance: textfield;
        }

        /* Premium input card styling */
        .uom-input-card {
          border: 1px solid #e2e8f0 !important;
          border-radius: 8px !important;
          background-color: #ffffff !important;
          transition: all 0.2s ease !important;
        }
        .uom-input-card:focus-within {
          border-color: #0d6efd !important;
          box-shadow: 0 0 0 3px rgba(13, 110, 253, 0.1) !important;
        }

        /* Premium output card styling */
        .uom-output-card {
          border: 1px solid #e2e8f0 !important;
          border-radius: 8px !important;
          background-color: #ffffff !important;
          transition: all 0.2s ease !important;
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.02) !important;
        }
        .uom-output-card:hover {
          border-color: #cbd5e1 !important;
          box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05) !important;
        }
      `}</style>
      <Modal.Header closeButton className="border-bottom">
        <Modal.Title className="fs-16 uom-header-flex">
          <IconifyIcon icon="solar:widget-add-broken" className="text-primary" />
          <span>Create UOM Conversion</span>
        </Modal.Title>
      </Modal.Header>
      <Form onSubmit={handleSubmit}>
        <Modal.Body className="p-4">
          <Row className="g-4">
            {/* Top row selectors */}
            <Col lg={4} md={6}>
              <UniversalSearchableDropdown
                {...uomDropdown}
                options={uomOptions}
                value={formData.from_uom}
                label="From UOM"
                onChange={(e) => handleChange('from_uom', e.target.value)}
                placeholder="Select From UOM"
                required
              />
            </Col>

            <Col lg={4} md={6}>
              <UniversalSearchableDropdown
                {...uomDropdown}
                options={uomOptions}
                value={formData.to_uom}
                label="To UOM"
                onChange={(e) => handleChange('to_uom', e.target.value)}
                placeholder="Select To UOM"
                required
              />
            </Col>

            <Col lg={4} md={12}>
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
                <Form.Group className="mb-2">
                  <Form.Label className="fw-semibold text-dark">
                    Factor <span className="text-danger">*</span>
                  </Form.Label>
                  <Form.Control
                    type="number"
                    step="0.001"
                    value={formData.factor}
                    onChange={(e) => handleNumberChange('factor', e.target.value)}
                    placeholder="e.g. 1000 (qty_to = qty_from * factor)"
                    required
                    className="p-2 fs-13"
                  />
                  <Form.Text className="text-muted fs-11 mt-1 d-block">
                    Multiplier factor to convert from the source UOM to target UOM.
                  </Form.Text>
                </Form.Group>
              </Col>
            ) : (
              <>
                {/* Left Column (8 of 12 grid): Equation Editors & Sandbox */}
                <Col lg={8} md={12}>
                  <div className="border rounded-3 p-3 bg-light-subtle h-100 d-flex flex-column gap-3">
                    <div className="d-flex align-items-center gap-2 pb-2 border-bottom">
                      <IconifyIcon icon="solar:programming-broken" className="fs-18 text-primary" />
                      <h6 className="mb-0 fs-13 fw-semibold text-dark">Equation Editor Console</h6>
                    </div>

                    <div className="d-flex flex-column gap-3">
                      {/* Formula Editor */}
                      <div 
                        onClick={() => {
                          setActiveField('formula')
                          setTimeout(() => document.getElementById('uom-conv-formula-input')?.focus(), 0)
                        }}
                        className={`p-3 border rounded-3 transition-all cursor-pointer bg-white ${
                          activeField === 'formula' ? 'uom-card-active-formula' : 'uom-card-inactive'
                        }`}>
                        <div className="d-flex align-items-center justify-content-between mb-2">
                          <Form.Label className="fw-semibold text-dark mb-0 d-flex align-items-center gap-1 fs-12 select-none">
                            <span className={`bullet-indicator me-1 ${activeField === 'formula' ? 'bg-primary' : 'bg-secondary bg-opacity-50'}`} style={{ width: '6px', height: '6px', borderRadius: '50%', display: 'inline-block' }}></span>
                            Formula (Forward) <span className="text-danger">*</span>
                          </Form.Label>
                        </div>

                        <div className="d-flex align-items-center gap-2 border rounded-3 p-2 bg-light-subtle shadow-xs mb-2">
                          <span className="badge bg-light text-secondary px-2.5 py-1.5 fs-11 font-monospace border border-secondary-subtle select-none">
                            {toUomSymbol || 'To UOM'}
                          </span>
                          <span className="fs-16 text-muted fw-bold select-none">=</span>
                          <Form.Control
                            id="uom-conv-formula-input"
                            type="text"
                            value={formData.formula}
                            onChange={(e) => handleChange('formula', e.target.value)}
                            onFocus={() => setActiveField('formula')}
                            placeholder="e.g. x * 1.8 + 32"
                            className="border-0 bg-transparent font-monospace p-1 flex-grow-1 fs-13"
                            style={{ outline: 'none', boxShadow: 'none' }}
                            required
                            title="Right-Hand Side Mathematical Expression"
                          />
                        </div>

                        <div className="d-flex align-items-center justify-content-between px-1 select-none">
                          <span className="text-muted" style={{ fontSize: '10px' }}>
                            Use <strong className="text-primary font-monospace">x</strong> for <strong>{fromUomLabel || 'From UOM'}</strong> value.
                          </span>
                          {formData.formula ? (
                            <span className={`fw-semibold font-monospace d-flex align-items-center gap-1`} style={{ fontSize: '10px', color: ['Syntax error', 'Invalid chars', 'Error', 'Input error'].includes(formulaTestResult) ? '#ef4444' : '#10b981' }}>
                              {['Syntax error', 'Invalid chars', 'Error', 'Input error'].includes(formulaTestResult) ? (
                                <>⚠️ {formulaTestResult}</>
                              ) : (
                                <>✓ Valid syntax</>
                              )}
                            </span>
                          ) : (
                            <span className="text-warning fw-medium" style={{ fontSize: '10px' }}>⚠️ Empty formula</span>
                          )}
                        </div>
                      </div>

                      {/* Inverse Formula Editor */}
                      <div 
                        onClick={() => {
                          setActiveField('inverse_formula')
                          setTimeout(() => document.getElementById('uom-conv-inverse-input')?.focus(), 0)
                        }}
                        className={`p-3 border rounded-3 transition-all cursor-pointer bg-white ${
                          activeField === 'inverse_formula' ? 'uom-card-active-inverse' : 'uom-card-inactive'
                        }`}>
                        <div className="d-flex align-items-center justify-content-between mb-2">
                          <Form.Label className="fw-semibold text-dark mb-0 d-flex align-items-center gap-1 fs-12 select-none">
                            <span className={`bullet-indicator me-1 ${activeField === 'inverse_formula' ? 'bg-primary' : 'bg-secondary bg-opacity-50'}`} style={{ width: '6px', height: '6px', borderRadius: '50%', display: 'inline-block' }}></span>
                            Inverse Formula <span className="text-danger">*</span>
                          </Form.Label>
                        </div>

                        <div className="d-flex align-items-center gap-2 border rounded-3 p-2 bg-light-subtle shadow-xs mb-2">
                          <span className="badge bg-light text-secondary px-2.5 py-1.5 fs-11 font-monospace border border-secondary-subtle select-none">
                            {fromUomSymbol || 'From UOM'}
                          </span>
                          <span className="fs-16 text-muted fw-bold select-none">=</span>
                          <Form.Control
                            id="uom-conv-inverse-input"
                            type="text"
                            value={formData.inverse_formula}
                            onChange={(e) => handleChange('inverse_formula', e.target.value)}
                            onFocus={() => setActiveField('inverse_formula')}
                            placeholder="e.g. (x - 32) / 1.8"
                            className="border-0 bg-transparent font-monospace p-1 flex-grow-1 fs-13"
                            style={{ outline: 'none', boxShadow: 'none' }}
                            required
                            title="Right-Hand Side Mathematical Expression"
                          />
                        </div>

                        <div className="d-flex align-items-center justify-content-between px-1 select-none">
                          <span className="text-muted" style={{ fontSize: '10px' }}>
                            Use <strong className="text-primary font-monospace">x</strong> for <strong>{toUomLabel || 'To UOM'}</strong> value.
                          </span>
                          {formData.inverse_formula ? (
                            <span className={`fw-semibold font-monospace d-flex align-items-center gap-1`} style={{ fontSize: '10px', color: ['Syntax error', 'Invalid chars', 'Error', 'Input error'].includes(inverseTestResult) ? '#ef4444' : '#10b981' }}>
                              {['Syntax error', 'Invalid chars', 'Error', 'Input error'].includes(inverseTestResult) ? (
                                <>⚠️ {inverseTestResult}</>
                              ) : (
                                <>✓ Valid syntax</>
                              )}
                            </span>
                          ) : (
                            <span className="text-warning fw-medium" style={{ fontSize: '10px' }}>⚠️ Empty formula</span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Live Simulation Sandbox */}
                    <div className="border rounded-3 p-3 bg-white mt-auto shadow-xs select-none">
                      <div className="d-flex align-items-center justify-content-between mb-3 pb-2 border-bottom">
                        <div className="text-dark fw-bold fs-13 uom-header-flex">
                          <div className="bg-primary bg-opacity-10 p-1 rounded d-flex align-items-center justify-content-center" style={{ width: '24px', height: '24px' }}>
                            <IconifyIcon icon="solar:play-bold" className="text-primary fs-14 d-block" />
                          </div>
                          <span>Live Simulation Sandbox</span>
                        </div>
                        <span className="text-muted fs-11">Verify and test your mathematical equations with sample values</span>
                      </div>
                      
                      <div className="d-flex flex-column gap-3">
                        {/* Information Guide on Variables */}
                        <div className="bg-light-subtle rounded-3 p-3 border fs-11 text-secondary select-none">
                          <div className="d-flex align-items-center gap-2 mb-2 text-dark fw-semibold">
                            <IconifyIcon icon="solar:info-circle-broken" className="text-primary fs-14" />
                            <span>Understanding Sandbox Variables</span>
                          </div>
                          <ul className="mb-0 ps-3 d-flex flex-column gap-1">
                            <li>In the <strong>Forward Conversion</strong>, the input <code className="text-primary font-monospace bg-light px-1 py-0.5 rounded border fs-10 fw-bold">x</code> represents the quantity in <strong>{fromUomLabel || 'From UOM'} ({fromUomSymbol || '—'})</strong>.</li>
                            <li>In the <strong>Inverse Conversion</strong>, the input <code className="text-success font-monospace bg-light px-1 py-0.5 rounded border fs-10 fw-bold">x</code> represents the quantity in <strong>{toUomLabel || 'To UOM'} ({toUomSymbol || '—'})</strong>.</li>
                          </ul>
                        </div>

                        {/* 1. Enter Test Input Values */}
                        <div className="p-3 border rounded-3 bg-light bg-opacity-25">
                          <span className="text-muted d-block mb-3 uppercase-tracking fw-bold" style={{ fontSize: '9px', letterSpacing: '0.05em' }}>1. Enter Test Input Values</span>
                          
                          <Row className="g-3 align-items-end">
                            {/* Primary Variable x */}
                            {variableTypes['x'] && (
                              <Col lg={4} md={6}>
                                <div className="p-2.5 border rounded-3 bg-white shadow-xs">
                                  <label className="text-muted d-block mb-1.5 fw-semibold uppercase-tracking" style={{ fontSize: '10px' }}>
                                    Test Value for <strong className="text-primary font-monospace">x</strong>
                                  </label>
                                  <Form.Control
                                    size="sm"
                                    type="number"
                                    step="0.001"
                                    value={testValues['x'] ?? ''}
                                    onChange={(e) => handleTestValueChange('x', e.target.value)}
                                    placeholder="Enter test value"
                                    className="font-monospace text-dark fw-bold px-2 py-1 bg-light-subtle border fs-13"
                                    style={{ borderRadius: '4px' }}
                                  />
                                </div>
                              </Col>
                            )}

                            {/* Other Variables */}
                            {Object.entries(variableTypes || {})
                              .filter(([key]) => key !== 'x')
                              .map(([key, label]) => (
                                <Col lg={4} md={6} key={key}>
                                  <div className="p-2.5 border rounded-3 bg-white shadow-xs">
                                    <label className="text-muted d-block text-truncate mb-1.5 fw-semibold uppercase-tracking" title={label} style={{ fontSize: '10px' }}>
                                      Variable <strong>{key}</strong>
                                    </label>
                                    <Form.Control
                                      size="sm"
                                      type="number"
                                      step="0.001"
                                      value={testValues[key] ?? ''}
                                      onChange={(e) => handleTestValueChange(key, e.target.value)}
                                      placeholder="0"
                                      className="font-monospace text-dark px-2 py-1 bg-light-subtle border fs-13"
                                      style={{ borderRadius: '4px' }}
                                    />
                                  </div>
                                </Col>
                              ))}
                          </Row>
                        </div>

                        {/* 2. Simulated Outputs */}
                        <div className="p-3 border rounded-3 bg-light bg-opacity-25">
                          <span className="text-muted d-block mb-3 uppercase-tracking fw-bold" style={{ fontSize: '9px', letterSpacing: '0.05em' }}>2. Live Simulated Outputs</span>
                            <Row className="g-3">
                            {/* Forward Conversion */}
                            <Col md={6}>
                              <div className="p-3 border rounded-3 bg-white shadow-xs d-flex flex-column gap-2">
                                <div className="d-flex align-items-center justify-content-between pb-1.5 border-bottom border-dashed">
                                  <span className="text-muted fs-10 fw-semibold uppercase-tracking text-primary">FORWARD CONVERSION</span>
                                </div>
                                <div className="d-flex align-items-center gap-3 py-1">
                                  <div className="text-secondary fs-13 fw-medium">
                                    {testValues['x'] || '1'}{' '}
                                    <span className="text-muted font-monospace fs-11">
                                      {fromUomSymbol || 'From UOM'}
                                    </span>
                                  </div>
                                  <IconifyIcon icon="solar:arrow-right-linear" className="text-muted fs-13" />
                                  {!formData.formula ? (
                                    <span className="badge bg-soft-warning text-warning fs-10 px-2 py-0.5">
                                      No formula entered
                                    </span>
                                  ) : ['Syntax error', 'Invalid chars', 'Error', 'Input error'].includes(formulaTestResult) ? (
                                    <span className="badge bg-soft-danger text-danger fs-10 px-2 py-0.5">
                                      {formulaTestResult}
                                    </span>
                                  ) : (
                                    <div className="text-primary fs-15 fw-bold d-inline-flex align-items-center gap-1">
                                      <span>
                                        {formulaTestResult}{' '}
                                        <span className="text-muted font-monospace fs-11 fw-normal">
                                          {toUomSymbol || 'To UOM'}
                                        </span>
                                      </span>
                                      <OverlayTrigger
                                        placement="top"
                                        overlay={
                                          <Tooltip id="forward-modal-step-tooltip">
                                            <strong>Step:</strong> {getSubstitutedExpression(formData.formula)} = {formulaTestResult}
                                          </Tooltip>
                                        }
                                      >
                                        <span className="text-muted cursor-pointer hover-text-primary d-inline-flex align-items-center">
                                          <IconifyIcon icon="solar:info-circle-broken" className="fs-14 ms-1" />
                                        </span>
                                      </OverlayTrigger>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </Col>

                            {/* Inverse Conversion */}
                            <Col md={6}>
                              <div className="p-3 border rounded-3 bg-white shadow-xs d-flex flex-column gap-2">
                                <div className="d-flex align-items-center justify-content-between pb-1.5 border-bottom border-dashed">
                                  <span className="text-muted fs-10 fw-semibold uppercase-tracking text-success">INVERSE CONVERSION</span>
                                </div>
                                <div className="d-flex align-items-center gap-3 py-1">
                                  <div className="text-secondary fs-13 fw-medium">
                                    {testValues['x'] || '1'}{' '}
                                    <span className="text-muted font-monospace fs-11">
                                      {toUomSymbol || 'To UOM'}
                                    </span>
                                  </div>
                                  <IconifyIcon icon="solar:arrow-right-linear" className="text-muted fs-13" />
                                  {!formData.inverse_formula ? (
                                    <span className="badge bg-soft-warning text-warning fs-10 px-2 py-0.5">
                                      No formula entered
                                    </span>
                                  ) : ['Syntax error', 'Invalid chars', 'Error', 'Input error'].includes(inverseTestResult) ? (
                                    <span className="badge bg-soft-danger text-danger fs-10 px-2 py-0.5">
                                      {inverseTestResult}
                                    </span>
                                  ) : (
                                    <div className="text-success fs-15 fw-bold d-inline-flex align-items-center gap-1">
                                      <span>
                                        {inverseTestResult}{' '}
                                        <span className="text-muted font-monospace fs-11 fw-normal">
                                          {fromUomSymbol || 'From UOM'}
                                        </span>
                                      </span>
                                      <OverlayTrigger
                                        placement="top"
                                        overlay={
                                          <Tooltip id="inverse-modal-step-tooltip">
                                            <strong>Step:</strong> {getSubstitutedExpression(formData.inverse_formula)} = {inverseTestResult}
                                          </Tooltip>
                                        }
                                      >
                                        <span className="text-muted cursor-pointer hover-text-success d-inline-flex align-items-center">
                                          <IconifyIcon icon="solar:info-circle-broken" className="fs-14 ms-1" />
                                        </span>
                                      </OverlayTrigger>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </Col>
                          </Row>
                        </div>
                      </div>
                    </div>
                  </div>
                </Col>

                {/* Right Column (4 of 12 grid): Toolbox */}
                <Col lg={4} md={12}>
                  {/* Token Helpers Panel */}
                  <div className="bg-white rounded-3 p-3 border h-100">
                    <div className="text-dark fw-bold fs-13 mb-2 uom-header-flex pb-2 border-bottom">
                      <IconifyIcon icon="solar:keyboard-broken" className="text-primary fs-15" />
                      <span>Formula Builder Toolbox</span>
                    </div>
                    <p className="text-muted mb-3 fs-11">
                      Click variables/operators to insert them at your cursor:
                    </p>

                    {/* Variable Tokens */}
                    {Object.keys(variableTypes || {}).length > 0 && (
                      <div className="mb-3">
                        <div className="text-muted fw-bold mb-1.5 uppercase-tracking" style={{ fontSize: '9px', letterSpacing: '0.03em' }}>Variables (Operands)</div>
                        <div className="d-flex flex-wrap gap-1">
                          {Object.entries(variableTypes).map(([key, label]) => (
                            <AppButton
                              key={key}
                              size="sm"
                              type="button"
                              onClick={() => handleInsertToken(key)}
                              className="px-2 py-1 fs-11 font-monospace d-inline-flex align-items-center gap-1 uom-btn-variable"
                              title={label}>
                              <span>{key}</span>
                              <span className="opacity-75" style={{ fontSize: '8px', fontWeight: 'normal' }}>({label})</span>
                            </AppButton>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Operator Tokens */}
                    {Object.keys(operatorTypes || {}).length > 0 && (
                      <div className="mb-3">
                        <div className="text-muted fw-bold mb-1.5 uppercase-tracking" style={{ fontSize: '9px', letterSpacing: '0.03em' }}>Operators</div>
                        <div className="d-flex flex-wrap gap-1">
                          {Object.entries(operatorTypes).map(([key, label]) => (
                            <AppButton
                              key={key}
                              size="sm"
                              type="button"
                              onClick={() => handleInsertToken(key === '//' ? ' // ' : ` ${key} `)}
                              className="px-2.5 py-1 fs-11 font-monospace uom-btn-operator"
                              title={label}>
                              {key}
                            </AppButton>
                          ))}
                          <AppButton
                            size="sm"
                            type="button"
                            onClick={() => handleInsertToken('(')}
                            className="px-2.5 py-1 fs-11 font-monospace uom-btn-operator">
                            (
                          </AppButton>
                          <AppButton
                            size="sm"
                            type="button"
                            onClick={() => handleInsertToken(')')}
                            className="px-2.5 py-1 fs-11 font-monospace uom-btn-operator">
                            )
                          </AppButton>
                          <AppButton
                            size="sm"
                            type="button"
                            onClick={() => handleInsertToken(', ')}
                            className="px-2.5 py-1 fs-11 font-monospace uom-btn-operator"
                            title="Comma separator">
                            ,
                          </AppButton>
                        </div>
                      </div>
                    )}

                    {/* Allowed Functions */}
                    {Object.keys(allowedFunctions || {}).length > 0 && (
                      <div className="mb-0">
                        <div className="text-muted fw-bold mb-1.5 uppercase-tracking" style={{ fontSize: '9px', letterSpacing: '0.03em' }}>Allowed Functions</div>
                        <div className="d-flex flex-wrap gap-1">
                          {Object.entries(allowedFunctions).map(([key, label]) => (
                            <AppButton
                              key={key}
                              size="sm"
                              type="button"
                              onClick={() => handleInsertToken(`${key}(`)}
                              className="px-2 py-1 fs-11 font-monospace d-inline-flex align-items-center gap-2 uom-btn-function"
                              title={label}>
                              <span>{key}()</span>
                              <span className="opacity-75" style={{ fontSize: '8px', fontWeight: 'normal' }}>({label})</span>
                            </AppButton>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </Col>
              </>
            )}

            {/* Status Switch */}
            <Col md={12}>
              <Form.Group className="mt-1">
                <Form.Check
                  type="switch"
                  id="uom-conv-active-switch"
                  label="Active Status"
                  checked={formData.is_active}
                  onChange={(e) => handleChange('is_active', e.target.checked)}
                  className="fs-13 fw-semibold text-dark"
                />
              </Form.Group>
            </Col>
          </Row>
        </Modal.Body>
        <Modal.Footer className="border-top bg-light">
          <ModalActions
            onCancel={onHide}
            cancelDisabled={submitting}
            cancelProps={{ className: 'px-3' }}
            primaryType="submit"
            primaryLabel="Create Conversion"
            primaryLoading={submitting}
            primaryDisabled={submitting || !formData.from_uom || !formData.to_uom || (formData.conversion_type === 'FACTOR' ? !formData.factor : (!formData.formula || !formData.inverse_formula))}
            primaryProps={{ className: 'px-3' }}
          />
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default CreateUomConversionModal
