'use client';

import React, { useEffect, useMemo } from 'react';
import { Row, Col } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  CrudModal,
  RHFDropdown,
  RHFNumberInput,
  RHFPercentInput,
  RHFMultiSelectDropdown,
} from '@/core';
import {
  companySalaryAppraisalSettingsApi,
  MONTH_OPTIONS,
} from '../utils/companySalaryAppraisalSettingsApi';
import { salaryAppraisalSettingsSchema } from '../schemas/salaryAppraisalSettingsSchema';

export default function CreateCompanySalaryAppraisalSettingModal({
  show,
  onHide,
  onSubmit,
  companyId: initialCompanyId = '',
  submitting = false,
}) {
  // 1. React Hook Form Setup (company is a string ID, single source of truth)
  const form = useForm({
    resolver: zodResolver(salaryAppraisalSettingsSchema),
    defaultValues: {
      company: initialCompanyId ? String(initialCompanyId) : '',
      policy: '',
      month: 7, // Default July
      date: 1, // Default 1st
      skip_employees: [],
    },
  });

  const { watch, reset } = form;
  const selectedCompany = watch('company');

  // 2. Reset form on modal open
  useEffect(() => {
    if (show) {
      reset({
        company: initialCompanyId ? String(initialCompanyId) : '',
        policy: '',
        month: 7,
        date: 1,
        skip_employees: [],
      });
    }
  }, [show, reset, initialCompanyId]);

  const monthOptions = useMemo(() => {
    return MONTH_OPTIONS.map((m) => ({
      value: m.value,
      label: m.label,
    }));
  }, []);

  const handleFormSubmit = (data) => {
    onSubmit?.(data);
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
        {/* 1. Company Selection directly from Global Dropdown Registry */}
        <Col md={12}>
          <RHFDropdown
            name="company"
            type="company"
            utilsApi={companySalaryAppraisalSettingsApi.getUtils}
            label="Company"
            placeholder="Select Company..."
            required
            autoSelectSingle
            resetFieldsOnChange={['skip_employees']}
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
            label="Execution Month"
            placeholder="Select Month..."
            options={monthOptions}
            required
          />
        </Col>

        {/* 4. Execution Day */}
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

        {/* 5. Exempt Employees via Universal Multi-Select & Dropdown Registry */}
        <Col md={12}>
          <RHFMultiSelectDropdown
            name="skip_employees"
            label="Exempted Employees (Optional)"
            placeholder={
              !selectedCompany
                ? 'Please select a company to choose employees...'
                : 'Search employees by name or ID...'
            }
            type="employee"
            utilsApi={companySalaryAppraisalSettingsApi.getUtils}
            companyId={selectedCompany}
            reloadKey={selectedCompany}
            disabled={!selectedCompany}
            helperText="Selected employees will be skipped during automatic appraisal runs for this company."
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
