'use client';

import React, { useMemo, useEffect } from 'react';
import { Row, Col, Badge, Form } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@/utils/zodResolver';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import CrudModal from '@/components/crud/CrudModal';
import {
  RHFDropdown,
  RHFTextInput,
  RHFNumberInput,
  RHFCurrencyInput,
  RHFTextarea,
  RHFDatePicker,
} from '@/components/form/rhf';
import CompanyFilter from '@/components/ui/CompanyFilter';
import { terminationApi } from '../utils/terminationApi';
import { terminationSchema } from '../schemas/terminationSchema';
import { TERMINATION_CONFIG } from '../config/module.config';
import { applyServerErrors } from '@/utils/applyServerErrors';
import { showToast } from '@/utils/toast';

const MUTUAL_TYPES = ['mutual_agreement', 'early_retirement', 'voluntary_redundancy'];

export default function CreateTerminationModal({
  show,
  onHide,
  onSubmit: parentOnSubmit,
  companies = [],
  companyId,
  preselectedCompany,
  submitting: parentSubmitting = false,
  onSuccess,
}) {
  const queryClient = useQueryClient();
  const activeCompany = companyId || preselectedCompany;

  const defaultValues = useMemo(
    () => ({
      employee: '',
      termination_type: 'termination_by_company',
      termination_reason: 'performance_issues',
      reason_details: '',
      initiated_by: 'hr_department',
      notice_period_type: '',
      actual_notice_period_days: 30,
      notice_period_start_date: new Date().toISOString().split('T')[0],
      payment_in_lieu_amount: '',
      settlement_amount: '',
      employee_agreement: false,
      employee_comments: '',
      termination_letter: null,
      supporting_documents: null,
    }),
    []
  );

  const form = useForm({
    resolver: zodResolver(terminationSchema),
    defaultValues,
  });

  const { watch, setValue, register, reset, setError } = form;
  const watchedType = watch('termination_type');
  const watchedReason = watch('termination_reason');
  const watchedStartDate = watch('notice_period_start_date');
  const watchedDays = watch('actual_notice_period_days');

  // Reset form when modal opens
  useEffect(() => {
    if (show) {
      reset(defaultValues);
    }
  }, [show, reset, defaultValues]);

  // Dynamic conditions
  const isOtherReason = String(watchedReason || '').toLowerCase() === 'other';
  const isMutualType =
    MUTUAL_TYPES.includes(watchedType) || String(watchedType || '').toLowerCase().includes('mutual');

  // Calculated Last Working Day
  const calculatedLastWorkingDay = useMemo(() => {
    if (!watchedStartDate) return null;
    const days = Number(watchedDays) || 0;
    const start = new Date(watchedStartDate);
    if (isNaN(start.getTime())) return null;
    start.setDate(start.getDate() + days);
    return start.toISOString().split('T')[0];
  }, [watchedStartDate, watchedDays]);

  // Mutation
  const mutation = useMutation({
    mutationFn: (formData) => terminationApi.create(formData),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [TERMINATION_CONFIG.queryKey] });
      showToast('Termination record created successfully.', 'success');
      onHide();
      onSuccess?.(data);
    },
    onError: (err) => {
      const fieldErrorsApplied = applyServerErrors(err, setError);
      if (!fieldErrorsApplied) {
        showToast(err.message || 'Failed to create termination record.', 'danger');
      }
    },
  });

  const handleSubmit = (values) => {
    const data = new FormData();
    data.append('employee', values.employee);
    data.append('termination_type', values.termination_type);
    data.append('termination_reason', values.termination_reason);
    data.append('initiated_by', values.initiated_by);
    data.append('notice_period_type', values.notice_period_type);

    if (values.actual_notice_period_days !== '') {
      data.append('actual_notice_period_days', values.actual_notice_period_days);
      data.append('standard_notice_period_days', values.actual_notice_period_days);
    }
    if (values.notice_period_start_date) {
      data.append('notice_period_start_date', values.notice_period_start_date);
    }
    if (calculatedLastWorkingDay) {
      data.append('last_working_day', calculatedLastWorkingDay);
    }
    if (values.payment_in_lieu_amount !== '' && values.payment_in_lieu_amount !== null && values.payment_in_lieu_amount !== undefined) {
      data.append('payment_in_lieu_amount', values.payment_in_lieu_amount);
    }
    if (isMutualType && values.settlement_amount !== '' && values.settlement_amount !== null && values.settlement_amount !== undefined) {
      data.append('settlement_amount', values.settlement_amount);
    }
    data.append('employee_agreement', values.employee_agreement ? 'true' : 'false');

    if (values.reason_details?.trim()) {
      data.append('reason_details', values.reason_details.trim());
    }
    if (values.employee_comments?.trim()) {
      data.append('employee_comments', values.employee_comments.trim());
    }
    if (values.termination_letter) {
      data.append('termination_letter', values.termination_letter);
    }
    if (values.supporting_documents) {
      data.append('supporting_documents', values.supporting_documents);
    }

    if (typeof parentOnSubmit === 'function') {
      parentOnSubmit(data);
    } else {
      mutation.mutate(data);
    }
  };

  const isSubmitting = mutation.isPending || parentSubmitting;

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Create Termination Record"
      size="lg"
      form={form}
      onSubmit={handleSubmit}
      submitting={isSubmitting}
      submitLabel="Create Termination"
    >
      <Row className="g-3">
        {/* Company Context Display */}
        {companies.length > 0 && activeCompany && (
          <Col md={12}>
            <CompanyFilter
              options={companies}
              value={activeCompany}
              onChange={() => {}}
              valueKey="id"
              labelKey="name"
              disabled
            />
          </Col>
        )}

        {/* Employee Dropdown */}
        <Col md={12}>
          <RHFDropdown
            name="employee"
            type="employee"
            utilsApi={terminationApi.getUtils}
            companyId={activeCompany}
            placeholder="Search & Select Employee by Name or ID..."
            required
          />
        </Col>

        {/* Termination Type */}
        <Col md={6}>
          <RHFDropdown
            name="termination_type"
            type="termination_type"
            utilsApi={terminationApi.getUtils}
            required
          />
        </Col>

        {/* Termination Reason */}
        <Col md={6}>
          <RHFDropdown
            name="termination_reason"
            type="termination_reason"
            utilsApi={terminationApi.getUtils}
            required
          />
        </Col>

        {/* Initiated By */}
        <Col md={6}>
          <RHFDropdown
            name="initiated_by"
            type="initiated_by"
            utilsApi={terminationApi.getUtils}
            required
          />
        </Col>

        {/* Notice Period Policy */}
        <Col md={6}>
          <RHFDropdown
            name="notice_period_type"
            type="termination_policy"
            utilsApi={terminationApi.getUtils}
            companyId={activeCompany}
            isClearable={false}
            required
            onValueChange={(val, opt) => {
              if (opt?.raw?.notice_period_days !== undefined) {
                setValue('actual_notice_period_days', opt.raw.notice_period_days);
              }
            }}
          />
        </Col>

        {/* Reason Details (when Other) */}
        {isOtherReason && (
          <Col md={12}>
            <RHFTextInput
              name="reason_details"
              label="Reason Details"
              placeholder="Please specify detailed reason for termination..."
              required
            />
          </Col>
        )}

        {/* Notice Start Date */}
        <Col md={6}>
          <RHFDatePicker
            name="notice_period_start_date"
            label="Notice Start Date"
            required
          />
        </Col>

        {/* Actual Notice Period Days */}
        <Col md={6}>
          <RHFNumberInput
            name="actual_notice_period_days"
            label="Notice Period (Days)"
            min={0}
            max={365}
            required
          />
        </Col>

        {/* Calculated Last Working Day Display */}
        {calculatedLastWorkingDay && (
          <Col md={12}>
            <div className="p-2 rounded bg-light border d-flex align-items-center justify-content-between">
              <span className="fs-13 fw-medium text-muted">
                Calculated Last Working Day:
              </span>
              <Badge bg="primary" className="fs-12 px-2 py-1">
                {calculatedLastWorkingDay}
              </Badge>
            </div>
          </Col>
        )}

        {/* Payment in Lieu Amount */}
        <Col md={6}>
          <RHFCurrencyInput
            name="payment_in_lieu_amount"
            label="Payment in Lieu Amount (Optional)"
            placeholder="Enter compensation amount"
          />
        </Col>

        {/* Settlement Amount (when Mutual Agreement) */}
        {isMutualType && (
          <>
            <Col md={6}>
              <RHFCurrencyInput
                name="settlement_amount"
                label="Settlement Amount"
                placeholder="Enter agreed settlement amount"
                required
              />
            </Col>

            <Col md={12}>
              <Form.Check
                type="checkbox"
                id="create_employee_agreement"
                label="Employee Mutual Agreement Confirmed"
                {...register('employee_agreement')}
                className="fs-13 fw-medium text-dark mt-1"
              />
            </Col>
          </>
        )}

        {/* Termination Letter Upload */}
        <Col md={6}>
          <label className="form-label fs-13 fw-semibold">
            Termination Letter (Optional)
          </label>
          <input
            type="file"
            className="form-control"
            accept=".pdf,.doc,.docx,.png,.jpg"
            onChange={(e) => {
              const file = e.target.files?.[0] || null;
              setValue('termination_letter', file);
            }}
          />
        </Col>

        {/* Supporting Documents Upload */}
        <Col md={6}>
          <label className="form-label fs-13 fw-semibold">
            Supporting Documents (Optional)
          </label>
          <input
            type="file"
            className="form-control"
            accept=".pdf,.doc,.docx,.png,.jpg"
            onChange={(e) => {
              const file = e.target.files?.[0] || null;
              setValue('supporting_documents', file);
            }}
          />
        </Col>

        {/* Employee Comments */}
        <Col md={12}>
          <RHFTextarea
            name="employee_comments"
            label="Employee Comments (Optional)"
            placeholder="Add comments or notes..."
            rows={2}
            maxLength={500}
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
