'use client';

import React, { useMemo, useEffect } from 'react';
import { Row, Col } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@/utils/zodResolver';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import StatusBadge from '@/components/ui/StatusBadge';
import DateBadge from '@/components/ui/DateBadge';
import CrudModal from '@/components/crud/CrudModal';
import {
  RHFDropdown,
  RHFTextInput,
  RHFNumberInput,
  RHFCurrencyInput,
  RHFTextarea,
  RHFDatePicker,
  RHFCheckbox,
  RHFFileInput,
} from '@/components/form/rhf';
import { terminationApi } from '../utils/terminationApi';
import { editTerminationSchema } from '../schemas/terminationSchema';
import { TERMINATION_CONFIG } from '../config/module.config';
import { applyServerErrors } from '@/utils/applyServerErrors';
import { showToast } from '@/utils/toast';

const MUTUAL_TYPES = ['mutual_agreement', 'early_retirement', 'voluntary_redundancy'];

export default function EditTerminationModal({
  show,
  onHide,
  record,
  companyId: propCompanyId,
  onSubmit: parentOnSubmit,
  submitting: parentSubmitting = false,
  onSuccess,
}) {
  const queryClient = useQueryClient();

  const rawCompany =
    propCompanyId ||
    record?.company_id ||
    (typeof record?.company === 'object' ? record?.company?.id : record?.company) ||
    record?.employee_details?.company_id ||
    (typeof record?.employee_details?.company === 'object'
      ? record?.employee_details?.company?.id
      : record?.employee_details?.company) ||
    '';
  const companyId = rawCompany ? String(rawCompany) : '';

  const defaultValues = useMemo(() => {
    const rawPolicy = record?.notice_period_type ?? record?.termination_policy;
    const policyId =
      rawPolicy && typeof rawPolicy === 'object' && rawPolicy.id !== undefined
        ? String(rawPolicy.id)
        : rawPolicy !== null && rawPolicy !== undefined
          ? String(rawPolicy)
          : '';

    const days =
      record?.actual_notice_period_days !== null && record?.actual_notice_period_days !== undefined
        ? Number(record.actual_notice_period_days)
        : record?.standard_notice_period_days !== null && record?.standard_notice_period_days !== undefined
          ? Number(record.standard_notice_period_days)
          : 30;

    return {
      employee: record?.employee || '',
      termination_type: record?.termination_type || 'termination_by_company',
      termination_reason: record?.termination_reason || 'performance_issues',
      reason_details: record?.reason_details || '',
      initiated_by: record?.initiated_by || 'hr_department',
      notice_period_type: policyId,
      actual_notice_period_days: days,
      notice_period_start_date: record?.notice_period_start_date || '',
      payment_in_lieu_amount:
        record?.payment_in_lieu_amount !== null && record?.payment_in_lieu_amount !== undefined
          ? String(record.payment_in_lieu_amount)
          : '',
      settlement_amount:
        record?.settlement_amount !== null && record?.settlement_amount !== undefined
          ? String(record.settlement_amount)
          : '',
      employee_agreement: Boolean(record?.employee_agreement),
      employee_comments: record?.employee_comments || '',
      termination_letter: null,
      supporting_documents: null,
    };
  }, [record]);

  const form = useForm({
    resolver: zodResolver(editTerminationSchema),
    defaultValues,
  });

  const { watch, setValue, register, reset, setError } = form;
  const watchedType = watch('termination_type');
  const watchedReason = watch('termination_reason');
  const watchedStartDate = watch('notice_period_start_date');
  const watchedDays = watch('actual_notice_period_days');

  useEffect(() => {
    if (show && record) {
      reset(defaultValues);
    }
  }, [show, record, reset, defaultValues]);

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
    mutationFn: (formData) => terminationApi.update(record.id, formData),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [TERMINATION_CONFIG.queryKey] });
      queryClient.invalidateQueries({ queryKey: [TERMINATION_CONFIG.queryKey, 'details', record?.id] });
      showToast('Termination record updated successfully.', 'success');
      onHide();
      onSuccess?.(data);
    },
    onError: (err) => {
      const fieldErrorsApplied = applyServerErrors(err, setError);
      if (!fieldErrorsApplied) {
        showToast(err.message || 'Failed to update termination record.', 'danger');
      }
    },
  });

  const handleSubmit = (values) => {
    const data = new FormData();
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
      parentOnSubmit(record.id, data);
    } else {
      mutation.mutate(data);
    }
  };

  const isSubmitting = mutation.isPending || parentSubmitting;

  if (!record) return null;

  const emp = record.employee_details || {};
  const fullName = emp.employee_full_name || emp.name || 'Employee';
  const employeeId = emp.employee_id || '';

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Edit Termination Record"
      size="lg"
      form={form}
      onSubmit={handleSubmit}
      submitting={isSubmitting}
      submitLabel="Save Changes"
      submitIcon="solar:diskette-broken"
    >
      <Row className="g-3">
        {/* Read-Only Employee Header Banner */}
        <Col md={12}>
          <div className="p-2 px-3 rounded bg-body-secondary border d-flex align-items-center justify-content-between">
            <div>
              <span className="fs-13 fw-semibold text-body">{fullName}</span>
              {employeeId && (
                <span className="text-body-secondary fs-12 font-monospace ms-2">({employeeId})</span>
              )}
            </div>
            <StatusBadge
              value={record?.status || 'draft'}
              status_display={record?.status_display || 'Draft'}
            />
          </div>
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
            companyId={companyId}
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
            <div className="p-2 px-3 rounded bg-body-secondary border d-flex align-items-center justify-content-between">
              <span className="fs-13 fw-medium text-body-secondary">
                Calculated Last Working Day:
              </span>
              <DateBadge value={calculatedLastWorkingDay} />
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
              <RHFCheckbox
                name="employee_agreement"
                label="Employee Mutual Agreement Confirmed"
                className="mt-1"
              />
            </Col>
          </>
        )}

        {/* Termination Letter Upload */}
        <Col md={6}>
          <RHFFileInput
            name="termination_letter"
            label="Termination Letter (Optional)"
            accept=".pdf,.doc,.docx,.png,.jpg"
          />
        </Col>

        {/* Supporting Documents Upload */}
        <Col md={6}>
          <RHFFileInput
            name="supporting_documents"
            label="Supporting Documents (Optional)"
            accept=".pdf,.doc,.docx,.png,.jpg"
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
