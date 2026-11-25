'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Row, Col, Alert, Spinner } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import {
  CrudModal,
  RHFCompanyField,
  RHFDropdown,
  RHFNumberInput,
  RHFTextarea,
  formatCurrency,
  IconifyIcon,
  zodResolver,
} from '@/core';
import { createHREncashmentSchema } from '../config/form.config';
import { hrEncashmentApi } from '../utils/hrEncashmentApi';
import { guideAnchor } from '@/guidance/anchor';

/**
 * Modern Create Employee Encashment Request Modal (HR View).
 * Complies with Mode B (Dedicated Modals via <CrudModal /> + @/core inputs)
 * and the Autonomous Company Protocol.
 */
export default function CreateHREncashmentModal({
  show,
  onHide,
  onSubmit,
  submitting = false,
  guideId = 'hr-encashment.create',
}) {
  const [encashable, setEncashable] = useState(null);
  const [encashableLoading, setEncashableLoading] = useState(false);

  const form = useForm({
    resolver: zodResolver(createHREncashmentSchema),
    defaultValues: {
      company: '',
      employee: '',
      number_of_days_requested: 1,
      employee_comments: '',
    },
  });

  const { reset, watch } = form;
  const watchedCompany = watch('company');
  const watchedEmployee = watch('employee');
  const watchedDays = watch('number_of_days_requested');

  // Reset form when modal opens
  useEffect(() => {
    if (show) {
      reset({
        company: '',
        employee: '',
        number_of_days_requested: 1,
        employee_comments: '',
      });
      setEncashable(null);
    }
  }, [show, reset]);

  // Fetch encashable calculation whenever employee or company changes
  useEffect(() => {
    if (!show || !watchedEmployee) {
      setEncashable(null);
      return;
    }

    let isMounted = true;
    setEncashableLoading(true);

    hrEncashmentApi
      .getEncashable({
        company_id: watchedCompany,
        employee_id: watchedEmployee,
      })
      .then((res) => {
        if (isMounted) {
          setEncashable(res?.encashable || null);
        }
      })
      .catch(() => {
        if (isMounted) {
          setEncashable(null);
        }
      })
      .finally(() => {
        if (isMounted) {
          setEncashableLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [show, watchedCompany, watchedEmployee]);

  const maxDays = encashable?.max_encashable_days ?? 0;
  const salaryPerDay = encashable?.salary_per_day ?? 0;

  const policyErrorMsg = useMemo(() => {
    if (!encashable) return '';
    if (encashable.open_request_id) {
      return `Employee already has an active encashment request in progress (#${encashable.open_request_id}).`;
    }
    if (encashable.requests_remaining !== undefined && encashable.requests_remaining <= 0) {
      return 'Employee has reached the maximum allowed encashment requests for this year.';
    }
    if (encashable.can_encash === false) {
      return encashable.reasons && encashable.reasons.length > 0
        ? encashable.reasons.join(' ')
        : 'Employee is not eligible for leave encashment under current policy.';
    }
    if (maxDays <= 0) {
      return 'Not enough earned leave balance to encash under the company policy.';
    }
    return '';
  }, [encashable, maxDays]);

  const isIneligible = Boolean(encashable && policyErrorMsg);

  const estimatedAmount = useMemo(() => {
    if (isIneligible) return 0;
    const days = Number(watchedDays) || 0;
    return days * salaryPerDay;
  }, [isIneligible, watchedDays, salaryPerDay]);

  const isExceedingLimit = maxDays > 0 && Number(watchedDays) > maxDays;

  const handleSubmit = (values) => {
    if (isIneligible || isExceedingLimit) return;
    const payload = {
      employee: values.employee,
      number_of_days_requested: Number(values.number_of_days_requested),
      employee_comments: values.employee_comments ? values.employee_comments.trim() : '',
    };
    if (values.company) {
      payload.company = values.company;
    }
    onSubmit(payload);
  };

  const isSubmitDisabled =
    submitting ||
    !watchedEmployee ||
    encashableLoading ||
    isIneligible ||
    !watchedDays ||
    Number(watchedDays) <= 0 ||
    isExceedingLimit;

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Create Employee Encashment Request"
      size="lg"
      form={form}
      onSubmit={handleSubmit}
      submitting={submitting}
      submitLabel="Create Request"
      submitDisabled={isSubmitDisabled}
      guideId={guideId}
    >
      <Row className="g-3">
        {/* Company Field (autonomously solved via RHFCompanyField) */}
        <RHFCompanyField
          name="company"
          utilsApi={hrEncashmentApi.getUtils}
          required
        />

        {/* Employee Dropdown */}
        <Col md={12} {...guideAnchor('hr-encashment.create.field.employee')}>
          <RHFDropdown
            name="employee"
            type="employee"
            label="Employee"
            companyId={watchedCompany}
            utilsApi={hrEncashmentApi.getUtils}
            required
          />
        </Col>

        {/* Encashable Loading Indicator */}
        {encashableLoading && (
          <Col xs={12}>
            <div className="p-3 text-center text-muted bg-light rounded-2 border">
              <Spinner animation="border" size="sm" className="me-2" />
              Calculating employee leave balance & encashment eligibility...
            </div>
          </Col>
        )}

        {/* Policy Ineligibility Warning */}
        {policyErrorMsg && (
          <Col xs={12}>
            <Alert variant="warning" className="py-2 px-3 fs-12 mb-0 d-flex align-items-center gap-2">
              <IconifyIcon icon="solar:shield-warning-broken" className="fs-18 flex-shrink-0" />
              <span>{policyErrorMsg}</span>
            </Alert>
          </Col>
        )}

        {/* Employee Policy Summary Card */}
        {encashable && !encashableLoading && !isIneligible && (
          <Col xs={12} {...guideAnchor('hr-encashment.create.field.policy_summary')}>
            <div className="p-3 rounded-2 bg-light border">
              <div className="d-flex align-items-center gap-2 mb-2">
                <IconifyIcon icon="solar:calculator-broken" className="text-primary fs-18" />
                <span className="fw-semibold fs-13 text-dark">
                  Employee Encashment Eligibility & Metrics
                </span>
              </div>
              <Row className="g-2">
                <Col md={4}>
                  <div className="border rounded bg-white p-2">
                    <span className="text-muted fs-11 d-block">Earned Leave Balance</span>
                    <span className="fw-semibold fs-13 font-monospace text-dark">
                      {encashable.earned_leave_balance ?? '—'} Days
                    </span>
                  </div>
                </Col>
                <Col md={4}>
                  <div className="border rounded bg-white p-2">
                    <span className="text-muted fs-11 d-block">Max Encashable Days</span>
                    <span className="fw-semibold fs-13 font-monospace text-primary">
                      {maxDays} Days
                    </span>
                  </div>
                </Col>
                <Col md={4}>
                  <div className="border rounded bg-white p-2">
                    <span className="text-muted fs-11 d-block">Salary Rate / Day</span>
                    <span className="fw-semibold fs-13 font-monospace text-success">
                      {formatCurrency(salaryPerDay)}
                    </span>
                  </div>
                </Col>
              </Row>
            </div>
          </Col>
        )}

        {/* Number of Days Requested */}
        <Col md={6} {...guideAnchor('hr-encashment.create.field.number_of_days_requested')}>
          <RHFNumberInput
            name="number_of_days_requested"
            label="Days Requested"
            min={1}
            max={maxDays > 0 ? maxDays : undefined}
            step={1}
            required
            helperText={maxDays > 0 ? `Maximum encashable: ${maxDays} days` : undefined}
          />
        </Col>

        {/* Estimated Gross Payout */}
        <Col md={6} {...guideAnchor('hr-encashment.create.field.payout')}>
          <div className="form-group">
            <label className="form-label fs-12 fw-medium text-muted">
              Estimated Total Payout
            </label>
            <div className="form-control bg-light border d-flex align-items-center justify-content-between">
              <span className="fs-11 text-muted">Estimated Amount:</span>
              <span className="fw-semibold font-monospace text-success fs-14">
                {formatCurrency(estimatedAmount)}
              </span>
            </div>
          </div>
        </Col>

        {/* Remarks / Justification */}
        <Col xs={12} {...guideAnchor('hr-encashment.create.field.employee_comments')}>
          <RHFTextarea
            name="employee_comments"
            label="Comments / Notes"
            rows={3}
            maxLength={500}
            placeholder="Add any comments or justification for HR record..."
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
