'use client';

import React, { useMemo, useEffect } from 'react';
import { Row, Col } from 'react-bootstrap';
import { useForm } from 'react-hook-form';

import {
  CrudModal,
  RHFCompanyField,
  RHFDropdown,
  RHFTextInput,
  RHFCurrencyInput,
  RHFPercentInput,
  RHFTextarea,
  RHFSwitch,
  zodResolver,
} from '@/core';
import { salaryDeductionApi } from '../utils/salaryDeductionApi';
import {
  salaryDeductionSchema,
  CATEGORY_OPTIONS,
  CALCULATION_TYPES,
} from '../config/form.config';

export default function CreateSalaryDeductionModal({
  show,
  onHide,
  onSubmit,
  submitting = false,
}) {
  const defaultValues = useMemo(
    () => ({
      company: '',
      deduction_name: '',
      category: 'STATUTORY',
      calculation_type: 'FIXED',
      default_amount: '',
      max_deduction_amount: '',
      is_mandatory: false,
      is_active: true,
      description: '',
    }),
    []
  );

  const form = useForm({
    resolver: zodResolver(salaryDeductionSchema),
    defaultValues,
  });

  const { reset, watch } = form;
  const watchedCalcType = watch('calculation_type');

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
      default_amount: String(values.default_amount),
      max_deduction_amount:
        values.max_deduction_amount !== '' &&
        values.max_deduction_amount !== null &&
        values.max_deduction_amount !== undefined
          ? String(values.max_deduction_amount)
          : null,
    };

    onSubmit?.(payload);
  };

  const isPercentage = watchedCalcType === 'PERCENTAGE';

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Create Salary Deduction Type"
      titleIcon="solar:card-recive-broken"
      size="lg"
      form={form}
      onSubmit={handleSubmit}
      submitting={submitting}
      submitLabel="Create Deduction"
    >
      <Row className="g-3">
        {/* Company Dropdown (autonomously handled via RHFCompanyField) */}
        <RHFCompanyField
          name="company"
          label="Company"
          utilsApi={salaryDeductionApi.getUtils}
          required
        />

        <Col md={12}>
          <RHFTextInput
            name="deduction_name"
            label="Deduction Name"
            placeholder="e.g. Provident Fund, Health Insurance"
            required
          />
        </Col>

        <Col md={6}>
          <RHFDropdown
            name="category"
            label="Category"
            options={CATEGORY_OPTIONS}
            required
          />
        </Col>

        <Col md={6}>
          <RHFDropdown
            name="calculation_type"
            label="Calculation Type"
            options={CALCULATION_TYPES}
            required
          />
        </Col>

        <Col md={6}>
          {isPercentage ? (
            <RHFPercentInput
              name="default_amount"
              label="Default Percentage"
              placeholder="e.g. 5.00"
              required
            />
          ) : (
            <RHFCurrencyInput
              name="default_amount"
              label="Default Amount (৳)"
              placeholder="0.00"
              required
            />
          )}
        </Col>

        <Col md={6}>
          <RHFCurrencyInput
            name="max_deduction_amount"
            label="Maximum Deduction Cap (৳)"
            placeholder="Optional cap limit"
            helperText="Maximum allowed deduction per month (optional)"
          />
        </Col>

        <Col md={6}>
          <RHFSwitch
            name="is_mandatory"
            label="Mandatory"
            helperText="Applies to all employees"
          />
        </Col>

        <Col md={6}>
          <RHFSwitch
            name="is_active"
            label="Active Status"
            helperText="Available for assignment"
          />
        </Col>

        <Col md={12}>
          <RHFTextarea
            name="description"
            label="Description & Policy Guidelines"
            rows={3}
            placeholder="Enter deduction description or guidelines..."
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
