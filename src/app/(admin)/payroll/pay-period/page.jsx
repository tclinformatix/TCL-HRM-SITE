'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  AppButton,
  CrudListPage,
  applyServerErrors,
  showToast,
  useCrudList,
  useModal,
} from '@/core';

import { PAY_PERIOD_CONFIG } from './config/module.config';
import { payPeriodApi } from './utils/payPeriodApi';
import { usePayPeriodTableConfig } from './hooks/usePayPeriodTableConfig';
import CreatePayPeriodModal from './modals/CreatePayPeriodModal';
import EditPayPeriodModal from './modals/EditPayPeriodModal';
import GeneratePeriodsModal from './modals/GeneratePeriodsModal';
import BulkStatusUpdateModal from './modals/BulkStatusUpdateModal';
import ViewPayPeriodModal from './modals/ViewPayPeriodModal';

/**
 * Pay Periods List Page
 */
export default function PayPeriodPage() {
  const crud = useCrudList(PAY_PERIOD_CONFIG, payPeriodApi);

  const { data: utilsData } = useQuery({
    queryKey: ['pay-period-utils'],
    queryFn: () => payPeriodApi.getUtils({ static: 'true' }),
    staleTime: 5 * 60 * 1000,
  });

  const statusOptions = useMemo(
    () =>
      Object.entries(utilsData?.status || {}).map(([value, label]) => ({
        value,
        label,
      })),
    [utilsData?.status]
  );

  // Selection state for bulk status updates
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  const [actionSubmitting, setActionSubmitting] = useState(false);

  const generateModal = useModal();
  const bulkStatusModal = useModal();
  const viewModal = useModal();
  const [viewingRecordId, setViewingRecordId] = useState(null);

  useEffect(() => {
    setSelectedIds([]);
  }, [isSelectionMode, crud.company]);

  const handleSelectRow = useCallback((id, checked) => {
    setSelectedIds((prev) =>
      checked ? Array.from(new Set([...prev, id])) : prev.filter((item) => item !== id)
    );
  }, []);

  const handleSelectAll = useCallback(
    (checked) => {
      const currentIds = (crud.records || []).map((p) => p.id);
      if (checked) {
        setSelectedIds((prev) => Array.from(new Set([...prev, ...currentIds])));
      } else {
        setSelectedIds((prev) => prev.filter((id) => !currentIds.includes(id)));
      }
    },
    [crud.records]
  );

  const isAllSelected = useMemo(() => {
    if (!crud.records || crud.records.length === 0) return false;
    return crud.records.every((p) => selectedIds.includes(p.id));
  }, [crud.records, selectedIds]);

  const { columns } = usePayPeriodTableConfig({
    isSelectionMode,
    selectedIds,
    onSelectRow: handleSelectRow,
    isAllSelected,
    onSelectAll: handleSelectAll,
  });

  const handleOpenQuickView = useCallback(
    (record) => {
      setViewingRecordId(record.id);
      viewModal.show();
    },
    [viewModal]
  );

  const handleCloseQuickView = useCallback(() => {
    viewModal.hide();
    setViewingRecordId(null);
  }, [viewModal]);

  const handleGenerate = async (payload, form) => {
    setActionSubmitting(true);
    try {
      await payPeriodApi.generatePeriods(payload);
      showToast('Pay periods generated successfully.', 'success');
      generateModal.hide();
      crud.refetch();
    } catch (err) {
      if (!applyServerErrors(err, form?.setError)) {
        showToast(err?.message || 'Failed to generate pay periods.', 'danger');
      }
    } finally {
      setActionSubmitting(false);
    }
  };

  const handleBulkStatusUpdate = async (status, form) => {
    setActionSubmitting(true);
    try {
      await payPeriodApi.bulkStatusUpdate({
        period_ids: selectedIds,
        status,
      });
      showToast('Selected pay periods updated successfully.', 'success');
      bulkStatusModal.hide();
      setSelectedIds([]);
      setIsSelectionMode(false);
      crud.refetch();
    } catch (err) {
      if (!applyServerErrors(err, form?.setError)) {
        showToast(err?.message || 'Failed to bulk update status.', 'danger');
      }
    } finally {
      setActionSubmitting(false);
    }
  };

  const rowActions = useMemo(
    () => [
      {
        key: 'view',
        label: 'Quick View',
        isNavigation: false,
        onClick: handleOpenQuickView,
      },
      'edit',
      {
        key: 'delete',
        visibleWhen: (record) => Boolean(record?.can_delete),
        onClick: crud.onDelete,
      },
      'history',
    ],
    [handleOpenQuickView, crud.onDelete]
  );

  return (
    <CrudListPage
      config={PAY_PERIOD_CONFIG}
      crud={crud}
      columns={columns}
      actions={rowActions}
      tableTitle="Pay Periods"
      titleIcon="solar:calendar-mark-broken"
      emptyText={PAY_PERIOD_CONFIG.emptyText}
      CreateModal={CreatePayPeriodModal}
      EditModal={EditPayPeriodModal}
      createModalProps={{
        companies: crud.companies,
        companyId: crud.company,
        statusOptions,
      }}
      editModalProps={{
        companies: crud.companies,
        companyId: crud.company,
        statusOptions,
      }}
      extraActions={
        <>
          {crud.can?.create && (
            <AppButton
              variant="soft-primary"
              size="sm"
              icon="solar:calendar-add-broken"
              onClick={generateModal.show}
              disabled={!crud.company}
            >
              Generate Periods
            </AppButton>
          )}
          {crud.can?.update && (
            <AppButton
              variant={isSelectionMode ? 'soft-secondary' : 'soft-info'}
              size="sm"
              icon={isSelectionMode ? 'solar:close-circle-broken' : 'solar:checklist-minimalistic-broken'}
              onClick={() => setIsSelectionMode((prev) => !prev)}
              disabled={!crud.company}
            >
              {isSelectionMode ? 'Exit Selection' : 'Bulk Status'}
            </AppButton>
          )}
          {isSelectionMode && selectedIds.length > 0 && crud.can?.update && (
            <AppButton
              variant="warning"
              size="sm"
              icon="solar:refresh-circle-broken"
              onClick={bulkStatusModal.show}
            >
              Update Status ({selectedIds.length})
            </AppButton>
          )}
        </>
      }
    >
      <GeneratePeriodsModal
        show={generateModal.open}
        onHide={generateModal.hide}
        onSubmit={handleGenerate}
        companies={crud.companies}
        companyId={crud.company}
        submitting={actionSubmitting}
      />

      <BulkStatusUpdateModal
        show={bulkStatusModal.open}
        onHide={bulkStatusModal.hide}
        onSubmit={handleBulkStatusUpdate}
        selectedCount={selectedIds.length}
        statusOptions={statusOptions}
        submitting={actionSubmitting}
      />

      <ViewPayPeriodModal
        show={viewModal.open}
        onHide={handleCloseQuickView}
        recordId={viewingRecordId}
      />
    </CrudListPage>
  );
}
