'use client';

import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { CrudModal, RHFTextarea, zodResolver } from '@/core';
import { MATERIAL_ISSUE_REVERSE_SCHEMA } from '../config/form.config';

export function ReverseMaterialIssueModal({
  show,
  onHide,
  onSubmit,
  submitting = false,
  issueNo = '',
}) {
  const form = useForm({
    resolver: zodResolver(MATERIAL_ISSUE_REVERSE_SCHEMA),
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
      title={`Reverse Material Issue${issueNo ? ` (${issueNo})` : ''}`}
      size="md"
      form={form}
      onSubmit={onSubmit}
      submitting={submitting}
      submitLabel="Reverse Issue"
      submitVariant="danger"
      submitIcon="solar:restart-broken"
    >
      <p className="text-muted small mb-3">
        Reversing an approved Material Issue restores stock back into the warehouse and posts the
        reversing accounting entries. Please enter a reason for this reversal.
      </p>
      <RHFTextarea
        name="reversal_reason"
        label="Reversal Reason"
        required
        rows={3}
        placeholder="Explain why this material issue is being reversed…"
      />
    </CrudModal>
  );
}

export default ReverseMaterialIssueModal;
