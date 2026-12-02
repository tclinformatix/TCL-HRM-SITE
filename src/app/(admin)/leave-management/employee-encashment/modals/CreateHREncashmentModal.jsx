'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Row, Col, Alert, Spinner } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import {
  CrudModal,
  AppBadge,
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
  const [encashableError, setEncashableError] = useState(false);

  const form = useForm({
    resolver: zodResolver(createHREncashmentSchema),
    defaultValues: {
      company: '',
      employee: '',
      number_of_days_requested: 1,
      employee_comments: '',
    },
  });

  const { reset, watch, setValue } = form;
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
      setEncashableError(false);
    }
  }, [show, reset]);

  // Fetch encashable calculation whenever employee and company are both selected
  useEffect(() => {
    if (!show || !watchedCompany || !watchedEmployee) {
      setEncashable(null);
      setEncashableError(false);
      setEncashableLoading(false);
      return;
    }

    let isMounted = true;
    setEncashable(null);
    setEncashableLoading(true);
    setEncashableError(false);

    hrEncashmentApi
      .getEncashable({
        company_id: watchedCompany,
        employee_id: watchedEmployee,
      })
      .then((res) => {
        if (!isMounted) return;
        const data = res?.encashable || null;
        setEncashable(data);
        if (!data) setEncashableError(true);
      })
      .catch(() => {
        if (!isMounted) return;
        setEncashable(null);
        setEncashableError(true);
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
  const isEligibilityUnavailable =
    !watchedCompany || !watchedEmployee || encashableLoading || !encashable;
  const isInputsDisabled = isEligibilityUnavailable || isIneligible;

  const estimatedAmount = useMemo(() => {
    if (isInputsDisabled) return 0;
    const days = Number(watchedDays) || 0;
    return days * salaryPerDay;
  }, [isInputsDisabled, watchedDays, salaryPerDay]);

  const isExceedingLimit = maxDays > 0 && Number(watchedDays) > maxDays;

  const handleSubmit = (values) => {
    if (isInputsDisabled || isExceedingLimit) return;
    const payload = {
      employee: values.employee,
      number_of_days_requested: Number(values.number_of_days_requested),
      employee_comments: values.employee_comments ? values.employee_comments.trim() : '',
    };
    if (values.company) {
      payload.company = values.company;
    }
    onSubmit(payload, form);
  };

  const isSubmitDisabled =
    submitting ||
    isInputsDisabled ||
    !watchedDays ||
    Number(watchedDays) <= 0 ||
    isExceedingLimit;

  const usableBalance = encashable?.usable_balance ?? encashable?.earned_leave_balance;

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
          resetFieldsOnChange={['employee']}
          onValueChange={() => {
            setValue('number_of_days_requested', 1, { shouldDirty: false });
          }}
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
            onValueChange={() => {
              setValue('number_of_days_requested', 1, { shouldDirty: false });
            }}
            required
          />
        </Col>

        {/* Encashable Loading Indicator */}
        {encashableLoading && (
          <Col xs={12}>
            <div className="p-3 text-center text-muted bg-body-tertiary rounded-2 border">
              <Spinner animation="border" size="sm" className="me-2" />
              Calculating employee leave balance & encashment eligibility...
            </div>
          </Col>
        )}

        {/* Encashable Fetch Error */}
        {!encashableLoading && encashableError && watchedCompany && watchedEmployee && (
          <Col xs={12}>
            <Alert variant="danger" className="py-2 px-3 fs-12 mb-0 d-flex align-items-center gap-2">
              <IconifyIcon icon="solar:danger-triangle-broken" className="fs-18 flex-shrink-0" />
              <span>
                Unable to load encashment eligibility for the selected employee. Please verify company policy setup or try again.
              </span>
            </Alert>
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

        {/* Employee Policy Summary Card (shown even when restricted so HR can see why) */}
        {encashable && !encashableLoading && (
          <Col xs={12} {...guideAnchor('hr-encashment.create.field.policy_summary')}>
            <div className="p-3 rounded-2 bg-body-tertiary border">
              <div className="d-flex align-items-center justify-content-between gap-2 mb-2 flex-wrap">
                <div className="d-flex align-items-center gap-2">
                  <IconifyIcon icon="solar:calculator-broken" className="text-primary fs-18" />
                  <span className="fw-semibold fs-13 text-body">
                    Employee Encashment Eligibility & Metrics
                  </span>
                </div>
                {!isIneligible ? (
                  <AppBadge variant="success" className="fs-11">
                    Eligible
                  </AppBadge>
                ) : (
                  <AppBadge variant="warning" className="fs-11">
                    Policy Restricted
                  </AppBadge>
                )}
              </div>
              <Row className="g-2">
                <Col sm={6} md={encashable.requests_remaining !== undefined ? 3 : 4}>
                  <div className="border rounded bg-body p-2">
                    <span className="text-muted fs-11 d-block">Usable Earned Balance</span>
                    <span className="fw-semibold fs-13 font-monospace text-body">
                      {usableBalance !== undefined && usableBalance !== null
                        ? `${usableBalance} Days`
                        : '—'}
                    </span>
                  </div>
                </Col>
                <Col sm={6} md={encashable.requests_remaining !== undefined ? 3 : 4}>
                  <div className="border rounded bg-body p-2">
                    <span className="text-muted fs-11 d-block">Max Encashable Days</span>
                    <span className="fw-semibold fs-13 font-monospace text-primary">
                      {maxDays} Days
                    </span>
                  </div>
                </Col>
                <Col sm={6} md={encashable.requests_remaining !== undefined ? 3 : 4}>
                  <div className="border rounded bg-body p-2">
                    <span className="text-muted fs-11 d-block">Salary Rate / Day</span>
                    <span className="fw-semibold fs-13 font-monospace text-success">
                      {formatCurrency(salaryPerDay)}
                    </span>
                  </div>
                </Col>
                {encashable.requests_remaining !== undefined && (
                  <Col sm={6} md={3}>
                    <div className="border rounded bg-body p-2">
                      <span className="text-muted fs-11 d-block">Requests Left</span>
                      <span className="fw-semibold fs-13 font-monospace text-body">
                        {encashable.requests_remaining}
                      </span>
                    </div>
                  </Col>
                )}
              </Row>
            </div>
          </Col>
        )}

        {/* Limit Exceeded Warning */}
        {isExceedingLimit && !isInputsDisabled && (
          <Col xs={12}>
            <Alert variant="danger" className="py-2 px-3 fs-12 mb-0 d-flex align-items-center gap-2">
              <IconifyIcon icon="solar:danger-triangle-bold" className="fs-18 flex-shrink-0" />
              <span>
                Requested days cannot exceed the employee&apos;s maximum encashable limit ({maxDays}{' '}
                {maxDays === 1 ? 'day' : 'days'}).
              </span>
            </Alert>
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
            disabled={isInputsDisabled}
            required
            helperText={maxDays > 0 && !isInputsDisabled ? `Maximum encashable: ${maxDays} days` : undefined}
          />
        </Col>

        {/* Estimated Gross Payout */}
        <Col md={6} {...guideAnchor('hr-encashment.create.field.payout')}>
          <div className="form-group">
            <label className="form-label fs-12 fw-medium text-muted">
              Estimated Total Payout
            </label>
            <div className="form-control bg-body-tertiary border d-flex align-items-center justify-content-between">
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
            disabled={isInputsDisabled}
            placeholder="Add any comments or justification for HR record..."
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
