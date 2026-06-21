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
                        <Col xl={4} lg={6} sm={12}>
                          <Form.Group>
                            <Form.Label className="d-flex justify-content-between align-items-center text-muted fs-12 mb-1">
                              <span>Formula <span className="text-danger">*</span></span>
                              {activeField === 'formula' && <span className="badge bg-soft-primary text-primary fs-10">Active field</span>}
                            </Form.Label>
                            <Form.Control
                              id="uom-conv-edit-formula-input"
                              type="text"
                              value={formData.formula}
                              onChange={(e) => handleFormChange('formula', e.target.value)}
                              onFocus={() => setActiveField('formula')}
                              required
                            />
                          </Form.Group>
                        </Col>
                        <Col xl={4} lg={6} sm={12}>
                          <Form.Group>
                            <Form.Label className="d-flex justify-content-between align-items-center text-muted fs-12 mb-1">
                              <span>Inverse Formula <span className="text-danger">*</span></span>
                              {activeField === 'inverse_formula' && <span className="badge bg-soft-primary text-primary fs-10">Active field</span>}
                            </Form.Label>
                            <Form.Control
                              id="uom-conv-edit-inverse-input"
                              type="text"
                              value={formData.inverse_formula}
                              onChange={(e) => handleFormChange('inverse_formula', e.target.value)}
                              onFocus={() => setActiveField('inverse_formula')}
                              required
                            />
                          </Form.Group>
                        </Col>

                        {/* Formula Help & Live Calculator Builder */}
                        <Col xl={12}>
                          <div className="p-3 border rounded bg-light mt-1">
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
