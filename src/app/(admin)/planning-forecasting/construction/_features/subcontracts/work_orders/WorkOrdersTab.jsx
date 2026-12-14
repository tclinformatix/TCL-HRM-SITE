'use client';

import { useCallback, useState } from 'react';
import { Alert } from 'react-bootstrap';
import {
  ActionConfirmModal,
  SmartTableSection,
  showToast,
  useModal,
  useWorkspaceList,
  useWorkspaceScope,
} from '@/core';
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions';
import ConstructionFilterBar from '../../../_shared/ConstructionFilterBar';
import { useStaticOptionMaps } from '../../../_shared/useConstructionOptionMaps';
import { workOrderApi } from '../../../utils/constructionApi';
import useWorkOrdersTableConfig from './hooks/useWorkOrdersTableConfig';
import WorkOrderModal from './modals/WorkOrderModal';
import ViewWorkOrderModal from './modals/ViewWorkOrderModal';

const WorkOrdersTab = () => {
  const { companyId, can } = useWorkspaceScope();

  const WO_FILTERS = [
    {
      key: 'project_code',
      label: 'Project',
      apiKey: 'project',
      searchParam: 'project_search',
      valueKey: 'project_code',
      labelKey: (item) => `${item.project_name} (${item.project_code})`,
    },
    {
      key: 'package',
      label: 'Package',
      apiKey: 'subcontractor_package',
      dependsOn: 'project_code',
      dependencyParam: 'project_code',
      searchParam: 'subcontractor_package_search',
      valueKey: 'id',
      labelKey: (item) => `${item.title} (${item.package_no})`,
    },
    {
      key: 'status',
      label: 'Status',
      isStatic: true,
      responseKey: 'status',
      valueKey: 'id',
      labelKey: 'name',
    },
  ];

  const optionMaps = useStaticOptionMaps(workOrderApi.getUtils, 'work-orders', {
    issued_to_type: 'issued_to_type',
    status: 'status',
  });

  const {
    rows,
    pagination,
    loading,
    apiError,
    setApiError,
    reload: load,
    pageSize,
    searchText,
    setSearchText,
    activeFilters,
    activeFilterCount,
    handleFilterChange,
    handleClearFilters,
    handlePageChange,
    handlePageSizeChange,
  } = useWorkspaceList({
    queryKey: ['construction-work-orders', companyId],
    queryFn: ({ page, pageSize: size, search, filters }) =>
      workOrderApi.list({
        company_id: companyId,
        page,
        page_size: size,
        search: search || undefined,
        project_code: filters.project_code || undefined,
        status: filters.status || undefined,
        package: filters.package || undefined,
      }),
    enabled: Boolean(companyId),
    filterKeys: ['project_code', 'package', 'status'],
    dependentFilters: { project_code: ['package'] },
    errorMessage: 'Failed to load work orders.',
  });

  const formModal = useModal();
  const viewModal = useModal();
  const issueConfirmModal = useModal();
  const [selectedWorkOrder, setSelectedWorkOrder] = useState(null);
  const [editingWorkOrder, setEditingWorkOrder] = useState(null);
  const [viewWorkOrderId, setViewWorkOrderId] = useState(null);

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
        utilsApi={workOrderApi.getUtils}
        companyId={companyId}
        filters={WO_FILTERS}
        activeFilters={activeFilters}
        activeFilterCount={activeFilterCount}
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
