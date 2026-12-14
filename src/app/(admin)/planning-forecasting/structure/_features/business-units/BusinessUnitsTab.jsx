'use client';

import React, { useState } from 'react';
import { Alert } from 'react-bootstrap';
import {
  AppButton,
  ModelHistoryButton,
  SmartTableSection,
  useModal,
  useWorkspaceList,
  useWorkspaceScope,
} from '@/core';
import { useRecordActions, ModuleActionModals } from '@/hooks/useRecordActions';
import { businessUnitApi } from '../../utils/structureApi';
import BusinessUnitModal from './components/BusinessUnitModal';
import BusinessUnitDetailModal from './components/BusinessUnitDetailModal';
import { useBusinessUnitsTableConfig } from './hooks/useBusinessUnitsTableConfig';

export default function BusinessUnitsTab() {
  const { companyId, can } = useWorkspaceScope();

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
    handlePageChange,
    handlePageSizeChange,
  } = useWorkspaceList({
    queryKey: ['pf-business-units', companyId],
    queryFn: ({ page, pageSize: size, search }) =>
      businessUnitApi.list(companyId, {
        page,
        page_size: size,
        search: search || undefined,
      }),
    enabled: Boolean(companyId),
    errorMessage: 'Failed to load business units.',
  });

  const [selected, setSelected] = useState(null);
  const editModal = useModal();
  const detailModal = useModal();

  const recordActions = useRecordActions({
    modelName: 'Business Unit',
    selectedCompany: companyId,
    urlCompanyKey: 'company_id',
    deleteApiFn: businessUnitApi.remove,
    historyApiFn: businessUnitApi.history,
    modelHistoryApiFn: businessUnitApi.modelHistory,
    onDeleteSuccess: () => load(),
    recordLabel: (r) => r.name || `#${r.id}`,
  });

  const onCreate = () => {
    setSelected(null);
    editModal.show();
  };
  const onEdit = (row) => {
    setSelected(row);
    editModal.show();
  };
  const onViewDetails = (row) => {
    setSelected(row);
    detailModal.show();
  };

  const { columns, actions } = useBusinessUnitsTableConfig({
    onView: onViewDetails,
    onEdit,
    onDelete: recordActions.deleteConfirmModal.show,
    onHistory: recordActions.recordHistoryModal.show,
  });

  return (
    <>
      {apiError && (
        <Alert variant="danger" dismissible onClose={() => setApiError(null)} className="mb-3">
          {apiError?.message || String(apiError)}
        </Alert>
      )}

      <div className="d-flex justify-content-end align-items-center gap-2 mb-2">
        {can.create && (
          <AppButton
            variant="primary"
            size="sm"
            icon="solar:add-circle-broken"
            disabled={!companyId}
            onClick={onCreate}
          >
            New Business Unit
          </AppButton>
        )}

        {can.auditViewModel && (
          <ModelHistoryButton
            show={can.auditViewModel}
            onClick={recordActions.modelHistoryModal.show}
          />
        )}
      </div>

      <SmartTableSection
        label="Business Units List"
        data={rows}
        columns={columns}
        actions={actions}
        can={can}
        pagination={pagination}
        tableLoading={loading}
        searchText={searchText}
        onSearchChange={setSearchText}
        searchPlaceholder="Search business units…"
        pageSize={pageSize}
        onPageSizeChange={handlePageSizeChange}
        onPageChange={handlePageChange}
        company={companyId}
        onRowClick={onViewDetails}
        emptyText="No business units yet."
        selectCompanyText="Select a company first."
      />

      <BusinessUnitModal
        show={editModal.open}
        onHide={editModal.hide}
        record={selected}
        onSuccess={load}
      />

      <BusinessUnitDetailModal
        show={detailModal.open}
        onHide={detailModal.hide}
        buId={selected?.id}
      />

      <ModuleActionModals recordActions={recordActions} />
    </>
  );
}
