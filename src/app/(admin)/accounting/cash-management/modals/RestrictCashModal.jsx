'use client';

import React, { useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Col, Row } from 'react-bootstrap';
import {
  CrudModal,
  RHFDatePicker,
  RHFNumberInput,
  RHFSearchableDropdown,
  RHFTextarea,
  zodResolver,
} from '@/core';

export const restrictCashSchema = z.object({
  bank_account: z.string().min(1, 'Select a bank account'),
  amount: z.coerce
    .number({ invalid_type_error: 'Amount must be a number' })
    .positive('Amount must be greater than zero'),
  release_date: z.string().optional().default(''),
  reason: z.string().optional().default(''),
});

const RestrictCashModal = ({
  show,
  onHide,
  onSubmit,
  submitting = false,
  bankAccounts = [],
  defaultBankAccount = '',
}) => {
  const form = useForm({
    resolver: zodResolver(restrictCashSchema),
    defaultValues: {
      bank_account: '',
      amount: '',
      release_date: '',
      reason: '',
    },
  });

  const { reset } = form;

  useEffect(() => {
    if (!show) return;
    reset({
      bank_account: defaultBankAccount ? String(defaultBankAccount) : '',
      amount: '',
      release_date: '',
      reason: '',
    });
  }, [show, defaultBankAccount, reset]);

  const bankOptions = useMemo(
    () =>
      (bankAccounts || []).map((b) => ({
        value: String(b.id),
        label: b.account_number
          ? `${b.bank_name || b.account_name || 'Account'} — ${b.account_number}`
          : b.bank_name || b.account_name || String(b.id),
      })),
    [bankAccounts]
  );

  const handleValidatedSubmit = async (values) => {
    const payload = {
      bank_account: values.bank_account,
      amount: Number(values.amount),
      release_date: values.release_date || null,
      reason: values.reason || '',
    };
    if (typeof onSubmit === 'function') {
      await onSubmit(payload, form);
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Restrict Cash"
      size="md"
      form={form}
      onSubmit={handleValidatedSubmit}
      submitting={submitting}
      submitLabel="Restrict Cash"
    >
      <Row className="g-3">
        <Col xs={12}>
          <RHFSearchableDropdown
            name="bank_account"
            label="Bank Account"
            options={bankOptions}
            placeholder="Select a bank account..."
            required
          />
        </Col>
        <Col md={6}>
          <RHFNumberInput
            name="amount"
            label="Amount"
            placeholder="0.00"
            step="0.01"
            min="0.01"
            required
          />
        </Col>
        <Col md={6}>
          <RHFDatePicker
            name="release_date"
            label="Release Date"
          />
        </Col>
        <Col xs={12}>
          <RHFTextarea
            name="reason"
            label="Reason"
            rows={3}
            placeholder="Why is this cash restricted?"
          />
        </Col>
      </Row>
    </CrudModal>
  );
};

export default RestrictCashModal;
