'use client';

import { useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Alert } from 'react-bootstrap';
import { SmartTableSection, useModal, useWorkspaceList, useWorkspaceScope } from '@/core';
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions';
import ConstructionFilterBar from '../../_shared/ConstructionFilterBar';
import { useStaticOptionMaps } from '../../_shared/useConstructionOptionMaps';
import { contractApi } from '../../utils/constructionApi';
import useContractTableConfig from './hooks/useContractTableConfig';
import CreateContractModal from './modals/CreateContractModal';

const ContractsTab = () => {
  const router = useRouter();
  const { companyId, can } = useWorkspaceScope();

  const CONTRACT_FILTERS = [
    {
      key: 'project_code',
      label: 'Project',
      apiKey: 'project',
      responseKey: 'projects',
      searchParam: 'project_search',
      pageParam: 'projects_page',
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

  const staticUtils = useStaticOptionMaps(contractApi.getUtils, 'contracts', {
    contract_typer_choice: 'contract_typer_choice',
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
    queryKey: ['construction-contracts', companyId],
    queryFn: ({ page, pageSize: size, search, filters }) => {
      if (!filters.project_code) {
        return Promise.resolve({
          results: [],
          count: 0,
          total_pages: 1,
          current_page: 1,
        });
      }
      return contractApi.list({
        company_id: companyId,
        page,
        page_size: size,
        search: search || undefined,
        project_code: filters.project_code || undefined,
        currency_id: filters.currency_id || undefined,
        cost_center_id: filters.cost_center_id || undefined,
        contract_type: filters.contract_type || undefined,
        status: filters.status || undefined,
      });
    },
    enabled: Boolean(companyId),
    filterKeys: ['project_code', 'currency_id', 'cost_center_id', 'contract_type', 'status'],
    errorMessage: 'Failed to load contracts.',
  });

  const createModal = useModal();

  const recordActions = useRecordActions({
    modelName: 'Contract',
    selectedCompany: companyId,
    urlCompanyKey: 'company_id',
    deleteApiFn: contractApi.remove,
    historyApiFn: contractApi.getHistory,
    modelHistoryApiFn: contractApi.getModelHistory,
    onDeleteSuccess: () => {
      load();
    },
    recordLabel: (r) => r.contract_no || r.title || `#${r.id}`,
  });

  const onViewDetails = useCallback((row) => {
    router.push(`/planning-forecasting/construction/contracts/${row.id}`);
  }, [router]);

  const { columns, actions } = useContractTableConfig({
    onViewDetails,
    onDelete: recordActions.deleteConfirmModal.show,
    onHistory: recordActions.recordHistoryModal.show,
    staticUtils,
  });

  return (
    <>
      {apiError && (
        <Alert variant="danger" dismissible onClose={() => setApiError(null)} className="mb-3">
          {apiError?.message || 'Failed to load contracts.'}
        </Alert>
      )}

      <ConstructionFilterBar
        utilsApi={contractApi.getUtils}
        companyId={companyId}
        filters={CONTRACT_FILTERS}
        activeFilters={activeFilters}
        activeFilterCount={activeFilterCount}
        handleFilterChange={handleFilterChange}
        handleClearFilters={handleClearFilters}
        showCreate={can.create}
        onCreate={createModal.show}
        createLabel="New Contract"
        createDisabled={!companyId}
        showHistory={can.auditViewModel}
        onHistory={recordActions.modelHistoryModal.show}
      />

      <SmartTableSection
        label="Contracts List"
        data={rows}
        columns={columns}
        actions={actions}
        can={can}
        pagination={pagination}
        tableLoading={loading}
        searchText={searchText}
        onSearchChange={setSearchText}
        searchPlaceholder="Search by contract no, title, client name"
        pageSize={pageSize}
        onPageSizeChange={handlePageSizeChange}
        onPageChange={handlePageChange}
        company={Boolean(companyId && activeFilters.project_code)}
        onRowClick={onViewDetails}
        emptyText="No contracts yet."
        selectCompanyText={!companyId ? 'Select a company first.' : 'Select a project to view contracts.'}
      />

      <CreateContractModal
        show={createModal.open}
        onHide={createModal.hide}
        onSaved={load}
      />

      <ModuleActionModals recordActions={recordActions} />
    </>
  );
};

export default ContractsTab;
