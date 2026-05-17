'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Alert, Badge, Button, Card, CardBody, CardHeader, Col, Dropdown, Form, Modal, Row, Spinner, Table } from 'react-bootstrap'
import { useParams, useRouter, usePathname, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/PageAccessGuard'
import PageTitle from '@/components/PageTitle'
import LoadingComponent from '@/components/LoadingComponent'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { usePagePermissions } from '@/hooks/usePermissions'
import { useModal } from '@/hooks/useModalView'
import { assetApi } from '../utils/assetApi'
import { showToast } from '@/utils/toast'
import useUrlFilter from '@/hooks/useUrlFilter'
import useTimedState from '@/hooks/useTimedState'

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
  { key: 'name', label: 'Name', type: 'text', alwaysVisible: true, required: true },
  { key: 'current_location', label: 'Current Location', alwaysVisible: true, required: true },
  { key: 'project', label: 'Project', alwaysVisible: true, required: true },
  { key: 'custodian', label: 'Custodian', alwaysVisible: true, required: true },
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
]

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

const isBooleanFieldKey = (key) => {
  const normalized = String(key || '').toLowerCase()
  return normalized === 'requires_fuel_log' || normalized === 'requires_meter_log' || normalized === 'requires_work_log'
}

const NUMBER_FIELD_CONFIGS = {
  purchase_cost: { step: '0.01', min: '0' },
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
    next[fieldKey] = isBooleanFieldKey(fieldKey) ? Boolean(rawValue) : isDateLikeField(fieldKey) ? toDateInputValue(rawValue) : (rawValue ?? '')
  })

  return next
}

const toFullUpdateForm = (details) => ({
  ...toUpdateForm(details),
  ...toRequirementUpdateForm(details),
})

const toUpdateForm = (details) => ({
  name: details?.name || '',
  current_location: details?.current_location || '',
  project: details?.project || '',
  custodian: details?.custodian || '',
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
})

