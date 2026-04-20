'use client'

import { useEffect, useMemo, useState } from 'react'
import { Alert, Button, Col, Form, Modal, Row } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'
import { assetSubCategoryApi } from '../../asset-sub-category/utils/assetSubCategoryApi'

const EMPTY_FORM = {
  name: '',
  category: '',
  sub_category: '',
  purchase_date: '',
  purchase_cost: '',
  warranty_end_date: '',
  useful_life_months: '',
  residual_value: '',
  depreciation_method: 'STRAIGHT_LINE',
  insurance_policy_no: '',
  insurance_expiry: '',
  insured_value: '',
}

const DEPRECIATION_METHODS = [
  { value: 'STRAIGHT_LINE', label: 'Straight Line' },
  { value: 'DIMINISHING', label: 'Diminishing / Reducing Balance' },
  { value: 'STRAIGHT_LINE_PERCENT', label: 'Straight Line (rate of cost)' },
]

const REQUIREMENT_PRIORITY = {
  REQUIRED: 0,
  OPTIONAL: 1,
  HIDDEN: 2,
}

const normalizeRequirement = (value) =>
  String(value || 'OPTIONAL')
    .trim()
    .toUpperCase()

const toFieldKey = (value) =>
  String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')

const getDynamicInputType = (fieldName) => {
  const normalized = String(fieldName || '').toLowerCase()
  if (normalized.includes('date') || normalized.includes('expiry')) return 'date'
  return 'text'
}

const getDynamicPlaceholder = (fieldName, inputType) => {
  if (inputType === 'date') return ''
  return `Enter ${fieldName}`
}

