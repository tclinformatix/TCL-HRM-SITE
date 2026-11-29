'use client'

import useUtilsOptions from '@/hooks/useUtilsOptions'
import { useEffect, useMemo, useState } from 'react'
import { Col, Form, Modal, Row } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { showToast } from '@/utils/toast'
import { assetApi } from '../utils/assetApi'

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
  insurance_policy_no: '',
  insurance_expiry: '',
  insured_value: '',
}

const isBooleanField = (item) => {
  const key = String(item?.api_field_key || item?.field_key || '').toLowerCase()
  return key === 'requires_fuel_log' || key === 'requires_meter_log' || key === 'requires_work_log'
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



const AssetModal = ({
  show,
  company,
  companyName = '',
  categoryOptions = [],
  categoryDropdown = {},
  subCategoryOptions = [],
  initialCategoryId = '',
  initialCategoryName = '',
  initialSubCategoryId = '',
  initialSubCategoryName = '',
  onHide,
  onSave,
  submitting,
}) => {
  const [formData, setFormData] = useState(EMPTY_FORM)
  const [dynamicRequirements, setDynamicRequirements] = useState([])
  const [dynamicValues, setDynamicValues] = useState({})
  const [requirementsLoading, setRequirementsLoading] = useState(false)
  const [assetUtilsLoading, setAssetUtilsLoading] = useState(false)
  const [landAreaUnitOptions, setLandAreaUnitOptions] = useState({})
  const [categoryDefaultsLoading, setCategoryDefaultsLoading] = useState(false)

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
    setAssetUtilsLoading(false)
    setLandAreaUnitOptions({})
    setCategoryDefaultsLoading(false)
  }, [show, company, initialCategoryId, initialSubCategoryId])

  // Paginated, server-searchable pickers (asset/utils keys); they load once a category is picked.
  const categoryPicked = !!show && !!company && !!formData.category
  const subCategoryField = useUtilsOptions(assetApi.getUtils, 'asset_sub_categories', {
    params: { company_id: company, category_id: formData.category },
enabled: categoryPicked,
    labelKey: 'name',
  })
  const locationField = useUtilsOptions(assetApi.getUtils, 'locations', {
    params: { company_id: company },
enabled: categoryPicked,
    labelKey: (item) => String(item?.location_name || item?.reference_id || item?.id || ''),
  })
  const projectField = useUtilsOptions(assetApi.getUtils, 'projects', {
    params: { company_id: company },
enabled: categoryPicked,
valueKey: 'code',
    labelKey: (item) => {
      const code = String(item?.code || '').trim()
      const name = String(item?.name || '').trim()
      return name && code ? `${name} (${code})` : name || code
    },
    searchParam: 'project_search',
  })
  const employeeField = useUtilsOptions(assetApi.getUtils, 'employees', {
    params: { company_id: company },
enabled: categoryPicked,
valueKey: 'employee_id',
    labelKey: (item) => {
      const employeeId = String(item?.employee_id || '').trim()
      const fullName = String(item?.employee_full_name || '').trim()
      return fullName && employeeId ? `${fullName} (${employeeId})` : fullName || employeeId
    },
    searchParam: 'employee_search',
  })
  const assetUtilsSubCategories = subCategoryField.options

  const locationDropdownOptions = locationField.options
  const projectDropdownOptions = projectField.options
  const employeeDropdownOptions = employeeField.options

  const landAreaUnitDropdownOptions = useMemo(
    () => Object.entries(landAreaUnitOptions || {}).map(([value, label]) => ({ value, label: String(label) })),
    [landAreaUnitOptions],
  )




  const finalCategoryOptions = useMemo(() => {
    const list = [...categoryOptions]
    if (initialCategoryId && !list.some((item) => String(item?.id) === String(initialCategoryId))) {
      list.push({
        id: initialCategoryId,
        name: initialCategoryName || `Category #${initialCategoryId}`,
      })
    }
    return list
  }, [categoryOptions, initialCategoryId, initialCategoryName])

  const categoryValue = String(formData.category || '')
  const filteredSubCategoryOptions = useMemo(() => {
    if (assetUtilsSubCategories.length > 0) {
      return assetUtilsSubCategories
    }
    return subCategoryOptions.filter((item) => {
      if (!categoryValue) return true
      const catId = item?.category_id
      return catId !== null && catId !== undefined && String(catId) === categoryValue
    })
  }, [assetUtilsSubCategories, subCategoryOptions, categoryValue])

  const finalSubCategoryOptions = useMemo(() => {
    const list = [...filteredSubCategoryOptions]
    if (initialSubCategoryId && !list.some((item) => String(item?.id) === String(initialSubCategoryId))) {
      list.push({
        id: initialSubCategoryId,
        name: initialSubCategoryName || `Sub Category #${initialSubCategoryId}`,
      })
    }
    return list
  }, [filteredSubCategoryOptions, initialSubCategoryId, initialSubCategoryName])

  const selectedSubCategoryDetails = useMemo(
    () => finalSubCategoryOptions.find((item) => String(item.id) === String(formData.sub_category))
      || subCategoryField.optionOf(formData.sub_category) || undefined,
    [finalSubCategoryOptions, formData.sub_category], // eslint-disable-line react-hooks/exhaustive-deps
  )

  useEffect(() => {
    if (!formData.sub_category) return
    const picked = subCategoryField.optionOf(formData.sub_category)
    const stillVisible = finalSubCategoryOptions.some((item) => String(item.id) === String(formData.sub_category))
      || (picked && String(picked.category_id) === categoryValue)
    if (!stillVisible) {
      setFormData((prev) => ({ ...prev, sub_category: '' }))
      setDynamicRequirements([])
      setDynamicValues({})
    }
  }, [finalSubCategoryOptions, formData.sub_category])

  useEffect(() => {
    if (!formData.category) {
      setLandAreaUnitOptions({})
      return
    }
    let active = true
    ;(async () => {
      try {
        const utils = await assetApi.getUtils({ static: 'true' })
        if (active) {
          setLandAreaUnitOptions(utils && typeof utils.land_area_units === 'object' && utils.land_area_units !== null ? utils.land_area_units : {})
        }
      } catch (err) {
        if (active) {
          setLandAreaUnitOptions({})
          showToast(err.message || 'Failed to load asset options.', 'danger')
        }
      }
    })()
    return () => {
      active = false
    }
  }, [formData.category, company])

  // The pickers' first pages stand in for the old one-shot load.
  useEffect(() => {
    setAssetUtilsLoading(subCategoryField.loading)
    setCategoryDefaultsLoading(subCategoryField.loading)
  }, [subCategoryField.loading])

  useEffect(() => {
    if (!selectedSubCategoryDetails) {
      setDynamicRequirements([])
      setDynamicValues({})
      setRequirementsLoading(false)
      return
    }

    setRequirementsLoading(true)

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
      showToast(err.message || 'Failed to load field requirements.', 'danger')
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
      }))
      setDynamicRequirements([])
      setDynamicValues({})
      return
    }

    if (key === 'sub_category') {
      setFormData((prev) => ({
        ...prev,
        sub_category: value,
      }))
      return
    }

    setFormData((prev) => ({ ...prev, [key]: value }))
  }

  const handleSubmit = (e) => {
    e.preventDefault()

    if (!formData.category) {
      showToast('Category is required.', 'danger')
      return
    }
    if (!formData.sub_category) {
      showToast('Sub Category is required.', 'danger')
      return
    }
    if (!formData.name.trim()) {
      showToast('Name is required.', 'danger')
      return
    }
    if (!formData.current_location) {
      showToast('Current Location is required.', 'danger')
      return
    }
    if (!formData.custodian) {
      showToast('Custodian is required.', 'danger')
      return
    }

    const dynamicPayload = {}
    let dynamicValidationError = ''
    visibleDynamicRequirements.forEach((item) => {
      const rawValue = dynamicValues[item.field_key]
      const isRequired = item.requirement === 'REQUIRED'
      const isBoolean = isBooleanField(item)

      if (isBoolean) {
        dynamicPayload[item.api_field_key || item.field_key] = Boolean(rawValue)
        return
      }

      if (isRequired && (rawValue === undefined || rawValue === null || String(rawValue).trim() === '')) {
        if (!dynamicValidationError) dynamicValidationError = `${item.field_name} is required.`
      }

      if (rawValue === undefined || rawValue === null || rawValue === '') return

      const inputType = getDynamicInputType(item.field_name)
      dynamicPayload[item.api_field_key || item.field_key] = inputType === 'text' ? String(rawValue).trim() : rawValue
    })

    if (dynamicValidationError) {
      showToast(dynamicValidationError, 'danger')
      return
    }

    if (dynamicPayload.ip_address && !isValidIpAddress(dynamicPayload.ip_address)) {
      showToast('ip_address: Enter a valid IPv4 or IPv6 address.', 'danger')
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
                {...categoryDropdown}
                options={finalCategoryOptions.map((item) => ({ value: String(item.id), label: item.name }))}
                value={formData.category}
                onChange={(e) => handleChange('category', e.target.value)}
                placeholder="Select category..."
                showIcon={false}
                disabled={Boolean(initialCategoryId)}
              />
            </Col>

            <Col md={6}>
              <UniversalSearchableDropdown
                label="Sub Category"
                required
                {...subCategoryField.dropdownProps}
                options={finalSubCategoryOptions.map((item) => ({ value: String(item.id), label: item.name }))}
                value={formData.sub_category}
                onChange={(e) => handleChange('sub_category', e.target.value)}
                placeholder="Select sub category..."
                showIcon={false}
                disabled={Boolean(initialSubCategoryId) || !formData.category}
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
                {...locationField.dropdownProps}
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
                {...projectField.dropdownProps}
                options={projectDropdownOptions}
                value={formData.project}
                onChange={(e) => handleChange('project', e.target.value)}
                placeholder="Select project..."
                showIcon={false}
                disabled={assetUtilsLoading || !formData.category}
                isClearable
              />
            </Col>

            <Col md={6}>
              <UniversalSearchableDropdown
                label="Custodian"
                required
                {...employeeField.dropdownProps}
                options={employeeDropdownOptions}
                value={formData.custodian}
                onChange={(e) => handleChange('custodian', e.target.value)}
                placeholder="Select custodian..."
                showIcon={false}
                disabled={assetUtilsLoading || !formData.category}
              />
            </Col>

            {requirementsLoading && (
              <Col md={12}>
                <div className="d-flex align-items-center text-muted mb-0 py-2">
                  <IconifyIcon icon="solar:refresh-broken" className="spinner-border spinner-border-sm me-2" />
                  Loading field requirements...
                </div>
              </Col>
            )}

            {(categoryDefaultsLoading || assetUtilsLoading) && (
              <Col md={12}>
                <div className="d-flex align-items-center text-muted mb-0 py-2">
                  <IconifyIcon icon="solar:refresh-broken" className="spinner-border spinner-border-sm me-2" />
                  Loading category defaults and asset options...
                </div>
              </Col>
            )}

            {visibleDynamicRequirements.map((item) => {
              const inputType = getDynamicInputType(item.field_name)
              const isRequired = item.requirement === 'REQUIRED'
              const isLandAreaUnitField = item.api_field_key === 'land_area_unit'
              const dynamicDropdownField = getDynamicDropdownField(item)
              const isBoolean = isBooleanField(item)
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
                  ) : isBoolean ? (
                    <Form.Group className="h-100 d-flex align-items-end mb-3">
                      <Form.Check
                        type="checkbox"
                        id={item.field_key}
                        label={item.field_name}
                        checked={Boolean(dynamicValues[item.field_key])}
                        onChange={(e) => handleDynamicChange(item.field_key, e.target.checked)}
                        className="py-2"
                      />
                    </Form.Group>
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
          <AppButton variant="secondary" onClick={onHide} disabled={submitting}>
            Cancel
          </AppButton>
          <AppButton
            variant="primary"
            type="submit"
            disabled={
              submitting ||
              assetUtilsLoading ||
              categoryDefaultsLoading ||
              requirementsLoading
            }>
            {submitting ? (
              <>
                <IconifyIcon icon="solar:refresh-broken" className="" />
                Saving...
              </>
            ) : (
              <>
                <IconifyIcon icon="solar:diskette-broken" className="" />
                Create
              </>
            )}
          </AppButton>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default AssetModal
