'use client';

import React, { useEffect } from 'react';
import { Row, Col } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import {
  CrudModal,
  RHFDropdown,
  RHFPercentInput,
  RHFNumberInput,
  RHFMultiSelectDropdown,
  RHFCompanyField,
  zodResolver,
} from '@/core';
import {
  salaryAppraisalSettingsSchema,
  getMaxDaysForMonth,
} from '../config/form.config';
import {
  companySalaryAppraisalSettingsApi,
  MONTH_OPTIONS,
} from '../utils/companySalaryAppraisalSettingsApi';

export default function CreateSalaryAppraisalSettingsModal({
  show,
  onHide,
  onSubmit,
  submitting = false,
  guideId,
}) {
  const form = useForm({
    resolver: zodResolver(salaryAppraisalSettingsSchema),
    defaultValues: {
      company: '',
      policy: '',
      month: 7,
      date: 1,
      skip_employees: [],
    },
  });

  const { reset, watch, setValue } = form;
  const watchedCompany = watch('company');
  const watchedMonth = watch('month');
  const maxDayForMonth = getMaxDaysForMonth(watchedMonth);

  useEffect(() => {
    if (show) {
      reset({
        company: '',
        policy: '',
        month: 7,
        date: 1,
        skip_employees: [],
      });
    }
  }, [show, reset]);

  const handleCompanyChange = () => {
    setValue('skip_employees', []);
  };

  const handleFormSubmit = (data) => {
    const payload = {
      company: Number(data.company),
      policy: String(parseFloat(data.policy).toFixed(2)),
      month: Number(data.month),
      date: Number(data.date),
      skip_employees: Array.isArray(data.skip_employees) ? data.skip_employees : [],
    };
    onSubmit?.(payload, form);
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Create Salary Appraisal Setting"
      size="lg"
      form={form}
      onSubmit={handleFormSubmit}
      submitting={submitting}
      submitLabel="Create Setting"
      guideId={guideId}
    >
      <Row className="g-3">
        {/* 1. Universal Company Field */}
        <RHFCompanyField
          name="company"
          utilsApi={companySalaryAppraisalSettingsApi.getUtils}
          label="Company"
          placeholder="Select Company..."
          onValueChange={handleCompanyChange}
          autoSelectSingle
          required
        />

        {/* 2. Appraisal Policy Percentage */}
        <Col md={12}>
          <RHFPercentInput
            name="policy"
            label="Appraisal Policy Percentage"
            placeholder="e.g. 5.00"
            required
          />
        </Col>

        {/* 3. Execution Month */}
        <Col md={6}>
          <RHFDropdown
            name="month"
            type="month"
            options={MONTH_OPTIONS}
            label="Execution Month"
            placeholder="Select Month..."
            isClearable={false}
            required
          />
        </Col>

        {/* 4. Execution Day of Month */}
        <Col md={6}>
          <RHFNumberInput
            name="date"
            label="Execution Day of Month"
            placeholder={`Day 1 - ${maxDayForMonth}`}
            min={1}
            max={maxDayForMonth}
            required
          />
        </Col>

        {/* 5. Exempt Employees */}
        <Col md={12}>
          <RHFMultiSelectDropdown
            name="skip_employees"
            type="employee"
            utilsApi={companySalaryAppraisalSettingsApi.getUtils}
            companyId={watchedCompany}
            label="Exempted Employees (Optional)"
            placeholder={
              !watchedCompany
                ? 'Select Company first...'
                : 'Search employees by name or ID...'
            }
            disabled={!watchedCompany}
            helperText="Selected employees will be skipped during automatic appraisal runs for this company."
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
