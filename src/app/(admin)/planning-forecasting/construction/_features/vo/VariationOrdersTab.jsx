'use client';

import { useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Alert } from 'react-bootstrap';
import { SmartTableSection, useWorkspaceScope } from '@/core';
import { useModal } from '@/hooks/useModalView';
import useFetchList from '@/hooks/useFetchList';
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';
import ConstructionFilterBar from '../../_shared/ConstructionFilterBar';
import { variationOrderApi } from '../../utils/constructionApi';
import useVoTableConfig from './hooks/useVoTableConfig';
import CreateVoModal from './modals/CreateVoModal';

const VariationOrdersTab = () => {
  const router = useRouter();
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
    options,
    patchUrl,
  } = useDependencyDropdowns(variationOrderApi.getUtils, {
    company: {
      value: companyId,
      queryParamKey: 'company_id',
    },
    contract: {
      dependsOn: 'company',
      apiKey: 'contract',
      queryParamKey: 'contract',
      label: 'Contract',
      valueKey: 'id',
      labelKey: (item) => `${item.contract_no} — ${item.title}`,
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
    const vo_type_choice = {};
    const status = {};
    (options.vo_type_choice || []).forEach((o) => {
      vo_type_choice[o.value] = o.label;
    });
    (options.status || []).forEach((o) => {
      status[o.value] = o.label;
    });
    return {
      vo_type_choice,
      status,
    };
  }, [options]);

  const handlePageChange = useCallback((newPage) => {
    patchUrl({ page: String(newPage) });
  }, [patchUrl]);

  const handlePageSizeChange = useCallback((newSize) => {
    patchUrl({
      page_size: String(newSize),
      page: '1',
    });
  }, [patchUrl]);

  const {
    dataList: rows,
    pagination,
    loading,
    apiError,
    setApiError,
    fetchList: fetchVOs,
  } = useFetchList(
    (compId, size, pageNum, activeFlts) =>
      variationOrderApi.list({
        company_id: compId,
        page: pageNum,
        page_size: size,
        search: activeFlts.search || undefined,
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
        search: activeFilters.search || undefined,
      },
      autoFetch: true,
      passAsObject: false,
      errorMessage: 'Failed to load variation orders.',
    }
  );

  const createModal = useModal();
  const load = () => fetchVOs(companyId, pageNo, pageSize, activeFilters);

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
        fields={fields}
        filterKeys={['contract', 'status']}
        activeFilterCount={activeFilterCount}
        appliedFilters={appliedFilters}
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
