'use client';

import React, { useMemo, useEffect } from 'react';
import { Row, Col } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@/utils/zodResolver';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import {
  CrudModal,
  DateBadge,
  RHFDropdown,
  RHFTextInput,
  RHFNumberInput,
  RHFCurrencyInput,
  RHFTextarea,
  RHFDatePicker,
  showToast,
} from '@/core';
import { resignationApi } from '../utils/resignationApi';
import { resignationSchema } from '../schemas/resignationSchema';
import { RESIGNATION_CONFIG } from '../config/module.config';
import { applyServerErrors } from '@/utils/applyServerErrors';

export default function CreateResignationModal({
  show,
  onHide,
  onSubmit: parentOnSubmit,
  companyId,
  reasonOptions,
  noticePeriodOptions,
  submitting: parentSubmitting = false,
  onSuccess,
}) {
  const queryClient = useQueryClient();
  const activeCompany = companyId;

  const defaultValues = useMemo(
    () => ({
      employee: '',
      resignation_reason: '',
      reason_details: '',
      notice_period_type: '',
      notice_period_days: 30,
      notice_period_start_date: new Date().toISOString().split('T')[0],
      payment_in_lieu_amount: '',
      employee_comments: '',
      resignation_letter: null,
    }),
    []
  );

  const form = useForm({
    resolver: zodResolver(resignationSchema),
    defaultValues,
  });

  const { watch, setValue, reset, setError } = form;
  const watchedReason = watch('resignation_reason');
  const watchedNoticeType = watch('notice_period_type');
  const watchedStartDate = watch('notice_period_start_date');
  const watchedDays = watch('notice_period_days');

  // Reset form when modal opens
  useEffect(() => {
    if (show) {
      reset(defaultValues);
    }
  }, [show, reset, defaultValues]);

  // Dynamic conditions
  const isOtherReason = String(watchedReason || '').toLowerCase() === 'other';
  const isPaymentInLieu = String(watchedNoticeType || '').toLowerCase().includes('lieu');

  // Calculated Last Working Day
  const calculatedLastWorkingDay = useMemo(() => {
    if (!watchedStartDate) return null;
    const days = Number(watchedDays) || 0;

    let y, m, d;
    if (typeof watchedStartDate === 'string') {
      const trimmed = watchedStartDate.trim();
      const isoMatch = trimmed.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
      if (isoMatch) {
        y = Number(isoMatch[1]);
        m = Number(isoMatch[2]) - 1;
        d = Number(isoMatch[3]);
      } else {
        const ddmmyyyyMatch = trimmed.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})/);
        if (ddmmyyyyMatch) {
          d = Number(ddmmyyyyMatch[1]);
          m = Number(ddmmyyyyMatch[2]) - 1;
          y = Number(ddmmyyyyMatch[3]);
        }
      }
    } else if (watchedStartDate instanceof Date && !isNaN(watchedStartDate.getTime())) {
      y = watchedStartDate.getFullYear();
      m = watchedStartDate.getMonth();
      d = watchedStartDate.getDate();
    }

    if (y === undefined) {
      const parsed = new Date(watchedStartDate);
      if (isNaN(parsed.getTime())) return null;
      y = parsed.getFullYear();
      m = parsed.getMonth();
      d = parsed.getDate();
    }

    const result = new Date(y, m, d + days);
    const pad = (n) => String(n).padStart(2, '0');
    return `${result.getFullYear()}-${pad(result.getMonth() + 1)}-${pad(result.getDate())}`;
  }, [watchedStartDate, watchedDays]);

  // Mutation
  const mutation = useMutation({
    mutationFn: (formData) => resignationApi.create(formData),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [RESIGNATION_CONFIG.queryKey] });
      showToast('Resignation request created successfully.', 'success');
      onHide();
      onSuccess?.(data);
    },
    onError: (err) => {
      const fieldErrorsApplied = applyServerErrors(err, setError);
      if (!fieldErrorsApplied) {
        showToast(err.message || 'Failed to create resignation request.', 'danger');
      }
    },
  });

  const handleSubmit = async (values) => {
    const data = new FormData();
    data.append('employee', values.employee);
    data.append('resignation_reason', values.resignation_reason);
    if (values.reason_details?.trim()) {
      data.append('reason_details', values.reason_details.trim());
    }
    data.append('notice_period_type', values.notice_period_type);
    if (values.notice_period_days !== '') {
      data.append('notice_period_days', values.notice_period_days);
      data.append('standard_notice_period_days', values.notice_period_days);
      data.append('actual_notice_period_days', values.notice_period_days);
    }
    if (values.notice_period_start_date) {
      data.append('notice_period_start_date', values.notice_period_start_date);
    }
    if (calculatedLastWorkingDay) {
      data.append('last_working_day', calculatedLastWorkingDay);
    }
    if (isPaymentInLieu && values.payment_in_lieu_amount) {
      data.append('payment_in_lieu_amount', values.payment_in_lieu_amount);
    }
    if (values.employee_comments?.trim()) {
      data.append('employee_comments', values.employee_comments.trim());
    }
    if (values.resignation_letter instanceof File) {
      data.append('resignation_letter', values.resignation_letter);
    }

    if (typeof parentOnSubmit === 'function') {
      try {
        await parentOnSubmit(data);
      } catch (err) {
        const fieldErrorsApplied = applyServerErrors(err, setError);
        if (!fieldErrorsApplied) {
          showToast(err.message || 'Failed to create resignation request.', 'danger');
        }
      }
    } else {
      mutation.mutate(data);
    }
  };

  const isSubmitting = mutation.isPending || parentSubmitting;

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Create Resignation Request"
      size="lg"
      form={form}
      onSubmit={handleSubmit}
      submitting={isSubmitting}
      submitLabel="Create Resignation"
    >
      <Row className="g-3">
        {/* 1. Global Company Selector */}
        <Col md={12}>
          <RHFDropdown
            name="company"
            type="company"
            label="Company"
            placeholder="Select Company"
            disabled={Boolean(activeCompany)}
            required
          />
        </Col>

        {/* Employee Dropdown */}
        <Col md={12}>
          <RHFDropdown
            name="employee"
            type="employee"
            utilsApi={resignationApi.getUtils}
            companyId={activeCompany}
            placeholder="Search & Select Employee by Name or ID..."
            required
          />
        </Col>

        {/* Resignation Reason */}
        <Col md={6}>
          <RHFDropdown
            name="resignation_reason"
            type="resignation_reason"
            options={reasonOptions}
            utilsApi={resignationApi.getUtils}
            required
          />
        </Col>

        {/* Notice Period Policy */}
        <Col md={6}>
          <RHFDropdown
            name="notice_period_type"
            type="resignation_policy"
            options={noticePeriodOptions}
            utilsApi={resignationApi.getUtils}
            companyId={activeCompany}
            isClearable={false}
            required
            onValueChange={(val, opt) => {
              if (opt?.raw?.notice_period_days !== undefined) {
                setValue('notice_period_days', opt.raw.notice_period_days);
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
              placeholder="Please specify detailed reason for resignation..."
              required
            />
          </Col>
        )}

        {/* Notice Start Date */}
        <Col md={6}>
          <RHFDatePicker
            name="notice_period_start_date"
            label="Notice Start Date"
            min="today"
            required
          />
        </Col>

        {/* Notice Period Days */}
        <Col md={6}>
          <RHFNumberInput
            name="notice_period_days"
            label="Notice Period (Days)"
            min={0}
            max={365}
            required
          />
        </Col>

        {/* Calculated Last Working Day Display */}
        {calculatedLastWorkingDay && (
          <Col md={12}>
            <div className="p-2 px-3 rounded bg-body-secondary border d-flex align-items-center justify-content-between">
              <span className="fs-13 fw-medium text-body-secondary">
                Calculated Last Working Day:
              </span>
              <DateBadge value={calculatedLastWorkingDay} />
            </div>
          </Col>
        )}

        {/* Payment in Lieu Amount */}
        {isPaymentInLieu && (
          <Col md={12}>
            <RHFCurrencyInput
              name="payment_in_lieu_amount"
              label="Payment in Lieu Amount"
              placeholder="Enter compensation amount"
              required
            />
          </Col>
        )}

        {/* Resignation Letter Upload */}
        <Col md={12}>
          <label className="form-label fs-13 fw-semibold">
            Resignation Letter (Optional)
          </label>
          <input
            type="file"
            className="form-control"
            accept=".pdf,.doc,.docx,.png,.jpg"
            onChange={(e) => {
              const file = e.target.files?.[0] || null;
              setValue('resignation_letter', file);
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
