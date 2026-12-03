'use client';

import React, { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { ActionConfirmModal, RHFTextarea, showToast, zodResolver } from '@/core';
import { payrollDisbursementApi } from '../utils/payrollDisbursementApi';
import { releaseHoldSchema, toReleaseHoldPayload } from '../schemas/disbursementSchema';

/**
 * Release salary holds, with the note explaining why they can be released.
 */
export default function ReleaseHoldModal({ show, onHide, holdIds = [], onReleased }) {
  const {
    control,
    reset,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm({
    resolver: zodResolver(releaseHoldSchema),
    mode: 'onChange',
    defaultValues: { note: '' },
  });

  useEffect(() => {
    if (show) {
      reset({ note: '' });
    }
  }, [show, reset]);

  const handleConfirm = handleSubmit(
    async (values) => {
      try {
        const result = await payrollDisbursementApi.releaseHolds(
          toReleaseHoldPayload(values, holdIds)
        );
        showToast(result?.message || 'Hold released.', 'success');
        onReleased?.();
        onHide();
      } catch (err) {
        showToast(err?.message || 'Could not release the hold.', 'danger');
      }
    },
    (errors) => {
      if (errors.note?.message) {
        showToast(errors.note.message, 'warning');
      }
    }
  );

  return (
    <ActionConfirmModal
      show={show}
      onHide={onHide}
      onConfirm={handleConfirm}
      icon="solar:lock-unlocked-broken"
      actionName="Release"
      variant="success"
      message={`Release ${holdIds.length} salary hold${holdIds.length === 1 ? '' : 's'}? The salary becomes payable in the next disbursement batch.`}
      submitting={isSubmitting}
      irreversible={false}
    >
      <div className="text-start mt-3">
        <RHFTextarea
          name="note"
          control={control}
          label="Release note"
          required
          rows={3}
          placeholder="What resolved it — e.g. clearance form received"
          disabled={isSubmitting}
        />
      </div>
    </ActionConfirmModal>
  );
}
