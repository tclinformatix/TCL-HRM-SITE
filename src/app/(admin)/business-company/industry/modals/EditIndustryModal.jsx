'use client';

import React, { useMemo, useEffect } from 'react';
import { Row, Col } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import {
  CrudModal,
  RHFDropdown,
  RHFTextInput,
  RHFTextarea,
  showToast,
  applyServerErrors,
  zodResolver,
} from '@/core';
import { industryApi } from '../utils/industryApi';
import { editIndustrySchema } from '../schemas/industrySchema';
import { INDUSTRY_CONFIG } from '../config/module.config';

export default function EditIndustryModal({
  show,
  onHide,
  record,
  onSubmit: parentOnSubmit,
  submitting: parentSubmitting = false,
  onSuccess,
}) {
  const queryClient = useQueryClient();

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

  const { reset, setError } = form;

  useEffect(() => {
    if (show && record) {
      reset({
        name: record.name || '',
        industry_type: record.industry_type || '',
        description: record.description || '',
      });
    }
  }, [show, record, reset]);

  const mutation = useMutation({
    mutationFn: (values) => industryApi.update(record?.id, values),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [INDUSTRY_CONFIG.queryKey] });
      const toastMsg = data?.detail || data?.message || data?.msg || 'Industry updated successfully.';
      showToast(toastMsg, 'success');
      onHide();
      onSuccess?.(data);
    },
    onError: (err) => {
      const fieldErrorsApplied = applyServerErrors(err, setError);
      if (!fieldErrorsApplied) {
        showToast(err.message || 'Failed to update industry.', 'danger');
      }
    },
  });

  const handleSubmit = (values) => {
    const payload = {
      name: values.name?.trim(),
      industry_type: values.industry_type,
      description: values.description ? values.description.trim() : '',
    };

    if (typeof parentOnSubmit === 'function') {
      parentOnSubmit(record?.id, payload);
    } else {
      mutation.mutate(payload);
    }
  };

  const isSubmitting = mutation.isPending || parentSubmitting;

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={`Edit Industry: ${record?.name || ''}`}
      titleIcon="solar:buildings-2-broken"
      size="md"
      form={form}
      onSubmit={handleSubmit}
      submitting={isSubmitting}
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
