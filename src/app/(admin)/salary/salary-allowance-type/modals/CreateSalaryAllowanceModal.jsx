'use client';

import React, { useEffect } from 'react';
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
import { salaryAllowanceApi } from '../utils/salaryAllowanceApi';
import { salaryAllowanceSchema } from '../config/form.config';

const CALCULATION_TYPES = [
  { value: 'FIXED', label: 'Fixed Amount' },
  { value: 'PERCENTAGE', label: 'Percentage of Base Salary' },
];

export default function CreateSalaryAllowanceModal({
  show,
  onHide,
  onSubmit,
  submitting = false,
  guideId,
}) {
  const form = useForm({
    resolver: zodResolver(salaryAllowanceSchema),
    defaultValues: {
      company: '',
      allowance_name: '',
      calculation_type: 'FIXED',
      default_amount: '',
      is_taxable: true,
      is_mandatory: false,
      is_active: true,
      description: '',
    },
  });

  const { reset, watch } = form;
  const watchedCalcType = watch('calculation_type');

  useEffect(() => {
    if (show) {
      reset({
        company: '',
        allowance_name: '',
        calculation_type: 'FIXED',
        default_amount: '',
        is_taxable: true,
        is_mandatory: false,
        is_active: true,
        description: '',
      });
    }
  }, [show, reset]);

  const handleSubmit = (values) => {
    const payload = {
      ...values,
      company: Number(values.company),
      company_id: Number(values.company),
      default_amount: String(values.default_amount),
    };

    onSubmit?.(payload, form);
  };

  const isPercentage = watchedCalcType === 'PERCENTAGE';

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Create Salary Allowance Type"
      size="lg"
      form={form}
      onSubmit={handleSubmit}
      submitting={submitting}
      submitLabel="Create Allowance"
      guideId={guideId}
    >
      <Row className="g-3">
        {/* Company Field (autonomously solved via RHFCompanyField) */}
        <RHFCompanyField
          name="company"
          label="Company"
          utilsApi={salaryAllowanceApi.getUtils}
          required
        />

        <Col md={12}>
          <RHFTextInput
            name="allowance_name"
            label="Allowance Name"
            placeholder="e.g. Medical Allowance, House Rent"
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
              placeholder="e.g. 15.00"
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

        <Col md={4}>
          <RHFSwitch
            name="is_taxable"
            label="Taxable Allowance"
            description="Subject to income tax"
          />
        </Col>

        <Col md={4}>
          <RHFSwitch
            name="is_mandatory"
            label="Mandatory"
            description="Applies to all employees"
          />
        </Col>

        <Col md={4}>
          <RHFSwitch
            name="is_active"
            label="Active Status"
            description="Available for assignment"
          />
        </Col>

        <Col md={12}>
          <RHFTextarea
            name="description"
            label="Description & Guidelines"
            rows={3}
            placeholder="Enter allowance description or policy notes..."
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
