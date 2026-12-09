'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Alert } from 'react-bootstrap';
import { SmartTableSection, useModal, useWorkspaceList, useWorkspaceScope } from '@/core';
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions';
import ConstructionFilterBar from '../../../_shared/ConstructionFilterBar';
import { useStaticOptionMaps } from '../../../_shared/useConstructionOptionMaps';
import { revenueRecognitionApi } from '../../../utils/constructionApi';
import useRevRecTableConfig from './hooks/useRevRecTableConfig';
import RevRecModal from './modals/RevRecModal';

const RevRecTab = () => {
  const router = useRouter();
  const { companyId, can } = useWorkspaceScope();
  const createModal = useModal();
  const [loadingViewId, setLoadingViewId] = useState(null);

  const REVREC_FILTERS = [
    {
      key: 'contract',
      label: 'Contract',
      apiKey: 'contract',
      valueKey: 'id',
      labelKey: (c) => `${c.contract_no} — ${c.title}`,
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

  const optionMaps = useStaticOptionMaps(revenueRecognitionApi.getUtils, 'revrec', {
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
    queryKey: ['construction-revrec', companyId],
    queryFn: ({ page, pageSize: size, filters }) =>
      revenueRecognitionApi.list({
        company_id: companyId,
        page,
        page_size: size,
        contract: filters.contract || undefined,
        status: filters.status || undefined,
      }),
    enabled: Boolean(companyId),
    filterKeys: ['contract', 'status'],
    errorMessage: 'Failed to load revenue recognition runs.',
  });

  const recordActions = useRecordActions({
    modelName: 'RevenueRecognitionRun',
    selectedCompany: companyId,
    urlCompanyKey: 'company_id',
    deleteApiFn: revenueRecognitionApi.remove,
    historyApiFn: revenueRecognitionApi.getHistory,
    modelHistoryApiFn: revenueRecognitionApi.getModelHistory,
    onDeleteSuccess: () => {
      load();
    },
    recordLabel: (r) => r.run_no || `#${r.id}`,
  });

  const handleView = (row) => {
    setLoadingViewId(row.id);
    router.push(`/planning-forecasting/construction/revrec/${row.id}`);
  };

  const { columns, actions } = useRevRecTableConfig({
    onDelete: recordActions.deleteConfirmModal.show,
    onHistory: recordActions.recordHistoryModal.show,
    onView: handleView,
    loadingViewId,
    can,
    optionMaps,
  });

  return (
    <>
      {apiError && (
        <Alert variant="danger" dismissible onClose={() => setApiError(null)} className="mb-3">
          {apiError?.message || 'Failed to load revenue recognition runs.'}
        </Alert>
      )}

      <ConstructionFilterBar
        utilsApi={revenueRecognitionApi.getUtils}
        companyId={companyId}
        filters={REVREC_FILTERS}
        activeFilters={activeFilters}
        activeFilterCount={activeFilterCount}
        handleFilterChange={handleFilterChange}
        handleClearFilters={handleClearFilters}
        showCreate={can.create}
        onCreate={createModal.show}
        createLabel="New Run"
        createDisabled={!companyId}
        showHistory={can.auditViewModel}
        onHistory={recordActions.modelHistoryModal.show}
      />

      <div className="mt-3">
        <SmartTableSection
          label="POC Revenue Recognition Runs"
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
          emptyText="No recognition runs recorded."
          selectCompanyText={!companyId ? 'Select a company first.' : 'No recognition runs found.'}
          onRowClick={(row) => {
            handleView(row);
          }}
        />
      </div>

      <RevRecModal show={createModal.open} onHide={createModal.hide} onSaved={load} />

      <ModuleActionModals recordActions={recordActions} />
    </>
  );
};

export default RevRecTab;
