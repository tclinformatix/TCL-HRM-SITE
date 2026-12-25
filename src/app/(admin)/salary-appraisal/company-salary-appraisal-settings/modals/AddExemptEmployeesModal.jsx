'use client';

import React, { useEffect, useMemo } from 'react';
import { Row, Col, Badge } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { CrudModal, RHFMultiSelectDropdown, useCompanySolver } from '@/core';
import { companySalaryAppraisalSettingsApi } from '../utils/companySalaryAppraisalSettingsApi';

export default function AddExemptEmployeesModal({
  show,
  onHide,
  record = null,
  onSubmit,
  submitting = false,
  guideId,
}) {
  const form = useForm({
    defaultValues: {
      new_skip_employees: [],
    },
  });

  const { reset, watch } = form;
  const newSkipEmployees = watch('new_skip_employees') || [];

  useEffect(() => {
    if (show) {
      reset({ new_skip_employees: [] });
    }
  }, [show, reset]);

  const companyId = useMemo(() => {
    return record?.company || record?.company_id || '';
  }, [record]);

  const companyName = useMemo(() => {
    return record?.company_details?.name || record?.company_name || '';
  }, [record]);

  const currentExemptIds = useMemo(() => {
    return Array.isArray(record?.skip_employees)
      ? record.skip_employees.map(String)
      : [];
  }, [record?.skip_employees]);

  const currentCount = currentExemptIds.length;

  const formatEmployeeOption = (option) => {
    if (currentExemptIds.includes(String(option.id))) {
      return {
        ...option,
        disabled: true,
        pills: [{ text: 'Already Exempt', variant: 'warning' }],
      };
    }
    return option;
  };

  const handleFormSubmit = (data) => {
    const selectedNew = Array.isArray(data.new_skip_employees)
      ? data.new_skip_employees.map(String)
      : [];
    const merged = Array.from(new Set([...currentExemptIds, ...selectedNew]));

    const payload = {
      policy: record.policy,
      date: record.date,
      month: record.month,
      skip_employees: merged,
    };

    onSubmit?.(payload, form);
  };

  const { companies } = useCompanySolver({
    utilsApi: companySalaryAppraisalSettingsApi.getUtils,
    enabled: show,
  });

  const hasMultipleCompanies = Boolean(companies && companies.length > 1);

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Add Exempt Employees"
      size="lg"
      form={form}
      onSubmit={handleFormSubmit}
      submitting={submitting}
      submitLabel="Add Exempt Employees"
      submitDisabled={newSkipEmployees.length === 0}
      guideId={guideId}
    >
      <Row className="g-3">
        {/* 1. Context Information Banner */}
        <Col md={12}>
          <div className="p-3 border rounded bg-body-tertiary d-flex align-items-center justify-content-between flex-wrap gap-2">
            {hasMultipleCompanies ? (
              <div>
                <span className="text-muted fs-11 text-uppercase fw-semibold d-block">
                  Target Company
                </span>
                <span className="fw-semibold text-body-emphasis fs-14">{companyName}</span>
              </div>
            ) : (
              <span className="text-muted fs-13">
                Select employees to exempt from automated appraisal runs.
              </span>
            )}
            <Badge
              bg="secondary-subtle"
              className="text-secondary border fs-12 fw-normal px-2 py-1"
            >
              {currentCount} Currently Exempt
            </Badge>
          </div>
        </Col>

        {/* 2. Employee Selection */}
        <Col md={12}>
          <RHFMultiSelectDropdown
            name="new_skip_employees"
            type="employee"
            utilsApi={companySalaryAppraisalSettingsApi.getUtils}
            companyId={companyId}
            label="Employees to Exempt"
            placeholder="Search and select employees by name or code..."
            formatOption={formatEmployeeOption}
            helperText="Employees already exempted from auto-appraisal are marked and disabled."
            required
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
