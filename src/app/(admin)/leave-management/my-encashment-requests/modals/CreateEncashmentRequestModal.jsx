'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Row, Col, Alert, Spinner } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import {
  CrudModal,
  AppBadge,
  RHFNumberInput,
  RHFTextarea,
  formatCurrency,
  IconifyIcon,
  zodResolver,
} from '@/core';
import { encashmentRequestSchema } from '../config/form.config';
import { employeeEncashmentApi } from '../utils/employeeEncashmentApi';
import { guideAnchor } from '@/guidance/anchor';

export default function CreateEncashmentRequestModal({
  show,
  onHide,
  onSubmit,
  encashable: propEncashable = null,
  encashableLoading = false,
  submitting = false,
  guideId = 'employee-encashment.create',
}) {
  const [fetchedEncashable, setFetchedEncashable] = useState(null);
  const [fetchingEncashable, setFetchingEncashable] = useState(false);
  const [encashableError, setEncashableError] = useState(false);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (!show) {
      setFetchingEncashable(false);
      setEncashableError(false);
      return;
    }
    if (propEncashable || encashableLoading) {
      setFetchingEncashable(false);
      setEncashableError(false);
      return;
    }

    let isMounted = true;
    setFetchingEncashable(true);
    setEncashableError(false);

    employeeEncashmentApi
      .getEncashable()
      .then((res) => {
        if (!isMounted) return;
        const data = res?.encashable || null;
        setFetchedEncashable(data);
        if (!data) setEncashableError(true);
      })
      .catch(() => {
        if (!isMounted) return;
        setFetchedEncashable(null);
        setEncashableError(true);
      })
      .finally(() => {
        if (isMounted) setFetchingEncashable(false);
      });

    return () => {
      isMounted = false;
    };
  }, [show, propEncashable, encashableLoading]);

  const encashable = propEncashable || fetchedEncashable;
  const isLoadingEncashable = Boolean(encashableLoading || fetchingEncashable);
  const isEligibilityUnavailable = isLoadingEncashable || !encashable;
  const maxDays = encashable?.max_encashable_days ?? 0;
  const salaryPerDay = encashable?.salary_per_day ?? 0;

  const policyErrorMsg = useMemo(() => {
    if (!encashable) return '';
    if (encashable.open_request_id) {
      return `You already have an active encashment request in progress (#${encashable.open_request_id}). Please wait until it is processed.`;
    }
    if (encashable.requests_remaining !== undefined && encashable.requests_remaining <= 0) {
      return 'You have reached the maximum allowed encashment requests for this year.';
    }
    if (encashable.can_encash === false) {
      return encashable.reasons && encashable.reasons.length > 0
        ? encashable.reasons.join(' ')
        : 'Not eligible for leave encashment under the company policy.';
    }
    if (maxDays <= 0) {
      return 'Not enough earned leave balance to encash under the company policy.';
    }
    return '';
  }, [encashable, maxDays]);

  const isIneligible = Boolean(encashable && policyErrorMsg);
  const isFormDisabled = isEligibilityUnavailable || isIneligible;

  const form = useForm({
    resolver: zodResolver(encashmentRequestSchema),
    defaultValues: {
      number_of_days_requested: 1,
      employee_comments: '',
    },
  });

  const { reset, watch } = form;
  const watchedDays = watch('number_of_days_requested');

  useEffect(() => {
    if (show && !wasOpenRef.current) {
      reset({
        number_of_days_requested: 1,
        employee_comments: '',
      });
    }
    wasOpenRef.current = show;
  }, [show, reset]);

  const estimatedAmount = useMemo(() => {
    if (isFormDisabled) return 0;
    const days = Number(watchedDays) || 0;
    return days * salaryPerDay;
  }, [isFormDisabled, watchedDays, salaryPerDay]);

  const isExceedingLimit = maxDays > 0 && Number(watchedDays) > maxDays;

  const handleSubmit = (values) => {
    if (isFormDisabled || isExceedingLimit) return;
    onSubmit(
      {
        number_of_days_requested: Number(values.number_of_days_requested),
        employee_comments: values.employee_comments ? values.employee_comments.trim() : '',
      },
      form
    );
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Request Leave Encashment"
      size="lg"
      form={form}
      onSubmit={handleSubmit}
      submitting={submitting}
      submitLabel="Create Request"
      guideId={guideId}
      submitDisabled={
        submitting ||
        isFormDisabled ||
        isExceedingLimit ||
        !watchedDays ||
        Number(watchedDays) <= 0
      }
    >
      <Row className="g-3">
        {isLoadingEncashable && (
          <Col xs={12}>
            <div className="p-3 text-center text-muted bg-light rounded-2 border">
              <Spinner animation="border" size="sm" className="me-2" />
              Checking your earned leave balance and encashment eligibility...
            </div>
          </Col>
        )}

        {!isLoadingEncashable && !encashable && (
          <Col xs={12}>
            <Alert variant="warning" className="py-2 px-3 fs-12 mb-0 d-flex align-items-center gap-2">
              <IconifyIcon icon="solar:danger-triangle-broken" className="fs-18 flex-shrink-0" />
              <span>
                {encashableError
                  ? 'Unable to load your encashment eligibility right now. Please close and try again.'
                  : 'Encashment policy eligibility is currently unavailable for your profile.'}
              </span>
            </Alert>
          </Col>
        )}

        {/* Encashment Policy Quick Context */}
        {encashable && !isLoadingEncashable && (
          <Col {...guideAnchor('employee-encashment.create.field.policy_summary')} xs={12}>
            <div className="p-3 rounded-2 bg-light border">
              <div className="d-flex align-items-center justify-content-between mb-2">
                <span className="fs-12 fw-semibold text-muted text-uppercase">
                  Current Policy & Balance Details
                </span>
                {encashable.can_encash ? (
                  <AppBadge variant="success" soft className="fs-11">
                    Eligible
                  </AppBadge>
                ) : (
                  <AppBadge variant="warning" soft className="fs-11">
                    Policy Restricted
                  </AppBadge>
                )}
              </div>

              <Row className="g-2 text-center text-sm-start">
                <Col xs={6} sm={4}>
                  <span className="text-muted fs-11 d-block">Usable Earned Balance</span>
                  <strong className="fs-13 font-monospace">{encashable.usable_balance ?? 0} Days</strong>
                </Col>
                <Col xs={6} sm={4}>
                  <span className="text-muted fs-11 d-block">Max Encashable</span>
                  <strong className="fs-13 font-monospace text-primary">{encashable.max_encashable_days ?? 0} Days</strong>
                </Col>
                <Col xs={12} sm={4}>
                  <span className="text-muted fs-11 d-block">Daily Rate</span>
                  <strong className="fs-13 font-monospace">{formatCurrency(salaryPerDay)}</strong>
                </Col>
              </Row>

              {!encashable.can_encash && encashable.reasons?.length > 0 && (
                <div className="mt-2 pt-2 border-top fs-11 text-warning-emphasis">
                  <div className="fw-semibold mb-1">Notice:</div>
                  <ul className="mb-0 ps-3">
                    {encashable.reasons.map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </Col>
        )}

        {policyErrorMsg && (
          <Col xs={12}>
            <Alert variant="danger" className="py-2 px-3 fs-12 mb-0">
              {policyErrorMsg}
            </Alert>
          </Col>
        )}

        {/* Number of Days Requested */}
        <Col {...guideAnchor('employee-encashment.create.field.number_of_days_requested')} md={6}>
          <div className="d-flex align-items-center justify-content-between mb-1">
            <label htmlFor="encashment-create-days" className="form-label mb-0 fs-13 fw-semibold">
              Number of Days Requested <span className="text-danger">*</span>
            </label>
            {maxDays > 0 && !isFormDisabled && (
              <AppBadge variant={isExceedingLimit ? 'danger' : 'primary'} soft={!isExceedingLimit} className="fs-11">
                Max Allowed: {maxDays} {maxDays === 1 ? 'day' : 'days'}
              </AppBadge>
            )}
          </div>
          <RHFNumberInput
            id="encashment-create-days"
            name="number_of_days_requested"
            min={1}
            max={maxDays > 0 ? maxDays : undefined}
            step={1}
            disabled={isFormDisabled}
            required
          />

          {isIneligible ? (
            <div className="mt-1 p-1 px-2 rounded-2 d-flex align-items-center gap-1 fs-11 bg-danger-subtle text-danger border border-danger-subtle">
              <IconifyIcon icon="solar:forbidden-circle-bold" className="flex-shrink-0" width={14} height={14} />
              <span>You cannot request leave encashment under policy limits.</span>
            </div>
          ) : isExceedingLimit ? (
            <div className="mt-1 p-2 rounded-2 d-flex align-items-center gap-1 fs-12 fw-semibold bg-danger-subtle text-danger border border-danger-subtle">
              <IconifyIcon icon="solar:danger-triangle-bold" className="flex-shrink-0" width={16} height={16} />
              <span>
                Limit exceeded! You can only request up to <strong>{maxDays} {maxDays === 1 ? 'day' : 'days'}</strong>.
              </span>
            </div>
          ) : maxDays > 0 && !isFormDisabled ? (
            <div className="mt-1 p-1 px-2 rounded-2 d-flex align-items-center gap-1 fs-11 bg-info-subtle text-info border border-info-subtle">
              <IconifyIcon icon="solar:info-circle-bold" className="flex-shrink-0" width={14} height={14} />
              <span>
                Policy limit: You can request up to <strong>{maxDays} {maxDays === 1 ? 'day' : 'days'}</strong>.
              </span>
            </div>
          ) : null}
        </Col>

        {/* Estimated Encashment Amount */}
        <Col {...guideAnchor('employee-encashment.create.field.payout')} md={6}>
          <div className="mb-1">
            <span className="fs-13 fw-semibold">Estimated Encashment Payout</span>
          </div>
          <div className="p-2 border rounded-2 bg-light d-flex align-items-center justify-content-between" style={{ minHeight: '38px' }}>
            <span className="text-muted fs-12">Estimated Total:</span>
            <span className="fw-bold font-monospace text-success fs-14">
              {formatCurrency(estimatedAmount)}
            </span>
          </div>
          <small className="text-muted fs-11 d-block mt-1">
            Valued at {formatCurrency(salaryPerDay)} / day. Subject to final review and tax deductions.
          </small>
        </Col>

        {/* Employee Comments */}
        <Col {...guideAnchor('employee-encashment.create.field.employee_comments')} xs={12}>
          <RHFTextarea
            name="employee_comments"
            label="Employee Remarks / Comments"
            rows={3}
            placeholder="Add any specific comments or reason for your encashment request..."
            maxLength={500}
            disabled={isFormDisabled}
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
