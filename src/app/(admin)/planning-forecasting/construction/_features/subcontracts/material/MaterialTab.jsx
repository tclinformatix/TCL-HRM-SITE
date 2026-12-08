'use client';

import { useCallback, useState } from 'react';
import { Alert } from 'react-bootstrap';
import { SmartTableSection, useWorkspaceScope } from '@/core';
import { useModal } from '@/hooks/useModalView';
import useFetchList from '@/hooks/useFetchList';
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';
import ConstructionFilterBar from '../../../_shared/ConstructionFilterBar';
import { materialToScApi } from '../../../utils/constructionApi';
import useMaterialsTableConfig from './hooks/useMaterialsTableConfig';
import MaterialModal from './modals/MaterialModal';
import ViewMaterialModal from './modals/ViewMaterialModal';

const MaterialTab = () => {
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
  } = useDependencyDropdowns(materialToScApi.getUtils, {
    company: {
      value: companyId,
      queryParamKey: 'company_id',
    },
    project: {
      dependsOn: 'company',
      apiKey: 'project',
      queryParamKey: 'project_code',
      searchParam: 'project_search',
      label: 'Project',
      valueKey: 'project_code',
      labelKey: (item) => `${item.project_name} (${item.project_code})`,
    },
    package: {
      dependsOn: 'project',
      apiKey: 'subcontractor_package',
      queryParamKey: 'package',
      searchParam: 'subcontractor_package_search',
      label: 'Package',
      valueKey: 'id',
      labelKey: (item) => `${item.title} (${item.package_no})`,
    },
    subcontractor: {
      dependsOn: 'company',
      apiKey: 'vendor',
      queryParamKey: 'subcontractor_id',
      searchParam: 'vendor_search',
      label: 'Subcontractor',
      valueKey: 'id',
      labelKey: (item) =>
        item.supplier_name ||
        item.name ||
        item.vendor_code ||
        item.display_name ||
        `Vendor (${item.id ? item.id.substring(0, 8) : ''})`,
    },
    work_order: {
      dependsOn: 'project',
      apiKey: 'work_order',
      queryParamKey: 'work_order_id',
      searchParam: 'work_order_search',
      label: 'Work Order',
      valueKey: 'id',
      labelKey: 'wo_no',
    },
  });

  const {
    dataList: rows,
    pagination,
    loading,
    apiError,
    setApiError,
    fetchList: fetchMaterials,
  } = useFetchList(
    (compId, size, pageNum, activeFlts) =>
      materialToScApi.list({
        company_id: compId,
        page: pageNum,
        page_size: size,
        package: activeFlts.package || undefined,
        project_code: activeFlts.project_code || undefined,
        subcontractor_id: activeFlts.subcontractor_id || undefined,
      }),
    {
      companyId,
      page: pageNo,
      pageSize,
      filters: {
        project_code: activeFilters.project_code || undefined,
        package: activeFilters.package || undefined,
        subcontractor_id: activeFilters.subcontractor_id || undefined,
      },
      autoFetch: Boolean(companyId),
      passAsObject: false,
      errorMessage: 'Failed to load material records.',
    }
  );

  const formModal = useModal();
  const viewModal = useModal();
  const [selectedMaterial, setSelectedMaterial] = useState(null);
  const [viewMaterialId, setViewMaterialId] = useState(null);

  const load = () => fetchMaterials(companyId, pageNo, pageSize, activeFilters);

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
    optionMaps,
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
        fields={fields}
        filterKeys={['project_code', 'package', 'subcontractor_id']}
        activeFilterCount={activeFilterCount}
        appliedFilters={appliedFilters}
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
