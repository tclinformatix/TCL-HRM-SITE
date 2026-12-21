'use client';

import React, { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Alert, Col, Row } from 'react-bootstrap';
import { CrudModal, IconifyIcon, RHFDropdown, zodResolver } from '@/core';
import { ASSET_GL_FIELDS, assetGLConfigApi } from '../../utils/moduleGLApi';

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
            <RHFDropdown
              name={key}
              type="erp_acc_gl_account"
              label={label}
              utilsApi={assetGLConfigApi.getUtils}
              companyId={companyId}
              initialOption={
                watch(key) && (config?.[`${key}_code`] || config?.[`${key}_name`])
                  ? {
                      value: String(watch(key)),
                      label: `${config?.[`${key}_code`] ? `${config[`${key}_code`]} — ` : ''}${
                        config?.[`${key}_name`] || ''
                      }`.trim(),
                    }
                  : null
              }
              placeholder={required ? 'Select account…' : '— none —'}
              emptyPlaceholder="No posting accounts found."
              required={required}
            />
          </Col>
        ))}
      </Row>
    </CrudModal>
  );
};

export default AssetGLConfigModal;