const AssetDetailsPage = () => {
  const params = useParams()
  const router = useRouter()
  const assetId = params?.id
  const recordHistory = useModal()
  const custodianHistoryModal = useModal()
  const statusHistoryModal = useModal()
  const assignmentHistoryModal = useModal()
  const searchParams = useSearchParams()
  const pathname = usePathname()
  const patchUrl = useUrlFilter()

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
      view: hasPermission('view'),
      update: hasPermission('update'),
      auditView: hasPermission('audit-view'),
    }),
    [hasPermission],
  )

  const [asset, setAsset] = useState(null)
  const [pageLoading, setPageLoading] = useState(true)
  const [editMode, setEditMode] = useState(false)
  const [statusValue, setStatusValue] = useState('')
  const [statusOptionsFromUtils, setStatusOptionsFromUtils] = useState([])
  const [assetFieldChoices, setAssetFieldChoices] = useState({})
  const [locationOptions, setLocationOptions] = useState([])
  const [projectOptions, setProjectOptions] = useState([])
  const [employeeOptions, setEmployeeOptions] = useState([])
  const [landAreaUnitOptions, setLandAreaUnitOptions] = useState({})
  const [statusUpdating, setStatusUpdating] = useState(false)
  const [updateForm, setUpdateForm] = useState({})
  const [updatingAsset, setUpdatingAsset] = useState(false)
  const [error, setError] = useTimedState('')

  const loadAsset = useCallback(async () => {
    if (!assetId) return

    setPageLoading(true)
    setError('')
    try {
      const details = await assetApi.getById(assetId)
      setAsset(details)
      setUpdateForm(toFullUpdateForm(details))

      const urlCompanyId = searchParams.get('company')
      if (details?.company && !urlCompanyId) {
        patchUrl('company', details.company)
      }
      const companyId = details?.company
      const categoryId = details?.category
      if (companyId && categoryId) {
        const utils = await assetApi.getUtils(companyId, categoryId)
        setStatusOptionsFromUtils(toStatusOptionsFromUtils(utils))
        setAssetFieldChoices(utils?.asset_field_choices && typeof utils.asset_field_choices === 'object' ? utils.asset_field_choices : {})
        setLocationOptions(Array.isArray(utils?.locations) ? utils.locations : [])
        setProjectOptions(Array.isArray(utils?.projects) ? utils.projects : [])
        setEmployeeOptions(Array.isArray(utils?.employees) ? utils.employees : [])
        setLandAreaUnitOptions(utils && typeof utils?.land_area_units === 'object' && utils.land_area_units !== null ? utils.land_area_units : {})
      } else {
        setStatusOptionsFromUtils([])
        setAssetFieldChoices({})
        setLocationOptions([])
        setProjectOptions([])
        setEmployeeOptions([])
        setLandAreaUnitOptions({})
      }
      setStatusValue(String(details?.status || ''))
    } catch (err) {
      setError(err?.message || 'Failed to load asset details.')
      showToast(err.message || 'Failed to load asset details.', 'danger')
      setLocationOptions([])
      setProjectOptions([])
      setEmployeeOptions([])
      setLandAreaUnitOptions({})
    } finally {
      setPageLoading(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [assetId])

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
      if (key === 'land_area_unit') return asset?.land_area_unit_display || asset?.land_area_unit
      return asset?.[key]
    },
    [asset],
  )

  const assignmentFieldKeys = useMemo(() => new Set(['current_location', 'project', 'custodian']), [])

  const visibleDynamicRows = useMemo(
    () =>
      Object.entries(fieldRequirements)
        .filter(([fieldKey, requirement]) => requirement !== 'HIDDEN' && !assignmentFieldKeys.has(fieldKey))
        .map(([fieldKey]) => ({
          fieldKey,
          label: toFieldLabel(fieldKey),
          value: getAssetFieldValue(fieldKey),
        })),
    [fieldRequirements, toFieldLabel, getAssetFieldValue, assignmentFieldKeys],
  )

  const lifecycleFieldPrefixes = useMemo(() => ['purchase_', 'warranty_', 'insurance_'], [])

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
    () => [
      ['Current Location', getAssetFieldValue('current_location')],
      ['Project', getAssetFieldValue('project')],
      ['Custodian', getAssetFieldValue('custodian')],
      ...visibleDynamicRows.filter((row) => assignmentFieldKeys.has(row.fieldKey)).map((row) => [row.label, row.value]),
    ],
    [getAssetFieldValue, visibleDynamicRows, assignmentFieldKeys],
  )

  const depreciationRows = useMemo(() => {
    const dep = asset?.asset_depreciation
    if (!dep || !dep.is_depreciable) return []

    return [
      ['Depreciation Method', dep.depreciation_method],
      ['Useful Life (months)', dep.useful_life_months],
      ['Residual Percent (%)', dep.residual_percent],
      ['Depreciation Rate (%)', dep.depreciation_rate],
      ['Convention', String(dep.convention || '').replace(/_/g, ' ')],
    ]
  }, [asset?.asset_depreciation])

  const assetCustodianHistoryRows = useMemo(
    () => (Array.isArray(asset?.asset_custodian_history) ? asset.asset_custodian_history : []),
    [asset?.asset_custodian_history],
  )

  const assetStatusHistoryRows = useMemo(
    () => (Array.isArray(asset?.asset_status_history) ? asset.asset_status_history : []),
    [asset?.asset_status_history],
  )

  const assetAssignmentHistoryRows = useMemo(
    () => (Array.isArray(asset?.asset_assignment_history) ? asset.asset_assignment_history : []),
    [asset?.asset_assignment_history],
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
        const type = isBooleanFieldKey(fieldKey) ? 'checkbox' : isDateLikeField(fieldKey) ? 'date' : numberConfig ? 'number' : 'text'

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
      const assetValue = field.type === 'date' ? toDateInputValue(asset?.[field.key]) : field.type === 'checkbox' ? Boolean(asset?.[field.key]) : String(asset?.[field.key] ?? '')
      return field.type === 'checkbox' ? Boolean(formValue) === Boolean(assetValue) : String(formValue ?? '') === String(assetValue ?? '')
    })
  }, [asset, editableFields, updateForm])

  const handleUpdateFormChange = useCallback((key, value) => {
    setUpdateForm((prev) => ({ ...prev, [key]: value }))
  }, [])

  const handleStartEdit = useCallback(() => {
    setUpdateForm(toFullUpdateForm(asset))
    setEditMode(true)
  }, [asset])

  const handleCancelEdit = useCallback(() => {
    setEditMode(false)
    setUpdateForm(toFullUpdateForm(asset))
  }, [asset])

  const getFieldDropdownOptions = useCallback(
    (fieldKey) => {
      if (fieldKey === 'current_location') return locationDropdownOptions
      if (fieldKey === 'project') return projectDropdownOptions
      if (fieldKey === 'custodian') return employeeDropdownOptions
      if (fieldKey === 'land_area_unit') return landAreaUnitDropdownOptions
      return []
    },
    [locationDropdownOptions, projectDropdownOptions, employeeDropdownOptions, landAreaUnitDropdownOptions],
  )

  const handleStatusUpdate = useCallback(async () => {
    if (!assetId || !statusValue) return

    setStatusUpdating(true)

    try {
      const result = await assetApi.changeStatus(assetId, statusValue)
      showToast(result?.message || 'Status updated successfully.', 'success')
      await loadAsset()
    } catch (err) {
      showToast(err.message || 'Failed to update status.', 'danger')
    } finally {
      setStatusUpdating(false)
    }
  }, [assetId, statusValue, loadAsset])

  const handleAssetUpdate = useCallback(async () => {
    if (!assetId || !asset) return

    const missingRequired = editableFields.find((field) => {
      const req = fieldRequirements[field.key]
      if (req !== 'REQUIRED' && !field.required) return false
      const value = String(updateForm[field.key] ?? '').trim()
      return value === ''
    })

    if (missingRequired) {
      showToast(`${missingRequired.label} is required.`, 'danger')
      return
    }

    const ipValue = String(updateForm.ip_address ?? '').trim()
    if (ipValue && !isValidIpAddress(ipValue)) {
      showToast('IP Address must be a valid IPv4 or IPv6 address.', 'danger')
      return
    }

    const payload = {}
    editableFields.forEach((field) => {
      const currentValue = updateForm[field.key]
      const normalizedCurrent = field.type === 'checkbox' ? Boolean(currentValue) : field.type === 'date' ? toDateInputValue(currentValue) : String(currentValue ?? '').trim()
      const normalizedOriginal = field.type === 'checkbox' ? Boolean(asset?.[field.key]) : field.type === 'date' ? toDateInputValue(asset?.[field.key]) : String(asset?.[field.key] ?? '').trim()

      if (normalizedCurrent === normalizedOriginal) return

      if (field.type !== 'checkbox' && normalizedCurrent === '') {
        payload[field.key] = null
        return
      }

      payload[field.key] = normalizedCurrent
    })

    if (Object.keys(payload).length === 0) {
      showToast('No changes to update.', 'info')
      return
    }

    setUpdatingAsset(true)
    try {
      const result = await assetApi.update(assetId, payload)
      setAsset(result)
      setUpdateForm(toFullUpdateForm(result))
      showToast('Asset updated successfully.', 'success')
      setEditMode(false)
    } catch (err) {
      showToast(err.message || 'Failed to update asset.', 'danger')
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
                {!editMode && (
                  <Dropdown align="end">
                    <Dropdown.Toggle variant="secondary" size="sm" className="action-btn d-inline-flex align-items-center text-nowrap arrow-none">
                      <IconifyIcon icon="solar:history-broken" className="me-1" />
                      View History
                    </Dropdown.Toggle>

                    <Dropdown.Menu>
                      {can.auditView && (
                        <Dropdown.Item onClick={recordHistory.show}>
                          <IconifyIcon icon="solar:history-bold-duotone" className="me-2 text-secondary" />
                          Audit Trail
                        </Dropdown.Item>
                      )}
                      {can.view && (
                        <Dropdown.Item onClick={custodianHistoryModal.show}>
                          <IconifyIcon icon="solar:users-group-rounded-bold-duotone" className="me-2 text-info" />
                          Custodian History
                        </Dropdown.Item>
                      )}
                      {can.view && (
                        <Dropdown.Item onClick={statusHistoryModal.show}>
                          <IconifyIcon icon="solar:bill-list-bold-duotone" className="me-2 text-primary" />
                          Status History
                        </Dropdown.Item>
                      )}
                      {can.view && (
                        <Dropdown.Item onClick={assignmentHistoryModal.show}>
                          <IconifyIcon icon="solar:clipboard-list-bold-duotone" className="me-2 text-warning" />
                          Assignment History
                        </Dropdown.Item>
                      )}
                    </Dropdown.Menu>
                  </Dropdown>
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

                      if (field.type === 'checkbox') {
                        return (
                          <Col md={6} key={field.key} className="d-flex align-items-center pt-3">
                            <Form.Group>
                              <Form.Check
                                type="checkbox"
                                id={field.key}
                                label={field.label}
                                checked={Boolean(value)}
                                onChange={(e) => handleUpdateFormChange(field.key, e.target.checked)}
                                disabled={updatingAsset}
                              />
                            </Form.Group>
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
          <Row className="mb-3 g-3">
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

              <Card>
                <CardHeader className="py-2">
                  <h6 className="mb-0">Specification</h6>
                </CardHeader>
                <CardBody>
                  <Table size="sm" responsive className="mb-0 align-middle">
                    <tbody>
                      {specificationRows.map(([label, value]) => {
                        const isBool = typeof value === 'boolean'
                        return (
                          <tr key={label}>
                            <th style={{ width: '38%' }}>{label}</th>
                            <td>
                              {isBool ? (
                                <Badge bg={value ? 'success' : 'secondary'} className={`bg-opacity-10 text-${value ? 'success' : 'secondary'} fw-normal`}>
                                  {value ? 'Yes' : 'No'}
                                </Badge>
                              ) : (
                                toText(value)
                              )}
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </Table>
                </CardBody>
              </Card>
            </Col>

            <Col xl={6} className="d-grid gap-3 align-content-start">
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

              {depreciationRows.length > 0 && (
                <Card>
                  <CardHeader className="py-2">
                    <h6 className="mb-0">Depreciation Information</h6>
                  </CardHeader>
                  <CardBody>
                    <Table size="sm" responsive className="mb-0 align-middle">
                      <tbody>
                        {depreciationRows.map(([label, value]) => (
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


        <RecordHistoryModal show={recordHistory.open} fetchData={() => assetApi.getHistory(assetId)} onHide={recordHistory.hide} modelName="Asset" />

        <Modal show={custodianHistoryModal.open} onHide={custodianHistoryModal.hide} size="lg" centered>
          <Modal.Header closeButton>
            <Modal.Title className="fs-16">Custodian History</Modal.Title>
          </Modal.Header>
          <Modal.Body className="p-0">
            <Table responsive className="mb-0 align-middle">
              <thead className="bg-light">
                <tr>
                  <th className="ps-3">Custodian</th>
                  <th>Assigned From</th>
                  <th className="pe-3">Assigned To</th>
                </tr>
              </thead>
              <tbody>
                {assetCustodianHistoryRows.length > 0 ? (
                  assetCustodianHistoryRows.map((historyItem, idx) => (
                    <tr key={`${historyItem?.custodian || 'custodian'}-${historyItem?.assigned_from || 'from'}-${idx}`}>
                      <td className="ps-3">{toText(historyItem?.custodian_information?.employee_full_name || historyItem?.custodian)}</td>
                      <td>{toText(historyItem?.assigned_from)}</td>
                      <td className="pe-3">{toText(historyItem?.assigned_to)}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={3} className="text-center py-4 text-muted">
                      No custodian history found.
                    </td>
                  </tr>
                )}
              </tbody>
            </Table>
          </Modal.Body>
        </Modal>

        <Modal show={statusHistoryModal.open} onHide={statusHistoryModal.hide} centered>
          <Modal.Header closeButton>
            <Modal.Title className="fs-16">Status History</Modal.Title>
          </Modal.Header>
          <Modal.Body className="p-0">
            <Table responsive className="mb-0 align-middle">
              <thead className="bg-light">
                <tr>
                  <th className="ps-3">Status</th>
                  <th className="pe-3">Changed At</th>
                </tr>
              </thead>
              <tbody>
                {assetStatusHistoryRows.length > 0 ? (
                  assetStatusHistoryRows.map((historyItem, idx) => (
                    <tr key={`${historyItem?.current_status || 'status'}-${historyItem?.created_at || 'created'}-${idx}`}>
                      <td className="ps-3">
                        <Badge bg="secondary" className="bg-opacity-10 text-secondary fw-normal">
                          {toText(historyItem?.current_status)}
                        </Badge>
                      </td>
                      <td className="pe-3">{toText(historyItem?.created_at)}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={2} className="text-center py-4 text-muted">
                      No status history found.
                    </td>
                  </tr>
                )}
              </tbody>
            </Table>
          </Modal.Body>
        </Modal>

        <Modal show={assignmentHistoryModal.open} onHide={assignmentHistoryModal.hide} size="xl" centered>
          <Modal.Header closeButton>
            <Modal.Title className="fs-16">Assignment History</Modal.Title>
          </Modal.Header>
          <Modal.Body className="p-0">
            <Table responsive className="mb-0 align-middle">
              <thead className="bg-light text-nowrap">
                <tr>
                  <th className="ps-3">Status</th>
                  <th>Assigned From</th>
                  <th>Assigned To</th>
                  <th>Location</th>
                  <th>Project</th>
                  <th>Operator</th>
                  <th>Condition</th>
                  <th className="pe-3">Notes</th>
                </tr>
              </thead>
              <tbody>
                {assetAssignmentHistoryRows.length > 0 ? (
                  assetAssignmentHistoryRows.map((historyItem) => (
                    <tr key={historyItem.id}>
                      <td className="ps-3">
                        <Badge bg="secondary" className="bg-opacity-10 text-secondary fw-normal">
                          {toText(historyItem?.status)}
                        </Badge>
                      </td>
                      <td>{toText(historyItem?.assigned_from)}</td>
                      <td>{toText(historyItem?.assigned_to)}</td>
                      <td>{toText(historyItem?.location)}</td>
                      <td>{toText(historyItem?.project)}</td>
                      <td>{toText(historyItem?.operator)}</td>
                      <td>{toText(historyItem?.condition)}</td>
                      <td className="pe-3">{toText(historyItem?.notes)}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={8} className="text-center py-4 text-muted">
                      No assignment history found.
                    </td>
                  </tr>
                )}
              </tbody>
            </Table>
          </Modal.Body>
        </Modal>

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

          .arrow-none::after {
            display: none !important;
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
