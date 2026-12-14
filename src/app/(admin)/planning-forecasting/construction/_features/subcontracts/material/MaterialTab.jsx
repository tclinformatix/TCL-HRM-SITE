'use client';

import { useCallback, useState } from 'react';
import { Alert } from 'react-bootstrap';
import { SmartTableSection, useModal, useWorkspaceList, useWorkspaceScope } from '@/core';
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions';
import ConstructionFilterBar from '../../../_shared/ConstructionFilterBar';
import { materialToScApi } from '../../../utils/constructionApi';
import useMaterialsTableConfig from './hooks/useMaterialsTableConfig';
import MaterialModal from './modals/MaterialModal';
import ViewMaterialModal from './modals/ViewMaterialModal';

const MaterialTab = () => {
  const { companyId, can } = useWorkspaceScope();

  const MATERIAL_FILTERS = [
    {
      key: 'project_code',
      label: 'Project',
      apiKey: 'project',
      searchParam: 'project_search',
      valueKey: 'project_code',
      labelKey: (item) => `${item.project_name} (${item.project_code})`,
    },
    {
      key: 'package',
      label: 'Package',
      apiKey: 'subcontractor_package',
      dependsOn: 'project_code',
      dependencyParam: 'project_code',
      searchParam: 'subcontractor_package_search',
      valueKey: 'id',
      labelKey: (item) => `${item.title} (${item.package_no})`,
    },
    {
      key: 'subcontractor_id',
      label: 'Subcontractor',
      apiKey: 'vendor',
      searchParam: 'vendor_search',
      valueKey: 'id',
      labelKey: (item) =>
        item.supplier_name ||
        item.name ||
        item.vendor_code ||
        item.display_name ||
        `Vendor (${item.id ? item.id.substring(0, 8) : ''})`,
    },
  ];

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
    queryKey: ['construction-material-to-sc', companyId],
    queryFn: ({ page, pageSize: size, filters }) =>
      materialToScApi.list({
        company_id: companyId,
        page,
        page_size: size,
        package: filters.package || undefined,
        project_code: filters.project_code || undefined,
        subcontractor_id: filters.subcontractor_id || undefined,
      }),
    enabled: Boolean(companyId),
    filterKeys: ['project_code', 'package', 'subcontractor_id'],
    dependentFilters: { project_code: ['package'] },
    errorMessage: 'Failed to load material records.',
  });

  const formModal = useModal();
  const viewModal = useModal();
  const [selectedMaterial, setSelectedMaterial] = useState(null);
  const [viewMaterialId, setViewMaterialId] = useState(null);

  const recordActions = useRecordActions({
    modelName: 'MaterialIssueToSubcontractor',
    selectedCompany: companyId,
    urlCompanyKey: 'company_id',
    deleteApiFn: materialToScApi.remove,
    historyApiFn: materialToScApi.getHistory,
    modelHistoryApiFn: materialToScApi.getModelHistory,
    onDeleteSuccess: () => {
      load();
    },
    recordLabel: (r) => r.item_ref || r.material_issue_ref || `#${r.id}`,
  });

  const onCreate = () => {
    setSelectedMaterial(null);
    formModal.show();
  };

  const onViewDetails = useCallback((row) => {
    setViewMaterialId(row.id);
    viewModal.show();
  }, [viewModal]);

  const onEditDetails = useCallback((row) => {
    setSelectedMaterial(row);
    formModal.show();
  }, [formModal]);

  const { columns, actions } = useMaterialsTableConfig({
    onView: onViewDetails,
    onEdit: onEditDetails,
    onDelete: recordActions.deleteConfirmModal.show,
    onHistory: recordActions.recordHistoryModal.show,
    can,
  });

  return (
    <>
      {apiError && (
        <Alert variant="danger" dismissible onClose={() => setApiError(null)} className="mb-3">
          {apiError?.message || 'Failed to load material records.'}
        </Alert>
      )}

      <ConstructionFilterBar
        utilsApi={materialToScApi.getUtils}
        companyId={companyId}
        filters={MATERIAL_FILTERS}
        activeFilters={activeFilters}
        activeFilterCount={activeFilterCount}
        handleFilterChange={handleFilterChange}
        handleClearFilters={handleClearFilters}
        showCreate={can.create}
        onCreate={onCreate}
        createLabel="New Record"
        createDisabled={!companyId}
        showHistory={can.auditViewModel}
        onHistory={recordActions.modelHistoryModal.show}
      />

      <SmartTableSection
        label="Material Issues List"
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
        emptyText="No material issues yet."
        selectCompanyText="Select a company first to view material issues."
      />

      <MaterialModal
        show={formModal.open}
        onHide={() => {
          formModal.hide();
          setSelectedMaterial(null);
        }}
        record={selectedMaterial}
        onSaved={load}
      />

      <ViewMaterialModal
        show={viewModal.open}
        onHide={() => {
          viewModal.hide();
          setViewMaterialId(null);
        }}
        materialId={viewMaterialId}
      />

      <ModuleActionModals recordActions={recordActions} />
    </>
  );
};

export default MaterialTab;
