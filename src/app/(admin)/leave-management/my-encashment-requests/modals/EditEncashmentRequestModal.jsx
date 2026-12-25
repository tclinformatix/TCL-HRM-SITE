'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Row, Col } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import {
  CrudModal,
  AppBadge,
  RHFNumberInput,
  RHFTextarea,
  formatCurrency,
  IconifyIcon,
  zodResolver,
  subAnchor,
} from '@/core';
import { editEncashmentRequestSchema } from '../config/form.config';
import { employeeEncashmentApi } from '../utils/employeeEncashmentApi';

export default function EditEncashmentRequestModal({
  show,
  onHide,
  onSubmit,
  record = null,
  encashable: propEncashable = null,
  submitting = false,
  guideId = 'employee-encashment/detail.edit',
}) {
  const [fetchedEncashable, setFetchedEncashable] = useState(null);
  const [loadingEncashable, setLoadingEncashable] = useState(false);

  useEffect(() => {
    if (!show) {
      setFetchedEncashable(null);
      setLoadingEncashable(false);
      return;
    }
    if (propEncashable) {
      setLoadingEncashable(false);
      return;
    }

    let isMounted = true;
    setLoadingEncashable(true);

    employeeEncashmentApi
      .getEncashable()
      .then((res) => {
        if (isMounted) setFetchedEncashable(res?.encashable || null);
      })
      .catch(() => {
        if (isMounted) setFetchedEncashable(null);
      })
      .finally(() => {
        if (isMounted) setLoadingEncashable(false);
      });

    return () => {
      isMounted = false;
    };
  }, [show, propEncashable]);

  const encashable = propEncashable || fetchedEncashable;
  const hasMaxLimit =
    encashable?.max_encashable_days !== undefined && encashable?.max_encashable_days !== null;
  const maxDays = hasMaxLimit ? Number(encashable.max_encashable_days) : 0;
  const salaryPerDay = encashable?.salary_per_day ?? 0;

  const form = useForm({
    resolver: zodResolver(editEncashmentRequestSchema),
    defaultValues: {
      number_of_days_requested: 1,
      employee_comments: '',
    },
  });

  const { reset, watch } = form;
  const watchedDays = watch('number_of_days_requested');

  useEffect(() => {
    if (show && record) {
      reset({
        number_of_days_requested: record.number_of_days_requested || 1,
        employee_comments: record.employee_comments || '',
      });
    }
  }, [show, record, reset]);

  const estimatedAmount = useMemo(() => {
    const days = Number(watchedDays) || 0;
    return days * salaryPerDay;
  }, [watchedDays, salaryPerDay]);

  const isExceedingLimit = hasMaxLimit && Number(watchedDays) > maxDays;
  const isDaysUnchanged = Number(watchedDays) === Number(record?.number_of_days_requested);

  const handleSubmit = (values) => {
    if (loadingEncashable || isExceedingLimit) return;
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
      title={`Edit Encashment Request #${record?.id || ''}`}
      size="lg"
      form={form}
      onSubmit={handleSubmit}
      submitting={submitting}
      loading={loadingEncashable}
      submitLabel="Save Changes"
      guideId={guideId}
      submitDisabled={
        submitting ||
        loadingEncashable ||
        isExceedingLimit ||
        !watchedDays ||
        Number(watchedDays) <= 0
      }
    >
      <Row className="g-3">
        {/* Number of Days Requested */}
        <Col md={6} {...subAnchor(guideId, 'field.number_of_days_requested')}>
          <div className="d-flex align-items-center justify-content-between mb-1">
            <label htmlFor="encashment-edit-days" className="form-label mb-0 fs-13 fw-semibold">
              Number of Days Requested <span className="text-danger">*</span>
            </label>
            {maxDays > 0 && (
              <AppBadge variant={isExceedingLimit ? 'danger' : 'primary'} className="fs-11">
                Max Allowed: {maxDays} {maxDays === 1 ? 'day' : 'days'}
              </AppBadge>
            )}
          </div>
          <RHFNumberInput
            id="encashment-edit-days"
            name="number_of_days_requested"
            min={1}
            max={maxDays > 0 ? maxDays : undefined}
            step={1}
            required
          />

          {isExceedingLimit ? (
            <div className="mt-1 p-2 rounded-2 d-flex align-items-center gap-1 fs-12 fw-semibold bg-danger-subtle text-danger border border-danger-subtle">
              <IconifyIcon icon="solar:danger-triangle-bold" className="flex-shrink-0" width={16} height={16} />
              <span>
                Limit exceeded! You can only request up to <strong>{maxDays} {maxDays === 1 ? 'day' : 'days'}</strong>.
              </span>
            </div>
          ) : maxDays > 0 ? (
            <div className="mt-1 p-1 px-2 rounded-2 d-flex align-items-center gap-1 fs-11 bg-info-subtle text-info border border-info-subtle">
              <IconifyIcon icon="solar:info-circle-bold" className="flex-shrink-0" width={14} height={14} />
              <span>
                Policy limit: You can request up to <strong>{maxDays} {maxDays === 1 ? 'day' : 'days'}</strong>.
              </span>
            </div>
          ) : null}
        </Col>

        {/* Estimated Encashment Amount */}
        <Col md={6}>
          <div className="mb-1">
            <span className="fs-13 fw-semibold">Estimated Encashment Payout</span>
          </div>
          <div className="p-2 border rounded-2 bg-body-tertiary d-flex align-items-center justify-content-between" style={{ minHeight: '38px' }}>
            <span className="text-muted fs-12">Estimated Total:</span>
            <span className="fw-bold font-monospace text-success fs-14">
              {salaryPerDay > 0
                ? formatCurrency(estimatedAmount)
                : isDaysUnchanged
                  ? formatCurrency(record?.total_amount_encashed ?? 0)
                  : 'Unavailable'}
            </span>
          </div>
          {salaryPerDay > 0 ? (
            <small className="text-muted fs-11 d-block mt-1">
              Valued at {formatCurrency(salaryPerDay)} / day.
            </small>
          ) : !isDaysUnchanged ? (
            <small className="text-muted fs-11 d-block mt-1">
              Daily salary rate unavailable — final payout will be calculated on save.
            </small>
          ) : null}
        </Col>

        {/* Employee Comments */}
        <Col xs={12} {...subAnchor(guideId, 'field.employee_comments')}>
          <RHFTextarea
            name="employee_comments"
            label="Employee Remarks / Comments"
            rows={3}
            placeholder="Add any specific comments or reason for your encashment request..."
            maxLength={500}
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
