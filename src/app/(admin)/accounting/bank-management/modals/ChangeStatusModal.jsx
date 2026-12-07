'use client';

import React, { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Alert } from 'react-bootstrap';
import {
  CrudModal,
  RHFSearchableDropdown,
  RHFTextarea,
  zodResolver,
} from '@/core';
import { ACCOUNT_STATUS_OPTIONS } from '../utils/helper';

export const changeStatusSchema = z.object({
  status: z.string().min(1, 'Select a new status'),
  note: z.string().optional().default(''),
});

const ChangeStatusModal = ({
  show,
  account,
  onHide,
  onConfirm,
  submitting = false,
  error = '',
}) => {
  const form = useForm({
    resolver: zodResolver(changeStatusSchema),
    defaultValues: { status: '', note: '' },
  });

  const { reset, watch } = form;
  const currentStatus = watch('status');

  useEffect(() => {
    if (!show) return;
    reset({ status: account?.status || '', note: '' });
  }, [show, account, reset]);

  const handleValidatedSubmit = async (values) => {
    await onConfirm(values, form);
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Change Account Status"
      size="md"
      form={form}
      onSubmit={handleValidatedSubmit}
      submitting={submitting}
      submitLabel="Update Status"
      submitDisabled={!currentStatus || currentStatus === account?.status}
    >
      {error && (
        <Alert variant="danger" className="py-2 mb-3">
          {error}
        </Alert>
      )}
      <p className="text-muted small mb-3">
        {account?.account_name || account?.account_number} — current status{' '}
        <strong>{account?.status}</strong>
      </p>
      <div className="mb-3">
        <RHFSearchableDropdown
          name="status"
          label="New Status"
          options={ACCOUNT_STATUS_OPTIONS}
          placeholder="Select status…"
          required
        />
      </div>
      <RHFTextarea
        name="note"
        label="Note"
        rows={2}
        placeholder="Reason for the status change (optional)"
      />
    </CrudModal>
  );
};

export default ChangeStatusModal;
