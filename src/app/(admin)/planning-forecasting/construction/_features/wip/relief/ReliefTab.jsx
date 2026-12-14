'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Alert } from 'react-bootstrap';
import { SmartTableSection, useModal, useWorkspaceList, useWorkspaceScope } from '@/core';
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions';
import ConstructionFilterBar from '../../../_shared/ConstructionFilterBar';
import { useStaticOptionMaps } from '../../../_shared/useConstructionOptionMaps';
import { wipApi } from '../../../utils/wipApi';
import useReliefTableConfig from './hooks/useReliefTableConfig';
import CreateReliefModal from './modals/CreateReliefModal';

const ReliefTab = ({ project }) => {
  const router = useRouter();
  const { companyId, can } = useWorkspaceScope();

  const RELIEF_FILTERS = [
    {
      key: 'project_code',
      label: 'Project',
      apiKey: 'project',
      valueKey: 'project_code',
      labelKey: (item) => `${item.project_name} (${item.project_code})`,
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

  const optionMaps = useStaticOptionMaps(wipApi.wipReliefUtils, 'wip-relief', {
    trigger_choice: 'trigger_choice',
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
    activeFilters,
    activeFilterCount,
    handleFilterChange,
    handleClearFilters,
    handlePageChange,
    handlePageSizeChange,
  } = useWorkspaceList({
    queryKey: ['construction-wip-relief', companyId],
    queryFn: ({ page, pageSize: size, filters }) =>
      wipApi.reliefs({
        company_id: companyId,
        page,
        page_size: size,
        project_code: filters.project_code || undefined,
        status: filters.status || undefined,
      }),
    enabled: Boolean(companyId),
    filterKeys: ['project_code', 'status'],
    errorMessage: 'Failed to load WIP relief documents.',
  });

  useEffect(() => {
    if (project !== undefined && project !== (activeFilters.project_code || '')) {
      handleFilterChange('project_code', project);
    }
  }, [project, activeFilters.project_code, handleFilterChange]);

  const createModal = useModal();
  const [loadingViewId, setLoadingViewId] = useState(null);

  const recordActions = useRecordActions({
    modelName: 'WIPReliefDocument',
    selectedCompany: companyId,
    urlCompanyKey: 'company_id',
    deleteApiFn: wipApi.removeRelief,
    historyApiFn: wipApi.getReliefHistory,
    modelHistoryApiFn: wipApi.getReliefModelHistory,
    onDeleteSuccess: () => {
      load();
    },
    recordLabel: (r) => r.relief_no || `#${r.id}`,
  });

  const onViewDetails = useCallback((row) => {
    setLoadingViewId(row.id);
    router.push(`/planning-forecasting/construction/wip-relief/${row.id}?company_id=${companyId}`);
  }, [router, companyId]);

  const { columns, actions } = useReliefTableConfig({
    onView: onViewDetails,
    onDelete: recordActions.deleteConfirmModal.show,
    onHistory: recordActions.recordHistoryModal.show,
    loadingViewId,
    optionMaps,
  });

  return (
    <>
      {apiError && (
        <Alert variant="danger" dismissible onClose={() => setApiError(null)} className="mb-3">
          {apiError?.message || 'Failed to load WIP relief documents.'}
        </Alert>
      )}

      <ConstructionFilterBar
        utilsApi={wipApi.wipReliefUtils}
        companyId={companyId}
        filters={RELIEF_FILTERS}
        activeFilters={activeFilters}
        activeFilterCount={activeFilterCount}
        handleFilterChange={handleFilterChange}
        handleClearFilters={handleClearFilters}
        showCreate={can.create}
        onCreate={createModal.show}
        createLabel="New Relief Document"
        createDisabled={!companyId}
        showHistory={can.auditViewModel}
        onHistory={recordActions.modelHistoryModal.show}
      />

      <SmartTableSection
        label="Relief Documents List"
        data={rows}
        columns={columns}
        actions={actions}
        can={can}
        pagination={pagination}
        tableLoading={loading}
        pageSize={pageSize}
        onPageSizeChange={handlePageSizeChange}
        onPageChange={handlePageChange}
        company={companyId}
        onRowClick={onViewDetails}
        emptyText="No relief documents yet."
        selectCompanyText="Select a company first to view relief documents."
      />

      <CreateReliefModal
        show={createModal.open}
        onHide={createModal.hide}
        project={activeFilters.project_code || project || ''}
        onSaved={(newRecordId) => {
          if (newRecordId) {
            router.push(`/planning-forecasting/construction/wip-relief/${newRecordId}?company_id=${companyId}`);
          } else {
            load();
          }
        }}
      />

      <ModuleActionModals recordActions={recordActions} />
    </>
  );
};

export default ReliefTab;
