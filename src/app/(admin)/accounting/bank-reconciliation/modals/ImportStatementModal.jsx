'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Col, Form, Row } from 'react-bootstrap';
import {
  CrudModal,
  RHFDatePicker,
  RHFNumberInput,
  RHFSearchableDropdown,
  getDropdownConfig,
  handleFormError,
  showToast,
  todayDhaka,
  zodResolver,
} from '@/core';
import { SOURCE_FORMATS, reconciliationApi } from '../utils/reconciliationApi';

export const importStatementSchema = z.object({
  bank_account: z.string().min(1, 'Bank account is required'),
  statement_date: z.string().min(1, 'Statement date is required'),
  period_start: z.string().optional().default(''),
  period_end: z.string().optional().default(''),
  opening_balance: z.union([z.string(), z.number()]).optional().default(''),
  closing_balance: z.union([z.string(), z.number()]).optional().default(''),
  source_format: z.string().default('CSV'),
});

const ImportStatementModal = ({
  show,
  bankAccounts = [],
  defaultBankAccount = '',
  onHide,
  onSaved,
}) => {
  const [file, setFile] = useState(null);
  const [fileError, setFileError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const form = useForm({
    resolver: zodResolver(importStatementSchema),
    defaultValues: {
      bank_account: defaultBankAccount || '',
      statement_date: todayDhaka(),
      period_start: '',
      period_end: '',
      opening_balance: '',
      closing_balance: '',
      source_format: 'CSV',
    },
  });

  const { reset } = form;

  useEffect(() => {
    if (!show) return;
    reset({
      bank_account: defaultBankAccount ? String(defaultBankAccount) : '',
      statement_date: todayDhaka(),
      period_start: '',
      period_end: '',
      opening_balance: '',
      closing_balance: '',
      source_format: 'CSV',
    });
    setFile(null);
    setFileError('');
  }, [show, defaultBankAccount, reset]);

  const bankOptions = useMemo(
    () =>
      (bankAccounts || []).map((a) => ({
        value: String(a.id),
        label: `${a.account_number || a.id}${a.bank_name ? ` — ${a.bank_name}` : ''}`,
      })),
    [bankAccounts]
  );

  const formatOptions = useMemo(
    () => getDropdownConfig('erp_acc_statement_format')?.options || SOURCE_FORMATS,
    []
  );

  const handleValidatedSubmit = async (values) => {
    if (!file) {
      setFileError('A statement file is required');
      showToast('A statement file is required.', 'danger');
      return;
    }
    setFileError('');
    setSubmitting(true);
    try {
      await reconciliationApi.statements.import(values, file);
      showToast('Statement imported', 'success');
      onSaved?.();
    } catch (err) {
      handleFormError(err, form, { fallbackMessage: 'Failed to import statement' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Import Bank Statement"
      size="md"
      form={form}
      onSubmit={handleValidatedSubmit}
      submitting={submitting}
      submitLabel="Import"
    >
      <div className="mb-3">
        <RHFSearchableDropdown
          name="bank_account"
          label="Bank Account"
          options={bankOptions}
          placeholder="Select Bank Account"
          required
        />
      </div>

      <Row className="g-3">
        <Col md={6}>
          <RHFDatePicker name="statement_date" label="Statement Date" required />
        </Col>
        <Col md={6}>
          <RHFSearchableDropdown
            name="source_format"
            label="Format"
            options={formatOptions}
            placeholder="Select Format"
          />
        </Col>
        <Col md={6}>
          <RHFDatePicker name="period_start" label="Period Start" />
        </Col>
        <Col md={6}>
          <RHFDatePicker name="period_end" label="Period End" />
        </Col>
        <Col md={6}>
          <RHFNumberInput
            name="opening_balance"
            label="Opening Balance"
            step="0.01"
          />
        </Col>
        <Col md={6}>
          <RHFNumberInput
            name="closing_balance"
            label="Closing Balance"
            step="0.01"
          />
        </Col>
      </Row>

      <Form.Group className="mt-3">
        <Form.Label>
          Statement File <span className="text-danger">*</span>
        </Form.Label>
        <Form.Control
          type="file"
          accept=".csv,.xls,.xlsx,.ofx"
          onChange={(e) => {
            setFile(e.target.files?.[0] || null);
            setFileError('');
          }}
          isInvalid={Boolean(fileError)}
        />
        <Form.Control.Feedback type="invalid">{fileError}</Form.Control.Feedback>
      </Form.Group>
    </CrudModal>
  );
};

export default ImportStatementModal;
