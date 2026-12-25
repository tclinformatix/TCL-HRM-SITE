'use client';

import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Col, Row } from 'react-bootstrap';
import {
  CrudModal,
  RHFSwitch,
  RHFTextInput,
  RHFTextarea,
  handleFormError,
  showToast,
  useWorkspaceScope,
  zodResolver,
} from '@/core';
import { skillApi } from '../../utils/resourceApi';

export const resourceSkillSchema = z.object({
  name: z.string().trim().min(1, 'Name is required'),
  code: z.string().optional().default(''),
  category: z.string().optional().default(''),
  description: z.string().optional().default(''),
  is_active: z.boolean().default(true),
});

const EMPTY = {
  name: '',
  code: '',
  category: '',
  description: '',
  is_active: true,
};

export default function SkillModal({ show, onHide, record = null, onSuccess }) {
  const isEdit = Boolean(record);
  const { companyId } = useWorkspaceScope();
  const [submitting, setSubmitting] = useState(false);

  const form = useForm({
    resolver: zodResolver(resourceSkillSchema),
    defaultValues: EMPTY,
  });

  const { reset } = form;

  useEffect(() => {
    if (!show) return;
    reset({
      name: record?.name || '',
      code: record?.code || '',
      category: record?.category || '',
      description: record?.description || '',
      is_active: record?.is_active ?? true,
    });
  }, [show, record, reset]);

  const handleValidatedSubmit = async (values) => {
    setSubmitting(true);
    try {
      if (isEdit) {
        await skillApi.update(record.id, {
          name: values.name.trim(),
          category: values.category?.trim() || null,
          description: values.description?.trim() || null,
          is_active: Boolean(values.is_active),
        });
      } else {
        await skillApi.create({
          company: companyId,
          name: values.name.trim(),
          code: values.code?.trim() || undefined,
          category: values.category?.trim() || null,
          description: values.description?.trim() || null,
          is_active: Boolean(values.is_active),
        });
      }
      showToast(`Skill ${isEdit ? 'updated' : 'created'}.`, 'success');
      onSuccess?.();
      onHide();
    } catch (err) {
      handleFormError(err, form, {
        fallbackMessage: 'Failed to save skill.',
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
      title={isEdit ? 'Edit Skill' : 'Create Skill'}
    >
      <Row className="g-3">
        <Col md={8}>
          <RHFTextInput name="name" label="Name" autoFocus required />
        </Col>
        <Col md={4}>
          <RHFTextInput name="code" label="Code" placeholder="Optional" disabled={isEdit} />
        </Col>
        <Col md={8}>
          <RHFTextInput name="category" label="Category" placeholder="e.g. Civil" />
        </Col>
        <Col md={4} className="d-flex align-items-end pb-1">
          <RHFSwitch name="is_active" label="Active" />
        </Col>
        <Col md={12}>
          <RHFTextarea name="description" label="Description" rows={2} />
        </Col>
      </Row>
    </CrudModal>
  );
}
