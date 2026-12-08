'use client';

import { useCallback, useState } from 'react';
import { Alert, Badge } from 'react-bootstrap';
import { SmartTableSection, useWorkspaceScope } from '@/core';
import { useModal } from '@/hooks/useModalView';
import useFetchList from '@/hooks/useFetchList';
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';
import ConstructionFilterBar from '../../../_shared/ConstructionFilterBar';
import { materialReconciliationApi } from '../utils/siteApi';
import useReconciliationTableConfig from './hooks/useReconciliationTableConfig';
import ReconciliationModal from './modals/ReconciliationModal';
import ViewReconciliationModal from './modals/ViewReconciliationModal';

const ReconciliationTab = () => {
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
  } = useDependencyDropdowns(materialReconciliationApi.getUtils, {
    company: {
      value: companyId,
      queryParamKey: 'company_id',
    },
    project: {
      dependsOn: 'company',
      apiKey: 'project',
      responseKey: 'projects',
      queryParamKey: 'project_code',
      label: 'Project',
      valueKey: 'project_code',
      labelKey: (item) => `${item.project_name} (${item.project_code})`,
    },
    item: {
      dependsOn: 'company',
      apiKey: 'item',
      responseKey: 'key',
      valueKey: 'id',
      labelKey: (item) => `${item.name} (${item.sku})`,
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
      materialReconciliationApi.list({
        company_id: compId,
        page: pageNum,
        page_size: size,
        project_code: activeFlts.project_code || undefined,
      }),
    {
      companyId,
      page: pageNo,
      pageSize,
      filters: {
        project_code: activeFilters.project_code || undefined,
      },
      autoFetch: Boolean(companyId),
      passAsObject: false,
      errorMessage: 'Failed to load material reconciliations.',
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
    modelName: 'MaterialReconciliation',
    selectedCompany: companyId,
    urlCompanyKey: 'company_id',
    deleteApiFn: materialReconciliationApi.remove,
    historyApiFn: materialReconciliationApi.getHistory,
    modelHistoryApiFn: materialReconciliationApi.getModelHistory,
    onDeleteSuccess: () => {
      load();
    },
    recordLabel: (r) => r.item_ref || r.boq_code || `#${r.id}`,
  });

  const onEdit = useCallback((row) => {
    setActiveRecord(row);
    editModal.show();
  }, [editModal]);

  const onViewDetails = useCallback((row) => {
    setActiveRecord(row);
    viewModal.show();
  }, [viewModal]);

  const { columns, actions } = useReconciliationTableConfig({
    onEdit,
    onView: onViewDetails,
    onDelete: recordActions.deleteConfirmModal.show,
    onHistory: recordActions.recordHistoryModal.show,
    optionMaps,
  });

  const avgWastage = rows?.length
    ? (rows.reduce((s, r) => s + (Number(r.wastage_pct) || 0), 0) / rows.length).toFixed(2)
    : null;

  return (
    <>
      {apiError && (
        <Alert variant="danger" dismissible onClose={() => setApiError(null)} className="mb-3">
          {apiError?.message || 'Failed to load material reconciliations.'}
        </Alert>
      )}

      <ConstructionFilterBar
        fields={fields}
        filterKeys={['project_code']}
        activeFilterCount={activeFilterCount}
        appliedFilters={appliedFilters}
        handleFilterChange={handleFilterChange}
        handleClearFilters={handleClearFilters}
        showCreate={can.create}
        onCreate={createModal.show}
        createLabel="New Record"
        createDisabled={!companyId}
        showHistory={can.auditViewModel}
        onHistory={recordActions.modelHistoryModal.show}
      />

      <div className="d-flex align-items-center mb-2 mt-3">
        <h6 className="mb-0 fw-semibold">
          Material Reconciliation{' '}
          {avgWastage != null && (
            <Badge bg="info" className="ms-2">
              Avg wastage {avgWastage}%
            </Badge>
          )}
        </h6>
      </div>

      <SmartTableSection
        label="Material Reconciliation List"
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
        emptyText="No material reconciliations yet."
        selectCompanyText="Select a company first to view material reconciliations."
      />

      {createModal.open && (
        <ReconciliationModal show={createModal.open} onHide={createModal.hide} onSaved={load} />
      )}

      {editModal.open && activeRecord && (
        <ReconciliationModal
          show={editModal.open}
          onHide={editModal.hide}
          record={activeRecord}
          onSaved={load}
        />
      )}

      {viewModal.open && activeRecord && (
        <ViewReconciliationModal
          show={viewModal.open}
          onHide={viewModal.hide}
          reconciliationId={activeRecord.id}
        />
      )}

      <ModuleActionModals recordActions={recordActions} />
    </>
  );
};

export default ReconciliationTab;
