'use client';

import React, { useEffect, useMemo } from 'react';
import { Col, Row } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import {
  CrudModal,
  RHFTextarea,
  applyServerErrors,
  formatCurrency,
  subAnchor,
  zodResolver,
} from '@/core';
import { earlyPayoutEditSchema } from './earlyPayoutShared';

/**
 * Shared Edit modal for Early Payout Requests (self-service & HR).
 */
export default function EditEarlyPayoutFormModal({
  show,
  onHide,
  onSubmit,
  record = null,
  submitting = false,
  formErrors = {},
  showEmployee = false,
  guideId,
}) {
  const defaultValues = useMemo(
    () => ({
      reason: record?.reason || '',
      remarks: record?.remarks || '',
    }),
    [record]
  );

  const form = useForm({
    resolver: zodResolver(earlyPayoutEditSchema),
    defaultValues,
  });

  const { reset, setError } = form;

  useEffect(() => {
    if (show && record) {
      reset({
        reason: record.reason || '',
        remarks: record.remarks || '',
      });
    }
  }, [show, record, reset]);

  useEffect(() => {
    if (formErrors && Object.keys(formErrors).length > 0) {
      applyServerErrors(formErrors, setError);
    }
  }, [formErrors, setError]);

  const onFormSubmit = (values) => {
    const payload = {
      reason: values.reason.trim(),
      remarks: values.remarks ? values.remarks.trim() : '',
    };
    if (typeof onSubmit === 'function') {
      onSubmit(payload, form);
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Edit Early Payout Request"
      titleIcon="solar:wallet-money-broken"
      size="md"
      form={form}
      onSubmit={onFormSubmit}
      submitting={submitting}
      submitLabel="Save Changes"
      guideId={guideId}
    >
      <Row className="g-3">
        {record && (
          <Col md={12}>
            <div className="p-3 rounded bg-body-tertiary border fs-13 d-flex flex-column gap-2 mb-1">
              {showEmployee && (
                <div className="d-flex justify-content-between align-items-center gap-2">
                  <span className="text-muted">Employee:</span>
                  <span className="fw-semibold text-body-emphasis text-end">
                    {record.employee_name || record.employee} (
                    {record.employee_id || record.employee})
                  </span>
                </div>
              )}
              <div className="d-flex justify-content-between align-items-center gap-2">
                <span className="text-muted">Payroll Run:</span>
                <span className="fw-semibold text-body-emphasis text-end">
                  {record.payroll_run_name || `Run #${record.payroll_run}`} (
                  {record.pay_period_name || '—'})
                </span>
              </div>
              {record.amount !== undefined && record.amount !== null && (
                <div className="d-flex justify-content-between align-items-center gap-2">
                  <span className="text-muted">Payout Amount:</span>
                  <span className="fw-bold font-monospace text-primary">
                    {formatCurrency(record.amount)}
                  </span>
                </div>
              )}
            </div>
          </Col>
        )}

        <Col md={12} {...subAnchor(guideId, 'field.reason')}>
          <RHFTextarea
            name="reason"
            label="Reason for Early Payout"
            placeholder="Enter reason for early payout..."
            rows={3}
            required
          />
        </Col>

        <Col md={12} {...subAnchor(guideId, 'field.remarks')}>
          <RHFTextarea
            name="remarks"
            label="Remarks (Optional)"
            placeholder="Any additional notes or remarks..."
            rows={2}
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
