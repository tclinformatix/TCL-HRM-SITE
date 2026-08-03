'use client'

import PageTitle from '@/components/ui/PageTitle'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
// employee `fetch-all` removed: attendance list provides employee_name/designation
import Link from 'next/link'
import {
  Card,
  CardBody,
  CardFooter,
  CardHeader,
  CardTitle,
  Col,
  Row,
  Form,
  Modal,
  InputGroup,
  Alert,
  Badge,
  Dropdown,
  Table,
  Spinner,
  OverlayTrigger,
  Tooltip,
  Collapse,
} from 'react-bootstrap'
import Button from '@/components/ui/AppButton'
import { useState, useEffect, useMemo, useCallback, useRef } from 'react'
import { useSearchParams, usePathname, useRouter } from 'next/navigation'
import { usePagePermissions } from '@/hooks/usePermissions'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import dynamic from 'next/dynamic'
import BaseURL from '@/components/utils/BaseURL'
import { secureTokenManager } from '@/utils/secureTokenManager'
import useCompanyFilter from '@/hooks/useCompanyFilter'
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns'
import useFetchList from '@/hooks/useFetchList'
import { attendanceRecordApi } from './utils/attendanceRecordApi'
import SyncModal from './modals/SyncModal'
import LockModal from './modals/LockModal'
import CompanyReportModal from './modals/CompanyReportModal'
import EmployeeReportModal from './modals/EmployeeReportModal'
import CompanyExportModal from './modals/CompanyExportModal'
import MonthlyExportModal from './modals/MonthlyExportModal'
import CustomRangeExportModal from './modals/CustomRangeExportModal'
import NotesModal from './modals/NotesModal'
import ReportSelectionModal from './modals/ReportSelectionModal'
import useOpt from '@/hooks/useOpt'
import AttendanceRecordFilters from './components/AttendanceRecordFilters'
import SmartTableSection from '@/components/table/SmartTableSection'
import { useAttendanceRecordTableConfig } from './hooks/useAttendanceRecordTableConfig'
import LoadingComponent from '@/components/ui/LoadingComponent'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import AttendanceStatistics from './components/AttendanceStatistics'

// Chart.js imports
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip as ChartTooltip,
  Legend,
  ArcElement,
  RadialLinearScale,
  PointElement,
} from 'chart.js'

// Register Chart.js components
ChartJS.register(CategoryScale, LinearScale, BarElement, Title, ChartTooltip, Legend, ArcElement, RadialLinearScale, PointElement)

// Dynamic import for Chart.js
const Bar = dynamic(() => import('react-chartjs-2').then((mod) => mod.Bar), { ssr: false })
const Doughnut = dynamic(() => import('react-chartjs-2').then((mod) => mod.Doughnut), { ssr: false })
const PolarArea = dynamic(() => import('react-chartjs-2').then((mod) => mod.PolarArea), { ssr: false })

// CHART.JS DATA VALIDATION HELPERS
const sanitizeChartValue = (value, defaultValue = 0) => {
  if (value === null || value === undefined || value === '' || isNaN(value)) {
    return parseFloat(defaultValue.toFixed(2))
  }
  const num = Number(value)
  const sanitized = isNaN(num) ? defaultValue : Math.max(0, num)
  return parseFloat(sanitized.toFixed(2))
}

const sanitizePercentage = (value, defaultValue = 0) => {
  const num = sanitizeChartValue(value, defaultValue)
  const percentage = Math.min(100, Math.max(0, num))
  return parseFloat(percentage.toFixed(2))
}

