'use client';

import React, { useMemo, useEffect, useState } from 'react';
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
  RHFCheckbox,
  RHFFileInput,
  showToast,
} from '@/core';
import { terminationApi } from '../utils/terminationApi';
import { terminationSchema } from '../schemas/terminationSchema';
import { TERMINATION_CONFIG } from '../config/module.config';
import { applyServerErrors } from '@/utils/applyServerErrors';

const MUTUAL_TYPES = ['mutual_agreement', 'early_retirement', 'voluntary_redundancy'];

export default function CreateTerminationModal({
  show,
  onHide,
  onSubmit: parentOnSubmit,
  companyId = '',
  submitting: parentSubmitting = false,
  onSuccess,
}) {
  const queryClient = useQueryClient();
  const [activeCompany, setActiveCompany] = useState(companyId || '');

  useEffect(() => {
    if (companyId) {
      setActiveCompany(companyId);
    }
  }, [companyId]);

  useEffect(() => {
    if (companyId || preselectedCompany) {
      setActiveCompany(companyId || preselectedCompany);
    }
  }, [companyId, preselectedCompany]);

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

  const { watch, reset, setError } = form;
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

  const handleSubmit = async (values) => {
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
    if (values.termination_letter instanceof File) {
      data.append('termination_letter', values.termination_letter);
    }
    if (values.supporting_documents instanceof File) {
      data.append('supporting_documents', values.supporting_documents);
    }

    if (typeof parentOnSubmit === 'function') {
      try {
        await parentOnSubmit(data);
      } catch (err) {
        const fieldErrorsApplied = applyServerErrors(err, setError);
        if (!fieldErrorsApplied) {
          showToast(err.message || 'Failed to create termination record.', 'danger');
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
      title="Create Termination Record"
      size="lg"
      form={form}
      onSubmit={handleSubmit}
      submitting={isSubmitting}
      submitLabel="Create Record"
      submitIcon="solar:add-circle-broken"
    >
      <Row className="g-3">
        {/* Company Selector */}
        <Col md={12}>
          <RHFDropdown
            name="company"
            type="company"
            label="Company"
            placeholder="Select Company"
            value={activeCompany}
            onValueChange={(val) => setActiveCompany(val)}
            required
          />
        </Col>

        {/* Employee */}
        <Col md={6}>
          <RHFDropdown
            name="employee"
            type="employee"
            companyId={activeCompany}
            utilsApi={terminationApi.getUtils}
            required
            autoFetch
          />
        </Col>

        {/* Notice Period Policy */}
        <Col md={6}>
          <RHFDropdown
            name="notice_period_type"
            type="termination_policy"
            companyId={activeCompany}
            utilsApi={terminationApi.getUtils}
            required
            autoFetch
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

        {/* Reason Details (Conditional: only if Reason is 'other') */}
        {isOtherReason && (
          <Col md={12}>
            <RHFTextInput
              name="reason_details"
              label="Reason Details"
              placeholder="Provide specific details for termination reason..."
              required
            />
          </Col>
        )}

        {/* Initiated By */}
        <Col md={6}>
          <RHFDropdown
            name="initiated_by"
            type="initiated_by"
            utilsApi={terminationApi.getUtils}
            required
          />
        </Col>

        {/* Notice Period Start Date */}
        <Col md={6}>
          <RHFDatePicker
            name="notice_period_start_date"
            label="Notice Period Start Date"
            required
          />
        </Col>

        {/* Actual Notice Period Days */}
        <Col md={6}>
          <RHFNumberInput
            name="actual_notice_period_days"
            label="Notice Period (Days)"
            placeholder="e.g. 30"
            min={0}
            max={365}
            required
          />
        </Col>

        {/* Calculated Last Working Day Display */}
        <Col md={6} className="d-flex align-items-center">
          <div className="w-100 mt-2">
            <span className="text-muted fs-12 d-block mb-1">Calculated Last Working Day</span>
            <DateBadge value={calculatedLastWorkingDay} />
          </div>
        </Col>

        {/* Payment in Lieu Amount */}
        <Col md={6}>
          <RHFCurrencyInput
            name="payment_in_lieu_amount"
            label="Payment in Lieu (Optional)"
            placeholder="0.00"
            min={0}
          />
        </Col>

        {/* Settlement Amount (Visible on Mutual Types) */}
        {isMutualType && (
          <Col md={6}>
            <RHFCurrencyInput
              name="settlement_amount"
              label="Settlement Amount"
              placeholder="0.00"
              min={0}
            />
          </Col>
        )}

        {/* Employee Mutual Agreement Checkbox (Visible on Mutual Types) */}
        {isMutualType && (
          <Col md={12}>
            <RHFCheckbox
              name="employee_agreement"
              label="Mutual agreement acknowledged by employee"
            />
          </Col>
        )}

        {/* Employee Comments */}
        <Col md={12}>
          <RHFTextarea
            name="employee_comments"
            label="Employee Comments (Optional)"
            placeholder="Any statements or notes from the employee..."
            rows={2}
          />
        </Col>

        {/* Termination Letter Attachment */}
        <Col md={6}>
          <RHFFileInput
            name="termination_letter"
            label="Termination Letter (PDF/Doc)"
            accept=".pdf,.doc,.docx"
          />
        </Col>

        {/* Supporting Documents Attachment */}
        <Col md={6}>
          <RHFFileInput
            name="supporting_documents"
            label="Supporting Documents (Optional)"
            accept=".pdf,.doc,.docx,.png,.jpg"
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
