'use client';

import React, { useMemo, useEffect } from 'react';
import { Row, Col, Badge } from 'react-bootstrap';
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
import { myResignationRequestApi } from '../utils/myResignationRequestApi';
import { editMyResignationRequestSchema } from '../schemas/myResignationRequestSchema';
import { MY_RESIGNATION_CONFIG } from '../config/module.config';
import { applyServerErrors } from '@/utils/applyServerErrors';
import { showToast } from '@/utils/toast';
import useCurrentEmployee from '@/hooks/useCurrentEmployee';

export default function EditMyResignationRequestModal({
  show,
  onHide,
  record,
  companyId: propCompanyId,
  onSubmit: parentOnSubmit,
  reasonOptions,
  noticePeriodOptions,
  submitting: parentSubmitting = false,
  onSuccess,
}) {
  const queryClient = useQueryClient();
  const { companyId: profileCompanyId } = useCurrentEmployee();
  // Take company_id directly from details API or profile fallback
  const companyId = propCompanyId || record?.company_id || profileCompanyId;

  const form = useForm({
    resolver: zodResolver(editMyResignationRequestSchema),
    defaultValues: {
      resignation_reason: '',
      reason_details: '',
      notice_period_type: '',
      notice_period_days: 30,
      notice_period_start_date: '',
      payment_in_lieu_amount: '',
      employee_comments: '',
      resignation_letter: null,
    },
  });

  const { watch, setValue, reset, setError } = form;
  const watchedReason = watch('resignation_reason');
  const watchedNoticeType = watch('notice_period_type');
  const watchedStartDate = watch('notice_period_start_date');
  const watchedDays = watch('notice_period_days');

  // Populate form with record data
  useEffect(() => {
    if (show && record) {
      const recTypeId = record?.notice_period_type?.id
        ? String(record.notice_period_type.id)
        : record?.notice_period_type
          ? String(record.notice_period_type)
          : '';

      const recordDays =
        record.notice_period_days ??
        record.standard_notice_period_days ??
        record.actual_notice_period_days ??
        30;

      reset({
        resignation_reason: record.resignation_reason || '',
        reason_details: record.reason_details || '',
        notice_period_type: recTypeId,
        notice_period_days: recordDays,
        notice_period_start_date: record.notice_period_start_date || '',
        payment_in_lieu_amount: record.payment_in_lieu_amount || '',
        employee_comments: record.employee_comments || '',
        resignation_letter: null,
      });
    }
  }, [show, record, reset]);

  const isOtherReason = String(watchedReason || '').toLowerCase() === 'other';
  const isPaymentInLieu = String(watchedNoticeType || '').toLowerCase().includes('lieu');

  const calculatedLastWorkingDay = useMemo(() => {
    if (!watchedStartDate) return null;
    const days = Number(watchedDays) || 0;
    const start = new Date(watchedStartDate);
    if (isNaN(start.getTime())) return null;
    start.setDate(start.getDate() + days);
    return start.toISOString().split('T')[0];
  }, [watchedStartDate, watchedDays]);

  const mutation = useMutation({
    mutationFn: (formData) => myResignationRequestApi.update(record.id, formData),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [MY_RESIGNATION_CONFIG.queryKey] });
      queryClient.invalidateQueries({ queryKey: [MY_RESIGNATION_CONFIG.queryKey, 'details', record?.id] });
      showToast('Resignation request updated successfully.', 'success');
      onHide();
      onSuccess?.(data);
    },
    onError: (err) => {
      const fieldErrorsApplied = applyServerErrors(err, setError);
      if (!fieldErrorsApplied) {
        showToast(err.message || 'Failed to update resignation request.', 'danger');
      }
    },
  });

  const handleSubmit = (values) => {
    const data = new FormData();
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
    if (values.resignation_letter) {
      data.append('resignation_letter', values.resignation_letter);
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
      title="Edit Resignation Request"
      size="lg"
      form={form}
      onSubmit={handleSubmit}
      submitting={isSubmitting}
      submitLabel="Update Resignation"
    >
      <Row className="g-3">
        {/* Resignation Reason */}
        <Col md={6}>
          <RHFDropdown
            name="resignation_reason"
            type="resignation_reason"
            options={reasonOptions}
            utilsApi={myResignationRequestApi.getUtils}
            required
          />
        </Col>

        {/* Notice Period Policy */}
        <Col md={6}>
          <RHFDropdown
            name="notice_period_type"
            type="resignation_policy"
            options={noticePeriodOptions}
            utilsApi={myResignationRequestApi.getUtils}
            companyId={companyId}
            requiresCompany={false}
            isClearable={false}
            required
            onValueChange={(val, opt) => {
              if (opt?.raw?.notice_period_days !== undefined) {
                setValue('notice_period_days', opt.raw.notice_period_days);
              }
            }}
          />
        </Col>

        {/* Reason Details */}
        {isOtherReason && (
          <Col md={12}>
            <RHFTextInput
              name="reason_details"
              label="Reason Details"
              placeholder="Please specify detailed reason..."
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
            Update Resignation Letter (Optional)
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