const AssetModal = ({ show, company, companyName = '', categoryOptions = [], subCategoryOptions = [], onHide, onSave, submitting, error }) => {
  const [formData, setFormData] = useState(EMPTY_FORM)
  const [dynamicRequirements, setDynamicRequirements] = useState([])
  const [dynamicValues, setDynamicValues] = useState({})
  const [requirementsLoading, setRequirementsLoading] = useState(false)
  const [requirementsError, setRequirementsError] = useState('')

  useEffect(() => {
    if (!show) return
    setFormData(EMPTY_FORM)
    setDynamicRequirements([])
    setDynamicValues({})
    setRequirementsLoading(false)
    setRequirementsError('')
  }, [show, company])

  const categoryValue = String(formData.category || '')
  const filteredSubCategoryOptions = useMemo(
    () => subCategoryOptions.filter((item) => !categoryValue || String(item.category) === categoryValue),
    [subCategoryOptions, categoryValue],
  )

  useEffect(() => {
    if (!formData.sub_category) return
    const stillVisible = filteredSubCategoryOptions.some((item) => String(item.id) === String(formData.sub_category))
    if (!stillVisible) {
      setFormData((prev) => ({ ...prev, sub_category: '' }))
      setDynamicRequirements([])
      setDynamicValues({})
      setRequirementsError('')
    }
  }, [filteredSubCategoryOptions, formData.sub_category])

  useEffect(() => {
    if (!formData.sub_category) {
      setDynamicRequirements([])
      setDynamicValues({})
      setRequirementsLoading(false)
      setRequirementsError('')
      return
    }

    let active = true

    ;(async () => {
      setRequirementsLoading(true)
      setRequirementsError('')
      try {
        const details = await assetSubCategoryApi.getById(formData.sub_category)
        if (!active) return

        const inheritedRequirements = Array.isArray(details?.inherited_field_requirements) ? details.inherited_field_requirements : []
        const subCategoryRequirements = Array.isArray(details?.asset_sub_category_field_requirements)
          ? details.asset_sub_category_field_requirements
          : []

        const mergedMap = new Map()

        inheritedRequirements.forEach((item) => {
          const fieldName = String(item?.field_name || '').trim()
          if (!fieldName) return
          mergedMap.set(fieldName.toLowerCase(), {
            field_name: fieldName,
            requirement: normalizeRequirement(item?.requirement),
            field_key: toFieldKey(fieldName),
          })
        })

        subCategoryRequirements.forEach((item) => {
          const fieldName = String(item?.field_name || '').trim()
          if (!fieldName) return
          mergedMap.set(fieldName.toLowerCase(), {
            field_name: fieldName,
            requirement: normalizeRequirement(item?.requirement),
            field_key: toFieldKey(fieldName),
          })
        })

        const mergedRequirements = Array.from(mergedMap.values()).sort((a, b) => {
          const leftPriority = REQUIREMENT_PRIORITY[a.requirement] ?? 99
          const rightPriority = REQUIREMENT_PRIORITY[b.requirement] ?? 99
          if (leftPriority !== rightPriority) return leftPriority - rightPriority
          return a.field_name.localeCompare(b.field_name)
        })

        setDynamicRequirements(mergedRequirements)
        setDynamicValues((prev) => {
          const next = {}
          mergedRequirements.forEach((item) => {
            next[item.field_key] = prev[item.field_key] ?? ''
          })
          return next
        })
      } catch (err) {
        if (!active) return
        setDynamicRequirements([])
        setDynamicValues({})
        setRequirementsError(err.message || 'Failed to load field requirements.')
      } finally {
        if (active) setRequirementsLoading(false)
      }
    })()

    return () => {
      active = false
    }
  }, [formData.sub_category])

  const visibleDynamicRequirements = useMemo(
    () => dynamicRequirements.filter((item) => item.requirement !== 'HIDDEN' && item.field_key),
    [dynamicRequirements],
  )

  const handleDynamicChange = (fieldKey, value) => {
    setDynamicValues((prev) => ({ ...prev, [fieldKey]: value }))
  }

  const handleChange = (key, value) => {
    if (key === 'category') {
      setFormData((prev) => ({ ...prev, category: value, sub_category: '' }))
      setDynamicRequirements([])
      setDynamicValues({})
      setRequirementsError('')
      return
    }

    setFormData((prev) => ({ ...prev, [key]: value }))
  }

  const handleSubmit = (e) => {
    e.preventDefault()

    const dynamicPayload = {}
    visibleDynamicRequirements.forEach((item) => {
      const rawValue = dynamicValues[item.field_key]
      if (rawValue === undefined || rawValue === null || rawValue === '') return

      const inputType = getDynamicInputType(item.field_name)
      dynamicPayload[item.field_key] = inputType === 'text' ? String(rawValue).trim() : rawValue
    })

    onSave({
      company,
      name: formData.name.trim(),
      category: Number(formData.category),
      sub_category: Number(formData.sub_category),
      ...dynamicPayload,
      purchase_date: formData.purchase_date || undefined,
      purchase_cost: formData.purchase_cost || undefined,
      warranty_end_date: formData.warranty_end_date || undefined,
      useful_life_months: formData.useful_life_months === '' ? undefined : Number(formData.useful_life_months),
      residual_value: formData.residual_value || undefined,
      depreciation_method: formData.depreciation_method,
      insurance_policy_no: formData.insurance_policy_no.trim() || undefined,
      insurance_expiry: formData.insurance_expiry || undefined,
      insured_value: formData.insured_value || undefined,
    })
  }

  return (
    <Modal show={show} onHide={onHide} size="lg" centered backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title>
          <IconifyIcon icon="solar:add-circle-broken" className="me-2" />
          Create Asset
        </Modal.Title>
      </Modal.Header>

      <Form onSubmit={handleSubmit}>
        <Modal.Body>
          {error && (
            <Alert variant="danger" className="mb-3">
              <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
              {error}
            </Alert>
          )}

          <Row className="g-3">
            <Col md={12}>
              <Form.Group>
                <Form.Label>Company</Form.Label>
                <Form.Control value={companyName || company} disabled />
              </Form.Group>
            </Col>

            <Col md={12}>
              <Form.Group>
                <Form.Label>
                  Name <span className="text-danger">*</span>
                </Form.Label>
                <Form.Control
                  value={formData.name}
                  onChange={(e) => handleChange('name', e.target.value)}
                  placeholder="e.g. Komatsu PC200 Excavator"
                  required
                />
              </Form.Group>
            </Col>

            <Col md={6}>
              <UniversalSearchableDropdown
                label="Category"
                required
                options={categoryOptions.map((item) => ({ value: String(item.id), label: item.name }))}
                value={formData.category}
                onChange={(e) => handleChange('category', e.target.value)}
                placeholder="Select category..."
                showIcon={false}
              />
            </Col>

            <Col md={6}>
              <UniversalSearchableDropdown
                label="Sub Category"
                required
                options={filteredSubCategoryOptions.map((item) => ({ value: String(item.id), label: item.name }))}
                value={formData.sub_category}
                onChange={(e) => handleChange('sub_category', e.target.value)}
                placeholder="Select sub category..."
                showIcon={false}
                disabled={!formData.category}
              />
            </Col>

            {requirementsError && (
              <Col md={12}>
                <Alert variant="danger" className="mb-0">
                  <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
                  {requirementsError}
                </Alert>
              </Col>
            )}

            {requirementsLoading && (
              <Col md={12}>
                <Alert variant="light" className="mb-0">
                  <IconifyIcon icon="solar:refresh-broken" className="me-2" />
                  Loading field requirements...
                </Alert>
              </Col>
            )}

            {visibleDynamicRequirements.map((item) => {
              const inputType = getDynamicInputType(item.field_name)
              const isRequired = item.requirement === 'REQUIRED'
              return (
                <Col md={6} key={item.field_key}>
                  <Form.Group>
                    <Form.Label>
                      {item.field_name} {isRequired && <span className="text-danger">*</span>}
                    </Form.Label>
                    <Form.Control
                      type={inputType}
                      value={dynamicValues[item.field_key] || ''}
                      onChange={(e) => handleDynamicChange(item.field_key, e.target.value)}
                      placeholder={getDynamicPlaceholder(item.field_name, inputType)}
                      required={isRequired}
                    />
                  </Form.Group>
                </Col>
              )
            })}

            <Col md={6}>
              <Form.Group>
                <Form.Label>Purchase Date</Form.Label>
                <Form.Control type="date" value={formData.purchase_date} onChange={(e) => handleChange('purchase_date', e.target.value)} />
              </Form.Group>
            </Col>

            <Col md={6}>
              <Form.Group>
                <Form.Label>Purchase Cost</Form.Label>
                <Form.Control
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.purchase_cost}
                  onChange={(e) => handleChange('purchase_cost', e.target.value)}
                  placeholder="e.g. 250000.00"
                />
              </Form.Group>
            </Col>

            <Col md={6}>
              <Form.Group>
                <Form.Label>Warranty End Date</Form.Label>
                <Form.Control type="date" value={formData.warranty_end_date} onChange={(e) => handleChange('warranty_end_date', e.target.value)} />
              </Form.Group>
            </Col>

            <Col md={6}>
              <Form.Group>
                <Form.Label>Useful Life (months)</Form.Label>
                <Form.Control
                  type="number"
                  min="0"
                  value={formData.useful_life_months}
                  onChange={(e) => handleChange('useful_life_months', e.target.value)}
                  placeholder="e.g. 120"
                />
              </Form.Group>
            </Col>

            <Col md={6}>
              <Form.Group>
                <Form.Label>Residual Value</Form.Label>
                <Form.Control
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.residual_value}
                  onChange={(e) => handleChange('residual_value', e.target.value)}
                  placeholder="e.g. 25000.00"
                />
              </Form.Group>
            </Col>

            <Col md={6}>
              <Form.Group>
                <Form.Label>Depreciation Method</Form.Label>
                <Form.Select value={formData.depreciation_method} onChange={(e) => handleChange('depreciation_method', e.target.value)}>
                  {DEPRECIATION_METHODS.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </Form.Select>
              </Form.Group>
            </Col>

            <Col md={6}>
              <Form.Group>
                <Form.Label>Insurance Policy No</Form.Label>
                <Form.Control
                  value={formData.insurance_policy_no}
                  onChange={(e) => handleChange('insurance_policy_no', e.target.value)}
                  placeholder="e.g. POL-2023-HEQ"
                />
              </Form.Group>
            </Col>

            <Col md={6}>
              <Form.Group>
                <Form.Label>Insurance Expiry</Form.Label>
                <Form.Control type="date" value={formData.insurance_expiry} onChange={(e) => handleChange('insurance_expiry', e.target.value)} />
              </Form.Group>
            </Col>

            <Col md={6}>
              <Form.Group>
                <Form.Label>Insured Value</Form.Label>
                <Form.Control
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.insured_value}
                  onChange={(e) => handleChange('insured_value', e.target.value)}
                  placeholder="e.g. 220000.00"
                />
              </Form.Group>
            </Col>
          </Row>
        </Modal.Body>

        <Modal.Footer>
          <Button variant="secondary" onClick={onHide} disabled={submitting}>
            Cancel
          </Button>
          <Button
            variant="primary"
            type="submit"
            disabled={submitting || requirementsLoading || (Boolean(formData.sub_category) && Boolean(requirementsError))}>
            {submitting ? (
              <>
                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                Saving...
              </>
            ) : (
              <>
                <IconifyIcon icon="solar:diskette-broken" className="me-1" />
                Create
              </>
            )}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default AssetModal
