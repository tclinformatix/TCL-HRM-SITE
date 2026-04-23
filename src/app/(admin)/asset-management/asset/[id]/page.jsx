'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Alert, Badge, Button, Card, CardBody, CardHeader, Col, Form, Row, Spinner, Table } from 'react-bootstrap'
import { useParams, useRouter } from 'next/navigation'
import PageAccessGuard from '@/components/PageAccessGuard'
import PageTitle from '@/components/PageTitle'
import LoadingComponent from '@/components/LoadingComponent'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { usePagePermissions } from '@/hooks/usePermissions'
import { useModal } from '@/hooks/useModalView'
import { assetApi } from '../utils/assetApi'

const toText = (value) => {
  if (value === null || value === undefined || value === '') return '—'
  return String(value)
}

const FINANCE_NUMBER_LABELS = new Set(['Purchase Cost', 'Insured Value', 'Useful Life (months)', 'Residual Value', 'Depreciation Rate Annual'])

const formatCommaSeparatedNumber = (value) => {
  if (value === null || value === undefined || value === '') return '—'

  const raw = String(value).replace(/,/g, '').trim()
  if (!/^-?\d+(\.\d+)?$/.test(raw)) return toText(value)

  const [integerPart, decimalPart] = raw.split('.')
  const sign = integerPart.startsWith('-') ? '-' : ''
  const absoluteInteger = sign ? integerPart.slice(1) : integerPart
  const groupedInteger = absoluteInteger.replace(/\B(?=(\d{3})+(?!\d))/g, ',')

  if (decimalPart === undefined) return `${sign}${groupedInteger}`
  return `${sign}${groupedInteger}.${decimalPart}`
}

const formatDateTime = (value) => {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)
  return date.toLocaleString()
}

const toStatusLabel = (value) =>
  String(value || '')
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (char) => char.toUpperCase())

const toStatusOptionsFromUtils = (utils) => {
  const raw = utils?.asset_status || utils?.asset_statuses || utils?.status || utils?.statuses || utils?.asset_status_options || utils?.status_options

  if (!raw) return []

  if (Array.isArray(raw)) {
    return raw
      .map((item) => {
        if (!item) return null
        if (typeof item === 'string') return { value: item, label: toStatusLabel(item) }
        if (typeof item === 'object' && item.value) return { value: String(item.value), label: item.label || toStatusLabel(item.value) }
        return null
      })
      .filter(Boolean)
  }

  if (typeof raw === 'object') {
    return Object.entries(raw).map(([value, label]) => ({ value: String(value), label: String(label || toStatusLabel(value)) }))
  }

  return []
}

const UPDATE_FIELDS = [
  { key: 'name', label: 'Name', type: 'text', alwaysVisible: true },
  { key: 'brand', label: 'Brand', type: 'text' },
  { key: 'model', label: 'Model', type: 'text' },
  { key: 'serial_no', label: 'Serial No', type: 'text' },
  { key: 'engine_no', label: 'Engine No', type: 'text' },
  { key: 'chassis_no', label: 'Chassis No', type: 'text' },
  { key: 'registration_no', label: 'Registration No', type: 'text' },
  { key: 'registration_expiry', label: 'Registration Expiry', type: 'date' },
  { key: 'ip_address', label: 'IP Address', type: 'text' },
  { key: 'mac_address', label: 'MAC Address', type: 'text' },
  { key: 'hostname', label: 'Hostname', type: 'text' },
  { key: 'os_version', label: 'OS Version', type: 'text' },
  { key: 'purchase_date', label: 'Purchase Date', type: 'date' },
  { key: 'purchase_cost', label: 'Purchase Cost', type: 'number', step: '0.01', min: '0' },
  { key: 'warranty_end_date', label: 'Warranty End Date', type: 'date' },
  { key: 'insurance_policy_no', label: 'Insurance Policy No', type: 'text' },
  { key: 'insurance_expiry', label: 'Insurance Expiry', type: 'date' },
  { key: 'insured_value', label: 'Insured Value', type: 'number', step: '0.01', min: '0' },
  { key: 'useful_life_months', label: 'Useful Life (months)', type: 'number', min: '0' },
  { key: 'residual_value', label: 'Residual Value', type: 'number', step: '0.01', min: '0' },
  { key: 'depreciation_method', label: 'Depreciation Method', type: 'depreciation_method' },
  { key: 'depreciation_rate_annual', label: 'Depreciation Rate Annual', type: 'number', step: '0.01', min: '0' },
]

