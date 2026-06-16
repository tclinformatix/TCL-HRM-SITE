'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Alert, Badge, Card, CardBody, CardHeader, Col, Dropdown, Form, Modal, Row, Spinner, Table } from 'react-bootstrap'
import AppButton from '@/components/AppButton'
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

import { assetWorkLogApi } from '@/app/(admin)/asset-management/asset-work-log/utils/assetWorkLogApi'
import { useAssetWorkLogTableConfig } from '@/app/(admin)/asset-management/asset-work-log/hooks/useAssetWorkLogTableConfig'
import AssetWorkLogTableSection from '@/app/(admin)/asset-management/asset-work-log/components/AssetWorkLogTableSection'
import AssetWorkLogModal from '@/app/(admin)/asset-management/asset-work-log/modals/AssetWorkLogModal'
import AssetMeterReadingModal from '@/app/(admin)/asset-management/asset-meter-reading/modals/AssetMeterReadingModal'
import AssetFuelLogModal from '@/app/(admin)/asset-management/asset-fuel-log/modals/AssetFuelLogModal'
import { assetMeterReadingApi } from '@/app/(admin)/asset-management/asset-meter-reading/utils/assetMeterReadingApi'
import { assetFuelLogApi } from '@/app/(admin)/asset-management/asset-fuel-log/utils/assetFuelLogApi'
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal'
import { useAssetMeterReadingTableConfig } from '@/app/(admin)/asset-management/asset-meter-reading/hooks/useAssetMeterReadingTableConfig'
import AssetMeterReadingTableSection from '@/app/(admin)/asset-management/asset-meter-reading/components/AssetMeterReadingTableSection'
import { useAssetFuelLogTableConfig } from '@/app/(admin)/asset-management/asset-fuel-log/hooks/useAssetFuelLogTableConfig'
import AssetFuelLogTableSection from '@/app/(admin)/asset-management/asset-fuel-log/components/AssetFuelLogTableSection'
import { assetMaintenancePlanApi } from '@/app/(admin)/asset-management/asset-maintenance-plan/utils/assetMaintenancePlanApi'
import { useAssetMaintenancePlanTableConfig } from '@/app/(admin)/asset-management/asset-maintenance-plan/hooks/useAssetMaintenancePlanTableConfig'
import AssetMaintenancePlanTableSection from '@/app/(admin)/asset-management/asset-maintenance-plan/components/AssetMaintenancePlanTableSection'
import AssetMaintenancePlanModal from '@/app/(admin)/asset-management/asset-maintenance-plan/modals/AssetMaintenancePlanModal'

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

