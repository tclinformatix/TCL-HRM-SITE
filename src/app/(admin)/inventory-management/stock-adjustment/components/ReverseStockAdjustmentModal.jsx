'use client';

import { useEffect } from 'react';
import { Alert } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { CrudModal, IconifyIcon, RHFTextarea, zodResolver } from '@/core';
import { STOCK_ADJUSTMENT_REVERSE_SCHEMA } from '../config/form.config';

export function ReverseStockAdjustmentModal({
  show,
  onHide,
  onConfirm,
  adjustmentNo = '',
  submitting = false,
}) {
  const form = useForm({
    resolver: zodResolver(STOCK_ADJUSTMENT_REVERSE_SCHEMA),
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
      title="Reverse Stock Adjustment"
      size="md"
      form={form}
      onSubmit={(values) => onConfirm?.(values.reversal_reason.trim(), form)}
      submitting={submitting}
      submitVariant="warning"
      submitLabel="Confirm Reversal"
      submittingLabel="Reversing…"
    >
      <Alert variant="warning" className="py-2 small d-flex align-items-start gap-2">
        <IconifyIcon icon="solar:danger-triangle-broken" className="fs-18 flex-shrink-0 mt-1" />
        <span>
          Reversing <strong>{adjustmentNo || 'this stock adjustment'}</strong> will post offsetting
          stock ledger and accounting reversal entries.
        </span>
      </Alert>
      <RHFTextarea
        name="reversal_reason"
        label="Reversal Reason"
        required
        rows={3}
        placeholder="Explain why this stock adjustment is being reversed…"
      />
    </CrudModal>
  );
}

export default ReverseStockAdjustmentModal;
