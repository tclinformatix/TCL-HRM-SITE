'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Alert } from 'react-bootstrap';
import { SmartTableSection, useWorkspaceScope } from '@/core';
import { useModal } from '@/hooks/useModalView';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';
import useFetchList from '@/hooks/useFetchList';
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions';
import ConstructionFilterBar from '../../../_shared/ConstructionFilterBar';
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
  } = useDependencyDropdowns(raBillApi.getUtils, {
    company: {
      value: companyId,
      queryParamKey: 'company_id',
    },
    project: {
      dependsOn: 'company',
      apiKey: 'project',
      queryParamKey: 'project_code',
      label: 'Project',
      valueKey: 'project_code',
      labelKey: 'project_name',
    },
    package: {
      dependsOn: 'project',
      apiKey: 'subcontractor_package',
      queryParamKey: 'package',
      label: 'Subcontract Package',
      valueKey: 'id',
      labelKey: (p) => `${p.package_no} — ${p.title || ''}`,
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

  const {
    dataList: rows,
    pagination,
    loading,
    apiError,
    setApiError,
    fetchList: fetchRaBills,
  } = useFetchList(
    (compId, size, pageNum, activeFlts) =>
      raBillApi.list({
        company_id: compId,
        page: pageNum,
        page_size: size,
        package: activeFlts.package || undefined,
        status: activeFlts.status || undefined,
      }),
    {
      companyId,
      page: pageNo,
      pageSize,
      filters: {
        package: activeFilters.package || undefined,
        status: activeFilters.status || undefined,
      },
      autoFetch: true,
      passAsObject: false,
      errorMessage: 'Failed to load Subcontractor RA Bills.',
    }
  );

  const load = () => {
    fetchRaBills(companyId, pageNo, pageSize, activeFilters);
  };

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
        fields={fields}
        filterKeys={['project_code', 'package', 'status']}
        activeFilterCount={activeFilterCount}
        appliedFilters={appliedFilters}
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
