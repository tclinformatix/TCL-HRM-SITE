'use client';

import React, { useEffect } from 'react';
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
import { salaryDeductionApi } from '../utils/salaryDeductionApi';
import { editSalaryDeductionSchema } from '../schemas/salaryDeductionSchema';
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

export default function EditSalaryDeductionModal({
  show,
  onHide,
  record = null,
  onSubmit: parentOnSubmit,
  submitting: parentSubmitting = false,
  onSuccess,
}) {
  const queryClient = useQueryClient();

  const form = useForm({
    resolver: zodResolver(editSalaryDeductionSchema),
    defaultValues: {
      deduction_name: '',
      category: 'STATUTORY',
      calculation_type: 'FIXED',
      default_amount: '',
      max_deduction_amount: '',
      is_mandatory: false,
      is_active: true,
      description: '',
    },
  });

  const { reset, setError, watch } = form;
  const watchedCalcType = watch('calculation_type');

  useEffect(() => {
    if (show && record) {
      reset({
        deduction_name: record.deduction_name || '',
        category: record.category || 'STATUTORY',
        calculation_type: record.calculation_type || 'FIXED',
        default_amount: record.default_amount !== undefined && record.default_amount !== null ? Number(record.default_amount) : '',
        max_deduction_amount: record.max_deduction_amount !== undefined && record.max_deduction_amount !== null && record.max_deduction_amount !== '' ? Number(record.max_deduction_amount) : '',
        is_mandatory: record.is_mandatory !== undefined ? Boolean(record.is_mandatory) : false,
        is_active: record.is_active !== undefined ? Boolean(record.is_active) : true,
        description: record.description || '',
      });
    }
  }, [show, record, reset]);

  const mutation = useMutation({
    mutationFn: (values) => salaryDeductionApi.update(record?.id, values),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [SALARY_DEDUCTION_CONFIG.queryKey] });
      const toastMsg = data?.detail || data?.message || data?.msg || 'Salary deduction updated successfully.';
      showToast(toastMsg, 'success');
      onHide();
      onSuccess?.(data);
    },
    onError: (err) => {
      const fieldErrorsApplied = applyServerErrors(err, setError);
      if (!fieldErrorsApplied) {
        showToast(err.message || 'Failed to update salary deduction.', 'danger');
      }
    },
  });

  const handleSubmit = (values) => {
    if (!record?.id) return;

    const payload = {
      deduction_name: values.deduction_name,
      category: values.category,
      calculation_type: values.calculation_type,
      default_amount: String(values.default_amount),
      max_deduction_amount:
        values.max_deduction_amount !== '' && values.max_deduction_amount !== null && values.max_deduction_amount !== undefined
          ? String(values.max_deduction_amount)
          : null,
      is_mandatory: Boolean(values.is_mandatory),
      is_active: Boolean(values.is_active),
      description: values.description || '',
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
      title={record ? `Edit Deduction: ${record.deduction_name}` : 'Edit Salary Deduction'}
      size="lg"
      form={form}
      onSubmit={handleSubmit}
      submitting={isSubmitting}
      submitLabel="Save Changes"
    >
      <Row className="g-3">
        {record?.company_details?.name && (
          <Col md={12}>
            <div className="bg-light p-2 px-3 rounded border fs-12 text-muted">
              Company:{' '}
              <span className="fw-semibold text-dark">
                {record.company_details.name}
              </span>
            </div>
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