const DEFAULT_DEPRECIATION_METHODS = {
  STRAIGHT_LINE: 'Straight Line',
  DIMINISHING: 'Diminishing / Reducing Balance',
  STRAIGHT_LINE_PERCENT: 'Straight Line (rate of cost)',
}

const normalizeRequirement = (value) =>
  String(value || 'OPTIONAL')
    .trim()
    .toUpperCase()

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

const toDateInputValue = (value) => {
  if (!value) return ''
  const raw = String(value)
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw
  return raw.slice(0, 10)
}

const isDateLikeField = (fieldKey) => {
  const key = String(fieldKey || '').toLowerCase()
  return key.includes('date') || key.includes('expiry')
}

const NUMBER_FIELD_CONFIGS = {
  purchase_cost: { step: '0.01', min: '0' },
  insured_value: { step: '0.01', min: '0' },
  useful_life_months: { min: '0' },
  residual_value: { step: '0.01', min: '0' },
  depreciation_rate_annual: { step: '0.01', min: '0' },
  land_area: { step: '0.01', min: '0' },
  year_of_manufacture: { min: '0' },
}

const toRequirementUpdateForm = (details) => {
  const next = {}
  const requirements = details?.field_requirements
  if (!requirements || typeof requirements !== 'object') return next

  Object.entries(requirements).forEach(([fieldKey, requirement]) => {
    if (!fieldKey || normalizeRequirement(requirement) === 'HIDDEN') return
    const rawValue = details?.[fieldKey]
    next[fieldKey] = isDateLikeField(fieldKey) ? toDateInputValue(rawValue) : (rawValue ?? '')
  })

  return next
}

const toFullUpdateForm = (details) => ({
  ...toUpdateForm(details),
  ...toRequirementUpdateForm(details),
})

const toUpdateForm = (details) => ({
  name: details?.name || '',
  brand: details?.brand || '',
  model: details?.model || '',
  serial_no: details?.serial_no || '',
  engine_no: details?.engine_no || '',
  chassis_no: details?.chassis_no || '',
  registration_no: details?.registration_no || '',
  registration_expiry: toDateInputValue(details?.registration_expiry),
  ip_address: details?.ip_address || '',
  mac_address: details?.mac_address || '',
  hostname: details?.hostname || '',
  os_version: details?.os_version || '',
  purchase_date: toDateInputValue(details?.purchase_date),
  purchase_cost: details?.purchase_cost || '',
  warranty_end_date: toDateInputValue(details?.warranty_end_date),
  insurance_policy_no: details?.insurance_policy_no || '',
  insurance_expiry: toDateInputValue(details?.insurance_expiry),
  insured_value: details?.insured_value || '',
  useful_life_months: details?.useful_life_months ?? '',
  residual_value: details?.residual_value || '',
  depreciation_method: details?.depreciation_method || 'STRAIGHT_LINE',
  depreciation_rate_annual: details?.depreciation_rate_annual ?? '',
})

