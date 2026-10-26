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
import { industryApi } from '../utils/industryApi';
import { editIndustrySchema } from '../config/form.config';

export default function EditIndustryModal({
  show,
  onHide,
  record = null,
  onSubmit,
  submitting = false,
}) {
  const defaultValues = useMemo(
    () => ({
      name: record?.name || '',
      industry_type: record?.industry_type || '',
      description: record?.description || '',
    }),
    [record]
  );

  const form = useForm({
    resolver: zodResolver(editIndustrySchema),
    defaultValues,
  });

  const { reset } = form;

  useEffect(() => {
    if (show && record) {
      reset({
        name: record.name || '',
        industry_type: record.industry_type || '',
        description: record.description || '',
      });
    }
  }, [show, record, reset]);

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
      show={show}
      onHide={onHide}
      title={`Edit Industry: ${record?.name || ''}`}
      titleIcon="solar:buildings-2-broken"
      size="md"
      form={form}
      onSubmit={handleSubmit}
      submitting={submitting}
      submitLabel="Save Changes"
    >
      <Row className="g-3">
        <Col md={12}>
          <RHFTextInput
            name="name"
            label="Industry Name"
            placeholder="e.g. Information Technology, Textile"
            required
          />
        </Col>

        <Col md={12}>
          <RHFDropdown
            name="industry_type"
            type="industry_type"
            utilsApi={industryApi.getUtils}
            label="Industry Type"
            placeholder="Select Industry Type"
            required
          />
        </Col>

        <Col md={12}>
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
