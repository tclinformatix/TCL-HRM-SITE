'use client';

import React, { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { CrudDetailsPage, AppButton, ActionConfirmModal, useModal, showToast } from '@/core';
import { LEAVE_BALANCE_CONFIG } from '../config/module.config';
import { leaveBalanceDetailConfig } from '../config/detail.config';
import { leaveBalanceApi } from '../utils/leaveBalanceApi';
import EditLeaveBalanceModal from '../modals/EditLeaveBalanceModal';
import LeavesTakenCard from '../components/LeavesTakenCard';

/**
 * Leave Balance Details Page Container (Archetype A)
 * Declarative details view driven by CrudDetailsPage and leaveBalanceDetailConfig.
 */
export default function LeaveBalanceDetailsPage() {
  const queryClient = useQueryClient();
  const confirmModal = useModal();
  const [carryingForward, setCarryingForward] = useState(false);

  return (
    <CrudDetailsPage
      config={LEAVE_BALANCE_CONFIG}
      detailConfig={leaveBalanceDetailConfig}
      api={leaveBalanceApi}
      EditModal={EditLeaveBalanceModal}
      headerExtra={({ record, can }) => {
        const isEligiblePolicy =
          !record?.leave_policy?.include_earned_leave && !record?.leave_policy?.is_special_leave;
        if (!can?.update || !isEligiblePolicy) return null;

        return (
          <AppButton
            variant="outline-warning"
            icon="solar:restart-broken"
            loading={carryingForward}
            disabled={carryingForward}
            onClick={confirmModal.show}
          >
            Carry Forward
          </AppButton>
        );
      }}
      afterSections={({ record }) =>
        record ? <LeavesTakenCard record={record} /> : null
      }
      extraModals={({ record, reload }) => (
        <ActionConfirmModal
          show={confirmModal.open}
          onHide={confirmModal.hide}
          title="Carry Forward Leave Balance"
          message={`Are you sure you want to roll unused ${record?.leave_policy?.leave_type || 'leave'} days from ${record?.year || 'this year'} forward into the next year?`}
          confirmLabel="Carry Forward"
          variant="warning"
          icon="solar:restart-broken"
          loading={carryingForward}
          onConfirm={async () => {
            if (!record?.id || carryingForward) return;
            setCarryingForward(true);
            try {
              const res = await leaveBalanceApi.carryForward(record.id);
              showToast(
                res?.message || res?.detail || 'Leave balance carried forward successfully.',
                'success'
              );
              confirmModal.hide();
              queryClient.invalidateQueries({ queryKey: [LEAVE_BALANCE_CONFIG.queryKey] });
              await reload();
            } catch (err) {
              showToast(
                err?.detail || err?.message || 'Failed to carry forward leave balance.',
                'danger'
              );
            } finally {
              setCarryingForward(false);
            }
          }}
        />
      )}
    />
  );
}
