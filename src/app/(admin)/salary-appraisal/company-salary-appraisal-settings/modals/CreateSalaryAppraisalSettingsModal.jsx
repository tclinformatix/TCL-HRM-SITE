'use client';

import React from 'react';
import { Row, Col } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CrudModal } from '@/components/crud/CrudModal';
import {
  RHFDropdown,
  RHFPercentInput,
  RHFNumberInput,
  RHFMultiSelectDropdown,
} from '@/components/form/rhf';
import { salaryAppraisalSettingsSchema } from '../schemas/salaryAppraisalSettingsSchema';
import {
  companySalaryAppraisalSettingsApi,
  MONTH_OPTIONS,
} from '../utils/companySalaryAppraisalSettingsApi';

export default function CreateSalaryAppraisalSettingsModal({
  show,
  onHide,
  onSubmit,
  submitting = false,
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

  const { watch, setValue } = form;
  const watchedCompany = watch('company');

  const handleCompanyChange = (val) => {
    setValue('company', val, { shouldValidate: true });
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
    onSubmit?.(payload);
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
    >
      <Row className="g-3">
        {/* 1. Company Selection */}
        <Col md={12}>
          <RHFDropdown
            name="company"
            type="company"
            utilsApi={companySalaryAppraisalSettingsApi.getUtils}
            label="Company"
            placeholder="Select Company..."
            onValueChange={handleCompanyChange}
            autoSelectSingle
            required
          />
        </Col>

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
            required
          />
        </Col>

        {/* 4. Execution Day of Month */}
        <Col md={6}>
          <RHFNumberInput
            name="date"
            label="Execution Day of Month"
            placeholder="Day 1 - 31"
            min={1}
            max={31}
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
