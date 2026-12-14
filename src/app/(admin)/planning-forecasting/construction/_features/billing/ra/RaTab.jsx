'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Alert } from 'react-bootstrap';
import { SmartTableSection, useModal, useWorkspaceList, useWorkspaceScope } from '@/core';
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions';
import ConstructionFilterBar from '../../../_shared/ConstructionFilterBar';
import { useStaticOptionMaps } from '../../../_shared/useConstructionOptionMaps';
import { raBillApi } from '../../../utils/constructionApi';
import useRaTableConfig from './hooks/useRaTableConfig';
import CreateRaModal from './modals/CreateRaModal';
import PayRaModal from './modals/PayRaModal';

const RaTab = () => {
  const router = useRouter();
  const { companyId, can } = useWorkspaceScope();
  const createModal = useModal();
  const payModal = useModal();

  const [viewingDetails, setViewingDetails] = useState(null);
  const [loadingViewId, setLoadingViewId] = useState(null);

  const RA_FILTERS = [
    {
      key: 'project_code',
      label: 'Project',
      apiKey: 'project',
      valueKey: 'project_code',
      labelKey: 'project_name',
    },
    {
      key: 'package',
      label: 'Subcontract Package',
      apiKey: 'subcontractor_package',
      dependsOn: 'project_code',
      dependencyParam: 'project_code',
      valueKey: 'id',
      labelKey: (p) => `${p.package_no} — ${p.title || ''}`,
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

  const optionMaps = useStaticOptionMaps(raBillApi.getUtils, 'ra', { status: 'status' });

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
    queryKey: ['construction-ra', companyId],
    queryFn: ({ page, pageSize: size, filters }) =>
      raBillApi.list({
        company_id: companyId,
        page,
        page_size: size,
        package: filters.package || undefined,
        status: filters.status || undefined,
      }),
    enabled: Boolean(companyId),
    filterKeys: ['project_code', 'package', 'status'],
    dependentFilters: { project_code: ['package'] },
    errorMessage: 'Failed to load Subcontractor RA Bills.',
  });

  const recordActions = useRecordActions({
    modelName: 'SubcontractorRABill',
    selectedCompany: companyId,
    urlCompanyKey: 'company_id',
    deleteApiFn: raBillApi.remove,
    historyApiFn: raBillApi.getHistory,
    modelHistoryApiFn: raBillApi.getModelHistory,
    onDeleteSuccess: () => {
      load();
    },
    recordLabel: (r) => r.ra_no || `#${r.id}`,
  });

  const handleView = (row) => {
    setLoadingViewId(row.id);
    router.push(`/planning-forecasting/construction/ra/${row.id}`);
  };

  const handlePay = (row) => {
    setViewingDetails(row);
    payModal.show();
  };

  const { columns, actions } = useRaTableConfig({
    onPay: handlePay,
    onDelete: recordActions.deleteConfirmModal.show,
    onHistory: recordActions.recordHistoryModal.show,
    onView: handleView,
    loadingViewId,
    can,
    optionMaps,
  });

  return (
    <>
      {apiError && (
        <Alert variant="danger" dismissible onClose={() => setApiError(null)} className="mb-3">
          {apiError?.message || 'Failed to load Subcontractor RA Bills.'}
        </Alert>
      )}

      <ConstructionFilterBar
        utilsApi={raBillApi.getUtils}
        companyId={companyId}
        filters={RA_FILTERS}
        activeFilters={activeFilters}
        activeFilterCount={activeFilterCount}
        handleFilterChange={handleFilterChange}
        handleClearFilters={handleClearFilters}
        showCreate={can.create}
        onCreate={createModal.show}
        createLabel="New RA"
        createDisabled={!companyId}
        showHistory={can.auditViewModel}
        onHistory={recordActions.modelHistoryModal.show}
      />

      <div className="mt-3">
        <SmartTableSection
          label="Subcontractor RA Bills"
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
          emptyText="No Subcontractor RA Bills recorded."
          selectCompanyText={!companyId ? 'Select a company first.' : 'No RA Bills found.'}
          onRowClick={(row) => {
            handleView(row);
          }}
        />
      </div>

      <CreateRaModal
        show={createModal.open}
        onHide={createModal.hide}
        onSaved={(id) => {
          load();
          if (id) {
            handleView({ id });
          }
        }}
      />

      <PayRaModal
        show={payModal.open}
        onHide={() => {
          payModal.hide();
          setViewingDetails(null);
        }}
        ra={viewingDetails}
        onSaved={load}
      />

      <ModuleActionModals recordActions={recordActions} />
    </>
  );
};

export default RaTab;
