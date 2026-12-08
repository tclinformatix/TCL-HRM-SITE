'use client';

import { useCallback, useState } from 'react';
import { Alert } from 'react-bootstrap';
import { ActionConfirmModal, SmartTableSection, showToast, useWorkspaceScope } from '@/core';
import { useModal } from '@/hooks/useModalView';
import useFetchList from '@/hooks/useFetchList';
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';
import ConstructionFilterBar from '../../../_shared/ConstructionFilterBar';
import { workOrderApi } from '../../../utils/constructionApi';
import useWorkOrdersTableConfig from './hooks/useWorkOrdersTableConfig';
import WorkOrderModal from './modals/WorkOrderModal';
import ViewWorkOrderModal from './modals/ViewWorkOrderModal';

const WorkOrdersTab = () => {
  const { companyId, can } = useWorkspaceScope();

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
  });

  const {
    dataList: rows,
    pagination,
    loading,
    apiError,
    setApiError,
    fetchList: fetchWorkOrders,
  } = useFetchList(
    (compId, size, pageNum, activeFlts) =>
      workOrderApi.list({
        company_id: compId,
        page: pageNum,
        page_size: size,
        project_code: activeFlts.project_code || undefined,
        status: activeFlts.status || undefined,
        package: activeFlts.package || undefined,
      }),
    {
      companyId,
      page: pageNo,
      pageSize,
      filters: {
        project_code: activeFilters.project_code || undefined,
        status: activeFilters.status || undefined,
        package: activeFilters.package || undefined,
      },
      autoFetch: Boolean(companyId),
      passAsObject: false,
      errorMessage: 'Failed to load work orders.',
    }
  );

  const formModal = useModal();
  const viewModal = useModal();
  const issueConfirmModal = useModal();
  const [selectedWorkOrder, setSelectedWorkOrder] = useState(null);
  const [editingWorkOrder, setEditingWorkOrder] = useState(null);
  const [viewWorkOrderId, setViewWorkOrderId] = useState(null);

  const load = () => fetchWorkOrders(companyId, pageNo, pageSize, activeFilters);

  const recordActions = useRecordActions({
    modelName: 'WorkOrder',
    selectedCompany: companyId,
    urlCompanyKey: 'company_id',
    deleteApiFn: workOrderApi.remove,
    historyApiFn: workOrderApi.getHistory,
    modelHistoryApiFn: workOrderApi.getModelHistory,
    onDeleteSuccess: () => {
      load();
    },
    recordLabel: (r) => r.wo_no || `#${r.id}`,
  });

  const onCreate = () => {
    setEditingWorkOrder(null);
    formModal.show();
  };

  const handleIssueClick = (row) => {
    setSelectedWorkOrder(row);
    issueConfirmModal.show();
  };

  const handleConfirmIssue = async () => {
    if (!selectedWorkOrder) return;
    issueConfirmModal.hide();
    try {
      await workOrderApi.issue(selectedWorkOrder.id);
      showToast('Work order issued successfully.', 'success');
      load();
    } catch (err) {
      showToast(err.message || 'Failed to issue work order.', 'danger');
    }
  };

  const onViewDetails = useCallback((row) => {
    setViewWorkOrderId(row.id);
    viewModal.show();
  }, [viewModal]);

  const handleEditClick = useCallback((row) => {
    setEditingWorkOrder(row);
    formModal.show();
  }, [formModal]);

  const { columns, actions } = useWorkOrdersTableConfig({
    onView: onViewDetails,
    onEdit: handleEditClick,
    onDelete: recordActions.deleteConfirmModal.show,
    onHistory: recordActions.recordHistoryModal.show,
    onIssue: handleIssueClick,
    optionMaps,
    can,
  });

  return (
    <>
      {apiError && (
        <Alert variant="danger" dismissible onClose={() => setApiError(null)} className="mb-3">
          {apiError?.message || 'Failed to load work orders.'}
        </Alert>
      )}

      <ConstructionFilterBar
        fields={fields}
        filterKeys={['project_code', 'package', 'status']}
        activeFilterCount={activeFilterCount}
        appliedFilters={appliedFilters}
        handleFilterChange={handleFilterChange}
        handleClearFilters={handleClearFilters}
        showCreate={can.create}
        onCreate={onCreate}
        createLabel="New WO"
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

      <WorkOrderModal
        show={formModal.open}
        onHide={() => {
          formModal.hide();
          setEditingWorkOrder(null);
        }}
        record={editingWorkOrder}
        onSaved={load}
      />

      <ActionConfirmModal
        show={issueConfirmModal.open}
        onHide={issueConfirmModal.hide}
        onConfirm={handleConfirmIssue}
        title="Issue Work Order"
        message={`Are you sure you want to issue the work order ${selectedWorkOrder?.wo_no || `#${selectedWorkOrder?.id}`}? Once issued, it will lock work order specifications and become active for site execution/measurements.`}
        actionName="Issue Work Order"
        variant="success"
        icon="solar:plain-broken"
      />

      <ModuleActionModals recordActions={recordActions} />

      <ViewWorkOrderModal
        show={viewModal.open}
        onHide={() => {
          viewModal.hide();
          setViewWorkOrderId(null);
        }}
        workOrderId={viewWorkOrderId}
      />
    </>
  );
};

export default WorkOrdersTab;
