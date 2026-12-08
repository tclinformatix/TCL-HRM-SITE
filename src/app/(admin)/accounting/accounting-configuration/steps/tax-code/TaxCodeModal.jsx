'use client';

import React, { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Alert, Col, Form, Row } from 'react-bootstrap';
import {
  CrudModal,
  IconifyIcon,
  RHFNumberInput,
  RHFSearchableDropdown,
  RHFSwitch,
  RHFTextInput,
  zodResolver,
} from '@/core';
import AccountPicker from '@/components/form/AccountPicker';
import { TAX_TYPES } from '../../utils/taxCodeApi';

const rateSchema = z.preprocess(
  (v) => (v === '' || v === null || v === undefined ? NaN : Number(v)),
  z
    .number({ invalid_type_error: 'Rate is required' })
    .min(0, 'Rate must be between 0 and 100')
    .max(100, 'Rate must be between 0 and 100')
);

export const taxCodeSchema = z.object({
  code: z
    .string()
    .trim()
    .min(1, 'Code is required')
    .max(20, 'Code must be at most 20 characters'),
  name: z.string().trim().min(1, 'Name is required'),
  tax_type: z.string().min(1, 'Tax type is required'),
  rate: rateSchema,
  gl_account: z
    .union([z.string(), z.number()])
    .refine((v) => v !== '' && v !== null && v !== undefined, 'GL account is required'),
  is_active: z.boolean().default(true),
});

const EMPTY = {
  code: '',
  name: '',
  tax_type: 'VAT_INPUT',
  rate: '',
  gl_account: '',
  is_active: true,
};

const TaxCodeModal = ({
  show,
  mode = 'create',
  taxCode,
  companyId,
  onHide,
  onSave,
  submitting = false,
  error = '',
}) => {
  const form = useForm({
    resolver: zodResolver(taxCodeSchema),
    defaultValues: EMPTY,
  });

  const {
    reset,
    watch,
    setValue,
    formState: { errors },
  } = form;

  const glAccountValue = watch('gl_account');
  const isActive = watch('is_active');

  useEffect(() => {
    if (!show) return;
    if (mode === 'edit' && taxCode) {
      reset({
        code: taxCode.code || '',
        name: taxCode.name || '',
        tax_type: taxCode.tax_type || 'VAT_INPUT',
        rate: taxCode.rate ?? '',
        gl_account: taxCode.gl_account ?? '',
        is_active: taxCode.is_active ?? true,
      });
    } else {
      reset(EMPTY);
    }
  }, [show, mode, taxCode, reset]);

  const handleValidatedSubmit = async (values) => {
    const numericAccount = Number(values.gl_account);
    await onSave(
      {
        ...values,
        code: values.code.trim().toUpperCase(),
        rate: Number(values.rate),
        gl_account: Number.isNaN(numericAccount) ? values.gl_account : numericAccount,
      },
      form
    );
  };

  const title = mode === 'create' ? 'Add Tax Code' : 'Edit Tax Code';

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      size="lg"
      form={form}
      onSubmit={handleValidatedSubmit}
      submitting={submitting}
      submitLabel={mode === 'create' ? 'Create' : 'Update'}
      submitIcon={<IconifyIcon icon="solar:check-circle-broken" className="me-1" />}
      title={
        <span className="d-inline-flex align-items-center gap-2">
          <IconifyIcon icon="solar:tag-price-broken" />
          {title}
        </span>
      }
    >
      {error && (
        <Alert variant="danger" className="mb-3">
          <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
          {error}
        </Alert>
      )}

      <Row className="g-3 mb-3">
        <Col md={4}>
          <RHFTextInput
            name="code"
            label="Code"
            placeholder="e.g., VAT15"
            disabled={mode === 'edit'}
            maxLength={20}
            onValueChange={(val) => setValue('code', val.toUpperCase(), { shouldDirty: true })}
            required
          />
        </Col>
        <Col md={8}>
          <RHFTextInput name="name" label="Name" placeholder="e.g., Input VAT 15%" required />
        </Col>
      </Row>

      <Row className="g-3 mb-3">
        <Col md={5}>
          <RHFSearchableDropdown
            name="tax_type"
            label="Tax Type"
            options={TAX_TYPES}
            placeholder="Select tax type"
            showIcon={false}
            required
          />
        </Col>
        <Col md={3}>
          <RHFNumberInput
            name="rate"
            label="Rate (%)"
            step="0.001"
            min="0"
            max="100"
            placeholder="15"
            required
          />
        </Col>
        <Col md={4}>
          <Form.Label className="fs-13 fw-semibold">Status</Form.Label>
          <div className="mt-2">
            <RHFSwitch name="is_active" label={isActive ? 'Active' : 'Inactive'} />
          </div>
        </Col>
      </Row>

      <Form.Group>
        <Form.Label className="fs-13 fw-semibold">
          GL Account <span className="text-danger">*</span>
        </Form.Label>
        <AccountPicker
          companyId={companyId}
          value={glAccountValue}
          onChange={(id) => setValue('gl_account', id ?? '', { shouldValidate: true })}
          initialCode={mode === 'edit' ? taxCode?.gl_account_code : null}
          initialName={mode === 'edit' ? taxCode?.gl_account_name : null}
          isInvalid={Boolean(errors.gl_account)}
          required
        />
        {errors.gl_account && (
          <div className="text-danger small mt-1">{errors.gl_account.message}</div>
        )}
        <Form.Text className="text-muted small">
          Input VAT routes to a recoverable asset; withholding AIT routes to a liability.
        </Form.Text>
      </Form.Group>
    </CrudModal>
  );
};

export default TaxCodeModal;
