'use client';

import React, { useMemo, useEffect } from 'react';
import { Row, Col } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import {
  CrudModal,
  zodResolver,
  applyServerErrors,
  RHFCompanyField,
  RHFTextInput,
  RHFNumberInput,
  RHFTextarea,
  showToast,
} from '@/core';
import { terminationPolicyApi } from '../utils/terminationPolicyApi';
import { terminationPolicySchema } from '../config/form.config';
import { TERMINATION_POLICY_CONFIG } from '../config/module.config';

export default function CreateTerminationPolicyModal({
  show,
  onHide,
  onSubmit: parentOnSubmit,
  companyId,
  submitting: parentSubmitting = false,
  onSuccess,
}) {
  const queryClient = useQueryClient();
  const activeCompany = companyId;

  const defaultValues = useMemo(
    () => ({
      company: activeCompany ? Number(activeCompany) : '',
      notice_period_name: '',
      notice_period_days: 30,
      description: '',
    }),
    [activeCompany]
  );

  const form = useForm({
    resolver: zodResolver(terminationPolicySchema),
    defaultValues,
  });

  const { reset, setError } = form;

  useEffect(() => {
    if (show) {
      reset(defaultValues);
    }
  }, [show, reset, defaultValues]);

  const mutation = useMutation({
    mutationFn: (payload) => terminationPolicyApi.create(payload),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [TERMINATION_POLICY_CONFIG.queryKey] });
      showToast('Termination policy created successfully.', 'success');
      onHide();
      onSuccess?.(data);
    },
    onError: (err) => {
      const fieldErrorsApplied = applyServerErrors(err, setError);
      if (!fieldErrorsApplied) {
        const errorMsg =
          err?.response?.data?.detail ||
          err?.response?.data?.message ||
          err?.response?.data?.msg ||
          err?.message ||
          'Failed to create termination policy.';
        showToast(errorMsg, 'danger');
      }
    },
  });

  const handleSubmit = async (values) => {
    const payload = {
      company: Number(values.company || activeCompany),
      notice_period_name: values.notice_period_name.trim(),
      notice_period_days: Number(values.notice_period_days),
      description: values.description?.trim() || null,
    };

    if (typeof parentOnSubmit === 'function') {
      try {
        await parentOnSubmit(payload);
      } catch (err) {
        const fieldErrorsApplied = applyServerErrors(err, setError);
        if (!fieldErrorsApplied) {
          const errorMsg =
            err?.response?.data?.detail ||
            err?.response?.data?.message ||
            err?.response?.data?.msg ||
            err?.message ||
            'Failed to create termination policy.';
          showToast(errorMsg, 'danger');
        }
      }
    } else {
      mutation.mutate(payload);
    }
  };

  const isSubmitting = mutation.isPending || parentSubmitting;

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Create Termination Policy"
      size="md"
      form={form}
      onSubmit={handleSubmit}
      submitting={isSubmitting}
      submitLabel="Create Policy"
      submitIcon="solar:add-circle-broken"
    >
      <Row className="g-3">
        {/* Company Selector */}
        <RHFCompanyField
          name="company"
          required
        />

        {/* Notice Period Name */}
        <Col xs={12}>
          <RHFTextInput
            name="notice_period_name"
            label="Notice Period Name"
            placeholder="e.g. Standard Notice Period"
            required
          />
        </Col>

        {/* Notice Period (Days) */}
        <Col xs={12}>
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
        <Col xs={12}>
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

