'use client';

import React, { useState, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { CrudDetailsPage, AppButton, showToast, applyServerErrors, guideAnchor } from '@/core';
import { OVERTIME_RECORD_CONFIG } from '../config/module.config';
import { overtimeRecordDetailConfig } from '../config/detail.config';
import { overtimeRecordApi } from '../utils/overtimeRecordApi';
import CreateEditOvertimeRecordModal from '../modals/CreateEditOvertimeRecordModal';
import OvertimeApprovalModal from '../modals/OvertimeApprovalModal';

/**
 * Overtime Record Details Page (Archetype A).
 * Powered declaratively by CrudDetailsPage with Approve / Reject decision modal.
 */
export default function OvertimeRecordDetailsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();

  const [approvalModal, setApprovalModal] = useState({ open: false, type: 'APPROVED' });
  const [actionLoading, setActionLoading] = useState(false);

  const companyId = searchParams?.get('company') || searchParams?.get('company_id') || '';
  const backUrl = `/attendance/overtime?tab=overtime-record${
    companyId ? `&company_id=${companyId}` : ''
  }`;

  const handleDeleteSuccess = useCallback(() => {
    router.push(backUrl);
  }, [backUrl, router]);

  const openApproval = useCallback((type) => {
    setApprovalModal({ open: true, type });
  }, []);

  const handleApprovalSubmit = useCallback(
    async (values, formArg, { recordId, reload }) => {
      setActionLoading(true);
      try {
        await overtimeRecordApi.approveReject(recordId, values.status, values.remarks);
        showToast(
          `Overtime record ${values.status === 'APPROVED' ? 'approved' : 'rejected'} successfully.`,
          'success'
        );
        setApprovalModal((prev) => ({ ...prev, open: false }));
        queryClient.invalidateQueries({ queryKey: [OVERTIME_RECORD_CONFIG.featureName] });
        await reload?.();
      } catch (err) {
        const mapped =
          formArg && typeof formArg.setError === 'function'
            ? applyServerErrors(err, formArg.setError)
            : false;
        if (!mapped) {
          const msg =
            err?.response?.data?.detail ||
            err?.response?.data?.error ||
            err?.detail ||
            err?.message ||
            `Failed to ${String(values.status || '').toLowerCase()} overtime record.`;
          showToast(msg, 'danger');
        }
      } finally {
        setActionLoading(false);
      }
    },
    [queryClient]
  );

  return (
    <CrudDetailsPage
      config={OVERTIME_RECORD_CONFIG}
      detailConfig={{ ...overtimeRecordDetailConfig, fallbackUrl: backUrl }}
      api={overtimeRecordApi}
      EditModal={CreateEditOvertimeRecordModal}
      onDeleteSuccess={handleDeleteSuccess}
      headerExtra={({ record, can }) => (
        <div className="d-flex flex-wrap gap-2">
          {record?.can_reject && can?.approve && (
            <AppButton
              {...guideAnchor('overtime/detail.reject')}
              variant="danger"
              size="sm"
              onClick={() => openApproval('REJECTED')}
              icon="solar:close-circle-broken"
            >
              Reject
            </AppButton>
          )}
          {record?.can_approve && can?.approve && (
            <AppButton
              {...guideAnchor('overtime/detail.approve')}
              variant="success"
              size="sm"
              onClick={() => openApproval('APPROVED')}
              icon="solar:check-circle-broken"
            >
              Approve
            </AppButton>
          )}
        </div>
      )}
      extraModals={({ id, reload }) => (
        <OvertimeApprovalModal
          show={approvalModal.open}
          onHide={() => !actionLoading && setApprovalModal((prev) => ({ ...prev, open: false }))}
          approvalType={approvalModal.type}
          submitting={actionLoading}
          onSubmit={(values, form) => handleApprovalSubmit(values, form, { recordId: id, reload })}
        />
      )}
    />
  );
}
