'use client';

import React, { useEffect, useRef } from 'react';
import { Row, Col } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import {
  CrudModal,
  zodResolver,
  RHFCompanyField,
  RHFTextInput,
  RHFNumberInput,
  RHFTextarea,
  subAnchor,
} from '@/core';
import { terminationPolicyApi } from '../utils/terminationPolicyApi';
import { editTerminationPolicySchema } from '../config/form.config';

export default function EditTerminationPolicyModal({
  show,
  onHide,
  record,
  onSubmit,
  submitting = false,
  guideId = 'company-termination-policy-settings/detail.edit',
}) {
  const form = useForm({
    resolver: zodResolver(editTerminationPolicySchema),
    defaultValues: {
      company: '',
      notice_period_name: '',
      notice_period_days: 30,
      description: '',
    },
  });

  const { reset } = form;
  const initializedKeyRef = useRef(null);
  const recordId = record?.id;

  useEffect(() => {
    if (!show) {
      initializedKeyRef.current = null;
      return;
    }
    if (!record) return;
    const initKey = recordId ?? '__loaded__';
    if (initializedKeyRef.current === initKey) return;
    initializedKeyRef.current = initKey;

    reset({
      company: record.company ? Number(record.company) : '',
      notice_period_name: record.notice_period_name || '',
      notice_period_days:
        record.notice_period_days !== undefined && record.notice_period_days !== null
          ? record.notice_period_days
          : 30,
      description: record.description || '',
    });
  }, [show, recordId, record, reset]);

  const handleSubmit = (values) => {
    const payload = {
      company: Number(values.company || record?.company),
      notice_period_name: values.notice_period_name.trim(),
      notice_period_days: Number(values.notice_period_days),
      description: values.description?.trim() || null,
    };

    return onSubmit?.(payload, form);
  };

  if (!record) return null;

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Edit Termination Policy"
      size="md"
      form={form}
      onSubmit={handleSubmit}
      submitting={submitting}
      submitLabel="Save Changes"
      submitIcon="solar:diskette-broken"
      guideId={guideId}
    >
      <Row className="g-3">
        {/* Immutable Company Context Banner */}
        <RHFCompanyField
          name="company"
          isEdit={true}
          record={record}
          utilsApi={terminationPolicyApi.getUtils}
        />

        {/* Notice Period Name */}
        <Col xs={12} {...subAnchor(guideId, 'field.notice_period_name')}>
          <RHFTextInput
            name="notice_period_name"
            label="Notice Period Name"
            placeholder="e.g. Standard Notice Period"
            maxLength={30}
            required
          />
        </Col>

        {/* Notice Period (Days) */}
        <Col xs={12} {...subAnchor(guideId, 'field.notice_period_days')}>
          <RHFNumberInput
            name="notice_period_days"
            label="Notice Period (Days)"
            placeholder="e.g. 30"
            min={0}
            max={365}
            required
          />
        </Col>

        {/* Description */}
        <Col xs={12} {...subAnchor(guideId, 'field.description')}>
          <RHFTextarea
            name="description"
            label="Description (Optional)"
            placeholder="Add policy conditions, terms, or guidelines..."
            rows={3}
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
