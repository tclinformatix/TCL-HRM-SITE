'use client';

import React, { useCallback, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Alert, Col, Form, Row } from 'react-bootstrap';
import { CrudModal, IconifyIcon, UniversalSearchableDropdown, zodResolver } from '@/core';
import { ASSET_GL_FIELDS, assetGLConfigApi } from '../../utils/moduleGLApi';
import { mapGlAccountPage } from '../../shared/normalize';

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

  const fetchGlAccounts = useCallback(
    async (search, page = 1) => {
      if (!companyId) return { results: [], next: null, count: 0 };
      const res = await assetGLConfigApi.getGlAccounts(companyId, (search || '').trim(), page);
      return mapGlAccountPage(res?.gl_accounts);
    },
    [companyId]
  );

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
              <UniversalSearchableDropdown
                name={key}
                value={watch(key) != null ? String(watch(key)) : ''}
                onChange={(e) => setValue(key, e?.target?.value ?? '', { shouldValidate: true })}
                fetchOptions={fetchGlAccounts}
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
                isInvalid={Boolean(errors[key])}
                disabled={!companyId}
                showIcon={false}
                serverSearch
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
