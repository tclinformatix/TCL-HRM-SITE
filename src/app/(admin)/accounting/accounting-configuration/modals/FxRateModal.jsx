'use client';

import React, { useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Alert, Col, Row } from 'react-bootstrap';
import {
  CrudModal,
  IconifyIcon,
  RHFNumberInput,
  RHFSearchableDropdown,
  formatNumber,
  zodResolver,
} from '@/core';

const formatFxRate = (value) =>
  formatNumber(value, { minimumFractionDigits: 6, maximumFractionDigits: 6 });

const positiveRateSchema = z.preprocess(
  (v) => (v === '' || v === null || v === undefined ? NaN : Number(v)),
  z
    .number({ invalid_type_error: 'Exchange rate must be a positive number' })
    .positive('Exchange rate must be a positive number')
);

export const fxRateSchema = z
  .object({
    from_currency: z.string().min(1, 'From currency is required'),
    to_currency: z.string().min(1, 'To currency is required'),
    rate: positiveRateSchema,
  })
  .superRefine((data, ctx) => {
    if (data.from_currency && data.to_currency && data.from_currency === data.to_currency) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['to_currency'],
        message: 'Cannot convert a currency to itself',
      });
    }
  });

const EMPTY = {
  from_currency: '',
  to_currency: '',
  rate: '',
};

const FxRateModal = ({
  show,
  mode = 'create',
  fxRate,
  currencies = [],
  onHide,
  onSave,
  submitting = false,
  error = '',
}) => {
  const isReadOnly = mode === 'view';
  const modalTitle =
    mode === 'create' ? 'Add FX Rate' : mode === 'edit' ? 'Edit FX Rate' : 'FX Rate Details';

  const form = useForm({
    resolver: zodResolver(fxRateSchema),
    defaultValues: EMPTY,
  });

  const { reset, watch } = form;
  const fromCurrency = watch('from_currency');
  const toCurrency = watch('to_currency');
  const rate = watch('rate');

  useEffect(() => {
    if (!show) return;
    if (mode === 'create') {
      reset(EMPTY);
    } else if (fxRate) {
      reset({
        from_currency: fxRate.from_currency ? String(fxRate.from_currency) : '',
        to_currency: fxRate.to_currency ? String(fxRate.to_currency) : '',
        rate: fxRate.rate ?? '',
      });
    }
  }, [show, mode, fxRate, reset]);

  const fromCurrencyOptions = useMemo(
    () =>
      (currencies || []).map((c) => ({
        value: String(c.id),
        label: `${c.code} - ${c.name}`,
      })),
    [currencies]
  );

  const toCurrencyOptions = useMemo(
    () =>
      (currencies || [])
        .filter((c) => String(c.id) !== String(fromCurrency))
        .map((c) => ({
          value: String(c.id),
          label: `${c.code} - ${c.name}`,
        })),
    [currencies, fromCurrency]
  );

  const fromCode = currencies.find((c) => String(c.id) === String(fromCurrency))?.code || '';
  const toCode = currencies.find((c) => String(c.id) === String(toCurrency))?.code || '';
  const numericRate = parseFloat(rate);
  const reverseRate =
    Number.isFinite(numericRate) && numericRate > 0 ? formatFxRate(1 / numericRate) : '';

  const handleValidatedSubmit = async (values) => {
    await onSave(values, form);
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
      submitLabel={mode === 'create' ? 'Create FX Rate' : 'Update FX Rate'}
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
          <RHFSearchableDropdown
            name="from_currency"
            label="From Currency"
            options={fromCurrencyOptions}
            placeholder="Select currency"
            disabled={isReadOnly || mode === 'edit'}
            showIcon={false}
            required
          />
          {mode === 'edit' && (
            <small className="text-muted">Currencies cannot be changed after creation</small>
          )}
        </Col>

        <Col md={6}>
          <RHFSearchableDropdown
            name="to_currency"
            label="To Currency"
            options={toCurrencyOptions}
            placeholder="Select currency"
            disabled={isReadOnly || mode === 'edit'}
            showIcon={false}
            required
          />
          {mode === 'edit' && (
            <small className="text-muted">Currencies cannot be changed after creation</small>
          )}
        </Col>

        <Col md={12}>
          <RHFNumberInput
            name="rate"
            label="Exchange Rate"
            step="0.000001"
            min="0"
            placeholder="e.g., 1.25"
            disabled={isReadOnly}
            helperText='How much 1 unit of "From" currency equals in "To" currency'
            required
          />
        </Col>
      </Row>

      {fromCurrency && toCurrency && Number.isFinite(numericRate) && numericRate > 0 && (
        <Alert variant="info" className="mb-3">
          <div>
            <IconifyIcon icon="solar:transfer-horizontal-broken" className="me-2" />
            <strong>Forward Rate:</strong> 1 {fromCode} = {formatFxRate(numericRate)} {toCode}
          </div>
          <div className="mt-2">
            <IconifyIcon icon="solar:transfer-horizontal-broken" className="me-2" />
            <strong>Reverse Rate:</strong> 1 {toCode} = {reverseRate} {fromCode}
          </div>
        </Alert>
      )}

      <Alert variant="info" className="mb-0">
        <div className="d-flex align-items-start">
          <IconifyIcon icon="solar:info-circle-broken" className="me-2 mt-1" />
          <div>
            <strong>Guidelines:</strong>
            <ul className="mb-0 mt-1">
              <li>Exchange rates are recorded with current date automatically</li>
              <li>Enter how much 1 unit of source currency equals in target currency</li>
              <li>Use at least 4 decimal places for accuracy</li>
              <li>Historical rates are preserved for reporting</li>
              <li>Once created, currencies cannot be changed (create new rate instead)</li>
            </ul>
          </div>
        </div>
      </Alert>
    </CrudModal>
  );
};

export default FxRateModal;
