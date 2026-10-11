'use client';

import React, { useMemo, useEffect } from 'react';
import { Row, Col } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@/utils/zodResolver';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import CrudModal from '@/components/crud/CrudModal';
import {
  RHFTextInput,
  RHFCurrencyInput,
  RHFPercentInput,
  RHFTextarea,
  RHFSwitch,
  RHFDropdown,
} from '@/components/form/rhf';
import CompanyFilter from '@/components/ui/CompanyFilter';
import { bonusTypesApi } from '../utils/bonusTypesApi';
import { bonusTypeSchema } from '../schemas/bonusTypeSchema';
import { BONUS_TYPES_CONFIG } from '../config/module.config';
import { applyServerErrors } from '@/utils/applyServerErrors';
import { showToast } from '@/utils/toast';

const CALCULATION_TYPES = [
  { value: 'FIXED', label: 'Fixed Amount' },
  { value: 'PERCENTAGE', label: 'Percentage of Salary' },
  { value: 'PERFORMANCE', label: 'Performance Based' },
];

export default function CreateBonusTypeModal({
  show,
  onHide,
  companies = [],
  companyId,
  preselectedCompany,
  onSubmit: parentOnSubmit,
  submitting: parentSubmitting = false,
  onSuccess,
}) {
  const queryClient = useQueryClient();
  const activeCompany = companyId || preselectedCompany || (companies[0]?.id ? String(companies[0].id) : '');

  const defaultValues = useMemo(
    () => ({
      company: activeCompany || '',
      bonus_name: '',
      calculation_type: 'FIXED',
      default_amount: '',
      percentage: '',
      is_taxable: true,
      is_recurring: false,
      is_active: true,
      description: '',
    }),
    [activeCompany]
  );

  const form = useForm({
    resolver: zodResolver(bonusTypeSchema),
    defaultValues,
  });

  const { reset, setError, setValue, watch } = form;
  const currentCompany = watch('company');
  const watchedCalcType = watch('calculation_type');

  useEffect(() => {
    if (show) {
      reset(defaultValues);
    }
  }, [show, reset, defaultValues]);

  const mutation = useMutation({
    mutationFn: (values) => bonusTypesApi.create(values),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [BONUS_TYPES_CONFIG.queryKey] });
      const toastMsg = data?.detail || data?.message || data?.msg || 'Bonus type created successfully.';
      showToast(toastMsg, 'success');
      onHide();
      onSuccess?.(data);
    },
    onError: (err) => {
      const fieldErrorsApplied = applyServerErrors(err, setError);
      if (!fieldErrorsApplied) {
        showToast(err.message || 'Failed to create bonus type.', 'danger');
      }
    },
  });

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

    if (typeof parentOnSubmit === 'function') {
      parentOnSubmit(payload);
    } else {
      mutation.mutate(payload);
    }
  };

  const isSubmitting = mutation.isPending || parentSubmitting;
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
      submitting={isSubmitting}
      submitLabel="Create Bonus Type"
    >
      <Row className="g-3">
        {companies.length > 0 && (
          <Col md={12}>
            <CompanyFilter
              options={companies}
              value={currentCompany}
              onChange={(e) => setValue('company', e.target.value, { shouldValidate: true })}
              valueKey="id"
              labelKey="name"
              placeholder="Select Company"
            />
          </Col>
        )}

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
            helperText="Subject to payroll withholding"
          />
        </Col>

        <Col md={4}>
          <RHFSwitch
            name="is_recurring"
            label="Recurring Cycle"
            helperText="Disbursed on every payroll"
          />
        </Col>

        <Col md={4}>
          <RHFSwitch
            name="is_active"
            label="Active Status"
            helperText="Available for assignment"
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
