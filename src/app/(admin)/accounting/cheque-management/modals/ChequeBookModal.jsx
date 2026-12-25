'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Col, Row } from 'react-bootstrap';
import {
  CrudModal,
  IconifyIcon,
  RHFNumberInput,
  RHFSearchableDropdown,
  RHFTextInput,
  RHFTextarea,
  handleFormError,
  showToast,
  zodResolver,
} from '@/core';
import { chequeApi } from '../utils/chequeApi';

const numericPageSchema = z.preprocess(
  (v) => (v === '' || v === null || v === undefined ? NaN : Number(v)),
  z.number({ invalid_type_error: 'Required' }).int('Must be a whole number')
);

export const chequeBookSchema = z
  .object({
    bank_account: z.string().min(1, 'Required'),
    cheque_book_no: z.string().trim().min(1, 'Required'),
    cheque_book_name: z.string().optional().default(''),
    prefix: z.string().optional().default(''),
    first_page_number: numericPageSchema,
    last_page_number: numericPageSchema,
    description: z.string().optional().default(''),
  })
  .superRefine((data, ctx) => {
    if (
      Number.isFinite(data.first_page_number) &&
      Number.isFinite(data.last_page_number) &&
      data.last_page_number < data.first_page_number
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['last_page_number'],
        message: 'Last page must be ≥ first page',
      });
    }
  });

const empty = (bankAccount = '') => ({
  bank_account: bankAccount ? String(bankAccount) : '',
  cheque_book_no: '',
  cheque_book_name: '',
  prefix: '',
  first_page_number: '',
  last_page_number: '',
  description: '',
});

/** Register a cheque book (the backend generates leaves) or edit its details.
 *  When editing, the page range + bank account are locked (leaves already exist). */
const ChequeBookModal = ({
  show,
  book = null,
  bankAccounts = [],
  defaultBankAccount = '',
  onHide,
  onSaved,
  showAlert,
}) => {
  const isEdit = Boolean(book);
  const [submitting, setSubmitting] = useState(false);

  const form = useForm({
    resolver: zodResolver(chequeBookSchema),
    defaultValues: empty(defaultBankAccount),
  });

  const { reset } = form;

  const bankAccountOptions = useMemo(
    () =>
      (bankAccounts || []).map((a) => ({
        value: String(a.id),
        label: `${a.account_number || a.id}${a.bank_name ? ` — ${a.bank_name}` : ''}`,
      })),
    [bankAccounts]
  );

  useEffect(() => {
    if (!show) return;
    if (isEdit && book) {
      reset({
        bank_account: book.bank_account ? String(book.bank_account) : '',
        cheque_book_no: book.cheque_book_no || '',
        cheque_book_name: book.cheque_book_name || '',
        prefix: book.prefix || '',
        first_page_number: book.first_page_number ?? '',
        last_page_number: book.last_page_number ?? '',
        description: book.description || '',
      });
    } else {
      reset(empty(defaultBankAccount));
    }
  }, [show, isEdit, book, defaultBankAccount, reset]);

  const handleValidatedSubmit = async (values) => {
    try {
      setSubmitting(true);
      if (isEdit) {
        await chequeApi.books.update(book.id, {
          cheque_book_no: values.cheque_book_no,
          cheque_book_name: values.cheque_book_name,
          prefix: values.prefix,
          description: values.description,
        });
        if (showAlert) showAlert('Cheque book updated', 'success');
        else showToast('Cheque book updated', 'success');
      } else {
        await chequeApi.books.create({
          ...values,
          first_page_number: Number(values.first_page_number),
          last_page_number: Number(values.last_page_number),
        });
        if (showAlert) showAlert('Cheque book created', 'success');
        else showToast('Cheque book created', 'success');
      }
      onSaved?.();
    } catch (e) {
      handleFormError(e, form, { fallbackMessage: 'Failed to save cheque book' });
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
      submitLabel={isEdit ? 'Update' : 'Create'}
      title={
        <span className="d-inline-flex align-items-center gap-2">
          <IconifyIcon icon="solar:notebook-broken" />
          {isEdit ? 'Edit' : 'Add'} Cheque Book
        </span>
      }
    >
      <div className="mb-3">
        <RHFSearchableDropdown
          name="bank_account"
          label="Bank Account"
          required
          options={bankAccountOptions}
          disabled={isEdit}
          placeholder="Select bank account..."
          showIcon={false}
        />
      </div>
      <Row className="g-3 mb-3">
        <Col md={7}>
          <RHFTextInput name="cheque_book_no" label="Book Number" required />
        </Col>
        <Col md={5}>
          <RHFTextInput name="prefix" label="Prefix" placeholder="e.g., A" />
        </Col>
      </Row>
      <div className="mb-3">
        <RHFTextInput name="cheque_book_name" label="Book Name" />
      </div>
      <Row className="g-3 mb-3">
        <Col md={6}>
          <RHFNumberInput
            name="first_page_number"
            label="First Page No"
            required
            disabled={isEdit}
            step="1"
          />
        </Col>
        <Col md={6}>
          <RHFNumberInput
            name="last_page_number"
            label="Last Page No"
            required
            disabled={isEdit}
            step="1"
          />
        </Col>
      </Row>
      <RHFTextarea name="description" label="Description" rows={2} />
    </CrudModal>
  );
};

export default ChequeBookModal;
