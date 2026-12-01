'use client';

import React, { useEffect } from 'react';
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
import { resignationPolicyApi } from '../utils/resignationPolicyApi';
import { resignationPolicySchema } from '../config/form.config';

const INITIAL_VALUES = {
  company: '',
  notice_period_name: '',
  notice_period_days: 30,
  description: '',
};

export default function CreateResignationPolicyModal({
  show,
  onHide,
  onSubmit,
  submitting = false,
  guideId = 'company-resignation-policy-settings.create',
}) {
  const form = useForm({
    resolver: zodResolver(resignationPolicySchema),
    defaultValues: INITIAL_VALUES,
  });

  const { reset } = form;

  useEffect(() => {
    if (show) {
      reset(INITIAL_VALUES);
    }
  }, [show, reset]);

  const handleSubmit = (values) => {
    const payload = {
      company: Number(values.company),
      notice_period_name: values.notice_period_name.trim(),
      notice_period_days: Number(values.notice_period_days),
      description: values.description?.trim() || null,
    };

    return onSubmit?.(payload, form);
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Create Resignation Policy"
      size="md"
      form={form}
      onSubmit={handleSubmit}
      submitting={submitting}
      submitLabel="Create Policy"
      submitIcon="solar:add-circle-broken"
      guideId={guideId}
    >
      <Row className="g-3">
        {/* Company Selector (autonomously handled via RHFCompanyField) */}
        <RHFCompanyField
          name="company"
          utilsApi={resignationPolicyApi.getUtils}
          required
          {...subAnchor(guideId, 'field.company')}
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
