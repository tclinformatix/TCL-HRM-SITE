'use client';

import React, { useCallback, useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { useQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { Alert, Col, Form, Row } from 'react-bootstrap';
import {
  CrudModal,
  IconifyIcon,
  RHFNumberInput,
  RHFSearchableDropdown,
  RHFSwitch,
  RHFTextInput,
  UniversalSearchableDropdown,
  zodResolver,
} from '@/core';
import { TAX_TYPES, taxCodeApi } from '../../utils/taxCodeApi';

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

  const { data: staticUtils } = useQuery({
    queryKey: ['tax-code-static-utils'],
    queryFn: () => taxCodeApi.getUtils({ static: 'true' }),
    enabled: Boolean(show),
    staleTime: 5 * 60 * 1000,
  });

  const taxTypeOptions = useMemo(() => {
    const raw = staticUtils?.tax_types;
    if (Array.isArray(raw) && raw.length > 0) {
      return raw.map((item) =>
        typeof item === 'object' && item !== null
          ? { value: String(item.value ?? item.id ?? ''), label: item.label ?? item.name ?? '' }
          : { value: String(item), label: String(item) }
      );
    }
    if (raw && typeof raw === 'object') {
      const entries = Object.entries(raw);
      if (entries.length > 0) {
        return entries.map(([value, label]) => ({ value, label: String(label) }));
      }
    }
    return TAX_TYPES;
  }, [staticUtils]);

  const fetchGlAccounts = useCallback(
    async (search, page = 1) => {
      if (!companyId) return { results: [], next: null, count: 0 };
      const res = await taxCodeApi.getGlAccounts(companyId, (search || '').trim(), page);
      const payload = res?.gl_accounts || {};
      const list = Array.isArray(payload.results) ? payload.results : [];
      return {
        results: list.map((a) => ({
          value: String(a.id),
          label: `${a.code ? `${a.code} — ` : ''}${a.name || ''}`.trim(),
        })),
        next: payload.next ?? null,
        count: typeof payload.count === 'number' ? payload.count : undefined,
      };
    },
    [companyId]
  );

  const initialAccountOption = useMemo(() => {
    if (mode !== 'edit' || glAccountValue == null || glAccountValue === '') return null;
    if (!taxCode?.gl_account_code && !taxCode?.gl_account_name) return null;
    return {
      value: String(glAccountValue),
      label: `${taxCode?.gl_account_code ? `${taxCode.gl_account_code} — ` : ''}${
        taxCode?.gl_account_name || ''
      }`.trim(),
    };
  }, [mode, glAccountValue, taxCode?.gl_account_code, taxCode?.gl_account_name]);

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
            options={taxTypeOptions}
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
        <UniversalSearchableDropdown
          name="gl_account"
          value={glAccountValue != null ? String(glAccountValue) : ''}
          onChange={(e) => setValue('gl_account', e?.target?.value ?? '', { shouldValidate: true })}
          fetchOptions={fetchGlAccounts}
          initialOption={initialAccountOption}
          placeholder="Search account by code or name…"
          emptyPlaceholder="No posting accounts found."
          isInvalid={Boolean(errors.gl_account)}
          disabled={!companyId}
          showIcon={false}
          serverSearch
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
