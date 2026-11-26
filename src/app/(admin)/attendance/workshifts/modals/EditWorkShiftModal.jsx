'use client';

import React, { useEffect, useRef } from 'react';
import { Row, Col } from 'react-bootstrap';
import { useForm, useWatch } from 'react-hook-form';
import {
  CrudModal,
  RHFCompanyField,
  RHFDropdown,
  RHFTextInput,
  RHFTimePicker,
  RHFNumberInput,
  RHFCheckbox,
  zodResolver,
  subAnchor,
} from '@/core';
import { workShiftApi } from '../utils/workShiftApi';
import { editWorkShiftSchema, buildWorkShiftPayload } from '../config/form.config';

const toTimeInputValue = (val, fallback) => {
  if (!val) return fallback;
  const parts = String(val).trim().split(':');
  return parts.length >= 2 ? `${parts[0]}:${parts[1]}` : val;
};

/**
 * EditWorkShiftModal
 * Built with @/core CrudModal + RHF suite and autonomous immutable RHFCompanyField.
 */
export default function EditWorkShiftModal({
  show,
  onHide,
  onSubmit,
  record = null,
  submitting = false,
  guideId = 'workshifts/detail.edit',
}) {
  const form = useForm({
    resolver: zodResolver(editWorkShiftSchema),
    defaultValues: {
      company: '',
      location: '',
      department: '',
      name: '',
      start_time: '09:00',
      end_time: '18:00',
      break_duration_minutes: 60,
      grace_period_minutes: 15,
      repeat_late_schedule: 0,
      flexible_hours: false,
      is_night_shift: false,
    },
  });

  const { reset, control } = form;
  const watchedCompany = useWatch({ control, name: 'company' });
  const watchedLocation = useWatch({ control, name: 'location' });

  // Hydrate ONLY on open transition or record ID change (prevents background refetches from wiping unsaved edits)
  const wasOpenRef = useRef(false);
  const lastRecordIdRef = useRef(null);

  useEffect(() => {
    const recordId = record?.id ?? null;
    if (show && record && (!wasOpenRef.current || lastRecordIdRef.current !== recordId)) {
      const companyId =
        record.company?.[0]?.id ?? record.company?.[0] ?? record.company_details?.[0]?.id ?? '';
      const locationId =
        record.location?.[0]?.id ?? record.location?.[0] ?? record.location_details?.[0]?.id ?? '';
      const departmentId =
        record.department?.[0]?.id ??
        record.department?.[0] ??
        record.department_details?.[0]?.id ??
        '';

      reset({
        company: companyId !== '' ? String(companyId) : '',
        location: locationId !== '' ? String(locationId) : '',
        department: departmentId !== '' ? String(departmentId) : '',
        name: record.name || '',
        start_time: toTimeInputValue(record.start_time, '09:00'),
        end_time: toTimeInputValue(record.end_time, '18:00'),
        break_duration_minutes: record.break_duration_minutes ?? 60,
        grace_period_minutes: record.grace_period_minutes ?? 15,
        repeat_late_schedule: record.repeat_late_schedule ?? 0,
        flexible_hours: Boolean(record.flexible_hours),
        is_night_shift: Boolean(record.is_night_shift),
      });
      lastRecordIdRef.current = recordId;
    }
    wasOpenRef.current = show;
  }, [show, record, reset]);

  const handleFormSubmit = (values) => {
    onSubmit?.(buildWorkShiftPayload(values), form);
  };

  return (
    <CrudModal
      guideId={guideId}
      show={show}
      onHide={onHide}
      title="Edit Work Shift"
      size="lg"
      form={form}
      onSubmit={handleFormSubmit}
      submitting={submitting}
      submitLabel="Save Changes"
    >
      <Row className="g-3">
        <RHFCompanyField
          name="company"
          isEdit={true}
          record={record}
          companyName={record?.company_details?.[0]?.name || record?.company?.[0]?.name}
          utilsApi={workShiftApi.getUtils}
          {...subAnchor(guideId, 'field.company')}
        />

        <Col md={6} {...subAnchor(guideId, 'field.location')}>
          <RHFDropdown
            name="location"
            type="location"
            label="Location"
            placeholder="Select Location"
            companyId={watchedCompany}
            utilsApi={workShiftApi.getUtils}
            resetFieldsOnChange={['department']}
            disabled={!watchedCompany}
            required
          />
        </Col>

        <Col md={6} {...subAnchor(guideId, 'field.department')}>
          <RHFDropdown
            name="department"
            type="department"
            label="Department"
            placeholder="Select Department"
            companyId={watchedCompany}
            dependencies={{ locationId: watchedLocation }}
            utilsApi={workShiftApi.getUtils}
            disabled={!watchedCompany}
            required
          />
        </Col>

        <Col md={6} {...subAnchor(guideId, 'field.name')}>
          <RHFTextInput
            name="name"
            label="Shift Name"
            placeholder="e.g. Morning Shift"
            required
          />
        </Col>

        <Col md={6} {...subAnchor(guideId, 'field.start_time')}>
          <RHFTimePicker
            name="start_time"
            label="Start Time"
            required
          />
        </Col>

        <Col md={6} {...subAnchor(guideId, 'field.end_time')}>
          <RHFTimePicker
            name="end_time"
            label="End Time"
            required
          />
        </Col>

        <Col md={6} {...subAnchor(guideId, 'field.break_duration_minutes')}>
          <RHFNumberInput
            name="break_duration_minutes"
            label="Break Duration (Minutes)"
            min={0}
            placeholder="60"
          />
        </Col>

        <Col md={6} {...subAnchor(guideId, 'field.grace_period_minutes')}>
          <RHFNumberInput
            name="grace_period_minutes"
            label="Grace Period (Minutes)"
            min={0}
            max={120}
            placeholder="15"
          />
        </Col>

        <Col md={6} {...subAnchor(guideId, 'field.repeat_late_schedule')}>
          <RHFNumberInput
            name="repeat_late_schedule"
            label="Repeat Late Schedule (Count)"
            min={0}
            placeholder="0"
          />
        </Col>

        <Col md={12} className="mt-1">
          <Row className="g-2">
            <Col md={6} {...subAnchor(guideId, 'field.flexible_hours')}>
              <RHFCheckbox name="flexible_hours" label="Flexible Hours" />
            </Col>
            <Col md={6} {...subAnchor(guideId, 'field.is_night_shift')}>
              <RHFCheckbox name="is_night_shift" label="Night Shift" />
            </Col>
          </Row>
        </Col>
      </Row>
    </CrudModal>
  );
}
