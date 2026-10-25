'use client';

import React, { useEffect, useMemo } from 'react';
import { Row, Col } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import {
  CrudModal,
  RHFDropdown,
  RHFPercentInput,
  RHFNumberInput,
  RHFCompanyField,
  zodResolver,
} from '@/core';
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
    },
  });

  const { reset } = form;

  const companyId = useMemo(() => {
    return record?.company || record?.company_details?.id || record?.company_id || '';
  }, [record]);

  useEffect(() => {
    if (show && record) {
      reset({
        company: companyId,
        policy: record.policy !== undefined && record.policy !== null ? String(record.policy) : '',
        month: record.month ? Number(record.month) : 7,
        date: record.date ? Number(record.date) : 1,
      });
    }
  }, [show, record, companyId, reset]);

  const handleFormSubmit = (data) => {
    const payload = {
      policy: String(parseFloat(data.policy).toFixed(2)),
      month: Number(data.month),
      date: Number(data.date),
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
        {/* 1. Universal Company Field (Handles Edit banner & multi-company auto-hide) */}
        <RHFCompanyField
          name="company"
          record={record}
          isEdit={true}
          utilsApi={companySalaryAppraisalSettingsApi.getUtils}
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
      </Row>
    </CrudModal>
  );
}
