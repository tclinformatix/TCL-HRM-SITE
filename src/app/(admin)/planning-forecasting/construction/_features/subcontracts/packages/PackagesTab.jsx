'use client';

import { useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Alert } from 'react-bootstrap';
import { SmartTableSection, useModal, useWorkspaceList, useWorkspaceScope } from '@/core';
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions';
import ConstructionFilterBar from '../../../_shared/ConstructionFilterBar';
import { useStaticOptionMaps } from '../../../_shared/useConstructionOptionMaps';
import { subcontractPackageApi } from '../utils/subcontractApi';
import usePackagesTableConfig from './hooks/usePackagesTableConfig';
import CreatePackageModal from './modals/CreatePackageModal';

const PackagesTab = () => {
  const router = useRouter();
  const { companyId, can } = useWorkspaceScope();

  const PACKAGE_FILTERS = [
    {
      key: 'project_code',
      label: 'Project',
      apiKey: 'project',
      searchParam: 'project_search',
      valueKey: 'project_code',
      labelKey: (item) => `${item.project_name} (${item.project_code})`,
    },
    {
      key: 'status',
      label: 'Status',
      isStatic: true,
      responseKey: 'status',
      valueKey: 'id',
      labelKey: 'name',
    },
  ];

  const optionMaps = useStaticOptionMaps(subcontractPackageApi.getUtils, 'subcontract-packages', {
    execution_mode: 'execution_mode',
    status: 'status',
  });

  const {
    rows,
    pagination,
    loading,
    apiError,
    setApiError,
    reload: load,
    pageSize,
    searchText,
    setSearchText,
    activeFilters,
    activeFilterCount,
    handleFilterChange,
    handleClearFilters,
    handlePageChange,
    handlePageSizeChange,
  } = useWorkspaceList({
    queryKey: ['construction-packages', companyId],
    queryFn: ({ page, pageSize: size, search, filters }) =>
      subcontractPackageApi.list({
        company_id: companyId,
        page,
        page_size: size,
        search: search || undefined,
        project_code: filters.project_code || undefined,
        status: filters.status || undefined,
      }),
    enabled: Boolean(companyId),
    filterKeys: ['project_code', 'status'],
    errorMessage: 'Failed to load subcontract packages.',
  });

  const createModal = useModal();

  const recordActions = useRecordActions({
    modelName: 'SubcontractPackage',
    selectedCompany: companyId,
    urlCompanyKey: 'company_id',
    deleteApiFn: subcontractPackageApi.remove,
    historyApiFn: subcontractPackageApi.getHistory,
    modelHistoryApiFn: subcontractPackageApi.getModelHistory,
    onDeleteSuccess: () => {
      load();
    },
    recordLabel: (r) => r.package_no || r.title || `#${r.id}`,
  });

  const onViewDetails = useCallback((row) => {
    router.push(`/planning-forecasting/construction/packages/${row.id}`);
  }, [router]);

  const { columns, actions } = usePackagesTableConfig({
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
          {apiError?.message || 'Failed to load subcontract packages.'}
        </Alert>
      )}

      <ConstructionFilterBar
        utilsApi={subcontractPackageApi.getUtils}
        companyId={companyId}
        filters={PACKAGE_FILTERS}
        activeFilters={activeFilters}
        activeFilterCount={activeFilterCount}
        handleFilterChange={handleFilterChange}
        handleClearFilters={handleClearFilters}
        showCreate={can.create}
        onCreate={createModal.show}
        createLabel="New Package"
        createDisabled={!companyId}
        showHistory={can.auditViewModel}
        onHistory={recordActions.modelHistoryModal.show}
      />

      <SmartTableSection
        label="Subcontract Packages List"
        data={rows}
        columns={columns}
        actions={actions}
        can={can}
        pagination={pagination}
        tableLoading={loading}
        searchText={searchText}
        onSearchChange={setSearchText}
        searchPlaceholder="Search packages..."
        pageSize={pageSize}
        onPageSizeChange={handlePageSizeChange}
        onPageChange={handlePageChange}
        company={companyId}
        onRowClick={onViewDetails}
        emptyText="No packages yet."
        selectCompanyText="Select a company first to view packages."
      />

      <CreatePackageModal show={createModal.open} onHide={createModal.hide} onSaved={load} />

      <ModuleActionModals recordActions={recordActions} />
    </>
  );
};

export default PackagesTab;
