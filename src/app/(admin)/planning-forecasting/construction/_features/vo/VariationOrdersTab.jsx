'use client';

import { useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Alert } from 'react-bootstrap';
import { SmartTableSection, useModal, useWorkspaceList, useWorkspaceScope } from '@/core';
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions';
import ConstructionFilterBar from '../../_shared/ConstructionFilterBar';
import { useStaticOptionMaps } from '../../_shared/useConstructionOptionMaps';
import { variationOrderApi } from '../../utils/constructionApi';
import useVoTableConfig from './hooks/useVoTableConfig';
import CreateVoModal from './modals/CreateVoModal';

const VariationOrdersTab = () => {
  const router = useRouter();
  const { companyId, can } = useWorkspaceScope();

  const VO_FILTERS = [
    {
      key: 'contract',
      label: 'Contract',
      apiKey: 'contract',
      valueKey: 'id',
      labelKey: (item) => `${item.contract_no} — ${item.title}`,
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

  const optionMaps = useStaticOptionMaps(variationOrderApi.getUtils, 'vo', {
    vo_type_choice: 'vo_type_choice',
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
    queryKey: ['construction-vo', companyId],
    queryFn: ({ page, pageSize: size, search, filters }) =>
      variationOrderApi.list({
        company_id: companyId,
        page,
        page_size: size,
        search: search || undefined,
        contract: filters.contract || undefined,
        status: filters.status || undefined,
      }),
    enabled: Boolean(companyId),
    filterKeys: ['contract', 'status'],
    errorMessage: 'Failed to load variation orders.',
  });

  const createModal = useModal();

  const recordActions = useRecordActions({
    modelName: 'VariationOrder',
    selectedCompany: companyId,
    urlCompanyKey: 'company_id',
    deleteApiFn: variationOrderApi.remove,
    historyApiFn: variationOrderApi.getHistory,
    modelHistoryApiFn: variationOrderApi.getModelHistory,
    onDeleteSuccess: () => {
      load();
    },
    recordLabel: (r) => r.vo_no || r.title || `#${r.id}`,
  });

  const onViewDetails = useCallback((row) => {
    router.push(`/planning-forecasting/construction/vo/${row.id}`);
  }, [router]);

  const { columns, actions } = useVoTableConfig({
    onView: onViewDetails,
    onDelete: recordActions.deleteConfirmModal.show,
    onHistory: recordActions.recordHistoryModal.show,
    optionMaps,
    can,
  });

  return (
    <>
      {apiError && (
        <Alert variant="danger" dismissible onClose={() => setApiError(null)} className="mb-3">
          {apiError?.message || 'Failed to load variation orders.'}
        </Alert>
      )}

      <ConstructionFilterBar
        utilsApi={variationOrderApi.getUtils}
        companyId={companyId}
        filters={VO_FILTERS}
        activeFilters={activeFilters}
        activeFilterCount={activeFilterCount}
        handleFilterChange={handleFilterChange}
        handleClearFilters={handleClearFilters}
        showCreate={can.create}
        onCreate={createModal.show}
        createLabel="New VO"
        createDisabled={!companyId}
        showHistory={can.auditViewModel}
        onHistory={recordActions.modelHistoryModal.show}
      />

      <SmartTableSection
        label="Variation Orders List"
        data={rows}
        columns={columns}
        actions={actions}
        can={can}
        pagination={pagination}
        tableLoading={loading}
        searchText={searchText}
        onSearchChange={setSearchText}
        searchPlaceholder="Search by VO no, title"
        pageSize={pageSize}
        onPageSizeChange={handlePageSizeChange}
        onPageChange={handlePageChange}
        company={companyId}
        onRowClick={onViewDetails}
        emptyText="No variation orders yet."
        selectCompanyText="Select a company first to view variation orders."
      />

      <CreateVoModal
        show={createModal.open}
        onHide={createModal.hide}
        onSaved={load}
      />

      <ModuleActionModals recordActions={recordActions} />
    </>
  );
};

export default VariationOrdersTab;
