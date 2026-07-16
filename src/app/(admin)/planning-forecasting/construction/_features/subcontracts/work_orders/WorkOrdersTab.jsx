'use client'

import React, { useCallback, useState } from 'react'
import { useModal } from '@/hooks/useModalView'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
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
import EditWorkOrderModal from './modals/EditWorkOrderModal'
import ViewWorkOrderModal from './modals/ViewWorkOrderModal'
import { showToast } from '@/utils/toast'

const WorkOrdersTab = ({ companyId }) => {
  const { loading: permissionsLoading, can } = useModulePermissions('subcontract-work-orders')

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
      searchParam: 'project_search',
      label: 'Project',
      valueKey: 'project_code',
      labelKey: (item) => `${item.project_name} (${item.project_code})`,
    },
    package: {
      dependsOn: 'project',
      apiKey: 'subcontractor_package',
      queryParamKey: 'package',
      searchParam: 'subcontractor_package_search',
      label: 'Package',
      valueKey: 'id',
      labelKey: (item) => `${item.title} (${item.package_no})`,
    },
    status: {
      apiKey: 'static',
      responseKey: 'status',
      queryParamKey: 'status',
      label: 'Status',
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
        package: activeFlts.package || undefined,
      })
    },
    {
      companyId: companyId,
      page: pageNo,
      pageSize: pageSize,
      filters: {
        project_code: activeFilters.project_code || undefined,
        status: activeFilters.status || undefined,
        package: activeFilters.package || undefined,
      },
      autoFetch: !permissionsLoading && !!companyId,
      passAsObject: false,
      errorMessage: 'Failed to load work orders.',
    }
  )

  const createModal = useModal()
  const editModal = useModal()
  const viewModal = useModal()
  const issueConfirmModal = useModal()
  const [selectedWorkOrder, setSelectedWorkOrder] = useState(null)
  const [editWorkOrder, setEditWorkOrder] = useState(null)
  const [viewWorkOrderId, setViewWorkOrderId] = useState(null)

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

  const handleIssueClick = (row) => {
    setSelectedWorkOrder(row)
    issueConfirmModal.show()
  }

  const handleConfirmIssue = async () => {
    if (!selectedWorkOrder) return
    issueConfirmModal.hide()
    try {
      await workOrderApi.issue(selectedWorkOrder.id)
      showToast('Work order issued successfully.', 'success')
      load()
    } catch (err) {
      showToast(err.message || 'Failed to issue work order.', 'danger')
    }
  }

  const onViewDetails = useCallback((row) => {
    setViewWorkOrderId(row.id)
    viewModal.show()
  }, [viewModal])

  const handleEditClick = useCallback((row) => {
    setEditWorkOrder(row)
    editModal.show()
  }, [editModal])

  const { columns, actions } = useWorkOrdersTableConfig({
    onView: onViewDetails,
    onEdit: handleEditClick,
    onDelete: recordActions.deleteConfirmModal.show,
    onHistory: recordActions.recordHistoryModal.show,
    onIssue: handleIssueClick,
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
        filterKeys={['project_code', 'package', 'status']}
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
        onRowClick={onViewDetails}
        emptyText="No work orders yet."
        selectCompanyText="Select a company first to view work orders."
      />

      <CreateWorkOrderModal
        show={createModal.open}
        onHide={createModal.hide}
        companyId={companyId}
        onSaved={load}
      />

      <ActionConfirmModal
        show={issueConfirmModal.open}
        onHide={issueConfirmModal.hide}
        onConfirm={handleConfirmIssue}
        title="Issue Work Order"
        message={`Are you sure you want to issue the work order ${selectedWorkOrder?.wo_no || '#' + selectedWorkOrder?.id}? Once issued, it will lock work order specifications and become active for site execution/measurements.`}
        actionName="Issue Work Order"
        variant="success"
        icon="solar:plain-broken"
      />

      <ModuleActionModals recordActions={recordActions} />

      <EditWorkOrderModal
        show={editModal.open}
        onHide={() => {
          editModal.hide()
          setEditWorkOrder(null)
        }}
        detail={editWorkOrder}
        onSaved={load}
      />

      <ViewWorkOrderModal
        show={viewModal.open}
        onHide={() => {
          viewModal.hide()
          setViewWorkOrderId(null)
        }}
        workOrderId={viewWorkOrderId}
        onSaved={load}
      />
    </ModuleStateGuard>
  )
}

export default WorkOrdersTab
