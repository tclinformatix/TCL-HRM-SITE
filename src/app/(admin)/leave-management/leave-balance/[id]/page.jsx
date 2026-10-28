'use client';

import React from 'react';
import { CrudDetailsPage, AppButton, showToast } from '@/core';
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
  return (
    <CrudDetailsPage
      config={LEAVE_BALANCE_CONFIG}
      detailConfig={leaveBalanceDetailConfig}
      api={leaveBalanceApi}
      EditModal={EditLeaveBalanceModal}
      headerExtra={({ record, can, reload }) =>
        can?.update ? (
          <AppButton
            variant="outline-warning"
            icon="solar:restart-broken"
            onClick={async () => {
              if (!record?.id) return;
              try {
                await leaveBalanceApi.carryForward(record.id);
                showToast('Leave balance carried forward successfully.', 'success');
                reload();
              } catch (err) {
                showToast(
                  err?.detail || err?.message || 'Failed to carry forward leave balance.',
                  'danger'
                );
              }
            }}
          >
            Carry Forward
          </AppButton>
        ) : null
      }
      afterSections={({ record }) =>
        record ? <LeavesTakenCard record={record} /> : null
      }
    />
  );
}
