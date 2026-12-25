'use client';

import React, { useEffect, useMemo, useRef } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { Form } from 'react-bootstrap';
import {
  CrudModal,
  RHFNumberInput,
  RHFSearchableDropdown,
  handleFormError,
  showToast,
  zodResolver,
} from '@/core';
import { allocatable, money } from '@/components/sales/salesHelpers';
import { collectionsO2cApi } from '../../_shared/salesO2cApi';

export const allocateSchema = z.object({
  item: z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .transform((v) => (v == null ? '' : String(v).trim()))
    .refine((v) => v.length > 0, 'Select an open item.'),
  receipt: z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .transform((v) => (v == null ? '' : String(v).trim()))
    .refine((v) => v.length > 0, 'Select a receipt or credit note.'),
  amount: z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .transform((v) => (v == null ? '' : String(v).trim()))
    .refine((v) => v !== '' && !Number.isNaN(Number(v)) && Number(v) > 0, 'Enter a positive amount.'),
});

/** Set part of a posted receipt or credit note against one open item. */
export default function AllocateModal({
  show,
  onHide,
  customer,
  items = [],
  credits = [],
  initialItem = '',
  onDone,
}) {
  const form = useForm({
    resolver: zodResolver(allocateSchema),
    defaultValues: { item: '', receipt: '', amount: '' },
    mode: 'onChange',
  });

  const {
    control,
    reset,
    setValue,
    formState: { isSubmitting },
  } = form;

  const selectedItemId = useWatch({ control, name: 'item' }) || '';
  const selectedReceiptKey = useWatch({ control, name: 'receipt' }) || '';
  const enteredAmount = useWatch({ control, name: 'amount' }) || '';

  const target = useMemo(
    () => items.find((i) => String(i.id) === String(selectedItemId)),
    [items, selectedItemId]
  );
  const credit = useMemo(
    () => credits.find((c) => c.key === selectedReceiptKey),
    [credits, selectedReceiptKey]
  );
  const cap = allocatable(target?.open, credit?.free);

  const initRef = useRef(false);
  useEffect(() => {
    if (!show) {
      initRef.current = false;
      return;
    }
    if (initRef.current) return;
    initRef.current = true;
    const defaultItem = String(initialItem || items[0]?.id || '');
    const defaultCredit = credits[0]?.key || '';
    const initTarget = items.find((i) => String(i.id) === defaultItem);
    const initCredit = credits.find((c) => c.key === defaultCredit);
    const initCap = allocatable(initTarget?.open, initCredit?.free);
    reset({
      item: defaultItem,
      receipt: defaultCredit,
      amount: initCap ? String(initCap) : '',
    });
  }, [show, initialItem, items, credits, reset]);

  const prevPairRef = useRef('');
  useEffect(() => {
    if (!show) {
      prevPairRef.current = '';
      return;
    }
    const pairKey = `${selectedItemId}|${selectedReceiptKey}`;
    if (prevPairRef.current && prevPairRef.current !== pairKey) {
      setValue('amount', cap ? String(cap) : '', { shouldValidate: true });
    }
    prevPairRef.current = pairKey;
  }, [show, selectedItemId, selectedReceiptKey, cap, setValue]);

  const itemOptions = useMemo(
    () =>
      items.map((i) => ({
        value: String(i.id),
        label: `${i.number} · open ${money(i.open)} ${i.currency}`,
      })),
    [items]
  );

  const creditOptions = useMemo(
    () => credits.map((c) => ({ value: c.key, label: c.label })),
    [credits]
  );

  const exceedsCap = Number(enteredAmount) > cap;

  const onValidSubmit = async (data) => {
    if (!target || !credit) return;
    if (Number(data.amount) > cap) {
      form.setError('amount', {
        type: 'manual',
        message: `Amount cannot exceed ${money(cap)}.`,
      });
      return;
    }
    try {
      const source =
        credit.kind === 'credit_note'
          ? { credit_note: credit.id }
          : { receipt: credit.id };
      const res = await collectionsO2cApi.allocate({
        customer,
        kind: target.kind,
        target: target.id,
        ...source,
        amount: data.amount,
      });
      showToast(res?.message || 'Allocated', 'success');
      onDone?.(res?.data);
    } catch (err) {
      handleFormError(err, form, { fallback: 'Could not allocate' });
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Allocate Receipt or Credit"
      form={form}
      onSubmit={onValidSubmit}
      submitLabel="Allocate"
      submitting={isSubmitting}
      submitDisabled={!target || !credit || !(Number(enteredAmount) > 0) || exceedsCap}
    >
      <div className="mb-2">
        <RHFSearchableDropdown
          name="item"
          label="Open Item"
          options={itemOptions}
          showIcon={false}
          hidePlaceholderOption
          required
        />
      </div>
      <div className="mb-2">
        <RHFSearchableDropdown
          name="receipt"
          label="Receipt / Credit Note"
          options={creditOptions}
          showIcon={false}
          hidePlaceholderOption
          required
        />
      </div>
      <RHFNumberInput
        name="amount"
        label="Amount"
        min="0"
        step="0.01"
        required
      />
      <Form.Text className={`fs-11 ${exceedsCap ? 'text-danger' : 'text-muted'}`}>
        At most {money(cap)}. Advance money is moved to receivables with a voucher for Finance.
      </Form.Text>
    </CrudModal>
  );
}
