'use client';

import React, { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CrudModal, RHFDatePicker, RHFTextarea } from '@/core';
import { todayDhaka } from '@/utils/dhakaDate';
import { ADJUSTMENT_REASON_SCHEMA } from '../config/form.config';

const AdjustmentReasonModal = ({
  action = null,
  onHide = () => {},
  onConfirm = async () => {},
  busy = false,
}) => {
  const form = useForm({
    resolver: zodResolver(ADJUSTMENT_REASON_SCHEMA),
    defaultValues: {
      reason: '',
      reversal_date: todayDhaka(),
    },
  });

  useEffect(() => {
    if (!action) return;
    form.reset({
      reason: '',
      reversal_date: todayDhaka(),
    });
  }, [action, form]);

  const handleSubmit = async (values) => {
    await onConfirm(values.reason.trim(), values.reversal_date);
  };

  return (
    <CrudModal
      show={Boolean(action)}
      onHide={onHide}
      title={action?.label || 'Confirm Action'}
      size="md"
      form={form}
      onSubmit={handleSubmit}
      submitting={busy || form.formState.isSubmitting}
      submitLabel={action ? `Confirm ${action.label}` : 'Confirm'}
      submitVariant={action?.key === 'cancel' ? 'secondary' : 'danger'}
      cancelLabel="Close"
    >
      {action?.key === 'reverse' && (
        <div className="mb-3">
          <RHFDatePicker
            name="reversal_date"
            label="Reversal date"
            helperText="Posts a mirror voucher and puts the amounts back on the bills and credits."
          />
        </div>
      )}

      <RHFTextarea
        name="reason"
        label="Reason"
        rows={2}
        required
        placeholder="Enter reason..."
      />
    </CrudModal>
  );
};

export default AdjustmentReasonModal;
