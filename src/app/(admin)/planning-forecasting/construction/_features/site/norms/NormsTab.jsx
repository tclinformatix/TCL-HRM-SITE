'use client';

import { useCallback, useMemo, useState } from 'react';
import { Alert } from 'react-bootstrap';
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
import { productivityNormApi } from '../utils/siteApi';
import useNormsTableConfig from './hooks/useNormsTableConfig';
import NormsModal from './modals/NormsModal';
import ViewNormModal from './modals/ViewNormModal';

const NormsTab = () => {
  const { companyId, can } = useWorkspaceScope();

  const NORMS_FILTERS = [
    {
      key: 'is_active',
      label: 'Status',
      placeholder: 'All Statuses',
      isStatic: true,
      requiresCompany: false,
      options: [
        { value: 'true', label: 'Active' },
        { value: 'false', label: 'Inactive' },
      ],
    },
  ];

  const { options: uomOptions } = useDropdownSource('construction_norm_uom', {
    utilsApi: productivityNormApi.getUtils,
    companyId,
    requiresCompany: true,
    apiKey: 'uom',
    responseKey: 'uom',
    valueKey: 'id',
    labelKey: (item) => `${item.name} (${item.symbol})`,
  });

  const optionMaps = useMemo(() => ({ uom: buildOptionMap(uomOptions) }), [uomOptions]);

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
    queryKey: ['construction-norms', companyId],
    queryFn: ({ page, pageSize: size, filters }) =>
      productivityNormApi.list({
        company_id: companyId,
        page,
        page_size: size,
        is_active: filters.is_active || undefined,
      }),
    enabled: Boolean(companyId),
    filterKeys: ['is_active'],
    errorMessage: 'Failed to load productivity norms.',
  });

  const createModal = useModal();
  const editModal = useModal();
  const viewModal = useModal();
  const [activeRecord, setActiveRecord] = useState(null);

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
        utilsApi={productivityNormApi.getUtils}
        companyId={companyId}
        filters={NORMS_FILTERS}
        activeFilters={activeFilters}
        activeFilterCount={activeFilterCount}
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
