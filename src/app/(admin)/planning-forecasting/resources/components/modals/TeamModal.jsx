'use client';

import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Col, Row } from 'react-bootstrap';
import {
  CrudModal,
  RHFSearchableDropdown,
  RHFSwitch,
  RHFTextInput,
  handleFormError,
  showToast,
  useWorkspaceScope,
  zodResolver,
} from '@/core';
import { teamApi } from '../../utils/resourceApi';

const optionalId = z.union([z.string(), z.number(), z.null(), z.undefined()]).optional().default('');

export const resourceTeamSchema = z.object({
  name: z.string().trim().min(1, 'Name is required'),
  code: z.string().optional().default(''),
  lead: optionalId,
  department_ref: optionalId,
  is_active: z.boolean().default(true),
});

const EMPTY = {
  name: '',
  code: '',
  lead: '',
  department_ref: '',
  is_active: true,
};

export default function TeamModal({
  show,
  onHide,
  record = null,
  onSuccess,
  employeeOptions = [],
  departmentOptions = [],
}) {
  const isEdit = Boolean(record);
  const { companyId } = useWorkspaceScope();
  const [submitting, setSubmitting] = useState(false);

  const form = useForm({
    resolver: zodResolver(resourceTeamSchema),
    defaultValues: EMPTY,
  });

  const { reset } = form;

  useEffect(() => {
    if (!show) return;
    reset({
      name: record?.name || '',
      code: record?.code || '',
      lead: record?.lead ?? '',
      department_ref: record?.department_ref ?? '',
      is_active: record?.is_active ?? true,
    });
  }, [show, record, reset]);

  const handleValidatedSubmit = async (values) => {
    setSubmitting(true);
    try {
      const body = {
        name: values.name.trim(),
        code: values.code?.trim() || undefined,
        lead: values.lead || null,
        department_ref: values.department_ref || null,
        is_active: Boolean(values.is_active),
      };
      if (isEdit) {
        await teamApi.update(record.id, body);
      } else {
        await teamApi.create({ company: companyId, ...body });
      }
      showToast(`Team ${isEdit ? 'updated' : 'created'}.`, 'success');
      onSuccess?.();
      onHide();
    } catch (err) {
      handleFormError(err, form, {
        fallbackMessage: 'Failed to save team.',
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
      submitLabel={isEdit ? 'Save' : 'Create'}
      title={isEdit ? 'Edit Team' : 'Create Team'}
    >
      <Row className="g-3">
        <Col md={8}>
          <RHFTextInput name="name" label="Name" autoFocus required />
        </Col>
        <Col md={4}>
          <RHFTextInput name="code" label="Code" placeholder="Optional" />
        </Col>
        <Col md={6}>
          <RHFSearchableDropdown
            name="lead"
            label="Lead"
            options={employeeOptions}
            placeholder="Select lead employee..."
            showIcon={false}
          />
        </Col>
        <Col md={6}>
          <RHFSearchableDropdown
            name="department_ref"
            label="Department"
            options={departmentOptions}
            placeholder="Select department..."
            showIcon={false}
          />
        </Col>
        <Col md={12}>
          <RHFSwitch name="is_active" label="Active" />
        </Col>
      </Row>
    </CrudModal>
  );
}
