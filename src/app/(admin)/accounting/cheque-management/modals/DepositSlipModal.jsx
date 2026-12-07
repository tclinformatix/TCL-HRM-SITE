'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Col, Form, Row } from 'react-bootstrap';
import {
  CrudModal,
  IconifyIcon,
  RHFDatePicker,
  RHFSearchableDropdown,
  RHFTextInput,
  RHFTextarea,
  showToast,
  zodResolver,
} from '@/core';
import { chequeApi } from '../utils/chequeApi';

export const depositSlipSchema = z.object({
  bank_account: z.string().min(1, 'Required'),
  slip_number: z.string().trim().min(1, 'Required'),
  deposit_date: z.string().min(1, 'Required'),
  remarks: z.string().optional().default(''),
});

const todayIso = () => new Date().toISOString().slice(0, 10);

const DepositSlipModal = ({
  show,
  companyId,
  bankAccounts = [],
  defaultBankAccount = '',
  onHide,
  onSaved,
  showAlert,
}) => {
  const [submitting, setSubmitting] = useState(false);

  const form = useForm({
    resolver: zodResolver(depositSlipSchema),
    defaultValues: {
      bank_account: defaultBankAccount ? String(defaultBankAccount) : '',
      slip_number: '',
      deposit_date: todayIso(),
      remarks: '',
    },
  });

  const { reset } = form;

  useEffect(() => {
    if (!show) return;
    reset({
      bank_account: defaultBankAccount ? String(defaultBankAccount) : '',
      slip_number: '',
      deposit_date: todayIso(),
      remarks: '',
    });
  }, [show, defaultBankAccount, reset]);

  const bankAccountOptions = useMemo(
    () =>
      (bankAccounts || []).map((a) => ({
        value: String(a.id),
        label: `${a.account_number || a.id}${a.bank_name ? ` — ${a.bank_name}` : ''}`,
      })),
    [bankAccounts]
  );

  const handleValidatedSubmit = async (values) => {
    try {
      setSubmitting(true);
      await chequeApi.slips.create({ company: companyId, ...values });
      if (showAlert) {
        showAlert('Deposit slip created', 'success');
      } else {
        showToast('Deposit slip created', 'success');
      }
      onSaved?.();
    } catch (e) {
      showToast(e?.message || 'An error occurred', 'danger');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      size="md"
      form={form}
      onSubmit={handleValidatedSubmit}
      submitting={submitting}
      submitLabel="Create"
      title={
        <span className="d-flex align-items-center">
          <IconifyIcon icon="solar:bill-check-broken" className="me-2" />
          New Deposit Slip
        </span>
      }
    >
      <div className="mb-3">
        <RHFSearchableDropdown
          name="bank_account"
          label="Bank Account"
          required
          options={bankAccountOptions}
          placeholder="Select bank account..."
          showIcon={false}
        />
      </div>
      <Row>
        <Col md={6}>
          <div className="mb-3">
            <RHFTextInput name="slip_number" label="Slip Number" required />
          </div>
        </Col>
        <Col md={6}>
          <div className="mb-3">
            <RHFDatePicker name="deposit_date" label="Deposit Date" required />
          </div>
        </Col>
      </Row>
      <RHFTextarea name="remarks" label="Remarks" rows={2} />
      <Form.Text className="text-muted d-block mt-2">
        After creating the slip, add received cheques to it from the “Cheques” action.
      </Form.Text>
    </CrudModal>
  );
};

export default DepositSlipModal;
