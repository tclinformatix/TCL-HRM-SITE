'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Badge, Card, CardBody, CardHeader, Col, Dropdown, Form, Modal, Row, Table, Collapse } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import { useParams, useRouter, usePathname, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import LoadingComponent from '@/components/ui/LoadingComponent'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import useModulePermissions from '@/hooks/useModulePermissions'
import useOpt from '@/hooks/useOpt'
import { isValidIpAddress } from '@/utils/validators'
import DetailsCard, { DetailsField, DetailsFormField } from '@/components/details/DetailsCard'
import DetailsPageHeader from '@/components/details/DetailsPageHeader'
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

  const { loading: permissionsLoading, can } = useModulePermissions('asset', [
    'view',
    'create',
    'update',
    'delete',
    'audit-view',
    'audit-view-model',
  ])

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
  const [isWorkLogsCollapsed, setIsWorkLogsCollapsed] = useState(true)
  const [isMeterReadingsCollapsed, setIsMeterReadingsCollapsed] = useState(true)
  const [isFuelLogsCollapsed, setIsFuelLogsCollapsed] = useState(true)
  const [isMaintenancePlansCollapsed, setIsMaintenancePlansCollapsed] = useState(true)

  // Work Log Permissions check
  const { loading: workLogPermissionsLoading, can: workLogCan } = useModulePermissions('asset-work-log', [
    'view',
    'create',
    'update',
    'delete',
    'audit-view',
  ])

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
    setShowWorkLogCreateModal(true)
  }

  const handleWorkLogSave = useCallback(
    async (payload) => {
      setWorkLogSubmitting(true)
      try {
        await assetWorkLogApi.create(payload)
        showToast('Work log created successfully.', 'success')
        setShowWorkLogCreateModal(false)
        if (asset) {
          await fetchWorkLogs(asset.company, workLogsPage, workLogsPageSize, workLogsSearch)
        }
      } catch (err) {
        showToast(err.message || 'Failed to save work log.', 'danger')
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

  const handleWorkLogHistoryAction = useCallback(
    (log) => {
      setSelectedWorkLog(log)
      workLogRecordHistory.show()
    },
    [workLogRecordHistory],
  )

  const { columns: workLogColumns, actions: workLogCustomActions } = useAssetWorkLogTableConfig({
    can: workLogCan,
    onView: (log) => router.push(`/asset-management/asset-work-log/${log.id}?company=${asset?.company || ''}`),
    onDelete: (log) => {
      setSelectedWorkLog(log)
      setWorkLogDeleteError('')
      setShowWorkLogDeleteModal(true)
    },
    onHistory: handleWorkLogHistoryAction,
  })

  // Meter Readings Permissions check
  const { loading: meterPermissionsLoading, can: meterCan } = useModulePermissions('asset-meter-reading', [
    'view',
    'create',
    'update',
    'delete',
    'audit-view',
  ])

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
    setShowMeterCreateModal(true)
  }

  const handleMeterSave = useCallback(
    async (payload) => {
      setMeterSubmitting(true)
      try {
        await assetMeterReadingApi.create(payload)
        showToast('Meter reading created successfully.', 'success')
        setShowMeterCreateModal(false)
        if (asset) {
          await fetchMeterReadings(asset.company, meterReadingsPage, meterReadingsPageSize, meterReadingsSearch)
        }
      } catch (err) {
        showToast(err.message || 'Failed to save meter reading.', 'danger')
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
    onView: (reading) => {
      router.push(`/asset-management/asset-meter-reading/${reading.id}?company=${asset?.company || ''}`)
    },
    onDelete: (reading) => {
      setSelectedMeterReading(reading)
      setMeterDeleteError('')
      setShowMeterDeleteModal(true)
    },
    onHistory: (reading) => {
      setSelectedMeterReading(reading)
      meterRecordHistory.show()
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
  const { loading: fuelPermissionsLoading, can: fuelCan } = useModulePermissions('asset-fuel-log', [
    'view',
    'create',
    'update',
    'delete',
    'audit-view',
  ])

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
    setShowFuelCreateModal(true)
  }

  const handleFuelSave = useCallback(
    async (payload) => {
      setFuelSubmitting(true)
      try {
        await assetFuelLogApi.create(payload)
        showToast('Fuel log created successfully.', 'success')
        setShowFuelCreateModal(false)
        if (asset) {
          await fetchFuelLogs(asset.company, fuelLogsPage, fuelLogsPageSize, fuelLogsSearch)
        }
      } catch (err) {
        showToast(err.message || 'Failed to save fuel log.', 'danger')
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
    onView: (log) => {
      router.push(`/asset-management/asset-fuel-log/${log.id}?company=${asset?.company || ''}`)
    },
    onDelete: (log) => {
      setSelectedFuelLog(log)
      setFuelDeleteError('')
      setShowFuelDeleteModal(true)
    },
    onHistory: (log) => {
      setSelectedFuelLog(log)
      fuelRecordHistory.show()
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
  const { loading: maintPermissionsLoading, can: maintCan } = useModulePermissions('asset-maintenance-plan', [
    'view',
    'create',
    'update',
    'delete',
    'audit-view',
  ])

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
    setSelectedMaintPlan(null)
    setShowMaintCreateModal(true)
  }

  const handleMaintSave = useCallback(
    async (payload) => {
      setMaintSubmitting(true)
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
        showToast(err.message || 'Failed to save maintenance plan.', 'danger')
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
    onView: (plan) => {
      router.push(`/asset-management/asset-maintenance-plan/${plan.id}?company=${asset?.company || ''}`)
    },
    onDelete: (plan) => {
      setSelectedMaintPlan(plan)
      setMaintDeleteError('')
      setShowMaintDeleteModal(true)
    },
    onHistory: (plan) => {
      setSelectedMaintPlan(plan)
      maintRecordHistory.show()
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

  const landAreaUnitDropdownOptions = useOpt(landAreaUnitOptions)

  const locationDropdownOptions = useOpt(locationOptions, 'id', (item) =>
    String(item?.location_name || item?.reference_id || item?.id || ''),
  )

  const projectDropdownOptions = useOpt(projectOptions, 'code', (item) => {
    const code = String(item?.code || '').trim()
    const name = String(item?.name || '').trim()
    return name && code ? `${name} (${code})` : name || code
  })

  const employeeDropdownOptions = useOpt(employeeOptions, 'employee_id', (item) => {
    const employeeId = String(item?.employee_id || '').trim()
    const fullName = String(item?.employee_full_name || '').trim()
    return fullName && employeeId ? `${fullName} (${employeeId})` : fullName || employeeId
  })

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
        <PageTitle title="Asset Details" />

        <DetailsPageHeader
          record={asset}
          can={can}
          api={assetApi}
          modelName="Asset"
          onBack={() => router.push('/asset-management/asset')}
          isEditing={editMode}
          setIsEditing={setEditMode}
          submitting={updatingAsset}
          onSubmitEdit={handleAssetUpdate}
          onCancelEdit={handleCancelEdit}
          canUpdate={can.update && asset?.can_edit}
          canDelete={can.delete && asset?.can_delete}
          onDeleteSuccess={() => router.push('/asset-management/asset')}
          showHistory={false}
          extraActions={
            <>
              {can.update && !editMode && (
                <>
                  <UniversalSearchableDropdown
                    options={statusOptionsFromUtils}
                    value={String(statusValue)}
                    onChange={(e) => setStatusValue(e.target.value)}
                    placeholder="Select status..."
                    showIcon={false}
                    disabled={statusUpdating || !asset}
                    className="d-inline-block align-middle status-select me-1"
                    style={{ minWidth: '180px' }}
                  />

                  <AppButton
                    variant="primary"
                    size="sm"
                    onClick={handleStatusUpdate}
                    disabled={statusUpdateDisabled}
                    icon="solar:restart-broken"
                    loading={statusUpdating}
                  >
                    Change Status
                  </AppButton>
                </>
              )}
            </>
          }
          postActions={
            !editMode && (
              <Dropdown align="end" className="d-inline-block">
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
            )
          }
        />

        {editMode ? (
          <Row className="mb-3">
            <Col xl={12}>
              <DetailsCard
                title="Update Asset"
                isEditing={true}
                editContent={
                  <Row className="g-3">
                    <Col xs={12} className="mb-2">
                      <small className="text-muted">Company, Category, Sub Category and Asset Code are read-only.</small>
                    </Col>
                    {editableFields.map((field) => {
                      const requirement = fieldRequirements[field.key]
                      const isRequired = requirement === 'REQUIRED'
                      const value = updateForm[field.key] ?? ''

                      const dropdownOptions = getFieldDropdownOptions(field.key)
                      if (dropdownOptions.length > 0) {
                        return (
                          <DetailsFormField label={field.label} required={isRequired} key={field.key} md={6}>
                            <UniversalSearchableDropdown
                              options={dropdownOptions}
                              value={String(value)}
                              onChange={(e) => handleUpdateFormChange(field.key, e.target.value)}
                              placeholder={`Select ${field.label.toLowerCase()}...`}
                              showIcon={false}
                              disabled={updatingAsset}
                            />
                          </DetailsFormField>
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
                        <DetailsFormField
                          key={field.key}
                          label={field.label}
                          required={isRequired}
                          type={field.type}
                          value={value}
                          min={field.min}
                          step={field.step}
                          onChange={(e) => handleUpdateFormChange(field.key, e.target.value)}
                          disabled={updatingAsset}
                          md={6}
                        />
                      )
                    })}
                  </Row>
                }
              />
            </Col>
          </Row>
        ) : (
          <Row className="mb-3 g-3">
            <Col xl={6} className="d-grid gap-3 align-content-start">
              <DetailsCard title="Identity" isEditing={false}>
                {identityRows.map(([label, value]) => {
                  if (label === 'Status') {
                    return (
                      <DetailsField label={label} key={label} xl={6} lg={6} sm={12}>
                        <Badge bg="secondary" className="bg-opacity-10 text-secondary fw-normal">
                          {toText(value)}
                        </Badge>
                      </DetailsField>
                    )
                  }
                  return <DetailsField label={label} value={toText(value)} key={label} xl={6} lg={6} sm={12} />
                })}
              </DetailsCard>

              <DetailsCard title="Specification" isEditing={false}>
                {specificationRows.map(([label, value]) => {
                  const isBool = typeof value === 'boolean'
                  if (isBool) {
                    return (
                      <DetailsField label={label} key={label} xl={6} lg={6} sm={12}>
                        <Badge bg={value ? 'success' : 'secondary'} className={`bg-opacity-10 text-${value ? 'success' : 'secondary'} fw-normal`}>
                          {value ? 'Yes' : 'No'}
                        </Badge>
                      </DetailsField>
                    )
                  }
                  return <DetailsField label={label} value={toText(value)} key={label} xl={6} lg={6} sm={12} />
                })}
              </DetailsCard>
            </Col>

            <Col xl={6} className="d-grid gap-3 align-content-start">
              {lifecycleRows.length > 0 && (
                <DetailsCard title="Lifecycle & Finance" isEditing={false}>
                  {lifecycleRows.map(([label, value]) => (
                    <DetailsField
                      label={label}
                      value={FINANCE_NUMBER_LABELS.has(label) ? formatCommaSeparatedNumber(value) : toText(value)}
                      key={label}
                      xl={6}
                      lg={6}
                      sm={12}
                    />
                  ))}
                </DetailsCard>
              )}

              {assignmentRows.length > 0 && (
                <DetailsCard title="Assignment & Audit" isEditing={false}>
                  {assignmentRows.map(([label, value]) => (
                    <DetailsField label={label} value={toText(value)} key={label} xl={6} lg={6} sm={12} />
                  ))}
                </DetailsCard>
              )}

              {depreciationRows.length > 0 && (
                <DetailsCard title="Depreciation Information" isEditing={false}>
                  {depreciationRows.map(([label, value]) => (
                    <DetailsField label={label} value={toText(value)} key={label} xl={6} lg={6} sm={12} />
                  ))}
                </DetailsCard>
              )}
            </Col>
          </Row>
        )}

        {asset?.requires_work_log && (
          <Row className="mt-3">
            <Col xl={12}>
              <Card>
                <CardHeader
                  className="py-2 d-flex align-items-center justify-content-between cursor-pointer select-none"
                  onClick={() => setIsWorkLogsCollapsed(!isWorkLogsCollapsed)}
                >
                  <div className="d-flex align-items-center gap-2">
                    <h6 className="mb-0">Asset Work Logs</h6>
                    <AppButton
                      variant="soft-secondary"
                      size="sm"
                      className="p-1 border-0 shadow-none d-flex align-items-center justify-content-center"
                      onClick={(e) => {
                        e.stopPropagation()
                        setIsWorkLogsCollapsed(!isWorkLogsCollapsed)
                      }}
                      style={{ width: 24, height: 24 }}
                    >
                      <IconifyIcon
                        icon={isWorkLogsCollapsed ? 'solar:alt-arrow-down-linear' : 'solar:alt-arrow-up-linear'}
                        className="fs-16"
                      />
                    </AppButton>
                  </div>
                  {workLogCan.create && (
                    <AppButton
                      variant="primary"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation()
                        handleOpenCreateModal()
                      }}
                    >
                      <IconifyIcon icon="solar:add-circle-broken" className="" />
                      Create Work Log
                    </AppButton>
                  )}
                </CardHeader>
                <Collapse in={!isWorkLogsCollapsed}>
                  <div>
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
                  </div>
                </Collapse>
              </Card>
            </Col>
          </Row>
        )}

        {asset?.requires_meter_log && (
          <Row className="mt-3">
            <Col xl={12}>
              <Card>
                <CardHeader
                  className="py-2 d-flex align-items-center justify-content-between cursor-pointer select-none"
                  onClick={() => setIsMeterReadingsCollapsed(!isMeterReadingsCollapsed)}
                >
                  <div className="d-flex align-items-center gap-2">
                    <h6 className="mb-0">Meter Readings</h6>
                    <AppButton
                      variant="soft-secondary"
                      size="sm"
                      className="p-1 border-0 shadow-none d-flex align-items-center justify-content-center"
                      onClick={(e) => {
                        e.stopPropagation()
                        setIsMeterReadingsCollapsed(!isMeterReadingsCollapsed)
                      }}
                      style={{ width: 24, height: 24 }}
                    >
                      <IconifyIcon
                        icon={isMeterReadingsCollapsed ? 'solar:alt-arrow-down-linear' : 'solar:alt-arrow-up-linear'}
                        className="fs-16"
                      />
                    </AppButton>
                  </div>
                  {meterCan.create && (
                    <AppButton
                      variant="primary"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation()
                        handleOpenMeterCreateModal()
                      }}
                    >
                      <IconifyIcon icon="solar:add-circle-broken" className="" />
                      Create Reading
                    </AppButton>
                  )}
                </CardHeader>
                <Collapse in={!isMeterReadingsCollapsed}>
                  <div>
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
                  </div>
                </Collapse>
              </Card>
            </Col>
          </Row>
        )}

        {asset?.requires_fuel_log && (
          <Row className="mt-3">
            <Col xl={12}>
              <Card>
                <CardHeader
                  className="py-2 d-flex align-items-center justify-content-between cursor-pointer select-none"
                  onClick={() => setIsFuelLogsCollapsed(!isFuelLogsCollapsed)}
                >
                  <div className="d-flex align-items-center gap-2">
                    <h6 className="mb-0">Fuel Logs</h6>
                    <AppButton
                      variant="soft-secondary"
                      size="sm"
                      className="p-1 border-0 shadow-none d-flex align-items-center justify-content-center"
                      onClick={(e) => {
                        e.stopPropagation()
                        setIsFuelLogsCollapsed(!isFuelLogsCollapsed)
                      }}
                      style={{ width: 24, height: 24 }}
                    >
                      <IconifyIcon
                        icon={isFuelLogsCollapsed ? 'solar:alt-arrow-down-linear' : 'solar:alt-arrow-up-linear'}
                        className="fs-16"
                      />
                    </AppButton>
                  </div>
                  {fuelCan.create && (
                    <AppButton
                      variant="primary"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation()
                        handleOpenFuelCreateModal()
                      }}
                    >
                      <IconifyIcon icon="solar:add-circle-broken" className="" />
                      Create Fuel Log
                    </AppButton>
                  )}
                </CardHeader>
                <Collapse in={!isFuelLogsCollapsed}>
                  <div>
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
                  </div>
                </Collapse>
              </Card>
            </Col>
          </Row>
        )}

        {asset && (
          <Row className="mt-3">
            <Col xl={12}>
              <Card>
                <CardHeader
                  className="py-2 d-flex align-items-center justify-content-between cursor-pointer select-none"
                  onClick={() => setIsMaintenancePlansCollapsed(!isMaintenancePlansCollapsed)}
                >
                  <div className="d-flex align-items-center gap-2">
                    <h6 className="mb-0">Maintenance Plans</h6>
                    <AppButton
                      variant="soft-secondary"
                      size="sm"
                      className="p-1 border-0 shadow-none d-flex align-items-center justify-content-center"
                      onClick={(e) => {
                        e.stopPropagation()
                        setIsMaintenancePlansCollapsed(!isMaintenancePlansCollapsed)
                      }}
                      style={{ width: 24, height: 24 }}
                    >
                      <IconifyIcon
                        icon={isMaintenancePlansCollapsed ? 'solar:alt-arrow-down-linear' : 'solar:alt-arrow-up-linear'}
                        className="fs-16"
                      />
                    </AppButton>
                  </div>
                  {maintCan.create && (
                    <AppButton
                      variant="primary"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation()
                        handleOpenMaintCreateModal()
                      }}
                    >
                      <IconifyIcon icon="solar:add-circle-broken" className="" />
                      Create Plan
                    </AppButton>
                  )}
                </CardHeader>
                <Collapse in={!isMaintenancePlansCollapsed}>
                  <div>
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
                  </div>
                </Collapse>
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
            }}
            onSave={handleWorkLogSave}
            submitting={workLogSubmitting}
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
            }}
            onSave={handleMeterSave}
            submitting={meterSubmitting}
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
            }}
            onSave={handleFuelSave}
            submitting={fuelSubmitting}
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
              setSelectedMaintPlan(null)
            }}
            onSave={handleMaintSave}
            submitting={maintSubmitting}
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
