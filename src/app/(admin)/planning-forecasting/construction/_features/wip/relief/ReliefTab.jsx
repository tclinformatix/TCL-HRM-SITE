'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Alert } from 'react-bootstrap';
import { SmartTableSection, useWorkspaceScope } from '@/core';
import { useModal } from '@/hooks/useModalView';
import useFetchList from '@/hooks/useFetchList';
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';
import ConstructionFilterBar from '../../../_shared/ConstructionFilterBar';
import { wipApi } from '../../../utils/wipApi';
import useReliefTableConfig from './hooks/useReliefTableConfig';
import CreateReliefModal from './modals/CreateReliefModal';

const ReliefTab = ({ project }) => {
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
  } = useDependencyDropdowns(wipApi.wipReliefUtils, {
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

  useEffect(() => {
    if (project !== undefined) {
      handleFilterChange('project_code', project);
    }
  }, [project, handleFilterChange]);

  const optionMaps = useMemo(() => {
    const trigger_choice = {};
    const status = {};
    (options.trigger_choice || []).forEach((o) => {
      trigger_choice[o.value] = o.label;
    });
    (options.status || []).forEach((o) => {
      status[o.value] = o.label;
    });
    return {
      trigger_choice,
      status,
    };
  }, [options]);

  const {
    dataList: rows,
    pagination,
    loading,
    apiError,
    setApiError,
    fetchList: fetchReliefs,
  } = useFetchList(
    (compId, size, pageNum, activeFlts) =>
      wipApi.reliefs({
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
      errorMessage: 'Failed to load WIP relief documents.',
    }
  );

  const createModal = useModal();
  const [loadingViewId, setLoadingViewId] = useState(null);

  const load = () => fetchReliefs(companyId, pageNo, pageSize, activeFilters);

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
        fields={fields}
        filterKeys={['project_code', 'status']}
        activeFilterCount={activeFilterCount}
        appliedFilters={appliedFilters}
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
