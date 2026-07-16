'use client'

import React from 'react'
import { useModal } from '@/hooks/useModalView'
import { workOrderApi } from '../../../utils/constructionApi'
import AccessDeniedView from '@/components/guards/AccessDeniedView'
import SmartTableSection from '@/components/table/SmartTableSection'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import useModulePermissions from '@/hooks/useModulePermissions'
import useFetchList from '@/hooks/useFetchList'
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions'
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns'

// Sub-components, hooks & modals
import WorkOrdersFilters from './components/WorkOrdersFilters'
import useWorkOrdersTableConfig from './hooks/useWorkOrdersTableConfig'
import CreateWorkOrderModal from './modals/CreateWorkOrderModal'
import { showToast } from '@/utils/toast'

const WorkOrdersTab = ({ companyId, projectOptions }) => {
  const { loading: permissionsLoading, can } = useModulePermissions('construction-subcontracts')

  const {
    fields,
    handleFilterChange,
    handleClearFilters,
    searchText,
    setSearchText,
    pageNo,
    pageSize,
    activeFilters,
    activeFilterCount,
    appliedFilters,
    optionMaps,
    handlePageChange,
    handlePageSizeChange,
  } = useDependencyDropdowns(workOrderApi.getUtils, {
    company: {
      value: companyId,
      queryParamKey: 'company_id',
    },
    project: {
      dependsOn: 'company',
      apiKey: 'project',
      queryParamKey: 'project_code',
      label: 'Project',
      valueKey: 'project_code',
      labelKey: (item) => `${item.project_name} (${item.project_code})`,
    },
    status: {
      apiKey: 'static',
      responseKey: 'status',
      queryParamKey: 'status',
      label: 'Status',
      valueKey: 'id',
      labelKey: 'name',
    },
    issued_to_type: {
      apiKey: 'static',
      responseKey: 'issued_to_type',
      queryParamKey: 'issued_to_type',
      label: 'Issued To Type',
      valueKey: 'id',
      labelKey: 'name',
    },
  })

  const {
    dataList: rows,
    pagination,
    loading,
    apiError,
    setApiError,
    fetchList: fetchWorkOrders,
  } = useFetchList(
    (compId, size, pageNum, activeFlts) => {
      return workOrderApi.list({
        company_id: compId,
        page: pageNum,
        page_size: size,
        project_code: activeFlts.project_code || undefined,
        status: activeFlts.status || undefined,
        issued_to_type: activeFlts.issued_to_type || undefined,
      })
    },
    {
      companyId: companyId,
      page: pageNo,
      pageSize: pageSize,
      filters: {
        project_code: activeFilters.project_code || undefined,
        status: activeFilters.status || undefined,
        issued_to_type: activeFilters.issued_to_type || undefined,
      },
      autoFetch: !permissionsLoading && !!companyId,
      passAsObject: false,
      errorMessage: 'Failed to load work orders.',
    }
  )

  const createModal = useModal()

  const recordActions = useRecordActions({
    modelName: 'WorkOrder',
    selectedCompany: companyId,
    urlCompanyKey: 'company_id',
    deleteApiFn: workOrderApi.remove,
    historyApiFn: workOrderApi.getHistory,
    modelHistoryApiFn: workOrderApi.getModelHistory,
    onDeleteSuccess: () => {
      load()
    },
    recordLabel: (r) => r.wo_no || `#${r.id}`,
  })

  const load = () => fetchWorkOrders(companyId, pageNo, pageSize, activeFilters)

  const onCreate = () => {
    createModal.show()
  }

  const handleIssue = async (row) => {
    try {
      await workOrderApi.issue(row.id)
      showToast('Work order issued.', 'success')
      load()
    } catch (err) {
      showToast(err.message || 'Failed to issue work order.', 'danger')
    }
  }

  const { columns, actions } = useWorkOrdersTableConfig({
    onDelete: recordActions.deleteConfirmModal.show,
    onHistory: recordActions.recordHistoryModal.show,
    onIssue: handleIssue,
    optionMaps,
    can,
  })

  if (!can.view && !permissionsLoading) {
    return <AccessDeniedView tabName="Work Orders" />
  }

  return (
    <ModuleStateGuard
      apiError={apiError}
      setApiError={setApiError}
      initLoading={permissionsLoading}
      subName="Planning & Forecasting"
      title="Work Orders"
      message="Checking permissions…"
    >
      <WorkOrdersFilters
        fields={fields}
        filterKeys={['project_code', 'status', 'issued_to_type']}
        activeFilterCount={activeFilterCount}
        appliedFilters={appliedFilters}
        handleFilterChange={handleFilterChange}
        handleClearFilters={handleClearFilters}
        showCreate={can.create}
        onCreate={onCreate}
        createDisabled={!companyId}
        showHistory={can.auditViewModel}
        onHistory={recordActions.modelHistoryModal.show}
      />

      <SmartTableSection
        label="Work Orders List"
        data={rows}
        columns={columns}
        actions={actions}
        can={can}
        pagination={pagination}
        tableLoading={loading}
        searchText={searchText}
        onSearchChange={setSearchText}
        searchPlaceholder="Search work orders..."
        pageSize={pageSize}
        onPageSizeChange={handlePageSizeChange}
        onPageChange={handlePageChange}
        company={companyId}
        emptyText="No work orders yet."
        selectCompanyText="Select a company first to view work orders."
      />

      <CreateWorkOrderModal
        show={createModal.open}
        onHide={createModal.hide}
        companyId={companyId}
        projectOptions={projectOptions}
        onSaved={load}
      />

      <ModuleActionModals recordActions={recordActions} />
    </ModuleStateGuard>
  )
}

export default WorkOrdersTab
