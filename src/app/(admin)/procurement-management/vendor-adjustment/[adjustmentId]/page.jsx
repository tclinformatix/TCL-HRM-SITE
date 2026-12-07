'use client';

import React, { useCallback, useState } from 'react';
import { useParams } from 'next/navigation';
import { Alert } from 'react-bootstrap';
import {
  ActionConfirmModal,
  AppButton,
  CrudDetailsPage,
  showToast,
} from '@/core';
import { hasSignatoryData } from '@/components/signatory/SignatoryCard';
import { VENDOR_ADJUSTMENT_CONFIG } from '../config/module.config';
import { VENDOR_ADJUSTMENT_DETAIL_CONFIG } from '../config/detail.config';
import { vendorAdjustmentApi } from '../utils/vendorAdjustmentApi';
import AdjustmentModal from '../modals/AdjustmentModal';
import AdjustmentReasonModal from '../modals/AdjustmentReasonModal';
import { VendorAdjustmentLinesAndHistory } from '../components/detailRenderers';

export default function VendorAdjustmentDetailPage() {
  const { adjustmentId } = useParams();
  const [confirmState, setConfirmState] = useState(null);
  const [reasonAction, setReasonAction] = useState(null);
  const [busy, setBusy] = useState(false);

  const detailTitle = useCallback(
    (rec) =>
      rec?.is_system_suggested
        ? `${rec?.adjustment_no || 'Vendor Adjustment'} (Suggested by system)`
        : rec?.adjustment_no || 'Vendor Adjustment',
    []
  );

  const detailSubtitle = useCallback(
    (rec) =>
      rec?.supplier_name
        ? `Supplier: ${rec.supplier_name} · Procurement Management`
        : 'Procurement Management',
    []
  );

  const runAction = async (fn, message, reload) => {
    try {
      setBusy(true);
      await fn();
      showToast(message, 'success');
      setConfirmState(null);
      setReasonAction(null);
      await reload?.();
    } catch (err) {
      showToast(err?.message || 'Action failed.', 'danger');
    } finally {
      setBusy(false);
    }
  };

  return (
    <CrudDetailsPage
      config={VENDOR_ADJUSTMENT_CONFIG}
      api={vendorAdjustmentApi}
      detailsConfig={VENDOR_ADJUSTMENT_DETAIL_CONFIG}
      title={detailTitle}
      subtitle={detailSubtitle}
      EditModal={AdjustmentModal}
      beforeSections={({ record }) =>
        record?.rejection_reason && record?.status === 'DRAFT' ? (
          <Alert variant="warning" className="mb-3">
            Sent back: {record.rejection_reason}
          </Alert>
        ) : null
      }
      headerExtra={({ record, can, reload }) => {
        if (!record) return null;
        const s = String(record.status || '').toUpperCase();
        const hasChain = hasSignatoryData(record.signatory_details);
        const recId = record.id || adjustmentId;

        return (
          <div className="d-flex flex-wrap align-items-center gap-2">
            {s === 'DRAFT' && !hasChain && can?.submit && (
              <AppButton
                variant="primary"
                size="sm"
                icon="solar:square-arrow-right-up-broken"
                disabled={busy}
                onClick={() =>
                  setConfirmState({
                    label: 'Submit',
                    message:
                      'Submit this adjustment for approval? The approver must be someone other than you.',
                    variant: 'primary',
                    doneMessage: 'Submitted',
                    fn: () => vendorAdjustmentApi.submit(recId),
                    reload,
                  })
                }
              >
                <span>Submit</span>
              </AppButton>
            )}

            {s === 'SUBMITTED' && !hasChain && can?.approve && (
              <AppButton
                variant="info"
                size="sm"
                icon="solar:check-circle-broken"
                disabled={busy}
                onClick={() =>
                  setConfirmState({
                    label: 'Approve',
                    message:
                      'Approve this adjustment? The approver must be someone other than the submitter.',
                    variant: 'info',
                    doneMessage: 'Approved',
                    fn: () => vendorAdjustmentApi.approve(recId),
                    reload,
                  })
                }
              >
                <span>Approve</span>
              </AppButton>
            )}

            {['SUBMITTED', 'APPROVED'].includes(s) &&
              !hasChain &&
              can?.reject && (
                <AppButton
                  variant="soft-danger"
                  size="sm"
                  icon="solar:close-square-broken"
                  disabled={busy}
                  onClick={() =>
                    setReasonAction({ key: 'reject', label: 'Reject' })
                  }
                >
                  <span>Reject</span>
                </AppButton>
              )}

            {['DRAFT', 'SUBMITTED', 'APPROVED'].includes(s) && can?.cancel && (
              <AppButton
                variant="soft-secondary"
                size="sm"
                icon="solar:close-circle-broken"
                disabled={busy}
                onClick={() =>
                  setReasonAction({ key: 'cancel', label: 'Cancel' })
                }
              >
                <span>Cancel</span>
              </AppButton>
            )}

            {s === 'POSTED' && can?.reverse && (
              <AppButton
                variant="soft-danger"
                size="sm"
                icon="solar:undo-left-round-broken"
                disabled={busy}
                onClick={() =>
                  setReasonAction({ key: 'reverse', label: 'Reverse' })
                }
              >
                <span>Reverse</span>
              </AppButton>
            )}
          </div>
        );
      }}
      afterSections={({ record }) => (
        <VendorAdjustmentLinesAndHistory record={record} />
      )}
      extraModals={({ record, reload }) => {
        const recId = record?.id || adjustmentId;
        return (
          <>
            <AdjustmentReasonModal
              action={reasonAction}
              busy={busy}
              onHide={() => setReasonAction(null)}
              onConfirm={(reason, date) => {
                if (reasonAction?.key === 'reject') {
                  return runAction(
                    () => vendorAdjustmentApi.reject(recId, reason),
                    'Rejected',
                    reload
                  );
                }
                if (reasonAction?.key === 'cancel') {
                  return runAction(
                    () => vendorAdjustmentApi.cancel(recId, reason),
                    'Cancelled',
                    reload
                  );
                }
                return runAction(
                  () =>
                    vendorAdjustmentApi.reverse(recId, {
                      reversal_date: date,
                      reason,
                    }),
                  'Reversed',
                  reload
                );
              }}
            />

            <ActionConfirmModal
              show={Boolean(confirmState)}
              onHide={() => setConfirmState(null)}
              actionName={confirmState?.label}
              title={confirmState?.label}
              message={confirmState?.message}
              variant={confirmState?.variant || 'primary'}
              submitting={busy}
              onConfirm={() =>
                confirmState &&
                runAction(
                  confirmState.fn,
                  confirmState.doneMessage || 'Done',
                  confirmState.reload
                )
              }
            />
          </>
        );
      }}
    />
  );
}
