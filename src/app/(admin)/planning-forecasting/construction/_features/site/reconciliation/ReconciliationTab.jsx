'use client';

import { useCallback, useMemo, useState } from 'react';
import { Alert, Badge } from 'react-bootstrap';
import {
  SmartTableSection,
  useDropdownSource,
  useModal,
  useWorkspaceList,
  useWorkspaceScope,
} from '@/core';
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions';
import ConstructionFilterBar from '../../../_shared/ConstructionFilterBar';
import { buildOptionMap } from '../../../_shared/useConstructionOptionMaps';
import { materialReconciliationApi } from '../utils/siteApi';
import useReconciliationTableConfig from './hooks/useReconciliationTableConfig';
import ReconciliationModal from './modals/ReconciliationModal';
import ViewReconciliationModal from './modals/ViewReconciliationModal';

const ReconciliationTab = () => {
  const { companyId, can } = useWorkspaceScope();

  const RECON_FILTERS = [
    {
      key: 'project_code',
      label: 'Project',
      apiKey: 'project',
      responseKey: 'projects',
      valueKey: 'project_code',
      labelKey: (item) => `${item.project_name} (${item.project_code})`,
    },
  ];

  const { options: itemOptions } = useDropdownSource('construction_recon_item', {
    utilsApi: materialReconciliationApi.getUtils,
    companyId,
    requiresCompany: true,
    apiKey: 'item',
    responseKey: 'key',
    valueKey: 'id',
    labelKey: (item) => `${item.name} (${item.sku})`,
  });

  const optionMaps = useMemo(() => ({ item: buildOptionMap(itemOptions) }), [itemOptions]);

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
    queryKey: ['construction-reconciliation', companyId],
    queryFn: ({ page, pageSize: size, filters }) =>
      materialReconciliationApi.list({
        company_id: companyId,
        page,
        page_size: size,
        project_code: filters.project_code || undefined,
      }),
    enabled: Boolean(companyId),
    filterKeys: ['project_code'],
    errorMessage: 'Failed to load material reconciliations.',
  });

  const createModal = useModal();
  const editModal = useModal();
  const viewModal = useModal();
  const [activeRecord, setActiveRecord] = useState(null);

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
        utilsApi={materialReconciliationApi.getUtils}
        companyId={companyId}
        filters={RECON_FILTERS}
        activeFilters={activeFilters}
        activeFilterCount={activeFilterCount}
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
