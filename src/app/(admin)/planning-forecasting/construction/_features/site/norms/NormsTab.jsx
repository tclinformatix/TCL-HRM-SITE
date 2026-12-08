'use client';

import { useCallback, useState } from 'react';
import { Alert } from 'react-bootstrap';
import { SmartTableSection, useWorkspaceScope } from '@/core';
import { useModal } from '@/hooks/useModalView';
import useFetchList from '@/hooks/useFetchList';
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';
import ConstructionFilterBar from '../../../_shared/ConstructionFilterBar';
import { productivityNormApi } from '../utils/siteApi';
import useNormsTableConfig from './hooks/useNormsTableConfig';
import NormsModal from './modals/NormsModal';
import ViewNormModal from './modals/ViewNormModal';

const NormsTab = () => {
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
    optionMaps,
    handlePageChange,
    handlePageSizeChange,
  } = useDependencyDropdowns(productivityNormApi.getUtils, {
    company: {
      value: companyId,
      queryParamKey: 'company_id',
    },
    is_active: {
      queryParamKey: 'is_active',
      label: 'Status',
      placeholder: 'All Statuses',
      options: [
        { value: 'true', label: 'Active' },
        { value: 'false', label: 'Inactive' },
      ],
    },
    uom: {
      dependsOn: 'company',
      apiKey: 'uom',
      responseKey: 'uom',
      valueKey: 'id',
      labelKey: (item) => `${item.name} (${item.symbol})`,
    },
  });

  const {
    dataList: rows,
    pagination,
    loading,
    apiError,
    setApiError,
    fetchList: fetchListRows,
  } = useFetchList(
    (compId, size, pageNum, activeFlts) =>
      productivityNormApi.list({
        company_id: compId,
        page: pageNum,
        page_size: size,
        is_active: activeFlts.is_active || undefined,
      }),
    {
      companyId,
      page: pageNo,
      pageSize,
      filters: {
        is_active: activeFilters.is_active || undefined,
      },
      autoFetch: Boolean(companyId),
      passAsObject: false,
      errorMessage: 'Failed to load productivity norms.',
    }
  );

  const createModal = useModal();
  const editModal = useModal();
  const viewModal = useModal();
  const [activeRecord, setActiveRecord] = useState(null);

  const load = useCallback(() => {
    fetchListRows(companyId, pageNo, pageSize, activeFilters);
  }, [fetchListRows, companyId, pageNo, pageSize, activeFilters]);

  const recordActions = useRecordActions({
    modelName: 'ProductivityNorm',
    selectedCompany: companyId,
    urlCompanyKey: 'company_id',
    deleteApiFn: productivityNormApi.remove,
    historyApiFn: productivityNormApi.getHistory,
    modelHistoryApiFn: productivityNormApi.getModelHistory,
    onDeleteSuccess: () => {
      load();
    },
    recordLabel: (r) => r.crew_definition || r.boq_code || `#${r.id}`,
  });

  const onEdit = useCallback((row) => {
    setActiveRecord(row);
    editModal.show();
  }, [editModal]);

  const onViewDetails = useCallback((row) => {
    setActiveRecord(row);
    viewModal.show();
  }, [viewModal]);

  const { columns, actions } = useNormsTableConfig({
    onEdit,
    onView: onViewDetails,
    onDelete: recordActions.deleteConfirmModal.show,
    onHistory: recordActions.recordHistoryModal.show,
    optionMaps,
  });

  return (
    <>
      {apiError && (
        <Alert variant="danger" dismissible onClose={() => setApiError(null)} className="mb-3">
          {apiError?.message || 'Failed to load productivity norms.'}
        </Alert>
      )}

      <ConstructionFilterBar
        fields={fields}
        filterKeys={['is_active']}
        activeFilterCount={activeFilterCount}
        appliedFilters={appliedFilters}
        handleFilterChange={handleFilterChange}
        handleClearFilters={handleClearFilters}
        showCreate={can.create}
        onCreate={createModal.show}
        createLabel="New Norm"
        createDisabled={!companyId}
        showHistory={can.auditViewModel}
        onHistory={recordActions.modelHistoryModal.show}
      />

      <div className="d-flex align-items-center mb-2 mt-3">
        <h6 className="mb-0 fw-semibold">Productivity Norms</h6>
      </div>

      <SmartTableSection
        label="Productivity Norms List"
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
        emptyText="No productivity norms yet."
        selectCompanyText="Select a company first to view productivity norms."
      />

      {createModal.open && (
        <NormsModal show={createModal.open} onHide={createModal.hide} onSaved={load} />
      )}

      {editModal.open && activeRecord && (
        <NormsModal
          show={editModal.open}
          onHide={editModal.hide}
          record={activeRecord}
          onSaved={load}
        />
      )}

      {viewModal.open && activeRecord && (
        <ViewNormModal
          show={viewModal.open}
          onHide={viewModal.hide}
          normId={activeRecord.id}
        />
      )}

      <ModuleActionModals recordActions={recordActions} />
    </>
  );
};

export default NormsTab;
