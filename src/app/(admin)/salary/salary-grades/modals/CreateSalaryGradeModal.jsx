'use client';

import React, { useMemo, useEffect } from 'react';
import { Row, Col } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import {
  CrudModal,
  RHFCompanyField,
  RHFTextInput,
  RHFCurrencyInput,
  RHFTextarea,
  RHFSwitch,
  showToast,
  zodResolver,
  applyServerErrors,
} from '@/core';
import { salaryGradeApi } from '../utils/salaryGradeApi';
import { salaryGradeSchema } from '../config/form.config';
import { SALARY_GRADE_CONFIG } from '../config/module.config';

export default function CreateSalaryGradeModal({
  show,
  onHide,
  companyId,
  onSubmit: parentOnSubmit,
  submitting: parentSubmitting = false,
  onSuccess,
}) {
  const queryClient = useQueryClient();

  const defaultValues = useMemo(
    () => ({
      company: companyId ? String(companyId) : '',
      grade_name: '',
      min_salary: '',
      max_salary: '',
      description: '',
      is_active: true,
    }),
    [companyId]
  );

  const form = useForm({
    resolver: zodResolver(salaryGradeSchema),
    defaultValues,
  });

  const { reset, setError } = form;

  useEffect(() => {
    if (show) {
      reset(defaultValues);
    }
  }, [show, reset, defaultValues]);

  const mutation = useMutation({
    mutationFn: (values) => salaryGradeApi.create(values),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [SALARY_GRADE_CONFIG.queryKey] });
      const toastMsg = data?.detail || data?.message || data?.msg || 'Salary grade created successfully.';
      showToast(toastMsg, 'success');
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
          'Failed to create salary grade.';
        showToast(errorMsg, 'danger');
      }
    },
  });

  const handleSubmit = (values) => {
    const payload = {
      ...values,
      company: Number(values.company),
      company_id: Number(values.company),
      min_salary: Number(values.min_salary).toFixed(2),
      max_salary: Number(values.max_salary).toFixed(2),
    };

    if (typeof parentOnSubmit === 'function') {
      parentOnSubmit(payload);
    } else {
      mutation.mutate(payload);
    }
  };

  const isSubmitting = mutation.isPending || parentSubmitting;

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Create Salary Grade"
      size="lg"
      form={form}
      onSubmit={handleSubmit}
      submitting={isSubmitting}
      submitLabel="Create Salary Grade"
    >
      <Row className="g-3">
        {/* Company Field (autonomously handled via RHFCompanyField) */}
        <RHFCompanyField
          name="company"
          label="Company"
          utilsApi={salaryGradeApi.getUtils}
          required
        />

        {/* Grade Name */}
        <Col md={12}>
          <RHFTextInput
            name="grade_name"
            label="Grade Name"
            placeholder="e.g. Senior Executive Grade, Level 5"
            required
          />
        </Col>

        {/* Minimum Salary */}
        <Col md={6}>
          <RHFCurrencyInput
            name="min_salary"
            label="Minimum Salary (৳)"
            placeholder="e.g. 50000"
            required
          />
        </Col>

        {/* Maximum Salary */}
        <Col md={6}>
          <RHFCurrencyInput
            name="max_salary"
            label="Maximum Salary (৳)"
            placeholder="e.g. 80000"
            required
          />
        </Col>

        {/* Description */}
        <Col md={12}>
          <RHFTextarea
            name="description"
            label="Description / Purpose"
            placeholder="Provide context or eligibility criteria for this salary grade..."
            rows={3}
            maxLength={500}
          />
        </Col>

        {/* Status Switch */}
        <Col md={12}>
          <RHFSwitch
            name="is_active"
            label="Active Grade"
            description="Inactive grades will be hidden from employee salary assignments"
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
