'use client';

import React, { useEffect, useRef } from 'react';
import { Row, Col, Form } from 'react-bootstrap';
import { useSearchParams } from 'next/navigation';
import { useForm, useWatch } from 'react-hook-form';
import {
  CrudModal,
  RHFCompanyField,
  RHFDropdown,
  RHFDatePicker,
  RHFNumberInput,
  zodResolver,
  guideAnchor,
} from '@/core';
import { todayDhaka } from '@/utils/dhakaDate';
import { overtimeRecordApi } from '../utils/overtimeRecordApi';
import {
  createOvertimeRecordSchema,
  editOvertimeRecordSchema,
  buildOvertimeRecordPayload,
} from '../config/form.config';

/**
 * CreateEditOvertimeRecordModal
 * Built with @/core CrudModal + RHF suite and autonomous RHFCompanyField.
 */
export default function CreateEditOvertimeRecordModal({
  show,
  onHide,
  onSubmit,
  record = null,
  preselectedCompany = '',
  submitting = false,
  guideId = 'overtime.record.form',
}) {
  const isEdit = Boolean(record);
  const searchParams = useSearchParams();
  const wasOpenRef = useRef(false);
  const lastRecordIdRef = useRef(null);

  const form = useForm({
    resolver: zodResolver(isEdit ? editOvertimeRecordSchema : createOvertimeRecordSchema),
    defaultValues: {
      company: '',
      employee: '',
      overtime_type: '',
      pay_period: '',
      overtime_date: todayDhaka(),
      hours_worked: '',
      hourly_rate: '',
    },
  });

  const { reset, setValue, clearErrors, control } = form;
  const watchedCompany = useWatch({ control, name: 'company' });

  useEffect(() => {
    if (!show) {
      wasOpenRef.current = false;
      lastRecordIdRef.current = null;
      return;
    }

    const recordKey = isEdit ? (record?.id ?? '__edit__') : '__create__';
    if (wasOpenRef.current && lastRecordIdRef.current === recordKey) {
      return;
    }

    const resolvedCompany =
      preselectedCompany ||
      searchParams?.get('company_id') ||
      searchParams?.get('company') ||
      record?.employee_details?.company_id ||
      record?.company_id ||
      record?.company ||
      '';

    if (isEdit && record) {
      reset({
        company: resolvedCompany ? String(resolvedCompany) : '',
        employee: record.employee != null ? String(record.employee) : '',
        overtime_type: record.overtime_type != null ? String(record.overtime_type) : '',
        pay_period: record.pay_period != null ? String(record.pay_period) : '',
        overtime_date: record.overtime_date || '',
        hours_worked: record.hours_worked ?? '',
        hourly_rate: record.hourly_rate ?? '',
      });
    } else {
      reset({
        company: resolvedCompany ? String(resolvedCompany) : '',
        employee: '',
        overtime_type: '',
        pay_period: '',
        overtime_date: todayDhaka(),
        hours_worked: '',
        hourly_rate: '',
      });
    }
    wasOpenRef.current = true;
    lastRecordIdRef.current = recordKey;
  }, [show, isEdit, record, preselectedCompany, searchParams, reset]);

  const handleCompanyChange = () => {
    setValue('employee', '');
    setValue('overtime_type', '');
    setValue('pay_period', '');
    clearErrors(['employee', 'overtime_type', 'pay_period']);
  };

  const handlePayPeriodChange = (val, opt) => {
    const startDate = opt?.raw?.start_date;
    if (startDate) {
      setValue('overtime_date', startDate, { shouldValidate: true });
    }
  };

  const handleFormSubmit = (values) => {
    onSubmit?.(buildOvertimeRecordPayload(values), form);
  };

  return (
    <CrudModal
      guideId={guideId}
      show={show}
      onHide={onHide}
      title={isEdit ? 'Edit Overtime Record' : 'Add Overtime Record'}
      size="md"
      form={form}
      onSubmit={handleFormSubmit}
      submitting={submitting}
      submitLabel={isEdit ? 'Save Changes' : 'Create'}
    >
      <Row className="g-3">
        <RHFCompanyField
          name="company"
          col={12}
          isEdit={isEdit}
          record={record}
          utilsApi={overtimeRecordApi.getUtils}
          onValueChange={handleCompanyChange}
          required={!isEdit}
        />

        <Col xs={12} {...guideAnchor('overtime.record.form.field.employee')}>
          {isEdit ? (
            <Form.Group>
              <Form.Label className="fs-13 fw-semibold">
                Employee <span className="text-danger ms-1">*</span>
              </Form.Label>
              <Form.Control
                type="text"
                value={
                  record
                    ? `${record.employee_name || ''} (ID: ${
                        record.employee_id_display || record.employee || ''
                      })`
                    : ''
                }
                disabled
              />
            </Form.Group>
          ) : (
            <RHFDropdown
              name="employee"
              type="employee"
              label="Employee"
              placeholder="Select Employee"
              companyId={watchedCompany}
              utilsApi={overtimeRecordApi.getUtils}
              disabled={!watchedCompany}
              isClearable={false}
              required
            />
          )}
        </Col>

        <Col xs={12} {...guideAnchor('overtime.record.form.field.overtime_type')}>
          <RHFDropdown
            name="overtime_type"
            type="overtime_type"
            label="Overtime Type"
            placeholder="Select Overtime Type"
            companyId={watchedCompany}
            utilsApi={overtimeRecordApi.getUtils}
            disabled={!watchedCompany}
            isClearable={false}
            required
          />
        </Col>

        <Col xs={12} {...guideAnchor('overtime.record.form.field.pay_period')}>
          <RHFDropdown
            name="pay_period"
            type="pay_period"
            label="Pay Period"
            placeholder="Select Pay Period"
            companyId={watchedCompany}
            utilsApi={overtimeRecordApi.getUtils}
            onValueChange={handlePayPeriodChange}
            disabled={!watchedCompany}
            isClearable={false}
            required
          />
        </Col>

        <Col xs={12} {...guideAnchor('overtime.record.form.field.overtime_date')}>
          <RHFDatePicker name="overtime_date" label="Overtime Date" required />
        </Col>

        <Col xs={12} md={6} {...guideAnchor('overtime.record.form.field.hours_worked')}>
          <RHFNumberInput
            name="hours_worked"
            label="Hours Worked"
            step={0.01}
            min={0.01}
            max={24}
            placeholder="e.g. 2.50"
            required
          />
        </Col>

        <Col xs={12} md={6} {...guideAnchor('overtime.record.form.field.hourly_rate')}>
          <RHFNumberInput
            name="hourly_rate"
            label="Hourly Rate"
            step={0.01}
            min={0}
            placeholder="e.g. 200.00"
            required
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
