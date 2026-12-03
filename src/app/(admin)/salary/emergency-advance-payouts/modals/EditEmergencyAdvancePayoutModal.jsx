'use client';

import React, { useEffect, useMemo } from 'react';
import { Col, Form, Row } from 'react-bootstrap';
import { Controller, useForm, useWatch } from 'react-hook-form';
import {
  CrudModal,
  RHFCurrencyInput,
  RHFTextarea,
  applyServerErrors,
  formatCurrency,
  subAnchor,
  zodResolver,
} from '@/core';
import { editEmergencyAdvancePayoutSchema } from '../schemas/emergencyAdvancePayoutSchema';

/**
 * Edit an unresolved emergency record: amount, reason and remarks.
 * The amount is re-checked on the server against what the record's route can pay today.
 */
export default function EditEmergencyAdvancePayoutModal({
  show,
  onHide,
  onSubmit,
  record = null,
  submitting = false,
  formErrors = {},
  guideId,
}) {
  const defaultValues = useMemo(
    () => ({
      amount: record?.amount != null ? String(record.amount) : '',
      reason: record?.reason || '',
      remarks: record?.remarks || '',
      acknowledge_over_cap: Boolean(record?.over_cap_acknowledged),
    }),
    [record]
  );

  const form = useForm({
    resolver: zodResolver(editEmergencyAdvancePayoutSchema),
    defaultValues,
  });

  const { reset, setError, control } = form;
  const watchedAmount = useWatch({ control, name: 'amount' });
  const watchedAck = useWatch({ control, name: 'acknowledge_over_cap' });

  useEffect(() => {
    if (show && record) {
      reset({
        amount: record.amount != null ? String(record.amount) : '',
        reason: record.reason || '',
        remarks: record.remarks || '',
        acknowledge_over_cap: Boolean(record.over_cap_acknowledged),
      });
    }
  }, [show, record, reset]);

  useEffect(() => {
    if (formErrors && Object.keys(formErrors).length > 0) {
      applyServerErrors(formErrors, setError);
    }
  }, [formErrors, setError]);

  const predicted = record?.suggested_amount != null ? Number(record.suggested_amount) : null;
  const over = predicted !== null && Number(watchedAmount) > predicted ? Number(watchedAmount) - predicted : 0;
  const needsAck = over > 0 && !watchedAck;

  const onFormSubmit = (values) => {
    if (needsAck) return;
    const payload = {
      amount: values.amount,
      reason: values.reason.trim(),
      remarks: values.remarks ? values.remarks.trim() : '',
      acknowledge_over_cap: over > 0 && Boolean(values.acknowledge_over_cap),
    };
    if (typeof onSubmit === 'function') {
      onSubmit(payload, form);
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Edit Emergency Request"
      titleIcon="solar:danger-triangle-broken"
      size="lg"
      form={form}
      onSubmit={onFormSubmit}
      submitting={submitting}
      submitLabel="Save Changes"
      submitDisabled={submitting || needsAck}
      guideId={guideId}
    >
      <Row className="g-3">
        <Col md={6} {...subAnchor(guideId, 'field.amount')}>
          <RHFCurrencyInput
            name="amount"
            label="Amount"
            placeholder="0.00"
            currency="৳"
            required
          />
          {record?.suggested_amount != null && (
            <div className="fs-12 text-muted mt-1">
              Predicted max {formatCurrency(record.suggested_amount)} when recorded
              {record.amount_basis_display ? ` (${record.amount_basis_display.toLowerCase()})` : ''}
            </div>
          )}
          {over > 0 && (
            <Controller
              name="acknowledge_over_cap"
              control={control}
              render={({ field }) => (
                <Form.Check
                  type="checkbox"
                  id="edit-ack-over-cap"
                  className="fs-12 text-warning-emphasis mt-1"
                  label={`${formatCurrency(over)} above it — I confirm; payroll recovers the excess`}
                  checked={Boolean(field.value)}
                  onChange={(e) => field.onChange(e.target.checked)}
                />
              )}
            />
          )}
        </Col>

        <Col md={6}>
          <Form.Label>Pay Period</Form.Label>
          <Form.Control value={record?.pay_period_name || ''} readOnly disabled />
        </Col>

        <Col md={12} {...subAnchor(guideId, 'field.reason')}>
          <RHFTextarea
            name="reason"
            label="Reason"
            placeholder="Reason employee needs early emergency money..."
            rows={2}
            required
          />
        </Col>

        <Col md={12} {...subAnchor(guideId, 'field.remarks')}>
          <RHFTextarea
            name="remarks"
            label="Remarks (Optional)"
            placeholder="Additional notes..."
            rows={2}
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
