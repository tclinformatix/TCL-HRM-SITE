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
import { salaryAllowanceApi } from '../utils/salaryAllowanceApi';
import { salaryAllowanceSchema } from '../schemas/salaryAllowanceSchema';
import { SALARY_ALLOWANCE_CONFIG } from '../config/module.config';
import { applyServerErrors } from '@/utils/applyServerErrors';
import { showToast } from '@/utils/toast';

const CALCULATION_TYPES = [
  { value: 'FIXED', label: 'Fixed Amount' },
  { value: 'PERCENTAGE', label: 'Percentage of Base Salary' },
];

export default function CreateSalaryAllowanceModal({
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
      allowance_name: '',
      calculation_type: 'FIXED',
      default_amount: '',
      is_taxable: true,
      is_mandatory: false,
      is_active: true,
      description: '',
    }),
    [activeCompany]
  );

  const form = useForm({
    resolver: zodResolver(salaryAllowanceSchema),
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
    mutationFn: (values) => salaryAllowanceApi.create(values),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [SALARY_ALLOWANCE_CONFIG.queryKey] });
      const toastMsg = data?.detail || data?.message || data?.msg || 'Salary allowance created successfully.';
      showToast(toastMsg, 'success');
      onHide();
      onSuccess?.(data);
    },
    onError: (err) => {
      const fieldErrorsApplied = applyServerErrors(err, setError);
      if (!fieldErrorsApplied) {
        showToast(err.message || 'Failed to create salary allowance.', 'danger');
      }
    },
  });

  const handleSubmit = (values) => {
    const payload = {
      ...values,
      company: Number(values.company),
      company_id: Number(values.company),
      default_amount: String(values.default_amount),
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
      title="Create Salary Allowance Type"
      size="lg"
      form={form}
      onSubmit={handleSubmit}
      submitting={isSubmitting}
      submitLabel="Create Allowance"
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
              label="Default Amount"
              placeholder="0.00"
              required
            />
          )}
        </Col>

        <Col md={4}>
          <RHFSwitch
            name="is_taxable"
            label="Taxable Allowance"
            helperText="Subject to income tax"
          />
        </Col>

        <Col md={4}>
          <RHFSwitch
            name="is_mandatory"
            label="Mandatory"
            helperText="Applies to all employees"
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
            label="Description & Guidelines"
            rows={3}
            placeholder="Enter allowance description or policy notes..."
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
