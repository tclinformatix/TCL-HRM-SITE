'use client';

import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { CrudModal, RHFTextarea, zodResolver } from '@/core';
import { GRN_REVERSE_SCHEMA } from '../config/form.config';

export function ReverseGrnModal({ show, onHide, onSubmit, submitting = false, grnNo = '' }) {
  const form = useForm({
    resolver: zodResolver(GRN_REVERSE_SCHEMA),
    defaultValues: { reversal_reason: '' },
  });

  useEffect(() => {
    if (show) {
      form.reset({ reversal_reason: '' });
    }
  }, [show, form]);

  return (
    <CrudModal
      show={show}
      onHide={() => !submitting && onHide?.()}
      title={`Reverse Materials Received${grnNo ? ` (${grnNo})` : ''}`}
      size="md"
      form={form}
      onSubmit={onSubmit}
      submitting={submitting}
      submitLabel="Reverse GRN"
      submitVariant="danger"
      submitIcon="solar:restart-broken"
    >
      <p className="text-muted small mb-3">
        Reversing an approved GRN atomically undoes its stock balances, PO receipts, payable, and
        accounting entries. Please enter a reason for this reversal.
      </p>
      <RHFTextarea
        name="reversal_reason"
        label="Reversal Reason"
        required
        rows={3}
        placeholder="Explain why this GRN is being reversed…"
      />
    </CrudModal>
  );
}

export default ReverseGrnModal;
