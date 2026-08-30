'use client'

import { useEffect, useState } from 'react'
import { Col, Row } from 'react-bootstrap'
import { useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import useModulePermissions from '@/hooks/useModulePermissions'
import { useModal } from '@/hooks/useModalView'
import { showToast } from '@/utils/toast'
import useFetchList from '@/hooks/useFetchList'
import useModuleFilters from '@/hooks/useModuleFilters'
import useCompanyFilter from '@/hooks/useCompanyFilter'
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions'
import SmartTableSection from '@/components/table/SmartTableSection'

import { manualTaxApi } from './utils/manualTaxApi'
import { useManualTaxTableConfig } from './hooks/useManualTaxTableConfig'
import ManualTaxFilters from './components/ManualTaxFilters'
import CreateManualTaxModal from './modals/CreateManualTaxModal'
import EditManualTaxModal from './modals/EditManualTaxModal'
import ViewManualTaxModal from './modals/ViewManualTaxModal'

export const ManualTaxTab = ({ isTab = false }) => {
  const searchParams = useSearchParams()
  const [submitting, setSubmitting] = useState(false)

  // 1. Permission checks
  const { loading: permissionsLoading, can } = useModulePermissions('manual-tax', [
    'view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'
  ])

  // Company state
  const [company, setCompany] = useState(() => searchParams.get('company') || '')

  // 2. Global Company Filter
  const {
    companies,
    loading: initLoading,
  } = useCompanyFilter(
    async () => {
      try {
        const res = await manualTaxApi.getUtils({ static: 'true' })
        if (res) {
          return res.companies || []
        }
      } catch (err) {
        console.error('Error fetching manual tax utils:', err)
      }
      return []
    },
    {
      onCompanySelected: (id) => {
        setCompany(id)
      },
    }
  )

  // 3. Module filters sync
  const {
    pageNo,
    pageSize,
    searchText,
    setSearchText,
    activeFilters,
    activeFilterCount,
    handleFilterChange,
    handleClearFilters,
    handleCompanyChange: handleCompanyFilterChange,
    handlePageChange,
    handlePageSizeChange,
  } = useModuleFilters({
    selectedCompany: company,
    setSelectedCompany: setCompany,
    filterKeys: ['location_id', 'department_id', 'designation_id', 'employee_id'],
    defaultPageSize: 20,
  })

  // 4. Fetch list hook
  const {
    dataList: manualTaxes,
    pagination,
    loading: tableLoading,
    apiError,
    setApiError,
    fetchList: fetchManualTaxes,
  } = useFetchList(manualTaxApi.list, {
    errorMessage: 'Failed to fetch manual tax records.',
  })

  // Fetch list whenever company, pagination or active filter parameters change
  useEffect(() => {
    if (company && !initLoading) {
      // Map search text to filters if any
      const queryFilters = { ...activeFilters }
      if (searchText) {
        queryFilters.search = searchText
      }
      fetchManualTaxes(company, pageNo, pageSize, queryFilters)
    }
  }, [company, pageNo, pageSize, activeFilters, searchText, fetchManualTaxes, initLoading])

  // Employee options are loaded dynamically by UniversalSearchableDropdown via fetchOptions

  // Modals state
  const createModal = useModal()
  const editModal = useModal()
  const viewModal = useModal()
  const [editingRecord, setEditingRecord] = useState(null)
  const [viewingRecordId, setViewingRecordId] = useState(null)

  const handleOpenView = (record) => {
    setViewingRecordId(record.id)
    viewModal.show()
  }

  const handleCloseView = () => {
    viewModal.hide()
    setViewingRecordId(null)
  }

  const handleOpenEdit = (record) => {
    setEditingRecord(record)
    editModal.show()
  }

  const handleCloseEdit = () => {
    editModal.hide()
    setEditingRecord(null)
  }

  // 5. Standard Record Actions (Delete, Auditing)
  const recordActions = useRecordActions({
    modelName: 'Manual Tax',
    selectedCompany: company,
    deleteApiFn: manualTaxApi.delete,
    historyApiFn: manualTaxApi.getHistory,
    modelHistoryApiFn: manualTaxApi.getModelHistory,
    recordLabel: (row) => row?.employee_name || `#${row?.id}`,
    onDeleteSuccess: () => {
      fetchManualTaxes(company, pageNo, pageSize, activeFilters)
    },
  })

  // 6. Table configuration
  const { columns, actions, searchPlaceholder } = useManualTaxTableConfig({
    onView: handleOpenView,
    onEdit: handleOpenEdit,
    onDelete: recordActions.deleteConfirmModal.show,
    onHistory: recordActions.recordHistoryModal.show,
  })

  // Form Submissions
  const handleCreate = async (data) => {
    setSubmitting(true)
    try {
      await manualTaxApi.create(data)
      showToast('Manual tax record created successfully.', 'success')
      createModal.hide()
      fetchManualTaxes(company, pageNo, pageSize, activeFilters)
    } catch (err) {
      showToast(err.message || 'Failed to create manual tax record.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const handleUpdate = async (id, data) => {
    setSubmitting(true)
    try {
      await manualTaxApi.update(id, data)
      showToast('Manual tax record updated successfully.', 'success')
      handleCloseEdit()
      fetchManualTaxes(company, pageNo, pageSize, activeFilters)
    } catch (err) {
      showToast(err.message || 'Failed to update manual tax record.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <PageAccessGuard featureName="manual-tax" requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || initLoading}
        subName="Payroll Management"
        title="Manual Tax"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}>
        {!isTab && <PageTitle title="Manual Tax" />}

        <Row>
          <Col xl={12}>
            <ManualTaxFilters
              companies={companies}
              company={company}
              onCompanyChange={handleCompanyFilterChange}
              location={activeFilters.location_id || ''}
              onLocationChange={(value) => handleFilterChange('location_id', value)}
              department={activeFilters.department_id || ''}
              onDepartmentChange={(value) => handleFilterChange('department_id', value)}
              designation={activeFilters.designation_id || ''}
              onDesignationChange={(value) => handleFilterChange('designation_id', value)}
              employee={activeFilters.employee_id || ''}
              onEmployeeChange={(value) => handleFilterChange('employee_id', value)}
              onResetFilters={handleClearFilters}
              activeFilterCount={activeFilterCount}
              canCreate={can.create}
              onCreateClick={createModal.show}
              canAuditViewModel={can.auditViewModel}
              onOpenHistory={recordActions.modelHistoryModal.show}
            />

            <SmartTableSection
              title="Manual Tax List"
              columns={columns}
              data={manualTaxes}
              actions={actions}
              can={can}
              company={company}
              loading={tableLoading}
              pagination={pagination}
              onPageChange={handlePageChange}
              onPageSizeChange={handlePageSizeChange}
              onCreateClick={createModal.show}
              searchPlaceholder={searchPlaceholder}
              searchText={searchText}
              searchValue={searchText}
              onSearchChange={setSearchText}
              showSerial={true}
              striped={false}
              bordered={true}
            />
          </Col>
        </Row>

        <CreateManualTaxModal
          show={createModal.open}
          onHide={createModal.hide}
          onSubmit={handleCreate}
          companies={companies}
          companyId={company}
          submitting={submitting}
        />

        <EditManualTaxModal
          show={editModal.open}
          onHide={handleCloseEdit}
          onSubmit={handleUpdate}
          record={editingRecord}
          companies={companies}
          submitting={submitting}
        />

        <ViewManualTaxModal
          show={viewModal.open}
          onHide={handleCloseView}
          recordId={viewingRecordId}
        />

        <ModuleActionModals recordActions={recordActions} />
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}
