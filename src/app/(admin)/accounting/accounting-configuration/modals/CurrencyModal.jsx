'use client';

import React, { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Alert, Col, Row } from 'react-bootstrap';
import {
  CrudModal,
  IconifyIcon,
  RHFNumberInput,
  RHFTextInput,
  zodResolver,
} from '@/core';

const precisionSchema = z.preprocess(
  (v) => (v === '' || v === null || v === undefined ? NaN : Number(v)),
  z
    .number({ invalid_type_error: 'Precision is required' })
    .int('Precision must be a whole number')
    .min(0, 'Precision must be between 0 and 10')
    .max(10, 'Precision must be between 0 and 10')
);

export const currencySchema = z.object({
  code: z
    .string()
    .trim()
    .min(1, 'Currency code is required')
    .max(10, 'Code must be 10 characters or less')
    .regex(/^[A-Z]+$/, 'Code must be uppercase letters only (e.g., USD, BDT)'),
  name: z
    .string()
    .trim()
    .min(1, 'Currency name is required')
    .max(50, 'Name must be 50 characters or less'),
  symbol: z
    .string()
    .trim()
    .min(1, 'Currency symbol is required')
    .max(10, 'Symbol must be 10 characters or less'),
  precision: precisionSchema,
});

const EMPTY = {
  code: '',
  name: '',
  symbol: '',
  precision: 2,
};

const CurrencyModal = ({
  show,
  mode = 'create',
  currency,
  onHide,
  onSave,
  submitting = false,
  error = '',
}) => {
  const isReadOnly = mode === 'view';
  const modalTitle =
    mode === 'create'
      ? 'Add Currency'
      : mode === 'edit'
        ? 'Edit Currency'
        : 'Currency Details';

  const form = useForm({
    resolver: zodResolver(currencySchema),
    defaultValues: EMPTY,
  });

  const { reset, setValue } = form;

  useEffect(() => {
    if (!show) return;
    if (mode === 'create') {
      reset(EMPTY);
    } else if (currency) {
      reset({
        code: currency.code || '',
        name: currency.name || '',
        symbol: currency.symbol || '',
        precision: currency.precision ?? 2,
      });
    }
  }, [show, mode, currency, reset]);

  const handleValidatedSubmit = async (values) => {
    await onSave(
      {
        ...values,
        code: values.code.trim().toUpperCase(),
        precision: Number(values.precision),
      },
      form
    );
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      size="lg"
      form={form}
      onSubmit={isReadOnly ? undefined : handleValidatedSubmit}
      showSubmit={!isReadOnly}
      cancelLabel={isReadOnly ? 'Close' : 'Cancel'}
      submitting={submitting}
      submitLabel={mode === 'create' ? 'Create Currency' : 'Update Currency'}
      submitIcon={<IconifyIcon icon="solar:check-circle-broken" className="me-1" />}
      title={
        <span className="d-inline-flex align-items-center gap-2">
          <IconifyIcon
            icon={
              mode === 'create'
                ? 'solar:add-circle-broken'
                : mode === 'edit'
                  ? 'solar:pen-2-broken'
                  : 'solar:eye-broken'
            }
          />
          {modalTitle}
        </span>
      }
    >
      {error && (
        <Alert variant="danger" className="py-2 mb-3">
          <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
          {error}
        </Alert>
      )}

      <Row className="g-3 mb-3">
        <Col md={6}>
          <RHFTextInput
            name="code"
            label="Currency Code"
            placeholder="e.g., USD, BDT, EUR"
            disabled={isReadOnly || mode === 'edit'}
            maxLength={10}
            required
            helperText={mode === 'edit' ? 'Currency code cannot be changed after creation' : undefined}
            onValueChange={(val) => {
              const upper = String(val || '').toUpperCase();
              setValue('code', upper, { shouldValidate: true });
            }}
          />
        </Col>
        <Col md={6}>
          <RHFTextInput
            name="symbol"
            label="Currency Symbol"
            placeholder="e.g., $, ৳, €"
            disabled={isReadOnly}
            maxLength={10}
            required
          />
        </Col>
        <Col md={8}>
          <RHFTextInput
            name="name"
            label="Currency Name"
            placeholder="e.g., US Dollar, Bangladeshi Taka"
            disabled={isReadOnly}
            maxLength={50}
            required
          />
        </Col>
        <Col md={4}>
          <RHFNumberInput
            name="precision"
            label="Precision"
            min={0}
            max={10}
            step={1}
            disabled={isReadOnly}
            helperText="Number of decimal places"
            required
          />
        </Col>
      </Row>

      <Alert variant="info" className="mb-0">
        <div className="d-flex align-items-start">
          <IconifyIcon icon="solar:info-circle-broken" className="me-2 mt-1" />
          <div>
            <strong>Guidelines:</strong>
            <ul className="mb-0 mt-1">
              <li>Currency code should follow ISO 4217 standard (e.g., USD, EUR, BDT)</li>
              <li>Code must be unique within the company</li>
              <li>Precision determines decimal places for amounts (typically 2)</li>
              <li>Once created, the currency code cannot be modified</li>
            </ul>
          </div>
        </div>
      </Alert>
    </CrudModal>
  );
};

export default CurrencyModal;
