'use client';

import React, { useEffect } from 'react';
import { Row, Col } from 'react-bootstrap';
import { useForm, useWatch } from 'react-hook-form';
import {
  CrudModal,
  RHFCompanyField,
  RHFDropdown,
  RHFNumberInput,
  zodResolver,
} from '@/core';
import { leaveBalanceApi } from '../utils/leaveBalanceApi';
import { leaveBalanceSchema } from '../config/form.config';
import { guideAnchor } from '@/guidance/anchor';

const currentYear = new Date().getFullYear();

const INITIAL_FORM_VALUES = {
  company: '',
  employee: '',
  leave_policy: '',
  year: currentYear,
  total_used_days: 0,
  carry_forward_balance: 0,
};

export default function CreateLeaveBalanceModal({
  show,
  onHide,
  onSubmit,
  submitting = false,
  guideId = 'leave-balance.create',
}) {
  const form = useForm({
    resolver: zodResolver(leaveBalanceSchema),
    defaultValues: INITIAL_FORM_VALUES,
  });

  const { reset, setValue, control } = form;
  const watchedCompany = useWatch({ control, name: 'company' });

  useEffect(() => {
    if (show) {
      reset({
        ...INITIAL_FORM_VALUES,
        year: currentYear,
      });
    }
  }, [show, reset]);

  const handleCompanyChange = () => {
    setValue('employee', '');
    setValue('leave_policy', '');
  };

  const handleSubmit = (values) => {
    onSubmit?.(values);
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Create Leave Balance"
      size="lg"
      form={form}
      onSubmit={handleSubmit}
      submitting={submitting}
      submitLabel="Create Balance"
      guideId={guideId}
    >
      <Row className="g-3">
        <RHFCompanyField
          name="company"
          utilsApi={leaveBalanceApi.getUtils}
          onValueChange={handleCompanyChange}
          required
          {...guideAnchor('leave-balance.create.field.company')}
        />

        <Col md={6} {...guideAnchor('leave-balance.create.field.employee')}>
          <RHFDropdown
            name="employee"
            type="employee"
            label="Employee"
            companyId={watchedCompany}
            utilsApi={leaveBalanceApi.getUtils}
            required
            disabled={!watchedCompany}
          />
        </Col>

        <Col md={6} {...guideAnchor('leave-balance.create.field.leave_policy')}>
          <RHFDropdown
            name="leave_policy"
            type="leave_policy"
            label="Leave Policy"
            companyId={watchedCompany}
            utilsApi={leaveBalanceApi.getUtils}
            required
            disabled={!watchedCompany}
          />
        </Col>

        <Col md={4} {...guideAnchor('leave-balance.create.field.year')}>
          <RHFDropdown
            name="year"
            type="year"
            label="Year"
            required
          />
        </Col>

        <Col md={4} {...guideAnchor('leave-balance.create.field.total_used_days')}>
          <RHFNumberInput
            name="total_used_days"
            label="Total Used Days"
            min={0}
            step={0.5}
          />
        </Col>

        <Col md={4} {...guideAnchor('leave-balance.create.field.carry_forward_balance')}>
          <RHFNumberInput
            name="carry_forward_balance"
            label="Carry Forward Balance"
            min={0}
            step={0.5}
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