const AssetDetailsPage = () => {
  const params = useParams()
  const router = useRouter()
  const assetId = params?.id
  const recordHistory = useModal()

  const { loading: permissionsLoading, hasPermission } = usePagePermissions('asset', [
    'view',
    'create',
    'update',
    'delete',
    'audit-view',
    'audit-view-model',
  ])

  const can = useMemo(
    () => ({
      update: hasPermission('update'),
      auditView: hasPermission('audit-view'),
    }),
    [hasPermission],
  )

  const [asset, setAsset] = useState(null)
  const [pageLoading, setPageLoading] = useState(true)
  const [error, setError] = useState('')
  const [editMode, setEditMode] = useState(false)
  const [statusValue, setStatusValue] = useState('')
  const [statusOptionsFromUtils, setStatusOptionsFromUtils] = useState([])
  const [assetFieldChoices, setAssetFieldChoices] = useState({})
  const [locationOptions, setLocationOptions] = useState([])
  const [projectOptions, setProjectOptions] = useState([])
  const [employeeOptions, setEmployeeOptions] = useState([])
  const [depreciationMethodOptions, setDepreciationMethodOptions] = useState(DEFAULT_DEPRECIATION_METHODS)
  const [landAreaUnitOptions, setLandAreaUnitOptions] = useState({})
  const [statusUpdating, setStatusUpdating] = useState(false)
  const [statusError, setStatusError] = useState('')
  const [statusSuccess, setStatusSuccess] = useState('')
  const [updateForm, setUpdateForm] = useState({})
  const [updateError, setUpdateError] = useState('')
  const [updateSuccess, setUpdateSuccess] = useState('')
  const [updatingAsset, setUpdatingAsset] = useState(false)

  const loadAsset = useCallback(async () => {
    if (!assetId) return

    setPageLoading(true)
    setError('')
    try {
      const details = await assetApi.getById(assetId)
      setAsset(details)
      setUpdateForm(toFullUpdateForm(details))
      const companyId = details?.company
      const categoryId = details?.category
      if (companyId && categoryId) {
        const utils = await assetApi.getUtils(companyId, categoryId)
        setStatusOptionsFromUtils(toStatusOptionsFromUtils(utils))
        setAssetFieldChoices(utils?.asset_field_choices && typeof utils.asset_field_choices === 'object' ? utils.asset_field_choices : {})
        setLocationOptions(Array.isArray(utils?.locations) ? utils.locations : [])
        setProjectOptions(Array.isArray(utils?.projects) ? utils.projects : [])
        setEmployeeOptions(Array.isArray(utils?.employees) ? utils.employees : [])
        setDepreciationMethodOptions(
          utils && typeof utils?.depreciation_method === 'object' && utils.depreciation_method !== null
            ? utils.depreciation_method
            : DEFAULT_DEPRECIATION_METHODS,
        )
        setLandAreaUnitOptions(utils && typeof utils?.land_area_units === 'object' && utils.land_area_units !== null ? utils.land_area_units : {})
      } else {
        setStatusOptionsFromUtils([])
        setAssetFieldChoices({})
        setLocationOptions([])
        setProjectOptions([])
        setEmployeeOptions([])
        setDepreciationMethodOptions(DEFAULT_DEPRECIATION_METHODS)
        setLandAreaUnitOptions({})
      }
      setStatusValue(String(details?.status || ''))
    } catch (err) {
      setError(err.message || 'Failed to load asset details.')
      setLocationOptions([])
      setProjectOptions([])
      setEmployeeOptions([])
      setDepreciationMethodOptions(DEFAULT_DEPRECIATION_METHODS)
      setLandAreaUnitOptions({})
    } finally {
      setPageLoading(false)
    }
  }, [assetId])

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

  useEffect(() => {
    loadAsset()
  }, [loadAsset])

  useEffect(() => {
    const title = asset?.name ? `Asset Details - ${asset.name} - NEXORA` : 'Asset Details - NEXORA'
    document.title = title
    return () => {
      document.title = 'NEXORA'
    }
  }, [asset?.name])

  useEffect(() => {
    if (!statusSuccess) return

    const timeout = setTimeout(() => {
      setStatusSuccess('')
    }, 5000)

    return () => clearTimeout(timeout)
  }, [statusSuccess])

  useEffect(() => {
    if (!updateSuccess) return

    const timeout = setTimeout(() => {
      setUpdateSuccess('')
    }, 5000)

    return () => clearTimeout(timeout)
  }, [updateSuccess])

  const fieldRequirements = useMemo(() => {
    const raw = asset?.field_requirements
    if (!raw || typeof raw !== 'object') return {}
    return Object.entries(raw).reduce((acc, [key, value]) => {
      acc[key] = normalizeRequirement(value)
      return acc
    }, {})
  }, [asset?.field_requirements])

  const filterHiddenRows = useCallback(
    (rows) =>
      rows
        .filter((row) => {
          if (!row?.fieldKey || row?.alwaysVisible) return true
          return fieldRequirements[row.fieldKey] !== 'HIDDEN'
        })
        .map((row) => [row.label, row.value]),
    [fieldRequirements],
  )

  const toFieldLabel = useCallback(
    (key) => {
      const fromUtils = assetFieldChoices?.[key]
      if (fromUtils) return String(fromUtils)
      return String(key || '')
        .replace(/_/g, ' ')
        .replace(/\b\w/g, (char) => char.toUpperCase())
    },
    [assetFieldChoices],
  )

  const getAssetFieldValue = useCallback(
    (key) => {
      if (key === 'current_location') return asset?.current_location_name || asset?.current_location
      if (key === 'project') return asset?.project_name || asset?.project
      if (key === 'custodian') return asset?.custodian_name || asset?.custodian
      if (key === 'depreciation_method') return asset?.depreciation_method_display || asset?.depreciation_method
      return asset?.[key]
    },
    [asset],
  )

  const visibleDynamicRows = useMemo(
    () =>
      Object.entries(fieldRequirements)
        .filter(([, requirement]) => requirement !== 'HIDDEN')
        .map(([fieldKey]) => ({
          fieldKey,
          label: toFieldLabel(fieldKey),
          value: getAssetFieldValue(fieldKey),
        })),
    [fieldRequirements, toFieldLabel, getAssetFieldValue],
  )

  const assignmentFieldKeys = useMemo(() => new Set(['current_location', 'project', 'custodian']), [])

  const lifecycleFieldPrefixes = useMemo(() => ['purchase_', 'warranty_', 'insurance_', 'useful_life_', 'residual_', 'depreciation_'], [])

  const identityRows = useMemo(
    () =>
      filterHiddenRows([
        { label: 'Asset Code', value: asset?.asset_code, alwaysVisible: true },
        { label: 'Name', value: asset?.name, alwaysVisible: true },
        { label: 'Company', value: asset?.company_name, alwaysVisible: true },
        { label: 'Category', value: asset?.category_name, alwaysVisible: true },
        { label: 'Sub Category', value: asset?.sub_category_name, alwaysVisible: true },
        { label: 'Status', value: asset?.status_display, alwaysVisible: true },
      ]),
    [asset, filterHiddenRows],
  )

  const specificationRows = useMemo(
    () =>
      visibleDynamicRows
        .filter((row) => !assignmentFieldKeys.has(row.fieldKey) && !lifecycleFieldPrefixes.some((prefix) => row.fieldKey.startsWith(prefix)))
        .map((row) => [row.label, row.value]),
    [visibleDynamicRows, assignmentFieldKeys, lifecycleFieldPrefixes],
  )

  const lifecycleRows = useMemo(
    () =>
      visibleDynamicRows
        .filter((row) => !assignmentFieldKeys.has(row.fieldKey) && lifecycleFieldPrefixes.some((prefix) => row.fieldKey.startsWith(prefix)))
        .map((row) => [row.label, row.value]),
    [visibleDynamicRows, assignmentFieldKeys, lifecycleFieldPrefixes],
  )

  const assignmentRows = useMemo(
    () => visibleDynamicRows.filter((row) => assignmentFieldKeys.has(row.fieldKey)).map((row) => [row.label, row.value]),
    [visibleDynamicRows, assignmentFieldKeys],
  )

  const assetCustodianHistoryRows = useMemo(
    () => (Array.isArray(asset?.asset_custodian_history) ? asset.asset_custodian_history : []),
    [asset?.asset_custodian_history],
  )

  const assetStatusHistoryRows = useMemo(
    () => (Array.isArray(asset?.asset_status_history) ? asset.asset_status_history : []),
    [asset?.asset_status_history],
  )

  const statusOptions = useMemo(() => {
    const currentStatus = String(asset?.status || '').trim()
    const options = [...statusOptionsFromUtils]
    const exists = options.some((option) => option.value === currentStatus)
    if (currentStatus && !exists) {
      options.unshift({ value: currentStatus, label: toStatusLabel(currentStatus) })
    }
    return options
  }, [asset?.status, statusOptionsFromUtils])

  const statusUpdateDisabled = useMemo(() => {
    if (!asset || statusUpdating) return true
    if (!statusValue) return true
    return String(statusValue) === String(asset?.status || '')
  }, [asset, statusValue, statusUpdating])

  const editableFields = useMemo(() => {
    const baseFields = UPDATE_FIELDS.filter((field) => {
      if (field.alwaysVisible) return true
      return fieldRequirements[field.key] !== 'HIDDEN'
    })

    const baseFieldKeys = new Set(baseFields.map((field) => field.key))

    const requirementFields = Object.entries(fieldRequirements)
      .filter(([fieldKey, requirement]) => requirement !== 'HIDDEN' && !baseFieldKeys.has(fieldKey))
      .map(([fieldKey]) => {
        const numberConfig = NUMBER_FIELD_CONFIGS[fieldKey]
        const type = isDateLikeField(fieldKey) ? 'date' : numberConfig ? 'number' : 'text'

        return {
          key: fieldKey,
          label: toFieldLabel(fieldKey),
          type,
          ...(numberConfig || {}),
        }
      })

    return [...baseFields, ...requirementFields]
  }, [fieldRequirements, toFieldLabel])

  const updateDisabled = useMemo(() => {
    if (!asset) return true

    return editableFields.every((field) => {
      const formValue = updateForm[field.key] ?? ''
      const assetValue = field.type === 'date' ? toDateInputValue(asset?.[field.key]) : String(asset?.[field.key] ?? '')
      return String(formValue ?? '') === String(assetValue ?? '')
    })
  }, [asset, editableFields, updateForm])

  const handleUpdateFormChange = useCallback((key, value) => {
    setUpdateForm((prev) => ({ ...prev, [key]: value }))
  }, [])

  const handleStartEdit = useCallback(() => {
    setUpdateError('')
    setUpdateSuccess('')
    setUpdateForm(toFullUpdateForm(asset))
    setEditMode(true)
  }, [asset])

  const handleCancelEdit = useCallback(() => {
    setEditMode(false)
    setUpdateError('')
    setUpdateSuccess('')
    setUpdateForm(toFullUpdateForm(asset))
  }, [asset])

  const getFieldDropdownOptions = useCallback(
    (fieldKey) => {
      if (fieldKey === 'depreciation_method') return depreciationMethodDropdownOptions
      if (fieldKey === 'current_location') return locationDropdownOptions
      if (fieldKey === 'project') return projectDropdownOptions
      if (fieldKey === 'custodian') return employeeDropdownOptions
      if (fieldKey === 'land_area_unit') return landAreaUnitDropdownOptions
      return []
    },
    [depreciationMethodDropdownOptions, locationDropdownOptions, projectDropdownOptions, employeeDropdownOptions, landAreaUnitDropdownOptions],
  )

  const handleStatusUpdate = useCallback(async () => {
    if (!assetId || !statusValue) return

    setStatusError('')
    setStatusSuccess('')
    setStatusUpdating(true)

    try {
      const result = await assetApi.changeStatus(assetId, statusValue)
      setStatusSuccess(result?.message || 'Status updated successfully.')
      await loadAsset()
    } catch (err) {
      setStatusError(err.message || 'Failed to update status.')
    } finally {
      setStatusUpdating(false)
    }
  }, [assetId, statusValue, loadAsset])

  const handleAssetUpdate = useCallback(async () => {
    if (!assetId || !asset) return

    setUpdateError('')
    setUpdateSuccess('')

    const missingRequired = editableFields.find((field) => {
      const req = fieldRequirements[field.key]
      if (req !== 'REQUIRED') return false
      const value = String(updateForm[field.key] ?? '').trim()
      return value === ''
    })

    if (missingRequired) {
      setUpdateError(`${missingRequired.label} is required.`)
      return
    }

    const ipValue = String(updateForm.ip_address ?? '').trim()
    if (ipValue && !isValidIpAddress(ipValue)) {
      setUpdateError('IP Address must be a valid IPv4 or IPv6 address.')
      return
    }

    const payload = {}
    editableFields.forEach((field) => {
      const currentValue = updateForm[field.key]
      const normalizedCurrent = field.type === 'date' ? toDateInputValue(currentValue) : String(currentValue ?? '').trim()
      const normalizedOriginal = field.type === 'date' ? toDateInputValue(asset?.[field.key]) : String(asset?.[field.key] ?? '').trim()

      if (normalizedCurrent === normalizedOriginal) return

      if (normalizedCurrent === '') {
        payload[field.key] = null
        return
      }

      payload[field.key] = normalizedCurrent
    })

    if (Object.keys(payload).length === 0) {
      setUpdateError('No changes to update.')
      return
    }

    setUpdatingAsset(true)
    try {
      const result = await assetApi.update(assetId, payload)
      setAsset(result)
      setUpdateForm(toFullUpdateForm(result))
      setUpdateSuccess('Asset updated successfully.')
      setEditMode(false)
    } catch (err) {
      setUpdateError(err.message || 'Failed to update asset.')
    } finally {
      setUpdatingAsset(false)
    }
  }, [assetId, asset, editableFields, fieldRequirements, updateForm])

  if (permissionsLoading || pageLoading) {
    return (
      <LoadingComponent subName="Asset Management" title="Asset Details" message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'} />
    )
  }

  return (
    <PageAccessGuard featureName="asset" requiredAction="view">
      <>
        <PageTitle subName="Asset Management" title="Asset Details" />

        {error && (
          <Row>
            <Col xl={12}>
              <Alert variant="danger" className="d-flex align-items-center gap-2">
                <IconifyIcon icon="solar:danger-triangle-broken" />
                {error}
              </Alert>
            </Col>
          </Row>
        )}

        {updateSuccess && (
          <Row>
            <Col xl={12}>
              <Alert variant="success" dismissible onClose={() => setUpdateSuccess('')}>
                <IconifyIcon icon="solar:check-circle-broken" className="me-2" />
                {updateSuccess}
              </Alert>
            </Col>
          </Row>
        )}

        {statusSuccess && (
          <Row>
            <Col xl={12}>
              <Alert variant="success" dismissible onClose={() => setStatusSuccess('')}>
                <IconifyIcon icon="solar:check-circle-broken" className="me-2" />
                {statusSuccess}
              </Alert>
            </Col>
          </Row>
        )}

        {statusError && (
          <Row>
            <Col xl={12}>
              <Alert variant="danger" dismissible onClose={() => setStatusError('')}>
                <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
                {statusError}
              </Alert>
            </Col>
          </Row>
        )}

        {updateError && (
          <Row>
            <Col xl={12}>
              <Alert variant="danger" dismissible onClose={() => setUpdateError('')}>
                <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
                {updateError}
              </Alert>
            </Col>
          </Row>
        )}

        <Row className="mb-3">
          <Col xl={12}>
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
              <div className="d-flex align-items-center gap-3 flex-nowrap">
                <Button variant="outline-secondary" size="sm" onClick={() => router.push('/asset-management/asset')}>
                  <IconifyIcon icon="solar:arrow-left-broken" className="me-1" />
                  Back
                </Button>
                <h5 className="mb-0">{asset?.name || 'Asset'}</h5>
              </div>

              <div className="asset-details-actions d-flex flex-nowrap align-items-center justify-content-end gap-2">
                {can.update && !editMode && (
                  <>
                    <Form.Select
                      size="sm"
                      className="status-select"
                      value={statusValue}
                      onChange={(e) => setStatusValue(e.target.value)}
                      disabled={statusUpdating || !asset}>
                      <option value="">Select status</option>
                      {statusOptions.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </Form.Select>

                    <Button
                      variant="primary"
                      size="sm"
                      className="status-action-btn d-inline-flex align-items-center text-nowrap"
                      onClick={handleStatusUpdate}
                      disabled={statusUpdateDisabled}>
                      {statusUpdating ? (
                        <>
                          <Spinner animation="border" size="sm" className="me-1" />
                          Updating...
                        </>
                      ) : (
                        <>
                          <IconifyIcon icon="solar:restart-broken" className="me-1" />
                          Change Status
                        </>
                      )}
                    </Button>
                  </>
                )}

                {can.update && !editMode && (
                  <Button variant="warning" size="sm" className="action-btn d-inline-flex align-items-center text-nowrap" onClick={handleStartEdit}>
                    <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                    Update Asset
                  </Button>
                )}

                {can.update && editMode && (
                  <>
                    <Button variant="light" size="sm" className="action-btn text-nowrap" onClick={handleCancelEdit} disabled={updatingAsset}>
                      Cancel
                    </Button>
                    <Button
                      variant="primary"
                      size="sm"
                      className="action-btn d-inline-flex align-items-center text-nowrap"
                      onClick={handleAssetUpdate}
                      disabled={updatingAsset || updateDisabled}>
                      {updatingAsset ? (
                        <>
                          <Spinner animation="border" size="sm" className="me-1" />
                          Updating...
                        </>
                      ) : (
                        <>
                          <IconifyIcon icon="solar:diskette-broken" className="me-1" />
                          Save
                        </>
                      )}
                    </Button>
                  </>
                )}
                {can.auditView && (
                  <Button
                    variant="secondary"
                    size="sm"
                    className="action-btn d-inline-flex align-items-center text-nowrap"
                    onClick={recordHistory.show}>
                    <IconifyIcon icon="solar:history-broken" className="me-1" />
                    History
                  </Button>
                )}
              </div>
            </div>
          </Col>
        </Row>

        {editMode ? (
          <Row className="mb-3">
            <Col xl={12}>
              <Card>
                <CardHeader className="py-2 d-flex align-items-center justify-content-between">
                  <h6 className="mb-0">Update Asset</h6>
                  <small className="text-muted">Company, Category, Sub Category and Asset Code are read-only.</small>
                </CardHeader>
                <CardBody>
                  <Row className="g-3">
                    {editableFields.map((field) => {
                      const requirement = fieldRequirements[field.key]
                      const isRequired = requirement === 'REQUIRED'
                      const value = updateForm[field.key] ?? ''

                      const dropdownOptions = getFieldDropdownOptions(field.key)
                      if (dropdownOptions.length > 0) {
                        return (
                          <Col md={6} key={field.key}>
                            <UniversalSearchableDropdown
                              label={field.label}
                              required={isRequired}
                              options={dropdownOptions}
                              value={String(value)}
                              onChange={(e) => handleUpdateFormChange(field.key, e.target.value)}
                              placeholder={`Select ${field.label.toLowerCase()}...`}
                              showIcon={false}
                              disabled={updatingAsset}
                            />
                          </Col>
                        )
                      }

                      return (
                        <Col md={6} key={field.key}>
                          <Form.Group>
                            <Form.Label>
                              {field.label} {isRequired && <span className="text-danger">*</span>}
                            </Form.Label>
                            <Form.Control
                              type={field.type}
                              value={value}
                              min={field.min}
                              step={field.step}
                              onChange={(e) => handleUpdateFormChange(field.key, e.target.value)}
                              required={isRequired}
                              disabled={updatingAsset}
                            />
                          </Form.Group>
                        </Col>
                      )
                    })}
                  </Row>
                </CardBody>
              </Card>
            </Col>
          </Row>
        ) : (
          <Row className="g-3">
            <Col xl={6} className="d-grid gap-3 align-content-start">
              <Card>
                <CardHeader className="py-2">
                  <h6 className="mb-0">Identity</h6>
                </CardHeader>
                <CardBody>
                  {error && !asset ? (
                    <div className="text-center py-4">
                      <Button variant="primary" onClick={loadAsset}>
                        <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                        Retry
                      </Button>
                    </div>
                  ) : (
                    <Table size="sm" responsive className="mb-0 align-middle">
                      <tbody>
                        {identityRows.map(([label, value]) => (
                          <tr key={label}>
                            <th style={{ width: '38%' }}>{label}</th>
                            <td>
                              {label === 'Status' ? (
                                <Badge bg="secondary" className="bg-opacity-10 text-secondary fw-normal">
                                  {toText(value)}
                                </Badge>
                              ) : (
                                toText(value)
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </Table>
                  )}
                </CardBody>
              </Card>
              {lifecycleRows.length > 0 && (
                <Card>
                  <CardHeader className="py-2">
                    <h6 className="mb-0">Lifecycle & Finance</h6>
                  </CardHeader>
                  <CardBody>
                    <Table size="sm" responsive className="mb-0 align-middle">
                      <tbody>
                        {lifecycleRows.map(([label, value]) => (
                          <tr key={label}>
                            <th style={{ width: '38%' }}>{label}</th>
                            <td>{FINANCE_NUMBER_LABELS.has(label) ? formatCommaSeparatedNumber(value) : toText(value)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </Table>
                  </CardBody>
                </Card>
              )}
            </Col>

            <Col xl={6} className="d-grid gap-3 align-content-start">
              <Card>
                <CardHeader className="py-2">
                  <h6 className="mb-0">Specification</h6>
                </CardHeader>
                <CardBody>
                  <Table size="sm" responsive className="mb-0 align-middle">
                    <tbody>
                      {specificationRows.map(([label, value]) => (
                        <tr key={label}>
                          <th style={{ width: '38%' }}>{label}</th>
                          <td>{toText(value)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                </CardBody>
              </Card>
              {assignmentRows.length > 0 && (
                <Card>
                  <CardHeader className="py-2">
                    <h6 className="mb-0">Assignment & Audit</h6>
                  </CardHeader>
                  <CardBody>
                    <Table size="sm" responsive className="mb-0 align-middle">
                      <tbody>
                        {assignmentRows.map(([label, value]) => (
                          <tr key={label}>
                            <th style={{ width: '38%' }}>{label}</th>
                            <td>{toText(value)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </Table>
                  </CardBody>
                </Card>
              )}
            </Col>
          </Row>
        )}

        <Row className="mb-3">
          {assetCustodianHistoryRows.length > 0 && (
            <Col xl={6} className="mb-3">
              <Card>
                <CardHeader className="py-2">
                  <h6 className="mb-0">Custodian History</h6>
                </CardHeader>
                <CardBody>
                  <Table size="sm" responsive className="mb-0 align-middle">
                    <thead>
                      <tr>
                        <th>Custodian</th>
                        <th>Assigned From</th>
                        <th>Assigned To</th>
                      </tr>
                    </thead>
                    <tbody>
                      {assetCustodianHistoryRows.map((historyItem, idx) => (
                        <tr key={`${historyItem?.custodian || 'custodian'}-${historyItem?.assigned_from || 'from'}-${idx}`}>
                          <td>{toText(historyItem?.custodian_information?.employee_full_name || historyItem?.custodian)}</td>
                          <td>{toText(historyItem?.assigned_from)}</td>
                          <td>{toText(historyItem?.assigned_to)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                </CardBody>
              </Card>
            </Col>
          )}

          {assetStatusHistoryRows.length > 0 && (
            <Col xl={6} className="mb-3">
              <Card>
                <CardHeader className="py-2">
                  <h6 className="mb-0">Status History</h6>
                </CardHeader>
                <CardBody>
                  <Table size="sm" responsive className="mb-0 align-middle">
                    <thead>
                      <tr>
                        <th>Status</th>
                        <th>Changed At</th>
                      </tr>
                    </thead>
                    <tbody>
                      {assetStatusHistoryRows.map((historyItem, idx) => (
                        <tr key={`${historyItem?.current_status || 'status'}-${historyItem?.created_at || 'created'}-${idx}`}>
                          <td>
                            <Badge bg="secondary" className="bg-opacity-10 text-secondary fw-normal">
                              {toText(historyItem?.current_status)}
                            </Badge>
                          </td>
                          <td>{toText(historyItem?.created_at)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                </CardBody>
              </Card>
            </Col>
          )}
        </Row>

        <RecordHistoryModal show={recordHistory.open} fetchData={() => assetApi.getHistory(assetId)} onHide={recordHistory.hide} modelName="Asset" />

        <style jsx global>{`
          .asset-details-actions {
            white-space: nowrap;
          }

          .asset-details-actions .status-select {
            min-width: 180px;
            flex: 0 0 180px;
          }

          .asset-details-actions .status-action-btn,
          .asset-details-actions .action-btn {
            flex: 0 0 auto;
          }

          @media (max-width: 575.98px) {
            .asset-details-actions {
              width: 100%;
              flex-direction: column;
              align-items: stretch;
              justify-content: flex-start;
              gap: 0.5rem;
              overflow-x: visible;
            }

            .asset-details-actions .status-select,
            .asset-details-actions .status-action-btn,
            .asset-details-actions .action-btn {
              width: 100%;
            }

            .asset-details-actions .status-select {
              min-width: 0;
              flex: 0 0 auto;
            }

            .asset-details-actions .status-action-btn,
            .asset-details-actions .action-btn {
              justify-content: center;
              flex: 0 0 auto;
            }
          }
        `}</style>
      </>
    </PageAccessGuard>
  )
}

export default AssetDetailsPage
