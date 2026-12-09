'use client';

import { useEffect, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Col, Row } from 'react-bootstrap';
import {
  CrudModal,
  RHFNumberInput,
  RHFSearchableDropdown,
  RHFTextarea,
  RHFTextInput,
  handleFormError,
  showToast,
  zodResolver,
} from '@/core';
import { scopeApi } from '../../../_features/scope/utils/scopeApi';

const optNumStr = z
  .union([z.string(), z.number(), z.null(), z.undefined()])
  .optional()
  .transform((v) => (v == null ? '' : String(v).trim()));

export const editChangeRequestSchema = z.object({
  title: z.string().trim().min(1, 'Title is required.'),
  change_type: z.string().optional().default('modification'),
  impact_schedule_days: optNumStr,
  impact_cost: optNumStr,
  description: z.string().optional().default(''),
  justification: z.string().optional().default(''),
});

export default function EditCRModal({
  show,
  onHide,
  crId,
  record,
  changeTypeOptions = [],
  onSuccess,
}) {
  const form = useForm({
    resolver: zodResolver(editChangeRequestSchema),
    defaultValues: {
      title: '',
      change_type: 'modification',
      impact_schedule_days: '',
      impact_cost: '',
      description: '',
      justification: '',
    },
    mode: 'onBlur',
  });

  const {
    reset,
    formState: { isSubmitting },
  } = form;

  const initKeyRef = useRef(null);
  useEffect(() => {
    if (!show || !record) {
      initKeyRef.current = null;
      return;
    }
    const key = `${record.id}:${record.updated_at || ''}`;
    if (initKeyRef.current === key) return;
    initKeyRef.current = key;
    reset({
      title: record.title || '',
      change_type: record.change_type || 'modification',
      impact_schedule_days:
        record.impact_schedule_days != null
          ? String(record.impact_schedule_days)
          : '',
      impact_cost: record.impact_cost != null ? String(record.impact_cost) : '',
      description: record.description || '',
      justification: record.justification || '',
    });
  }, [show, record, reset]);

  const onValidSubmit = async (data) => {
    try {
      const payload = {
        title: data.title.trim(),
        change_type: data.change_type,
        impact_schedule_days:
          data.impact_schedule_days === ''
            ? null
            : Number(data.impact_schedule_days),
        impact_cost: data.impact_cost === '' ? null : Number(data.impact_cost),
        description: data.description,
        justification: data.justification,
      };
      await scopeApi.updateCR(crId || record?.id, payload);
      showToast('Change request updated successfully.', 'success');
      onSuccess?.();
      onHide();
    } catch (err) {
      handleFormError(err, form, {
        fallback: 'Failed to update change request.',
      });
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      size="lg"
      title="Edit Change Request"
      form={form}
      onSubmit={onValidSubmit}
      submitLabel="Save Changes"
      submitting={isSubmitting}
    >
      <Row className="g-3">
        <Col md={6}>
          <RHFTextInput name="title" label="Title" required autoFocus />
        </Col>
        <Col md={6}>
          <RHFSearchableDropdown
            name="change_type"
            label="Change Type"
            options={changeTypeOptions}
            showIcon={false}
            hidePlaceholderOption
          />
        </Col>
        <Col md={6}>
          <RHFNumberInput
            name="impact_schedule_days"
            label="Impact Schedule Days"
          />
        </Col>
        <Col md={6}>
          <RHFNumberInput name="impact_cost" label="Impact Cost" />
        </Col>
        <Col md={12}>
          <RHFTextarea name="description" label="Description" rows={2} />
        </Col>
        <Col md={12}>
          <RHFTextarea name="justification" label="Justification" rows={2} />
        </Col>
      </Row>
    </CrudModal>
  );
}
