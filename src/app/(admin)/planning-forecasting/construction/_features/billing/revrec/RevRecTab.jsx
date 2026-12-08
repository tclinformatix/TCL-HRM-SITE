'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Alert } from 'react-bootstrap';
import { SmartTableSection, useWorkspaceScope } from '@/core';
import { useModal } from '@/hooks/useModalView';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';
import useFetchList from '@/hooks/useFetchList';
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions';
import ConstructionFilterBar from '../../../_shared/ConstructionFilterBar';
import { revenueRecognitionApi } from '../../../utils/constructionApi';
import useRevRecTableConfig from './hooks/useRevRecTableConfig';
import RevRecModal from './modals/RevRecModal';

const RevRecTab = () => {
  const router = useRouter();
  const { companyId, can } = useWorkspaceScope();
  const createModal = useModal();
  const [loadingViewId, setLoadingViewId] = useState(null);

  const {
    fields,
    handleFilterChange,
    handleClearFilters,
    pageNo,
    pageSize,
    activeFilters,
    activeFilterCount,
    appliedFilters,
    optionMaps,
    handlePageChange,
    handlePageSizeChange,
  } = useDependencyDropdowns(revenueRecognitionApi.getUtils, {
    company: {
      value: companyId,
      queryParamKey: 'company_id',
    },
    contract: {
      dependsOn: 'company',
      apiKey: 'contract',
      queryParamKey: 'contract',
      valueKey: 'id',
      labelKey: (c) => `${c.contract_no} — ${c.title}`,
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
    fetchList: fetchRuns,
  } = useFetchList(
    (compId, size, pageNum, activeFlts) =>
      revenueRecognitionApi.list({
        company_id: compId,
        page: pageNum,
        page_size: size,
        contract: activeFlts.contract || undefined,
        status: activeFlts.status || undefined,
      }),
    {
      companyId,
      page: pageNo,
      pageSize,
      filters: {
        contract: activeFilters.contract || undefined,
        status: activeFilters.status || undefined,
      },
      autoFetch: true,
      passAsObject: false,
      errorMessage: 'Failed to load revenue recognition runs.',
    }
  );

  const load = () => {
    fetchRuns(companyId, pageNo, pageSize, activeFilters);
  };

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
        fields={fields}
        filterKeys={['contract', 'status']}
        activeFilterCount={activeFilterCount}
        appliedFilters={appliedFilters}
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
