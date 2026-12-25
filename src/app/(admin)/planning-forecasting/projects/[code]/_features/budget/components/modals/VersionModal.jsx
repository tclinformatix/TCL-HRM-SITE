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
  ceilTo3Decimals,
  handleFormError,
  showToast,
  zodResolver,
} from '@/core';
import { versionApi } from '../../utils/budgetApi';

export const budgetVersionSchema = z.object({
  version_type: z.string().optional().default('revised'),
  contingency_amount: z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .optional()
    .transform((v) => (v == null ? '' : String(v).trim())),
  description: z.string().optional().default(''),
});

const EMPTY = { version_type: 'revised', contingency_amount: '', description: '' };

export default function VersionModal({
  show,
  onHide,
  budgetId,
  record = null,
  versionTypeOptions = [],
  onSuccess,
}) {
  const isEdit = Boolean(record?.id);

  const form = useForm({
    resolver: zodResolver(budgetVersionSchema),
    defaultValues: EMPTY,
    mode: 'onBlur',
  });

  const {
    reset,
    formState: { isSubmitting },
  } = form;

  const initKeyRef = useRef(null);
  useEffect(() => {
    if (!show) {
      initKeyRef.current = null;
      return;
    }
    const key = record?.id ? `edit:${record.id}:${record.updated_at || ''}` : 'create';
    if (initKeyRef.current === key) return;
    initKeyRef.current = key;
    if (record?.id) {
      reset({
        version_type: record.version_type || 'revised',
        contingency_amount:
          record.contingency_amount != null ? String(record.contingency_amount) : '',
        description: record.description || '',
      });
    } else {
      reset(EMPTY);
    }
  }, [show, record, reset]);

  const onValidSubmit = async (data) => {
    try {
      const payload = {
        budget: record?.budget || budgetId,
        version_type: data.version_type,
        description: data.description,
        contingency_amount:
          data.contingency_amount === '' ? null : ceilTo3Decimals(data.contingency_amount),
      };
      const r = isEdit
        ? await versionApi.update(record.id, payload)
        : await versionApi.create(payload);
      showToast(
        isEdit ? 'Version updated successfully.' : 'Version created.',
        'success'
      );
      onSuccess?.(r?.data || r);
      onHide();
    } catch (err) {
      handleFormError(err, form, {
        fallback: isEdit ? 'Failed to update version.' : 'Failed to create version.',
      });
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={isEdit ? 'Edit Budget Version' : 'New Budget Version'}
      form={form}
      onSubmit={onValidSubmit}
      submitLabel={isEdit ? 'Save Changes' : 'Create'}
      submitting={isSubmitting}
    >
      <div className="mb-3">
        <RHFSearchableDropdown
          name="version_type"
          label="Version Type"
          options={versionTypeOptions}
          showIcon={false}
          hidePlaceholderOption
        />
      </div>
      <Row className="g-3">
        <Col md={6}>
          <RHFNumberInput name="contingency_amount" label="Contingency" />
        </Col>
        <Col md={12}>
          <RHFTextarea name="description" label="Description" rows={2} />
        </Col>
      </Row>
    </CrudModal>
  );
}