const EMPTY_WORK_LOG_FORM = {
  asset: '',
  asset_meter_reading: '',
  asset_fuel_reading: '',
  work_date: '',
  start_time: '',
  end_time: '',
  start_meter: '',
  end_meter: '',
  project: '',
  cost_center: '',
  operator: '',
  work_description: '',
  remarks: '',
}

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

  // Work Log Permissions check
  const { loading: workLogPermissionsLoading, hasPermission: hasWorkLogPermission } = usePagePermissions('asset-work-log', [
    'view',
    'create',
    'update',
    'delete',
    'audit-view',
  ])

  const workLogCan = useMemo(
    () => ({
      view: hasWorkLogPermission('view'),
      create: hasWorkLogPermission('create'),
      update: hasWorkLogPermission('update'),
      delete: hasWorkLogPermission('delete'),
      auditView: hasWorkLogPermission('audit-view'),
    }),
    [hasWorkLogPermission],
  )

  const workLogRecordHistory = useModal()

  // Work Log States
  const [workLogs, setWorkLogs] = useState([])
  const [workLogsLoading, setWorkLogsLoading] = useState(false)
  const [workLogsPagination, setWorkLogsPagination] = useState({ count: 0, total_pages: 1, current_page: 1, page_size: 10, next: null, previous: null })
  const [workLogsPage, setWorkLogsPage] = useState(1)
  const [workLogsPageSize, setWorkLogsPageSize] = useState(10)
  const [workLogsSearch, setWorkLogsSearch] = useState('')

  const [showWorkLogCreateModal, setShowWorkLogCreateModal] = useState(false)
  const [workLogFormData, setWorkLogFormData] = useState(EMPTY_WORK_LOG_FORM)
  const [selectedWorkLog, setSelectedWorkLog] = useState(null)
  const [workLogSubmitting, setWorkLogSubmitting] = useState(false)
  const [workLogModalError, setWorkLogModalError] = useTimedState('')

  const [showWorkLogDeleteModal, setShowWorkLogDeleteModal] = useState(false)
  const [workLogDeleteError, setWorkLogDeleteError] = useTimedState('')
  const [workLogDeleting, setWorkLogDeleting] = useState(false)

  // Dropdown options lists loaded from work log utils
  const [workLogAssets, setWorkLogAssets] = useState([])
  const [workLogProjects, setWorkLogProjects] = useState([])
  const [workLogCostCenters, setWorkLogCostCenters] = useState([])
  const [workLogOperators, setWorkLogOperators] = useState([])

  // Inline Nested Creation Modals Control
  const [showNestedMeterModal, setShowNestedMeterModal] = useState(false)
  const [showNestedFuelModal, setShowNestedFuelModal] = useState(false)
  const [nestedAssetId, setNestedAssetId] = useState('')
  const [nestedMeterUtils, setNestedMeterUtils] = useState(null)
  const [nestedFuelUtils, setNestedFuelUtils] = useState(null)
  const [refreshOptionsTrigger, setRefreshOptionsTrigger] = useState(0)

  // Format dropdown options
  const workLogAssetOptions = useMemo(
    () => workLogAssets.map((item) => ({ value: String(item.id), label: `${item.name} (${item.asset_code})` })),
    [workLogAssets],
  )

  const workLogProjectOptions = useMemo(
    () => workLogProjects.map((item) => ({ value: String(item.project_code), label: item.project_name })),
    [workLogProjects],
  )

  const workLogCostCenterOptions = useMemo(
    () => workLogCostCenters.map((item) => ({ value: String(item.id), label: item.cost_center_name })),
    [workLogCostCenters],
  )

  const workLogOperatorOptions = useMemo(
    () => workLogOperators.map((item) => ({ value: String(item.id), label: item.operator_name || `Operator ID: ${item.id}` })),
    [workLogOperators],
  )

  // Options loader
  const loadWorkLogOptions = useCallback(async (companyId) => {
    if (!companyId) return
    try {
      const utils = await assetWorkLogApi.getUtils(companyId)
      setWorkLogAssets(Array.isArray(utils?.assets) ? utils.assets : [])
      setWorkLogProjects(Array.isArray(utils?.projects) ? utils.projects : [])
      setWorkLogCostCenters(Array.isArray(utils?.cost_centers) ? utils.cost_centers : [])
      setWorkLogOperators(Array.isArray(utils?.operators) ? utils.operators : [])
    } catch (err) {
      console.error('Failed to load work log options:', err)
    }
  }, [])

  // Fetch logic for work logs
  const fetchWorkLogs = useCallback(
    async (companyId, pageNum, size, search = '') => {
      if (!assetId || !asset || !asset.requires_work_log) return

      setWorkLogsLoading(true)
      try {
        const filters = { asset_id: assetId }
        if (search) filters.search = search
        const data = await assetWorkLogApi.get(companyId, size, pageNum, filters)
        setWorkLogs(data?.results || [])
        setWorkLogsPagination({
          count: data?.count || 0,
          total_pages: data?.total_pages || 1,
          current_page: data?.current_page || 1,
          page_size: data?.page_size || 10,
          next: data?.next,
          previous: data?.previous,
        })
      } catch (err) {
        console.error('Failed to load work logs:', err)
      } finally {
        setWorkLogsLoading(false)
      }
    },
    [assetId, asset],
  )

  // Load and debounce work logs
  useEffect(() => {
    if (!asset || !asset.requires_work_log) return
    const companyId = asset.company
    if (!companyId) return

    const delayDebounce = setTimeout(() => {
      fetchWorkLogs(companyId, workLogsPage, workLogsPageSize, workLogsSearch)
    }, 300)

    return () => clearTimeout(delayDebounce)
  }, [asset, workLogsPage, workLogsPageSize, workLogsSearch, fetchWorkLogs])

  // Load work log options when company is loaded
  useEffect(() => {
    if (asset?.company && asset?.requires_work_log) {
      loadWorkLogOptions(asset.company)
    }
  }, [asset?.company, asset?.requires_work_log, loadWorkLogOptions])

  // Modal actions
  const handleOpenCreateModal = () => {
    if (!asset) return
    setWorkLogFormData({
      ...EMPTY_WORK_LOG_FORM,
      asset: String(assetId),
    })
    setWorkLogModalError('')
    setShowWorkLogCreateModal(true)
  }

  const handleWorkLogSave = useCallback(
    async (payload) => {
      setWorkLogSubmitting(true)
      setWorkLogModalError('')
      try {
        await assetWorkLogApi.create(payload)
        showToast('Work log created successfully.', 'success')
        setShowWorkLogCreateModal(false)
        if (asset) {
          await fetchWorkLogs(asset.company, workLogsPage, workLogsPageSize, workLogsSearch)
        }
      } catch (err) {
        setWorkLogModalError(err.message || 'Failed to save work log.')
      } finally {
        setWorkLogSubmitting(false)
      }
    },
    [asset, workLogsPage, workLogsPageSize, workLogsSearch, fetchWorkLogs],
  )

  const handleWorkLogDeleteConfirm = useCallback(async () => {
    if (!selectedWorkLog || !asset) return

    setWorkLogDeleting(true)
    setWorkLogDeleteError('')
    try {
      await assetWorkLogApi.delete(selectedWorkLog.id)
      setShowWorkLogDeleteModal(false)
      setSelectedWorkLog(null)
      showToast('Work log deleted successfully.', 'success')
      await fetchWorkLogs(asset.company, workLogsPage, workLogsPageSize, workLogsSearch)
    } catch (err) {
      setWorkLogDeleteError(err.message || 'Failed to delete work log.')
    } finally {
      setWorkLogDeleting(false)
    }
  }, [selectedWorkLog, asset, workLogsPage, workLogsPageSize, workLogsSearch, fetchWorkLogs])

  const handleTriggerNestedMeter = async (selectedAssetVal) => {
    setNestedAssetId(selectedAssetVal)
    if (!asset) return
    try {
      const utils = await assetMeterReadingApi.getUtils(asset.company)
      setNestedMeterUtils(utils)
      setShowWorkLogCreateModal(false)
      setShowNestedMeterModal(true)
    } catch (err) {
      showToast('Failed to load meter options.', 'danger')
    }
  }

  const handleTriggerNestedFuel = async (selectedAssetVal) => {
    setNestedAssetId(selectedAssetVal)
    if (!asset) return
    try {
      const utils = await assetFuelLogApi.getUtils(asset.company)
      setNestedFuelUtils(utils)
      setShowWorkLogCreateModal(false)
      setShowNestedFuelModal(true)
    } catch (err) {
      showToast('Failed to load fuel options.', 'danger')
    }
  }

  const handleNestedMeterSave = async (payload) => {
    setWorkLogSubmitting(true)
    try {
      await assetMeterReadingApi.create(payload)
      showToast('Meter reading created successfully!', 'success')
      setShowNestedMeterModal(false)
      setRefreshOptionsTrigger((p) => p + 1)
      setShowWorkLogCreateModal(true)
    } catch (err) {
      showToast(err.message || 'Failed to create meter reading.', 'danger')
    } finally {
      setWorkLogSubmitting(false)
    }
  }

  const handleNestedFuelSave = async (payload) => {
    setWorkLogSubmitting(true)
    try {
      await assetFuelLogApi.create(payload)
      showToast('Fuel log created successfully!', 'success')
      setShowNestedFuelModal(false)
      setRefreshOptionsTrigger((p) => p + 1)
      setShowWorkLogCreateModal(true)
    } catch (err) {
      showToast(err.message || 'Failed to create fuel log.', 'danger')
    } finally {
      setWorkLogSubmitting(false)
    }
  }

  const { columns: workLogColumns, actions: rawWorkLogActions } = useAssetWorkLogTableConfig({
    can: workLogCan,
    assets: asset ? [asset] : [],
    router,
    company: asset?.company || '',
    setDeleteError: setWorkLogDeleteError,
    setShowDeleteModal: setShowWorkLogDeleteModal,
    setSelectedLog: setSelectedWorkLog,
    recordHistory: {
      show: () => workLogRecordHistory.show(),
    },
  })

  const handleWorkLogHistoryAction = useCallback(
    (log) => {
      setSelectedWorkLog(log)
      workLogRecordHistory.show()
    },
    [workLogRecordHistory],
  )

  const workLogCustomActions = useMemo(() => {
    return rawWorkLogActions.map((act) => {
      if (act.key === 'history') {
        return {
          ...act,
          onClick: handleWorkLogHistoryAction,
        }
      }
      return act
    })
  }, [rawWorkLogActions, handleWorkLogHistoryAction])

  // Meter Readings Permissions check
  const { loading: meterPermissionsLoading, hasPermission: hasMeterPermission } = usePagePermissions('asset-meter-reading', [
    'view',
    'create',
    'update',
    'delete',
    'audit-view',
  ])

  const meterCan = useMemo(
    () => ({
      view: hasMeterPermission('view'),
      create: hasMeterPermission('create'),
      update: hasMeterPermission('update'),
      delete: hasMeterPermission('delete'),
      auditView: hasMeterPermission('audit-view'),
    }),
    [hasMeterPermission],
  )

  // Meter Readings States
  const [meterReadings, setMeterReadings] = useState([])
  const [meterReadingsLoading, setMeterReadingsLoading] = useState(false)
  const [meterReadingsPagination, setMeterReadingsPagination] = useState({ count: 0, total_pages: 1, current_page: 1, page_size: 10, next: null, previous: null })
  const [meterReadingsPage, setMeterReadingsPage] = useState(1)
  const [meterReadingsPageSize, setMeterReadingsPageSize] = useState(10)
  const [meterReadingsSearch, setMeterReadingsSearch] = useState('')

  const [showMeterCreateModal, setShowMeterCreateModal] = useState(false)
  const [selectedMeterReading, setSelectedMeterReading] = useState(null)
  const [meterSubmitting, setMeterSubmitting] = useState(false)
  const [meterModalError, setMeterModalError] = useTimedState('')

  const [showMeterDeleteModal, setShowMeterDeleteModal] = useState(false)
  const [meterDeleteError, setMeterDeleteError] = useTimedState('')
  const [meterDeleting, setMeterDeleting] = useState(false)

  const [meterUtils, setMeterUtils] = useState(null)
  const meterRecordHistory = useModal()

  // Format dropdown options for standalone Meter Creation
  const meterAssetOptions = useMemo(
    () => (asset ? [{ value: String(asset.id), label: `${asset.name} (${asset.asset_code})` }] : []),
    [asset],
  )

  const loadMeterOptions = useCallback(async (companyId) => {
    if (!companyId) return
    try {
      const utils = await assetMeterReadingApi.getUtils(companyId)
      setMeterUtils(utils)
    } catch (err) {
      console.error('Failed to load meter options:', err)
    }
  }, [])

  const fetchMeterReadings = useCallback(
    async (companyId, pageNum, size, search = '') => {
      if (!assetId || !asset || !asset.requires_meter_log) return

      setMeterReadingsLoading(true)
      try {
        const filters = { asset_id: assetId }
        if (search) filters.search = search
        const data = await assetMeterReadingApi.get(companyId, size, pageNum, filters)
        setMeterReadings(data?.results || [])
        setMeterReadingsPagination({
          count: data?.count || 0,
          total_pages: data?.total_pages || 1,
          current_page: data?.current_page || 1,
          page_size: data?.page_size || 10,
          next: data?.next,
          previous: data?.previous,
        })
      } catch (err) {
        console.error('Failed to load meter readings:', err)
      } finally {
        setMeterReadingsLoading(false)
      }
    },
    [assetId, asset],
  )

  // Fetch meter readings on change/search
  useEffect(() => {
    if (!asset || !asset.requires_meter_log) return
    const companyId = asset.company
    if (!companyId) return

    const delayDebounce = setTimeout(() => {
      fetchMeterReadings(companyId, meterReadingsPage, meterReadingsPageSize, meterReadingsSearch)
    }, 300)

    return () => clearTimeout(delayDebounce)
  }, [asset, meterReadingsPage, meterReadingsPageSize, meterReadingsSearch, fetchMeterReadings])

  // Load options when company is loaded
  useEffect(() => {
    if (asset?.company && asset?.requires_meter_log) {
      loadMeterOptions(asset.company)
    }
  }, [asset?.company, asset?.requires_meter_log, loadMeterOptions])

  const handleOpenMeterCreateModal = () => {
    setMeterModalError('')
    setShowMeterCreateModal(true)
  }

  const handleMeterSave = useCallback(
    async (payload) => {
      setMeterSubmitting(true)
      setMeterModalError('')
      try {
        await assetMeterReadingApi.create(payload)
        showToast('Meter reading created successfully.', 'success')
        setShowMeterCreateModal(false)
        if (asset) {
          await fetchMeterReadings(asset.company, meterReadingsPage, meterReadingsPageSize, meterReadingsSearch)
        }
      } catch (err) {
        setMeterModalError(err.message || 'Failed to save meter reading.')
      } finally {
        setMeterSubmitting(false)
      }
    },
    [asset, meterReadingsPage, meterReadingsPageSize, meterReadingsSearch, fetchMeterReadings],
  )

  const handleMeterDeleteConfirm = useCallback(async () => {
    if (!selectedMeterReading || !asset) return

    setMeterDeleting(true)
    setMeterDeleteError('')
    try {
      await assetMeterReadingApi.delete(selectedMeterReading.id)
      setShowMeterDeleteModal(false)
      setSelectedMeterReading(null)
      showToast('Meter reading deleted successfully.', 'success')
      await fetchMeterReadings(asset.company, meterReadingsPage, meterReadingsPageSize, meterReadingsSearch)
    } catch (err) {
      setMeterDeleteError(err.message || 'Failed to delete meter reading.')
    } finally {
      setMeterDeleting(false)
    }
  }, [selectedMeterReading, asset, meterReadingsPage, meterReadingsPageSize, meterReadingsSearch, fetchMeterReadings])

  const { columns: meterColumns, actions: rawMeterActions } = useAssetMeterReadingTableConfig({
    can: meterCan,
    assets: asset ? [asset] : [],
    router,
    company: asset?.company || '',
    setDeleteError: setMeterDeleteError,
    setShowDeleteModal: setShowMeterDeleteModal,
    setSelectedReading: setSelectedMeterReading,
    recordHistory: {
      show: () => meterRecordHistory.show(),
    },
  })

  const handleMeterHistoryAction = useCallback(
    (reading) => {
      setSelectedMeterReading(reading)
      meterRecordHistory.show()
    },
    [meterRecordHistory],
  )

  const meterCustomActions = useMemo(() => {
    return rawMeterActions.map((act) => {
      if (act.key === 'history') {
        return {
          ...act,
          onClick: handleMeterHistoryAction,
        }
      }
      return act
    })
  }, [rawMeterActions, handleMeterHistoryAction])

  // Fuel Logs Permissions check
  const { loading: fuelPermissionsLoading, hasPermission: hasFuelPermission } = usePagePermissions('asset-fuel-log', [
    'view',
    'create',
    'update',
    'delete',
    'audit-view',
  ])

  const fuelCan = useMemo(
    () => ({
      view: hasFuelPermission('view'),
      create: hasFuelPermission('create'),
      update: hasFuelPermission('update'),
      delete: hasFuelPermission('delete'),
      auditView: hasFuelPermission('audit-view'),
    }),
    [hasFuelPermission],
  )

  // Fuel Logs States
  const [fuelLogs, setFuelLogs] = useState([])
  const [fuelLogsLoading, setFuelLogsLoading] = useState(false)
  const [fuelLogsPagination, setFuelLogsPagination] = useState({ count: 0, total_pages: 1, current_page: 1, page_size: 10, next: null, previous: null })
  const [fuelLogsPage, setFuelLogsPage] = useState(1)
  const [fuelLogsPageSize, setFuelLogsPageSize] = useState(10)
  const [fuelLogsSearch, setFuelLogsSearch] = useState('')

  const [showFuelCreateModal, setShowFuelCreateModal] = useState(false)
  const [selectedFuelLog, setSelectedFuelLog] = useState(null)
  const [fuelSubmitting, setFuelSubmitting] = useState(false)
  const [fuelModalError, setFuelModalError] = useTimedState('')

  const [showFuelDeleteModal, setShowFuelDeleteModal] = useState(false)
  const [fuelDeleteError, setFuelDeleteError] = useTimedState('')
  const [fuelDeleting, setFuelDeleting] = useState(false)

  const [fuelUtils, setFuelUtils] = useState(null)
  const fuelRecordHistory = useModal()

  // Format dropdown options for standalone Fuel Creation
  const fuelAssetOptions = useMemo(
    () => (asset ? [{ value: String(asset.id), label: `${asset.name} (${asset.asset_code})` }] : []),
    [asset],
  )

  const loadFuelOptions = useCallback(async (companyId) => {
    if (!companyId) return
    try {
      const utils = await assetFuelLogApi.getUtils(companyId)
      setFuelUtils(utils)
    } catch (err) {
      console.error('Failed to load fuel options:', err)
    }
  }, [])

  const fetchFuelLogs = useCallback(
    async (companyId, pageNum, size, search = '') => {
      if (!assetId || !asset || !asset.requires_fuel_log) return

      setFuelLogsLoading(true)
      try {
        const filters = { asset_id: assetId }
        if (search) filters.search = search
        const data = await assetFuelLogApi.get(companyId, size, pageNum, filters)
        setFuelLogs(data?.results || [])
        setFuelLogsPagination({
          count: data?.count || 0,
          total_pages: data?.total_pages || 1,
          current_page: data?.current_page || 1,
          page_size: data?.page_size || 10,
          next: data?.next,
          previous: data?.previous,
        })
      } catch (err) {
        console.error('Failed to load fuel logs:', err)
      } finally {
        setFuelLogsLoading(false)
      }
    },
    [assetId, asset],
  )

  // Fetch fuel logs on change/search
  useEffect(() => {
    if (!asset || !asset.requires_fuel_log) return
    const companyId = asset.company
    if (!companyId) return

    const delayDebounce = setTimeout(() => {
      fetchFuelLogs(companyId, fuelLogsPage, fuelLogsPageSize, fuelLogsSearch)
    }, 300)

    return () => clearTimeout(delayDebounce)
  }, [asset, fuelLogsPage, fuelLogsPageSize, fuelLogsSearch, fetchFuelLogs])

  // Load options when company is loaded
  useEffect(() => {
    if (asset?.company && asset?.requires_fuel_log) {
      loadFuelOptions(asset.company)
    }
  }, [asset?.company, asset?.requires_fuel_log, loadFuelOptions])

  const handleOpenFuelCreateModal = () => {
    setFuelModalError('')
    setShowFuelCreateModal(true)
  }

  const handleFuelSave = useCallback(
    async (payload) => {
      setFuelSubmitting(true)
      setFuelModalError('')
      try {
        await assetFuelLogApi.create(payload)
        showToast('Fuel log created successfully.', 'success')
        setShowFuelCreateModal(false)
        if (asset) {
          await fetchFuelLogs(asset.company, fuelLogsPage, fuelLogsPageSize, fuelLogsSearch)
        }
      } catch (err) {
        setFuelModalError(err.message || 'Failed to save fuel log.')
      } finally {
        setFuelSubmitting(false)
      }
    },
    [asset, fuelLogsPage, fuelLogsPageSize, fuelLogsSearch, fetchFuelLogs],
  )

  const handleFuelDeleteConfirm = useCallback(async () => {
    if (!selectedFuelLog || !asset) return

    setFuelDeleting(true)
    setFuelDeleteError('')
    try {
      await assetFuelLogApi.delete(selectedFuelLog.id)
      setShowFuelDeleteModal(false)
      setSelectedFuelLog(null)
      showToast('Fuel log deleted successfully.', 'success')
      await fetchFuelLogs(asset.company, fuelLogsPage, fuelLogsPageSize, fuelLogsSearch)
    } catch (err) {
      setFuelDeleteError(err.message || 'Failed to delete fuel log.')
    } finally {
      setFuelDeleting(false)
    }
  }, [selectedFuelLog, asset, fuelLogsPage, fuelLogsPageSize, fuelLogsSearch, fetchFuelLogs])

  const { columns: fuelColumns, actions: rawFuelActions } = useAssetFuelLogTableConfig({
    can: fuelCan,
    assets: asset ? [asset] : [],
    fuelTypes: fuelUtils?.fuel_type || {},
    router,
    company: asset?.company || '',
    setDeleteError: setFuelDeleteError,
    setShowDeleteModal: setShowFuelDeleteModal,
    setSelectedLog: setSelectedFuelLog,
    recordHistory: {
      show: () => fuelRecordHistory.show(),
    },
  })

  const handleFuelHistoryAction = useCallback(
    (log) => {
      setSelectedFuelLog(log)
      fuelRecordHistory.show()
    },
    [fuelRecordHistory],
  )

  const fuelCustomActions = useMemo(() => {
    return rawFuelActions.map((act) => {
      if (act.key === 'history') {
        return {
          ...act,
          onClick: handleFuelHistoryAction,
        }
      }
      return act
    })
  }, [rawFuelActions, handleFuelHistoryAction])

  // Maintenance Plan Permissions check
  const { loading: maintPermissionsLoading, hasPermission: hasMaintPermission } = usePagePermissions('asset-maintenance-plan', [
    'view',
    'create',
    'update',
    'delete',
    'audit-view',
  ])

  const maintCan = useMemo(
    () => ({
      view: hasMaintPermission('view'),
      create: hasMaintPermission('create'),
      update: hasMaintPermission('update'),
      delete: hasMaintPermission('delete'),
      auditView: hasMaintPermission('audit-view'),
    }),
    [hasMaintPermission],
  )

  // Maintenance Plan States
  const [maintenancePlans, setMaintenancePlans] = useState([])
  const [maintenancePlansLoading, setMaintenancePlansLoading] = useState(false)
  const [maintenancePlansPagination, setMaintenancePlansPagination] = useState({ count: 0, total_pages: 1, current_page: 1, page_size: 10, next: null, previous: null })
  const [maintenancePlansPage, setMaintenancePlansPage] = useState(1)
  const [maintenancePlansPageSize, setMaintenancePlansPageSize] = useState(10)
  const [maintenancePlansSearch, setMaintenancePlansSearch] = useState('')

  const [showMaintCreateModal, setShowMaintCreateModal] = useState(false)
  const [selectedMaintPlan, setSelectedMaintPlan] = useState(null)
  const [maintSubmitting, setMaintSubmitting] = useState(false)
  const [maintModalError, setMaintModalError] = useTimedState('')

  const [showMaintDeleteModal, setShowMaintDeleteModal] = useState(false)
  const [maintDeleteError, setMaintDeleteError] = useTimedState('')
  const [maintDeleting, setMaintDeleting] = useState(false)

  const maintRecordHistory = useModal()

  // Format asset options for maintenance plan modal
  const maintAssetOptions = useMemo(
    () => (asset ? [{ value: String(asset.id), label: `${asset.name} (${asset.asset_code})` }] : []),
    [asset],
  )

  const fetchMaintenancePlans = useCallback(
    async (companyId, pageNum, size, search = '') => {
      if (!assetId || !asset) return

      setMaintenancePlansLoading(true)
      try {
        const filters = { asset_id: assetId }
        if (search) filters.search = search
        const data = await assetMaintenancePlanApi.get(companyId, size, pageNum, filters)
        setMaintenancePlans(data?.results || [])
        setMaintenancePlansPagination({
          count: data?.count || 0,
          total_pages: data?.total_pages || 1,
          current_page: data?.current_page || 1,
          page_size: data?.page_size || 10,
          next: data?.next,
          previous: data?.previous,
        })
      } catch (err) {
        console.error('Failed to load maintenance plans:', err)
      } finally {
        setMaintenancePlansLoading(false)
      }
    },
    [assetId, asset],
  )

  // Fetch maintenance plans on change/search
  useEffect(() => {
    if (!asset) return
    const companyId = asset.company
    if (!companyId) return

    const delayDebounce = setTimeout(() => {
      fetchMaintenancePlans(companyId, maintenancePlansPage, maintenancePlansPageSize, maintenancePlansSearch)
    }, 300)

    return () => clearTimeout(delayDebounce)
  }, [asset, maintenancePlansPage, maintenancePlansPageSize, maintenancePlansSearch, fetchMaintenancePlans])

  const handleOpenMaintCreateModal = () => {
    setMaintModalError('')
    setSelectedMaintPlan(null)
    setShowMaintCreateModal(true)
  }

  const handleMaintSave = useCallback(
    async (payload) => {
      setMaintSubmitting(true)
      setMaintModalError('')
      try {
        if (selectedMaintPlan) {
          await assetMaintenancePlanApi.update(selectedMaintPlan.id, payload)
          showToast('Maintenance plan updated successfully.', 'success')
        } else {
          await assetMaintenancePlanApi.create(payload)
          showToast('Maintenance plan created successfully.', 'success')
        }
        setShowMaintCreateModal(false)
        setSelectedMaintPlan(null)
        if (asset) {
          await fetchMaintenancePlans(asset.company, maintenancePlansPage, maintenancePlansPageSize, maintenancePlansSearch)
        }
      } catch (err) {
        setMaintModalError(err.message || 'Failed to save maintenance plan.')
      } finally {
        setMaintSubmitting(false)
      }
    },
    [selectedMaintPlan, asset, maintenancePlansPage, maintenancePlansPageSize, maintenancePlansSearch, fetchMaintenancePlans],
  )

  const handleMaintDeleteConfirm = useCallback(async () => {
    if (!selectedMaintPlan || !asset) return

    setMaintDeleting(true)
    setMaintDeleteError('')
    try {
      await assetMaintenancePlanApi.delete(selectedMaintPlan.id)
      setShowMaintDeleteModal(false)
      setSelectedMaintPlan(null)
      showToast('Maintenance plan deleted successfully.', 'success')
      await fetchMaintenancePlans(asset.company, maintenancePlansPage, maintenancePlansPageSize, maintenancePlansSearch)
    } catch (err) {
      setMaintDeleteError(err.message || 'Failed to delete maintenance plan.')
    } finally {
      setMaintDeleting(false)
    }
  }, [selectedMaintPlan, asset, maintenancePlansPage, maintenancePlansPageSize, maintenancePlansSearch, fetchMaintenancePlans])

  const { columns: maintColumns, actions: rawMaintActions } = useAssetMaintenancePlanTableConfig({
    can: maintCan,
    assets: asset ? [asset] : [],
    router,
    company: asset?.company || '',
    setDeleteError: setMaintDeleteError,
    setShowDeleteModal: setShowMaintDeleteModal,
    setSelectedPlan: setSelectedMaintPlan,
    recordHistory: {
      show: () => maintRecordHistory.show(),
    },
  })

  const handleMaintHistoryAction = useCallback(
    (plan) => {
      setSelectedMaintPlan(plan)
      maintRecordHistory.show()
    },
    [maintRecordHistory],
  )

  const maintCustomActions = useMemo(() => {
    return rawMaintActions.map((act) => {
      if (act.key === 'history') {
        return {
          ...act,
          onClick: handleMaintHistoryAction,
        }
      }
      return act
    })
  }, [rawMaintActions, handleMaintHistoryAction])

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

  if (permissionsLoading || pageLoading || workLogPermissionsLoading || meterPermissionsLoading || fuelPermissionsLoading) {
    return (
      <LoadingComponent
        subName="Asset Management"
        title="Asset Details"
        message={
          permissionsLoading || workLogPermissionsLoading || meterPermissionsLoading || fuelPermissionsLoading
            ? 'Checking Permissions...'
            : 'Loading...'
        }
      />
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
                <AppButton variant="outline-secondary" size="sm" onClick={() => router.push('/asset-management/asset')}>
                  <IconifyIcon icon="solar:arrow-left-broken" className="me-1" />
                  Back
                </AppButton>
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

                    <AppButton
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
                    </AppButton>
                  </>
                )}

                {can.update && !editMode && (
                  <AppButton variant="warning" size="sm" className="action-btn d-inline-flex align-items-center text-nowrap" onClick={handleStartEdit}>
                    <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                    Update Asset
                  </AppButton>
                )}

                {can.update && editMode && (
                  <>
                    <AppButton variant="light" size="sm" className="action-btn text-nowrap" onClick={handleCancelEdit} disabled={updatingAsset}>
                      Cancel
                    </AppButton>
                    <AppButton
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
                    </AppButton>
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
                      <AppButton variant="primary" onClick={loadAsset}>
                        <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                        Retry
                      </AppButton>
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

        {asset?.requires_work_log && (
          <Row className="mt-3">
            <Col xl={12}>
              <Card>
                <CardHeader className="py-2 d-flex align-items-center justify-content-between">
                  <h6 className="mb-0">Asset Work Logs</h6>
                  {workLogCan.create && (
                    <AppButton variant="primary" size="sm" onClick={handleOpenCreateModal}>
                      <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                      Create Work Log
                    </AppButton>
                  )}
                </CardHeader>
                <CardBody className="p-0">
                  <AssetWorkLogTableSection
                    data={workLogs}
                    columns={workLogColumns}
                    actions={workLogCustomActions}
                    pagination={workLogsPagination}
                    tableLoading={workLogsLoading}
                    searchText={workLogsSearch}
                    onSearchChange={setWorkLogsSearch}
                    onClearSearch={() => setWorkLogsSearch('')}
                    pageSize={workLogsPageSize}
                    onPageSizeChange={(size) => {
                      setWorkLogsPageSize(size)
                      setWorkLogsPage(1)
                    }}
                    onPageChange={(page) => setWorkLogsPage(page)}
                    company={asset.company}
                    onRowClick={(row) => router.push(`/asset-management/asset-work-log/${row.id}?company=${asset.company}`)}
                    rowClassName={() => 'entity-list-row cursor-pointer'}
                    emptyAction={
                      workLogCan.create
                        ? {
                            label: 'Create Work Log',
                            icon: 'solar:add-circle-broken',
                            variant: 'primary',
                            onClick: handleOpenCreateModal,
                          }
                        : null
                    }
                  />
                </CardBody>
              </Card>
            </Col>
          </Row>
        )}

        {asset?.requires_meter_log && (
          <Row className="mt-3">
            <Col xl={12}>
              <Card>
                <CardHeader className="py-2 d-flex align-items-center justify-content-between">
                  <h6 className="mb-0">Meter Readings</h6>
                  {meterCan.create && (
                    <AppButton variant="primary" size="sm" onClick={handleOpenMeterCreateModal}>
                      <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                      Create Reading
                    </AppButton>
                  )}
                </CardHeader>
                <CardBody className="p-0">
                  <AssetMeterReadingTableSection
                    data={meterReadings}
                    columns={meterColumns}
                    actions={meterCustomActions}
                    pagination={meterReadingsPagination}
                    tableLoading={meterReadingsLoading}
                    searchText={meterReadingsSearch}
                    onSearchChange={setMeterReadingsSearch}
                    onClearSearch={() => setMeterReadingsSearch('')}
                    pageSize={meterReadingsPageSize}
                    onPageSizeChange={(size) => {
                      setMeterReadingsPageSize(size)
                      setMeterReadingsPage(1)
                    }}
                    onPageChange={(page) => setMeterReadingsPage(page)}
                    company={asset.company}
                    onRowClick={(row) => router.push(`/asset-management/asset-meter-reading/${row.id}?company=${asset.company}`)}
                    rowClassName={() => 'entity-list-row cursor-pointer'}
                    emptyAction={
                      meterCan.create
                        ? {
                            label: 'Create Reading',
                            icon: 'solar:add-circle-broken',
                            variant: 'primary',
                            onClick: handleOpenMeterCreateModal,
                          }
                        : null
                    }
                  />
                </CardBody>
              </Card>
            </Col>
          </Row>
        )}

        {asset?.requires_fuel_log && (
          <Row className="mt-3">
            <Col xl={12}>
              <Card>
                <CardHeader className="py-2 d-flex align-items-center justify-content-between">
                  <h6 className="mb-0">Fuel Logs</h6>
                  {fuelCan.create && (
                    <AppButton variant="primary" size="sm" onClick={handleOpenFuelCreateModal}>
                      <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                      Create Fuel Log
                    </AppButton>
                  )}
                </CardHeader>
                <CardBody className="p-0">
                  <AssetFuelLogTableSection
                    data={fuelLogs}
                    columns={fuelColumns}
                    actions={fuelCustomActions}
                    pagination={fuelLogsPagination}
                    tableLoading={fuelLogsLoading}
                    searchText={fuelLogsSearch}
                    onSearchChange={setFuelLogsSearch}
                    onClearSearch={() => setFuelLogsSearch('')}
                    pageSize={fuelLogsPageSize}
                    onPageSizeChange={(size) => {
                      setFuelLogsPageSize(size)
                      setFuelLogsPage(1)
                    }}
                    onPageChange={(page) => setFuelLogsPage(page)}
                    company={asset.company}
                    onRowClick={(row) => router.push(`/asset-management/asset-fuel-log/${row.id}?company=${asset.company}`)}
                    rowClassName={() => 'entity-list-row cursor-pointer'}
                    emptyAction={
                      fuelCan.create
                        ? {
                            label: 'Create Fuel Log',
                            icon: 'solar:add-circle-broken',
                            variant: 'primary',
                            onClick: handleOpenFuelCreateModal,
                          }
                        : null
                    }
                  />
                </CardBody>
              </Card>
            </Col>
          </Row>
        )}

        {asset && (
          <Row className="mt-3">
            <Col xl={12}>
              <Card>
                <CardHeader className="py-2 d-flex align-items-center justify-content-between">
                  <h6 className="mb-0">Maintenance Plans</h6>
                  {maintCan.create && (
                    <AppButton variant="primary" size="sm" onClick={handleOpenMaintCreateModal}>
                      <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                      Create Plan
                    </AppButton>
                  )}
                </CardHeader>
                <CardBody className="p-0">
                  <AssetMaintenancePlanTableSection
                    data={maintenancePlans}
                    columns={maintColumns}
                    actions={maintCustomActions}
                    pagination={{
                      currentPage: maintenancePlansPagination.current_page,
                      totalPage: maintenancePlansPagination.total_pages,
                      totalRecords: maintenancePlansPagination.count,
                    }}
                    tableLoading={maintenancePlansLoading}
                    searchText={maintenancePlansSearch}
                    onSearchChange={setMaintenancePlansSearch}
                    onClearSearch={() => setMaintenancePlansSearch('')}
                    pageSize={maintenancePlansPageSize}
                    onPageSizeChange={(size) => {
                      setMaintenancePlansPageSize(size)
                      setMaintenancePlansPage(1)
                    }}
                    onPageChange={(page) => setMaintenancePlansPage(page)}
                    company={asset.company}
                    onRowClick={(row) => router.push(`/asset-management/asset-maintenance-plan/${row.id}?company=${asset.company}`)}
                    rowClassName={() => 'entity-list-row cursor-pointer'}
                    emptyAction={
                      maintCan.create
                        ? {
                            label: 'Create Plan',
                            icon: 'solar:add-circle-broken',
                            variant: 'primary',
                            onClick: handleOpenMaintCreateModal,
                          }
                        : null
                    }
                  />
                </CardBody>
              </Card>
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

        {/* Create Work Log Modal */}
        {asset && (
          <AssetWorkLogModal
            show={showWorkLogCreateModal}
            company={asset.company}
            assetOptions={workLogAssetOptions}
            projectOptions={workLogProjectOptions}
            costCenterOptions={workLogCostCenterOptions}
            operatorOptions={workLogOperatorOptions}
            log={null}
            formData={workLogFormData}
            setFormData={setWorkLogFormData}
            onHide={() => {
              setShowWorkLogCreateModal(false)
              setWorkLogModalError('')
            }}
            onSave={handleWorkLogSave}
            submitting={workLogSubmitting}
            error={workLogModalError}
            onTriggerCreateMeterReading={handleTriggerNestedMeter}
            onTriggerCreateFuelLog={handleTriggerNestedFuel}
            refreshTrigger={refreshOptionsTrigger}
          />
        )}

        {/* Nested Reading Creation Modal */}
        {asset && (
          <AssetMeterReadingModal
            show={showNestedMeterModal}
            companyName={asset.company_name}
            assetOptions={workLogAssetOptions}
            meterTypeOptions={nestedMeterUtils?.meter_type ? Object.entries(nestedMeterUtils.meter_type).map(([value, label]) => ({ value, label })) : []}
            reading={null}
            defaultAssetId={nestedAssetId}
            onHide={() => {
              setShowNestedMeterModal(false)
              setShowWorkLogCreateModal(true)
            }}
            onSave={handleNestedMeterSave}
            submitting={workLogSubmitting}
            error={null}
          />
        )}

        {/* Nested Fuel Creation Modal */}
        {asset && (
          <AssetFuelLogModal
            show={showNestedFuelModal}
            assetOptions={workLogAssetOptions}
            fuelTypeOptions={nestedFuelUtils?.fuel_type ? Object.entries(nestedFuelUtils.fuel_type).map(([value, label]) => ({ value, label })) : []}
            fuelUnitOptions={nestedFuelUtils?.fuel_unit ? Object.entries(nestedFuelUtils.fuel_unit).map(([value, label]) => ({ value, label })) : []}
            supplierOptions={nestedFuelUtils?.suppliers ? nestedFuelUtils.suppliers.map((item) => ({ value: String(item.id), label: item.supplier_name })) : []}
            log={null}
            defaultAssetId={nestedAssetId}
            onHide={() => {
              setShowNestedFuelModal(false)
              setShowWorkLogCreateModal(true)
            }}
            onSave={handleNestedFuelSave}
            submitting={workLogSubmitting}
            error={null}
          />
        )}

        {/* Delete Confirmation Modal */}
        <DeleteConfirmModal
          show={showWorkLogDeleteModal}
          onHide={() => {
            setShowWorkLogDeleteModal(false)
            setSelectedWorkLog(null)
            setWorkLogDeleteError('')
          }}
          onConfirm={handleWorkLogDeleteConfirm}
          title="Delete Work Log"
          message="Are you sure you want to delete this asset work log entry?"
          itemName={selectedWorkLog ? `Work log for ${selectedWorkLog.asset_code} on ${selectedWorkLog.work_date}` : ''}
          submitting={workLogDeleting}
          error={workLogDeleteError}
        />

        {/* Single Record Audit History Modal */}
        {selectedWorkLog && (
          <RecordHistoryModal
            show={workLogRecordHistory.open}
            fetchData={() => assetWorkLogApi.getHistory(selectedWorkLog.id)}
            onHide={() => {
              workLogRecordHistory.hide()
              setSelectedWorkLog(null)
            }}
            modelName="Asset Work Log"
          />
        )}

        {/* Standalone Meter Reading Creation Modal */}
        {asset && (
          <AssetMeterReadingModal
            show={showMeterCreateModal}
            companyName={asset.company_name}
            assetOptions={meterAssetOptions}
            meterTypeOptions={meterUtils?.meter_type ? Object.entries(meterUtils.meter_type).map(([value, label]) => ({ value, label })) : []}
            reading={null}
            defaultAssetId={String(asset.id)}
            onHide={() => {
              setShowMeterCreateModal(false)
              setMeterModalError('')
            }}
            onSave={handleMeterSave}
            submitting={meterSubmitting}
            error={meterModalError}
          />
        )}

        {/* Delete Meter Reading Confirmation Modal */}
        <DeleteConfirmModal
          show={showMeterDeleteModal}
          onHide={() => {
            setShowMeterDeleteModal(false)
            setSelectedMeterReading(null)
            setMeterDeleteError('')
          }}
          onConfirm={handleMeterDeleteConfirm}
          title="Delete Meter Reading"
          message="Are you sure you want to delete this meter reading?"
          itemName={selectedMeterReading ? `Reading of ${selectedMeterReading.reading} on ${selectedMeterReading.reading_date}` : ''}
          submitting={meterDeleting}
          error={meterDeleteError}
        />

        {/* Single Meter Reading Audit History Modal */}
        {selectedMeterReading && (
          <RecordHistoryModal
            show={meterRecordHistory.open}
            fetchData={() => assetMeterReadingApi.getHistory(selectedMeterReading.id)}
            onHide={() => {
              meterRecordHistory.hide()
              setSelectedMeterReading(null)
            }}
            modelName="Asset Meter Reading"
          />
        )}

        {/* Standalone Fuel Log Creation Modal */}
        {asset && (
          <AssetFuelLogModal
            show={showFuelCreateModal}
            assetOptions={fuelAssetOptions}
            fuelTypeOptions={fuelUtils?.fuel_type ? Object.entries(fuelUtils.fuel_type).map(([value, label]) => ({ value, label })) : []}
            fuelUnitOptions={fuelUtils?.fuel_unit ? Object.entries(fuelUtils.fuel_unit).map(([value, label]) => ({ value, label })) : []}
            supplierOptions={fuelUtils?.suppliers ? fuelUtils.suppliers.map((item) => ({ value: String(item.id), label: item.supplier_name })) : []}
            log={null}
            defaultAssetId={String(asset.id)}
            onHide={() => {
              setShowFuelCreateModal(false)
              setFuelModalError('')
            }}
            onSave={handleFuelSave}
            submitting={fuelSubmitting}
            error={fuelModalError}
          />
        )}

        {/* Delete Fuel Log Confirmation Modal */}
        <DeleteConfirmModal
          show={showFuelDeleteModal}
          onHide={() => {
            setShowFuelDeleteModal(false)
            setSelectedFuelLog(null)
            setFuelDeleteError('')
          }}
          onConfirm={handleFuelDeleteConfirm}
          title="Delete Fuel Log"
          message="Are you sure you want to delete this fuel log entry?"
          itemName={selectedFuelLog ? `Fuel log on ${selectedFuelLog.log_date} (${selectedFuelLog.quantity} ${selectedFuelLog.fuel_unit})` : ''}
          submitting={fuelDeleting}
          error={fuelDeleteError}
        />

        {/* Single Fuel Log Audit History Modal */}
        {selectedFuelLog && (
          <RecordHistoryModal
            show={fuelRecordHistory.open}
            fetchData={() => assetFuelLogApi.getHistory(selectedFuelLog.id)}
            onHide={() => {
              fuelRecordHistory.hide()
              setSelectedFuelLog(null)
            }}
            modelName="Asset Fuel Log"
          />
        )}

        {/* Maintenance Plan Creation/Edit Modal */}
        {asset && (
          <AssetMaintenancePlanModal
            show={showMaintCreateModal}
            assetOptions={maintAssetOptions}
            log={selectedMaintPlan}
            defaultAssetId={String(asset.id)}
            onHide={() => {
              setShowMaintCreateModal(false)
              setMaintModalError('')
              setSelectedMaintPlan(null)
            }}
            onSave={handleMaintSave}
            submitting={maintSubmitting}
            error={maintModalError}
          />
        )}

        {/* Delete Maintenance Plan Confirmation Modal */}
        <DeleteConfirmModal
          show={showMaintDeleteModal}
          onHide={() => {
            setShowMaintDeleteModal(false)
            setSelectedMaintPlan(null)
            setMaintDeleteError('')
          }}
          onConfirm={handleMaintDeleteConfirm}
          title="Delete Maintenance Plan"
          message="Are you sure you want to delete this maintenance plan?"
          itemName={selectedMaintPlan?.name || ''}
          submitting={maintDeleting}
          error={maintDeleteError}
        />

        {/* Single Maintenance Plan Audit History Modal */}
        {selectedMaintPlan && (
          <RecordHistoryModal
            show={maintRecordHistory.open}
            fetchData={() => assetMaintenancePlanApi.getHistory(selectedMaintPlan.id)}
            onHide={() => {
              maintRecordHistory.hide()
              setSelectedMaintPlan(null)
            }}
            modelName="Asset Maintenance Plan"
          />
        )}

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
