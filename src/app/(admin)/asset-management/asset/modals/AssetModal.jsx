'use client'

import { useEffect, useMemo, useState } from 'react'
import { Alert, Button, Col, Form, Modal, Row } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'
import useTimedState from '@/hooks/useTimedState'
import { assetApi } from '../utils/assetApi'
import { assetCategoryApi } from '../../asset-category/utils/assetCategoryApi'

const EMPTY_FORM = {
  name: '',
  category: '',
  sub_category: '',
  current_location: '',
  project: '',
  custodian: '',
  purchase_date: '',
  purchase_cost: '',
  warranty_end_date: '',
  default_useful_life_months: '',
  default_residual_value: '',
  depreciation_method: 'STRAIGHT_LINE',
  depreciation_rate_annual: '',
  insurance_policy_no: '',
  insurance_expiry: '',
  insured_value: '',
}

const DEFAULT_DEPRECIATION_METHODS = {
  STRAIGHT_LINE: 'Straight Line',
  DIMINISHING: 'Diminishing / Reducing Balance',
  STRAIGHT_LINE_PERCENT: 'Straight Line (rate of cost)',
}

const REQUIREMENT_PRIORITY = {
  REQUIRED: 0,
  OPTIONAL: 1,
  HIDDEN: 2,
}

const FIELD_KEY_ALIASES = {
  brand: 'brand',
  'model / model number': 'model',
  model: 'model',
  'serial number': 'serial_no',
  'year of manufacture': 'year_of_manufacture',
  'chassis number': 'chassis_no',
  'engine number': 'engine_no',
  'engine no': 'engine_no',
  'registration / license plate': 'registration_no',
  'physical address / location': 'address',
  'land area': 'land_area',
  'ip address': 'ip_address',
  'mac address': 'mac_address',
  hostname: 'hostname',
  'operating system / firmware': 'os_version',
  'capacity / power rating': 'capacity',
  'capacity unit': 'capacity_unit',
  'purchase date': 'purchase_date',
  'purchase cost': 'purchase_cost',
  'warranty end date': 'warranty_end_date',
  'insurance policy number': 'insurance_policy_no',
  'insurance expiry date': 'insurance_expiry',
  'insured / sum assured value': 'insured_value',
  'useful life (months)': 'useful_life_months',
  'residual / salvage value': 'residual_value',
  'depreciation method': 'depreciation_method',
  'depreciation rate (annual %)': 'depreciation_rate_annual',
  'current location': 'current_location',
  location: 'current_location',
  project: 'project',
  'current project': 'project',
  custodian: 'custodian',
  'responsible person': 'custodian',
  'custodian / responsible person': 'custodian',
  'registration expiry date': 'registration_expiry',
  'registration expiry': 'registration_expiry',
  'land area unit': 'land_area_unit',
}

