'use client'

import { useMemo, useState, useEffect } from 'react'
import { Col, Row } from 'react-bootstrap'
import { useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import PageTitle from '@/components/ui/PageTitle'
import { useModal } from '@/hooks/useModalView'
import useModulePermissions from '@/hooks/useModulePermissions'
import useCompanyFilter from '@/hooks/useCompanyFilter'
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns'
import useFetchList from '@/hooks/useFetchList'
import SmartTableSection from '@/components/table/SmartTableSection'
import { showToast } from '@/utils/toast'
import { useRecordActions, ModuleActionModals } from '@/hooks/useRecordActions'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

import { manualAttendanceApi } from './utils/manualAttendanceApi'
import { useManualAttendanceTableConfig } from './hooks/useManualAttendanceTableConfig'
import ManualAttendanceFilters from './components/ManualAttendanceFilters'
import CreateManualAttendanceModal from './modals/CreateManualAttendanceModal'
import BulkAttendanceResultModal from './modals/BulkAttendanceResultModal'
import BulkUploadModal from '@/components/ui/BulkUploadModal'

import { todayDhaka } from '@/utils/dhakaDate'
const ManualAttendancePage = () => {
  const FEATURE_NAME = 'manual-attendance'
  const searchParams = useSearchParams()

  // 1. RBAC Permissions
  const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, ['view', 'create', 'update', 'audit-view', 'audit-view-model', 'bulk-upload'])

  // 2. Cascading Dropdown Schema
  const dropdownFields = useMemo(
    () => ({
      location: {
        dependsOn: 'company',
        apiKey: 'location',
        queryParamKey: 'location_id',
        responseKey: 'locations',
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
        label: 'Department',
        valueKey: 'id',
        labelKey: 'name',
      },
      employee: {
        dependsOn: 'company',
        optionalDependsOn: ['location', 'department'],
        apiKey: 'employee',
        queryParamKey: 'employee_id',
        responseKey: 'employees',
        label: 'Employee',
        valueKey: 'employee_id',
        labelKey: (emp) =>
          `${emp.employee_id} - ${[emp.employee_first_name, emp.employee_middle_name, emp.employee_last_name]
            .filter(Boolean)
            .join(' ')}`,
      },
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
    }),
    []
  )

  // 3. Global Company Context
  const {
    companies,
    companyId: company,
    loading: initLoading,
    handleCompanyChange,
  } = useCompanyFilter(() => manualAttendanceApi.getUtils({ static: 'true' }).then((r) => r.companies || []))

  // 3a. History & Row Actions Hook
  const recordActions = useRecordActions({
    modelName: 'Manual Attendance',
    selectedCompany: company,
    historyApiFn: manualAttendanceApi.getHistory,
    modelHistoryApiFn: manualAttendanceApi.getModelHistory,
    recordLabel: (row) => row?.employee_name ? `${row.employee_name} (${row.employee_id})` : `#${row.id}`,
  })

  // 4. Cascading Dropdowns & URL Sync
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
    manualAttendanceApi.getUtils,
    {
      company: { value: company, queryParamKey: 'company_id' },
      location: dropdownFields.location,
      department: dropdownFields.department,
      employee: dropdownFields.employee,
      status: dropdownFields.status,
      date: dropdownFields.date,
    },
    { defaultPageSize: 20 }
  )

  // Ensure date filter is always initialized
  useEffect(() => {
    if (!searchParams.get('date')) {
      patchUrl({ date: todayDhaka() })
    }
  }, [searchParams, patchUrl])

  const selectedDate = useMemo(() => {
    return activeFilters.date || todayDhaka()
  }, [activeFilters.date])

  // 5. Paginated List Fetching (Client-side filtering for Search, but API for status/dept/loc)
  const {
    dataList,
    setDataList,
    pagination,
    setPagination,
    loading: tableLoading,
    apiError,
    setApiError,
    fetchList,
  } = useFetchList(manualAttendanceApi.list, {
    companyId: company,
    date: selectedDate,
    page: pageNo,
    pageSize: pageSize,
    filters: activeFilters,
    passAsObject: true,
    autoFetch: !initLoading,
    mapData: (res) => {
      const employees = res?.paginated_data?.results || []
      return employees.map((emp) => {
        const hasExisting = !!emp.attendance_record?.id
        let checkInTime = ''
        let checkOutTime = ''
        if (emp.attendance_record) {
          const checkIn = emp.attendance_record.check_in_time
          const checkOut = emp.attendance_record.check_out_time
          checkInTime = checkIn
            ? new Date(checkIn).toLocaleTimeString('en-US', {
              hour12: false,
              hour: '2-digit',
              minute: '2-digit',
            })
            : ''
          checkOutTime = checkOut
            ? new Date(checkOut).toLocaleTimeString('en-US', {
              hour12: false,
              hour: '2-digit',
              minute: '2-digit',
            })
            : ''
        }
        return {
          id: emp.attendance_record?.id || emp.employee_id,
          date: selectedDate,
          employee_id: emp.employee_id,
          employee_name: emp.full_name,
          designation: emp.designation?.title || 'Not Assigned',
          department: emp.department?.name || 'Not Assigned',
          location: emp.location?.name || res?.location?.name || 'Not Assigned',
          company: res?.company?.name || 'Not Assigned',
          status: emp.attendance_record?.status || (emp.is_holiday ? 'holiday' : 'absent'),
          check_in_time: checkInTime,
          check_out_time: checkOutTime,
          check_in_location: emp.attendance_record?.check_in_location || '',
          check_out_location: emp.attendance_record?.check_out_location || '',
          workhours: emp.attendance_record?.workhours || 0,
          overtime_hours: emp.attendance_record?.overtime_hours || 0,
          manually_attendance_notes: emp.attendance_record?.manually_attendance_notes || '',
          existing_record: hasExisting,
          is_locked: emp.attendance_record?.is_locked || false,
          leave_id: emp.attendance_record?.leave?.id || null,
          original_leave_id: emp.attendance_record?.leave?.id || null,
          leave_type_name: emp.attendance_record?.leave?.leave_type_name || '',
          applied_for_leave: emp.attendance_record?.leave_details?.applied_for_leave || false,
          leave_link: emp.attendance_record?.leave_details?.link || '',
          applied_for_regularization: emp.attendance_record?.regularization_details?.applied_for_regularization || false,
          regularization_link: emp.attendance_record?.regularization_details?.link || '',
          employee_eligible_leave_policies: emp.employee_eligible_leave_policies || [],
        }
      })
    },
    mapPagination: (res, pageNum) => {
      const pag = res?.paginated_data
      return {
        currentPage: pag?.current_page ?? 1,
        totalPage: pag?.total_pages ?? 1,
        previousPage: pag?.previous,
        nextPage: pag?.next,
        totalRecords: pag?.count ?? 0,
      }
    },
  })

  // Silent refresh helper to sync list data without triggering a table-wide loading spinner
  const fetchListSilent = async () => {
    if (!company || !selectedDate) return
    try {
      const res = await manualAttendanceApi.list({
        companyId: company,
        date: selectedDate,
        page: pageNo,
        pageSize: pageSize,
        ...activeFilters,
      })
      const employees = res?.paginated_data?.results || []
      const mapped = employees.map((emp) => {
        const hasExisting = !!emp.attendance_record?.id
        let checkInTime = ''
        let checkOutTime = ''
        if (emp.attendance_record) {
          const checkIn = emp.attendance_record.check_in_time
          const checkOut = emp.attendance_record.check_out_time
          checkInTime = checkIn
            ? new Date(checkIn).toLocaleTimeString('en-US', {
              hour12: false,
              hour: '2-digit',
              minute: '2-digit',
            })
            : ''
          checkOutTime = checkOut
            ? new Date(checkOut).toLocaleTimeString('en-US', {
              hour12: false,
              hour: '2-digit',
              minute: '2-digit',
            })
            : ''
        }
        return {
          id: emp.attendance_record?.id || emp.employee_id,
          date: selectedDate,
          employee_id: emp.employee_id,
          employee_name: emp.full_name,
          designation: emp.designation?.title || 'Not Assigned',
          department: emp.department?.name || 'Not Assigned',
          location: emp.location?.name || res?.location?.name || 'Not Assigned',
          company: res?.company?.name || 'Not Assigned',
          status: emp.attendance_record?.status || (emp.is_holiday ? 'holiday' : 'absent'),
          check_in_time: checkInTime,
          check_out_time: checkOutTime,
          check_in_location: emp.attendance_record?.check_in_location || '',
          check_out_location: emp.attendance_record?.check_out_location || '',
          workhours: emp.attendance_record?.workhours || 0,
          overtime_hours: emp.attendance_record?.overtime_hours || 0,
          manually_attendance_notes: emp.attendance_record?.manually_attendance_notes || '',
          existing_record: hasExisting,
          is_locked: emp.attendance_record?.is_locked || false,
          leave_id: emp.attendance_record?.leave?.id || null,
          original_leave_id: emp.attendance_record?.leave?.id || null,
          leave_type_name: emp.attendance_record?.leave?.leave_type_name || '',
          applied_for_leave: emp.attendance_record?.leave_details?.applied_for_leave || false,
          leave_link: emp.attendance_record?.leave_details?.link || '',
          applied_for_regularization: emp.attendance_record?.regularization_details?.applied_for_regularization || false,
          regularization_link: emp.attendance_record?.regularization_details?.link || '',
          employee_eligible_leave_policies: emp.employee_eligible_leave_policies || [],
        }
      })
      setDataList(mapped)
      const pag = res?.paginated_data
      setPagination({
        currentPage: pag?.current_page ?? 1,
        totalPage: pag?.total_pages ?? 1,
        previousPage: pag?.previous,
        nextPage: pag?.next,
        totalRecords: pag?.count ?? 0,
      })
    } catch (err) {
      console.error('Silent refresh failed:', err)
    }
  }

  // Local state for modals & inline edit
  const createModal = useModal()
  const bulkUploadModal = useModal()
  const [bulkUploading, setBulkUploading] = useState(false)
  const [bulkDownloading, setBulkDownloading] = useState(false)
  const [bulkUploadError, setBulkUploadError] = useState('')
  const [preselectedEmployee, setPreselectedEmployee] = useState(null)
  const [modalSubmitting, setModalSubmitting] = useState(false)
  const [bulkResult, setBulkResult] = useState(null)

  // Inline edit state
  const [editingId, setEditingId] = useState(null)
  const [editingData, setEditingData] = useState({
    status: 'present',
    check_in_time: '',
    check_out_time: '',
    check_in_location: '',
    check_out_location: '',
    manually_attendance_notes: '',
    leave_id: '',
  })
  const [leaveTypes, setLeaveTypes] = useState([])
  const statusField = fields.find((f) => f.queryParamKey === 'status')
  const statusOptions = statusField?.options || []

  // Fetch leave types when dynamic edit state requires it
  useEffect(() => {
    if (company && editingId && editingData.status === 'on_leave') {
      manualAttendanceApi
        .getUtils({ company_id: company, leave: 'true' })
        .then((res) => {
          setLeaveTypes(
            (res?.leave?.results || []).map((policy) => ({
              value: policy.id,
              label: policy.leave_type || '',
            }))
          )
        })
        .catch((err) => console.error('Error loading leave types:', err))
    }
  }, [company, editingId, editingData.status])



  const handleOpenBulkUpload = () => {
    setBulkUploadError('')
    bulkUploadModal.show()
  }

  const handleDownloadTemplate = async () => {
    try {
      setBulkDownloading(true)
      setBulkUploadError('')
      await manualAttendanceApi.downloadTemplate(company)
      showToast('Template downloaded successfully', 'success')
    } catch (err) {
      setBulkUploadError(err.message || 'Failed to download template')
      showToast(err.message || 'Failed to download template', 'danger')
    } finally {
      setBulkDownloading(false)
    }
  }

  const handleBulkUpload = async (file) => {
    try {
      setBulkUploading(true)
      setBulkUploadError('')
      const res = await manualAttendanceApi.bulkUpload(company, file)

      if (typeof window !== 'undefined' && window.__pendingInterceptorToasts) {
        window.__pendingInterceptorToasts.forEach((t) => t.cancel())
        window.__pendingInterceptorToasts = []
      }

      showToast(res?.message || 'Bulk upload completed successfully', 'success')
      bulkUploadModal.hide()
      fetchList()
    } catch (err) {
      setBulkUploadError(err.message || 'Failed to upload file')
      showToast(err.message || 'Failed to upload file', 'danger')
    } finally {
      setBulkUploading(false)
    }
  }

  // Handle General Filter-Level Create Action
  const handleGeneralCreate = () => {
    setPreselectedEmployee(null)
    createModal.show()
  }

  // Submit handlers
  const handleCreateSubmit = async (payload) => {
    try {
      setModalSubmitting(true)
      const res = await manualAttendanceApi.bulkUpdate(payload)

      // Cancel automatic success toast from fetch interceptor
      if (typeof window !== 'undefined' && window.__pendingInterceptorToasts) {
        window.__pendingInterceptorToasts.forEach((t) => t.cancel())
        window.__pendingInterceptorToasts = []
      }

      const { summary = {} } = res || {}
      const errorsCount = summary.errors_count || 0
      const successfulCreations = summary.total_created || 0
      const successfulUpdates = summary.total_updated || 0
      const totalSuccessful = successfulCreations + successfulUpdates

      if (errorsCount > 0) {
        setBulkResult(res)
        if (totalSuccessful > 0) {
          showToast(`Bulk Attendance: ${totalSuccessful} successfully processed, ${errorsCount} failed`, 'warning')
        } else {
          showToast('Failed to process bulk attendance records', 'danger')
        }
      } else {
        showToast('All bulk attendance records processed successfully', 'success')
      }

      createModal.hide()
      fetchList()
    } catch (err) {
      showToast(err.message || 'Failed to bulk update attendance records', 'danger')
    } finally {
      setModalSubmitting(false)
    }
  }

  // Inline edit save submit handler
  const handleSaveInline = async (record) => {
    if (!editingData.manually_attendance_notes || !editingData.manually_attendance_notes.trim()) {
      showToast('Remarks/Notes are required', 'danger')
      return
    }
    const isTimeFieldsRequired = !['absent', 'holiday', 'on_leave'].includes(editingData.status)
    if (editingData.status === 'on_leave' && !editingData.leave_id) {
      showToast('Please select a leave type', 'danger')
      return
    }
    if (isTimeFieldsRequired && (!editingData.check_in_time || !editingData.check_out_time)) {
      showToast('Please select both check in and check out times', 'danger')
      return
    }

    const formatTimeForAPI = (timeStr) => {
      if (!timeStr) return null
      if (timeStr.split(':').length === 2) {
        return `${timeStr}:00`
      }
      return timeStr
    }

    if (!record.existing_record) {
      const payload = {
        company_id: Number(company),
        employee_id: record.employee_id,
        date: record.date,
        status: editingData.status,
        check_in_time: formatTimeForAPI(editingData.check_in_time),
        check_out_time: formatTimeForAPI(editingData.check_out_time),
        check_in_location: editingData.check_in_location || null,
        check_out_location: editingData.check_out_location || null,
        manually_attendance_notes: editingData.manually_attendance_notes || null,
      }
      if (editingData.status === 'on_leave') {
        payload.leave_id = editingData.leave_id ? Number(editingData.leave_id) : null
      }

      try {
        setModalSubmitting(true)
        const res = await manualAttendanceApi.create(payload)

        // Cancel automatic success toast from fetch interceptor
        if (typeof window !== 'undefined' && window.__pendingInterceptorToasts) {
          window.__pendingInterceptorToasts.forEach((t) => t.cancel())
          window.__pendingInterceptorToasts = []
        }

        showToast(res?.message || 'Attendance record created successfully', 'success')
        setEditingId(null)

        // Optimistically update the list locally to trigger row re-render immediately
        setDataList((prev) =>
          prev.map((item) => {
            if (item.employee_id === record.employee_id) {
              return {
                ...item,
                status: editingData.status,
                check_in_time: editingData.check_in_time,
                check_out_time: editingData.check_out_time,
                check_in_location: editingData.check_in_location || '',
                check_out_location: editingData.check_out_location || '',
                manually_attendance_notes: editingData.manually_attendance_notes || '',
                existing_record: true,
                leave_id: editingData.leave_id || null,
              }
            }
            return item
          })
        )

        // Silent refresh in background to fetch updated calculated metrics (like workhours/overtime)
        fetchListSilent()
      } catch (err) {
        showToast(err.message || 'Failed to create attendance record', 'danger')
      } finally {
        setModalSubmitting(false)
      }
      return
    }

    const payload = {
      employee_id: record.employee_id,
      date: record.date,
      status: editingData.status,
      check_in_time: formatTimeForAPI(editingData.check_in_time),
      check_out_time: formatTimeForAPI(editingData.check_out_time),
      check_in_location: editingData.check_in_location || null,
      check_out_location: editingData.check_out_location || null,
      manually_attendance_notes: editingData.manually_attendance_notes || null,
      notes: null,
    }

    const originalStatus = record.status
    const originalLeaveId = record.original_leave_id || record.leave_id

    if (originalStatus === 'on_leave' && editingData.status !== 'on_leave') {
      payload.old_leave_id = originalLeaveId ? Number(originalLeaveId) : null
    } else if (originalStatus !== 'on_leave' && editingData.status === 'on_leave') {
      payload.new_leave_id = editingData.leave_id ? Number(editingData.leave_id) : null
    } else if (originalStatus === 'on_leave' && editingData.status === 'on_leave') {
      payload.old_leave_id = originalLeaveId ? Number(originalLeaveId) : null
      payload.new_leave_id = editingData.leave_id ? Number(editingData.leave_id) : null
    }

    try {
      setModalSubmitting(true)
      await manualAttendanceApi.update(payload)
      showToast('Attendance record updated successfully', 'success')
      setEditingId(null)

      // Optimistically update the list locally to trigger row re-render immediately
      setDataList((prev) =>
        prev.map((item) => {
          if (item.employee_id === record.employee_id) {
            return {
              ...item,
              status: editingData.status,
              check_in_time: editingData.check_in_time,
              check_out_time: editingData.check_out_time,
              check_in_location: editingData.check_in_location || '',
              check_out_location: editingData.check_out_location || '',
              manually_attendance_notes: editingData.manually_attendance_notes || '',
              existing_record: true,
              leave_id: editingData.leave_id || null,
            }
          }
          return item
        })
      )

      // Silent refresh in background to fetch updated calculated metrics (like workhours/overtime)
      fetchListSilent()
    } catch (err) {
      showToast(err.message || 'Failed to update attendance record', 'danger')
    } finally {
      setModalSubmitting(false)
    }
  }

  // Table columns & actions setup
  const { columns, actions } = useManualAttendanceTableConfig({
    companyId: company,
    can,
    editingId,
    setEditingId,
    editingData,
    setEditingData,
    leaveTypes,
    onSaveInline: handleSaveInline,
    submittingInline: modalSubmitting,
    onHistory: recordActions.recordHistoryModal.show,
    statusOptions,
  })

  const selectedEmployeeLabel = useMemo(() => {
    if (!activeFilters.employee_id) return ''
    const emp = dataList.find((e) => e.employee_id === activeFilters.employee_id)
    return emp ? `${emp.employee_id} - ${emp.employee_name}` : `ID: ${activeFilters.employee_id}`
  }, [dataList, activeFilters.employee_id])

  // Client-side search logic to search within the fetched list
  const filteredData = useMemo(() => {
    if (!searchText.trim()) return dataList
    const term = searchText.toLowerCase().trim()
    return dataList.filter(
      (item) =>
        item.employee_name?.toLowerCase().includes(term) ||
        item.employee_id?.toString().toLowerCase().includes(term)
    )
  }, [dataList, searchText])

  return (
    <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
      <>
        <style>{`
          .text-underline-hover:hover {
            text-decoration: underline !important;
            text-underline-offset: 4px;
          }
        `}</style>
        <ModuleStateGuard
          apiError={apiError}
          setApiError={setApiError}
          initLoading={permissionsLoading || initLoading}
          subName="Attendance"
          title="Manual Attendance"
        >
          <PageTitle title="Manual Attendance" />

          <Row>
            <Col xl={12}>
              <ManualAttendanceFilters
                companyOptions={companies}
                company={company}
                onCompanyChange={handleCompanyChange}
                fields={fields}
                filters={activeFilters}
                onFilterChange={handleFilterChange}
                onResetFilters={handleClearFilters}
                activeFilterCount={activeFilterCount}
                appliedFilters={appliedFilters}
                canCreate={can.create}
                canUpdate={can.update}
                onCreateClick={handleGeneralCreate}
                canBulkUpload={can.bulkUpload}
                onBulkUploadClick={handleOpenBulkUpload}
                selectedEmployeeLabel={selectedEmployeeLabel}
                onShowHistory={recordActions.modelHistoryModal.show}
                canShowHistory={can.auditViewModel}
              />

              <SmartTableSection
                guideId="manual-attendance.list"
                data={filteredData}
                columns={columns}
                actions={actions}
                can={can}
                pagination={pagination}
                tableLoading={tableLoading}
                searchText={searchText}
                onSearchChange={setSearchText}
                searchPlaceholder="Search by employee name, id..."
                pageSize={pageSize}
                onPageSizeChange={(size) => patchUrl({ page_size: String(size), page: '1' })}
                onPageChange={(p) => patchUrl({ page: String(p) })}
                company={company}
                isNavigation={false}
                onRowClick={(record) => {
                  if (record.id === editingId || record.is_locked) return
                  const userCanEdit = record?.existing_record ? !!can?.update : !!can?.create
                  if (!userCanEdit) return

                  const parseTime = (timeStr) => {
                    if (!timeStr) return ''
                    const parts = timeStr.split(':')
                    if (parts.length >= 2) {
                      return `${parts[0]}:${parts[1]}`
                    }
                    return timeStr
                  }
                  setEditingId(record.id)
                  setEditingData({
                    status: record.status || 'present',
                    check_in_time: parseTime(record.check_in_time),
                    check_out_time: parseTime(record.check_out_time),
                    check_in_location: record.check_in_location || '',
                    check_out_location: record.check_out_location || '',
                    manually_attendance_notes: record.manually_attendance_notes || '',
                    leave_id: record.original_leave_id || record.leave_id || '',
                  })
                }}
              />
            </Col>
          </Row>

          <CreateManualAttendanceModal
            show={createModal.open}
            onHide={createModal.hide}
            onSubmit={handleCreateSubmit}
            companies={companies}
            companyId={company}
            preselectedDate={selectedDate}
            preselectedEmployee={preselectedEmployee}
            submitting={modalSubmitting}
            locationId={activeFilters.location_id}
            departmentId={activeFilters.department_id}
            statusOptions={statusOptions}
          />



          <BulkAttendanceResultModal
            show={!!bulkResult}
            onHide={() => setBulkResult(null)}
            result={bulkResult}
          />

          <BulkUploadModal
            show={bulkUploadModal.open}
            onHide={bulkUploadModal.hide}
            onDownloadTemplate={handleDownloadTemplate}
            onUpload={handleBulkUpload}
            submitting={bulkUploading}
            downloading={bulkDownloading}
            error={bulkUploadError}
            title="Bulk Upload Attendance"
          />

          <ModuleActionModals recordActions={recordActions} />
        </ModuleStateGuard>
      </>
    </PageAccessGuard>
  )
}

export default ManualAttendancePage