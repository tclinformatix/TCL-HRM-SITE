'use client'

import PageTitle from '@/components/ui/PageTitle'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
// employee `fetch-all` removed: attendance list provides employee_name/designation
import { Col, Row, Spinner } from 'react-bootstrap'
import Button from '@/components/ui/AppButton'
import AnalyticsButton from '@/components/ui/AnalyticsButton'
import { useState, useEffect, useMemo, useCallback } from 'react'
import { useSearchParams, usePathname } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import { showToast } from '@/utils/toast'
import useCompanyFilter from '@/hooks/useCompanyFilter'
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns'
import useFetchList from '@/hooks/useFetchList'
import { useRecordActions, ModuleActionModals } from '@/hooks/useRecordActions'
import { attendanceRecordApi } from './utils/attendanceRecordApi'
import SyncModal from './modals/SyncModal'
import LockModal from './modals/LockModal'
import EmployeeReportModal from './modals/EmployeeReportModal'
import CompanyExportModal from './modals/CompanyExportModal'
import CompanyReportSelectionModal from './modals/CompanyReportSelectionModal'
import MonthlyExportModal from './modals/MonthlyExportModal'
import CustomRangeExportModal from './modals/CustomRangeExportModal'
import NotesModal from './modals/NotesModal'
import ReportSelectionModal from './modals/ReportSelectionModal'
import useOpt from '@/hooks/useOpt'
import { getStatusVariant } from '@/components/ui/StatusBadge'
import AttendanceRecordFilters from './components/AttendanceRecordFilters'
import IngestHealthBanner from './components/IngestHealthBanner'
import SmartTableSection from '@/components/table/SmartTableSection'
import { useAttendanceRecordTableConfig } from './hooks/useAttendanceRecordTableConfig'
import LoadingComponent from '@/components/ui/LoadingComponent'
import AttendanceAnalyticsSection from './components/analytics/AttendanceAnalyticsSection'
import { usePagePermissions } from '@/hooks/usePermissions'
import { useModulePermissions } from '@/hooks/useModulePermissions'

