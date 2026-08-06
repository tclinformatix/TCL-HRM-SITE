'use client'

import { useEffect, useState, useMemo, useCallback } from 'react'
import { Col, Row } from 'react-bootstrap'
import { useSearchParams, useRouter } from 'next/navigation'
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

import { overtimeRecordApi } from './utils/overtimeRecordApi'
import { useOvertimeRecordTableConfig } from './hooks/useOvertimeRecordTableConfig'
import OvertimeRecordFilters from './components/OvertimeRecordFilters'

import CreateEditOvertimeRecordModal from './modals/CreateEditOvertimeRecordModal'

export const OvertimeRecordTab = ({ isTab = true }) => {
  const searchParams = useSearchParams()
  const router = useRouter()
  const [submitting, setSubmitting] = useState(false)

  // 1. Permission checks
  const { loading: permissionsLoading, can } = useModulePermissions('overtime-record', [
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
        const data = await overtimeRecordApi.getUtils({ static: 'true' })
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

  // 3. Dropdowns config
  const dropdownFields = useMemo(() => ({
    overtime_type_id: {
      dependsOn: 'company',
      apiKey: 'overtime_type',
      queryParamKey: 'overtime_type_id',
      responseKey: 'overtime_type',
      label: 'Overtime Type',
      valueKey: 'id',
      labelKey: (ot) => `${ot.overtime_name} (${ot.overtime_code})`,
    },
    employee_id: {
      dependsOn: 'company',
      apiKey: 'employee',
      queryParamKey: 'employee_id',
      responseKey: 'employees',
      label: 'Employee',
      valueKey: 'employee_id',
      searchParam: 'employee_search',
      pageParam: 'employees_page',
      labelKey: (emp) => {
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
    handleClearFilters: baseClearFilters,
    searchText,
    setSearchText,
    pageNo,
    pageSize,
    activeFilters,
    activeFilterCount,
    handlePageChange,
    handlePageSizeChange,
    patchUrl,
  } = useDependencyDropdowns(
    overtimeRecordApi.getUtils,
    {
      company: { value: company, queryParamKey: 'company_id' },
      overtime_type_id: dropdownFields.overtime_type_id,
      employee_id: dropdownFields.employee_id,
    },
    { defaultPageSize: 20 }
  )

  // Status Filter Sync
  const status = searchParams.get('status') || ''
  const handleStatusChange = (val) => {
    patchUrl({ status: val, page: '1' })
  }

  const handleResetFilters = () => {
    baseClearFilters()
    // Explicitly clear status in the url
    patchUrl({ status: '' }, ['status'])
  }

  // 5. Fetch list hook
  const {
    dataList: overtimeRecords,
    pagination,
    loading: tableLoading,
    apiError,
    setApiError,
    fetchList: fetchOvertimeRecords,
  } = useFetchList(overtimeRecordApi.list, {
    errorMessage: 'Failed to fetch overtime records.',
    companyId: company,
    page: pageNo,
    pageSize: pageSize,
    filters: { ...activeFilters, status },
    passAsObject: true,
    autoFetch: !initLoading,
  })

  // 6. Record Actions (delete, history)
  const recordActions = useRecordActions({
    modelName: 'Overtime Record',
    selectedCompany: company,
    deleteApiFn: overtimeRecordApi.delete,
    historyApiFn: overtimeRecordApi.getHistory,
    modelHistoryApiFn: overtimeRecordApi.getModelHistory,
    recordLabel: (row) => `${row?.employee_name || 'Record'} (${row?.overtime_date})`,
    onDeleteSuccess: () => {
      fetchOvertimeRecords()
    },
  })

  // Modals state
  const createModal = useModal()
  const editModal = useModal()

  const [selectedOvertimeRecord, setSelectedOvertimeRecord] = useState(null)

  const handleOpenView = (record) => {
    router.push(`/attendance/overtime-record/${record.id}?company=${company}`)
  }

  const handleOpenEdit = (record) => {
    setSelectedOvertimeRecord(record)
    editModal.show()
  }

  const handleCreate = async (data) => {
    setSubmitting(true)
    try {
      await overtimeRecordApi.create(data)
      createModal.hide()
      handlePageChange(1)
      fetchOvertimeRecords()
      showToast('Overtime Record created successfully!', 'success')
    } catch (error) {
      showToast(error.message, 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const handleUpdate = async (data) => {
    setSubmitting(true)
    try {
      await overtimeRecordApi.update(selectedOvertimeRecord.id, data)
      editModal.hide()
      fetchOvertimeRecords()
      showToast('Overtime Record updated successfully!', 'success')
    } catch (error) {
      showToast(error.message, 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  // Table Config
  const { columns, actions, searchPlaceholder } = useOvertimeRecordTableConfig({
    onView: handleOpenView,
    onEdit: handleOpenEdit,
    onDelete: recordActions.deleteConfirmModal.show,
    onHistory: recordActions.recordHistoryModal.show,
  })

  return (
    <PageAccessGuard featureName="overtime-record" requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || initLoading}
        subName="Attendance"
        title="Overtime Record"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      >
        {!isTab && <PageTitle title="Overtime Record" />}

        <Row>
          <Col xl={12}>
            <OvertimeRecordFilters
              companies={companies}
              company={company}
              onCompanyChange={handleCompanyFilterChange}
              status={status}
              onStatusChange={handleStatusChange}
              fields={fields}
              onFilterChange={handleFilterChange}
              onResetFilters={handleResetFilters}
              isResetDisabled={!company && activeFilterCount === 0}
              canCreate={can.create}
              onCreateClick={createModal.show}
              canAuditViewModel={can.auditViewModel}
              onOpenHistory={recordActions.modelHistoryModal.show}
              activeFilterCount={activeFilterCount}
              appliedFilters={appliedFilters}
            />
          </Col>
        </Row>

        <Row className="mt-3">
          <Col xl={12}>
            <SmartTableSection
              columns={columns}
              data={overtimeRecords}
              actions={actions}
              pagination={pagination}
              loading={tableLoading}
              onPageChange={handlePageChange}
              onPageSizeChange={handlePageSizeChange}
              searchPlaceholder={searchPlaceholder}
              searchText={searchText}
              onSearchChange={setSearchText}
              onRowClick={handleOpenView}
            />
          </Col>
        </Row>

        {/* Modals */}
        {createModal.open && (
          <CreateEditOvertimeRecordModal
            show={createModal.open}
            onHide={createModal.hide}
            onSubmit={handleCreate}
            companyId={company}
            submitting={submitting}
          />
        )}

        {editModal.open && selectedOvertimeRecord && (
          <CreateEditOvertimeRecordModal
            show={editModal.open}
            onHide={editModal.hide}
            onSubmit={handleUpdate}
            record={selectedOvertimeRecord}
            companyId={company}
            submitting={submitting}
          />
        )}

        {/* Action confirmation and audit modals */}
        <ModuleActionModals actions={recordActions} />
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default OvertimeRecordTab
