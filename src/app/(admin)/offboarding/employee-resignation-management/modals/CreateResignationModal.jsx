'use client';

import React, { useCallback, useEffect } from 'react';
import { Row, Col } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import {
  CrudModal,
  DateBadge,
  RHFCompanyField,
  RHFDropdown,
  RHFTextInput,
  RHFNumberInput,
  RHFCurrencyInput,
  RHFTextarea,
  RHFDatePicker,
  RHFFileInput,
  useLastWorkingDay,
  zodResolver,
  subAnchor,
  todayDhaka,
} from '@/core';
import { resignationApi } from '../utils/resignationApi';
import { resignationSchema } from '../config/form.config';
import { exitDateFor } from '@/utils/dhakaDate';

const isLieuOption = (opt, val) =>
  String(opt?.raw?.notice_period_name || opt?.label || val || '')
    .toLowerCase()
    .includes('lieu');

const getDefaultValues = () => ({
  company: '',
  employee: '',
  resignation_reason: '',
  reason_details: '',
  notice_period_type: '',
  is_payment_in_lieu: false,
  notice_period_days: 30,
  notice_period_start_date: todayDhaka(),
  payment_in_lieu_amount: '',
  employee_comments: '',
  resignation_letter: null,
});

export default function CreateResignationModal({
  show,
  onHide,
  onSubmit,
  reasonOptions,
  noticePeriodOptions,
  submitting = false,
  guideId = 'employee-resignation-management.create',
}) {
  const form = useForm({
    resolver: zodResolver(resignationSchema),
    defaultValues: getDefaultValues(),
  });

  const { watch, setValue, getValues, reset } = form;
  const watchedCompany = watch('company');
  const watchedReason = watch('resignation_reason');
  const watchedNoticeType = watch('notice_period_type');
  const watchedIsLieu = watch('is_payment_in_lieu');
  const watchedStartDate = watch('notice_period_start_date');
  const watchedDays = watch('notice_period_days');

  const handleNoticePolicyResolved = useCallback(
    (opt) => {
      const nextIsLieu = isLieuOption(opt, getValues('notice_period_type'));
      if (Boolean(getValues('is_payment_in_lieu')) !== nextIsLieu) {
        setValue('is_payment_in_lieu', nextIsLieu);
      }
    },
    [getValues, setValue]
  );

  // Reset form with a fresh current Dhaka date whenever modal opens
  useEffect(() => {
    if (show) {
      reset(getDefaultValues());
    }
  }, [show, reset]);

  // Dynamic conditions
  const isOtherReason = String(watchedReason || '').toLowerCase() === 'other';
  const isPaymentInLieu =
    Boolean(watchedIsLieu) || String(watchedNoticeType || '').toLowerCase().includes('lieu');

  // Calculated Last Working Day
  const calculatedLastWorkingDay = useLastWorkingDay(watchedStartDate, watchedDays);

  const handleSubmit = (values) => {
    const data = new FormData();
    if (values.company) {
      data.append('company', values.company);
    }
    data.append('employee', values.employee);
    data.append('resignation_reason', values.resignation_reason);
    if (values.reason_details?.trim()) {
      data.append('reason_details', values.reason_details.trim());
    }
    data.append('notice_period_type', values.notice_period_type);
    if (
      values.notice_period_days !== '' &&
      values.notice_period_days !== null &&
      values.notice_period_days !== undefined
    ) {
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

    return onSubmit?.(data, form);
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Create Resignation Request"
      size="lg"
      form={form}
      onSubmit={handleSubmit}
      submitting={submitting}
      submitLabel="Create Resignation"
      guideId={guideId}
    >
      <Row className="g-3">
        {/* 1. Universal Company Selector via RHFCompanyField */}
        <RHFCompanyField
          name="company"
          utilsApi={resignationApi.getUtils}
          resetFieldsOnChange={['employee', 'notice_period_type']}
          onValueChange={() => setValue('is_payment_in_lieu', false)}
          required
          {...subAnchor(guideId, 'field.company')}
        />

        {/* Employee Dropdown - dynamically filtered by watched company */}
        <Col md={12} {...subAnchor(guideId, 'field.employee')}>
          <RHFDropdown
            name="employee"
            type="employee"
            utilsApi={resignationApi.getUtils}
            companyId={watchedCompany}
            placeholder="Search & Select Employee by Name or ID..."
            required
          />
        </Col>

        {/* Resignation Reason */}
        <Col md={6} {...subAnchor(guideId, 'field.resignation_reason')}>
          <RHFDropdown
            name="resignation_reason"
            type="resignation_reason"
            options={reasonOptions}
            utilsApi={resignationApi.getUtils}
            required
          />
        </Col>

        {/* Notice Period Policy - dynamically filtered by watched company */}
        <Col md={6} {...subAnchor(guideId, 'field.notice_period_type')}>
          <RHFDropdown
            name="notice_period_type"
            type="resignation_policy"
            options={noticePeriodOptions}
            utilsApi={resignationApi.getUtils}
            companyId={watchedCompany}
            isClearable={false}
            required
            onValueChange={(val, opt) => {
              if (opt?.raw?.notice_period_days !== undefined) {
                setValue('notice_period_days', opt.raw.notice_period_days);
              }
              setValue('is_payment_in_lieu', isLieuOption(opt, val));
            }}
            onOptionResolved={handleNoticePolicyResolved}
          />
        </Col>

        {/* Reason Details (when Other) */}
        {isOtherReason && (
          <Col md={12} {...subAnchor(guideId, 'field.reason_details')}>
            <RHFTextInput
              name="reason_details"
              label="Reason Details"
              placeholder="Please specify detailed reason for resignation..."
              required
            />
          </Col>
        )}

        {/* Notice Start Date */}
        <Col md={6} {...subAnchor(guideId, 'field.notice_period_start_date')}>
          <RHFDatePicker
            name="notice_period_start_date"
            label="Notice Start Date"
            min="today"
            required
          />
        </Col>

        {/* Notice Period Days */}
        <Col md={6} {...subAnchor(guideId, 'field.notice_period_days')}>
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
            <div className="p-2 p-sm-3 rounded bg-body-secondary border d-flex flex-column gap-2">
              <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
                <span className="fs-13 fw-medium text-body-secondary">
                  Calculated Last Working Day
                </span>
                <DateBadge value={calculatedLastWorkingDay} />
              </div>
              <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 pt-2 border-top border-secondary-subtle">
                <div className="min-w-0">
                  <div className="fs-13 fw-medium text-body-secondary">
                    Becomes Resigned On
                  </div>
                  <div className="text-muted fs-11">
                    Employee becomes Resigned from this date.
                  </div>
                </div>
                <DateBadge value={exitDateFor(calculatedLastWorkingDay)} />
              </div>
            </div>
          </Col>
        )}

        {/* Payment in Lieu Amount */}
        {isPaymentInLieu && (
          <Col md={12} {...subAnchor(guideId, 'field.payment_in_lieu_amount')}>
            <RHFCurrencyInput
              name="payment_in_lieu_amount"
              label="Payment in Lieu Amount"
              placeholder="Enter compensation amount"
              required
            />
          </Col>
        )}

        {/* Resignation Letter Upload */}
        <Col md={12} {...subAnchor(guideId, 'field.resignation_letter')}>
          <RHFFileInput
            name="resignation_letter"
            label="Resignation Letter (Optional)"
            accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
            helperText="Max 10MB (PDF, DOC, DOCX, JPG, PNG)"
          />
        </Col>

        {/* Employee Comments */}
        <Col md={12} {...subAnchor(guideId, 'field.employee_comments')}>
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
