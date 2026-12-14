'use client';

import React, { useCallback, useEffect, useRef } from 'react';
import { Row, Col } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import {
  CrudModal,
  DateBadge,
  StatusBadge,
  IconifyIcon,
  RHFCompanyField,
  RHFDropdown,
  RHFTextInput,
  RHFNumberInput,
  RHFCurrencyInput,
  RHFTextarea,
  RHFDatePicker,
  RHFFileInput,
  useCompanySolver,
  useLastWorkingDay,
  zodResolver,
  subAnchor,
} from '@/core';
import { resignationApi } from '../utils/resignationApi';
import { editResignationSchema } from '../config/form.config';
import { exitDateFor } from '@/utils/dhakaDate';

const isLieuOption = (opt, val) =>
  String(opt?.raw?.notice_period_name || opt?.label || val || '')
    .toLowerCase()
    .includes('lieu');

export default function EditResignationModal({
  show,
  onHide,
  record,
  onSubmit,
  reasonOptions,
  noticePeriodOptions,
  submitting = false,
  guideId = 'employee-resignation-management/detail.edit',
}) {
  const { companyId } = useCompanySolver({
    utilsApi: resignationApi.getUtils,
    companyId: record?.company_id || record?.company,
    enabled: Boolean(show),
  });

  const form = useForm({
    resolver: zodResolver(editResignationSchema),
    defaultValues: {
      employee: '',
      resignation_reason: '',
      reason_details: '',
      notice_period_type: '',
      is_payment_in_lieu: false,
      notice_period_days: 30,
      notice_period_start_date: '',
      payment_in_lieu_amount: '',
      employee_comments: '',
      resignation_letter: null,
    },
  });

  const { watch, setValue, getValues, reset } = form;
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

  const initializedKeyRef = useRef(null);
  const recordId = record?.id;

  // Populate form only when opening the modal or switching to a different record ID
  useEffect(() => {
    if (!show) {
      initializedKeyRef.current = null;
      return;
    }
    if (!record) return;
    const initKey = recordId ?? '__loaded__';
    if (initializedKeyRef.current === initKey) return;
    initializedKeyRef.current = initKey;

    const recTypeId = record?.notice_period_type?.id
      ? String(record.notice_period_type.id)
      : record?.notice_period_type !== undefined && record?.notice_period_type !== null
        ? String(record.notice_period_type)
        : '';

    const recordDays =
      record.actual_notice_period_days ??
      record.notice_period_days ??
      record.standard_notice_period_days ??
      30;

    const initialIsLieu = String(
      record.notice_period_type_display || record.notice_period_type || ''
    )
      .toLowerCase()
      .includes('lieu');

    reset({
      employee: String(record.employee || record.employee_details?.employee_id || ''),
      resignation_reason: record.resignation_reason || '',
      reason_details: record.reason_details || '',
      notice_period_type: recTypeId,
      is_payment_in_lieu: initialIsLieu,
      notice_period_days: recordDays,
      notice_period_start_date: record.notice_period_start_date || '',
      payment_in_lieu_amount:
        record.payment_in_lieu_amount !== null && record.payment_in_lieu_amount !== undefined
          ? String(record.payment_in_lieu_amount)
          : '',
      employee_comments: record.employee_comments || '',
      resignation_letter: null,
    });
  }, [show, recordId, record, reset]);

  const isOtherReason = String(watchedReason || '').toLowerCase() === 'other';
  const isPaymentInLieu =
    Boolean(watchedIsLieu) || String(watchedNoticeType || '').toLowerCase().includes('lieu');

  const calculatedLastWorkingDay = useLastWorkingDay(watchedStartDate, watchedDays);

  const handleSubmit = (values) => {
    const data = new FormData();
    data.append('resignation_reason', values.resignation_reason);
    data.append('reason_details', values.reason_details?.trim() || '');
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
    data.append('employee_comments', values.employee_comments?.trim() || '');
    if (values.resignation_letter instanceof File) {
      data.append('resignation_letter', values.resignation_letter);
    }

    return onSubmit?.(data, form);
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Edit Resignation Request"
      size="lg"
      form={form}
      onSubmit={handleSubmit}
      submitting={submitting}
      submitLabel="Update Resignation"
      guideId={guideId}
    >
      <Row className="g-3">
        {/* Immutable Company Banner (multi-company tenants only) */}
        <RHFCompanyField
          name="company"
          isEdit={true}
          record={record}
          utilsApi={resignationApi.getUtils}
        />

        {/* Employee Summary Card */}
        {record?.employee_details && (
          <Col md={12}>
            <div className="p-3 border rounded-2 bg-light-subtle d-flex align-items-center justify-content-between flex-wrap gap-2">
              <div className="d-flex align-items-center gap-2">
                <IconifyIcon icon="solar:user-circle-bold" className="text-primary fs-24" />
                <div className="min-w-0">
                  <div className="fw-semibold text-body fs-13 text-break">
                    {record.employee_details.employee_full_name}
                  </div>
                  <div className="text-muted fs-11 font-monospace text-break">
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
        <Col md={6} {...subAnchor(guideId, 'field.resignation_reason')}>
          <RHFDropdown
            name="resignation_reason"
            type="resignation_reason"
            options={reasonOptions}
            utilsApi={resignationApi.getUtils}
            required
          />
        </Col>

        {/* Notice Period Policy */}
        <Col md={6} {...subAnchor(guideId, 'field.notice_period_type')}>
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
              setValue('is_payment_in_lieu', isLieuOption(opt, val));
            }}
            onOptionResolved={handleNoticePolicyResolved}
          />
        </Col>

        {/* Reason Details */}
        {isOtherReason && (
          <Col md={12} {...subAnchor(guideId, 'field.reason_details')}>
            <RHFTextInput
              name="reason_details"
              label="Reason Details"
              placeholder="Please specify detailed reason..."
              required
            />
          </Col>
        )}

        {/* Notice Start Date */}
        <Col md={6} {...subAnchor(guideId, 'field.notice_period_start_date')}>
          <RHFDatePicker
            name="notice_period_start_date"
            label="Notice Start Date"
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
            label="Update Resignation Letter (Optional)"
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
