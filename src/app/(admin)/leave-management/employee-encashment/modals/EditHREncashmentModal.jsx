'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Row, Col, Alert } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import {
  CrudModal,
  RHFNumberInput,
  RHFTextarea,
  formatCurrency,
  IconifyIcon,
  zodResolver,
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
}) {
  const [fetchedEncashable, setFetchedEncashable] = useState(null);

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
    if (show && record) {
      reset({
        number_of_days_requested: record.number_of_days_requested || 1,
        employee_comments: record.employee_comments || '',
      });

      const empId = record?.employee_details?.employee_id;
      const compId = record?.company_id || record?.company;
      if (empId && !propEncashable) {
        hrEncashmentApi
          .getEncashable({ company_id: compId, employee_id: empId })
          .then((res) => setFetchedEncashable(res?.encashable || null))
          .catch(() => setFetchedEncashable(null));
      }
    }
  }, [show, record, propEncashable, reset]);

  const encashable = propEncashable || fetchedEncashable;
  const maxDays = encashable?.max_encashable_days ?? 0;
  const salaryPerDay = encashable?.salary_per_day ?? 0;

  const estimatedAmount = useMemo(() => {
    const days = Number(watchedDays) || 0;
    return days * salaryPerDay;
  }, [watchedDays, salaryPerDay]);

  const isExceedingLimit = maxDays > 0 && Number(watchedDays) > maxDays;

  const handleSubmit = (values) => {
    if (isExceedingLimit) return;
    onSubmit({
      number_of_days_requested: Number(values.number_of_days_requested),
      employee_comments: values.employee_comments ? values.employee_comments.trim() : '',
    });
  };

  const emp = record?.employee_details || {};

  const isSubmitDisabled =
    submitting ||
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
      submitLabel="Save Changes"
      submitDisabled={isSubmitDisabled}
    >
      <Row className="g-3">
        {/* Employee Context Preview Banner */}
        {emp.employee_id && (
          <Col xs={12}>
            <div className="p-2 px-3 rounded-2 bg-light border d-flex align-items-center justify-content-between flex-wrap gap-2">
              <span className="fs-12 text-muted">
                Employee: <strong className="text-dark">{emp.employee_full_name}</strong> ({emp.employee_id})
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
            <div className="p-2 px-3 rounded-2 bg-light border d-flex align-items-center justify-content-between flex-wrap gap-2">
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
        <Col md={6}>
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
            <div className="form-control bg-light border d-flex align-items-center justify-content-between">
              <span className="fs-11 text-muted">Estimated Amount:</span>
              <span className="fw-semibold font-monospace text-success fs-14">
                {formatCurrency(estimatedAmount)}
              </span>
            </div>
          </div>
        </Col>

        {/* Remarks / Justification */}
        <Col xs={12}>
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
