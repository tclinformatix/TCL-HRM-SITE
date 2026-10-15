'use client';

import React, { useEffect, useMemo } from 'react';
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
import { editSalaryAppraisalSettingsSchema } from '../schemas/salaryAppraisalSettingsSchema';
import {
  companySalaryAppraisalSettingsApi,
  MONTH_OPTIONS,
} from '../utils/companySalaryAppraisalSettingsApi';

export default function EditSalaryAppraisalSettingsModal({
  show,
  onHide,
  record = null,
  onSubmit,
  submitting = false,
}) {
  const form = useForm({
    resolver: zodResolver(editSalaryAppraisalSettingsSchema),
    defaultValues: {
      company: '',
      policy: '',
      month: 7,
      date: 1,
      skip_employees: [],
    },
  });

  const { reset } = form;

  const companyId = useMemo(() => {
    return record?.company || record?.company_details?.id || record?.company_id || '';
  }, [record]);

  const companyName = useMemo(() => {
    return (
      record?.company_details?.name ||
      record?.company_name ||
      `Company #${companyId}`
    );
  }, [record, companyId]);

  const initialSelectedEmployees = useMemo(() => {
    if (!record?.skip_employees_details) return [];
    return record.skip_employees_details.map((emp) => ({
      id: emp.employee_id,
      employee_id: emp.employee_id,
      employee_full_name: emp.employee_full_name,
      name: `${emp.employee_full_name} (${emp.employee_id})`,
    }));
  }, [record?.skip_employees_details]);

  useEffect(() => {
    if (show && record) {
      reset({
        company: companyId,
        policy: record.policy !== undefined && record.policy !== null ? String(record.policy) : '',
        month: record.month ? Number(record.month) : 7,
        date: record.date ? Number(record.date) : 1,
        skip_employees: Array.isArray(record.skip_employees)
          ? record.skip_employees.map(String)
          : [],
      });
    }
  }, [show, record, companyId, reset]);

  const handleFormSubmit = (data) => {
    const payload = {
      policy: String(parseFloat(data.policy).toFixed(2)),
      month: Number(data.month),
      date: Number(data.date),
      skip_employees: Array.isArray(data.skip_employees) ? data.skip_employees : [],
    };
    onSubmit?.(record?.id, payload);
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Edit Salary Appraisal Setting"
      size="lg"
      form={form}
      onSubmit={handleFormSubmit}
      submitting={submitting}
      submitLabel="Save Changes"
    >
      <Row className="g-3">
        {/* 1. Immutable Company Banner */}
        <Col md={12}>
          <div className="p-3 border rounded bg-light-subtle d-flex align-items-center justify-content-between">
            <div>
              <span className="text-muted fs-11 text-uppercase fw-semibold d-block">
                Company
              </span>
              <span className="fw-bold text-dark fs-14">{companyName}</span>
            </div>
            <span className="text-muted fs-12 fst-italic">
              Company cannot be changed after creation
            </span>
          </div>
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
            companyId={companyId}
            initialSelectedItems={initialSelectedEmployees}
            label="Exempted Employees (Optional)"
            placeholder="Search employees by name or ID..."
            helperText="Selected employees will be skipped during automatic appraisal runs for this company."
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
