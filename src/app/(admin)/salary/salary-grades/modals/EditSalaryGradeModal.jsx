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
  RHFTextarea,
  RHFSwitch,
} from '@/components/form/rhf';
import { salaryGradeApi } from '../utils/salaryGradeApi';
import { editSalaryGradeSchema } from '../schemas/salaryGradeSchema';
import { SALARY_GRADE_CONFIG } from '../config/module.config';
import { applyServerErrors } from '@/utils/applyServerErrors';
import { showToast } from '@/utils/toast';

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
        showToast(err.message || 'Failed to update salary grade.', 'danger');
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
      title={record ? `Edit Salary Grade: ${record.grade_name}` : 'Edit Salary Grade'}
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
            name="grade_name"
            label="Grade Name"
            placeholder="e.g. Executive Grade A"
            required
          />
        </Col>

        <Col md={6}>
          <RHFCurrencyInput
            name="min_salary"
            label="Minimum Salary"
            placeholder="0.00"
            required
          />
        </Col>

        <Col md={6}>
          <RHFCurrencyInput
            name="max_salary"
            label="Maximum Salary"
            placeholder="0.00"
            required
          />
        </Col>

        <Col md={12}>
          <RHFSwitch
            name="is_active"
            label="Active Status"
            helperText="Inactive grades will not appear in employee salary assignments"
          />
        </Col>

        <Col md={12}>
          <RHFTextarea
            name="description"
            label="Description"
            rows={3}
            placeholder="Enter grade description or notes..."
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
