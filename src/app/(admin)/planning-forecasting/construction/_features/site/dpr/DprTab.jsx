'use client';

import { useCallback, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Alert } from 'react-bootstrap';
import { SmartTableSection, useWorkspaceScope } from '@/core';
import { useModal } from '@/hooks/useModalView';
import useFetchList from '@/hooks/useFetchList';
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';
import ConstructionFilterBar from '../../../_shared/ConstructionFilterBar';
import { dprApi } from '../utils/siteApi';
import useDprTableConfig from './hooks/useDprTableConfig';
import DprModal from './modals/DprModal';

const DprTab = () => {
  const router = useRouter();
  const { companyId, can } = useWorkspaceScope();

  const {
    fields,
    handleFilterChange,
    handleClearFilters,
    pageNo,
    pageSize,
    activeFilters,
    activeFilterCount,
    appliedFilters,
    options,
    handlePageChange,
    handlePageSizeChange,
  } = useDependencyDropdowns(dprApi.getUtils, {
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
  });

  const optionMaps = useMemo(() => {
    const weather_choice = {};
    const status = {};
    (options.weather_choice || []).forEach((o) => {
      weather_choice[o.value] = o.label;
    });
    (options.status || []).forEach((o) => {
      status[o.value] = o.label;
    });
    return {
      weather_choice,
      status,
    };
  }, [options]);

  const {
    dataList: rows,
    pagination,
    loading,
    apiError,
    setApiError,
    fetchList: fetchDPRs,
  } = useFetchList(
    (compId, size, pageNum, activeFlts) =>
      dprApi.list({
        company_id: compId,
        page: pageNum,
        page_size: size,
        project_code: activeFlts.project_code || undefined,
        status: activeFlts.status || undefined,
      }),
    {
      companyId,
      page: pageNo,
      pageSize,
      filters: {
        project_code: activeFilters.project_code || undefined,
        status: activeFilters.status || undefined,
      },
      autoFetch: Boolean(companyId),
      passAsObject: false,
      errorMessage: 'Failed to load daily progress reports.',
    }
  );

  const createModal = useModal();
  const [loadingViewId, setLoadingViewId] = useState(null);
  const load = () => fetchDPRs(companyId, pageNo, pageSize, activeFilters);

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
        fields={fields}
        filterKeys={['project_code', 'status']}
        activeFilterCount={activeFilterCount}
        appliedFilters={appliedFilters}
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
