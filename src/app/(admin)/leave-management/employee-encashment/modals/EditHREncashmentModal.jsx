'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import { Row, Col, Alert } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import {
  CrudModal,
  RHFNumberInput,
  RHFTextarea,
  formatCurrency,
  IconifyIcon,
  zodResolver,
  subAnchor,
} from '@/core';
import { editHREncashmentSchema } from '../config/form.config';
import { hrEncashmentApi } from '../utils/hrEncashmentApi';

/**
 * Modern Edit Employee Encashment Request Modal (HR View).
 * Complies with Mode B (Dedicated Modals via <CrudModal /> + @/core inputs).
 */
export default function EditHREncashmentModal({
  show,
  onHide,
  onSubmit,
  record = null,
  encashable: propEncashable = null,
  submitting = false,
  guideId = 'hr-encashment/detail.edit',
}) {
  const searchParams = useSearchParams();
  const urlCompanyId = searchParams?.get('company_id') || '';

  const [fetchedEncashable, setFetchedEncashable] = useState(null);
  const [encashableLoading, setEncashableLoading] = useState(false);

  const form = useForm({
    resolver: zodResolver(editHREncashmentSchema),
    defaultValues: {
      number_of_days_requested: 1,
      employee_comments: '',
    },
  });

  const { reset, watch } = form;
  const watchedDays = watch('number_of_days_requested');

  // Load employee's encashable metrics on show if not passed from parent
  useEffect(() => {
    if (!show || !record) {
      setFetchedEncashable(null);
      setEncashableLoading(false);
      return;
    }

    reset({
      number_of_days_requested: record.number_of_days_requested || 1,
      employee_comments: record.employee_comments || '',
    });

    if (propEncashable) {
      setEncashableLoading(false);
      return;
    }

    const empId = record?.employee_details?.employee_id || record?.employee_id;
    const compId =
      record?.company_id ||
      (typeof record?.company === 'object' ? record?.company?.id : record?.company) ||
      record?.employee_details?.company_id ||
      urlCompanyId ||
      undefined;

    if (!empId) return;

    let isMounted = true;
    setEncashableLoading(true);
    setFetchedEncashable(null);

    hrEncashmentApi
      .getEncashable({ company_id: compId, employee_id: empId })
      .then((res) => {
        if (isMounted) setFetchedEncashable(res?.encashable || null);
      })
      .catch(() => {
        if (isMounted) setFetchedEncashable(null);
      })
      .finally(() => {
        if (isMounted) setEncashableLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [show, record, propEncashable, urlCompanyId, reset]);

  const encashable = propEncashable || fetchedEncashable;
  const hasMaxLimit =
    encashable?.max_encashable_days !== undefined && encashable?.max_encashable_days !== null;
  const maxDays = hasMaxLimit ? Number(encashable.max_encashable_days) : 0;
  const salaryPerDay = encashable?.salary_per_day ?? 0;

  const estimatedAmount = useMemo(() => {
    const days = Number(watchedDays) || 0;
    return days * salaryPerDay;
  }, [watchedDays, salaryPerDay]);

  const isExceedingLimit = hasMaxLimit && Number(watchedDays) > maxDays;
  const isDaysUnchanged = Number(watchedDays) === Number(record?.number_of_days_requested);

  const handleSubmit = (values) => {
    if (encashableLoading || isExceedingLimit) return;
    onSubmit(
      {
        number_of_days_requested: Number(values.number_of_days_requested),
        employee_comments: values.employee_comments ? values.employee_comments.trim() : '',
      },
      form
    );
  };

  const emp = record?.employee_details || {};

  const isSubmitDisabled =
    submitting ||
    encashableLoading ||
    !watchedDays ||
    Number(watchedDays) <= 0 ||
    isExceedingLimit;

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={`Edit Encashment Request #${record?.id || ''}`}
      size="lg"
      form={form}
      onSubmit={handleSubmit}
      submitting={submitting}
      loading={encashableLoading}
      submitLabel="Save Changes"
      submitDisabled={isSubmitDisabled}
      guideId={guideId}
    >
      <Row className="g-3">
        {/* Employee Context Preview Banner */}
        {emp.employee_id && (
          <Col xs={12}>
            <div className="p-2 px-3 rounded-2 bg-body-tertiary border d-flex align-items-center justify-content-between flex-wrap gap-2">
              <span className="fs-12 text-muted">
                Employee: <strong className="text-body">{emp.employee_full_name}</strong> ({emp.employee_id})
              </span>
              <span className="fs-12 text-muted">
                {[emp.employee_department_name, emp.employee_designation_name].filter(Boolean).join(' • ')}
              </span>
            </div>
          </Col>
        )}

        {/* Encashable Eligibility Preview */}
        {encashable && (
          <Col xs={12}>
            <div className="p-2 px-3 rounded-2 bg-body-tertiary border d-flex align-items-center justify-content-between flex-wrap gap-2">
              <span className="fs-12 text-muted">
                Max Encashable Days: <strong className="text-primary font-monospace">{maxDays} Days</strong>
              </span>
              <span className="fs-12 text-muted">
                Daily Salary Rate: <strong className="text-success font-monospace">{formatCurrency(salaryPerDay)}</strong>
              </span>
            </div>
          </Col>
        )}

        {/* Limit Warning */}
        {isExceedingLimit && (
          <Col xs={12}>
            <Alert variant="danger" className="py-2 px-3 fs-12 mb-0 d-flex align-items-center gap-2">
              <IconifyIcon icon="solar:shield-warning-broken" className="fs-18 flex-shrink-0" />
              <span>Requested days cannot exceed the maximum encashable limit ({maxDays} days).</span>
            </Alert>
          </Col>
        )}

        {/* Days Requested */}
        <Col md={6} {...subAnchor(guideId, 'field.number_of_days_requested')}>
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

        {/* Estimated Amount */}
        <Col md={6}>
          <div className="form-group">
            <label className="form-label fs-12 fw-medium text-muted">
              Estimated Total Payout
            </label>
            <div className="form-control bg-body-tertiary border d-flex align-items-center justify-content-between">
              <span className="fs-11 text-muted">Estimated Amount:</span>
              <span className="fw-semibold font-monospace text-success fs-14">
                {salaryPerDay > 0
                  ? formatCurrency(estimatedAmount)
                  : isDaysUnchanged
                    ? formatCurrency(record?.total_amount_encashed ?? 0)
                    : 'Unavailable'}
              </span>
            </div>
          </div>
        </Col>

        {/* Remarks / Justification */}
        <Col xs={12} {...subAnchor(guideId, 'field.employee_comments')}>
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
