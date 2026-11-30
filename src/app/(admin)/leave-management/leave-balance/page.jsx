'use client';

import React, { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useCrudList, CrudListPage, useModal, AppButton, showToast, applyServerErrors } from '@/core';
import { LEAVE_BALANCE_CONFIG } from './config/module.config';
import { leaveBalanceApi } from './utils/leaveBalanceApi';
import { useLeaveBalanceTableConfig } from './hooks/useLeaveBalanceTableConfig';
import CreateLeaveBalanceModal from './modals/CreateLeaveBalanceModal';
import BulkCarryForwardModal from './modals/BulkCarryForwardModal';
import { guideAnchor } from '@/guidance/anchor';

/**
 * Leave Balance Listing Page Container (Archetype A)
 * Declarative listing page powered by useCrudList and CrudListPage.
 */
export default function LeaveBalancesPage() {
  const queryClient = useQueryClient();
  const crud = useCrudList(LEAVE_BALANCE_CONFIG, leaveBalanceApi);
  const { columns } = useLeaveBalanceTableConfig({ basePath: LEAVE_BALANCE_CONFIG.basePath });

  const bulkCarryForwardModal = useModal();
  const [bulkSubmitting, setBulkSubmitting] = useState(false);

  const handleBulkCarryForward = async (payload, form) => {
    setBulkSubmitting(true);
    try {
      const res = await leaveBalanceApi.bulkCarryForward(payload);
      showToast(
        res?.message || res?.detail || 'Bulk carry forward completed successfully.',
        'success'
      );
      bulkCarryForwardModal.hide();
      queryClient.invalidateQueries({ queryKey: [LEAVE_BALANCE_CONFIG.queryKey] });
      crud.refetch();
    } catch (err) {
      const mapped = form?.setError ? applyServerErrors(err, form.setError) : false;
      if (!mapped) {
        showToast(
          err?.detail || err?.message || 'Failed to execute bulk carry forward.',
          'danger'
        );
      }
    } finally {
      setBulkSubmitting(false);
    }
  };

  return (
    <CrudListPage
      crud={crud}
      columns={columns}
      CreateModal={CreateLeaveBalanceModal}
      secondaryActions={
        crud.can.update ? (
          <AppButton
            {...guideAnchor('leave-balance.filters.bulk_carry_forward')}
            variant="outline-warning"
            size="sm"
            pill
            icon="solar:restart-broken"
            onClick={bulkCarryForwardModal.show}
          >
            Bulk Carry Forward
          </AppButton>
        ) : null
      }
    >
      {crud.can.update && bulkCarryForwardModal.open && (
        <BulkCarryForwardModal
          show={bulkCarryForwardModal.open}
          onHide={bulkCarryForwardModal.hide}
          onSubmit={handleBulkCarryForward}
          submitting={bulkSubmitting}
          preselectedCompany={crud.company}
          preselectedYear={crud.filterValues?.year}
        />
      )}
    </CrudListPage>
  );
}
