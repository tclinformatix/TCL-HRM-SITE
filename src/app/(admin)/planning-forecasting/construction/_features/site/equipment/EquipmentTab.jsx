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
import { equipmentLogApi } from '../utils/siteApi';
import useEquipmentTableConfig from './hooks/useEquipmentTableConfig';
import EquipmentModal from './modals/EquipmentModal';
import ViewEquipmentModal from './modals/ViewEquipmentModal';

const EquipmentTab = () => {
  const { companyId, can } = useWorkspaceScope();

  const EQUIPMENT_FILTERS = [
    {
      key: 'project_code',
      label: 'Project',
      apiKey: 'project',
      responseKey: 'projects',
      valueKey: 'project_code',
      labelKey: (item) => `${item.project_name} (${item.project_code})`,
    },
  ];

  const { options: resourceOptions } = useDropdownSource('construction_equipment_resource', {
    utilsApi: equipmentLogApi.getUtils,
    companyId,
    requiresCompany: true,
    apiKey: 'resource',
    valueKey: 'id',
    labelKey: (item) => `${item.name} (${item.code})`,
  });

  const optionMaps = useMemo(
    () => ({ resource: buildOptionMap(resourceOptions) }),
    [resourceOptions]
  );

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
    queryKey: ['construction-equipment', companyId],
    queryFn: ({ page, pageSize: size, filters }) =>
      equipmentLogApi.list({
        company_id: companyId,
        page,
        page_size: size,
        project_code: filters.project_code || undefined,
      }),
    enabled: Boolean(companyId),
    filterKeys: ['project_code'],
    errorMessage: 'Failed to load equipment logs.',
  });

  const createModal = useModal();
  const editModal = useModal();
  const viewModal = useModal();
  const [activeRecord, setActiveRecord] = useState(null);

  const recordActions = useRecordActions({
    modelName: 'EquipmentLog',
    selectedCompany: companyId,
    urlCompanyKey: 'company_id',
    deleteApiFn: equipmentLogApi.remove,
    historyApiFn: equipmentLogApi.getHistory,
    modelHistoryApiFn: equipmentLogApi.getModelHistory,
    onDeleteSuccess: () => {
      load();
    },
    recordLabel: (r) => r.log_date || `#${r.id}`,
  });

  const onEdit = useCallback((row) => {
    setActiveRecord(row);
    editModal.show();
  }, [editModal]);

  const onViewDetails = useCallback((row) => {
    setActiveRecord(row);
    viewModal.show();
  }, [viewModal]);

  const { columns, actions } = useEquipmentTableConfig({
    onEdit,
    onView: onViewDetails,
    onDelete: recordActions.deleteConfirmModal.show,
    onHistory: recordActions.recordHistoryModal.show,
    optionMaps,
  });

  const avgUtil = rows?.length
    ? (rows.reduce((s, r) => s + (Number(r.utilisation_pct) || 0), 0) / rows.length).toFixed(1)
    : null;

  return (
    <>
      {apiError && (
        <Alert variant="danger" dismissible onClose={() => setApiError(null)} className="mb-3">
          {apiError?.message || 'Failed to load equipment logs.'}
        </Alert>
      )}

      <ConstructionFilterBar
        utilsApi={equipmentLogApi.getUtils}
        companyId={companyId}
        filters={EQUIPMENT_FILTERS}
        activeFilters={activeFilters}
        activeFilterCount={activeFilterCount}
        handleFilterChange={handleFilterChange}
        handleClearFilters={handleClearFilters}
        showCreate={can.create}
        onCreate={createModal.show}
        createLabel="New Log"
        createDisabled={!companyId}
        showHistory={can.auditViewModel}
        onHistory={recordActions.modelHistoryModal.show}
      />

      <div className="d-flex align-items-center mb-2 mt-3">
        <h6 className="mb-0 fw-semibold">
          Equipment Logs{' '}
          {avgUtil != null && (
            <Badge bg="info" className="ms-2">
              Avg util {avgUtil}%
            </Badge>
          )}
        </h6>
      </div>

      <SmartTableSection
        label="Equipment Logs List"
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
        emptyText="No equipment logs yet."
        selectCompanyText="Select a company first to view equipment logs."
      />

      {createModal.open && (
        <EquipmentModal show={createModal.open} onHide={createModal.hide} onSaved={load} />
      )}

      {editModal.open && activeRecord && (
        <EquipmentModal
          show={editModal.open}
          onHide={editModal.hide}
          record={activeRecord}
          onSaved={load}
        />
      )}

      {viewModal.open && activeRecord && (
        <ViewEquipmentModal
          show={viewModal.open}
          onHide={viewModal.hide}
          equipmentId={activeRecord.id}
        />
      )}

      <ModuleActionModals recordActions={recordActions} />
    </>
  );
};

export default EquipmentTab;
