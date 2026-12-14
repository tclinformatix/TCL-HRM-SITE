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
import { strategicGoalApi } from '../../utils/structureApi';
import GoalsModal from './components/GoalsModal';
import GoalDetailModal from './components/GoalDetailModal';
import { useGoalsTableConfig } from './hooks/useGoalsTableConfig';

export default function GoalsTab() {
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
    queryKey: ['pf-goals', companyId],
    queryFn: ({ page, pageSize: size, search }) =>
      strategicGoalApi.list(companyId, {
        page,
        page_size: size,
        search: search || undefined,
      }),
    enabled: Boolean(companyId),
    errorMessage: 'Failed to load goals.',
  });

  const [selected, setSelected] = useState(null);
  const editModal = useModal();
  const detailModal = useModal();

  const recordActions = useRecordActions({
    modelName: 'Strategic Goal',
    selectedCompany: companyId,
    urlCompanyKey: 'company_id',
    deleteApiFn: strategicGoalApi.remove,
    historyApiFn: strategicGoalApi.history,
    modelHistoryApiFn: strategicGoalApi.modelHistory,
    onDeleteSuccess: () => load(),
    recordLabel: (r) => r.title || `#${r.id}`,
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

  const { columns, actions } = useGoalsTableConfig({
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
            New Strategic Goal
          </AppButton>
        )}

        {can.auditViewModel && (
          <ModelHistoryButton
            show={can.auditViewModel}
            onClick={recordActions.modelHistoryModal.show}
            disabled={!companyId || loading}
          />
        )}
      </div>

      <SmartTableSection
        label="Strategic Goals List"
        data={rows}
        columns={columns}
        actions={actions}
        can={can}
        pagination={pagination}
        tableLoading={loading}
        searchText={searchText}
        onSearchChange={setSearchText}
        searchPlaceholder="Search strategic goals…"
        pageSize={pageSize}
        onPageSizeChange={handlePageSizeChange}
        onPageChange={handlePageChange}
        company={companyId}
        onRowClick={onViewDetails}
        emptyText="No strategic goals yet."
        selectCompanyText="Select a company first."
      />

      <GoalsModal
        show={editModal.open}
        onHide={editModal.hide}
        record={selected}
        onSuccess={load}
      />

      <GoalDetailModal
        show={detailModal.open}
        onHide={detailModal.hide}
        goalId={selected?.id}
      />

      <ModuleActionModals recordActions={recordActions} />
    </>
  );
}
