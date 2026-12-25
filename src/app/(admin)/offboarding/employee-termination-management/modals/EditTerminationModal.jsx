'use client';

import React, { useEffect, useRef } from 'react';
import { Row, Col } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { exitDateFor } from '@/utils/dhakaDate';
import {
  CrudModal,
  DateBadge,
  StatusBadge,
  RHFCompanyField,
  RHFDropdown,
  RHFTextInput,
  RHFNumberInput,
  RHFCurrencyInput,
  RHFTextarea,
  RHFDatePicker,
  RHFCheckbox,
  RHFFileInput,
  useCompanySolver,
  useLastWorkingDay,
  zodResolver,
  subAnchor,
} from '@/core';
import { terminationApi } from '../utils/terminationApi';
import { editTerminationSchema } from '../config/form.config';

const MUTUAL_TYPES = ['mutual_agreement', 'early_retirement', 'voluntary_redundancy'];

export default function EditTerminationModal({
  show,
  onHide,
  record,
  onSubmit,
  submitting = false,
  guideId = 'employee-termination-management/detail.edit',
}) {
  const { companyId } = useCompanySolver({
    utilsApi: terminationApi.getUtils,
    companyId: record?.company_id || record?.company || record?.employee_details?.company,
    enabled: Boolean(show),
  });

  const form = useForm({
    resolver: zodResolver(editTerminationSchema),
    defaultValues: {
      termination_type: 'termination_by_company',
      termination_reason: 'performance_issues',
      reason_details: '',
      initiated_by: 'hr_department',
      notice_period_type: '',
      actual_notice_period_days: 30,
      notice_period_start_date: '',
      payment_in_lieu_amount: '',
      settlement_amount: '',
      employee_agreement: false,
      employee_comments: '',
      termination_letter: null,
      supporting_documents: null,
    },
  });

  const { watch, setValue, reset } = form;
  const watchedType = watch('termination_type');
  const watchedReason = watch('termination_reason');
  const watchedStartDate = watch('notice_period_start_date');
  const watchedDays = watch('actual_notice_period_days');

  const initializedKeyRef = useRef(null);
  const recordId = record?.id;

  // Populate record data only when opening the modal or switching to a different record ID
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

    reset({
      termination_type: record.termination_type || 'termination_by_company',
      termination_reason: record.termination_reason || 'performance_issues',
      reason_details: record.reason_details || '',
      initiated_by: record.initiated_by || 'hr_department',
      notice_period_type: recTypeId,
      actual_notice_period_days:
        record.actual_notice_period_days ?? record.standard_notice_period_days ?? 30,
      notice_period_start_date: record.notice_period_start_date || '',
      payment_in_lieu_amount:
        record.payment_in_lieu_amount !== null && record.payment_in_lieu_amount !== undefined
          ? String(record.payment_in_lieu_amount)
          : '',
      settlement_amount:
        record.settlement_amount !== null && record.settlement_amount !== undefined
          ? String(record.settlement_amount)
          : '',
      employee_agreement: Boolean(record.employee_agreement),
      employee_comments: record.employee_comments || '',
      termination_letter: null,
      supporting_documents: null,
    });
  }, [show, recordId, record, reset]);

  // Dynamic conditions
  const isOtherReason = String(watchedReason || '').toLowerCase() === 'other';
  const isMutualType =
    MUTUAL_TYPES.includes(watchedType) || String(watchedType || '').toLowerCase().includes('mutual');

  // Calculated Last Working Day
  const calculatedLastWorkingDay = useLastWorkingDay(watchedStartDate, watchedDays);

  const handleSubmit = (values) => {
    const data = new FormData();
    data.append('termination_type', values.termination_type);
    data.append('termination_reason', values.termination_reason);
    data.append('initiated_by', values.initiated_by);
    data.append('notice_period_type', values.notice_period_type);

    if (
      values.actual_notice_period_days !== '' &&
      values.actual_notice_period_days !== null &&
      values.actual_notice_period_days !== undefined
    ) {
      data.append('actual_notice_period_days', values.actual_notice_period_days);
    }
    if (values.notice_period_start_date) {
      data.append('notice_period_start_date', values.notice_period_start_date);
    }
    if (calculatedLastWorkingDay) {
      data.append('last_working_day', calculatedLastWorkingDay);
    }
    if (
      values.payment_in_lieu_amount !== '' &&
      values.payment_in_lieu_amount !== null &&
      values.payment_in_lieu_amount !== undefined
    ) {
      data.append('payment_in_lieu_amount', values.payment_in_lieu_amount);
    }
    if (
      isMutualType &&
      values.settlement_amount !== '' &&
      values.settlement_amount !== null &&
      values.settlement_amount !== undefined
    ) {
      data.append('settlement_amount', values.settlement_amount);
    }
    data.append('employee_agreement', values.employee_agreement ? 'true' : 'false');
    data.append('reason_details', values.reason_details?.trim() || '');
    data.append('employee_comments', values.employee_comments?.trim() || '');

    if (values.termination_letter instanceof File) {
      data.append('termination_letter', values.termination_letter);
    }
    if (values.supporting_documents instanceof File) {
      data.append('supporting_documents', values.supporting_documents);
    }

    return onSubmit?.(data, form);
  };

  if (!record) return null;

  const emp = record.employee_details || {};
  const fullName = emp.employee_full_name;
  const employeeId = emp.employee_id;

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Edit Termination Record"
      size="lg"
      form={form}
      onSubmit={handleSubmit}
      submitting={submitting}
      submitLabel="Save Changes"
      submitIcon="solar:diskette-broken"
      guideId={guideId}
    >
      <Row className="g-3">
        {/* Immutable Company Banner (multi-company tenants only) */}
        <RHFCompanyField
          name="company"
          isEdit={true}
          record={record}
          utilsApi={terminationApi.getUtils}
        />

        {/* Read-Only Employee Header Banner */}
        <Col md={12}>
          <div className="p-2 px-3 rounded bg-body-secondary border d-flex flex-wrap align-items-center justify-content-between gap-2">
            <div className="min-w-0">
              <span className="fs-13 fw-semibold text-body text-break">{fullName}</span>
              {employeeId && (
                <span className="text-body-secondary fs-12 font-monospace ms-2">({employeeId})</span>
              )}
            </div>
            <StatusBadge
              value={record?.status}
              status_display={record?.status_display}
            />
          </div>
        </Col>

        {/* Notice Period Policy */}
        <Col md={6} {...subAnchor(guideId, 'field.notice_period_type')}>
          <RHFDropdown
            name="notice_period_type"
            type="termination_policy"
            companyId={companyId}
            utilsApi={terminationApi.getUtils}
            isClearable={false}
            required
            onValueChange={(val, opt) => {
              if (opt?.raw?.notice_period_days !== undefined) {
                setValue('actual_notice_period_days', opt.raw.notice_period_days);
              }
            }}
          />
        </Col>

        {/* Initiated By */}
        <Col md={6} {...subAnchor(guideId, 'field.initiated_by')}>
          <RHFDropdown
            name="initiated_by"
            type="initiated_by"
            utilsApi={terminationApi.getUtils}
            required
          />
        </Col>

        {/* Termination Type */}
        <Col md={6} {...subAnchor(guideId, 'field.termination_type')}>
          <RHFDropdown
            name="termination_type"
            type="termination_type"
            utilsApi={terminationApi.getUtils}
            required
          />
        </Col>

        {/* Termination Reason */}
        <Col md={6} {...subAnchor(guideId, 'field.termination_reason')}>
          <RHFDropdown
            name="termination_reason"
            type="termination_reason"
            utilsApi={terminationApi.getUtils}
            required
          />
        </Col>

        {/* Reason Details (Conditional: only if Reason is 'other') */}
        {isOtherReason && (
          <Col md={12} {...subAnchor(guideId, 'field.reason_details')}>
            <RHFTextInput
              name="reason_details"
              label="Reason Details"
              placeholder="Provide specific details for termination reason..."
              required
            />
          </Col>
        )}

        {/* Notice Period Start Date */}
        <Col md={6} {...subAnchor(guideId, 'field.notice_period_start_date')}>
          <RHFDatePicker
            name="notice_period_start_date"
            label="Notice Period Start Date"
            required
          />
        </Col>

        {/* Actual Notice Period Days */}
        <Col md={6} {...subAnchor(guideId, 'field.actual_notice_period_days')}>
          <RHFNumberInput
            name="actual_notice_period_days"
            label="Notice Period (Days)"
            placeholder="e.g. 30"
            min={0}
            max={365}
            required
          />
        </Col>

        {/* Calculated Last Working Day & Exit Date Display */}
        <Col md={6} className="d-flex align-items-center">
          <div className="w-100 mt-2 d-flex flex-wrap gap-3">
            <div>
              <span className="text-muted fs-12 d-block mb-1">Calculated Last Working Day</span>
              <DateBadge value={calculatedLastWorkingDay} />
            </div>
            {calculatedLastWorkingDay && (
              <div>
                <span className="text-muted fs-12 d-block mb-1">Becomes Terminated On</span>
                <DateBadge value={exitDateFor(calculatedLastWorkingDay)} />
              </div>
            )}
          </div>
        </Col>

        {/* Payment in Lieu Amount */}
        <Col md={6} {...subAnchor(guideId, 'field.payment_in_lieu_amount')}>
          <RHFCurrencyInput
            name="payment_in_lieu_amount"
            label="Payment in Lieu (Optional)"
            placeholder="0.00"
            min={0}
          />
        </Col>

        {/* Settlement Amount (Visible on Mutual Types) */}
        {isMutualType && (
          <Col md={6} {...subAnchor(guideId, 'field.settlement_amount')}>
            <RHFCurrencyInput
              name="settlement_amount"
              label="Settlement Amount"
              placeholder="0.00"
              min={0}
              required
            />
          </Col>
        )}

        {/* Employee Mutual Agreement Checkbox (Visible on Mutual Types) */}
        {isMutualType && (
          <Col md={12} {...subAnchor(guideId, 'field.employee_agreement')}>
            <RHFCheckbox
              name="employee_agreement"
              label="Mutual agreement acknowledged by employee"
            />
          </Col>
        )}

        {/* Employee Comments */}
        <Col md={12} {...subAnchor(guideId, 'field.employee_comments')}>
          <RHFTextarea
            name="employee_comments"
            label="Employee Comments (Optional)"
            placeholder="Any statements or notes from the employee..."
            rows={2}
          />
        </Col>

        {/* Termination Letter Attachment */}
        <Col md={6} {...subAnchor(guideId, 'field.termination_letter')}>
          <RHFFileInput
            name="termination_letter"
            label="Termination Letter (PDF/Doc/Image)"
            accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
            helperText="Max 10MB (PDF, DOC, DOCX, JPG, PNG)"
          />
        </Col>

        {/* Supporting Documents Attachment */}
        <Col md={6} {...subAnchor(guideId, 'field.supporting_documents')}>
          <RHFFileInput
            name="supporting_documents"
            label="Supporting Documents (Optional)"
            accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
            helperText="Max 10MB (PDF, DOC, DOCX, JPG, PNG)"
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
