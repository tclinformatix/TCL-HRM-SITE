'use client';

import React, { useEffect } from 'react';
import { Row, Col } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { CrudModal, RHFNumberInput, zodResolver } from '@/core';
import { editLeaveBalanceSchema } from '../config/form.config';
import { guideAnchor } from '@/guidance/anchor';

export default function EditLeaveBalanceModal({
  show,
  onHide,
  onSubmit,
  record = null,
  submitting = false,
  guideId = 'leave-balance/detail.edit',
}) {
  const form = useForm({
    resolver: zodResolver(editLeaveBalanceSchema),
    defaultValues: {
      total_used_days: 0,
      carry_forward_balance: 0,
    },
  });

  const { reset } = form;

  useEffect(() => {
    if (show && record) {
      reset({
        total_used_days: Number(record.total_used_days ?? 0),
        carry_forward_balance: Number(record.carry_forward_balance ?? 0),
      });
    }
  }, [show, record, reset]);

  const handleSubmit = (values) => {
    onSubmit?.(values, form);
  };

  const emp = record?.employee;
  const empName = emp?.employee_full_name || emp?.name || '—';
  const empId = emp?.employee_id || record?.employee_id;
  const policyName = record?.leave_policy?.leave_type || '—';
  const isEarnedLeave = Boolean(record?.leave_policy?.include_earned_leave);
  const allocatedDays = isEarnedLeave
    ? record?.earned_days ?? 0
    : record?.leave_balance ?? record?.leave_policy?.leave_days_per_year ?? 0;

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Edit Leave Balance"
      size="lg"
      form={form}
      onSubmit={handleSubmit}
      submitting={submitting}
      submitLabel="Update Balance"
      guideId={guideId}
    >
      <Row className="g-3">
        {/* Read-Only Context Information Card */}
        <Col md={12}>
          <div className="p-3 rounded bg-body-tertiary border d-flex flex-wrap gap-3 align-items-center justify-content-between">
            <div>
              <span className="text-muted fs-12 d-block">Employee</span>
              <span className="fw-semibold text-body fs-13">
                {empName} {empId && <span className="text-muted font-monospace fs-11">({empId})</span>}
              </span>
            </div>
            <div>
              <span className="text-muted fs-12 d-block">Leave Policy</span>
              <span className="fw-semibold text-body fs-13">{policyName}</span>
            </div>
            <div>
              <span className="text-muted fs-12 d-block">Year</span>
              <span className="badge bg-body-tertiary text-body border fw-semibold px-2 py-1 font-monospace fs-12">
                {record?.year || '—'}
              </span>
            </div>
            <div>
              <span className="text-muted fs-12 d-block">
                {isEarnedLeave ? 'Earned Days' : 'Total Allocated'}
              </span>
              <span className="font-monospace fs-13 fw-semibold text-primary">
                {allocatedDays} Days
              </span>
            </div>
          </div>
        </Col>

        {/* Total Used Days */}
        <Col md={6} {...guideAnchor('leave-balance/detail.edit.field.total_used_days')}>
          <RHFNumberInput
            name="total_used_days"
            label="Total Used Days"
            min={0}
            step={0.5}
            required
          />
        </Col>

        {/* Carry Forward Balance */}
        <Col md={6} {...guideAnchor('leave-balance/detail.edit.field.carry_forward_balance')}>
          <RHFNumberInput
            name="carry_forward_balance"
            label="Carry Forward Balance"
            min={0}
            step={0.5}
            required
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