import { todayDhaka } from '@/utils/dhakaDate'
import { guideAnchor } from '@/guidance/anchor'
const AttendanceRecordPage = () => {
  const {
    loading: permissionsLoading,
    hasPermission,
    hasAnyPermission,
    isSuperUser,
  } = usePagePermissions('record-attendance', ['view', 'update', 'export', 'excel_export', 'lock_unlock_attendance', 'audit-view', 'audit-view-model'])

  // Editing days from the Weekly/Monthly report goes through manual attendance,
  // so it is gated by that module's permissions, not record-attendance's.
  const { can: manualAttendanceCan } = useModulePermissions('manual-attendance', ['create', 'update'])

  const uiPermissions = useMemo(
    () => ({
      canView: hasPermission('view'),
      canSync: hasPermission('update'),
      canExport: hasPermission('export'),
      canExportExcel: hasPermission('excel_export'),
      canReport: hasPermission('export'),
      canLockUnlockAttendance: hasPermission('lock_unlock_attendance'),
      canAuditView: hasPermission('audit-view'),
      canAuditViewModel: hasPermission('audit-view-model'),
      canManage: hasAnyPermission(),
      isReadOnly: hasPermission('view') && !hasAnyPermission(['update', 'export']),
      isSuperUser: isSuperUser,
    }),
    [hasPermission, hasAnyPermission, isSuperUser],
  )

  const [showReportSelectionModal, setShowReportSelectionModal] = useState(false)
  const [selectedEmployeeForReport, setSelectedEmployeeForReport] = useState(null)


  // Add these new state variables after the existing ones
  const [showCustomRangeModal, setShowCustomRangeModal] = useState(false)
  const [customRangeType, setCustomRangeType] = useState('employee') // 'employee' or 'company'
  const [selectedExportFormat, setSelectedExportFormat] = useState('pdf') // 'pdf' or 'excel'

  // Lock/Unlock states
  const [isAttendanceLocked, setIsAttendanceLocked] = useState(false)
  const [showLockModal, setShowLockModal] = useState(false)
  const [lockAction, setLockAction] = useState('lock') // 'lock' or 'unlock'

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
    handleCompanyChange: onCompanyChange,
  } = useCompanyFilter(() =>
    attendanceRecordApi.getUtils({ static: 'true' })
      .then((r) => {
        setStaticData(r)
        return r.companies || []
      })
  )

  const dropdownFields = useMemo(() => ({
    location_id: {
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
      optionalDependsOn: 'location_id',
      apiKey: 'department',
      queryParamKey: 'department_id',
      responseKey: 'departments',
      searchParam: 'department_search',
      pageParam: 'departments_page',
      label: 'Department',
      valueKey: 'id',
      labelKey: (dept) => `${dept.name} (${dept.department_code || ''})`,
    },
    // Status and date are registered as fields purely so `appliedFilters` picks them
    // up: the badge builder only emits a chip for a config entry that has both a
    // `label` and a `queryParamKey`. Without these two the filter panel showed
    // "Filters 2" with no indication of *what* was filtered, unlike every other
    // module in the app.
    status: {
      apiKey: 'static',
      queryParamKey: 'status',
      responseKey: 'status',
      label: 'Status',
      valueKey: 'id',
      labelKey: 'name',
    },
    date: {
      queryParamKey: 'date',
      label: 'Date',
    },
  }), [])

  const {
    options: dropdownOptions,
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
      location_id: {
        ...dropdownFields.location_id,
        value: searchParams.get('location_id') || '',
      },
      department: {
        ...dropdownFields.department,
        value: searchParams.get('department_id') || '',
      },
      status: {
        ...dropdownFields.status,
        value: searchParams.get('status') || '',
      },
      date: {
        ...dropdownFields.date,
        value: searchParams.get('date') || '',
      },
    },
    { defaultPageSize: 20 }
  )

  const locations = dropdownOptions.location_id || []
  const departments = dropdownOptions.department || []

  const recordActions = useRecordActions({
    modelName: 'Attendance Record',
    selectedCompany: company,
    historyApiFn: attendanceRecordApi.getHistory,
    modelHistoryApiFn: attendanceRecordApi.getModelHistory,
    recordLabel: (row) => row?.employee_name ? `${row.employee_name} (${row.employee})` : `#${row.id}`,
  })

  const selectedCompany = company
  const selectedLocation = searchParams.get('location_id') || ''
  const selectedDepartment = searchParams.get('department_id') || ''
  const selectedDate = (() => {
    const d = searchParams.get('date')
    if (!d) return todayDhaka()
    const parts = d.split('-')
    if (parts.length === 3 && parts[2].length === 4) {
      const [day, month, year] = parts
      return `${year}-${month}-${day}`
    }
    return d
  })()
  const selectedStatus = searchParams.get('status') || ''
  const searchInput = searchText
  const setSearchInput = setSearchText
  const currentPage = pageNo

  const statusOptions = useMemo(() => {
    return Object.entries(staticData?.status || {}).map(([key, value]) => ({
      value: key,
      label: value,
      variant: getStatusVariant(key),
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
      search: activeFilters?.search || undefined,
      location: selectedLocation,
      department: selectedDepartment,
      status: selectedStatus,
    },
    passAsObject: true,
    mapData: (res) => {
      setIsAttendanceLocked(res?.is_locked || false)
      // The department and location breakdowns used to be assembled right here, out
      // of `res.paginated_data.results` - one page of rows - and then handed to the
      // charts as if they described the whole company. They now come from
      // `/attendance-records/analytics/`, computed in SQL over every matching row.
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

  const employeeData = recordsList || []

  // Options conversion with useOpt hook (mocked or set for dropdown options compatibility if needed elsewhere)
  const companyOptions = useOpt(companies, 'id', 'name')

  // Modal States
  const [showSyncModal, setShowSyncModal] = useState(false)
  const [showEmployeeReportModal, setShowEmployeeReportModal] = useState(false)
  const [showCompanyExportModal, setShowCompanyExportModal] = useState(false)
  const [showCompanySelectionModal, setShowCompanySelectionModal] = useState(false)
  const [showNotesModal, setShowNotesModal] = useState(false)
  const [shouldUnhideReportModal, setShouldUnhideReportModal] = useState(false)
  const [showMonthlyExportModal, setShowMonthlyExportModal] = useState(false)
  const [monthlyExportSubtype, setMonthlyExportSubtype] = useState('summarized') // 'summarized' or 'calendar'

  const [exportReportType, setExportReportType] = useState('monthly') // 'daily' or 'monthly'

  // Form States
  const [reportData, setReportData] = useState(null)
  const [selectedNotesObj, setSelectedNotesObj] = useState({ notes: '', remarks: '' })

  // Stats visibility state (hidden by default)
  const [showStats, setShowStats] = useState(false)

  // Day analytics, fetched separately from the list.
  const [analytics, setAnalytics] = useState(null)
  const [analyticsLoading, setAnalyticsLoading] = useState(false)
  // Bumped after a sync or a lock so the dashboard re-reads the day the same way
  // the table does, rather than showing pre-sync numbers above post-sync rows.
  const [analyticsNonce, setAnalyticsNonce] = useState(0)
  const refreshAnalytics = useCallback(() => setAnalyticsNonce((n) => n + 1), [])

  // Optimized alert function to trigger toast notification
  const showAlert = useCallback((message, type) => {
    showToast(message, type)
  }, [])

  /**
   * Fetch the day's analytics.
   *
   * `selectedStatus` is deliberately absent from the dependency list and from the
   * request. The KPI tiles *are* the status filter, so re-fetching on status would
   * make every tile describe only the status already selected - which is exactly
   * how clicking "Late" used to zero the rest of the dashboard.
   */
  useEffect(() => {
    if (!company || !selectedDate) {
      setAnalytics(null)
      return
    }

    let cancelled = false
    setAnalyticsLoading(true)
    attendanceRecordApi
      .getAnalytics({
        companyId: company,
        date: selectedDate,
        locationId: selectedLocation,
        departmentId: selectedDepartment,
        search: activeFilters?.search || undefined,
      })
      .then((data) => {
        if (!cancelled) setAnalytics(data)
      })
      .catch(() => {
        // The banner and the table already report a failing backend; a second toast
        // for the analytics strip on the same failure is just noise.
        if (!cancelled) setAnalytics(null)
      })
      .finally(() => {
        if (!cancelled) setAnalyticsLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [company, selectedDate, selectedLocation, selectedDepartment, activeFilters?.search, analyticsNonce])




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

      const apiCall = action === 'lock' ? attendanceRecordApi.lock : attendanceRecordApi.unlock
      const data = await apiCall({
        companyId: selectedCompany,
        startDate,
        endDate,
      })

      showAlert(`Successfully ${action === 'lock' ? 'locked' : 'unlocked'} ${data.success} attendance records`, 'success')
      setIsAttendanceLocked(action === 'lock')
      setShowLockModal(false)
      // Refresh attendance data
      fetchRecords()
      refreshAnalytics()
    } catch (error) {
      console.error(`Error ${action}ing attendance:`, error)
      showAlert(error.message || `Failed to ${action} attendance`, 'danger')
    } finally {
      updateLoadingState('sync', false)
    }
  }, [
    uiPermissions.canLockUnlockAttendance,
    selectedCompany,
    updateLoadingState,
    showAlert,
    fetchRecords,
  ])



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

      const data = await attendanceRecordApi.sync({
        companyId: selectedCompany,
        startDate,
        endDate,
        locationId,
      })

      if (data.success) {
        showAlert(`${data.success}`, 'success')
        // Refresh attendance data
        fetchRecords()
        refreshAnalytics()
      } else {
        showAlert(`Sync failed: ${data.error}`, 'danger')
      }
    } catch (error) {
      showAlert(error.message || 'Failed to sync from biotime', 'danger')
    } finally {
      updateLoadingState('sync', false)
      setShowSyncModal(false)
    }
  }, [
    uiPermissions.canSync,
    selectedCompany,
    updateLoadingState,
    showAlert,
    fetchRecords,
  ])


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

        const data = await attendanceRecordApi.employeeMonthlyReport({
          employeeId,
          month,
          companyId: selectedCompany,
        })

        setReportData({
          ...data,
          report_type: 'monthly',
        })
      } catch (error) {
        showAlert('Failed to fetch employee monthly report: ' + error.message, 'danger')
      } finally {
        updateLoadingState('report', false)
      }
    },
    [uiPermissions.canReport, selectedCompany, updateLoadingState, showAlert],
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

        const data = await attendanceRecordApi.employeeDailyReport({
          employeeId,
          date,
          companyId: selectedCompany,
        })

        setReportData({
          ...data,
          report_type: 'daily',
        })
      } catch (error) {
        showAlert('Failed to fetch employee daily report: ' + error.message, 'danger')
      } finally {
        updateLoadingState('report', false)
      }
    },
    [uiPermissions.canReport, selectedCompany, updateLoadingState, showAlert],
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

        const data = await attendanceRecordApi.employeeWeeklyReport({
          employeeId,
          date,
          companyId: selectedCompany,
        })

        setReportData({
          ...data,
          report_type: 'weekly',
        })
      } catch (error) {
        showAlert('Failed to fetch employee weekly report: ' + error.message, 'danger')
      } finally {
        updateLoadingState('report', false)
      }
    },
    [uiPermissions.canReport, selectedCompany, updateLoadingState, showAlert],
  )

  const handleRefreshEmployeeReport = useCallback(() => {
    if (!selectedEmployeeForReport || !reportData) return
    const employeeId = selectedEmployeeForReport
    const reportType = reportData.report_type

    let activeDate = selectedDate
    if (reportType === 'daily') {
      activeDate = reportData.report_date?.date || selectedDate
    } else if (reportType === 'weekly') {
      // The weekly API takes the LAST day of the 7-day window (date-6 .. date);
      // passing week_start shifted the report back by six days on every refresh.
      activeDate = reportData.report_period?.week_end || selectedDate
    } else if (reportType === 'monthly') {
      activeDate = reportData.report_period?.start_date || selectedDate
    }

    if (reportType === 'monthly') {
      const month = activeDate.slice(0, 7)
      fetchEmployeeMonthlyReport(employeeId, month)
    } else if (reportType === 'weekly') {
      fetchEmployeeWeeklyReport(employeeId, activeDate)
    } else {
      fetchEmployeeDailyReport(employeeId, activeDate)
    }
  }, [selectedEmployeeForReport, reportData, selectedDate, fetchEmployeeMonthlyReport, fetchEmployeeWeeklyReport, fetchEmployeeDailyReport])

  // After a bulk edit in the Weekly/Monthly report: reload the report and the
  // day list behind it so both show the recalculated hours and statuses.
  const handleAttendanceSavedFromReport = useCallback(() => {
    handleRefreshEmployeeReport()
    fetchRecords?.()
  }, [handleRefreshEmployeeReport, fetchRecords])

  // Add these export functions after the existing ones

  // Export employee reports (daily, weekly, monthly)
  const handleExportEmployeeReport = useCallback(
    async (reportType, format, employeeId, date) => {
      const canExport = format === 'pdf' ? uiPermissions.canExport : uiPermissions.canExportExcel

      if (!canExport) {
        showAlert(`You do not have permission to export ${format.toUpperCase()} reports`, 'warning')
        return
      }

      try {
        updateLoadingState('export', true)
        const companyId = selectedCompany

        if (reportType === 'daily') {
          if (format === 'pdf') {
            await attendanceRecordApi.employeeDailyPdf({ employeeId, date, companyId })
          } else {
            await attendanceRecordApi.employeeDailyExcel({ employeeId, date, companyId })
          }
        } else if (reportType === 'weekly') {
          if (format === 'pdf') {
            await attendanceRecordApi.employeeWeeklyPdf({ employeeId, date, companyId })
          } else {
            await attendanceRecordApi.employeeWeeklyExcel({ employeeId, date, companyId })
          }
        } else if (reportType === 'monthly') {
          if (format === 'pdf') {
            await attendanceRecordApi.employeeMonthlyPdf({ employeeId, date, companyId })
          } else {
            await attendanceRecordApi.employeeMonthlyExcel({ employeeId, date, companyId })
          }
        }

                showAlert(`${reportType.charAt(0).toUpperCase() + reportType.slice(1)} ${format.toUpperCase()} report exported successfully`, 'success')
      } catch (error) {
        console.error(`Error exporting ${reportType} ${format}:`, error)
        showAlert(`Failed to export ${reportType} ${format.toUpperCase()} report`, 'danger')
      } finally {
        updateLoadingState('export', false)
      }
    },
    [uiPermissions.canExport, uiPermissions.canExportExcel, selectedCompany, updateLoadingState, showAlert],
  )

  // Company PDF export removed (replaced by modular unified exportCompanyReport)

  // Monthly Summarized / Calendar export
  const exportCompanyMonthlySubtype = useCallback(
    async (format, subtypeOverride = null) => {
      const subtype = subtypeOverride || monthlyExportSubtype
      const canExport = format === 'pdf' ? uiPermissions.canExport : uiPermissions.canExportExcel

      if (!canExport) {
        showAlert(`You do not have permission to export ${format.toUpperCase()} reports`, 'warning')
        return
      }

      // ONLY for Monthly - Calendar Excel: show async generation toast and trigger task in background
      if (format === 'excel' && subtype === 'calendar') {
        showAlert("Excel report is being created. As soon as it's ready, you will get a notification.", 'success')
        setShowMonthlyExportModal(false)

          // Run task asynchronously in the background to trigger generation
          ; (async () => {
            try {
              const date = selectedDate
              const companyId = selectedCompany
              const locationId = selectedLocation
              const departmentId = selectedDepartment
              const status = selectedStatus

              await attendanceRecordApi.companyMonthlyCalendarExcel({ date, companyId, locationId, departmentId, status })
            } catch (error) {
              console.error(`Error triggering monthly calendar Excel:`, error)
            }
          })()
        return
      }

      try {
        updateLoadingState('export', true)
        const date = selectedDate
        const companyId = selectedCompany
        const locationId = selectedLocation
        const departmentId = selectedDepartment
        const status = selectedStatus

        if (subtype === 'summarized') {
          if (format === 'pdf') {
            await attendanceRecordApi.companyMonthlySummaryPdf({ date, companyId, locationId, departmentId, status })
          } else {
            await attendanceRecordApi.companyMonthlySummaryExcel({ date, companyId, locationId, departmentId, status })
          }
        } else {
          await attendanceRecordApi.companyMonthlyCalendarPdf({ date, companyId, locationId, departmentId, status })
        }

        showAlert(`Monthly ${subtype} ${format.toUpperCase()} report exported successfully`, 'success')
        setShowMonthlyExportModal(false)
      } catch (error) {
        console.error(`Error exporting monthly ${subtype} ${format}:`, error)
        showAlert(`Failed to export monthly ${subtype} ${format.toUpperCase()} report`, 'danger')
      } finally {
        updateLoadingState('export', false)
      }
    },
    [
      uiPermissions.canExport,
      uiPermissions.canExportExcel,
      selectedDate,
      selectedCompany,
      selectedLocation,
      selectedDepartment,
      selectedStatus,
      monthlyExportSubtype,
      updateLoadingState,
      showAlert,
      setShowMonthlyExportModal,
    ],
  )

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
        const companyId = selectedCompany
        const locationId = selectedLocation
        const departmentId = selectedDepartment
        const status = selectedStatus

        if (type === 'employee') {
          if (format === 'pdf') {
            await attendanceRecordApi.employeeCustomRangePdf({ employeeId, startDate, endDate, companyId, locationId, departmentId, status })
          } else {
            await attendanceRecordApi.employeeCustomRangeExcel({ employeeId, startDate, endDate, companyId, locationId, departmentId, status })
          }
        } else {
          if (format === 'pdf') {
            await attendanceRecordApi.companyCustomRangePdf({ startDate, endDate, companyId, locationId, departmentId, status })
          } else {
            await attendanceRecordApi.companyCustomRangeExcel({ startDate, endDate, companyId, locationId, departmentId, status })
          }
        }

        showAlert(`Custom range ${format.toUpperCase()} report exported successfully`, 'success')
        setShowCustomRangeModal(false)
      } catch (error) {
        console.error(`Error exporting custom range ${format}:`, error)
        showAlert(`Failed to export custom range ${format.toUpperCase()} report`, 'danger')
      } finally {
        updateLoadingState('export', false)
      }
    },
    [
      uiPermissions.canExport,
      uiPermissions.canExportExcel,
      selectedCompany,
      selectedLocation,
      selectedDepartment,
      selectedStatus,
      updateLoadingState,
      showAlert,
      setShowCustomRangeModal,
    ],
  )

  // ✅ PERMISSIONS: Updated export function to handle both daily and monthly reports
  const exportCompanyReport = useCallback(
    async (formatOverride = null, reportTypeOverride = null) => {
      const format = formatOverride || selectedExportFormat
      const reportType = reportTypeOverride || exportReportType
      const canExport = format === 'pdf' ? uiPermissions.canExport : uiPermissions.canExportExcel

      if (!canExport) {
        showAlert(`You do not have permission to export ${format.toUpperCase()} reports`, 'warning')
        return
      }

      try {
        updateLoadingState('export', true)
        const date = selectedDate
        const companyId = selectedCompany
        const locationId = selectedLocation
        const departmentId = selectedDepartment
        const status = selectedStatus
        const search = (activeFilters?.search || searchText || '').trim()

        if (reportType === 'daily') {
          if (format === 'pdf') {
            await attendanceRecordApi.companyDailyPdf({ date, companyId, locationId, departmentId, status, search })
          } else {
            await attendanceRecordApi.companyDailyExcel({ date, companyId, locationId, departmentId, status, search })
          }
        } else {
          if (format === 'pdf') {
            await attendanceRecordApi.companyMonthlyPdf({ date, companyId, locationId, departmentId, status, search })
          } else {
            await attendanceRecordApi.companyMonthlyExcel({ date, companyId, locationId, departmentId, status, search })
          }
        }

        showAlert(`${reportType.charAt(0).toUpperCase() + reportType.slice(1)} company ${format.toUpperCase()} report exported successfully`, 'success')
        setShowCompanyExportModal(false)
      } catch (error) {
        console.error(`Error exporting ${reportType} company ${format}:`, error)
        showAlert(`Failed to export ${reportType} company ${format.toUpperCase()} report`, 'danger')
      } finally {
        updateLoadingState('export', false)
      }
    },
    [
      uiPermissions.canExport,
      uiPermissions.canExportExcel,
      selectedDate,
      selectedCompany,
      selectedLocation,
      selectedDepartment,
      selectedStatus,
      activeFilters?.search,
      searchText,
      exportReportType,
      selectedExportFormat,
      locations,
      departments,
      updateLoadingState,
      showAlert,
      setShowCompanyExportModal,
    ],
  )

  const getStatusColor = useCallback((status) => {
    if (!status) return 'light'
    const colors = {
      present: 'success',
      absent: 'danger',
      late: 'warning',
      'half day': 'info',
      'on leave': 'secondary',
      'exchanged leave': 'dark',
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

  const handleNotesViewFromTable = useCallback((notes, remarks, recordId) => {
    setSelectedNotesObj({ notes: notes || '', remarks: remarks || '', recordId: recordId || null })
    setShouldUnhideReportModal(false)
    setShowNotesModal(true)
  }, [])

  const handleNotesViewFromModal = useCallback((notes, remarks, recordId) => {
    setSelectedNotesObj({ notes: notes || '', remarks: remarks || '', recordId: recordId || null })
    setShowEmployeeReportModal(false)
    setShouldUnhideReportModal(true)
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

  // ✅ PERMISSIONS: Protected export selection modal handler
  const handleExportClick = useCallback(() => {
    if (!uiPermissions.canExport && !uiPermissions.canExportExcel) {
      showAlert('You do not have permission to export reports', 'warning')
      return
    }
    setShowCompanySelectionModal(true)
  }, [uiPermissions.canExport, uiPermissions.canExportExcel, showAlert])

  const handleCompanyReportTypeSelection = useCallback((type) => {
    setShowCompanySelectionModal(false)
    if (type === 'daily') {
      setExportReportType('daily')
      setShowCompanyExportModal(true)
    } else if (type === 'summarized') {
      setMonthlyExportSubtype('summarized')
      setShowMonthlyExportModal(true)
    } else if (type === 'calendar') {
      setMonthlyExportSubtype('calendar')
      setShowMonthlyExportModal(true)
    } else if (type === 'custom') {
      setCustomRangeType('company')
      setShowCustomRangeModal(true)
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
    (reportType, targetDate) => {
      if (!selectedEmployeeForReport) {
        showAlert('No employee selected', 'warning')
        return
      }

      const activeDate = targetDate || selectedDate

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
        fetchEmployeeDailyReport(selectedEmployeeForReport, activeDate)
      } else if (reportType === 'weekly') {
        fetchEmployeeWeeklyReport(selectedEmployeeForReport, activeDate)
      } else if (reportType === 'monthly') {
        const month = activeDate.slice(0, 7) // Extract YYYY-MM
        fetchEmployeeMonthlyReport(selectedEmployeeForReport, month)
      }

      // Open report modal
      setShowEmployeeReportModal(true)
    },
    [selectedEmployeeForReport, selectedDate, fetchEmployeeDailyReport, fetchEmployeeWeeklyReport, fetchEmployeeMonthlyReport, showAlert],
  )

  const { columns, actions } = useAttendanceRecordTableConfig({
    formatTime,
    formatTimeHours,
    getStatusColor,
    handleNotesView: handleNotesViewFromTable,
    uiPermissions,
    loadingStates,
    handleEmployeeAction,
    currentPage,
    pageSize,
    onHistory: recordActions.recordHistoryModal.show,
  })

  const headerActions = useMemo(() => {
    return (
      <>
        {/* Model Audit History Button */}
        {uiPermissions.canAuditViewModel && (
          <Button
            pill
            variant="outline-secondary"
            size="sm"
            {...guideAnchor('record-attendance.filters.audit')}
            className="d-inline-flex align-items-center gap-1"
            onClick={recordActions.modelHistoryModal.show}
            disabled={!selectedCompany}
          >
            <IconifyIcon icon="solar:history-broken" className="fs-16" />
            Audit History
          </Button>
        )}

        {/* Lock/Unlock Button */}
        {uiPermissions.canLockUnlockAttendance && (
          <Button
            pill
            {...guideAnchor('record-attendance.filters.lock')}
            variant={isAttendanceLocked ? 'outline-warning' : 'outline-danger'}
            size="sm"
            className="d-inline-flex align-items-center gap-1"
            disabled={!selectedCompany || !selectedDate || loadingStates.sync}
            onClick={() => {
              setLockAction(isAttendanceLocked ? 'unlock' : 'lock')
              setShowLockModal(true)
            }}
          >
            <IconifyIcon icon={isAttendanceLocked ? 'solar:lock-unlocked-broken' : 'solar:lock-broken'} className="fs-16" />
            {isAttendanceLocked ? 'Unlock' : 'Lock'}
          </Button>
        )}

        {/* Sync BioTime Button */}
        {uiPermissions.canSync && (
          <Button
            pill
            {...guideAnchor('record-attendance.filters.sync')}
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


        {/* Export Reports Button */}
        {(uiPermissions.canExport || uiPermissions.canExportExcel) && (
          <Button
            pill
            {...guideAnchor('record-attendance.filters.export')}
            variant="outline-primary"
            size="sm"
            className="d-inline-flex align-items-center gap-1"
            onClick={handleExportClick}
            disabled={!selectedCompany || !selectedDate || loadingStates.export}
          >
            {loadingStates.export ? (
              <Spinner animation="border" size="sm" className="me-1" />
            ) : (
              <IconifyIcon icon="solar:download-minimalistic-broken" className="fs-16" />
            )}
            Export Reports
          </Button>
        )}
      </>
    )
  }, [
    uiPermissions,
    isAttendanceLocked,
    selectedCompany,
    selectedDate,
    loadingStates.sync,
    loadingStates.export,
    handleSyncClick,
    handleExportClick,
    recordActions,
  ])

  /**
   * Clearing one filter badge.
   *
   * Date is mandatory for this page - the list endpoint requires it - so removing
   * its badge resets it to today rather than blanking it, which would leave the
   * table unable to load. Same rule as the Manual Attendance page.
   */
  const handleRemoveFilter = useCallback((key) => {
    if (key === 'date') {
      patchUrl({ date: todayDhaka(), page: '1' })
    } else {
      patchUrl({ [key]: '', page: '1' })
    }
  }, [patchUrl])

  const analyticsAction = useMemo(() => {
    return (
      <AnalyticsButton
        {...guideAnchor('record-attendance.filters.analytics')}
        show={showStats}
        onClick={() => setShowStats((prev) => !prev)}
      />
    )
  }, [showStats])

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
                    .main-attendance-table-col .table th {
                        text-align: center !important;
                    }
                    
                    /* Fix Lock/Unlock and Export dropdown toggle colors on active/show/hover states */
                    .custom-export-dropdown .btn-outline-danger.show,
                    .custom-export-dropdown .btn-outline-danger:hover,
                    .custom-export-dropdown .btn-outline-danger:active {
                        color: #ffffff !important;
                    }
                    .custom-export-dropdown .btn-outline-danger.show svg,
                    .custom-export-dropdown .btn-outline-danger:hover svg,
                    .custom-export-dropdown .btn-outline-danger:active svg {
                        color: #ffffff !important;
                    }
                    .custom-export-dropdown .btn-outline-primary.show,
                    .custom-export-dropdown .btn-outline-primary:hover,
                    .custom-export-dropdown .btn-outline-primary:active {
                        color: #ffffff !important;
                    }
                    .custom-export-dropdown .btn-outline-primary.show svg,
                    .custom-export-dropdown .btn-outline-primary:hover svg,
                    .custom-export-dropdown .btn-outline-primary:active svg {
                        color: #ffffff !important;
                    }
                    
                `}</style>
        <PageTitle title="Attendance Records" />

        {/*
          Surfaces a stalled BioTime sync where it cannot be missed. Checked on page
          load rather than by a scheduled job, because the failure that started this -
          celery beat dying overnight - takes any beat-scheduled monitor down with it.
        */}
        <IngestHealthBanner />

        <AttendanceRecordFilters
          companyOptions={companyOptions}
          company={company}
          onCompanyChange={(val) => {
            onCompanyChange(val)
            patchUrl({ location_id: '', department_id: '', page: '1' })
          }}
          fields={fields}
          onFilterChange={handleFilterChange}
          statusOptions={statusOptions}
          status={selectedStatus}
          onStatusChange={(val) => {
            patchUrl({ status: val || '', page: '1' })
          }}
          date={selectedDate}
          onDateChange={(val) => {
            patchUrl({ date: val || '', page: '1' })
          }}
          onClearFilters={() => {
            setSearchText('')
            patchUrl(
              {
                date: todayDhaka(),
                page: '1',
              },
              ['location_id', 'department_id', 'status', 'search']
            )
          }}
          appliedFilters={appliedFilters}
          onRemoveFilter={handleRemoveFilter}
          activeFilterCount={activeFilterCount}
          preActions={analyticsAction}
          actions={headerActions}
        />

        {/*
          Mounted only while analytics are showing. Left permanently mounted, the
          collapsed section still drew its own header bar, so hiding the analytics
          left an empty "Attendance Analytics" strip above the table with nothing
          under it. "Show Analytics" is the single control for this whole block.
        */}
        {showStats && (
          <AttendanceAnalyticsSection
            guideId="record-attendance.analytics"
            analytics={analytics}
            loading={analyticsLoading}
            open
            onToggle={() => setShowStats(false)}
            selectedStatus={selectedStatus}
            onStatusChange={(status) => patchUrl({ status: status || '', page: '1' })}
            companyId={company}
            date={selectedDate}
            locationId={selectedLocation}
            departmentId={selectedDepartment}
          />
        )}

        <Row>
          <Col xl={12} className="main-attendance-table-col">
            <SmartTableSection
              guideId="record-attendance.list"
              title="Attendance Records"
              data={recordsList}
              columns={columns}
              actions={actions}
              onRowClick={(record) => {
                handleNotesViewFromTable(record.display_notes || record.diplay_notes || record.notes, record.manually_attendance_notes, record.id)
              }}
              isNavigation={false}
              tableLoading={recordLoading}
              emptyText="No attendance records found."
              showSerial={true}
              company={company}
              selectCompanyText="Select a company to load records."
              searchText={searchText}
              onSearchChange={setSearchText}
              searchPlaceholder="Search by employee name, id..."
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
          onHide={() => {
            setShowEmployeeReportModal(false)
            setShowReportSelectionModal(true)
          }}
          reportData={reportData}
          loading={loadingStates.report}
          submitting={loadingStates.export}
          onNotesView={handleNotesViewFromModal}
          onExportReport={handleExportEmployeeReport}
          uiPermissions={uiPermissions}
          onRefresh={handleRefreshEmployeeReport}
          canEditAttendance={!!(manualAttendanceCan.update || manualAttendanceCan.create)}
          manualAttendanceCan={manualAttendanceCan}
          companyId={selectedCompany}
          onAttendanceSaved={handleAttendanceSavedFromReport}
        />

        <SyncModal
          show={showSyncModal}
          onHide={() => setShowSyncModal(false)}
          onSubmit={syncFromBiotime}
          companies={companies}
          selectedCompany={selectedCompany}
          submitting={loadingStates.sync}
        />

        <CompanyReportSelectionModal
          show={showCompanySelectionModal}
          onHide={() => setShowCompanySelectionModal(false)}
          selectedCompany={selectedCompany}
          companies={companies}
          selectedDate={selectedDate}
          onSelectReportType={handleCompanyReportTypeSelection}
        />

        <CompanyExportModal
          show={showCompanyExportModal}
          onHide={() => {
            setShowCompanyExportModal(false)
            setShowCompanySelectionModal(true)
          }}
          exportReportType={exportReportType}
          companies={companies}
          selectedCompany={selectedCompany}
          selectedDate={selectedDate}
          uiPermissions={uiPermissions}
          onSubmit={({ format }) => exportCompanyReport(format)}
          submitting={loadingStates.export}
          selectedLocation={selectedLocation}
          locations={locations}
          selectedDepartment={selectedDepartment}
          departments={departments}
          selectedStatus={selectedStatus}
        />

        <MonthlyExportModal
          show={showMonthlyExportModal}
          onHide={() => {
            setShowMonthlyExportModal(false)
            setShowCompanySelectionModal(true)
          }}
          monthlyExportSubtype={monthlyExportSubtype}
          companies={companies}
          selectedCompany={selectedCompany}
          selectedDate={selectedDate}
          uiPermissions={uiPermissions}
          onSubmit={({ format }) => exportCompanyMonthlySubtype(format)}
          submitting={loadingStates.export}
          selectedLocation={selectedLocation}
          locations={locations}
          selectedDepartment={selectedDepartment}
          departments={departments}
          selectedStatus={selectedStatus}
        />

        <CustomRangeExportModal
          show={showCustomRangeModal}
          onHide={() => {
            setShowCustomRangeModal(false)
            if (customRangeType === 'company') {
              setShowCompanySelectionModal(true)
            } else {
              setShowReportSelectionModal(true)
            }
          }}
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
          }}
          submitting={loadingStates.export}
          selectedLocation={selectedLocation}
          locations={locations}
          selectedDepartment={selectedDepartment}
          departments={departments}
          selectedStatus={selectedStatus}
        />

        <NotesModal
          show={showNotesModal}
          onHide={() => {
            setShowNotesModal(false)
            if (shouldUnhideReportModal) {
              setShouldUnhideReportModal(false)
              setShowEmployeeReportModal(true)
            }
          }}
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

        <ModuleActionModals recordActions={recordActions} />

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
