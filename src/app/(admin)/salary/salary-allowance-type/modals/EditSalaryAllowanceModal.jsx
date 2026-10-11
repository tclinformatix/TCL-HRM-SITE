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
import { salaryAllowanceApi } from '../utils/salaryAllowanceApi';
import { editSalaryAllowanceSchema } from '../schemas/salaryAllowanceSchema';
import { SALARY_ALLOWANCE_CONFIG } from '../config/module.config';
import { applyServerErrors } from '@/utils/applyServerErrors';
import { showToast } from '@/utils/toast';

const CALCULATION_TYPES = [
  { value: 'FIXED', label: 'Fixed Amount' },
  { value: 'PERCENTAGE', label: 'Percentage of Base Salary' },
];

export default function EditSalaryAllowanceModal({
  show,
  onHide,
  record = null,
  onSubmit: parentOnSubmit,
  submitting: parentSubmitting = false,
  onSuccess,
}) {
  const queryClient = useQueryClient();

  const form = useForm({
    resolver: zodResolver(editSalaryAllowanceSchema),
    defaultValues: {
      allowance_name: '',
      calculation_type: 'FIXED',
      default_amount: '',
      is_taxable: true,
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
        allowance_name: record.allowance_name || '',
        calculation_type: record.calculation_type || 'FIXED',
        default_amount: record.default_amount !== undefined && record.default_amount !== null ? Number(record.default_amount) : '',
        is_taxable: record.is_taxable !== undefined ? Boolean(record.is_taxable) : true,
        is_mandatory: record.is_mandatory !== undefined ? Boolean(record.is_mandatory) : false,
        is_active: record.is_active !== undefined ? Boolean(record.is_active) : true,
        description: record.description || '',
      });
    }
  }, [show, record, reset]);

  const mutation = useMutation({
    mutationFn: (values) => salaryAllowanceApi.update(record?.id, values),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [SALARY_ALLOWANCE_CONFIG.queryKey] });
      const toastMsg = data?.detail || data?.message || data?.msg || 'Salary allowance updated successfully.';
      showToast(toastMsg, 'success');
      onHide();
      onSuccess?.(data);
    },
    onError: (err) => {
      const fieldErrorsApplied = applyServerErrors(err, setError);
      if (!fieldErrorsApplied) {
        showToast(err.message || 'Failed to update salary allowance.', 'danger');
      }
    },
  });

  const handleSubmit = (values) => {
    if (!record?.id) return;

    const payload = {
      allowance_name: values.allowance_name,
      calculation_type: values.calculation_type,
      default_amount: String(values.default_amount),
      is_taxable: Boolean(values.is_taxable),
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
      title={record ? `Edit Allowance: ${record.allowance_name}` : 'Edit Salary Allowance'}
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
