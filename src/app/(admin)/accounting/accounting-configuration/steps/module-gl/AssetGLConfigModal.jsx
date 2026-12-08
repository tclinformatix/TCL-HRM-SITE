'use client';

import React, { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Alert, Col, Form, Row } from 'react-bootstrap';
import { CrudModal, IconifyIcon, zodResolver } from '@/core';
import AccountPicker from '@/components/form/AccountPicker';
import { ASSET_GL_FIELDS } from '../../utils/moduleGLApi';

const optionalAccountSchema = z.union([z.string(), z.number(), z.null(), z.undefined()]).optional();

const optionalAccountShape = Object.fromEntries(
  ASSET_GL_FIELDS.filter(([key]) => key !== 'asset_account').map(([key]) => [
    key,
    optionalAccountSchema,
  ])
);

export const assetGLConfigSchema = z.object({
  asset_account: z
    .union([z.string(), z.number()])
    .refine((v) => v !== '' && v !== null && v !== undefined, 'Asset / PPE account is required.'),
  ...optionalAccountShape,
});

const buildEmpty = () =>
  Object.fromEntries(ASSET_GL_FIELDS.map(([key]) => [key, '']));

const AssetGLConfigModal = ({
  show,
  config,
  companyId,
  onHide,
  onSave,
  submitting = false,
  error = '',
}) => {
  const form = useForm({
    resolver: zodResolver(assetGLConfigSchema),
    defaultValues: buildEmpty(),
  });

  const {
    reset,
    watch,
    setValue,
    formState: { errors },
  } = form;

  useEffect(() => {
    if (!show) return;
    const next = {};
    ASSET_GL_FIELDS.forEach(([key]) => {
      next[key] = config?.[key] || '';
    });
    reset(next);
  }, [show, config, reset]);

  const handleValidatedSubmit = async (values) => {
    const payload = {};
    ASSET_GL_FIELDS.forEach(([key]) => {
      payload[key] = values[key] || null;
    });
    await onSave(payload, form);
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      size="lg"
      form={form}
      onSubmit={handleValidatedSubmit}
      submitting={submitting}
      submitLabel="Save"
      submitIcon={<IconifyIcon icon="solar:check-circle-broken" className="me-1" />}
      title={
        <span className="d-inline-flex align-items-center gap-2">
          <IconifyIcon icon="solar:buildings-3-broken" />
          GL Accounts — {config?.category_name || 'Category'}
        </span>
      }
    >
      {error && (
        <Alert variant="danger" className="mb-3">
          <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
          {error}
        </Alert>
      )}
      {errors.asset_account && (
        <Alert variant="danger" className="py-2 mb-3">
          {errors.asset_account.message}
        </Alert>
      )}

      <Row className="g-3">
        {ASSET_GL_FIELDS.map(([key, label, required]) => (
          <Col md={6} key={key}>
            <Form.Group>
              <Form.Label className="fs-13 fw-semibold">
                {label}
                {required && <span className="text-danger"> *</span>}
              </Form.Label>
              <AccountPicker
                companyId={companyId}
                value={watch(key)}
                onChange={(id) => setValue(key, id ?? '', { shouldValidate: true })}
                initialCode={config?.[`${key}_code`]}
                initialName={config?.[`${key}_name`]}
                placeholder={required ? 'Select account…' : '— none —'}
                isInvalid={Boolean(errors[key])}
                required={required}
              />
              {errors[key] && (
                <div className="text-danger small mt-1">{errors[key].message}</div>
              )}
            </Form.Group>
          </Col>
        ))}
      </Row>
    </CrudModal>
  );
};

export default AssetGLConfigModal;
