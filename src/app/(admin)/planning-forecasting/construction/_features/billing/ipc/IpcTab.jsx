'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Alert } from 'react-bootstrap';
import { SmartTableSection, useModal, useWorkspaceList, useWorkspaceScope } from '@/core';
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions';
import { formatMoney } from '@/utils/numberFormatter';
import ConstructionFilterBar from '../../../_shared/ConstructionFilterBar';
import { useStaticOptionMaps } from '../../../_shared/useConstructionOptionMaps';
import { ipcApi } from '../../../utils/constructionApi';
import useIpcTableConfig from './hooks/useIpcTableConfig';
import CreateIpcModal from './modals/CreateIpcModal';
import PostReceiptModal from './modals/PostReceiptModal';

const IpcTab = () => {
  const router = useRouter();
  const { companyId, can } = useWorkspaceScope();
  const createModal = useModal();
  const receiptModal = useModal();

  const [viewingDetails, setViewingDetails] = useState(null);
  const [loadingViewId, setLoadingViewId] = useState(null);

  const IPC_FILTERS = [
    {
      key: 'contract',
      label: 'Contract',
      apiKey: 'contract',
      valueKey: 'id',
      labelKey: (c) => `${c.contract_no} — ${c.title}`,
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

  const optionMaps = useStaticOptionMaps(ipcApi.getUtils, 'ipc', { status: 'status' });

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
    queryKey: ['construction-ipc', companyId],
    queryFn: ({ page, pageSize: size, filters }) =>
      ipcApi.list({
        company_id: companyId,
        page,
        page_size: size,
        contract: filters.contract || undefined,
        status: filters.status || undefined,
      }),
    enabled: Boolean(companyId),
    filterKeys: ['contract', 'status'],
    errorMessage: 'Failed to load IPCs.',
  });

  const recordActions = useRecordActions({
    modelName: 'InterimPaymentCertificate',
    selectedCompany: companyId,
    urlCompanyKey: 'company_id',
    deleteApiFn: ipcApi.remove,
    historyApiFn: ipcApi.getHistory,
    modelHistoryApiFn: ipcApi.getModelHistory,
    onDeleteSuccess: () => {
      load();
    },
    recordLabel: (r) => r.ipc_no || `#${r.id}`,
  });

  const handleView = (row) => {
    setLoadingViewId(row.id);
    router.push(`/planning-forecasting/construction/ipc/${row.id}`);
  };

  const handlePostReceipt = (row) => {
    setViewingDetails(row);
    receiptModal.show();
  };

  const { columns, actions } = useIpcTableConfig({
    onPostReceipt: handlePostReceipt,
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
          {apiError?.message || 'Failed to load IPCs.'}
        </Alert>
      )}

      <ConstructionFilterBar
        utilsApi={ipcApi.getUtils}
        companyId={companyId}
        filters={IPC_FILTERS}
        activeFilters={activeFilters}
        activeFilterCount={activeFilterCount}
        handleFilterChange={handleFilterChange}
        handleClearFilters={handleClearFilters}
        showCreate={can.create}
        onCreate={createModal.show}
        createLabel="New IPC"
        createDisabled={!companyId}
        showHistory={can.auditViewModel}
        onHistory={recordActions.modelHistoryModal.show}
      />

      <div className="mt-3">
        <SmartTableSection
          label="Interim Payment Certificates (IPC)"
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
          emptyText="No IPCs recorded."
          selectCompanyText={!companyId ? 'Select a company first.' : 'No IPCs found.'}
          onRowClick={(row) => {
            handleView(row);
          }}
        />
      </div>

      <CreateIpcModal
        show={createModal.open}
        onHide={createModal.hide}
        onSaved={(id) => {
          load();
          if (id) {
            handleView({ id });
          }
        }}
      />

      <PostReceiptModal
        show={receiptModal.open}
        onHide={() => {
          receiptModal.hide();
          setViewingDetails(null);
        }}
        ipc={viewingDetails}
        onSaved={load}
      />

      <ModuleActionModals recordActions={recordActions} />
    </>
  );
};

export const Amount = ({ label, value, sign = '', bold = false }) => (
  <div className={`d-flex justify-content-between align-items-center py-1 ${bold ? 'fw-bold border-top pt-2' : ''}`}>
    <span className="text-muted small">{label}</span>
    <span className="font-monospace">
      {sign && `${sign}`}
      {value != null ? formatMoney(value) : '—'}
    </span>
  </div>
);

export default IpcTab;
