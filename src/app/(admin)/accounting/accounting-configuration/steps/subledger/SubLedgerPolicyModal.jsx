'use client';

import React, { useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { useQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { Alert, Col, Form, Row } from 'react-bootstrap';
import {
  CrudModal,
  IconifyIcon,
  RHFDropdown,
  RHFSearchableDropdown,
  RHFSwitch,
  zodResolver,
} from '@/core';
import {
  STRICTNESS_OPTIONS,
  SUBLEDGER_ENTITY_FLAGS,
  subLedgerApi,
} from '../../utils/subLedgerApi';
import { normalizeChoices } from '../../shared/normalize';

const flagShape = Object.fromEntries(
  SUBLEDGER_ENTITY_FLAGS.map((f) => [f.key, z.boolean().default(false)])
);

const FIRST_FLAG_KEY = SUBLEDGER_ENTITY_FLAGS[0]?.key || 'allow_supplier';

export const subLedgerPolicySchema = z
  .object({
    account: z
      .union([z.string(), z.number()])
      .refine((v) => v !== '' && v !== null && v !== undefined, 'Account is required'),
    strictness: z.enum(['OPTIONAL', 'REQUIRED'], {
      required_error: 'Strictness is required',
    }),
    is_active: z.boolean().default(true),
    ...flagShape,
  })
  .superRefine((data, ctx) => {
    const anyAllowed = SUBLEDGER_ENTITY_FLAGS.some((f) => Boolean(data[f.key]));
    if (!anyAllowed) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: [FIRST_FLAG_KEY],
        message: 'Allow at least one entity type to tag this account with.',
      });
    }
  });

const buildEmpty = () => ({
  account: '',
  strictness: 'REQUIRED',
  is_active: true,
  ...Object.fromEntries(SUBLEDGER_ENTITY_FLAGS.map((f) => [f.key, false])),
});

const SubLedgerPolicyModal = ({
  show,
  mode = 'create',
  policy,
  companyId,
  onHide,
  onSave,
  submitting = false,
  error = '',
}) => {
  const form = useForm({
    resolver: zodResolver(subLedgerPolicySchema),
    defaultValues: buildEmpty(),
  });

  const {
    reset,
    watch,
    setValue,
    clearErrors,
    formState: { errors },
  } = form;

  const accountValue = watch('account');
  const isActive = watch('is_active');
  const flagsError = errors[FIRST_FLAG_KEY]?.message;

  const { data: staticUtils } = useQuery({
    queryKey: ['subledger-policy-static-utils'],
    queryFn: () => subLedgerApi.getUtils({ static: 'true' }),
    enabled: Boolean(show),
    staleTime: 5 * 60 * 1000,
  });

  const strictnessOptions = useMemo(
    () => normalizeChoices(staticUtils?.strictness, STRICTNESS_OPTIONS),
    [staticUtils?.strictness]
  );

  const initialAccountOption = useMemo(() => {
    if (mode !== 'edit' || accountValue == null || accountValue === '') return null;
    if (!policy?.account_code && !policy?.account_name) return null;
    return {
      value: String(accountValue),
      label: `${policy?.account_code ? `${policy.account_code} — ` : ''}${
        policy?.account_name || ''
      }`.trim(),
    };
  }, [mode, accountValue, policy?.account_code, policy?.account_name]);

  useEffect(() => {
    if (!show) return;
    if (mode === 'edit' && policy) {
      reset({
        account: policy.account ?? '',
        strictness: policy.strictness || 'REQUIRED',
        is_active: policy.is_active ?? true,
        ...Object.fromEntries(SUBLEDGER_ENTITY_FLAGS.map((f) => [f.key, Boolean(policy[f.key])])),
      });
    } else {
      reset(buildEmpty());
    }
  }, [show, mode, policy, reset]);

  const handleValidatedSubmit = async (values) => {
    const numericAccount = Number(values.account);
    await onSave(
      {
        ...values,
        account: Number.isNaN(numericAccount) ? values.account : numericAccount,
      },
      form
    );
  };

  const title = mode === 'create' ? 'Add Sub-ledger Policy' : 'Edit Sub-ledger Policy';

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
          <IconifyIcon icon="solar:shield-check-broken" />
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
        <Col md={7}>
          <RHFDropdown
            name="account"
            type="erp_acc_gl_account"
            label="Control Account"
            utilsApi={subLedgerApi.getUtils}
            companyId={companyId}
            initialOption={initialAccountOption}
            placeholder="Search account by code or name…"
            emptyPlaceholder="No posting accounts found."
            disabled={mode === 'edit' || !companyId}
            required
          />
        </Col>
        <Col md={5}>
          <RHFSearchableDropdown
            name="strictness"
            label="Strictness"
            options={strictnessOptions}
            placeholder="Select strictness"
            showIcon={false}
            required
          />
        </Col>
      </Row>

      <Form.Label className="fs-13 fw-semibold">
        Allowed entity types <span className="text-danger">*</span>
      </Form.Label>
      <div className={`border rounded p-3 mb-2 ${flagsError ? 'border-danger' : ''}`}>
        <Row>
          {SUBLEDGER_ENTITY_FLAGS.map((f) => {
            const checked = Boolean(watch(f.key));
            return (
              <Col md={4} key={f.key} className="mb-2">
                <Form.Check
                  type="checkbox"
                  id={`flag-${f.key}`}
                  label={
                    <span className="d-inline-flex align-items-center gap-1">
                      <IconifyIcon icon={f.icon} className="text-muted" />
                      {f.label}
                    </span>
                  }
                  checked={checked}
                  onChange={(e) => {
                    setValue(f.key, e.target.checked, { shouldDirty: true });
                    if (e.target.checked) clearErrors(FIRST_FLAG_KEY);
                  }}
                />
              </Col>
            );
          })}
        </Row>
      </div>
      {flagsError && <div className="text-danger small mb-2">{flagsError}</div>}

      <div className="mt-2">
        <RHFSwitch name="is_active" label={isActive ? 'Active' : 'Inactive'} />
      </div>
    </CrudModal>
  );
};

export default SubLedgerPolicyModal;
