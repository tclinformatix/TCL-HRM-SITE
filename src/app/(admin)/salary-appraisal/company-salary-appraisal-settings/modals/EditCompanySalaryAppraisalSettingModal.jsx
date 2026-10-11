'use client';

import React, { useEffect, useMemo } from 'react';
import { Row, Col, Badge } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CrudModal } from '@/components/crud/CrudModal';
import { RHFDropdown, RHFNumberInput, RHFPercentInput } from '@/components/form/rhf';
import { MONTH_OPTIONS } from '../utils/companySalaryAppraisalSettingsApi';
import { editSalaryAppraisalSettingsSchema } from '../schemas/salaryAppraisalSettingsSchema';

export default function EditCompanySalaryAppraisalSettingModal({
  show,
  onHide,
  onSubmit,
  record,
  submitting = false,
}) {
  const form = useForm({
    resolver: zodResolver(editSalaryAppraisalSettingsSchema),
    defaultValues: {
      policy: '',
      month: 7,
      date: 1,
      skip_employees: [],
    },
  });

  const { reset } = form;

  const companyId = record?.company || record?.company_details?.id;
  const companyName = record?.company_details?.name || record?.company_name || '—';

  useEffect(() => {
    if (show && record) {
      reset({
        policy: record.policy !== undefined && record.policy !== null ? String(record.policy) : '',
        month: Number(record.month || 7),
        date: Number(record.date !== undefined && record.date !== null ? record.date : 1),
        skip_employees: Array.isArray(record.skip_employees) ? record.skip_employees : [],
      });
    }
  }, [show, record, reset]);

  const monthOptions = useMemo(() => {
    return MONTH_OPTIONS.map((m) => ({
      value: m.value,
      label: m.label,
    }));
  }, []);

  const handleFormSubmit = (data) => {
    const currentSkipEmployees = Array.isArray(record?.skip_employees)
      ? record.skip_employees
      : [];

    onSubmit?.(record?.id, {
      policy: String(parseFloat(data.policy || 0).toFixed(2)),
      date: Number(data.date),
      month: Number(data.month),
      skip_employees: currentSkipEmployees,
    });
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Edit Salary Appraisal Setting"
      size="md"
      form={form}
      onSubmit={handleFormSubmit}
      submitting={submitting}
      submitLabel="Save Changes"
    >
      <Row className="g-3">
        {/* 1. Read-only Company Info */}
        <Col md={12}>
          <div className="p-2 px-3 border rounded bg-light-subtle d-flex align-items-center justify-content-between">
            <div>
              <span className="text-muted fs-11 text-uppercase fw-semibold d-block">
                Company (Immutable)
              </span>
              <span className="fw-semibold text-dark fs-14">{companyName}</span>
            </div>
            {companyId && (
              <Badge bg="secondary-subtle" className="text-secondary border font-monospace fs-11">
                ID: #{companyId}
              </Badge>
            )}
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
      </Row>
    </CrudModal>
  );
}
