'use client';

import { useCallback, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Alert } from 'react-bootstrap';
import { SmartTableSection, useModal, useWorkspaceList, useWorkspaceScope } from '@/core';
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions';
import ConstructionFilterBar from '../../../_shared/ConstructionFilterBar';
import { useStaticOptionMaps } from '../../../_shared/useConstructionOptionMaps';
import { dprApi } from '../utils/siteApi';
import useDprTableConfig from './hooks/useDprTableConfig';
import DprModal from './modals/DprModal';

const DprTab = () => {
  const router = useRouter();
  const { companyId, can } = useWorkspaceScope();

  const DPR_FILTERS = [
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

  const optionMaps = useStaticOptionMaps(dprApi.getUtils, 'dpr', {
    weather_choice: 'weather_choice',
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
    queryKey: ['construction-dpr', companyId],
    queryFn: ({ page, pageSize: size, filters }) =>
      dprApi.list({
        company_id: companyId,
        page,
        page_size: size,
        project_code: filters.project_code || undefined,
        status: filters.status || undefined,
      }),
    enabled: Boolean(companyId),
    filterKeys: ['project_code', 'status'],
    errorMessage: 'Failed to load daily progress reports.',
  });

  const createModal = useModal();
  const [loadingViewId, setLoadingViewId] = useState(null);

  const recordActions = useRecordActions({
    modelName: 'DailyProgressReport',
    selectedCompany: companyId,
    urlCompanyKey: 'company_id',
    deleteApiFn: dprApi.remove,
    historyApiFn: dprApi.getHistory,
    modelHistoryApiFn: dprApi.getModelHistory,
    onDeleteSuccess: () => {
      load();
    },
    recordLabel: (r) => r.report_date || `#${r.id}`,
  });

  const onViewDetails = useCallback((row) => {
    setLoadingViewId(row.id);
    router.push(`/planning-forecasting/construction/daily-progress/${row.id}`);
  }, [router]);

  const { columns, actions } = useDprTableConfig({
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
          {apiError?.message || 'Failed to load daily progress reports.'}
        </Alert>
      )}

      <ConstructionFilterBar
        utilsApi={dprApi.getUtils}
        companyId={companyId}
        filters={DPR_FILTERS}
        activeFilters={activeFilters}
        activeFilterCount={activeFilterCount}
        handleFilterChange={handleFilterChange}
        handleClearFilters={handleClearFilters}
        showCreate={can.create}
        onCreate={createModal.show}
        createLabel="New DPR"
        createDisabled={!companyId}
        showHistory={can.auditViewModel}
        onHistory={recordActions.modelHistoryModal.show}
      />

      <SmartTableSection
        label="DPRs List"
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
        emptyText="No daily progress reports yet."
        selectCompanyText="Select a company first to view daily progress reports."
      />

      <DprModal
        show={createModal.open}
        onHide={createModal.hide}
        onSaved={(newRecord) => {
          if (newRecord?.id) {
            router.push(`/planning-forecasting/construction/daily-progress/${newRecord.id}`);
          } else {
            load();
          }
        }}
      />

      <ModuleActionModals recordActions={recordActions} />
    </>
  );
};

export default DprTab;
