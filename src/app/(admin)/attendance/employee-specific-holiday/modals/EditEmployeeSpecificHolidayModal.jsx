'use client';

import React, { useEffect, useRef } from 'react';
import { Row, Col, Form } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { CrudModal, zodResolver, subAnchor } from '@/core';
import {
  WEEKDAY_CHOICES,
  editEmployeeSpecificHolidaySchema,
  buildEmployeeSpecificHolidayPayload,
} from '../config/form.config';

const DEFAULT_VALUES = {
  employee: '',
  holiday_days: [],
};

/**
 * Edit Employee Specific Holiday Modal (Mode B — Zod + React Hook Form + CrudModal)
 */
export default function EditEmployeeSpecificHolidayModal({
  show,
  onHide,
  onSubmit,
  record,
  submitting = false,
  guideId = 'holiday.employee.edit',
}) {
  const form = useForm({
    resolver: zodResolver(editEmployeeSpecificHolidaySchema),
    defaultValues: DEFAULT_VALUES,
  });

  const {
    watch,
    setValue,
    reset,
    formState: { errors },
  } = form;

  const watchedDays = watch('holiday_days') || [];
  const wasOpenRef = useRef(false);
  const lastRecordIdRef = useRef(null);

  useEffect(() => {
    if (!show) {
      wasOpenRef.current = false;
      lastRecordIdRef.current = null;
      return;
    }
    if (!record) return;

    const recordId = record.id ?? record.employee ?? null;
    if (wasOpenRef.current && recordId !== null && lastRecordIdRef.current === recordId) {
      return;
    }

    wasOpenRef.current = true;
    lastRecordIdRef.current = recordId;
    reset({
      employee: record.employee || '',
      holiday_days: Array.isArray(record.holiday_days) ? record.holiday_days : [],
    });
  }, [show, record, reset]);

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
      title="Edit Employee Specific Holiday"
      size="lg"
      form={form}
      onSubmit={handleFormSubmit}
      submitting={submitting}
      submitLabel="Update Holiday"
      guideId={guideId}
    >
      <Row className="g-3">
        <Col md={12} {...subAnchor(guideId, 'field.employee')}>
          <Form.Group>
            <Form.Label>Employee</Form.Label>
            <Form.Control
              type="text"
              value={
                record
                  ? `${record.employee_details?.employee_name || ''} (ID: ${record.employee || ''})`
                  : ''
              }
              disabled
            />
          </Form.Group>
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
                    id={`edit-day-${day.value}`}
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
