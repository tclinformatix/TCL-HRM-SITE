'use client';

import React, { useMemo, useEffect } from 'react';
import { Row, Col } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import {
  CrudModal,
  DateBadge,
  StatusBadge,
  IconifyIcon,
  RHFDropdown,
  RHFTextInput,
  RHFNumberInput,
  RHFCurrencyInput,
  RHFTextarea,
  RHFDatePicker,
  RHFFileInput,
  useLastWorkingDay,
  showToast,
  zodResolver,
  applyServerErrors,
} from '@/core';
import { resignationApi } from '../utils/resignationApi';
import { editResignationSchema } from '../config/form.config';
import { RESIGNATION_CONFIG } from '../config/module.config';
import { exitDateFor } from '@/utils/dhakaDate';

export default function EditResignationModal({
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
  // Take company_id directly from details API (no fallback)
  const companyId = propCompanyId || record?.company_id;

  const form = useForm({
    resolver: zodResolver(editResignationSchema),
    defaultValues: {
      employee: '',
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
        employee: String(record.employee || record.employee_details?.employee_id || ''),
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

  const calculatedLastWorkingDay = useLastWorkingDay(watchedStartDate, watchedDays);

  const mutation = useMutation({
    mutationFn: (formData) => resignationApi.update(record.id, formData),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [RESIGNATION_CONFIG.queryKey] });
      queryClient.invalidateQueries({ queryKey: [RESIGNATION_CONFIG.queryKey, 'details', record?.id] });
      showToast('Resignation request updated successfully.', 'success');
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
          'Failed to update resignation request.';
        showToast(errorMsg, 'danger');
      }
    },
  });

  const handleSubmit = async (values) => {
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
    if (values.resignation_letter instanceof File) {
      data.append('resignation_letter', values.resignation_letter);
    }

    if (typeof parentOnSubmit === 'function') {
      try {
        await parentOnSubmit(data);
      } catch (err) {
        const fieldErrorsApplied = applyServerErrors(err, setError);
        if (!fieldErrorsApplied) {
          const errorMsg =
            err?.response?.data?.detail ||
            err?.response?.data?.message ||
            err?.response?.data?.msg ||
            err?.message ||
            'Failed to update resignation request.';
          showToast(errorMsg, 'danger');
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
      title="Edit Resignation Request"
      size="lg"
      form={form}
      onSubmit={handleSubmit}
      submitting={isSubmitting}
      submitLabel="Update Resignation"
    >
      <Row className="g-3">
        {/* Employee Summary Card */}
        {record?.employee_details && (
          <Col md={12}>
            <div className="p-3 border rounded-2 bg-light-subtle d-flex align-items-center justify-content-between flex-wrap gap-2">
              <div className="d-flex align-items-center gap-2">
                <IconifyIcon icon="solar:user-circle-bold" className="text-primary fs-24" />
                <div>
                  <div className="fw-semibold text-dark fs-13">
                    {record.employee_details.employee_full_name}
                  </div>
                  <div className="text-muted fs-11 font-monospace">
                    {record.employee_details.employee_id ? `ID: ${record.employee_details.employee_id}` : ''}
                    {record.employee_details.employee_designation_name
                      ? ` • ${record.employee_details.employee_designation_name}`
                      : ''}
                  </div>
                </div>
              </div>
              {record.employee_details.employee_status && (
                <StatusBadge value={record.employee_details.employee_status} />
              )}
            </div>
          </Col>
        )}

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
            companyId={companyId}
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

        {/* Calculated Last Working Day & Exit Date Display */}
        {calculatedLastWorkingDay && (
          <Col md={12}>
            <div className="p-2 px-3 rounded bg-body-secondary border d-flex flex-column gap-1">
              <div className="d-flex align-items-center justify-content-between">
                <span className="fs-13 fw-medium text-body-secondary">
                  Calculated Last Working Day:
                </span>
                <DateBadge value={calculatedLastWorkingDay} />
              </div>
              <div className="d-flex align-items-center justify-content-between">
                <div>
                  <span className="fs-13 fw-medium text-body-secondary">
                    Becomes Resigned On:
                  </span>
                  <span className="text-muted fs-11 ms-2">
                    Employee becomes Resigned from this date.
                  </span>
                </div>
                <DateBadge value={exitDateFor(calculatedLastWorkingDay)} />
              </div>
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
          <RHFFileInput
            name="resignation_letter"
            label="Update Resignation Letter (Optional)"
            accept=".pdf,.doc,.docx,.png,.jpg"
            maxSizeMB={5}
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
