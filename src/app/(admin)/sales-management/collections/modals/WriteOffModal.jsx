'use client';

import React, { useEffect, useRef } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { Form } from 'react-bootstrap';
import {
  CrudModal,
  RHFNumberInput,
  RHFSearchableDropdown,
  RHFTextarea,
  handleFormError,
  showToast,
  zodResolver,
} from '@/core';
import { WRITE_OFF_REASONS, money } from '@/components/sales/salesHelpers';
import { writeOffCrudApi } from '../../_shared/salesO2cApi';

export const writeOffSchema = z.object({
  amount: z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .transform((v) => (v == null ? '' : String(v).trim()))
    .refine(
      (v) => v !== '' && !Number.isNaN(Number(v)) && Number(v) > 0,
      'Enter a positive write-off amount.'
    ),
  reason: z.string().min(1, 'Reason is required.').default('BAD_DEBT'),
  notes: z.string().optional().default(''),
});

/** Raise a write-off of part of an open item; someone else posts it (maker-checker). */
export default function WriteOffModal({
  show,
  onHide,
  company,
  customer,
  item,
  onDone,
}) {
  const form = useForm({
    resolver: zodResolver(writeOffSchema),
    defaultValues: { amount: '', reason: 'BAD_DEBT', notes: '' },
    mode: 'onChange',
  });

  const {
    control,
    reset,
    formState: { isSubmitting },
  } = form;

  const enteredAmount = useWatch({ control, name: 'amount' }) || '';
  const maxOpen = Number(item?.open || 0);
  const exceedsOpen = Number(enteredAmount) > maxOpen;

  const initKeyRef = useRef(null);
  useEffect(() => {
    if (!show || !item) {
      initKeyRef.current = null;
      return;
    }
    const key = `${item.kind}:${item.id}`;
    if (initKeyRef.current === key) return;
    initKeyRef.current = key;
    reset({
      amount: item.open != null ? String(item.open) : '',
      reason: 'BAD_DEBT',
      notes: '',
    });
  }, [show, item, reset]);

  const onValidSubmit = async (data) => {
    if (!item) return;
    if (Number(data.amount) > maxOpen) {
      form.setError('amount', {
        type: 'manual',
        message: `Amount cannot exceed ${money(maxOpen)}.`,
      });
      return;
    }
    try {
      const res = await writeOffCrudApi.create({
        company,
        customer,
        target: { kind: item.kind, id: item.id },
        amount: data.amount,
        reason: data.reason,
        notes: data.notes,
      });
      showToast(res?.message || 'Write-off raised', 'success');
      onDone?.();
    } catch (err) {
      handleFormError(err, form, {
        fallback: 'Could not raise the write-off',
      });
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={`Write Off ${item?.number || ''}`}
      form={form}
      onSubmit={onValidSubmit}
      submitLabel="Raise Write-off"
      submitting={isSubmitting}
      submitDisabled={!(Number(enteredAmount) > 0) || exceedsOpen}
    >
      <div className="mb-2">
        <RHFNumberInput
          name="amount"
          label="Amount"
          min="0"
          step="0.01"
          required
        />
        <Form.Text className={`fs-11 ${exceedsOpen ? 'text-danger' : 'text-muted'}`}>
          At most {money(item?.open)} (what is still open).
        </Form.Text>
      </div>
      <div className="mb-2">
        <RHFSearchableDropdown
          name="reason"
          label="Reason"
          options={WRITE_OFF_REASONS}
          showIcon={false}
          hidePlaceholderOption
          required
        />
      </div>
      <RHFTextarea name="notes" label="Notes" rows={2} />
      <Form.Text className="fs-11 text-muted">
        Posting (Dr Bad debt / Cr Receivable) needs a second person with write-off approval.
      </Form.Text>
    </CrudModal>
  );
}
