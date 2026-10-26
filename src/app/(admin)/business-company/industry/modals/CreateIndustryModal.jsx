'use client';

import React, { useMemo, useEffect } from 'react';
import { Row, Col } from 'react-bootstrap';
import { useForm } from 'react-hook-form';

import {
  CrudModal,
  RHFDropdown,
  RHFTextInput,
  RHFTextarea,
  zodResolver,
} from '@/core';
import { guideAnchor } from '@/guidance/anchor';
import { industryApi } from '../utils/industryApi';
import { industrySchema } from '../config/form.config';

export default function CreateIndustryModal({
  show,
  onHide,
  onSubmit,
  submitting = false,
}) {
  const defaultValues = useMemo(
    () => ({
      name: '',
      industry_type: '',
      description: '',
    }),
    []
  );

  const form = useForm({
    resolver: zodResolver(industrySchema),
    defaultValues,
  });

  const { reset } = form;

  useEffect(() => {
    if (show) {
      reset(defaultValues);
    }
  }, [show, reset, defaultValues]);

  const handleSubmit = (values) => {
    const payload = {
      name: values.name?.trim(),
      industry_type: values.industry_type,
      description: values.description ? values.description.trim() : '',
    };

    onSubmit?.(payload);
  };

  return (
    <CrudModal
      guideId="industry.create"
      show={show}
      onHide={onHide}
      title="Create Industry"
      titleIcon="solar:buildings-2-broken"
      size="md"
      form={form}
      onSubmit={handleSubmit}
      submitting={submitting}
      submitLabel="Create Industry"
    >
      <Row className="g-3">
        <Col md={12} {...guideAnchor('industry.create.field.name')}>
          <RHFTextInput
            name="name"
            label="Industry Name"
            placeholder="e.g. Information Technology, Textile"
            required
          />
        </Col>

        <Col md={12} {...guideAnchor('industry.create.field.industry_type')}>
          <RHFDropdown
            name="industry_type"
            type="industry_type"
            utilsApi={industryApi.getUtils}
            label="Industry Type"
            placeholder="Select Industry Type"
            required
          />
        </Col>

        <Col md={12} {...guideAnchor('industry.create.field.description')}>
          <RHFTextarea
            name="description"
            label="Description"
            rows={3}
            placeholder="Enter industry description (optional)..."
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
