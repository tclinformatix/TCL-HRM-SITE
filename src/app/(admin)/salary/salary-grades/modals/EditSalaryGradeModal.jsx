'use client';

import React, { useEffect } from 'react';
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
import { editSalaryGradeSchema } from '../config/form.config';
import { SALARY_GRADE_CONFIG } from '../config/module.config';

export default function EditSalaryGradeModal({
  show,
  onHide,
  record = null,
  onSubmit: parentOnSubmit,
  submitting: parentSubmitting = false,
  onSuccess,
}) {
  const queryClient = useQueryClient();

  const form = useForm({
    resolver: zodResolver(editSalaryGradeSchema),
    defaultValues: {
      grade_name: '',
      min_salary: '',
      max_salary: '',
      description: '',
      is_active: true,
    },
  });

  const { reset, setError } = form;

  useEffect(() => {
    if (show && record) {
      reset({
        grade_name: record.grade_name || '',
        min_salary: record.min_salary !== undefined && record.min_salary !== null ? Number(record.min_salary) : '',
        max_salary: record.max_salary !== undefined && record.max_salary !== null ? Number(record.max_salary) : '',
        description: record.description || '',
        is_active: record.is_active !== undefined ? Boolean(record.is_active) : true,
      });
    }
  }, [show, record, reset]);

  const mutation = useMutation({
    mutationFn: (values) => salaryGradeApi.update(record?.id, values),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [SALARY_GRADE_CONFIG.queryKey] });
      const toastMsg = data?.detail || data?.message || data?.msg || 'Salary grade updated successfully.';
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
          'Failed to update salary grade.';
        showToast(errorMsg, 'danger');
      }
    },
  });

  const handleSubmit = (values) => {
    if (!record?.id) return;

    const payload = {
      grade_name: values.grade_name,
      min_salary: Number(values.min_salary).toFixed(2),
      max_salary: Number(values.max_salary).toFixed(2),
      description: values.description || '',
      is_active: Boolean(values.is_active),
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
      title={record?.grade_name ? `Edit Salary Grade: ${record.grade_name}` : 'Edit Salary Grade'}
      size="lg"
      form={form}
      onSubmit={handleSubmit}
      submitting={isSubmitting}
      submitLabel="Save Changes"
    >
      <Row className="g-3">
        {/* Read-only Company Context Banner */}
        <RHFCompanyField
          name="company"
          record={record}
          isEdit={true}
          utilsApi={salaryGradeApi.getUtils}
        />

        {/* Read-only Grade Code Info Banner */}
        {record?.grade_code && (
          <Col md={12}>
            <div className="p-2 px-3 rounded bg-light border d-flex align-items-center justify-content-between">
              <span className="text-muted fs-12">System Grade Code</span>
              <span className="font-monospace fw-semibold fs-13 text-dark">{record.grade_code}</span>
            </div>
          </Col>
        )}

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
