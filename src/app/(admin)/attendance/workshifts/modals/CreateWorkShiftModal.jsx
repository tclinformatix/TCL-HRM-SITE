'use client';

import React, { useEffect } from 'react';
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
  guideAnchor,
} from '@/core';
import { workShiftApi } from '../utils/workShiftApi';
import { workShiftSchema, buildWorkShiftPayload } from '../config/form.config';

const INITIAL_VALUES = {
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
};

/**
 * CreateWorkShiftModal
 * Built with @/core CrudModal + RHF suite and autonomous RHFCompanyField.
 */
export default function CreateWorkShiftModal({
  show,
  onHide,
  onSubmit,
  submitting = false,
  guideId = 'workshifts.create',
}) {
  const form = useForm({
    resolver: zodResolver(workShiftSchema),
    defaultValues: INITIAL_VALUES,
  });

  const { reset, setValue, control } = form;
  const watchedCompany = useWatch({ control, name: 'company' });
  const watchedLocation = useWatch({ control, name: 'location' });

  useEffect(() => {
    if (show) {
      reset(INITIAL_VALUES);
    }
  }, [show, reset]);

  const handleCompanyChange = () => {
    setValue('location', '');
    setValue('department', '');
  };

  const handleLocationChange = () => {
    setValue('department', '');
  };

  const handleFormSubmit = (values) => {
    onSubmit?.(buildWorkShiftPayload(values), form);
  };

  return (
    <CrudModal
      guideId={guideId}
      show={show}
      onHide={onHide}
      title="Create Work Shift"
      size="lg"
      form={form}
      onSubmit={handleFormSubmit}
      submitting={submitting}
      submitLabel="Create Work Shift"
    >
      <Row className="g-3">
        <RHFCompanyField
          name="company"
          col={6}
          utilsApi={workShiftApi.getUtils}
          onValueChange={handleCompanyChange}
          required
          {...guideAnchor('workshifts.create.field.company')}
        />

        <Col md={6} {...guideAnchor('workshifts.create.field.location')}>
          <RHFDropdown
            name="location"
            type="location"
            label="Location"
            placeholder="Select Location"
            companyId={watchedCompany}
            utilsApi={workShiftApi.getUtils}
            onValueChange={handleLocationChange}
            disabled={!watchedCompany}
            required
          />
        </Col>

        <Col md={6} {...guideAnchor('workshifts.create.field.department')}>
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

        <Col md={6} {...guideAnchor('workshifts.create.field.name')}>
          <RHFTextInput
            name="name"
            label="Shift Name"
            placeholder="e.g. Morning Shift"
            required
          />
        </Col>

        <Col md={6} {...guideAnchor('workshifts.create.field.start_time')}>
          <RHFTimePicker
            name="start_time"
            label="Start Time"
            required
          />
        </Col>

        <Col md={6} {...guideAnchor('workshifts.create.field.end_time')}>
          <RHFTimePicker
            name="end_time"
            label="End Time"
            required
          />
        </Col>

        <Col md={6} {...guideAnchor('workshifts.create.field.break_duration_minutes')}>
          <RHFNumberInput
            name="break_duration_minutes"
            label="Break Duration (Minutes)"
            min={0}
            placeholder="60"
          />
        </Col>

        <Col md={6} {...guideAnchor('workshifts.create.field.grace_period_minutes')}>
          <RHFNumberInput
            name="grace_period_minutes"
            label="Grace Period (Minutes)"
            min={0}
            placeholder="15"
          />
        </Col>

        <Col md={6} {...guideAnchor('workshifts.create.field.repeat_late_schedule')}>
          <RHFNumberInput
            name="repeat_late_schedule"
            label="Repeat Late Schedule (Count)"
            min={0}
            placeholder="0"
          />
        </Col>

        <Col md={12} className="mt-1">
          <Row className="g-2">
            <Col md={6} {...guideAnchor('workshifts.create.field.flexible_hours')}>
              <RHFCheckbox name="flexible_hours" label="Flexible Hours" />
            </Col>
            <Col md={6} {...guideAnchor('workshifts.create.field.is_night_shift')}>
              <RHFCheckbox name="is_night_shift" label="Night Shift" />
            </Col>
          </Row>
        </Col>
      </Row>
    </CrudModal>
  );
}