// Mirrors backend AssetField values/labels for assignment fields.
const ASSIGNMENT_FIELD_KEYS = {
  current_location: 'current_location',
  project: 'project',
  custodian: 'custodian',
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

const toApiFieldKey = (value) => {
  const normalizedLabel = String(value || '')
    .trim()
    .toLowerCase()
  return FIELD_KEY_ALIASES[normalizedLabel] || toFieldKey(value)
}

const toCanonicalFieldKey = (value) => {
  const normalized = String(value || '')
    .trim()
    .toLowerCase()

  return FIELD_KEY_ALIASES[normalized] || toFieldKey(value)
}

const getDynamicInputType = (fieldName) => {
  const normalized = String(fieldName || '').toLowerCase()
  if (normalized.includes('date') || normalized.includes('expiry')) return 'date'
  return 'text'
}

const getDynamicPlaceholder = (fieldName, inputType) => {
  if (inputType === 'date') return ''
  return `Enter ${fieldName}`
}

const getDynamicDropdownField = (item) => {
  const keys = [item?.api_field_key, item?.field_key, item?.field_name].map((value) => toCanonicalFieldKey(value)).filter(Boolean)

  if (keys.includes(ASSIGNMENT_FIELD_KEYS.current_location)) return ASSIGNMENT_FIELD_KEYS.current_location
  if (keys.includes(ASSIGNMENT_FIELD_KEYS.project)) return ASSIGNMENT_FIELD_KEYS.project
  if (keys.includes(ASSIGNMENT_FIELD_KEYS.custodian)) return ASSIGNMENT_FIELD_KEYS.custodian

  return null
}

const isValidIPv4 = (value) => {
  const parts = String(value || '').split('.')
  if (parts.length !== 4) return false

  return parts.every((part) => {
    if (!/^\d+$/.test(part)) return false
    const n = Number(part)
    return n >= 0 && n <= 255
  })
}

const isValidIPv6 = (value) => {
  const ip = String(value || '')
  if (!ip.includes(':')) return false

  try {
    const parsed = new URL(`http://[${ip}]`)
    return parsed.hostname === `[${ip}]`
  } catch {
    return false
  }
}

const isValidIpAddress = (value) => {
  if (!value) return true
  return isValidIPv4(value) || isValidIPv6(value)
}

const toAlertErrorMessage = (value) => {
  if (!value) return ''

  if (typeof value === 'string') {
    const raw = value.trim()
    if (!raw) return ''

    if ((raw.startsWith('{') && raw.endsWith('}')) || (raw.startsWith('[') && raw.endsWith(']'))) {
      try {
        return toAlertErrorMessage(JSON.parse(raw))
      } catch {
        return raw
      }
    }

    return raw
  }

  if (typeof value === 'object') {
    if (typeof value.error === 'string' && value.error.trim()) return value.error
    if (typeof value.detail === 'string' && value.detail.trim()) return value.detail

    if (Array.isArray(value.non_field_errors) && value.non_field_errors.length > 0) {
      return String(value.non_field_errors[0])
    }

    const firstArrayEntry = Object.entries(value).find(([, entryValue]) => Array.isArray(entryValue) && entryValue.length > 0)
    if (firstArrayEntry) {
      const [field, messages] = firstArrayEntry
      return `${field}: ${messages[0]}`
    }

    return JSON.stringify(value)
  }

  return String(value)
}

const AssetModal = ({
  show,
  company,
  companyName = '',
  categoryOptions = [],
  subCategoryOptions = [],
  initialCategoryId = '',
  initialSubCategoryId = '',
  onHide,
  onSave,
  submitting,
  error,
}) => {
  const [formData, setFormData] = useState(EMPTY_FORM)
  const [dynamicRequirements, setDynamicRequirements] = useState([])
  const [dynamicValues, setDynamicValues] = useState({})
  const [requirementsLoading, setRequirementsLoading] = useState(false)
  const [requirementsError, setRequirementsError] = useTimedState('')
  const [assetUtilsLoading, setAssetUtilsLoading] = useState(false)
  const [assetUtilsError, setAssetUtilsError] = useTimedState('')
  const [clientValidationError, setClientValidationError] = useTimedState('')
  const [assetUtilsSubCategories, setAssetUtilsSubCategories] = useState([])
  const [locationOptions, setLocationOptions] = useState([])
  const [projectOptions, setProjectOptions] = useState([])
  const [employeeOptions, setEmployeeOptions] = useState([])
  const [depreciationMethodOptions, setDepreciationMethodOptions] = useState(DEFAULT_DEPRECIATION_METHODS)
  const [landAreaUnitOptions, setLandAreaUnitOptions] = useState({})
  const [categoryDefaultsLoading, setCategoryDefaultsLoading] = useState(false)
  const [categoryDefaultsError, setCategoryDefaultsError] = useTimedState('')

  useEffect(() => {
    if (!show) return
    setFormData({
      ...EMPTY_FORM,
      category: String(initialCategoryId || ''),
      sub_category: String(initialSubCategoryId || ''),
    })
    setDynamicRequirements([])
    setDynamicValues({})
    setRequirementsLoading(false)
    setRequirementsError('')
    setAssetUtilsLoading(false)
    setAssetUtilsError('')
    setClientValidationError('')
    setAssetUtilsSubCategories([])
    setLocationOptions([])
    setProjectOptions([])
    setEmployeeOptions([])
    setDepreciationMethodOptions(DEFAULT_DEPRECIATION_METHODS)
    setLandAreaUnitOptions({})
    setCategoryDefaultsLoading(false)
    setCategoryDefaultsError('')
  }, [show, company, initialCategoryId, initialSubCategoryId])

  const depreciationMethodDropdownOptions = useMemo(
    () => Object.entries(depreciationMethodOptions || {}).map(([value, label]) => ({ value, label: String(label) })),
    [depreciationMethodOptions],
  )

  const landAreaUnitDropdownOptions = useMemo(
    () => Object.entries(landAreaUnitOptions || {}).map(([value, label]) => ({ value, label: String(label) })),
    [landAreaUnitOptions],
  )

  const locationDropdownOptions = useMemo(
    () =>
      locationOptions
        .map((item) => ({
          value: String(item?.id || ''),
          label: String(item?.location_name || item?.reference_id || item?.id || ''),
        }))
        .filter((item) => item.value),
    [locationOptions],
  )

  const projectDropdownOptions = useMemo(
    () =>
      projectOptions
        .map((item) => {
          const code = String(item?.code || '').trim()
          const name = String(item?.name || '').trim()
          return {
            value: code,
            label: name && code ? `${name} (${code})` : name || code,
          }
        })
        .filter((item) => item.value),
    [projectOptions],
  )

  const employeeDropdownOptions = useMemo(
    () =>
      employeeOptions
        .map((item) => {
          const employeeId = String(item?.employee_id || '').trim()
          const fullName = String(item?.employee_full_name || '').trim()
          return {
            value: employeeId,
            label: fullName && employeeId ? `${fullName} (${employeeId})` : fullName || employeeId,
          }
        })
        .filter((item) => item.value),
    [employeeOptions],
  )

  const categoryValue = String(formData.category || '')
  const filteredSubCategoryOptions = useMemo(() => {
    if (assetUtilsSubCategories.length > 0) {
      return assetUtilsSubCategories
    }
    return subCategoryOptions.filter((item) => !categoryValue || String(item.category) === categoryValue)
  }, [assetUtilsSubCategories, subCategoryOptions, categoryValue])

  const selectedSubCategoryDetails = useMemo(
    () => filteredSubCategoryOptions.find((item) => String(item.id) === String(formData.sub_category)),
    [filteredSubCategoryOptions, formData.sub_category],
  )

  const modalErrorMessage = useMemo(() => toAlertErrorMessage(error), [error])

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
    if (!formData.category) {
      setAssetUtilsLoading(false)
      setAssetUtilsError('')
      setAssetUtilsSubCategories([])
      setLocationOptions([])
      setProjectOptions([])
      setEmployeeOptions([])
      setDepreciationMethodOptions(DEFAULT_DEPRECIATION_METHODS)
      setLandAreaUnitOptions({})
      setCategoryDefaultsLoading(false)
      setCategoryDefaultsError('')
      return
    }

    let active = true

    ;(async () => {
      setAssetUtilsLoading(true)
      setAssetUtilsError('')
      setCategoryDefaultsLoading(true)
      setCategoryDefaultsError('')
      try {
        const [details, utils] = await Promise.all([assetCategoryApi.getById(formData.category), assetApi.getUtils(company, formData.category)])
        if (!active) return

        setFormData((prev) => ({
          ...prev,
          default_useful_life_months: details?.default_useful_life_months ?? '',
          default_residual_value: details?.default_residual_value ?? '',
          depreciation_method: details?.depreciation_method || prev.depreciation_method,
          depreciation_rate_annual: details?.depreciation_rate_annual ?? '',
        }))

        setAssetUtilsSubCategories(Array.isArray(utils?.asset_sub_categories) ? utils.asset_sub_categories : [])
        setLocationOptions(Array.isArray(utils?.locations) ? utils.locations : [])
        setProjectOptions(Array.isArray(utils?.projects) ? utils.projects : [])
        setEmployeeOptions(Array.isArray(utils?.employees) ? utils.employees : [])
        setDepreciationMethodOptions(
          utils && typeof utils.depreciation_method === 'object' && utils.depreciation_method !== null
            ? utils.depreciation_method
            : DEFAULT_DEPRECIATION_METHODS,
        )
        setLandAreaUnitOptions(utils && typeof utils.land_area_units === 'object' && utils.land_area_units !== null ? utils.land_area_units : {})
      } catch (err) {
        if (!active) return
        setAssetUtilsSubCategories([])
        setLocationOptions([])
        setProjectOptions([])
        setEmployeeOptions([])
        setDepreciationMethodOptions(DEFAULT_DEPRECIATION_METHODS)
        setLandAreaUnitOptions({})
        setAssetUtilsError(err.message || 'Failed to load asset options.')
        setCategoryDefaultsError(err.message || 'Failed to load category defaults.')
      } finally {
        if (active) {
          setAssetUtilsLoading(false)
          setCategoryDefaultsLoading(false)
        }
      }
    })()

    return () => {
      active = false
    }
  }, [formData.category, company])

  useEffect(() => {
    if (!selectedSubCategoryDetails) {
      setDynamicRequirements([])
      setDynamicValues({})
      setRequirementsLoading(false)
      setRequirementsError('')
      return
    }

    setRequirementsLoading(true)
    setRequirementsError('')

    try {
      const inheritedRequirements = Array.isArray(selectedSubCategoryDetails?.inherited_field_requirements)
        ? selectedSubCategoryDetails.inherited_field_requirements
        : []
      const subCategoryRequirements = Array.isArray(selectedSubCategoryDetails?.asset_sub_category_field_requirements)
        ? selectedSubCategoryDetails.asset_sub_category_field_requirements
        : []

      const mergedMap = new Map()

      inheritedRequirements.forEach((item) => {
        const fieldName = String(item?.field_name || '').trim()
        if (!fieldName) return
        mergedMap.set(fieldName.toLowerCase(), {
          field_name: fieldName,
          requirement: normalizeRequirement(item?.requirement),
          field_key: toFieldKey(fieldName),
          api_field_key: toApiFieldKey(fieldName),
        })
      })

      subCategoryRequirements.forEach((item) => {
        const fieldName = String(item?.field_name || '').trim()
        if (!fieldName) return
        mergedMap.set(fieldName.toLowerCase(), {
          field_name: fieldName,
          requirement: normalizeRequirement(item?.requirement),
          field_key: toFieldKey(fieldName),
          api_field_key: toApiFieldKey(fieldName),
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
      setDynamicRequirements([])
      setDynamicValues({})
      setRequirementsError(err.message || 'Failed to load field requirements.')
    } finally {
      setRequirementsLoading(false)
    }
  }, [selectedSubCategoryDetails])

  const visibleDynamicRequirements = useMemo(
    () =>
      dynamicRequirements.filter(
        (item) => item.requirement !== 'HIDDEN' && item.field_key && !Object.values(ASSIGNMENT_FIELD_KEYS).includes(item.api_field_key),
      ),
    [dynamicRequirements],
  )

  const handleDynamicChange = (fieldKey, value) => {
    setDynamicValues((prev) => ({ ...prev, [fieldKey]: value }))
  }

  const handleChange = (key, value) => {
    if (key === 'category') {
      setFormData((prev) => ({
        ...prev,
        category: value,
        sub_category: '',
        current_location: '',
        project: '',
        custodian: '',
        default_useful_life_months: '',
        default_residual_value: '',
        depreciation_method: 'STRAIGHT_LINE',
        depreciation_rate_annual: '',
      }))
      setDynamicRequirements([])
      setDynamicValues({})
      setRequirementsError('')
      setAssetUtilsError('')
      setCategoryDefaultsError('')
      return
    }

    setFormData((prev) => ({ ...prev, [key]: value }))
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    setClientValidationError('')

    if (!formData.category) {
      setClientValidationError('Category is required.')
      return
    }
    if (!formData.sub_category) {
      setClientValidationError('Sub Category is required.')
      return
    }
    if (!formData.name.trim()) {
      setClientValidationError('Name is required.')
      return
    }
    if (!formData.current_location) {
      setClientValidationError('Current Location is required.')
      return
    }
    if (!formData.project) {
      setClientValidationError('Project is required.')
      return
    }
    if (!formData.custodian) {
      setClientValidationError('Custodian is required.')
      return
    }

    const dynamicPayload = {}
    let dynamicValidationError = ''
    visibleDynamicRequirements.forEach((item) => {
      const rawValue = dynamicValues[item.field_key]
      const isRequired = item.requirement === 'REQUIRED'

      if (isRequired && (rawValue === undefined || rawValue === null || String(rawValue).trim() === '')) {
        if (!dynamicValidationError) dynamicValidationError = `${item.field_name} is required.`
      }

      if (rawValue === undefined || rawValue === null || rawValue === '') return

      const inputType = getDynamicInputType(item.field_name)
      dynamicPayload[item.api_field_key || item.field_key] = inputType === 'text' ? String(rawValue).trim() : rawValue
    })

    if (dynamicValidationError) {
      setClientValidationError(dynamicValidationError)
      return
    }

    if (dynamicPayload.ip_address && !isValidIpAddress(dynamicPayload.ip_address)) {
      setClientValidationError('ip_address: Enter a valid IPv4 or IPv6 address.')
      return
    }

    onSave({
      company,
      name: formData.name.trim(),
      category: Number(formData.category),
      sub_category: Number(formData.sub_category),
      ...dynamicPayload,
      current_location: formData.current_location || undefined,
      project: formData.project || undefined,
      custodian: formData.custodian || undefined,
      purchase_date: formData.purchase_date || dynamicPayload.purchase_date || undefined,
      purchase_cost: formData.purchase_cost || dynamicPayload.purchase_cost || undefined,
      warranty_end_date: formData.warranty_end_date || dynamicPayload.warranty_end_date || undefined,
      useful_life_months: formData.default_useful_life_months === '' ? undefined : Number(formData.default_useful_life_months),
      residual_value: formData.default_residual_value || dynamicPayload.residual_value || undefined,
      depreciation_method: formData.depreciation_method || dynamicPayload.depreciation_method,
      depreciation_rate_annual: formData.depreciation_rate_annual || dynamicPayload.depreciation_rate_annual || undefined,
      insurance_policy_no: formData.insurance_policy_no.trim() || dynamicPayload.insurance_policy_no || undefined,
      insurance_expiry: formData.insurance_expiry || dynamicPayload.insurance_expiry || undefined,
      insured_value: formData.insured_value || dynamicPayload.insured_value || undefined,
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
          {modalErrorMessage && (
            <Alert variant="danger" className="mb-3">
              <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
              {modalErrorMessage}
            </Alert>
          )}

          {clientValidationError && (
            <Alert variant="danger" className="mb-3">
              <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
              {clientValidationError}
            </Alert>
          )}

          <Row className="g-3">
            {/* <Col md={12}>
              <Form.Group>
                <Form.Label>Company</Form.Label>
                <Form.Control value={companyName || company} disabled />
              </Form.Group>
            </Col> */}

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
                label="Current Location"
                required
                options={locationDropdownOptions}
                value={formData.current_location}
                onChange={(e) => handleChange('current_location', e.target.value)}
                placeholder="Select current location..."
                showIcon={false}
                disabled={assetUtilsLoading || !formData.category}
              />
            </Col>

            <Col md={6}>
              <UniversalSearchableDropdown
                label="Project"
                required
                options={projectDropdownOptions}
                value={formData.project}
                onChange={(e) => handleChange('project', e.target.value)}
                placeholder="Select project..."
                showIcon={false}
                disabled={assetUtilsLoading || !formData.category}
              />
            </Col>

            <Col md={6}>
              <UniversalSearchableDropdown
                label="Custodian"
                required
                options={employeeDropdownOptions}
                value={formData.custodian}
                onChange={(e) => handleChange('custodian', e.target.value)}
                placeholder="Select custodian..."
                showIcon={false}
                disabled={assetUtilsLoading || !formData.category}
              />
            </Col>

            <Col md={6}>
              <Form.Group>
                <Form.Label>Useful Life (months)</Form.Label>
                <Form.Control
                  type="number"
                  min={1}
                  value={formData.default_useful_life_months}
                  onChange={(e) => handleChange('default_useful_life_months', e.target.value)}
                  placeholder="e.g. 60"
                />
              </Form.Group>
            </Col>

            <Col md={6}>
              <Form.Group>
                <Form.Label>Residual Value</Form.Label>
                <Form.Control
                  type="number"
                  min={0}
                  step="0.01"
                  value={formData.default_residual_value}
                  onChange={(e) => handleChange('default_residual_value', e.target.value)}
                  placeholder="e.g. 5000"
                />
              </Form.Group>
            </Col>

            <Col md={6}>
              <Form.Group>
                <Form.Label>Depreciation Method</Form.Label>
                <Form.Select value={formData.depreciation_method} onChange={(e) => handleChange('depreciation_method', e.target.value)}>
                  {depreciationMethodDropdownOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </Form.Select>
              </Form.Group>
            </Col>

            <Col md={6}>
              <Form.Group>
                <Form.Label>Depreciation Rate Annual (%)</Form.Label>
                <Form.Control
                  type="number"
                  min={0}
                  step="0.01"
                  value={formData.depreciation_rate_annual}
                  onChange={(e) => handleChange('depreciation_rate_annual', e.target.value)}
                  placeholder="e.g. 10"
                />
              </Form.Group>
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

            {categoryDefaultsError && (
              <Col md={12}>
                <Alert variant="danger" className="mb-0">
                  <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
                  {categoryDefaultsError}
                </Alert>
              </Col>
            )}

            {assetUtilsError && (
              <Col md={12}>
                <Alert variant="danger" className="mb-0">
                  <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
                  {assetUtilsError}
                </Alert>
              </Col>
            )}

            {(categoryDefaultsLoading || assetUtilsLoading) && (
              <Col md={12}>
                <Alert variant="light" className="mb-0">
                  <IconifyIcon icon="solar:refresh-broken" className="me-2" />
                  Loading category defaults and asset options...
                </Alert>
              </Col>
            )}

            {visibleDynamicRequirements.map((item) => {
              const inputType = getDynamicInputType(item.field_name)
              const isRequired = item.requirement === 'REQUIRED'
              const isLandAreaUnitField = item.api_field_key === 'land_area_unit'
              const dynamicDropdownField = getDynamicDropdownField(item)
              const dynamicDropdownOptions =
                dynamicDropdownField === 'current_location'
                  ? locationDropdownOptions
                  : dynamicDropdownField === 'project'
                    ? projectDropdownOptions
                    : dynamicDropdownField === 'custodian'
                      ? employeeDropdownOptions
                      : []
              const dynamicDropdownPlaceholder =
                dynamicDropdownField === 'current_location'
                  ? 'Select current location...'
                  : dynamicDropdownField === 'project'
                    ? 'Select project...'
                    : dynamicDropdownField === 'custodian'
                      ? 'Select custodian...'
                      : ''
              return (
                <Col md={6} key={item.field_key}>
                  {isLandAreaUnitField ? (
                    <UniversalSearchableDropdown
                      label={item.field_name}
                      required={isRequired}
                      options={landAreaUnitDropdownOptions}
                      value={dynamicValues[item.field_key] || ''}
                      onChange={(e) => handleDynamicChange(item.field_key, e.target.value)}
                      placeholder="Select land area unit..."
                      showIcon={false}
                      disabled={assetUtilsLoading}
                    />
                  ) : dynamicDropdownField ? (
                    <UniversalSearchableDropdown
                      label={item.field_name}
                      required={isRequired}
                      options={dynamicDropdownOptions}
                      value={dynamicValues[item.field_key] || ''}
                      onChange={(e) => handleDynamicChange(item.field_key, e.target.value)}
                      placeholder={dynamicDropdownPlaceholder}
                      showIcon={false}
                      disabled={assetUtilsLoading}
                    />
                  ) : (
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
                  )}
                </Col>
              )
            })}
          </Row>
        </Modal.Body>

        <Modal.Footer>
          <Button variant="secondary" onClick={onHide} disabled={submitting}>
            Cancel
          </Button>
          <Button
            variant="primary"
            type="submit"
            disabled={
              submitting ||
              assetUtilsLoading ||
              categoryDefaultsLoading ||
              requirementsLoading ||
              (Boolean(formData.category) && Boolean(assetUtilsError)) ||
              (Boolean(formData.category) && Boolean(categoryDefaultsError)) ||
              (Boolean(formData.sub_category) && Boolean(requirementsError))
            }>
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
