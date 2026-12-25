'use client';

import React, { useMemo, useEffect } from 'react';
import { Row, Col } from 'react-bootstrap';
import { useForm } from 'react-hook-form';

import {
  CrudModal,
  RHFCompanyField,
  RHFTextInput,
  RHFCurrencyInput,
  RHFTextarea,
  RHFSwitch,
  zodResolver,
} from '@/core';
import { salaryGradeApi } from '../utils/salaryGradeApi';
import { salaryGradeSchema } from '../config/form.config';

export default function CreateSalaryGradeModal({
  show,
  onHide,
  onSubmit,
  submitting = false,
  guideId,
}) {
  const defaultValues = useMemo(
    () => ({
      company: '',
      grade_name: '',
      min_salary: '',
      max_salary: '',
      description: '',
      is_active: true,
    }),
    []
  );

  const form = useForm({
    resolver: zodResolver(salaryGradeSchema),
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
      ...values,
      company: Number(values.company),
      company_id: Number(values.company),
      min_salary: Number(values.min_salary).toFixed(2),
      max_salary: Number(values.max_salary).toFixed(2),
    };

    onSubmit?.(payload, form);
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Create Salary Grade"
      size="lg"
      form={form}
      onSubmit={handleSubmit}
      submitting={submitting}
      submitLabel="Create Salary Grade"
      guideId={guideId}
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
