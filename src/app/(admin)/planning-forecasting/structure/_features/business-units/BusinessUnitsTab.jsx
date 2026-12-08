'use client';

import React, { useEffect, useState } from 'react';
import { Alert } from 'react-bootstrap';
import {
  AppButton,
  ModelHistoryButton,
  SmartTableSection,
  useModal,
  useWorkspaceScope,
} from '@/core';
import { useRecordActions, ModuleActionModals } from '@/hooks/useRecordActions';
import useModuleFilters from '@/hooks/useModuleFilters';
import useFetchList from '@/hooks/useFetchList';
import { businessUnitApi } from '../../utils/structureApi';
import BusinessUnitModal from './components/BusinessUnitModal';
import BusinessUnitDetailModal from './components/BusinessUnitDetailModal';
import { useBusinessUnitsTableConfig } from './hooks/useBusinessUnitsTableConfig';

export default function BusinessUnitsTab() {
  const { companyId, can } = useWorkspaceScope();

  const {
    page,
    pageSize,
    searchText,
    setSearchText,
    handlePageChange,
    handlePageSizeChange,
    activeFilters,
  } = useModuleFilters({
    selectedCompany: companyId,
    urlCompanyKey: 'company_id',
  });

  const {
    dataList: rows,
    pagination,
    loading,
    apiError,
    setApiError,
    fetchList: fetchBusinessUnits,
  } = useFetchList(
    (compId, size, pageNum, activeFlts) =>
      businessUnitApi.list(compId, {
        page: pageNum,
        page_size: size,
        search: activeFlts.search || undefined,
      }),
    { errorMessage: 'Failed to load business units.' }
  );

  const [selected, setSelected] = useState(null);
  const editModal = useModal();
  const detailModal = useModal();

  const load = () => fetchBusinessUnits(companyId, page, pageSize, activeFilters);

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

  useEffect(() => {
    if (companyId) {
      fetchBusinessUnits(companyId, page, pageSize, activeFilters);
    }
  }, [companyId, page, pageSize, activeFilters, fetchBusinessUnits]);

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
          {apiError}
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
