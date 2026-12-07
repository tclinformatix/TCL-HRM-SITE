'use client';

import React, { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CrudModal, RHFTextarea, showToast } from '@/core';
import { CREDIT_HOLD_SCHEMA } from '../config/form.config';
import { customersCrudApi } from '../utils/customerApi';

const CreditHoldModal = ({
  show = false,
  onHide = () => {},
  customer = null,
  onSaved = null,
}) => {
  const releasing = Boolean(customer?.credit_hold);

  const form = useForm({
    resolver: zodResolver(CREDIT_HOLD_SCHEMA),
    defaultValues: {
      releasing,
      reason: '',
    },
  });

  useEffect(() => {
    if (!show) return;
    form.reset({
      releasing: Boolean(customer?.credit_hold),
      reason: '',
    });
  }, [show, customer?.credit_hold, form]);

  const handleSubmit = async (values) => {
    if (!customer?.id) return;
    await customersCrudApi.creditHold(
      customer.id,
      !releasing,
      String(values.reason || '').trim()
    );
    showToast(
      releasing ? 'Credit hold released' : 'Customer put on credit hold',
      'success'
    );
    onSaved?.();
    onHide?.();
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={releasing ? 'Release Credit Hold' : 'Put On Credit Hold'}
      size="md"
      form={form}
      onSubmit={handleSubmit}
      submitting={form.formState.isSubmitting}
      submitLabel={releasing ? 'Release Hold' : 'Put On Hold'}
      submitVariant={releasing ? 'success' : 'danger'}
    >
      {releasing ? (
        <p className="mb-0 fs-13">
          Release <strong>{customer?.customer_name}</strong>? New orders and
          deliveries will be checked against the credit limit again.
          <br />
          <span className="text-muted">
            Held because: {customer?.credit_hold_reason || '—'}
          </span>
        </p>
      ) : (
        <RHFTextarea
          name="reason"
          label="Reason"
          rows={3}
          required
          placeholder="e.g. Cheque bounced, overdue beyond 90 days"
          helperText="While on hold, sales orders and deliveries for this customer are blocked."
        />
      )}
    </CrudModal>
  );
};

export default CreditHoldModal;
