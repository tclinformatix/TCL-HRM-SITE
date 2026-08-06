'use client'

import { useEffect, useState, useMemo, useCallback } from 'react'
import { Col, Row } from 'react-bootstrap'
import { useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import useModulePermissions from '@/hooks/useModulePermissions'
import { useModal } from '@/hooks/useModalView'
import { showToast } from '@/utils/toast'
import useFetchList from '@/hooks/useFetchList'
import useCompanyFilter from '@/hooks/useCompanyFilter'
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns'
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions'
import SmartTableSection from '@/components/table/SmartTableSection'

import { employeeSpecificHolidayApi } from './utils/employeeSpecificHolidayApi'
import { useEmployeeSpecificHolidayTableConfig } from './hooks/useEmployeeSpecificHolidayTableConfig'
import EmployeeSpecificHolidayFilters from './components/EmployeeSpecificHolidayFilters'

import CreateEmployeeSpecificHolidayModal from './modals/CreateEmployeeSpecificHolidayModal'
import EditEmployeeSpecificHolidayModal from './modals/EditEmployeeSpecificHolidayModal'
import ViewEmployeeSpecificHolidayModal from './modals/ViewEmployeeSpecificHolidayModal'
import BulkUpdateEmployeeSpecificHolidayModal from './modals/BulkUpdateEmployeeSpecificHolidayModal'

export const EmployeeSpecificHolidayTab = ({ isTab = true }) => {
  const searchParams = useSearchParams()
  const [submitting, setSubmitting] = useState(false)
  const [dayChoices, setDayChoices] = useState([])

  // 1. Permission checks
  const { loading: permissionsLoading, can } = useModulePermissions('employee-specific-holiday', [
    'view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'
  ])

  // Company state
  const [company, setCompany] = useState(() => searchParams.get('company') || '')

  // 2. Global Company Filter
  const {
    companies,
    loading: initLoading,
    handleCompanyChange: handleCompanyFilterChange,
  } = useCompanyFilter(
    async () => {
      try {
        const data = await employeeSpecificHolidayApi.getUtils({ static: 'true' })
        if (data.day_choices) {
          const list = Object.entries(data.day_choices).map(([k, v]) => ({
            value: k,
            label: v
          }))
          setDayChoices(list)
        }
        return data.companies || []
      } catch (err) {
        console.error('Error fetching company utils:', err)
      }
      return []
    },
    {
      onCompanySelected: (id) => {
        setCompany(id)
      },
    }
  )

  // 3. Cascading Dropdown Schema
  const dropdownFields = useMemo(() => ({
    location_id: {
      dependsOn: 'company',
      apiKey: 'location',
      queryParamKey: 'location_id',
      responseKey: 'locations',
      label: 'Location',
      valueKey: 'id',
      labelKey: 'name',
    },
    department_id: {
      dependsOn: 'company',
      optionalDependsOn: 'location_id',
      apiKey: 'department',
      queryParamKey: 'department_id',
      responseKey: 'departments',
      label: 'Department',
      valueKey: 'id',
      labelKey: 'name',
    },
    designation_id: {
      dependsOn: 'company',
      optionalDependsOn: ['location_id', 'department_id'],
      apiKey: 'designation',
      queryParamKey: 'designation_id',
      responseKey: 'designations',
      label: 'Designation',
      valueKey: 'id',
      labelKey: 'title',
    },
    employee_id: {
      dependsOn: 'company',
      optionalDependsOn: ['location_id', 'department_id'],
      apiKey: 'employee',
      queryParamKey: 'employee_id',
      responseKey: 'employees',
      label: 'Employee',
      valueKey: 'employee_id',
      labelKey: (emp) => {
        if (!emp) return ''
        const name = [emp.employee_first_name, emp.employee_middle_name, emp.employee_last_name].filter(Boolean).join(' ')
        return `${name} (ID: ${emp.employee_id})`
      },
    },
  }), [])

  // 4. Cascading Dropdowns & URL sync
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
    handlePageChange,
    handlePageSizeChange,
  } = useDependencyDropdowns(
    employeeSpecificHolidayApi.getUtils,
    {
      company: { value: company, queryParamKey: 'company_id' },
      location_id: dropdownFields.location_id,
      department_id: dropdownFields.department_id,
      designation_id: dropdownFields.designation_id,
      employee_id: dropdownFields.employee_id,
    },
    { defaultPageSize: 20 }
  )

  // 5. Fetch list hook
  const {
    dataList: holidays,
    pagination,
    loading: tableLoading,
    apiError,
    setApiError,
    fetchList: fetchHolidays,
  } = useFetchList(employeeSpecificHolidayApi.list, {
    errorMessage: 'Failed to fetch employee specific holidays.',
    companyId: company,
    page: pageNo,
    pageSize: pageSize,
    filters: activeFilters,
    passAsObject: true,
    autoFetch: !initLoading,
  })

  // 6. Record Actions (delete, history)
  const recordActions = useRecordActions({
    modelName: 'Employee Specific Holiday',
    selectedCompany: company,
    deleteApiFn: employeeSpecificHolidayApi.delete,
    historyApiFn: employeeSpecificHolidayApi.getHistory,
    modelHistoryApiFn: employeeSpecificHolidayApi.getModelHistory,
    recordLabel: (row) => row?.employee_details?.employee_name || `#${row?.id}`,
    onDeleteSuccess: () => {
      fetchHolidays()
    },
  })



  // Modals state
  const createModal = useModal()
  const editModal = useModal()
  const viewModal = useModal()
  const bulkModal = useModal()

  const [selectedHoliday, setSelectedHoliday] = useState(null)

  const handleOpenCreate = () => {
    createModal.show()
  }

  const handleOpenEdit = (record) => {
    setSelectedHoliday(record)
    editModal.show()
  }

  const handleOpenView = (record) => {
    setSelectedHoliday(record)
    viewModal.show()
  }

  const handleOpenBulk = () => {
    bulkModal.show()
  }

  const handleCreate = async (data) => {
    setSubmitting(true)
    try {
      await employeeSpecificHolidayApi.create(data)
      createModal.hide()
      handlePageChange(1)
      fetchHolidays(company)
      showToast('Employee specific holiday created successfully', 'success')
    } catch (error) {
      showToast(error.message || 'Error creating holiday', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const handleUpdate = async (data) => {
    setSubmitting(true)
    try {
      await employeeSpecificHolidayApi.update(selectedHoliday.id, data)
      editModal.hide()
      fetchHolidays(company)
      showToast('Employee specific holiday updated successfully', 'success')
    } catch (error) {
      showToast(error.message || 'Error updating holiday', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const handleBulkUpdate = async (data) => {
    setSubmitting(true)
    try {
      const res = await employeeSpecificHolidayApi.bulkUpdate(data)
      const successCount = res.successful || 0
      const failedCount = res.failed || 0
      showToast(
        `Bulk update completed: ${successCount} successful, ${failedCount} failed`,
        failedCount === 0 ? 'success' : 'warning'
      )
      bulkModal.hide()
      fetchHolidays(company)
    } catch (error) {
      showToast('Error performing bulk update', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  // Table configuration
  const { columns, actions, searchPlaceholder } = useEmployeeSpecificHolidayTableConfig({
    onView: handleOpenView,
    onEdit: handleOpenEdit,
    onDelete: recordActions.deleteConfirmModal.show,
    onHistory: recordActions.recordHistoryModal.show,
  })

  return (
    <PageAccessGuard featureName="employee-specific-holiday" requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || initLoading}
        subName="Attendance"
        title="Employee Specific Holiday"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      >
        {!isTab && <PageTitle title="Employee Specific Holiday" />}

        <Row>
          <Col xl={12}>
            <EmployeeSpecificHolidayFilters
              companies={companies}
              company={company}
              onCompanyChange={handleCompanyFilterChange}
              fields={fields}
              onFilterChange={handleFilterChange}
              onResetFilters={handleClearFilters}
              isResetDisabled={!company && activeFilterCount === 0}
              canCreate={can.create}
              onCreateClick={handleOpenCreate}
              onBulkUpdateClick={handleOpenBulk}
              canAuditViewModel={can.auditViewModel}
              onOpenHistory={recordActions.modelHistoryModal.show}
              activeFilterCount={activeFilterCount}
              appliedFilters={appliedFilters}
            />

            <SmartTableSection
              title="Employee Specific Holidays List"
              columns={columns}
              data={holidays}
              actions={actions}
              can={can}
              company={company}
              tableLoading={tableLoading}
              pagination={pagination}
              onPageChange={handlePageChange}
              onPageSizeChange={handlePageSizeChange}
              onRowClick={handleOpenView}
              searchPlaceholder={searchPlaceholder}
              searchValue={searchText}
              onSearchChange={setSearchText}
              showSerial={true}
              striped={false}
              bordered={true}
            />
          </Col>
        </Row>

        {/* Add Modal */}
        <CreateEmployeeSpecificHolidayModal
          show={createModal.open}
          onHide={createModal.hide}
          onSubmit={handleCreate}
          companyId={company}
          dayChoices={dayChoices}
          submitting={submitting}
        />

        {/* Edit Modal */}
        <EditEmployeeSpecificHolidayModal
          show={editModal.open}
          onHide={editModal.hide}
          onSubmit={handleUpdate}
          record={selectedHoliday}
          dayChoices={dayChoices}
          submitting={submitting}
        />

        {/* View Modal */}
        <ViewEmployeeSpecificHolidayModal
          show={viewModal.open}
          onHide={viewModal.hide}
          record={selectedHoliday}
        />

        {/* Bulk Update Modal */}
        <BulkUpdateEmployeeSpecificHolidayModal
          show={bulkModal.open}
          onHide={bulkModal.hide}
          onSubmit={handleBulkUpdate}
          companies={companies}
          dayChoices={dayChoices}
          companyId={company}
          submitting={submitting}
        />

        {/* Global Action Modals */}
        <ModuleActionModals recordActions={recordActions} />
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default EmployeeSpecificHolidayTab
