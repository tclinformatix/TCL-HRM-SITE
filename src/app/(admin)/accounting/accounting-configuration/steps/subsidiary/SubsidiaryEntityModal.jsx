'use client';

import React, { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Alert, Col, Row } from 'react-bootstrap';
import {
  CrudModal,
  IconifyIcon,
  RHFSearchableDropdown,
  RHFSwitch,
  RHFTextInput,
  zodResolver,
} from '@/core';

export const subsidiaryEntitySchema = z.object({
  entity_type: z.string().min(1, 'Entity type is required'),
  code: z.string().trim().min(1, 'Code is required'),
  display_name: z.string().trim().min(1, 'Name is required'),
  is_active: z.boolean().default(true),
});

const EMPTY = {
  entity_type: '',
  code: '',
  display_name: '',
  is_active: true,
};

const SubsidiaryEntityModal = ({
  show,
  mode = 'create',
  entity,
  entityTypes = [],
  onHide,
  onSave,
  submitting = false,
  error = '',
}) => {
  const form = useForm({
    resolver: zodResolver(subsidiaryEntitySchema),
    defaultValues: EMPTY,
  });

  const { reset, watch } = form;
  const isActive = watch('is_active');

  useEffect(() => {
    if (!show) return;
    if (mode === 'edit' && entity) {
      reset({
        entity_type: entity.entity_type || '',
        code: entity.code || '',
        display_name: entity.display_name || '',
        is_active: entity.is_active ?? true,
      });
    } else {
      reset({
        ...EMPTY,
        entity_type: entityTypes[0]?.value || '',
      });
    }
  }, [show, mode, entity, entityTypes, reset]);

  const handleValidatedSubmit = async (values) => {
    await onSave(values, form);
  };

  const title = mode === 'create' ? 'Add Subsidiary Entity' : 'Edit Subsidiary Entity';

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
          <IconifyIcon icon="solar:users-group-rounded-broken" />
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

      <Alert variant="info" className="d-flex align-items-start gap-2 mb-3">
        <IconifyIcon icon="solar:info-circle-broken" className="mt-1" />
        <div>
          Suppliers and customers are usually registered automatically. Create entries here only for
          manual sub-ledger targets.
        </div>
      </Alert>

      <Row className="g-3 mb-3">
        <Col md={5}>
          <RHFSearchableDropdown
            name="entity_type"
            label="Entity Type"
            options={entityTypes}
            placeholder="Select type"
            disabled={mode === 'edit'}
            showIcon={false}
            required
          />
        </Col>
        <Col md={7}>
          <RHFTextInput name="code" label="Code" placeholder="e.g., SUP-001" required />
        </Col>
        <Col md={12}>
          <RHFTextInput
            name="display_name"
            label="Display Name"
            placeholder="e.g., ACME Supplies Ltd."
            required
          />
        </Col>
      </Row>

      <RHFSwitch name="is_active" label={isActive ? 'Active' : 'Inactive'} />
    </CrudModal>
  );
};

export default SubsidiaryEntityModal;