const capitalizeStatus = (status) => {
  if (!status) return ''
  return status
    .split(/[_\s]+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ')
}

const AttendanceRecordPage = () => {
  const API_BASE_URL = BaseURL
  const API_TOKEN = secureTokenManager.getToken('access_token')

  const {
    permissions,
    loading: permissionsLoading,
    hasPermission,
    hasAnyPermission,
    isSuperUser,
  } = usePagePermissions('record-attendance', ['view', 'update', 'export', 'excel_export', 'lock_unlock_attendance'])

  const uiPermissions = useMemo(
    () => ({
      canView: hasPermission('view'),
      canSync: hasPermission('update'),
      canExport: hasPermission('export'),
      canExportExcel: hasPermission('excel_export'),
      canReport: hasPermission('export'),
      canLockUnlockAttendance: hasPermission('lock_unlock_attendance'),
      canManage: hasAnyPermission(),
      isReadOnly: hasPermission('view') && !hasAnyPermission(['update', 'export']),
      isSuperUser: isSuperUser,
    }),
    [hasPermission, hasAnyPermission, isSuperUser],
  )

  const [reportType, setReportType] = useState('daily') // 'daily' or 'monthly'
  const [showReportSelectionModal, setShowReportSelectionModal] = useState(false)
  const [selectedEmployeeForReport, setSelectedEmployeeForReport] = useState(null)
  const [syncLocations, setSyncLocations] = useState([])
  const [loadingSyncLocations, setLoadingSyncLocations] = useState(false)

  // Add these new state variables after the existing ones
  const [showCustomRangeModal, setShowCustomRangeModal] = useState(false)
  const [customRangeType, setCustomRangeType] = useState('employee') // 'employee' or 'company'
  const [selectedExportFormat, setSelectedExportFormat] = useState('pdf') // 'pdf' or 'excel'

  // Cache refs for API data
  const companiesCache = useRef(null)
  const initialDataFetched = useRef(false)
  const abortControllerRef = useRef(null)

  // Lock/Unlock states
  const [isAttendanceLocked, setIsAttendanceLocked] = useState(false)
  const [showLockModal, setShowLockModal] = useState(false)
  const [lockAction, setLockAction] = useState('lock') // 'lock' or 'unlock'

  const router = useRouter()
  const searchParams = useSearchParams()
  const pathname = usePathname()

  // New Loading states
  const [loadingStates, setLoadingStates] = useState({
    initial: false, // Changed to false as we don't have blocking initial loads
    employees: false,
    companies: false,
    attendance: false,
    locations: false,
    departments: false,
    sync: false,
    report: false,
    export: false,
  })

  // Optimized loading state setter
  const updateLoadingState = useCallback((key, value) => {
    setLoadingStates((prev) => ({ ...prev, [key]: value }))
  }, [])

  // Company and Dynamic Dropdowns configuration
  const [staticData, setStaticData] = useState(null)

  const {
    companies,
    companyId: company,
    loading: companyLoading,
    handleCompanyChange: onCompanyChange,
  } = useCompanyFilter(() =>
    attendanceRecordApi.getUtils({ static: 'true' })
      .then((r) => {
        setStaticData(r)
        return r.companies || []
      })
  )

  const dropdownFields = useMemo(() => ({
    location: {
      dependsOn: 'company',
      apiKey: 'location',
      queryParamKey: 'location_id',
      responseKey: 'locations',
      searchParam: 'location_search',
      pageParam: 'locations_page',
      label: 'Location',
      valueKey: 'id',
      labelKey: 'name',
    },
    department: {
      dependsOn: 'company',
      optionalDependsOn: 'location',
      apiKey: 'department',
      queryParamKey: 'department_id',
      responseKey: 'departments',
      searchParam: 'department_search',
      pageParam: 'departments_page',
      label: 'Department',
      valueKey: 'id',
      labelKey: (dept) => `${dept.name} (${dept.department_code || ''})`,
    },
  }), [])

  const {
    appliedFilters,
    fields,
    handleFilterChange,
    handleClearFilters,
    searchText,
    setSearchText,
    pageNo,
    pageSize,
    activeFilters,
    activeFilterCount,
    patchUrl,
  } = useDependencyDropdowns(
    attendanceRecordApi.getUtils,
    {
      company: { value: company, queryParamKey: 'company_id' },
      location: {
        ...dropdownFields.location,
        value: searchParams.get('location_id') || '',
      },
      department: {
        ...dropdownFields.department,
        value: searchParams.get('department_id') || '',
      },
    },
    { defaultPageSize: 20 }
  )

  const locations = fields.location?.options || []
  const departments = fields.department?.options || []

  const selectedCompany = company
  const selectedLocation = searchParams.get('location_id') || ''
  const selectedDepartment = searchParams.get('department_id') || ''
  const selectedDate = (() => {
    const d = searchParams.get('date')
    if (!d) return new Date().toISOString().split('T')[0]
    const parts = d.split('-')
    if (parts.length === 3 && parts[2].length === 4) {
      const [day, month, year] = parts
      return `${year}-${month}-${day}`
    }
    return d
  })()
  const selectedStatus = searchParams.get('status_filter') || ''
  const searchInput = searchText
  const setSearchInput = setSearchText
  const currentPage = pageNo

  const statusOptions = useMemo(() => {
    return Object.entries(staticData?.status || {}).map(([key, value]) => ({
      value: key,
      label: value,
    }))
  }, [staticData])

  const {
    dataList: recordsList,
    pagination: recordPagination,
    loading: recordLoading,
    fetchList: fetchRecords,
  } = useFetchList(attendanceRecordApi.list, {
    companyId: company,
    page: pageNo,
    pageSize: pageSize,
    filters: {
      date: selectedDate,
      search: searchText,
      location: selectedLocation,
      department: selectedDepartment,
      status: selectedStatus,
    },
    passAsObject: true,
    mapData: (res) => {
      if (res?.summary) {
        setSummaryData({
          total_records: res.summary.total_records || 0,
          present_count: res.summary.present_count || 0,
          late_count: res.summary.late_count || 0,
          half_day_count: res.summary.half_day_count || 0,
          on_leave_count: res.summary.on_leave_count || 0,
          holiday_count: res.summary.holiday_count || 0,
          exchanged_leave_count: res.summary.exchanged_leave_count || 0,
          absent_count: res.summary.absent_count || 0,
          status_breakdown: res.summary.status_breakdown || {},
          department_breakdown: res.summary.department_breakdown || {},
          location_breakdown: res.summary.location_breakdown || {},
          is_holiday: res.is_holiday || false,
          holiday_name: res.holiday_name || null,
          holiday_info: res.holiday_info || null,
          weekday: res.weekday || '',
          date: res.date || '',
          company: res.company || null,
        })
      }
      const paginatedData = res?.paginated_data || {}
      const results = paginatedData.results || []
      return results.map(record => ({
        ...record,
        employee_name: record.employee_name || 'Unknown Employee',
        employee_department: record.employee_department || 'Not Assigned',
        employee_company: record.employee_company || 'Not Assigned',
        employee_location: record.employee_location || 'Not Assigned',
        employee_designation: record.designation || record.employee_designation || 'Not Assigned',
      }))
    },
    mapPagination: (res, pageNum) => {
      const paginatedData = res?.paginated_data || {}
      return {
        currentPage: pageNum,
        totalPage: paginatedData.total_pages || 1,
        previousPage: pageNum > 1 ? pageNum - 1 : null,
        nextPage: pageNum < paginatedData.total_pages ? pageNum + 1 : null,
        totalRecords: paginatedData.count || 0,
      }
    },
    autoFetch: true,
  })

  // We set loadingStates.attendance based on recordLoading
  useEffect(() => {
    updateLoadingState('attendance', recordLoading)
  }, [recordLoading, updateLoadingState])

  const totalPages = recordPagination?.totalPage || 1
  const totalRecords = recordPagination?.totalRecords || 0
  const filteredAndSearchedRecords = recordsList
  const employeeData = recordsList || []

  // Options conversion with useOpt hook (mocked or set for dropdown options compatibility if needed elsewhere)
  const companyOptions = useOpt(companies, 'id', 'name')
  const locationOptions = []
  const departmentOptions = []

  // Modal States
  const [showSyncModal, setShowSyncModal] = useState(false)
  const [showEmployeeReportModal, setShowEmployeeReportModal] = useState(false)
  const [showCompanyExportModal, setShowCompanyExportModal] = useState(false)
  const [showCompanyReportModal, setShowCompanyReportModal] = useState(false)
  const [showNotesModal, setShowNotesModal] = useState(false)
  const [showMonthlyExportModal, setShowMonthlyExportModal] = useState(false)
  const [monthlyExportSubtype, setMonthlyExportSubtype] = useState('summarized') // 'summarized' or 'calendar'

  const [exportReportType, setExportReportType] = useState('monthly') // 'daily' or 'monthly'

  // Form States
  const [reportData, setReportData] = useState(null)
  const [companyReportData, setCompanyReportData] = useState(null)
  const [selectedNotesObj, setSelectedNotesObj] = useState({ notes: '', remarks: '' })

  // Alert State
  const [alert, setAlert] = useState({ show: false, message: '', type: '' })

  // Stats visibility state (hidden by default)
  const [showStats, setShowStats] = useState(false)

  // Summary States
  const [summaryData, setSummaryData] = useState({
    total_records: 0,
    present_count: 0,
    late_count: 0,
    half_day_count: 0,
    on_leave_count: 0,
    holiday_count: 0,
    exchanged_leave_count: 0,
    absent_count: 0,
    status_breakdown: {},
    department_breakdown: {},
    location_breakdown: {},
    is_holiday: false,
    holiday_name: null,
    holiday_info: null,
    weekday: '',
    date: '',
  })

  // Optimized alert function
  const showAlert = useCallback((message, type, duration = 4000) => {
    setAlert({ show: true, message, type })
    setTimeout(() => setAlert({ show: false, message: '', type: '' }), duration)
  }, [])

  // Only abort for attendance records (when filters change rapidly)
  const abortAttendanceRequest = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
    }
    abortControllerRef.current = new AbortController()
    return abortControllerRef.current
  }, [])

  // CHART.JS SAFE CHART WRAPPER
  const SafeChart = ({ chartConfig, type, height = 350 }) => {
    const chartRef = useRef(null)
    const [chartReady, setChartReady] = useState(false)
    const [hasError, setHasError] = useState(false)

    useEffect(() => {
      const timer = setTimeout(() => {
        try {
          if (!chartConfig || !chartConfig.data || !chartConfig.options) {
            throw new Error('Invalid chart configuration')
          }
          setChartReady(true)
          setHasError(false)
        } catch (error) {
          // console.error('Chart validation error:', error);
          setHasError(true)
          setChartReady(false)
        }
      }, 200)

      return () => clearTimeout(timer)
    }, [chartConfig])

    if (hasError) {
      return (
        <div className="d-flex align-items-center justify-content-center flex-column" style={{ height: `${height}px` }}>
          <IconifyIcon icon="solar:chart-broken" className="fs-48 text-muted mb-2" />
          <p className="text-muted mb-1">Chart Data Error</p>
          <small className="text-muted">Unable to display chart with current data</small>
        </div>
      )
    }

    if (!chartReady) {
      return (
        <div className="d-flex align-items-center justify-content-center" style={{ height: `${height}px` }}>
          <div className="text-center">
            <Spinner animation="border" variant="primary" size="sm" />
            <p className="mt-2 mb-0 text-muted">Preparing chart...</p>
          </div>
        </div>
      )
    }

    try {
      const ChartComponent = type === 'doughnut' ? Doughnut : type === 'bar' ? Bar : PolarArea

      return (
        <div style={{ width: '100%', height: `${height}px` }}>
          <ChartComponent
            ref={chartRef}
            data={chartConfig.data}
            options={{
              ...chartConfig.options,
              maintainAspectRatio: false,
              responsive: true,
            }}
            height={height}
          />
        </div>
      )
    } catch (error) {
      // console.error('Chart rendering error:', error);
      return (
        <div className="d-flex align-items-center justify-content-center flex-column" style={{ height: `${height}px` }}>
          <IconifyIcon icon="solar:chart-broken" className="fs-48 text-muted mb-2" />
          <p className="text-muted mb-1">Rendering Error</p>
          <small className="text-muted">{error.message}</small>
        </div>
      )
    }
  }

  // employee fetch removed: rely on attendance list API for employee display



  // Check if attendance is locked for the selected month
  const checkAttendanceLockStatus = useCallback(
    async (companyId, date) => {
      if (!companyId || !date) return

      try {
        const selectedDateObj = new Date(date).toISOString().split('T')[0]

        const params = new URLSearchParams({
          company_id: companyId,
          start_date: selectedDateObj,
          end_date: selectedDateObj,
        })

        const response = await fetch(`${API_BASE_URL}/api/service_attendance/attendance-records/check-lock-attendance/?${params}`, {
          headers: {
            Authorization: `Bearer ${API_TOKEN}`,
            'Content-Type': 'application/json',
          },
        })

        if (response.ok) {
          const data = await response.json()
          setIsAttendanceLocked(data.is_locked || false)
        }
      } catch (error) {
        console.error('Error checking lock status:', error)
        setIsAttendanceLocked(false)
      }
    },
    [API_BASE_URL, API_TOKEN],
  )



  // Handle lock/unlock attendance
  const handleLockUnlockAttendance = useCallback(async ({ startDate, endDate, action }) => {
    if (!uiPermissions.canLockUnlockAttendance) {
      showAlert('You do not have permission to lock/unlock attendance', 'warning')
      return
    }

    if (!selectedCompany) {
      showAlert('Please select company', 'warning')
      return
    }

    if (!startDate || !endDate) {
      showAlert('Please select both start and end date', 'warning')
      return
    }

    try {
      updateLoadingState('sync', true)

      const endpoint = action === 'lock' ? 'lock-attendance' : 'unlock-attendance'

      const response = await fetch(`${API_BASE_URL}/api/service_attendance/attendance-records/${endpoint}/`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${API_TOKEN}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          company_id: selectedCompany,
          start_date: startDate,
          end_date: endDate,
        }),
      })

      const data = await response.json()

      if (response.ok) {
        showAlert(`Successfully ${action === 'lock' ? 'locked' : 'unlocked'} ${data.success} attendance records`, 'success')
        setIsAttendanceLocked(action === 'lock')
        setShowLockModal(false)
        // Refresh attendance data
        fetchRecords()
      } else {
        throw new Error(data.error || `Failed to ${action} attendance`)
      }
    } catch (error) {
      console.error(`Error ${action}ing attendance:`, error)
      showAlert(error.message || `Failed to ${action} attendance`, 'danger')
    } finally {
      updateLoadingState('sync', false)
    }
  }, [
    uiPermissions.canLockUnlockAttendance,
    selectedCompany,
    API_BASE_URL,
    API_TOKEN,
    updateLoadingState,
    showAlert,
    fetchRecords,
  ])

  // Fetch locations for sync modal from utils API
  useEffect(() => {
    if (!showSyncModal || !selectedCompany || !API_TOKEN) {
      setSyncLocations([])
      return
    }

    const fetchSyncLocations = async () => {
      try {
        setLoadingSyncLocations(true)
        const response = await fetch(
          `${API_BASE_URL}/api/service_attendance/attendance-records/utils/?company_id=${selectedCompany}`,
          {
            headers: {
              Authorization: `Bearer ${API_TOKEN}`,
              'Content-Type': 'application/json',
            },
          }
        )
        if (response.ok) {
          const data = await response.json()
          if (data.locations) {
            setSyncLocations(data.locations)
          }
        }
      } catch (error) {
        console.error('Error fetching sync locations:', error)
      } finally {
        setLoadingSyncLocations(false)
      }
    }

    fetchSyncLocations()
  }, [showSyncModal, selectedCompany, API_BASE_URL, API_TOKEN])



  // Sync state changes with URL query parameters
  useEffect(() => {
    const updates = {
      date: selectedDate || '',
      company_id: selectedCompany,
      location_id: selectedLocation,
      department_id: selectedDepartment,
      status: selectedStatus,
      search: searchText,
      page: String(currentPage),
      page_size: String(pageSize),
    }

    const params = new URLSearchParams()
    Object.entries(updates).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        params.set(key, String(value))
      }
    })
    window.history.replaceState(null, '', `${pathname}?${params.toString()}`)
  }, [selectedDate, selectedCompany, selectedLocation, selectedDepartment, selectedStatus, searchText, currentPage, pageSize, pathname])

  // Check lock status when company or date changes
  useEffect(() => {
    if (selectedCompany && selectedDate && uiPermissions.canSync) {
      checkAttendanceLockStatus(selectedCompany, selectedDate)
    }
  }, [selectedCompany, selectedDate, uiPermissions.canSync, checkAttendanceLockStatus])

  const safeCompare = (value, compareWith) => {
    if (value === null || value === undefined) return false
    return value.toString() === compareWith.toString()
  }

  // Utility functions
  const formatTime = useCallback((datetimeString) => {
    if (!datetimeString || datetimeString === '--:--:--') return '--:--'
    try {
      const date = new Date(datetimeString)
      return date.toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      })
    } catch {
      return datetimeString
    }
  }, [])

  const formatTimeHours = useCallback((decimalHours) => {
    if (!decimalHours || decimalHours === 0) return '0 hours'

    const hours = Math.floor(decimalHours)
    const minutes = Math.round((decimalHours - hours) * 60)

    if (hours === 0) {
      return `${minutes} minutes`
    } else if (minutes === 0) {
      return `${hours} hour${hours > 1 ? 's' : ''}`
    } else {
      return `${hours} hour${hours > 1 ? 's' : ''} ${minutes} minutes`
    }
  }, [])



  // Optimized attendance statistics derived from summaryData
  const attendanceStats = useMemo(() => {
    const totalRecords = summaryData.total_records || 0
    const presentCount = summaryData.present_count || 0
    const absentCount = summaryData.absent_count || 0
    const lateCount = summaryData.late_count || 0
    const halfDayCount = summaryData.half_day_count || 0
    const totalAttendance = presentCount + lateCount + halfDayCount
    const attendancePercentage = totalRecords > 0 ? ((totalAttendance / totalRecords) * 100).toFixed(1) : '0'

    return { totalAttendance, presentCount, absentCount, lateCount, halfDayCount, attendancePercentage }
  }, [summaryData])

  // ✅ PERMISSIONS: Protected sync function
  const syncFromBiotime = useCallback(async ({ startDate, endDate, locationId }) => {
    if (!uiPermissions.canSync) {
      showAlert('You do not have permission to sync attendance data', 'warning')
      return
    }

    if (!selectedCompany || !startDate || !endDate) {
      showAlert('Please select start and end date', 'warning')
      return
    }

    try {
      updateLoadingState('sync', true)

      const requestBody = {
        company_id: selectedCompany,
        start_date: startDate,
        end_date: endDate,
        location_id: locationId || null,
      }

      const response = await fetch(`${API_BASE_URL}/api/service_attendance/attendance-records/sync-biotime/`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${API_TOKEN}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      })

      if (response.ok) {
        const data = await response.json()
        if (data.success) {
          showAlert(`${data.success}`, 'success')
          // Refresh attendance data
          fetchRecords()
        } else {
          showAlert(`Sync failed: ${data.error}`, 'danger')
        }
      } else {
        throw new Error('Sync request failed')
      }
    } catch (error) {
      showAlert('Failed to sync from biotime', 'danger')
    } finally {
      updateLoadingState('sync', false)
      setShowSyncModal(false)
    }
  }, [
    uiPermissions.canSync,
    selectedCompany,
    API_BASE_URL,
    API_TOKEN,
    updateLoadingState,
    showAlert,
    fetchRecords,
  ])

  const getWeekStartDate = useCallback((date) => {
    const d = new Date(date)
    const day = d.getDay()
    const diff = d.getDate() - day // Adjust to get Monday as start of week
    const weekStart = new Date(d.setDate(diff))
    return weekStart.toISOString().split('T')[0]
  }, [])

  // ✅ PERMISSIONS: Protected employee report functions
  const fetchEmployeeMonthlyReport = useCallback(
    async (employeeId, month) => {
      if (!uiPermissions.canReport) {
        showAlert('You do not have permission to generate reports', 'warning')
        return
      }

      if (!selectedCompany || !employeeId) {
        showAlert('Company and employee information required', 'warning')
        return
      }

      try {
        updateLoadingState('report', true)
        // console.log('Fetching employee MONTHLY report for:', employeeId, 'month:', month);

        const params = new URLSearchParams({
          employee_id: employeeId,
          month: month, // YYYY-MM format
          company_id: selectedCompany,
        })

        const response = await fetch(`${API_BASE_URL}/api/service_attendance/attendance-records/employee-monthly-report/?${params}`, {
          headers: {
            Authorization: `Bearer ${API_TOKEN}`,
            'Content-Type': 'application/json',
          },
        })

        if (!response.ok) {
          throw new Error(`Monthly report API call failed: ${response.status}`)
        }

        const data = await response.json()
        // console.log('Employee monthly report data received:', data);

        setReportData({
          ...data,
          report_type: 'monthly',
        })
      } catch (error) {
        // console.error('Error fetching employee monthly report:', error);
        showAlert('Failed to fetch employee monthly report: ' + error.message, 'danger')
      } finally {
        updateLoadingState('report', false)
      }
    },
    [uiPermissions.canReport, selectedCompany, API_BASE_URL, API_TOKEN, updateLoadingState, showAlert],
  )

  const fetchEmployeeDailyReport = useCallback(
    async (employeeId, date) => {
      if (!uiPermissions.canReport) {
        showAlert('You do not have permission to generate reports', 'warning')
        return
      }

      if (!selectedCompany || !employeeId || !date) {
        showAlert('Company, employee, and date information required', 'warning')
        return
      }

      try {
        updateLoadingState('report', true)
        // console.log('Fetching employee DAILY report for:', employeeId, 'date:', date);

        const params = new URLSearchParams({
          employee_id: employeeId,
          date: date,
          company_id: selectedCompany,
        })

        const response = await fetch(`${API_BASE_URL}/api/service_attendance/attendance-records/employee-daily-report/?${params}`, {
          headers: {
            Authorization: `Bearer ${API_TOKEN}`,
            'Content-Type': 'application/json',
          },
        })

        if (!response.ok) {
          throw new Error(`Daily report API call failed: ${response.status}`)
        }

        const data = await response.json()
        // console.log('Employee daily report data received:', data);

        setReportData({
          ...data,
          report_type: 'daily',
        })
      } catch (error) {
        // console.error('Error fetching employee daily report:', error);
        showAlert('Failed to fetch employee daily report: ' + error.message, 'danger')
      } finally {
        updateLoadingState('report', false)
      }
    },
    [uiPermissions.canReport, selectedCompany, API_BASE_URL, API_TOKEN, updateLoadingState, showAlert],
  )

  const fetchEmployeeWeeklyReport = useCallback(
    async (employeeId, date) => {
      if (!uiPermissions.canReport) {
        showAlert('You do not have permission to generate reports', 'warning')
        return
      }

      if (!selectedCompany || !employeeId || !date) {
        showAlert('Company, employee, and date information required', 'warning')
        return
      }

      try {
        updateLoadingState('report', true)
        // console.log('Fetching employee WEEKLY report for:', employeeId, 'date:', date);

        const params = new URLSearchParams({
          employee_id: employeeId,
          date: date,
          company_id: selectedCompany,
        })

        const response = await fetch(`${API_BASE_URL}/api/service_attendance/attendance-records/employee-weekly-report/?${params}`, {
          headers: {
            Authorization: `Bearer ${API_TOKEN}`,
            'Content-Type': 'application/json',
          },
        })

        if (!response.ok) {
          throw new Error(`Weekly report API call failed: ${response.status}`)
        }

        const data = await response.json()
        // console.log('Employee weekly report data received:', data);

        setReportData({
          ...data,
          report_type: 'weekly',
        })
      } catch (error) {
        // console.error('Error fetching employee weekly report:', error);
        showAlert('Failed to fetch employee weekly report: ' + error.message, 'danger')
      } finally {
        updateLoadingState('report', false)
      }
    },
    [uiPermissions.canReport, selectedCompany, API_BASE_URL, API_TOKEN, updateLoadingState, showAlert],
  )

  // ✅ PERMISSIONS: Protected company report function
  const fetchCompanyMonthlyReport = useCallback(async () => {
    if (!uiPermissions.canReport) {
      showAlert('You do not have permission to generate reports', 'warning')
      return
    }

    try {
      // console.log('=== Company Report Generation (With Filters) ===');
      updateLoadingState('report', true)

      // Use FILTERED records instead of all records
      const recordsForReport = filteredAndSearchedRecords

      if (!recordsForReport || !Array.isArray(recordsForReport) || recordsForReport.length === 0) {
        // console.log('No filtered records available for report');

        // Get filter names for display
        let companyName = 'Unknown Company'
        let locationName = 'All Locations'
        let departmentName = 'All Departments'

        // Safe lookups
        try {
          if (companies && selectedCompany) {
            const company = companies.find((c) => c?.id?.toString() === selectedCompany)
            if (company?.name) companyName = company.name
          }
          if (locations && selectedLocation) {
            const location = locations.find((l) => l?.id?.toString() === selectedLocation)
            if (location?.name) locationName = location.name
          }
          if (departments && selectedDepartment) {
            const department = departments.find((d) => d?.id?.toString() === selectedDepartment)
            if (department?.name) departmentName = department.name
          }
        } catch (e) {
          // console.warn('Error getting filter names:', e);
        }

        // Create a report showing current filters even with no data
        const fallbackReport = {
          company_info: {
            name: companyName,
            location: locationName,
            department: departmentName,
            month: new Date(selectedDate || new Date()).toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
            report_date: selectedDate || new Date().toISOString().split('T')[0],
            filters_applied: {
              company: selectedCompany ? companyName : 'All Companies',
              location: selectedLocation ? locationName : 'All Locations',
              department: selectedDepartment ? departmentName : 'All Departments',
              status: selectedStatus || 'All Status',
              search: searchText || 'No Search',
            },
          },
          summary: {
            total_employees: 0,
            present_count: 0,
            absent_count: 0,
            late_count: 0,
            on_leave_count: 0,
            half_day_count: 0,
            attendance_percentage: '0.0',
          },
          hourly_summary: {
            total_hours: '0.0',
            average_hours: '0.0',
            total_overtime: '0.0',
          },
        }

        setCompanyReportData(fallbackReport)
        return
      }

      // Get CURRENT filter names (not just selected company)
      let companyName = 'Unknown Company'
      let locationName = selectedLocation ? 'Unknown Location' : 'All Locations'
      let departmentName = selectedDepartment ? 'Unknown Department' : 'All Departments'

      try {
        if (companies && selectedCompany) {
          const company = companies.find((c) => c?.id?.toString() === selectedCompany)
          if (company?.name) companyName = company.name
        }
        if (locations && selectedLocation) {
          const location = locations.find((l) => l?.id?.toString() === selectedLocation)
          if (location?.name) locationName = location.name
        }
        if (departments && selectedDepartment) {
          const department = departments.find((d) => d?.id?.toString() === selectedDepartment)
          if (department?.name) departmentName = department.name
        }
      } catch (e) {
        // console.warn('Error getting filter names:', e);
      }

      // Calculate statistics from FILTERED records
      let presentCount = 0,
        absentCount = 0,
        lateCount = 0,
        onLeaveCount = 0,
        halfDayCount = 0
      let totalHours = 0,
        totalOvertime = 0

      // console.log('Processing', recordsForReport.length, 'FILTERED records...');
      recordsForReport.forEach((record, index) => {
        try {
          if (!record) return

          const status = record.status || ''
          switch (status.toLowerCase()) {
            case 'present':
              presentCount++
              break
            case 'absent':
              absentCount++
              break
            case 'late':
              lateCount++
              break
            case 'on leave':
              onLeaveCount++
              break
            case 'exchanged leave':
              presentCount++
              break
            case 'half day':
              halfDayCount++
              break
          }

          if (record.workhours != null) {
            const hours = parseFloat(record.workhours)
            if (!isNaN(hours)) totalHours += hours
          }

          if (record.overtime_hours != null) {
            const overtime = parseFloat(record.overtime_hours)
            if (!isNaN(overtime)) totalOvertime += overtime
          }
        } catch (e) {
          // console.warn(`Error processing record ${index}:`, e);
        }
      })

      const totalEmployees = recordsForReport.length
      const totalAttendance = presentCount + lateCount
      const attendancePercentage = totalEmployees > 0 ? ((totalAttendance / totalEmployees) * 100).toFixed(1) : '0.0'
      const averageHours = totalEmployees > 0 ? (totalHours / totalEmployees).toFixed(1) : '0.0'

      // Create the report with CURRENT FILTER context
      const companyStats = {
        company_info: {
          name: companyName,
          location: locationName,
          department: departmentName,
          month: new Date(selectedDate || new Date()).toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
          report_date: selectedDate || new Date().toISOString().split('T')[0],
          // Add filter context
          filters_applied: {
            company: selectedCompany ? companyName : 'All Companies',
            location: selectedLocation ? locationName : 'All Locations',
            department: selectedDepartment ? departmentName : 'All Departments',
            status: selectedStatus || 'All Status',
            search: searchText || 'No Search',
          },
        },
        summary: {
          total_employees: totalEmployees,
          present_count: presentCount,
          absent_count: absentCount,
          late_count: lateCount,
          on_leave_count: onLeaveCount,
          half_day_count: halfDayCount,
          attendance_percentage: attendancePercentage,
        },
        hourly_summary: {
          total_hours: totalHours.toFixed(1),
          average_hours: averageHours,
          total_overtime: totalOvertime.toFixed(1),
        },
      }

      // console.log('Filtered Company Report Generated:', companyStats);
      setCompanyReportData(companyStats)
    } catch (error) {
      // console.error('ERROR in filtered company report generation:', error);
      showAlert('Failed to fetch company report: ' + error.message, 'danger')
    } finally {
      updateLoadingState('report', false)
    }
  }, [
    uiPermissions.canReport,
    filteredAndSearchedRecords,
    selectedCompany,
    selectedLocation,
    selectedDepartment,
    selectedDate,
    selectedStatus,
    searchText,
    updateLoadingState,
    showAlert,
    companies,
    departments,
    locations,
  ])

  // Add these export functions after the existing ones

  // Employee PDF exports
  const exportEmployeePDF = useCallback(
    async (reportType, employeeId, date) => {
      if (!uiPermissions.canExport) {
        showAlert('You do not have permission to export reports', 'warning')
        return
      }

      try {
        updateLoadingState('export', true)
        const params = new URLSearchParams({
          employee_id: employeeId,
          date: date,
          company_id: selectedCompany,
        })

        const endpoint = `employee-${reportType}-pdf`
        const response = await fetch(`${API_BASE_URL}/api/service_attendance/attendance-records/${endpoint}/?${params}`, {
          headers: {
            Authorization: `Bearer ${API_TOKEN}`,
          },
        })

        if (response.ok) {
          const blob = await response.blob()
          const url = window.URL.createObjectURL(blob)
          const a = document.createElement('a')
          a.href = url

          // Try to get filename from response headers, fallback to generated name
          const contentDisposition = response.headers.get('content-disposition')
          let filename = `${reportType}_report_${employeeId}_${date}.pdf`

          if (contentDisposition) {
            const filenameMatch = contentDisposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/)
            if (filenameMatch && filenameMatch[1]) {
              filename = filenameMatch[1].replace(/['"]/g, '')
            }
          }

          a.download = filename
          document.body.appendChild(a)
          a.click()
          window.URL.revokeObjectURL(url)
          document.body.removeChild(a)
          showAlert(`${reportType.charAt(0).toUpperCase() + reportType.slice(1)} PDF report exported successfully`, 'success')
        } else {
          throw new Error('Export failed')
        }
      } catch (error) {
        console.error(`Error exporting ${reportType} PDF:`, error)
        showAlert(`Failed to export ${reportType} PDF report`, 'danger')
      } finally {
        updateLoadingState('export', false)
      }
    },
    [uiPermissions.canExport, selectedCompany, API_BASE_URL, API_TOKEN, updateLoadingState, showAlert],
  )

  // Employee Excel exports
  const exportEmployeeExcel = useCallback(
    async (reportType, employeeId, date) => {
      if (!uiPermissions.canExportExcel) {
        showAlert('You do not have permission to export Excel reports', 'warning')
        return
      }

      try {
        updateLoadingState('export', true)
        const params = new URLSearchParams({
          employee_id: employeeId,
          date: date,
          company_id: selectedCompany,
        })

        const endpoint = `employee-${reportType}-excel`
        const response = await fetch(`${API_BASE_URL}/api/service_attendance/attendance-records/${endpoint}/?${params}`, {
          headers: {
            Authorization: `Bearer ${API_TOKEN}`,
          },
        })

        if (response.ok) {
          const blob = await response.blob()
          const url = window.URL.createObjectURL(blob)
          const a = document.createElement('a')
          a.href = url

          // Try to get filename from response headers, fallback to generated name
          const contentDisposition = response.headers.get('content-disposition')
          let filename = `${reportType}_report_${employeeId}_${date}.xlsx`

          if (contentDisposition) {
            const filenameMatch = contentDisposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/)
            if (filenameMatch && filenameMatch[1]) {
              filename = filenameMatch[1].replace(/['"]/g, '')
            }
          }

          a.download = filename
          document.body.appendChild(a)
          a.click()
          window.URL.revokeObjectURL(url)
          document.body.removeChild(a)
          showAlert(`${reportType.charAt(0).toUpperCase() + reportType.slice(1)} Excel report exported successfully`, 'success')
        } else {
          throw new Error('Export failed')
        }
      } catch (error) {
        console.error(`Error exporting ${reportType} Excel:`, error)
        showAlert(`Failed to export ${reportType} Excel report`, 'danger')
      } finally {
        updateLoadingState('export', false)
      }
    },
    [uiPermissions.canExportExcel, selectedCompany, API_BASE_URL, API_TOKEN, updateLoadingState, showAlert],
  )

  // Company PDF export
  const exportCompanyPDF = useCallback(async (reportTypeOverride = null) => {
    const reportType = reportTypeOverride || exportReportType
    if (!uiPermissions.canExport) {
      showAlert('You do not have permission to export PDF reports', 'warning')
      return
    }

    try {
      updateLoadingState('export', true)
      const params = new URLSearchParams({
        date: selectedDate,
        company_id: selectedCompany,
      })

      if (selectedLocation) params.append('location_id', selectedLocation)
      if (selectedDepartment) params.append('department_id', selectedDepartment)
      if (selectedStatus) params.append('status', selectedStatus)

      const endpoint = reportType === 'daily' ? 'company-daily-pdf' : 'company-monthly-pdf'
      const response = await fetch(`${API_BASE_URL}/api/service_attendance/attendance-records/${endpoint}/?${params}`, {
        headers: {
          Authorization: `Bearer ${API_TOKEN}`,
        },
      })

      if (response.ok) {
        const blob = await response.blob()
        const url = window.URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url

        // Try to get filename from response headers, fallback to generated name
        const contentDisposition = response.headers.get('content-disposition')
        let filename = `${reportType}_company_report_${selectedDate}.pdf`

        if (contentDisposition) {
          const filenameMatch = contentDisposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/)
          if (filenameMatch && filenameMatch[1]) {
            filename = filenameMatch[1].replace(/['"]/g, '')
          }
        }

        a.download = filename
        document.body.appendChild(a)
        a.click()
        window.URL.revokeObjectURL(url)
        document.body.removeChild(a)
        showAlert(`${exportReportType === 'daily' ? 'Daily' : 'Monthly'} company PDF report exported successfully`, 'success')
      } else {
        throw new Error('Export failed')
      }
    } catch (error) {
      console.error(`Error exporting ${exportReportType} company PDF:`, error)
      showAlert(`Failed to export ${exportReportType} company PDF report`, 'danger')
    } finally {
      updateLoadingState('export', false)
      setShowCompanyExportModal(false)
    }
  }, [
    uiPermissions.canExport,
    exportReportType,
    selectedDate,
    selectedCompany,
    selectedLocation,
    selectedDepartment,
    selectedStatus,
    API_BASE_URL,
    API_TOKEN,
    updateLoadingState,
    showAlert,
  ])

  // Monthly Summarized / Calendar export
  const exportCompanyMonthlySubtype = useCallback(async (formatOverride = null, subtypeOverride = null) => {
    const format = formatOverride || selectedExportFormat
    const subtype = subtypeOverride || monthlyExportSubtype
    const isPDF = format === 'pdf'
    if (isPDF && !uiPermissions.canExport) {
      showAlert('You do not have permission to export PDF reports', 'warning')
      return
    }
    if (!isPDF && !uiPermissions.canExportExcel) {
      showAlert('You do not have permission to export Excel reports', 'warning')
      return
    }

    try {
      updateLoadingState('export', true)
      const params = new URLSearchParams({
        date: selectedDate,
        company_id: selectedCompany,
      })

      if (selectedLocation) params.append('location_id', selectedLocation)
      if (selectedDepartment) params.append('department_id', selectedDepartment)
      if (selectedStatus) params.append('status', selectedStatus)

      const endpointBase = subtype === 'summarized' ? 'company-monthly-summary' : 'company-monthly-calendar'
      const endpoint = `${endpointBase}-${isPDF ? 'pdf' : 'excel'}`

      const response = await fetch(`${API_BASE_URL}/api/service_attendance/attendance-records/${endpoint}/?${params}`, {
        headers: { Authorization: `Bearer ${API_TOKEN}` },
      })

      if (response.status === 202) {
        const data = await response.json()
        showAlert(data.detail || 'File is being processed. You will be notified when it is completed.', 'info', 8000)
      } else if (response.ok) {
        const blob = await response.blob()
        const url = window.URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url

        const contentDisposition = response.headers.get('content-disposition')
        const ext = isPDF ? 'pdf' : 'xlsx'
        let filename = `monthly_${monthlyExportSubtype}_report_${selectedDate}.${ext}`

        if (contentDisposition) {
          const match = contentDisposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/)
          if (match && match[1]) filename = match[1].replace(/['"]/g, '')
        }

        a.download = filename
        document.body.appendChild(a)
        a.click()
        window.URL.revokeObjectURL(url)
        document.body.removeChild(a)
        showAlert(`Monthly ${monthlyExportSubtype} ${isPDF ? 'PDF' : 'Excel'} report exported successfully`, 'success')
      } else {
        throw new Error('Export failed')
      }
    } catch (error) {
      console.error(`Error exporting monthly ${monthlyExportSubtype}:`, error)
      showAlert(`Failed to export monthly ${monthlyExportSubtype} report`, 'danger')
    } finally {
      updateLoadingState('export', false)
      setShowMonthlyExportModal(false)
    }
  }, [
    selectedExportFormat,
    monthlyExportSubtype,
    uiPermissions.canExport,
    uiPermissions.canExportExcel,
    selectedDate,
    selectedCompany,
    selectedLocation,
    selectedDepartment,
    selectedStatus,
    API_BASE_URL,
    API_TOKEN,
    updateLoadingState,
    showAlert,
  ])

  // Custom range exports
  const exportCustomRange = useCallback(
    async (type, format, startDate, endDate, employeeId = null) => {
      const canExport = format === 'pdf' ? uiPermissions.canExport : uiPermissions.canExportExcel

      if (!canExport) {
        showAlert(`You do not have permission to export ${format.toUpperCase()} reports`, 'warning')
        return
      }

      try {
        updateLoadingState('export', true)
        const params = new URLSearchParams({
          start_date: startDate,
          end_date: endDate,
          company_id: selectedCompany,
        })

        if (employeeId) params.append('employee_id', employeeId)
        if (selectedLocation) params.append('location_id', selectedLocation)
        if (selectedDepartment) params.append('department_id', selectedDepartment)
        if (selectedStatus) params.append('status', selectedStatus)

        const endpoint = `${type}-custom-range-${format}`
        const response = await fetch(`${API_BASE_URL}/api/service_attendance/attendance-records/${endpoint}/?${params}`, {
          headers: {
            Authorization: `Bearer ${API_TOKEN}`,
          },
        })

        if (response.ok) {
          const blob = await response.blob()
          const url = window.URL.createObjectURL(blob)
          const a = document.createElement('a')
          a.href = url

          // Try to get filename from response headers, fallback to generated name
          const contentDisposition = response.headers.get('content-disposition')
          const extension = format === 'pdf' ? 'pdf' : 'xlsx'
          let filename = `${type}_custom_range_${startDate}_to_${endDate}.${extension}`

          if (contentDisposition) {
            const filenameMatch = contentDisposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/)
            if (filenameMatch && filenameMatch[1]) {
              filename = filenameMatch[1].replace(/['"]/g, '')
            }
          }

          a.download = filename
          document.body.appendChild(a)
          a.click()
          window.URL.revokeObjectURL(url)
          document.body.removeChild(a)
          showAlert(`Custom range ${format.toUpperCase()} report exported successfully`, 'success')
        } else {
          throw new Error('Export failed')
        }
      } catch (error) {
        console.error(`Error exporting custom range ${format}:`, error)
        showAlert(`Failed to export custom range ${format.toUpperCase()} report`, 'danger')
      } finally {
        updateLoadingState('export', false)
        setShowCustomRangeModal(false)
      }
    },
    [
      uiPermissions.canExport,
      uiPermissions.canExportExcel,
      selectedCompany,
      selectedLocation,
      selectedDepartment,
      selectedStatus,
      API_BASE_URL,
      API_TOKEN,
      updateLoadingState,
      showAlert,
    ],
  )

  // ✅ PERMISSIONS: Updated export function to handle both daily and monthly reports
  const exportCompanyReport = useCallback(async (formatOverride = null, reportTypeOverride = null) => {
    const format = formatOverride || selectedExportFormat
    const reportType = reportTypeOverride || exportReportType
    // Call the appropriate function based on selected format
    if (format === 'pdf') {
      return exportCompanyPDF(reportType)
    } else {
      // Keep existing Excel export logic
      if (!uiPermissions.canExportExcel) {
        showAlert('You do not have permission to export Excel reports', 'warning')
        return
      }

      try {
        updateLoadingState('export', true)
        const params = new URLSearchParams({
          date: selectedDate,
          company_id: selectedCompany,
        })

        if (selectedLocation) params.append('location_id', selectedLocation)
        if (selectedDepartment) params.append('department_id', selectedDepartment)
        if (selectedStatus) params.append('status', selectedStatus)
        if (searchText.trim()) params.append('search', searchText.trim())

        const endpoint = reportType === 'daily' ? 'company-daily-excel' : 'company-monthly-excel'

        const response = await fetch(`${API_BASE_URL}/api/service_attendance/attendance-records/${endpoint}/?${params}`, {
          headers: {
            Authorization: `Bearer ${API_TOKEN}`,
          },
        })

        if (response.ok) {
          const blob = await response.blob()
          const url = window.URL.createObjectURL(blob)
          const a = document.createElement('a')
          a.href = url

          // Try to get filename from response headers, fallback to generated name
          const contentDisposition = response.headers.get('content-disposition')
          let filename = `${exportReportType}_report_${selectedDate}`
          if (selectedLocation) {
            const locationName = locations.find((l) => l?.id?.toString() === selectedLocation)?.name || 'location'
            filename += `_${locationName.replace(/[^a-zA-Z0-9]/g, '_')}`
          }
          if (selectedDepartment) {
            const deptName = departments.find((d) => d?.id?.toString() === selectedDepartment)?.name || 'dept'
            filename += `_${deptName.replace(/[^a-zA-Z0-9]/g, '_')}`
          }
          filename += '.xlsx'

          if (contentDisposition) {
            const filenameMatch = contentDisposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/)
            if (filenameMatch && filenameMatch[1]) {
              filename = filenameMatch[1].replace(/['"]/g, '')
            }
          }

          a.download = filename
          document.body.appendChild(a)
          a.click()
          window.URL.revokeObjectURL(url)
          document.body.removeChild(a)
          showAlert(`${exportReportType === 'daily' ? 'Daily' : 'Monthly'} company Excel report exported successfully`, 'success')
        } else {
          throw new Error('Export failed')
        }
      } catch (error) {
        console.error(`Error exporting ${exportReportType} company Excel:`, error)
        showAlert(`Failed to export ${exportReportType} company Excel report`, 'danger')
      } finally {
        updateLoadingState('export', false)
        setShowCompanyExportModal(false)
      }
    }
  }, [
    selectedExportFormat,
    exportCompanyPDF,
    uiPermissions.canExportExcel,
    selectedDate,
    selectedCompany,
    selectedLocation,
    selectedDepartment,
    selectedStatus,
    searchText,
    locations,
    departments,
    API_BASE_URL,
    API_TOKEN,
    updateLoadingState,
    showAlert,
    exportReportType,
  ])

  const getStatusColor = useCallback((status) => {
    if (!status) return 'light'
    const colors = {
      present: 'success',
      absent: 'danger',
      late: 'warning',
      'half day': 'info',
      'on leave': 'secondary',
      'exchanged leave': 'primary',
      holiday: 'primary',
      weekend: 'dark',
      no_record: 'light',
    }
    return colors[status.toLowerCase()] || 'light'
  }, [])

  // ✅ PERMISSIONS: Protected event handlers
  const handleEmployeeReport = useCallback(
    (employeeId, reportTypeOverride = null) => {
      if (!uiPermissions.canReport) {
        showAlert('You do not have permission to generate reports', 'warning')
        return
      }

      const currentReportType = reportTypeOverride || 'daily' // Default to daily

      // console.log('Opening employee report for:', employeeId, 'type:', currentReportType, 'date:', selectedDate);

      if (currentReportType === 'monthly') {
        // For monthly report, extract YYYY-MM from selectedDate
        const month = selectedDate.slice(0, 7) // Extract YYYY-MM
        fetchEmployeeMonthlyReport(employeeId, month)
      } else if (currentReportType === 'weekly') {
        // For weekly report, use the exact selectedDate as the week start
        fetchEmployeeWeeklyReport(employeeId, selectedDate)
      } else {
        // For daily report, use the exact selectedDate
        fetchEmployeeDailyReport(employeeId, selectedDate)
      }

      setShowEmployeeReportModal(true)
    },
    [uiPermissions.canReport, selectedDate, fetchEmployeeMonthlyReport, fetchEmployeeWeeklyReport, fetchEmployeeDailyReport, showAlert],
  )

  const handleCompanyReport = useCallback(() => {
    if (!uiPermissions.canReport) {
      showAlert('You do not have permission to generate reports', 'warning')
      return
    }

    try {
      // console.log('=== Company Report Debug ===');
      // console.log('Selected Company:', selectedCompany);
      // console.log('Selected Date:', selectedDate);
      // console.log('Employee Data Length:', employeeData?.length || 0);
      // console.log('Raw Attendance Records:', rawAttendanceRecords?.length || 0);
      // console.log('Filtered Records Length:', filteredAndSearchedRecords?.length || 0);
      // console.log('Companies Array:', companies?.length || 0);
      // console.log('Locations Array:', locations?.length || 0);
      // console.log('Departments Array:', departments?.length || 0);
      // console.log('============================');

      // More permissive validation - allow report even with no records
      if (!selectedCompany || selectedCompany === '' || !selectedDate || selectedDate === '') {
        showAlert('Please select a company and date', 'warning')
        return
      }

      // Employee list fetch removed; rely on attendance API for list rendering and reports

      // Generate report even if no attendance records (will show zeros)
      // console.log('Generating company report...');
      fetchCompanyMonthlyReport()
      setShowCompanyReportModal(true)
    } catch (error) {
      // console.error('Error in handleCompanyReport:', error);
      showAlert('Error opening company report: ' + (error.message || 'Unknown error'), 'danger')
    }
  }, [uiPermissions.canReport, selectedCompany, selectedDate, fetchCompanyMonthlyReport, showAlert])

  const handleNotesView = useCallback((notes, remarks) => {
    setSelectedNotesObj({ notes: notes || '', remarks: remarks || '' })
    setShowNotesModal(true)
  }, [])

  // ✅ PERMISSIONS: Protected sync modal handler
  const handleSyncClick = useCallback(() => {
    if (!uiPermissions.canSync) {
      showAlert('You do not have permission to sync attendance data', 'warning')
      return
    }
    setShowSyncModal(true)
  }, [uiPermissions.canSync, showAlert])

  // ✅ PERMISSIONS: Protected export modal handler
  const handleExportClick = useCallback(() => {
    if (!uiPermissions.canExport) {
      showAlert('You do not have permission to export reports', 'warning')
      return
    }
    setShowCompanyExportModal(true)
  }, [uiPermissions.canExport, showAlert])



  // ENHANCED CHART.JS CONFIGURATIONS

  // Better Attendance Distribution Chart
  const getAttendanceDistributionChart = useCallback((data) => {
    try {
      const summaryData = data && typeof data === 'object' && data.summary ? data.summary : {}

      const presentCount = sanitizeChartValue(summaryData.present_count)
      const lateCount = sanitizeChartValue(summaryData.late_count)
      const absentCount = sanitizeChartValue(summaryData.absent_count)
      const halfDayCount = sanitizeChartValue(summaryData.half_day_count)
      const onLeaveCount = sanitizeChartValue(summaryData.on_leave_count)

      const totalCount = presentCount + lateCount + absentCount + halfDayCount + onLeaveCount
      if (totalCount === 0) {
        return {
          data: {
            labels: ['No Data Available'],
            datasets: [
              {
                data: [1],
                backgroundColor: ['#e9ecef'],
                borderColor: ['#dee2e6'],
                borderWidth: 2,
              },
            ],
          },
          options: {
            plugins: {
              legend: { display: false },
              tooltip: {
                callbacks: {
                  label: () => 'No attendance data available',
                },
              },
            },
          },
        }
      }

      const chartData = []
      const labels = []
      const colors = []
      const borderColors = []

      if (presentCount > 0) {
        chartData.push(presentCount)
        labels.push('Present')
        colors.push('#28a745')
        borderColors.push('#1e7e34')
      }
      if (lateCount > 0) {
        chartData.push(lateCount)
        labels.push('Late')
        colors.push('#ffc107')
        borderColors.push('#e0a800')
      }
      if (absentCount > 0) {
        chartData.push(absentCount)
        labels.push('Absent')
        colors.push('#dc3545')
        borderColors.push('#c82333')
      }
      if (halfDayCount > 0) {
        chartData.push(halfDayCount)
        labels.push('Half Day')
        colors.push('#17a2b8')
        borderColors.push('#138496')
      }
      if (onLeaveCount > 0) {
        chartData.push(onLeaveCount)
        labels.push('On Leave')
        colors.push('#6c757d')
        borderColors.push('#5a6268')
      }

      return {
        data: {
          labels: labels,
          datasets: [
            {
              data: chartData,
              backgroundColor: colors,
              borderColor: borderColors,
              borderWidth: 3,
              hoverOffset: 8,
              hoverBorderWidth: 4,
            },
          ],
        },
        options: {
          plugins: {
            legend: {
              position: 'bottom',
              labels: {
                padding: 25,
                usePointStyle: true,
                font: {
                  size: 13,
                  weight: 'bold',
                },
                generateLabels: function (chart) {
                  const data = chart.data
                  return data.labels.map((label, i) => {
                    const value = data.datasets[0].data[i]
                    const total = data.datasets[0].data.reduce((a, b) => a + b, 0)
                    const percentage = (value / total) * 100
                    return {
                      text: `${label}: ${value} (${percentage.toFixed(1)}%)`,
                      fillStyle: data.datasets[0].backgroundColor[i],
                      strokeStyle: data.datasets[0].borderColor[i],
                      lineWidth: 2,
                      hidden: false,
                      index: i,
                    }
                  })
                },
              },
            },
            tooltip: {
              backgroundColor: 'rgba(0,0,0,0.8)',
              titleColor: '#fff',
              bodyColor: '#fff',
              borderColor: '#fff',
              borderWidth: 1,
              callbacks: {
                label: function (context) {
                  const label = context.label || ''
                  const value = context.parsed
                  const total = context.dataset.data.reduce((a, b) => a + b, 0)
                  const percentage = (value / total) * 100
                  return `${label}: ${value.toFixed(0)} employee${value !== 1 ? 's' : ''} (${percentage.toFixed(1)}%)`
                },
              },
            },
          },
          cutout: '65%',
          animation: {
            animateScale: true,
            animateRotate: true,
            duration: 1200,
          },
          elements: {
            arc: {
              borderJoinStyle: 'round',
            },
          },
        },
      }
    } catch (error) {
      // console.error('Attendance distribution chart error:', error);
      return {
        data: {
          labels: ['Error'],
          datasets: [
            {
              data: [1],
              backgroundColor: ['#dc3545'],
            },
          ],
        },
        options: {
          plugins: { legend: { display: false } },
        },
      }
    }
  }, [])

  const handleEmployeeAction = useCallback(
    (employeeId) => {
      if (!uiPermissions.canReport) {
        showAlert('You do not have permission to generate reports', 'warning')
        return
      }
      // console.log('Opening report selection for employee:', employeeId);
      setSelectedEmployeeForReport(employeeId)
      setShowReportSelectionModal(true)
    },
    [uiPermissions.canReport, showAlert],
  )

  // Handler to fetch selected report type
  const handleReportTypeSelection = useCallback(
    (reportType) => {
      // console.log('Selected report type:', reportType, 'for employee:', selectedEmployeeForReport);

      if (!selectedEmployeeForReport) {
        showAlert('No employee selected', 'warning')
        return
      }

      // Close selection modal
      setShowReportSelectionModal(false)

      if (reportType === 'custom_range') {
        // Open custom range modal with employee pre-selected
        setCustomRangeType('employee')
        setSelectedExportFormat('pdf') // Default to PDF
        setShowCustomRangeModal(true)
        return
      }

      // Fetch the appropriate report for other types
      if (reportType === 'daily') {
        fetchEmployeeDailyReport(selectedEmployeeForReport, selectedDate)
      } else if (reportType === 'weekly') {
        fetchEmployeeWeeklyReport(selectedEmployeeForReport, selectedDate)
      } else if (reportType === 'monthly') {
        const month = selectedDate.slice(0, 7) // Extract YYYY-MM
        fetchEmployeeMonthlyReport(selectedEmployeeForReport, month)
      }

      // Open report modal
      setShowEmployeeReportModal(true)
    },
    [selectedEmployeeForReport, selectedDate, fetchEmployeeDailyReport, fetchEmployeeWeeklyReport, fetchEmployeeMonthlyReport, showAlert],
  )

  const getEmployeeAttendanceChart = useCallback((data) => {
    try {
      // console.log('Generating employee attendance chart with data:', data);

      if (!data || !data.summary) {
        return {
          data: {
            labels: ['Present', 'Late', 'Absent'],
            datasets: [
              {
                label: 'Days',
                data: [0, 0, 0],
                backgroundColor: ['#28a745', '#ffc107', '#dc3545'],
              },
            ],
          },
          options: {
            plugins: { legend: { display: false } },
            scales: { y: { beginAtZero: true } },
          },
        }
      }

      const summary = data.summary
      const presentDays = sanitizeChartValue(summary.present_days)
      const lateDays = sanitizeChartValue(summary.late_days)
      const absentDays = sanitizeChartValue(summary.absent_days)

      // console.log('Chart values:', { presentDays, lateDays, absentDays });

      return {
        data: {
          labels: ['Present Days', 'Late Days', 'Absent Days'],
          datasets: [
            {
              label: 'Days',
              data: [presentDays, lateDays, absentDays],
              backgroundColor: ['rgba(40, 167, 69, 0.8)', 'rgba(255, 193, 7, 0.8)', 'rgba(220, 53, 69, 0.8)'],
              borderColor: ['#28a745', '#ffc107', '#dc3545'],
              borderWidth: 2,
              borderRadius: 8,
              borderSkipped: false,
            },
          ],
        },
        options: {
          plugins: {
            legend: { display: false },
            tooltip: {
              callbacks: {
                label: function (context) {
                  const value = context.parsed.y
                  return `${context.label}: ${value.toFixed(0)} day${value !== 1 ? 's' : ''}`
                },
              },
            },
          },
          scales: {
            y: {
              beginAtZero: true,
              ticks: {
                stepSize: 1,
                callback: function (value) {
                  return Number.isInteger(value) ? value.toFixed(0) : ''
                },
              },
              title: {
                display: true,
                text: 'Number of Days',
                font: { size: 14, weight: 'bold' },
              },
            },
            x: {
              ticks: { font: { size: 12 } },
            },
          },
          animation: {
            duration: 1000,
            easing: 'easeInOutQuart',
          },
        },
      }
    } catch (error) {
      // console.error('Employee bar chart error:', error);
      return {
        data: {
          labels: ['Present', 'Late', 'Absent'],
          datasets: [
            {
              label: 'Days',
              data: [0, 0, 0],
              backgroundColor: ['#28a745', '#ffc107', '#dc3545'],
            },
          ],
        },
        options: {
          plugins: { legend: { display: false } },
          scales: { y: { beginAtZero: true } },
        },
      }
    }
  }, [])

  // Enhanced Productivity Chart
  const getProductivityChart = useCallback((data) => {
    try {
      // console.log('Generating productivity chart with data:', data);

      const hourlyData = data && typeof data === 'object' && data.hourly_summary ? data.hourly_summary : {}
      const summaryData = data && typeof data === 'object' && data.summary ? data.summary : {}

      // Basic values - sanitized with 2 decimal places
      const totalHours = sanitizeChartValue(hourlyData.total_hours)
      const averageHours = sanitizeChartValue(hourlyData.average_hours)
      const totalEmployees = sanitizeChartValue(summaryData.total_employees)
      const presentCount = sanitizeChartValue(summaryData.present_count)
      const lateCount = sanitizeChartValue(summaryData.late_count)

      // 1. ATTENDANCE RATE - formatted to 2 decimal places
      const attendancePercentage = totalEmployees > 0 ? sanitizePercentage(((presentCount + lateCount) / totalEmployees) * 100) : 0

      // 2. PRODUCTIVITY (How close to full working hours) - formatted to 2 decimal places
      const productivityPercentage = averageHours > 0 ? sanitizePercentage((averageHours / 8) * 100) : 0

      // 3. EFFICIENCY (How well present employees utilized their time) - formatted to 2 decimal places
      const presentEmployees = presentCount + lateCount
      const efficiencyPercentage = presentEmployees > 0 ? sanitizePercentage((totalHours / (presentEmployees * 8)) * 100) : 0

      // console.log('Productivity metrics calculated:', {
      //     attendancePercentage: `${attendancePercentage}% (${presentCount + lateCount}/${totalEmployees} employees present)`,
      //         productivityPercentage: `${productivityPercentage}% (${averageHours}h average vs 8h standard)`,
      //             efficiencyPercentage: `${efficiencyPercentage}% (${totalHours}h total / ${presentEmployees * 8}h expected)`
      // });

      return {
        data: {
          labels: [
            `Attendance Rate (${(presentCount + lateCount).toFixed(0)}/${totalEmployees.toFixed(0)})`,
            `Productivity (${averageHours.toFixed(2)}h avg)`,
            `Efficiency (${totalHours.toFixed(2)}h total)`,
          ],
          datasets: [
            {
              data: [attendancePercentage, productivityPercentage, efficiencyPercentage],
              backgroundColor: [
                'rgba(26, 183, 234, 0.7)', // Attendance - Blue
                'rgba(0, 132, 255, 0.7)', // Productivity - Dark Blue
                'rgba(57, 83, 158, 0.7)', // Efficiency - Navy
              ],
              borderColor: ['#1ab7ea', '#0084ff', '#39539E'],
              borderWidth: 2,
            },
          ],
        },
        options: {
          plugins: {
            legend: {
              position: 'right',
              labels: {
                padding: 20,
                usePointStyle: true,
                font: { size: 12 },
                generateLabels: function (chart) {
                  const data = chart.data
                  if (data.labels.length && data.datasets.length) {
                    return data.labels.map((label, i) => {
                      const value = data.datasets[0].data[i]
                      return {
                        text: `${label}: ${value.toFixed(2)}%`,
                        fillStyle: data.datasets[0].backgroundColor[i],
                        strokeStyle: data.datasets[0].borderColor[i],
                        lineWidth: data.datasets[0].borderWidth,
                        hidden: false,
                        index: i,
                      }
                    })
                  }
                  return []
                },
              },
            },
            tooltip: {
              callbacks: {
                label: function (context) {
                  const label = context.label || ''
                  const value = context.parsed.r || 0

                  // Custom tooltips with explanations - formatted to 2 decimal places
                  let explanation = ''
                  if (label.includes('Attendance')) {
                    explanation = `\nEmployees present: ${(presentCount + lateCount).toFixed(0)} out of ${totalEmployees.toFixed(0)}`
                  } else if (label.includes('Productivity')) {
                    explanation = `\nAverage: ${averageHours.toFixed(2)}h vs 8.00h standard`
                  } else if (label.includes('Efficiency')) {
                    explanation = `\nTotal: ${totalHours.toFixed(2)}h worked by ${presentEmployees.toFixed(0)} employees`
                  }

                  return `${label}: ${value.toFixed(2)}%${explanation}`
                },
              },
            },
          },
          scales: {
            r: {
              beginAtZero: true,
              max: 100,
              ticks: {
                stepSize: 20,
                callback: function (value) {
                  return value.toFixed(2) + '%'
                },
              },
            },
          },
          animation: {
            animateScale: true,
            animateRotate: true,
          },
        },
      }
    } catch (error) {
      // console.error('Productivity polar chart error:', error);
      return {
        data: {
          labels: ['Attendance', 'Productivity', 'Efficiency'],
          datasets: [
            {
              data: [0, 0, 0],
              backgroundColor: ['#1ab7ea', '#0084ff', '#39539E'],
            },
          ],
        },
        options: {
          plugins: { legend: { display: false } },
          scales: { r: { beginAtZero: true, max: 100 } },
        },
      }
    }
  }, [])

  const { columns, actions } = useAttendanceRecordTableConfig({
    formatTime,
    formatTimeHours,
    getStatusColor,
    handleNotesView,
    uiPermissions,
    loadingStates,
    handleEmployeeAction,
    currentPage,
    pageSize,
  })

  const headerActions = useMemo(() => {
    return (
      <div className="d-flex gap-2 align-items-center flex-wrap">
        {/* Lock/Unlock Button */}
        {uiPermissions.canLockUnlockAttendance && (
          <Button
            variant={isAttendanceLocked ? 'outline-warning' : 'outline-danger'}
            size="sm"
            onClick={() => {
              const action = isAttendanceLocked ? 'unlock' : 'lock'
              setLockAction(action)
              setShowLockModal(true)
            }}
            disabled={!selectedCompany || !selectedDate || loadingStates.sync}
          >
            <IconifyIcon icon={isAttendanceLocked ? 'solar:lock-unlocked-broken' : 'solar:lock-broken'} className="me-1" />
            {isAttendanceLocked ? 'Unlock' : 'Lock'} Attendance
          </Button>
        )}

        {/* Sync BioTime Button */}
        {uiPermissions.canSync && (
          <Button
            variant="outline-info"
            size="sm"
            onClick={handleSyncClick}
            disabled={!selectedCompany || !selectedDate || loadingStates.sync}
          >
            {loadingStates.sync ? (
              <Spinner animation="border" size="sm" className="me-1" />
            ) : (
              <IconifyIcon icon="solar:refresh-broken" className="me-1" />
            )}
            Sync BioTime
          </Button>
        )}

        {/* Company Statistics Button */}
        {uiPermissions.canReport && (
          <Button
            variant="outline-primary"
            size="sm"
            onClick={handleCompanyReport}
            disabled={!selectedCompany || !selectedDate || loadingStates.report}
          >
            {loadingStates.report ? (
              <Spinner animation="border" size="sm" className="me-1" />
            ) : (
              <IconifyIcon icon="solar:chart-2-broken" className="me-1" />
            )}
            Company Statistics
          </Button>
        )}

        {/* Export Reports Dropdown */}
        {(uiPermissions.canExport || uiPermissions.canExportExcel) && (
          <Dropdown>
            <Dropdown.Toggle variant="outline-primary" size="sm" disabled={!selectedCompany || !selectedDate || loadingStates.export}>
              {loadingStates.export ? (
                <Spinner animation="border" size="sm" className="me-1" />
              ) : (
                <IconifyIcon icon="solar:download-broken" className="me-1" />
              )}
              Export Reports
            </Dropdown.Toggle>
            <Dropdown.Menu>
              <Dropdown.Header>Daily Reports</Dropdown.Header>
              <Dropdown.Item
                onClick={() => {
                  setExportReportType('daily')
                  const defaultFormat = uiPermissions.canExport ? 'pdf' : uiPermissions.canExportExcel ? 'excel' : 'pdf'
                  setSelectedExportFormat(defaultFormat)
                  handleExportClick()
                }}
                disabled={loadingStates.export}
              >
                <IconifyIcon icon="solar:file-text-broken" className="me-2" />
                Company Daily Report
              </Dropdown.Item>

              <Dropdown.Divider />
              <Dropdown.Header>Monthly Reports</Dropdown.Header>
              <Dropdown.Item
                onClick={() => {
                  setMonthlyExportSubtype('summarized')
                  setSelectedExportFormat('pdf')
                  setShowMonthlyExportModal(true)
                }}
                disabled={loadingStates.export}
              >
                <IconifyIcon icon="solar:document-text-broken" className="me-2" />
                Monthly Report - Summarized
              </Dropdown.Item>
              <Dropdown.Item
                onClick={() => {
                  setMonthlyExportSubtype('calendar')
                  setSelectedExportFormat('pdf')
                  setShowMonthlyExportModal(true)
                }}
                disabled={loadingStates.export}
              >
                <IconifyIcon icon="solar:calendar-broken" className="me-2" />
                Monthly Report - Calendar
              </Dropdown.Item>

              <Dropdown.Divider />
              <Dropdown.Item
                onClick={() => {
                  setCustomRangeType('company')
                  setShowCustomRangeModal(true)
                }}
                disabled={loadingStates.export}
              >
                <IconifyIcon icon="solar:calendar-search-broken" className="me-2" />
                Custom Range Export
              </Dropdown.Item>
            </Dropdown.Menu>
          </Dropdown>
        )}
      </div>
    )
  }, [
    uiPermissions,
    isAttendanceLocked,
    selectedCompany,
    selectedDate,
    loadingStates.sync,
    loadingStates.report,
    loadingStates.export,
    handleSyncClick,
    handleCompanyReport,
    handleExportClick,
  ])

  if (permissionsLoading) {
    return <LoadingComponent />
  }

  return (
    // PERMISSIONS: PageAccessGuard wrapper
    <PageAccessGuard featureName="record-attendance" requiredAction="view">
      <>
        <style>{`
                    .text-underline-hover:hover {
                        text-decoration: underline !important;
                        text-underline-offset: 4px;
                    }
                    .badge-soft-info {
                        background-color: #61b5c9 !important;
                        color: #ffffff !important;
                        font-weight: 500 !important;
                        border: none !important;
                    }
                    .badge-soft-warning {
                        background-color: #de973f !important;
                        color: #ffffff !important;
                        font-weight: 500 !important;
                        border: none !important;
                    }
                    .badge-soft-success {
                        background-color: #79b97d !important;
                        color: #ffffff !important;
                        font-weight: 500 !important;
                        border: none !important;
                    }
                    .badge-soft-danger {
                        background-color: #d66f6a !important;
                        color: #ffffff !important;
                        font-weight: 500 !important;
                        border: none !important;
                    }
                    .badge-soft-secondary {
                        background-color: #a6a6a6 !important;
                        color: #ffffff !important;
                        font-weight: 500 !important;
                        border: none !important;
                    }
                    .badge-soft-primary {
                        background-color: #5d6d7e !important;
                        color: #ffffff !important;
                        font-weight: 500 !important;
                        border: none !important;
                    }
                    .badge-soft-dark {
                        background-color: #4a5358 !important;
                        color: #ffffff !important;
                        font-weight: 500 !important;
                        border: none !important;
                    }
                    .badge-outline-info {
                        background-color: transparent !important;
                        color: #61b5c9 !important;
                        border: 1px solid #61b5c9 !important;
                        font-weight: 500 !important;
                    }
                    .badge-outline-warning {
                        background-color: transparent !important;
                        color: #de973f !important;
                        border: 1px solid #de973f !important;
                        font-weight: 500 !important;
                    }
                    .badge-outline-success {
                        background-color: transparent !important;
                        color: #79b97d !important;
                        border: 1px solid #79b97d !important;
                        font-weight: 500 !important;
                    }
                    .badge-outline-danger {
                        background-color: transparent !important;
                        color: #d66f6a !important;
                        border: 1px solid #d66f6a !important;
                        font-weight: 500 !important;
                    }
                    .badge-outline-secondary {
                        background-color: transparent !important;
                        color: #a6a6a6 !important;
                        border: 1px solid #a6a6a6 !important;
                        font-weight: 500 !important;
                    }
                    .badge-outline-primary {
                        background-color: transparent !important;
                        color: #5d6d7e !important;
                        border: 1px solid #5d6d7e !important;
                        font-weight: 500 !important;
                    }
                    .badge-outline-dark {
                        background-color: transparent !important;
                        color: #4a5358 !important;
                        border: 1px solid #4a5358 !important;
                        font-weight: 500 !important;
                    }
                    .table th {
                        text-align: center !important;
                    }
                    
                    /* Custom Unified Stat Cards Theme */
                    .card-stat-records {
                        background-color: rgba(93, 109, 126, 0.08) !important;
                        border: 1px solid rgba(93, 109, 126, 0.15) !important;
                    }
                    .card-stat-records .avatar-sm {
                        background-color: #5d6d7e !important;
                    }

                    .card-stat-present {
                        background-color: rgba(121, 185, 125, 0.08) !important;
                        border: 1px solid rgba(121, 185, 125, 0.15) !important;
                    }
                    .card-stat-present .avatar-sm {
                        background-color: #79b97d !important;
                    }

                    .card-stat-late {
                        background-color: rgba(222, 151, 63, 0.08) !important;
                        border: 1px solid rgba(222, 151, 63, 0.15) !important;
                    }
                    .card-stat-late .avatar-sm {
                        background-color: #de973f !important;
                    }

                    .card-stat-halfday {
                        background-color: rgba(97, 181, 201, 0.08) !important;
                        border: 1px solid rgba(97, 181, 201, 0.15) !important;
                    }
                    .card-stat-halfday .avatar-sm {
                        background-color: #61b5c9 !important;
                    }

                    .card-stat-onleave {
                        background-color: rgba(166, 166, 166, 0.08) !important;
                        border: 1px solid rgba(166, 166, 166, 0.15) !important;
                    }
                    .card-stat-onleave .avatar-sm {
                        background-color: #a6a6a6 !important;
                    }

                    .card-stat-holiday {
                        background-color: rgba(243, 156, 18, 0.08) !important;
                        border: 1px solid rgba(243, 156, 18, 0.15) !important;
                    }
                    .card-stat-holiday .avatar-sm {
                        background-color: #f39c12 !important;
                    }

                    .card-stat-exchanged {
                        background-color: rgba(74, 83, 88, 0.08) !important;
                        border: 1px solid rgba(74, 83, 88, 0.15) !important;
                    }
                    .card-stat-exchanged .avatar-sm {
                        background-color: #4a5358 !important;
                    }

                    .card-stat-absent {
                        background-color: rgba(214, 111, 106, 0.08) !important;
                        border: 1px solid rgba(214, 111, 106, 0.15) !important;
                    }
                    .card-stat-absent .avatar-sm {
                        background-color: #d66f6a !important;
                    }
                `}</style>
        <PageTitle title="Attendance Records" />

        <div className="d-flex justify-content-end mb-3">
          <Button
            variant="light"
            size="sm"
            className="d-flex align-items-center gap-1 border-0 shadow-sm bg-white"
            onClick={() => setShowStats(!showStats)}
            style={{ height: '32px' }}>
            <IconifyIcon icon={showStats ? 'solar:eye-closed-broken' : 'solar:eye-broken'} className="fs-16 text-primary" />
            <span className="fw-semibold text-dark fs-12">{showStats ? 'Hide Statistics' : 'Show Statistics'}</span>
          </Button>
        </div>

        {/* Alert */}
        {alert.show && (
          <Row>
            <Col xl={12}>
              <Alert variant={alert.type} dismissible onClose={() => setAlert({ show: false, message: '', type: '' })}>
                {alert.message}
              </Alert>
            </Col>
          </Row>
        )}

        {/* Summary Cards */}
        <AttendanceStatistics
          summaryData={summaryData}
          loading={loadingStates.attendance}
          showStats={showStats}
          statusChoices={statusOptions}
          selectedStatus={selectedStatus}
          onStatusChange={(status) => {
            patchUrl({ status_filter: status, page: '1' })
          }}
        />

        <AttendanceRecordFilters
          companyOptions={companyOptions}
          company={company}
          onCompanyChange={(val) => {
            onCompanyChange(val)
            patchUrl({ location_id: '', department_id: '', page: '1' })
          }}
          fields={fields}
          statusOptions={statusOptions}
          status={selectedStatus}
          onStatusChange={(val) => {
            patchUrl({ status_filter: val || '', page: '1' })
          }}
          date={selectedDate}
          onDateChange={(val) => {
            patchUrl({ date: val || '', page: '1' })
          }}
          onClearFilters={() => {
            handleClearFilters()
            patchUrl({ status_filter: '', date: new Date().toISOString().split('T')[0], page: '1' })
          }}
          activeFilterCount={activeFilterCount + (selectedStatus ? 1 : 0)}
        />

        <Row>
          <Col xl={12}>
            <SmartTableSection
              title="Attendance Records"
              data={recordsList}
              columns={columns}
              actions={actions}
              tableLoading={recordLoading}
              emptyText="No attendance records found."
              showSerial={true}
              company={company}
              selectCompanyText="Select a company to load records."
              searchText={searchText}
              onSearchChange={setSearchText}
              searchPlaceholder="Search by employee name, id..."
              headerActions={headerActions}
              pagination={{
                currentPage: pageNo,
                totalPage: recordPagination?.totalPage || 1,
                previousPage: recordPagination?.previousPage,
                nextPage: recordPagination?.nextPage,
                totalRecords: recordPagination?.totalRecords || 0,
              }}
              onPageChange={(p) => patchUrl({ page: String(p) })}
              onPageSizeChange={(size) => patchUrl({ page_size: String(size), page: '1' })}
              pageSize={pageSize}
            />
          </Col>
        </Row>

        <CompanyReportModal
          show={showCompanyReportModal}
          onHide={() => {
            setShowCompanyReportModal(false)
            setCompanyReportData(null)
          }}
          companyReportData={companyReportData}
          loading={loadingStates.report}
        />

        <ReportSelectionModal
          show={showReportSelectionModal}
          onHide={() => setShowReportSelectionModal(false)}
          selectedEmployeeForReport={selectedEmployeeForReport}
          employeeData={employeeData}
          selectedDate={selectedDate}
          onSelectReportType={handleReportTypeSelection}
        />

        <EmployeeReportModal
          show={showEmployeeReportModal}
          onHide={() => setShowEmployeeReportModal(false)}
          reportData={reportData}
          loading={loadingStates.report}
          onNotesView={handleNotesView}
        />

        <SyncModal
          show={showSyncModal}
          onHide={() => setShowSyncModal(false)}
          onSubmit={syncFromBiotime}
          companies={companies}
          selectedCompany={selectedCompany}
          syncLocations={syncLocations}
          loadingSyncLocations={loadingSyncLocations}
          submitting={loadingStates.sync}
        />

        <CompanyExportModal
          show={showCompanyExportModal}
          onHide={() => setShowCompanyExportModal(false)}
          exportReportType={exportReportType}
          companies={companies}
          selectedCompany={selectedCompany}
          selectedDate={selectedDate}
          filteredAndSearchedRecords={filteredAndSearchedRecords}
          uiPermissions={uiPermissions}
          onSubmit={({ format }) => exportCompanyReport(format)}
          submitting={loadingStates.export}
        />

        <MonthlyExportModal
          show={showMonthlyExportModal}
          onHide={() => setShowMonthlyExportModal(false)}
          monthlyExportSubtype={monthlyExportSubtype}
          companies={companies}
          selectedCompany={selectedCompany}
          selectedDate={selectedDate}
          filteredAndSearchedRecords={filteredAndSearchedRecords}
          uiPermissions={uiPermissions}
          onSubmit={({ format }) => exportCompanyMonthlySubtype(format)}
          submitting={loadingStates.export}
        />

        <CustomRangeExportModal
          show={showCustomRangeModal}
          onHide={() => setShowCustomRangeModal(false)}
          customRangeType={customRangeType}
          selectedEmployeeForReport={selectedEmployeeForReport}
          employeeData={employeeData}
          companies={companies}
          selectedCompany={selectedCompany}
          uiPermissions={uiPermissions}
          onSubmit={({ startDate, endDate, format }) => {
            exportCustomRange(
              customRangeType,
              format,
              startDate,
              endDate,
              customRangeType === 'employee' ? selectedEmployeeForReport : null
            )
            setShowCustomRangeModal(false)
          }}
          submitting={loadingStates.export}
        />

        <NotesModal
          show={showNotesModal}
          onHide={() => setShowNotesModal(false)}
          selectedNotesObj={selectedNotesObj}
        />

        <LockModal
          show={showLockModal}
          onHide={() => setShowLockModal(false)}
          onSubmit={handleLockUnlockAttendance}
          lockAction={lockAction}
          companies={companies}
          selectedCompany={selectedCompany}
          preselectedStartDate={selectedDate}
          preselectedEndDate={selectedDate}
          submitting={loadingStates.sync}
        />

        <style jsx>{`
          .hover-card:hover {
            transform: translateY(-2px);
            box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);
          }
        `}</style>
      </>
    </PageAccessGuard>
  )
}

export default AttendanceRecordPage
