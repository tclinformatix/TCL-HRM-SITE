'use client';

import React, { useEffect } from 'react';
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
  RHFCheckbox,
  RHFFileInput,
  useLastWorkingDay,
  zodResolver,
  subAnchor,
  todayDhaka,
} from '@/core';
import { terminationApi } from '../utils/terminationApi';
import { terminationSchema } from '../config/form.config';
import { exitDateFor } from '@/utils/dhakaDate';

const MUTUAL_TYPES = ['mutual_agreement', 'early_retirement', 'voluntary_redundancy'];

const getDefaultValues = () => ({
  company: '',
  employee: '',
  termination_type: 'termination_by_company',
  termination_reason: 'performance_issues',
  reason_details: '',
  initiated_by: 'hr_department',
  notice_period_type: '',
  actual_notice_period_days: 30,
  notice_period_start_date: todayDhaka(),
  payment_in_lieu_amount: '',
  settlement_amount: '',
  employee_agreement: false,
  employee_comments: '',
  termination_letter: null,
  supporting_documents: null,
});

export default function CreateTerminationModal({
  show,
  onHide,
  onSubmit,
  submitting = false,
  guideId = 'employee-termination-management.create',
}) {
  const form = useForm({
    resolver: zodResolver(terminationSchema),
    defaultValues: getDefaultValues(),
  });

  const { watch, setValue, reset } = form;
  const watchedCompany = watch('company');
  const watchedType = watch('termination_type');
  const watchedReason = watch('termination_reason');
  const watchedStartDate = watch('notice_period_start_date');
  const watchedDays = watch('actual_notice_period_days');

  // Reset form with a fresh current Dhaka date whenever modal opens
  useEffect(() => {
    if (show) {
      reset(getDefaultValues());
    }
  }, [show, reset]);

  // Dynamic conditions
  const isOtherReason = String(watchedReason || '').toLowerCase() === 'other';
  const isMutualType =
    MUTUAL_TYPES.includes(watchedType) || String(watchedType || '').toLowerCase().includes('mutual');

  // Calculated Last Working Day
  const calculatedLastWorkingDay = useLastWorkingDay(watchedStartDate, watchedDays);

  const handleSubmit = (values) => {
    const data = new FormData();
    if (values.company) {
      data.append('company', values.company);
    }
    data.append('employee', values.employee);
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

    if (values.reason_details?.trim()) {
      data.append('reason_details', values.reason_details.trim());
    }
    if (values.employee_comments?.trim()) {
      data.append('employee_comments', values.employee_comments.trim());
    }
    if (values.termination_letter instanceof File) {
      data.append('termination_letter', values.termination_letter);
    }
    if (values.supporting_documents instanceof File) {
      data.append('supporting_documents', values.supporting_documents);
    }

    return onSubmit?.(data, form);
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Create Termination Record"
      size="lg"
      form={form}
      onSubmit={handleSubmit}
      submitting={submitting}
      submitLabel="Create Record"
      submitIcon="solar:add-circle-broken"
      guideId={guideId}
    >
      <Row className="g-3">
        {/* Universal Company Selector via RHFCompanyField */}
        <RHFCompanyField
          name="company"
          utilsApi={terminationApi.getUtils}
          resetFieldsOnChange={['employee', 'notice_period_type']}
          required
          {...subAnchor(guideId, 'field.company')}
        />

        {/* Employee */}
        <Col md={6} {...subAnchor(guideId, 'field.employee')}>
          <RHFDropdown
            name="employee"
            type="employee"
            companyId={watchedCompany}
            utilsApi={terminationApi.getUtils}
            required
            autoFetch
          />
        </Col>

        {/* Notice Period Policy */}
        <Col md={6} {...subAnchor(guideId, 'field.notice_period_type')}>
          <RHFDropdown
            name="notice_period_type"
            type="termination_policy"
            companyId={watchedCompany}
            utilsApi={terminationApi.getUtils}
            isClearable={false}
            required
            autoFetch
            onValueChange={(val, opt) => {
              if (opt?.raw?.notice_period_days !== undefined) {
                setValue('actual_notice_period_days', opt.raw.notice_period_days);
              }
            }}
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

        {/* Initiated By */}
        <Col md={6} {...subAnchor(guideId, 'field.initiated_by')}>
          <RHFDropdown
            name="initiated_by"
            type="initiated_by"
            utilsApi={terminationApi.getUtils}
            required
          />
        </Col>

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
