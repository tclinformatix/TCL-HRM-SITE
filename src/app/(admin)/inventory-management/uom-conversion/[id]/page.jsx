'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Card, CardBody, CardHeader, Col, Row, Form, Spinner } from 'react-bootstrap'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/PageAccessGuard'
import PageTitle from '@/components/PageTitle'
import LoadingComponent from '@/components/LoadingComponent'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import BackButton from '@/components/BackButton'
import AppButton from '@/components/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { useBulkPagePermissions } from '@/hooks/usePermissions'
import { useModal } from '@/hooks/useModalView'
import { uomConversionApi } from '../utils/uomConversionApi'
import { showToast } from '@/utils/toast'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'

const UomConversionDetailsPage = () => {
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const conversionId = params?.id

  const recordHistory = useModal()

  const { loading: permissionsLoading, hasPermission } = useBulkPagePermissions({
    'bin-location': ['view', 'update', 'audit-view'],
  })

  const can = useMemo(
    () => ({
      view: hasPermission('bin-location', 'view'),
      update: hasPermission('bin-location', 'update'),
      auditView: hasPermission('bin-location', 'audit-view'),
    }),
    [hasPermission],
  )

  const [details, setDetails] = useState(null)
  const [conversionTypes, setConversionTypes] = useState({})
  const [pageLoading, setPageLoading] = useState(true)
  const [isEditing, setIsEditing] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  // States for live formula validator/helper in edit mode
  const [activeField, setActiveField] = useState('formula')
  const [testValues, setTestValues] = useState({})

  const [variableTypes, setVariableTypes] = useState({})
  const [operatorTypes, setOperatorTypes] = useState({})
  const [allowedFunctions, setAllowedFunctions] = useState({})

  // Edit form states
  const [formData, setFormData] = useState({
    conversion_type: '',
    factor: '',
    formula: '',
    inverse_formula: '',
    is_active: true,
  })

  useEffect(() => {
    if (isEditing && variableTypes) {
      const initialTestValues = {}
      Object.keys(variableTypes || {}).forEach((key) => {
        initialTestValues[key] = key === 'x' ? '10' : '2'
      })
      setTestValues(initialTestValues)
    }
  }, [isEditing, variableTypes])

  const loadDetails = useCallback(async () => {
    if (!conversionId) return
    setPageLoading(true)
    try {
      const data = await uomConversionApi.getDetails(conversionId)
      setDetails(data)

      // Initialize form data
      setFormData({
        conversion_type: data.conversion_type || 'FACTOR',
        factor: data.factor || '',
        formula: data.formula || '',
        inverse_formula: data.inverse_formula || '',
        is_active: data.is_active ?? true,
      })

      if (data.company) {
        const utilsData = await uomConversionApi.getUtils(data.company)
        setConversionTypes(utilsData?.conversion_type || {})
        setVariableTypes(utilsData?.variable_types || {})
        setOperatorTypes(utilsData?.operator_types || {})
        setAllowedFunctions(utilsData?.allowed_functions || {})
      }
    } catch (err) {
      showToast(err.message || 'Failed to load UOM conversion details.', 'danger')
    } finally {
      setPageLoading(false)
    }
  }, [conversionId])

  useEffect(() => {
    loadDetails()
  }, [loadDetails])

  const handleBack = () => {
    const defaultCompany = details?.company || searchParams.get('company') || ''
    router.push(`/inventory-management/uom-conversion?company=${defaultCompany}`)
  }

  const handleFormChange = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }))
  }

  const handleInsertToken = (token) => {
    if (!activeField) return
    const inputId = activeField === 'formula' ? 'uom-conv-edit-formula-input' : 'uom-conv-edit-inverse-input'
    const input = document.getElementById(inputId)
    const val = formData[activeField] || ''
    
    if (input) {
      const start = input.selectionStart ?? 0
      const end = input.selectionEnd ?? 0
      const newVal = val.substring(0, start) + token + val.substring(end)
      handleFormChange(activeField, newVal)
      
      setTimeout(() => {
        input.focus()
        input.setSelectionRange(start + token.length, start + token.length)
      }, 0)
    } else {
      handleFormChange(activeField, val + token)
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

  const handleCancelEdit = () => {
    if (details) {
      setFormData({
        conversion_type: details.conversion_type || 'FACTOR',
        factor: details.factor || '',
        formula: details.formula || '',
        inverse_formula: details.inverse_formula || '',
        is_active: details.is_active ?? true,
      })
    }
    setIsEditing(false)
  }

  const handleSubmitEdit = async (e) => {
    e.preventDefault()

    const patchData = {
      conversion_type: formData.conversion_type,
      is_active: formData.is_active,
    }

    if (formData.conversion_type === 'FACTOR') {
      const parsedFactor = parseFloat(formData.factor)
      if (isNaN(parsedFactor) || parsedFactor <= 0) {
        showToast('Factor must be a valid number greater than 0.', 'warning')
        return
      }
      patchData.factor = parsedFactor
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
      patchData.formula = formData.formula.trim()
      patchData.inverse_formula = formData.inverse_formula.trim()
    }

    setSubmitting(true)
    try {
      await uomConversionApi.update(conversionId, patchData)
      showToast('UOM Conversion updated successfully.', 'success')
      setIsEditing(false)
      await loadDetails()
    } catch (err) {
      showToast(err.message || 'Failed to update UOM conversion.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const conversionTypeOptions = useMemo(() => {
    return Object.entries(conversionTypes).map(([key, val]) => ({
      value: key,
      label: val,
    }))
  }, [conversionTypes])

  if (permissionsLoading || pageLoading) {
    return (
      <LoadingComponent
        subName="Inventory Management"
        title="UOM Conversion Details"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      />
    )
  }

  return (
    <PageAccessGuard featureName="bin-location" requiredAction="view">
      <style>{`
        /* Custom premium styles for UOM editor */
        .uom-card-active-formula {
          border-color: #0d6efd !important;
          box-shadow: 0 4px 12px rgba(13, 110, 253, 0.08), 0 0 0 3px rgba(13, 110, 253, 0.15) !important;
          background-color: #f8fafd !important;
        }
        .uom-card-active-inverse {
          border-color: #198754 !important;
          box-shadow: 0 4px 12px rgba(25, 135, 84, 0.08), 0 0 0 3px rgba(25, 135, 84, 0.15) !important;
          background-color: #f7faf8 !important;
        }
        .uom-card-inactive {
          border-color: #e2e8f0 !important;
          background-color: #ffffff !important;
          transition: all 0.2s ease !important;
        }
        .uom-card-inactive:hover {
          border-color: #cbd5e1 !important;
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04) !important;
        }

        /* Calculator keys styling */
        .uom-btn-operator {
          background-color: #f8fafc !important;
          border: 1px solid #e2e8f0 !important;
          border-bottom: 2px solid #cbd5e1 !important;
          color: #334155 !important;
          font-weight: 600 !important;
          transition: all 0.15s ease !important;
          box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05) !important;
        }
        .uom-btn-operator:hover {
          background-color: #f1f5f9 !important;
          border-color: #cbd5e1 !important;
          transform: translateY(-1px) !important;
          box-shadow: 0 2px 4px rgba(0, 0, 0, 0.08) !important;
        }
        .uom-btn-operator:active {
          transform: translateY(1px) !important;
          border-bottom-width: 1px !important;
        }

        .uom-btn-variable {
          background-color: #eff6ff !important;
          border: 1px solid #bfdbfe !important;
          border-bottom: 2px solid #93c5fd !important;
          color: #1e40af !important;
          font-weight: 600 !important;
          transition: all 0.15s ease !important;
          box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05) !important;
        }
        .uom-btn-variable:hover {
          background-color: #dbeafe !important;
          border-color: #93c5fd !important;
          transform: translateY(-1px) !important;
          box-shadow: 0 2px 4px rgba(0, 0, 0, 0.08) !important;
        }
        .uom-btn-variable:active {
          transform: translateY(1px) !important;
          border-bottom-width: 1px !important;
        }

        .uom-btn-function {
          background-color: #f0fdf4 !important;
          border: 1px solid #bbf7d0 !important;
          border-bottom: 2px solid #86efac !important;
          color: #166534 !important;
          font-weight: 600 !important;
          transition: all 0.15s ease !important;
          box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05) !important;
        }
        .uom-btn-function:hover {
          background-color: #dcfce7 !important;
          border-color: #86efac !important;
          transform: translateY(-1px) !important;
          box-shadow: 0 2px 4px rgba(0, 0, 0, 0.08) !important;
        }
        .uom-btn-function:active {
          transform: translateY(1px) !important;
          border-bottom-width: 1px !important;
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
      <PageTitle subName="Inventory Management" title={isEditing ? 'Edit UOM Conversion' : 'UOM Conversion Details'} />

      <Row className="mb-3">
        <Col xl={12}>
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
            <div className="d-flex align-items-center gap-3 flex-nowrap">
              <BackButton onClick={handleBack} className="" />
              <div>
                <h5 className="mb-0">
                  {isEditing ? 'Edit UOM Conversion' : `Conversion: ${details?.from_uom_name} → ${details?.to_uom_name}`}
                </h5>
                <small className="text-muted">
                  {details?.company_name}
                </small>
              </div>
            </div>

            <div className="d-flex flex-nowrap align-items-center justify-content-end gap-2">
              {!isEditing ? (
                <>
                  {can.update && (
                    <AppButton
                      variant="soft-warning"
                      size="sm"
                      className="d-inline-flex align-items-center text-nowrap"
                      onClick={() => setIsEditing(true)}>
                      <IconifyIcon icon="solar:pen-2-broken" className="fs-16" />
                      Edit Conversion
                    </AppButton>
                  )}
                  {can.auditView && (
                    <AppButton
                      variant="soft-secondary"
                      size="sm"
                      className="d-inline-flex align-items-center text-nowrap"
                      onClick={recordHistory.show}>
                      <IconifyIcon icon="solar:history-broken" className="fs-16" />
                      History
                    </AppButton>
                  )}
                </>
              ) : (
                <>
                  <AppButton
                    variant="primary"
                    size="sm"
                    className="d-inline-flex align-items-center text-nowrap gap-1"
                    onClick={handleSubmitEdit}
                    disabled={submitting}>
                    {submitting ? (
                      <Spinner animation="border" size="sm" />
                    ) : (
                      <IconifyIcon icon="solar:diskette-broken" className="fs-16" />
                    )}
                    <span>Save Changes</span>
                  </AppButton>
                  <AppButton
                    variant="light"
                    size="sm"
                    className="d-inline-flex align-items-center text-nowrap"
                    onClick={handleCancelEdit}
                    disabled={submitting}>
                    Cancel
                  </AppButton>
                </>
              )}
            </div>
          </div>
        </Col>
      </Row>

      <Row className="g-3">
        <Col xl={12}>
          <Card className="h-100">
            <CardHeader className="py-2 border-bottom">
              <h6 className="mb-0">Conversion Specifications</h6>
            </CardHeader>
            <CardBody className="p-3">
              {!isEditing ? (
                /* High-Density Overview/Metadata Grid */
                <Row className="gy-3 gx-3">
                  <Col xl={3} lg={4} sm={6}>
                    <span className="text-muted fs-12 mb-1 d-block">From UOM</span>
                    <span className="text-dark fw-semibold fs-13">
                      {details?.from_uom_name || '—'}{' '}
                      {details?.from_uom_symbol ? (
                        <span className="text-muted font-monospace fs-11">({details.from_uom_symbol})</span>
                      ) : null}
                    </span>
                  </Col>

                  <Col xl={3} lg={4} sm={6}>
                    <span className="text-muted fs-12 mb-1 d-block">To UOM</span>
                    <span className="text-dark fw-semibold fs-13">
                      {details?.to_uom_name || '—'}{' '}
                      {details?.to_uom_symbol ? (
                        <span className="text-muted font-monospace fs-11">({details.to_uom_symbol})</span>
                      ) : null}
                    </span>
                  </Col>

                  <Col xl={3} lg={4} sm={6}>
                    <span className="text-muted fs-12 mb-1 d-block">Company</span>
                    <span className="text-dark fw-semibold fs-13">{details?.company_name || '—'}</span>
                  </Col>

                  <Col xl={3} lg={4} sm={6}>
                    <span className="text-muted fs-12 mb-1 d-block">Conversion Type</span>
                    <span className="text-dark fw-semibold fs-13">{details?.conversion_type_display || '—'}</span>
                  </Col>

                  {details?.conversion_type === 'FACTOR' ? (
                    <Col xl={3} lg={4} sm={6}>
                      <span className="text-muted fs-12 mb-1 d-block">Factor</span>
                      <span className="text-primary fw-semibold fs-13 font-monospace">
                        {parseFloat(details?.factor) || details?.factor || '—'}
                      </span>
                    </Col>
                  ) : (
                    <>
                      <Col xl={3} lg={4} sm={6}>
                        <span className="text-muted fs-12 mb-1 d-block">Formula</span>
                        <span className="text-dark fw-semibold fs-13 font-monospace">{details?.formula || '—'}</span>
                      </Col>
                      <Col xl={3} lg={4} sm={6}>
                        <span className="text-muted fs-12 mb-1 d-block">Inverse Formula</span>
                        <span className="text-dark fw-semibold fs-13 font-monospace">{details?.inverse_formula || '—'}</span>
                      </Col>
                    </>
                  )}

                  <Col xl={3} lg={4} sm={6}>
                    <span className="text-muted fs-12 mb-1 d-block">Status</span>
                    <span className={`badge bg-soft-${details?.is_active ? 'success' : 'secondary'} text-${details?.is_active ? 'success' : 'secondary'} fs-11 px-2 py-1`}>
                      {details?.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </Col>
                </Row>
              ) : (
                /* Editable Form Grid */
                <Form onSubmit={handleSubmitEdit}>
                  <Row className="g-3">
                    <Col xl={4} lg={6} sm={12}>
                      <Form.Group>
                        <Form.Label className="text-muted fs-12 mb-1">From UOM</Form.Label>
                        <Form.Control
                          type="text"
                          value={`${details?.from_uom_name || ''} ${details?.from_uom_symbol ? `(${details.from_uom_symbol})` : ''}`}
                          disabled
                          className="bg-light font-monospace"
                        />
                      </Form.Group>
                    </Col>

                    <Col xl={4} lg={6} sm={12}>
                      <Form.Group>
                        <Form.Label className="text-muted fs-12 mb-1">To UOM</Form.Label>
                        <Form.Control
                          type="text"
                          value={`${details?.to_uom_name || ''} ${details?.to_uom_symbol ? `(${details.to_uom_symbol})` : ''}`}
                          disabled
                          className="bg-light font-monospace"
                        />
                      </Form.Group>
                    </Col>

                    <Col xl={4} lg={6} sm={12}>
                      <Form.Group>
                        <Form.Label className="text-muted fs-12 mb-1">Company</Form.Label>
                        <Form.Control type="text" value={details?.company_name || ''} disabled className="bg-light" />
                      </Form.Group>
                    </Col>

                    <Col xl={4} lg={6} sm={12}>
                      <UniversalSearchableDropdown
                        options={conversionTypeOptions}
                        value={formData.conversion_type}
                        label="Conversion Type"
                        onChange={(e) => handleFormChange('conversion_type', e.target.value)}
                        placeholder="Select Conversion Type"
                        required
                      />
                    </Col>

                    {formData.conversion_type === 'FACTOR' ? (
                      <Col xl={8} lg={6} sm={12}>
                        <Form.Group>
                          <Form.Label className="text-muted fs-12 mb-1">
                            Factor <span className="text-danger">*</span>
                          </Form.Label>
                          <Form.Control
                            type="number"
                            step="any"
                            value={formData.factor}
                            onChange={(e) => handleFormChange('factor', e.target.value)}
                            required
                          />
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
                                  setTimeout(() => document.getElementById('uom-conv-edit-formula-input')?.focus(), 0)
                                }}
                                className={`p-3 border rounded-3 transition-all cursor-pointer ${
                                  activeField === 'formula' ? 'uom-card-active-formula' : 'uom-card-inactive'
                                }`}>
                                <div className="d-flex align-items-center justify-content-between mb-2">
                                  <Form.Label className="fw-semibold text-primary mb-0 d-flex align-items-center gap-1 fs-12">
                                    <span className="bullet-indicator bg-primary me-1" style={{ width: '6px', height: '6px', borderRadius: '50%', display: 'inline-block' }}></span>
                                    Formula (Forward) <span className="text-danger">*</span>
                                  </Form.Label>
                                  <span className={`badge ${activeField === 'formula' ? 'bg-primary' : 'bg-secondary bg-opacity-25 text-secondary'} fs-10 px-2.5 py-1`}>
                                    {activeField === 'formula' ? 'Active Focus' : 'Inactive'}
                                  </span>
                                </div>

                                <div className="d-flex align-items-center gap-2 border rounded-3 p-2 bg-light-subtle shadow-xs mb-2">
                                  <span className="badge bg-soft-primary text-primary px-2.5 py-1.5 fs-11 font-monospace border border-primary-subtle select-none">
                                    {details?.to_uom_symbol || 'To UOM'}
                                  </span>
                                  <span className="fs-16 text-muted fw-bold select-none">=</span>
                                  <Form.Control
                                    id="uom-conv-edit-formula-input"
                                    type="text"
                                    value={formData.formula}
                                    onChange={(e) => handleFormChange('formula', e.target.value)}
                                    onFocus={() => setActiveField('formula')}
                                    placeholder="e.g. x * 1.8 + 32"
                                    className="border-0 bg-transparent font-monospace p-1 flex-grow-1 fs-13"
                                    style={{ outline: 'none', boxShadow: 'none' }}
                                    required
                                    title="Right-Hand Side Mathematical Expression"
                                  />
                                </div>

                                <div className="d-flex align-items-center justify-content-between px-1">
                                  <span className="text-muted" style={{ fontSize: '10px' }}>
                                    Use <strong className="text-primary font-monospace">x</strong> for <strong>{details?.from_uom_name || 'From UOM'}</strong> value.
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
                                  setTimeout(() => document.getElementById('uom-conv-edit-inverse-input')?.focus(), 0)
                                }}
                                className={`p-3 border rounded-3 transition-all cursor-pointer ${
                                  activeField === 'inverse_formula' ? 'uom-card-active-inverse' : 'uom-card-inactive'
                                }`}>
                                <div className="d-flex align-items-center justify-content-between mb-2">
                                  <Form.Label className="fw-semibold text-success mb-0 d-flex align-items-center gap-1 fs-12">
                                    <span className="bullet-indicator bg-success me-1" style={{ width: '6px', height: '6px', borderRadius: '50%', display: 'inline-block' }}></span>
                                    Inverse Formula <span className="text-danger">*</span>
                                  </Form.Label>
                                  <span className={`badge ${activeField === 'inverse_formula' ? 'bg-success' : 'bg-secondary bg-opacity-25 text-secondary'} fs-10 px-2.5 py-1`}>
                                    {activeField === 'inverse_formula' ? 'Active Focus' : 'Inactive'}
                                  </span>
                                </div>

                                <div className="d-flex align-items-center gap-2 border rounded-3 p-2 bg-light-subtle shadow-xs mb-2">
                                  <span className="badge bg-soft-success text-success px-2.5 py-1.5 fs-11 font-monospace border border-success-subtle select-none">
                                    {details?.from_uom_symbol || 'From UOM'}
                                  </span>
                                  <span className="fs-16 text-muted fw-bold select-none">=</span>
                                  <Form.Control
                                    id="uom-conv-edit-inverse-input"
                                    type="text"
                                    value={formData.inverse_formula}
                                    onChange={(e) => handleFormChange('inverse_formula', e.target.value)}
                                    onFocus={() => setActiveField('inverse_formula')}
                                    placeholder="e.g. (x - 32) / 1.8"
                                    className="border-0 bg-transparent font-monospace p-1 flex-grow-1 fs-13"
                                    style={{ outline: 'none', boxShadow: 'none' }}
                                    required
                                    title="Right-Hand Side Mathematical Expression"
                                  />
                                </div>

                                <div className="d-flex align-items-center justify-content-between px-1">
                                  <span className="text-muted" style={{ fontSize: '10px' }}>
                                    Use <strong className="text-success font-monospace">x</strong> for <strong>{details?.to_uom_name || 'To UOM'}</strong> value.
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
                            <div className="border rounded-3 p-3 bg-white mt-auto shadow-xs">
                              <div className="d-flex align-items-center justify-content-between mb-3 pb-2 border-bottom">
                                <div className="text-dark fw-bold fs-13 uom-header-flex">
                                  <div className="bg-success bg-opacity-10 p-1 rounded d-flex align-items-center justify-content-center" style={{ width: '24px', height: '24px' }}>
                                    <IconifyIcon icon="solar:play-bold" className="text-success fs-14 d-block" />
                                  </div>
                                  <span>Live Simulation Sandbox</span>
                                </div>
                                <span className="text-muted fs-11">Verify and test your mathematical equations with sample values</span>
                              </div>
                              
                              <Row className="g-3 mt-0">
                                {/* 1. Inputs (6 of 12 grid) */}
                                <Col md={6}>
                                  <div className="p-3 border rounded bg-light bg-opacity-50 h-100">
                                    <span className="text-muted d-block mb-3 uppercase-tracking fw-bold" style={{ fontSize: '9px', letterSpacing: '0.05em' }}>1. Enter Test Input Values</span>
                                    <Row className="g-2">
                                      {Object.entries(variableTypes || {}).map(([key, label]) => (
                                        <Col xs={6} key={key}>
                                          <div className="p-2 uom-input-card shadow-xs">
                                            <label className="text-muted d-block text-truncate mb-1 fw-medium" title={label} style={{ fontSize: '9px' }}>
                                              Variable <strong>{key}</strong> <span className="opacity-75">({label})</span>
                                            </label>
                                            <Form.Control
                                              size="sm"
                                              type="number"
                                              value={testValues[key] ?? ''}
                                              onChange={(e) => setTestValues((p) => ({ ...p, [key]: e.target.value }))}
                                              placeholder="0"
                                              className="border-0 p-0 font-monospace text-dark fw-bold bg-transparent uom-sim-input fs-12"
                                              style={{ outline: 'none', boxShadow: 'none' }}
                                            />
                                          </div>
                                        </Col>
                                      ))}
                                    </Row>
                                  </div>
                                </Col>
                                
                                {/* 2. Simulated Outputs (6 of 12 grid) */}
                                <Col md={6}>
                                  <div className="p-3 border rounded bg-light bg-opacity-50 h-100 d-flex flex-column justify-content-between">
                                    <span className="text-muted d-block mb-3 uppercase-tracking fw-bold" style={{ fontSize: '9px', letterSpacing: '0.05em' }}>2. Live Simulated Outputs</span>
                                    <div className="d-flex flex-column gap-2 flex-grow-1 justify-content-center">
                                      <div className="p-2.5 uom-output-card d-flex align-items-center justify-content-between">
                                        <div>
                                          <span className="text-muted d-block mb-0.5 fw-semibold" style={{ fontSize: '8px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Formula Result</span>
                                          <span className="text-dark font-monospace fw-medium fs-11">
                                            {details?.to_uom_symbol || 'y'} <span className="text-muted opacity-75">(x={testValues['x'] || '0'})</span>
                                          </span>
                                        </div>
                                        <div className="d-flex align-items-center gap-2">
                                          <IconifyIcon icon="solar:arrow-right-linear" className="text-muted fs-12" />
                                          <span className={`fw-bold font-monospace fs-13 px-2 py-1 rounded ${
                                            ['Syntax error', 'Invalid chars', 'Error', 'Input error'].includes(formulaTestResult) 
                                              ? 'bg-danger bg-opacity-10 text-danger' 
                                              : 'bg-primary bg-opacity-10 text-primary'
                                          }`}>
                                            {formulaTestResult}
                                          </span>
                                        </div>
                                      </div>

                                      <div className="p-2.5 uom-output-card d-flex align-items-center justify-content-between">
                                        <div>
                                          <span className="text-muted d-block mb-0.5 fw-semibold" style={{ fontSize: '8px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Inverse Result</span>
                                          <span className="text-dark font-monospace fw-medium fs-11">
                                            {details?.from_uom_symbol || 'x'} <span className="text-muted opacity-75">(x={testValues['x'] || '0'})</span>
                                          </span>
                                        </div>
                                        <div className="d-flex align-items-center gap-2">
                                          <IconifyIcon icon="solar:arrow-right-linear" className="text-muted fs-12" />
                                          <span className={`fw-bold font-monospace fs-13 px-2 py-1 rounded ${
                                            ['Syntax error', 'Invalid chars', 'Error', 'Input error'].includes(inverseTestResult) 
                                              ? 'bg-danger bg-opacity-10 text-danger' 
                                              : 'bg-success bg-opacity-10 text-success'
                                          }`}>
                                            {inverseTestResult}
                                          </span>
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                </Col>
                              </Row>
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

                    <Col xl={12}>
                      <Form.Group>
                        <Form.Check
                          type="switch"
                          id="uom-conv-edit-active-switch"
                          label="Active Status"
                          checked={formData.is_active}
                          onChange={(e) => handleFormChange('is_active', e.target.checked)}
                        />
                      </Form.Group>
                    </Col>
                  </Row>
                </Form>
              )}
            </CardBody>
          </Card>
        </Col>
      </Row>

      <RecordHistoryModal
        show={recordHistory.open}
        onHide={recordHistory.hide}
        fetchData={() => uomConversionApi.getHistory(conversionId)}
        modelName={details ? `UOM Conversion: ${details.from_uom_name} to ${details.to_uom_name}` : ''}
      />
    </PageAccessGuard>
  )
}

export default UomConversionDetailsPage
