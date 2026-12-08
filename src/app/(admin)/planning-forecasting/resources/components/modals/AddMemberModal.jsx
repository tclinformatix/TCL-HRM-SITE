'use client';

import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Col, Row } from 'react-bootstrap';
import {
  CrudModal,
  IconifyIcon,
  RHFDatePicker,
  RHFNumberInput,
  RHFSearchableDropdown,
  RHFTextInput,
  handleFormError,
  showToast,
  zodResolver,
} from '@/core';
import { teamApi } from '../../utils/resourceApi';

const allocationSchema = z.preprocess(
  (v) => (v === '' || v === null || v === undefined ? NaN : Number(v)),
  z
    .number({ invalid_type_error: 'Allocation (%) is required' })
    .min(0, 'Allocation must be between 0 and 100')
    .max(100, 'Allocation must be between 0 and 100')
);

export const teamMemberSchema = z.object({
  resource: z
    .union([z.string(), z.number()])
    .refine((v) => String(v ?? '').trim() !== '', 'Select a resource'),
  role_in_team: z.string().optional().default(''),
  allocation_default: allocationSchema,
  active_from: z.string().optional().default(''),
  active_to: z.string().optional().default(''),
});

const EMPTY = {
  resource: '',
  role_in_team: '',
  allocation_default: 100,
  active_from: '',
  active_to: '',
};

export default function AddMemberModal({
  show,
  onHide,
  detail,
  resourceOptions = [],
  onSuccess,
}) {
  const [submitting, setSubmitting] = useState(false);

  const form = useForm({
    resolver: zodResolver(teamMemberSchema),
    defaultValues: EMPTY,
  });

  const { reset } = form;

  useEffect(() => {
    if (show) {
      reset(EMPTY);
    }
  }, [show, reset]);

  if (!detail) return null;

  const handleValidatedSubmit = async (values) => {
    setSubmitting(true);
    try {
      const payload = {
        resource: values.resource,
        role_in_team: values.role_in_team?.trim() || null,
        allocation_default: Number(values.allocation_default ?? 100),
        active_from: values.active_from || null,
        active_to: values.active_to || null,
      };
      await teamApi.addMember(detail.id, payload);
      showToast('Member added.', 'success');
      onSuccess?.();
      onHide();
    } catch (err) {
      handleFormError(err, form, {
        fallbackMessage: 'Failed to add member.',
      });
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
      submitLabel="Add Member"
      title={
        <span className="d-inline-flex align-items-center gap-2">
          <IconifyIcon icon="solar:user-plus-broken" />
          Add Member · {detail.name}
        </span>
      }
    >
      <Row className="g-3">
        <Col md={12}>
          <RHFSearchableDropdown
            name="resource"
            label="Resource"
            options={resourceOptions}
            placeholder="Select resource..."
            showIcon={false}
            compact
            required
          />
        </Col>
        <Col md={12}>
          <RHFTextInput
            name="role_in_team"
            label="Role in Team"
            placeholder="e.g. Site Engineer"
          />
        </Col>
        <Col md={4}>
          <RHFNumberInput
            name="allocation_default"
            label="Allocation (%)"
            min={0}
            max={100}
            step={1}
            required
          />
        </Col>
        <Col md={4}>
          <RHFDatePicker name="active_from" label="Active From" />
        </Col>
        <Col md={4}>
          <RHFDatePicker name="active_to" label="Active To" />
        </Col>
      </Row>
    </CrudModal>
  );
}
