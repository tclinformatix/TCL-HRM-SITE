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
import { salaryDeductionApi } from '../utils/salaryDeductionApi';
import { salaryDeductionSchema } from '../schemas/salaryDeductionSchema';
import { SALARY_DEDUCTION_CONFIG } from '../config/module.config';
import { applyServerErrors } from '@/utils/applyServerErrors';
import { showToast } from '@/utils/toast';

const CATEGORY_OPTIONS = [
  { value: 'STATUTORY', label: 'Statutory Deduction' },
  { value: 'TAX', label: 'Tax' },
  { value: 'INSURANCE', label: 'Insurance' },
  { value: 'LOAN', label: 'Loan Repayment' },
  { value: 'ADVANCE', label: 'Salary Advance' },
  { value: 'VOLUNTARY', label: 'Voluntary Deduction' },
  { value: 'OTHER', label: 'Other' },
];

const CALCULATION_TYPES = [
  { value: 'FIXED', label: 'Fixed Amount' },
  { value: 'PERCENTAGE', label: 'Percentage of Gross Salary' },
];

export default function CreateSalaryDeductionModal({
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
      deduction_name: '',
      category: 'STATUTORY',
      calculation_type: 'FIXED',
      default_amount: '',
      max_deduction_amount: '',
      is_mandatory: false,
      is_active: true,
      description: '',
    }),
    [activeCompany]
  );

  const form = useForm({
    resolver: zodResolver(salaryDeductionSchema),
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
    mutationFn: (values) => salaryDeductionApi.create(values),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [SALARY_DEDUCTION_CONFIG.queryKey] });
      const toastMsg = data?.detail || data?.message || data?.msg || 'Salary deduction created successfully.';
      showToast(toastMsg, 'success');
      onHide();
      onSuccess?.(data);
    },
    onError: (err) => {
      const fieldErrorsApplied = applyServerErrors(err, setError);
      if (!fieldErrorsApplied) {
        showToast(err.message || 'Failed to create salary deduction.', 'danger');
      }
    },
  });

  const handleSubmit = (values) => {
    const payload = {
      ...values,
      company: Number(values.company),
      company_id: Number(values.company),
      default_amount: String(values.default_amount),
      max_deduction_amount:
        values.max_deduction_amount !== '' && values.max_deduction_amount !== null && values.max_deduction_amount !== undefined
          ? String(values.max_deduction_amount)
          : null,
    };

    if (typeof parentOnSubmit === 'function') {
      parentOnSubmit(payload);
    } else {
      mutation.mutate(payload);
    }
  };

  const isSubmitting = mutation.isPending || parentSubmitting;
  const isPercentage = watchedCalcType === 'PERCENTAGE';

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Create Salary Deduction Type"
      size="lg"
      form={form}
      onSubmit={handleSubmit}
      submitting={isSubmitting}
      submitLabel="Create Deduction"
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
              label="Default Amount"
              placeholder="0.00"
              required
            />
          )}
        </Col>

        <Col md={6}>
          <RHFCurrencyInput
            name="max_deduction_amount"
            label="Maximum Deduction Cap"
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
