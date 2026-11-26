'use client';

import React, { useEffect, useRef } from 'react';
import { Row, Col, Form } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import {
  CrudModal,
  RHFCompanyField,
  RHFDropdown,
  zodResolver,
  subAnchor,
} from '@/core';
import { employeeSpecificHolidayApi } from '../utils/employeeSpecificHolidayApi';
import {
  WEEKDAY_CHOICES,
  createEmployeeSpecificHolidaySchema,
  buildEmployeeSpecificHolidayPayload,
} from '../config/form.config';

const DEFAULT_VALUES = {
  company: '',
  employee: '',
  holiday_days: [],
};

/**
 * Create Employee Specific Holiday Modal (Mode B — Zod + React Hook Form + CrudModal)
 */
export default function CreateEmployeeSpecificHolidayModal({
  show,
  onHide,
  onSubmit,
  submitting = false,
  guideId = 'holiday.employee.create',
}) {
  const form = useForm({
    resolver: zodResolver(createEmployeeSpecificHolidaySchema),
    defaultValues: DEFAULT_VALUES,
  });

  const {
    watch,
    setValue,
    reset,
    formState: { errors },
  } = form;

  const watchedCompany = watch('company');
  const watchedDays = watch('holiday_days') || [];
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (show && !wasOpenRef.current) {
      reset(DEFAULT_VALUES);
    }
    wasOpenRef.current = Boolean(show);
  }, [show, reset]);

  const handleToggleDay = (day) => {
    const next = watchedDays.includes(day)
      ? watchedDays.filter((d) => d !== day)
      : [...watchedDays, day];
    setValue('holiday_days', next, { shouldValidate: true });
  };

  const handleFormSubmit = (values) => {
    onSubmit?.(buildEmployeeSpecificHolidayPayload(values), form);
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Add Employee Specific Holiday"
      size="lg"
      form={form}
      onSubmit={handleFormSubmit}
      submitting={submitting}
      submitLabel="Add Holiday"
      guideId={guideId}
    >
      <Row className="g-3">
        <RHFCompanyField
          name="company"
          utilsApi={employeeSpecificHolidayApi.getUtils}
          col={12}
          required={false}
          autoHideIfSingle={true}
          autoSelectSingle={true}
          resetFieldsOnChange={['employee']}
        />

        <Col md={12} {...subAnchor(guideId, 'field.employee')}>
          <RHFDropdown
            name="employee"
            type="employee"
            label="Employee"
            placeholder="Select Employee"
            utilsApi={employeeSpecificHolidayApi.getUtils}
            companyId={watchedCompany}
            disabled={!watchedCompany}
            required
          />
        </Col>

        <Col md={12} {...subAnchor(guideId, 'field.holiday_days')}>
          <Form.Group>
            <Form.Label>
              Holiday Days <span className="text-danger">*</span>
            </Form.Label>
            {errors.holiday_days?.message && (
              <div className="text-danger mb-2 fs-12">{errors.holiday_days.message}</div>
            )}
            <Row>
              {WEEKDAY_CHOICES.map((day) => (
                <Col key={day.value} xs={6} md={3} className="mb-2">
                  <Form.Check
                    type="checkbox"
                    id={`add-day-${day.value}`}
                    checked={watchedDays.includes(day.value)}
                    onChange={() => handleToggleDay(day.value)}
                    label={day.label}
                  />
                </Col>
              ))}
            </Row>
          </Form.Group>
        </Col>
      </Row>
    </CrudModal>
  );
}
