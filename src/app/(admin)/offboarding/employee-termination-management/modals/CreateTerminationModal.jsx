'use client';

import React, { useMemo, useEffect, useState } from 'react';
import { Row, Col } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@/utils/zodResolver';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import DateBadge from '@/components/ui/DateBadge';
import CrudModal from '@/components/crud/CrudModal';
import {
  RHFCompanyFilter,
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
  const [activeCompany, setActiveCompany] = useState(
    companyId || preselectedCompany || ''
  );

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
        {/* Company Context */}
        <Col md={12}>
          <RHFCompanyFilter
            options={companies}
            value={activeCompany}
            disabled
          />
        </Col>

        {/* Employee Dropdown */}
        <Col md={12}>
          <RHFDropdown
            name="employee"
            type="employee"
            utilsApi={terminationApi.getUtils}
            companyId={activeCompany}
            placeholder="Search & Select Employee by Name or ID..."
            required
            onValueChange={(val, opt) => {
              const empCompany = opt?.raw?.company_id || opt?.raw?.company;
              if (empCompany && !activeCompany) {
                setActiveCompany(String(typeof empCompany === 'object' ? empCompany.id : empCompany));
              }
            }}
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
