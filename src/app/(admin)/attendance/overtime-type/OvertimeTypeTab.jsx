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

import { overtimeTypeApi } from './utils/overtimeTypeApi'
import { useOvertimeTypeTableConfig } from './hooks/useOvertimeTypeTableConfig'
import OvertimeTypeFilters from './components/OvertimeTypeFilters'

import CreateEditOvertimeTypeModal from './modals/CreateEditOvertimeTypeModal'
import ViewOvertimeTypeModal from './modals/ViewOvertimeTypeModal'

export const OvertimeTypeTab = ({ isTab = true }) => {
  const searchParams = useSearchParams()
  const [submitting, setSubmitting] = useState(false)

  // 1. Permission checks
  const { loading: permissionsLoading, can } = useModulePermissions('overtime-type', [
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
        const data = await overtimeTypeApi.getUtils({ static: 'true' })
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

  // 3. Dropdowns & URL sync (For searching/paging)
  const {
    appliedFilters,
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
    overtimeTypeApi.getUtils,
    {
      company: { value: company, queryParamKey: 'company_id' },
    },
    { defaultPageSize: 20 }
  )

  // 4. Fetch list hook
  const {
    dataList: overtimeTypes,
    pagination,
    loading: tableLoading,
    apiError,
    setApiError,
    fetchList: fetchOvertimeTypes,
  } = useFetchList(overtimeTypeApi.list, {
    errorMessage: 'Failed to fetch overtime types.',
    companyId: company,
    page: pageNo,
    pageSize: pageSize,
    filters: activeFilters,
    passAsObject: true,
    autoFetch: !initLoading,
  })

  // 5. Record Actions (delete, history)
  const recordActions = useRecordActions({
    modelName: 'Overtime Type',
    selectedCompany: company,
    deleteApiFn: overtimeTypeApi.delete,
    historyApiFn: overtimeTypeApi.getHistory,
    modelHistoryApiFn: overtimeTypeApi.getModelHistory,
    recordLabel: (row) => row?.overtime_name || `#${row?.id}`,
    onDeleteSuccess: () => {
      fetchOvertimeTypes()
    },
  })

  // Modals state
  const createModal = useModal()
  const editModal = useModal()
  const viewModal = useModal()

  const [selectedOvertimeType, setSelectedOvertimeType] = useState(null)

  const handleOpenView = (record) => {
    setSelectedOvertimeType(record)
    viewModal.show()
  }

  const handleOpenEdit = (record) => {
    setSelectedOvertimeType(record)
    editModal.show()
  }

  const handleCreate = async (data) => {
    setSubmitting(true)
    try {
      await overtimeTypeApi.create(data)
      createModal.hide()
      handlePageChange(1)
      fetchOvertimeTypes()
      showToast('Overtime Type created successfully!', 'success')
    } catch (error) {
      showToast(error.message, 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const handleUpdate = async (data) => {
    setSubmitting(true)
    try {
      await overtimeTypeApi.update(selectedOvertimeType.id, data)
      editModal.hide()
      fetchOvertimeTypes()
      showToast('Overtime Type updated successfully!', 'success')
    } catch (error) {
      showToast(error.message, 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  // Table Config
  const { columns, actions, searchPlaceholder } = useOvertimeTypeTableConfig({
    onView: handleOpenView,
    onEdit: handleOpenEdit,
    onDelete: recordActions.deleteConfirmModal.show,
    onHistory: recordActions.recordHistoryModal.show,
  })

  return (
    <PageAccessGuard featureName="overtime-type" requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || initLoading}
        subName="Attendance"
        title="Overtime Type"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      >
        {!isTab && <PageTitle title="Overtime Type" />}

        <Row>
          <Col xl={12}>
            <OvertimeTypeFilters
              companies={companies}
              company={company}
              onCompanyChange={handleCompanyFilterChange}
              onResetFilters={handleClearFilters}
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
              data={overtimeTypes}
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

        {/* Modal Declarations */}
        {createModal.open && (
          <CreateEditOvertimeTypeModal
            show={createModal.open}
            onHide={createModal.hide}
            onSubmit={handleCreate}
            companies={companies}
            preselectedCompany={company}
            submitting={submitting}
          />
        )}

        {editModal.open && selectedOvertimeType && (
          <CreateEditOvertimeTypeModal
            show={editModal.open}
            onHide={editModal.hide}
            onSubmit={handleUpdate}
            record={selectedOvertimeType}
            companies={companies}
            preselectedCompany={company}
            submitting={submitting}
          />
        )}

        {viewModal.open && (
          <ViewOvertimeTypeModal
            show={viewModal.open}
            onHide={viewModal.hide}
            record={selectedOvertimeType}
          />
        )}

        {/* Action confirmation and audit modals */}
        <ModuleActionModals actions={recordActions} />
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default OvertimeTypeTab
