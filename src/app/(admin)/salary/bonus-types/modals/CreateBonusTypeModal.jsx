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
import { bonusTypesApi } from '../utils/bonusTypesApi';
import { bonusTypeSchema, CALCULATION_TYPES } from '../config/form.config';

export default function CreateBonusTypeModal({
  show,
  onHide,
  onSubmit,
  submitting = false,
  guideId,
}) {
  const defaultValues = useMemo(
    () => ({
      company: '',
      bonus_name: '',
      calculation_type: 'FIXED',
      default_amount: '',
      percentage: '',
      is_taxable: true,
      is_recurring: false,
      is_active: true,
      description: '',
    }),
    []
  );

  const form = useForm({
    resolver: zodResolver(bonusTypeSchema),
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
    const calcType = values.calculation_type || 'FIXED';
    const payload = {
      company: Number(values.company),
      company_id: Number(values.company),
      bonus_name: values.bonus_name?.trim(),
      calculation_type: calcType,
      default_amount:
        calcType === 'FIXED'
          ? values.default_amount !== '' && values.default_amount !== null && values.default_amount !== undefined
            ? String(values.default_amount)
            : '0.00'
          : calcType === 'PERFORMANCE' && values.default_amount !== '' && values.default_amount !== null && values.default_amount !== undefined
          ? String(values.default_amount)
          : null,
      percentage:
        calcType === 'PERCENTAGE'
          ? values.percentage !== '' && values.percentage !== null && values.percentage !== undefined
            ? String(values.percentage)
            : null
          : null,
      is_taxable: Boolean(values.is_taxable),
      is_recurring: Boolean(values.is_recurring),
      is_active: Boolean(values.is_active),
      description: values.description ? values.description.trim() : '',
    };

    onSubmit?.(payload, form);
  };

  const isFixed = watchedCalcType === 'FIXED';
  const isPercentage = watchedCalcType === 'PERCENTAGE';
  const isPerformance = watchedCalcType === 'PERFORMANCE';

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Create Bonus Type"
      size="lg"
      form={form}
      onSubmit={handleSubmit}
      submitting={submitting}
      submitLabel="Create Bonus Type"
      guideId={guideId}
    >
      <Row className="g-3">
        {/* Company Dropdown (autonomously loaded via RHFCompanyField) */}
        <RHFCompanyField
          name="company"
          label="Company"
          utilsApi={bonusTypesApi.getUtils}
          required
        />

        <Col md={12}>
          <RHFTextInput
            name="bonus_name"
            label="Bonus Name"
            placeholder="e.g. Festival Bonus, Annual Performance Incentive"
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
          {isFixed && (
            <RHFCurrencyInput
              name="default_amount"
              label="Default Amount"
              placeholder="0.00"
              required
            />
          )}

          {isPercentage && (
            <RHFPercentInput
              name="percentage"
              label="Percentage Rate (% of Salary)"
              placeholder="e.g. 50.00"
              required
            />
          )}

          {isPerformance && (
            <RHFCurrencyInput
              name="default_amount"
              label="Baseline Amount (Optional)"
              placeholder="0.00"
              helperText="Optional initial baseline or threshold"
            />
          )}
        </Col>

        <Col md={4}>
          <RHFSwitch
            name="is_taxable"
            label="Taxable Benefit"
            description="Subject to payroll withholding"
          />
        </Col>

        <Col md={4}>
          <RHFSwitch
            name="is_recurring"
            label="Recurring Cycle"
            description="Disbursed on every payroll"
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
            label="Description & Eligibility Guidelines"
            rows={3}
            placeholder="Enter bonus guidelines, criteria, or policy notes..."
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
