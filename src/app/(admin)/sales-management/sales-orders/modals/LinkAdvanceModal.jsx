'use client';

import { useEffect, useMemo } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { useQuery } from '@tanstack/react-query';
import { Alert, Form } from 'react-bootstrap';
import {
  CrudModal,
  RHFNumberInput,
  UniversalSearchableDropdown,
  formatAmount,
  handleFormError,
  readEventValue,
  showToast,
  zodResolver,
} from '@/core';
import { salesOrderCrudApi } from '../../_shared/salesO2cApi';

const LINK_ADVANCE_SCHEMA = z.object({
  receipt: z
    .string()
    .trim()
    .min(1, 'Choose a receipt.'),
  amount: z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .optional()
    .transform((v) => (v == null ? '' : String(v).trim())),
});

/** Set an advance receipt (or part of one) aside for a sales order. */
export default function LinkAdvanceModal({ show, onHide, orderId, onDone }) {
  const form = useForm({
    resolver: zodResolver(LINK_ADVANCE_SCHEMA),
    defaultValues: { receipt: '', amount: '' },
  });

  const {
    control,
    reset,
    formState: { errors, isSubmitting },
  } = form;

  const { data: receiptsRes, isLoading } = useQuery({
    queryKey: ['sales-order-advance-receipts', orderId],
    enabled: Boolean(show && orderId),
    queryFn: () =>
      salesOrderCrudApi
        .getSubResource(orderId, 'advance-receipts')
        .catch(() => ({ data: [] })),
  });

  const receipts = useMemo(() => receiptsRes?.data || [], [receiptsRes]);
  const selectedReceiptId = useWatch({ control, name: 'receipt' });

  useEffect(() => {
    if (show) {
      reset({ receipt: '', amount: '' });
    }
  }, [show, orderId, reset]);

  const picked = receipts.find((r) => String(r.id) === String(selectedReceiptId));
  const receiptOptions = useMemo(
    () =>
      receipts
        .filter((r) => Number(r.available) > 0)
        .map((r) => ({
          value: String(r.id),
          label: `${r.receipt_no} · ${r.receipt_date} · free ${formatAmount(r.available)}`,
        })),
    [receipts]
  );

  const handleValidSubmit = async (values) => {
    try {
      await salesOrderCrudApi.postAction(orderId, 'link-advance', {
        receipt: values.receipt,
        amount: values.amount || null,
      });
      showToast('Advance linked', 'success');
      onDone?.();
    } catch (err) {
      handleFormError(err, form, 'Could not link the advance');
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Link Advance Receipt"
      size="md"
      form={form}
      onSubmit={handleValidSubmit}
      submitLabel="Link Advance"
      submitting={isSubmitting}
      loading={isLoading}
    >
      {!isLoading && receipts.length === 0 && (
        <Alert variant="info" className="fs-13">
          No approved advance receipts from this customer have money free to
          link.
        </Alert>
      )}
      <Form.Group className="mb-3">
        <Form.Label className="fs-12 fw-semibold">
          Advance Receipt <span className="text-danger">*</span>
        </Form.Label>
        <Controller
          control={control}
          name="receipt"
          render={({ field }) => (
            <UniversalSearchableDropdown
              showIcon={false}
              value={field.value || ''}
              onChange={(e) => field.onChange(readEventValue(e))}
              options={receiptOptions}
              placeholder="Choose advance receipt"
              error={errors.receipt?.message}
            />
          )}
        />
      </Form.Group>
      <RHFNumberInput
        name="amount"
        label="Amount"
        min={0}
        step="0.01"
        placeholder={
          picked ? `All that is free (${formatAmount(picked.available)})` : ''
        }
      />
    </CrudModal>
  );
}
